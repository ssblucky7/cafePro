/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import * as path from 'path';
import * as crypto from 'crypto';
import * as fs from 'fs';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { db, hashPassword, generateUUID } from './src/server/db';
import {
  UserRole,
  OrderStatus,
  PaymentStatus,
  InvoiceStatus,
  Order,
  OrderItem,
  OrderTopping,
  Invoice,
  InvoiceItem,
  Payment,
  Review
} from './src/types';

// JWT Signature Utility (stateless, zero binary dependencies)
const JWT_SECRET = process.env.JWT_ACCESS_SECRET || 'mustang_fries_super_secret_2026';

function signToken(payload: any): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const stringifiedPayload = Buffer.from(JSON.stringify({
    ...payload,
    exp: Date.now() + 24 * 60 * 60 * 1000 // 24 hours expiry
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${stringifiedPayload}`).digest('base64url');
  return `${header}.${stringifiedPayload}.${signature}`;
}

function verifyToken(token: string): any | null {
  try {
    const [header, payload, signature] = token.split('.');
    if (!header || !payload || !signature) return null;
    const expectedSignature = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest('base64url');
    if (signature !== expectedSignature) return null;
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (decoded.exp && Date.now() > decoded.exp) return null;
    return decoded;
  } catch (e) {
    return null;
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Use JSON middleware with reasonable limits for base64 upload screenshots
  app.use(express.json({ limit: '20mb' }));

  // Ensure local uploads directory exists and mount it statically
  const uploadsDir = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  app.use('/uploads', express.static(uploadsDir));

  // Configure Multer Disk Storage for media file uploads
  const storage = multer.diskStorage({
    destination: function (req, file, cb) {
      const dir = path.join(process.cwd(), 'uploads');
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      cb(null, dir);
    },
    filename: function (req, file, cb) {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const ext = path.extname(file.originalname);
      cb(null, file.fieldname + '-' + uniqueSuffix + ext);
    }
  });

  const upload = multer({
    storage: storage,
    limits: { fileSize: 15 * 1024 * 1024 } // 15MB limit
  });

  // Save base64 image strings as local files to save SQLite size
  function saveBase64Image(base64Str: string, prefix = 'img'): string {
    try {
      const matches = base64Str.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      let buffer: Buffer;
      let ext = '.png';
      
      if (matches && matches.length === 3) {
        const mime = matches[1];
        buffer = Buffer.from(matches[2], 'base64');
        if (mime.includes('jpeg') || mime.includes('jpg')) ext = '.jpg';
        else if (mime.includes('gif')) ext = '.gif';
        else if (mime.includes('webp')) ext = '.webp';
      } else {
        buffer = Buffer.from(base64Str, 'base64');
      }
      
      const fileName = `${prefix}-${Date.now()}-${Math.round(Math.random() * 100000)}${ext}`;
      fs.writeFileSync(path.join(uploadsDir, fileName), buffer);
      return `/uploads/${fileName}`;
    } catch (err) {
      console.error('[Uploads] Failed to save base64 screenshot image to local storage:', err);
      return base64Str; // fallback
    }
  }

  // --- MIDDLEWARES ---
  function authenticateToken(req: any, res: express.Response, next: express.NextFunction) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ success: false, message: 'Access token required' });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return res.status(403).json({ success: false, message: 'Invalid or expired token' });
    }

    req.user = decoded;
    next();
  }

  function requireRole(allowedRoles: UserRole[]) {
    return (req: any, res: express.Response, next: express.NextFunction) => {
      if (!req.user || !allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ success: false, message: 'Permission denied. Insufficient role.' });
      }
      next();
    };
  }

  // --- PUBLIC API ROUTES ---

  // Get dynamic settings
  app.get('/api/settings', (req, res) => {
    try {
      const settings = db.getSettings();
      res.json({ success: true, data: settings });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // Get working hours
  app.get('/api/working-hours', (req, res) => {
    try {
      const hours = db.getWorkingHours();
      res.json({ success: true, data: hours });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // Get active menu categories
  app.get('/api/menu/categories', (req, res) => {
    try {
      const categories = db.getCategories().filter(c => c.isActive);
      res.json({ success: true, data: categories });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // Get active menu items
  app.get('/api/menu/items', (req, res) => {
    try {
      const items = db.getMenuItems().filter(i => i.isAvailable);
      // Map variants to items
      const enrichedItems = items.map(item => ({
        ...item,
        variants: db.getMenuItemVariants(item.id)
      }));
      res.json({ success: true, data: enrichedItems });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // Get single item by slug
  app.get('/api/menu/items/:slug', (req, res) => {
    try {
      const item = db.getMenuItemBySlug(req.params.slug);
      if (!item) {
        return res.status(404).json({ success: false, message: 'Item not found' });
      }
      const enriched = {
        ...item,
        variants: db.getMenuItemVariants(item.id)
      };
      res.json({ success: true, data: enriched });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // Get items by category slug
  app.get('/api/menu/categories/:slug/items', (req, res) => {
    try {
      const category = db.getCategoryBySlug(req.params.slug);
      if (!category) {
        return res.status(404).json({ success: false, message: 'Category not found' });
      }
      const items = db.getMenuItems().filter(i => i.categoryId === category.id && i.isAvailable);
      const enrichedItems = items.map(item => ({
        ...item,
        variants: db.getMenuItemVariants(item.id)
      }));
      res.json({ success: true, data: enrichedItems });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // Get active toppings
  app.get('/api/toppings', (req, res) => {
    try {
      const toppings = db.getExtraToppings().filter(t => t.isActive !== false);
      res.json({ success: true, data: toppings });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // Get combos
  app.get('/api/combos', (req, res) => {
    try {
      const combos = db.getCombos().filter(c => c.isActive);
      res.json({ success: true, data: combos });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // Get approved reviews
  app.get('/api/reviews', (req, res) => {
    try {
      const approved = db.getApprovedReviews();
      res.json({ success: true, data: approved });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // Post a review
  app.post('/api/reviews', (req, res) => {
    try {
      const { name, email, rating, message, imageUrl } = req.body;
      if (!name || !email || !rating || !message) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
      }

      const ratingNum = parseInt(rating);
      if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
        return res.status(400).json({ success: false, message: 'Rating must be a number between 1 and 5.' });
      }

      const review: Review = {
        id: 'rev-' + generateUUID(),
        name,
        email,
        rating: ratingNum,
        message,
        imageUrl: imageUrl || null,
        status: 'PENDING',
        isFeatured: false,
        adminReply: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      db.addReview(review);
      res.json({ success: true, message: 'Review submitted! It will appear publicly once approved by the admin.' });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // Get gallery
  app.get('/api/gallery', (req, res) => {
    try {
      const gallery = db.getGalleryMedia();
      res.json({ success: true, data: gallery });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // Get active payment methods
  app.get('/api/payment-methods', (req, res) => {
    try {
      const methods = db.getPaymentMethods().filter(pm => pm.isActive);
      res.json({ success: true, data: methods });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // Contact form submission
  app.post('/api/contact', (req, res) => {
    try {
      const { name, email, phone, subject, message } = req.body;
      if (!name || !email || !message) {
        return res.status(400).json({ success: false, message: 'Name, email, and message are required.' });
      }
      db.addContactMessage({
        id: 'msg-' + generateUUID(),
        name,
        email,
        phone: phone || '',
        subject: subject || 'General Inquiry',
        message,
        isRead: false,
        createdAt: new Date().toISOString()
      });
      res.json({ success: true, message: 'Message sent successfully! We will get back to you soon.' });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // Get single invoice by invoiceNumber + token validation
  app.get('/api/invoices/:invoiceNumber', (req, res) => {
    try {
      const { invoiceNumber } = req.params;
      const { token } = req.query;

      if (!token) {
        return res.status(400).json({ success: false, message: 'Secure access token is required.' });
      }

      const invoice = db.getInvoiceByNumber(invoiceNumber);
      if (!invoice || invoice.publicToken !== token) {
        return res.status(404).json({ success: false, message: 'Invoice not found or invalid token.' });
      }

      res.json({ success: true, data: invoice });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // Submitting Order inquiry (WhatsApp flow backend)
  app.post('/api/orders/whatsapp', (req, res) => {
    try {
      const {
        customerName,
        customerEmail,
        customerPhone,
        customerAddress,
        items, // array of { menuItemId, variantId, quantity, toppings: string[], customizationNote }
        paymentMethodId,
        notes,
        spicePreference
      } = req.body;

      if (!customerName || !customerPhone || !customerAddress || !items || !items.length || !paymentMethodId) {
        return res.status(400).json({ success: false, message: 'Missing required customer or order data.' });
      }

      // Fetch payment method
      const pm = db.getPaymentMethodById(paymentMethodId);
      if (!pm) {
        return res.status(400).json({ success: false, message: 'Invalid payment method selected.' });
      }

      // Rates from database settings
      const taxRate = parseFloat(db.getSettingByKey('tax_rate')?.value || '0');
      const serviceChargeRate = parseFloat(db.getSettingByKey('service_charge_rate')?.value || '0');
      const deliveryCharge = parseFloat(db.getSettingByKey('delivery_charge')?.value || '100');

      let subtotal = 0;
      const orderId = 'ord-' + generateUUID();
      const orderItemsToInsert: { item: OrderItem; toppings: OrderTopping[] }[] = [];

      // Loop through items and compute price safely
      for (const reqItem of items) {
        const dbItem = db.getMenuItemById(reqItem.menuItemId);
        if (!dbItem || !dbItem.isAvailable) {
          return res.status(400).json({ success: false, message: `Item with id ${reqItem.menuItemId} is not available.` });
        }

        let unitPrice = dbItem.discountPrice !== null ? dbItem.discountPrice : dbItem.price;
        let variantName: string | null = null;

        if (reqItem.variantId) {
          const v = db.getMenuItemVariants(dbItem.id).find(x => x.id === reqItem.variantId);
          if (v) {
            unitPrice = v.price;
            variantName = v.name;
          }
        }

        // Toppings price calculation
        let toppingsTotal = 0;
        const mappedToppings: OrderTopping[] = [];
        const orderItemId = 'orditem-' + generateUUID();

        if (reqItem.toppings && reqItem.toppings.length) {
          for (const topId of reqItem.toppings) {
            const top = db.getToppingById(topId);
            if (top && top.isActive) {
              toppingsTotal += top.price;
              mappedToppings.push({
                id: 'ordtop-' + generateUUID(),
                orderItemId,
                toppingId: top.id,
                toppingName: top.name,
                toppingPrice: top.price,
                quantity: 1
              });
            }
          }
        }

        const quantity = parseInt(reqItem.quantity) || 1;
        const lineTotal = (unitPrice + toppingsTotal) * quantity;
        subtotal += lineTotal;

        const orderItem: OrderItem = {
          id: orderItemId,
          orderId,
          menuItemId: dbItem.id,
          variantId: reqItem.variantId || null,
          itemName: dbItem.title,
          variantName,
          quantity,
          unitPrice,
          toppingsTotal,
          lineTotal,
          customizationNote: reqItem.customizationNote || null
        };

        orderItemsToInsert.push({ item: orderItem, toppings: mappedToppings });
      }

      // Calculations
      const discountAmount = 0; // standard checkout discount could be added later
      const runningTotal = subtotal - discountAmount;
      const serviceCharge = Math.round(runningTotal * (serviceChargeRate / 100));
      const taxAmount = Math.round((runningTotal + serviceCharge) * (taxRate / 100));
      const grandTotal = runningTotal + serviceCharge + taxAmount + (paymentMethodId === 'pm-pickup' ? 0 : deliveryCharge);

      const orderNumber = db.getNextOrderNumber();

      // Formulate WhatsApp message
      const whatsappBase = db.getSettingByKey('whatsapp_number')?.value || '+9779808089844';
      const itemsSummaryLines = orderItemsToInsert.map(entry => {
        let line = `• ${entry.item.itemName} (${entry.item.quantity}x) - Rs. ${entry.item.lineTotal}`;
        if (entry.item.variantName) line += ` [Size: ${entry.item.variantName}]`;
        if (entry.toppings.length) {
          const topsList = entry.toppings.map(t => t.toppingName).join(', ');
          line += `\n  Toppings: ${topsList}`;
        }
        if (entry.item.customizationNote) {
          line += `\n  Note: ${entry.item.customizationNote}`;
        }
        return line;
      }).join('\n');

      const fullMessage = `Hello Mustang Fries & Burger,

I want to place an order.

*Order Number:* ${orderNumber}
*Customer Details:*
• Name: ${customerName}
• Phone: ${customerPhone}
• Address: ${customerAddress}
${spicePreference ? `• Spice Level: ${spicePreference}\n` : ''}
*Order Details:*
${itemsSummaryLines}

*Order Summary:*
• Subtotal: Rs. ${subtotal}
• Delivery Charge: Rs. ${deliveryCharge}
• Grand Total: Rs. ${grandTotal}

*Payment Method:* ${pm.name}
${notes ? `*Customer Note:* ${notes}\n` : ''}
Thank you.`;

      const order: Order = {
        id: orderId,
        orderNumber,
        customerName,
        customerEmail: customerEmail || null,
        customerPhone,
        customerAddress,
        subtotal,
        discountAmount,
        deliveryCharge,
        serviceCharge,
        taxAmount,
        grandTotal,
        paymentMethodId,
        paymentMethodName: pm.name,
        orderStatus: 'NEW',
        paymentStatus: 'PENDING',
        whatsappMessage: fullMessage,
        notes: notes || null,
        spicePreference: spicePreference || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Create Order
      db.addOrder(order, orderItemsToInsert);

      // Create Draft Invoice
      const invoiceId = 'inv-' + generateUUID();
      const invoiceNumber = db.getNextInvoiceNumber();
      const publicToken = generateUUID();

      const invoice: Invoice = {
        id: invoiceId,
        invoiceNumber,
        orderId: order.id,
        customerName,
        customerEmail: customerEmail || null,
        customerPhone,
        customerAddress,
        subtotal,
        discountAmount,
        deliveryCharge,
        serviceCharge,
        taxAmount,
        grandTotal,
        invoiceStatus: 'DRAFT',
        paymentStatus: 'PENDING',
        publicToken,
        notes: notes || null,
        issuedAt: new Date().toISOString(),
        paidAt: null,
        createdBy: 'Online Customer Checkin',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const invoiceItems: InvoiceItem[] = orderItemsToInsert.map(entry => ({
        id: 'invitem-' + generateUUID(),
        invoiceId,
        menuItemId: entry.item.menuItemId,
        variantId: entry.item.variantId,
        itemName: entry.item.itemName,
        variantName: entry.item.variantName,
        quantity: entry.item.quantity,
        unitPrice: entry.item.unitPrice,
        toppingsTotal: entry.item.toppingsTotal,
        discountAmount: 0,
        lineTotal: entry.item.lineTotal,
        customizationNote: entry.item.customizationNote
      }));

      db.addInvoice(invoice, invoiceItems);
      db.logActivity(null, 'Online System', 'Created order and draft invoice', 'Order', order.id, { orderNumber, invoiceNumber });

      // Build redirection WhatsApp link
      let cleanPhone = whatsappBase.replace(/\D/g, ''); // removes +, spaces, dashes, etc.
      if (!cleanPhone.startsWith('977')) {
        cleanPhone = '977' + cleanPhone;
      }
      const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(fullMessage)}`;

      res.json({
        success: true,
        message: 'Order recorded! Redirecting to WhatsApp.',
        data: {
          orderNumber,
          invoiceNumber,
          publicToken,
          whatsappUrl,
          grandTotal
        }
      });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // Client Uploading Payment Screenshot
  app.post('/api/payments/upload-proof', (req, res) => {
    try {
      const { invoiceNumber, token, paymentMethodId, transactionReference, base64Screenshot } = req.body;
      if (!invoiceNumber || !token || !paymentMethodId || !base64Screenshot) {
        return res.status(400).json({ success: false, message: 'Invoice number, token, payment method and screenshot image are required.' });
      }

      const invoice = db.getInvoiceByNumber(invoiceNumber);
      if (!invoice || invoice.publicToken !== token) {
        return res.status(404).json({ success: false, message: 'Invalid invoice reference.' });
      }

      const pm = db.getPaymentMethodById(paymentMethodId);
      if (!pm) {
        return res.status(400).json({ success: false, message: 'Invalid payment method selected.' });
      }

      // Save screenshot to local disk media storage
      const savedMediaUrl = saveBase64Image(base64Screenshot, 'payment-receipt');

      const paymentId = 'pay-' + generateUUID();
      const payment: Payment = {
        id: paymentId,
        invoiceId: invoice.id,
        paymentMethodId,
        paymentMethodName: pm.name,
        amount: invoice.grandTotal,
        paymentStatus: 'PENDING',
        transactionReference: transactionReference || null,
        paymentScreenshotUrl: savedMediaUrl, // local media file path URL e.g. /uploads/payment-receipt-xxx.png
        paidAt: null,
        verifiedBy: null,
        notes: 'Proof uploaded online by customer.',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      db.addPayment(payment);
      db.logActivity(null, 'Online System', 'Uploaded payment screenshot proof', 'Payment', paymentId, { invoiceNumber, mediaUrl: savedMediaUrl });

      res.json({
        success: true,
        message: 'Payment proof uploaded successfully! The cashier is verifying it. Keep an eye on your status.'
      });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // Admin Upload Media file to Local Storage
  app.post('/api/admin/media/upload', authenticateToken, (req: any, res) => {
    try {
      const { base64, filename } = req.body;
      if (!base64) {
        return res.status(400).json({ success: false, message: 'No file base64 data provided.' });
      }
      
      const fileUrl = saveBase64Image(base64, 'media');
      
      res.json({
        success: true,
        message: 'File uploaded successfully to local storage.',
        url: fileUrl,
        filename: fileUrl.split('/').pop() || 'uploaded-file'
      });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });


  // --- ADMIN AUTH ROUTES ---
  app.post('/api/admin/auth/login', (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Email and password are required.' });
      }

      const user = db.getUserByEmail(email);
      if (!user || user.status !== 'ACTIVE') {
        return res.status(401).json({ success: false, message: 'Invalid email or password' });
      }

      const hashed = hashPassword(password);
      if (user.passwordHash !== hashed) {
        return res.status(401).json({ success: false, message: 'Invalid email or password' });
      }

      const token = signToken({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      });

      db.updateUser(user.id, { lastLoginAt: new Date().toISOString() });
      db.logActivity(user.id, user.name, 'Admin Login', 'User', user.id);

      res.json({
        success: true,
        message: 'Logged in successfully',
        data: {
          token,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
          }
        }
      });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  app.get('/api/admin/auth/me', authenticateToken, (req: any, res) => {
    res.json({ success: true, data: req.user });
  });


  // --- PROTECTED ADMIN CMS ROUTES ---

  // Dashboard Summary Metrics
  app.get('/api/admin/dashboard', authenticateToken, (req: any, res) => {
    try {
      const orders = db.getOrders();
      const invoices = db.getInvoices();
      const items = db.getMenuItems();
      const reviews = db.getReviews();
      const payments = db.getPayments();

      const totalSales = invoices
        .filter(i => i.invoiceStatus === 'PAID')
        .reduce((sum, i) => sum + i.grandTotal, 0);

      const pendingSales = invoices
        .filter(i => i.invoiceStatus !== 'PAID' && i.invoiceStatus !== 'CANCELLED' && i.invoiceStatus !== 'REFUNDED')
        .reduce((sum, i) => sum + i.grandTotal, 0);

      const pendingProofs = payments.filter(p => p.paymentStatus === 'PENDING').length;
      const pendingReviews = reviews.filter(r => r.status === 'PENDING').length;

      // Top selling items aggregation
      const salesCountMap: Record<string, { title: string; count: number; total: number }> = {};
      const orderItems = db.getStore().orderItems;

      for (const oi of orderItems) {
        if (!salesCountMap[oi.itemName]) {
          salesCountMap[oi.itemName] = { title: oi.itemName, count: 0, total: 0 };
        }
        salesCountMap[oi.itemName].count += oi.quantity;
        salesCountMap[oi.itemName].total += oi.lineTotal;
      }

      const topSelling = Object.values(salesCountMap)
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      res.json({
        success: true,
        data: {
          totalSales,
          pendingSales,
          totalOrders: orders.length,
          newOrders: orders.filter(o => o.orderStatus === 'NEW').length,
          totalItems: items.length,
          pendingReviews,
          pendingProofs,
          topSelling,
          latestOrders: orders.slice(0, 5)
        }
      });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // --- Categories CRUD ---
  app.get('/api/admin/menu-categories', authenticateToken, (req, res) => {
    res.json({ success: true, data: db.getCategories() });
  });

  app.post('/api/admin/menu-categories', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    const { name, description, imageUrl, sortOrder, isActive, seoTitle, seoDescription } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Name is required' });

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const category = {
      id: 'cat-' + generateUUID(),
      name,
      slug,
      description: description || '',
      imageUrl: imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=400',
      sortOrder: parseInt(sortOrder) || 10,
      isActive: isActive !== false,
      seoTitle: seoTitle || name,
      seoDescription: seoDescription || description || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    db.addCategory(category);
    db.logActivity(req.user.id, req.user.name, 'Created Category', 'Category', category.id, { name });
    res.json({ success: true, data: category });
  });

  app.put('/api/admin/menu-categories/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    const updated = db.updateCategory(req.params.id, req.body);
    if (!updated) return res.status(404).json({ success: false, message: 'Category not found' });
    db.logActivity(req.user.id, req.user.name, 'Updated Category', 'Category', req.params.id);
    res.json({ success: true, data: updated });
  });

  app.delete('/api/admin/menu-categories/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    db.deleteCategory(req.params.id);
    db.logActivity(req.user.id, req.user.name, 'Deleted Category', 'Category', req.params.id);
    res.json({ success: true, message: 'Category deleted' });
  });

  // --- Menu Items CRUD ---
  app.get('/api/admin/menu-items', authenticateToken, (req, res) => {
    const enriched = db.getMenuItems().map(item => ({
      ...item,
      variants: db.getMenuItemVariants(item.id)
    }));
    res.json({ success: true, data: enriched });
  });

  app.post('/api/admin/menu-items', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    const {
      categoryId,
      title,
      shortDescription,
      description,
      price,
      discountPrice,
      imageUrl,
      isVeg,
      isSpicy,
      spiceLevel,
      isFeatured,
      isBestseller,
      isAvailable,
      isAdvanceOrder,
      advanceOrderNote,
      preparationTime,
      sortOrder,
      seoTitle,
      seoDescription,
      variants // array of { name, price, description }
    } = req.body;

    if (!categoryId || !title || !price) {
      return res.status(400).json({ success: false, message: 'Category, title, and price are required' });
    }

    const itemId = 'item-' + generateUUID();
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const item = {
      id: itemId,
      categoryId,
      title,
      slug,
      shortDescription: shortDescription || '',
      description: description || '',
      price: parseFloat(price),
      discountPrice: discountPrice ? parseFloat(discountPrice) : null,
      imageUrl: imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=400',
      videoUrl: null,
      isVeg: !!isVeg,
      isSpicy: !!isSpicy,
      spiceLevel: parseInt(spiceLevel) || 0,
      isFeatured: !!isFeatured,
      isBestseller: !!isBestseller,
      isAvailable: isAvailable !== false,
      isAdvanceOrder: !!isAdvanceOrder,
      advanceOrderNote: advanceOrderNote || null,
      preparationTime: preparationTime || '10 mins',
      sortOrder: parseInt(sortOrder) || 10,
      seoTitle: seoTitle || title,
      seoDescription: seoDescription || shortDescription || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    db.addMenuItem(item);

    // Add variants if any
    if (variants && Array.isArray(variants)) {
      variants.forEach((v, idx) => {
        db.addMenuItemVariant({
          id: 'v-' + generateUUID(),
          menuItemId: itemId,
          name: v.name,
          price: parseFloat(v.price),
          description: v.description || '',
          sortOrder: idx + 1,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      });
    }

    db.logActivity(req.user.id, req.user.name, 'Created Menu Item', 'MenuItem', itemId, { title });
    res.json({ success: true, data: item });
  });

  app.put('/api/admin/menu-items/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    const { variants, ...itemUpdates } = req.body;
    const updated = db.updateMenuItem(req.params.id, itemUpdates);
    if (!updated) return res.status(404).json({ success: false, message: 'Item not found' });

    // Handle variant updates by flushing and re-inserting
    if (variants && Array.isArray(variants)) {
      db.deleteMenuItemVariants(req.params.id);
      variants.forEach((v, idx) => {
        db.addMenuItemVariant({
          id: 'v-' + generateUUID(),
          menuItemId: req.params.id,
          name: v.name,
          price: parseFloat(v.price),
          description: v.description || '',
          sortOrder: idx + 1,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      });
    }

    db.logActivity(req.user.id, req.user.name, 'Updated Menu Item', 'MenuItem', req.params.id);
    res.json({ success: true, data: updated });
  });

  app.delete('/api/admin/menu-items/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    db.deleteMenuItem(req.params.id);
    db.logActivity(req.user.id, req.user.name, 'Deleted Menu Item', 'MenuItem', req.params.id);
    res.json({ success: true, message: 'Item deleted' });
  });

  // --- Toppings CRUD ---
  app.get('/api/admin/toppings', authenticateToken, (req, res) => {
    res.json({ success: true, data: db.getExtraToppings() });
  });

  app.post('/api/admin/toppings', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    const { name, price, description, sortOrder, isActive } = req.body;
    if (!name || !price) return res.status(400).json({ success: false, message: 'Name and price are required' });

    const topping = {
      id: 't-' + generateUUID(),
      name,
      price: parseFloat(price),
      description: description || '',
      isActive: isActive !== false,
      sortOrder: parseInt(sortOrder) || 10,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    db.addTopping(topping);
    db.logActivity(req.user.id, req.user.name, 'Created Topping', 'Topping', topping.id, { name });
    res.json({ success: true, data: topping });
  });

  app.put('/api/admin/toppings/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    const updated = db.updateTopping(req.params.id, req.body);
    if (!updated) return res.status(404).json({ success: false, message: 'Topping not found' });
    db.logActivity(req.user.id, req.user.name, 'Updated Topping', 'Topping', req.params.id);
    res.json({ success: true, data: updated });
  });

  app.delete('/api/admin/toppings/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    db.deleteTopping(req.params.id);
    db.logActivity(req.user.id, req.user.name, 'Deleted Topping', 'Topping', req.params.id);
    res.json({ success: true, message: 'Topping deleted' });
  });

  // --- Combos CRUD ---
  app.get('/api/admin/combos', authenticateToken, (req, res) => {
    res.json({ success: true, data: db.getCombos() });
  });

  app.post('/api/admin/combos', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    const { name, description, includedItemNames, originalPrice, comboPrice, imageUrl, isFeatured, isActive, sortOrder } = req.body;
    if (!name || !comboPrice) return res.status(400).json({ success: false, message: 'Name and combo price are required' });

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const combo = {
      id: 'cb-' + generateUUID(),
      name,
      slug,
      description: description || '',
      includedItemNames: Array.isArray(includedItemNames) ? includedItemNames : [],
      originalPrice: parseFloat(originalPrice) || 0,
      comboPrice: parseFloat(comboPrice),
      imageUrl: imageUrl || 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=400',
      isFeatured: !!isFeatured,
      isActive: isActive !== false,
      sortOrder: parseInt(sortOrder) || 10,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    db.addCombo(combo);
    db.logActivity(req.user.id, req.user.name, 'Created Combo', 'Combo', combo.id, { name });
    res.json({ success: true, data: combo });
  });

  app.put('/api/admin/combos/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    const updated = db.updateCombo(req.params.id, req.body);
    if (!updated) return res.status(404).json({ success: false, message: 'Combo not found' });
    db.logActivity(req.user.id, req.user.name, 'Updated Combo', 'Combo', req.params.id);
    res.json({ success: true, data: updated });
  });

  app.delete('/api/admin/combos/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    db.deleteCombo(req.params.id);
    db.logActivity(req.user.id, req.user.name, 'Deleted Combo', 'Combo', req.params.id);
    res.json({ success: true, message: 'Combo deleted' });
  });

  // --- Orders Administration ---
  app.get('/api/admin/orders', authenticateToken, (req, res) => {
    res.json({ success: true, data: db.getOrders() });
  });

  app.get('/api/admin/orders/:id', authenticateToken, (req, res) => {
    const order = db.getOrderById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    res.json({ success: true, data: order });
  });

  app.put('/api/admin/orders/:id/status', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN', 'CASHIER']), (req: any, res) => {
    const { status } = req.body;
    if (!status) return res.status(400).json({ success: false, message: 'Status is required' });

    const updated = db.updateOrderStatus(req.params.id, status as OrderStatus);
    if (!updated) return res.status(404).json({ success: false, message: 'Order not found' });

    db.logActivity(req.user.id, req.user.name, `Updated Order Status to ${status}`, 'Order', req.params.id);
    res.json({ success: true, data: updated });
  });

  app.delete('/api/admin/orders/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    db.deleteOrder(req.params.id);
    db.logActivity(req.user.id, req.user.name, 'Deleted Order', 'Order', req.params.id);
    res.json({ success: true, message: 'Order deleted' });
  });

  // --- Invoices Administration ---
  app.get('/api/admin/invoices', authenticateToken, (req, res) => {
    res.json({ success: true, data: db.getInvoices() });
  });

  app.get('/api/admin/invoices/:id', authenticateToken, (req, res) => {
    const invoice = db.getInvoiceById(req.params.id);
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
    res.json({ success: true, data: invoice });
  });

  // Create Invoice manually from backend CMS
  app.post('/api/admin/invoices', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN', 'CASHIER']), (req: any, res) => {
    try {
      const { customerName, customerPhone, customerAddress, items, discountAmount, deliveryCharge, serviceCharge, taxAmount, notes } = req.body;
      if (!customerName || !customerPhone || !items || !items.length) {
        return res.status(400).json({ success: false, message: 'Customer name, phone and items are required' });
      }

      const invoiceId = 'inv-' + generateUUID();
      const invoiceNumber = db.getNextInvoiceNumber();
      const publicToken = generateUUID();

      let subtotal = 0;
      const invoiceItems: InvoiceItem[] = items.map((item: any) => {
        const lineTotal = item.unitPrice * item.quantity;
        subtotal += lineTotal;
        return {
          id: 'invitem-' + generateUUID(),
          invoiceId,
          menuItemId: item.menuItemId || '',
          variantId: item.variantId || null,
          itemName: item.itemName,
          variantName: item.variantName || null,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          toppingsTotal: 0,
          discountAmount: 0,
          lineTotal,
          customizationNote: item.customizationNote || null
        };
      });

      const disc = parseFloat(discountAmount) || 0;
      const del = parseFloat(deliveryCharge) || 0;
      const serv = parseFloat(serviceCharge) || 0;
      const tax = parseFloat(taxAmount) || 0;
      const grandTotal = subtotal - disc + del + serv + tax;

      const invoice: Invoice = {
        id: invoiceId,
        invoiceNumber,
        orderId: null,
        customerName,
        customerEmail: null,
        customerPhone,
        customerAddress: customerAddress || '',
        subtotal,
        discountAmount: disc,
        deliveryCharge: del,
        serviceCharge: serv,
        taxAmount: tax,
        grandTotal,
        invoiceStatus: 'ISSUED',
        paymentStatus: 'PENDING',
        publicToken,
        notes: notes || null,
        issuedAt: new Date().toISOString(),
        paidAt: null,
        createdBy: req.user.name,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      db.addInvoice(invoice, invoiceItems);
      db.logActivity(req.user.id, req.user.name, 'Manually Created Invoice', 'Invoice', invoiceId, { invoiceNumber });

      res.json({ success: true, data: invoice });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  app.put('/api/admin/invoices/:id/status', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN', 'CASHIER']), (req: any, res) => {
    const { status, paymentStatus } = req.body;
    const updated = db.updateInvoiceStatus(req.params.id, status as InvoiceStatus, paymentStatus as PaymentStatus);
    if (!updated) return res.status(404).json({ success: false, message: 'Invoice not found' });

    if (updated.orderId && paymentStatus) {
      db.updateOrderPaymentStatus(updated.orderId, paymentStatus as PaymentStatus);
      if (paymentStatus === 'PAID') {
        db.updateOrderStatus(updated.orderId, 'CONFIRMED');
      }
    }

    db.logActivity(req.user.id, req.user.name, `Updated Invoice status to ${status} (Payment: ${paymentStatus})`, 'Invoice', req.params.id);
    res.json({ success: true, data: updated });
  });

  app.delete('/api/admin/invoices/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    db.deleteInvoice(req.params.id);
    db.logActivity(req.user.id, req.user.name, 'Deleted Invoice', 'Invoice', req.params.id);
    res.json({ success: true, message: 'Invoice deleted' });
  });

  // --- Payment screenshots verification ---
  app.get('/api/admin/payments', authenticateToken, (req, res) => {
    res.json({ success: true, data: db.getPayments() });
  });

  app.put('/api/admin/payments/:id/verify', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN', 'CASHIER']), (req: any, res) => {
    try {
      const payment = db.getPaymentById(req.params.id);
      if (!payment) return res.status(404).json({ success: false, message: 'Payment record not found' });

      // Update payment status to PAID
      db.updatePaymentStatus(payment.id, 'PAID', req.user.name, 'Verified by Cashier');

      // Update invoice to PAID
      db.updateInvoiceStatus(payment.invoiceId, 'PAID', 'PAID');

      // Update order payment status if linked
      const invoice = db.getInvoiceById(payment.invoiceId);
      if (invoice && invoice.orderId) {
        db.updateOrderPaymentStatus(invoice.orderId, 'PAID');
        db.updateOrderStatus(invoice.orderId, 'CONFIRMED'); // Confirm the order automatically upon payment verification!
      }

      db.logActivity(req.user.id, req.user.name, 'Approved Payment Proof', 'Payment', payment.id, { invoiceId: payment.invoiceId });
      res.json({ success: true, message: 'Payment screenshot verified successfully. Invoice marked as PAID.' });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  app.put('/api/admin/payments/:id/reject', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN', 'CASHIER']), (req: any, res) => {
    try {
      const { reason } = req.body;
      const payment = db.getPaymentById(req.params.id);
      if (!payment) return res.status(404).json({ success: false, message: 'Payment record not found' });

      db.updatePaymentStatus(payment.id, 'REJECTED', req.user.name, reason || 'Invalid screenshot or missing transaction reference.');
      db.logActivity(req.user.id, req.user.name, 'Rejected Payment Proof', 'Payment', payment.id, { reason });

      res.json({ success: true, message: 'Payment proof rejected.' });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  app.delete('/api/admin/payments/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    db.deletePayment(req.params.id);
    db.logActivity(req.user.id, req.user.name, 'Deleted Payment', 'Payment', req.params.id);
    res.json({ success: true, message: 'Payment deleted' });
  });

  // --- Payment Methods Administration ---
  app.get('/api/admin/payment-methods', authenticateToken, (req, res) => {
    res.json({ success: true, data: db.getPaymentMethods() });
  });

  app.post('/api/admin/payment-methods', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    const { name, type, provider, accountName, accountNumber, instructions, isActive, sortOrder, qrImageUrl } = req.body;
    if (!name || !type) return res.status(400).json({ success: false, message: 'Name and type are required' });

    const pm = {
      id: 'pm-' + generateUUID(),
      name,
      type,
      provider: provider || '',
      accountName: accountName || '',
      accountNumber: accountNumber || '',
      qrImageUrl: qrImageUrl || 'https://images.unsplash.com/photo-1595079676339-1534801ad6cf?auto=format&fit=crop&q=80&w=400',
      instructions: instructions || '',
      isActive: isActive !== false,
      sortOrder: parseInt(sortOrder) || 10,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    db.addPaymentMethod(pm);
    db.logActivity(req.user.id, req.user.name, 'Created Payment Method', 'PaymentMethod', pm.id, { name });
    res.json({ success: true, data: pm });
  });

  app.put('/api/admin/payment-methods/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    const updated = db.updatePaymentMethod(req.params.id, req.body);
    if (!updated) return res.status(404).json({ success: false, message: 'Payment method not found' });
    db.logActivity(req.user.id, req.user.name, 'Updated Payment Method', 'PaymentMethod', req.params.id);
    res.json({ success: true, data: updated });
  });

  app.delete('/api/admin/payment-methods/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    db.deletePaymentMethod(req.params.id);
    db.logActivity(req.user.id, req.user.name, 'Deleted Payment Method', 'PaymentMethod', req.params.id);
    res.json({ success: true, message: 'Payment method deleted' });
  });

  // --- Universal Taxonomy Administration ---
  
  // Helper for nested taxonomy
  function buildTaxonomyTree(nodes: any[], parentId: string | null = null): any[] {
    return nodes
      .filter(n => n.parentId === parentId)
      .map(n => ({
        ...n,
        children: buildTaxonomyTree(nodes, n.id)
      }));
  }

  app.get('/api/admin/taxonomy', authenticateToken, (req, res) => {
    const rawNodes = db.getTaxonomyNodes();
    const tree = buildTaxonomyTree(rawNodes);
    res.json({ success: true, data: rawNodes, tree });
  });

  app.post('/api/admin/taxonomy', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    try {
      const newNode = {
        id: 'tax-' + generateUUID(),
        parentId: req.body.parentId || null,
        type: req.body.type || 'CATEGORY',
        name: req.body.name,
        slug: req.body.slug,
        description: req.body.description || null,
        price: req.body.price !== undefined ? Number(req.body.price) : null,
        originalPrice: req.body.originalPrice !== undefined ? Number(req.body.originalPrice) : null,
        imageUrl: req.body.imageUrl || null,
        sortOrder: Number(req.body.sortOrder) || 10,
        isActive: req.body.isActive ?? true,
        isFeatured: req.body.isFeatured ?? false,
        isBestseller: req.body.isBestseller ?? false,
        isVeg: req.body.isVeg ?? false,
        isSpicy: req.body.isSpicy ?? false,
        spiceLevel: Number(req.body.spiceLevel) || 0,
        isAvailable: req.body.isAvailable ?? true,
        seoTitle: req.body.seoTitle || null,
        seoDescription: req.body.seoDescription || null,
        metadata: req.body.metadata || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      db.addTaxonomyNode(newNode as any);
      db.logActivity(req.user.id, req.user.name, 'Created Taxonomy Node', 'Taxonomy', newNode.id, { name: newNode.name });
      res.json({ success: true, data: newNode });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message });
    }
  });

  app.put('/api/admin/taxonomy/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    try {
      const updates = { ...req.body, updatedAt: new Date().toISOString() };
      delete updates.id;
      delete updates.createdAt;
      
      const updated = db.updateTaxonomyNode(req.params.id, updates);
      if (!updated) return res.status(404).json({ success: false, message: 'Node not found' });
      
      db.logActivity(req.user.id, req.user.name, 'Updated Taxonomy Node', 'Taxonomy', req.params.id, { name: updated.name });
      res.json({ success: true, data: updated });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message });
    }
  });

  app.delete('/api/admin/taxonomy/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    db.deleteTaxonomyNode(req.params.id);
    db.logActivity(req.user.id, req.user.name, 'Deleted Taxonomy Node (and children)', 'Taxonomy', req.params.id);
    res.json({ success: true, message: 'Node deleted' });
  });

  // --- Reviews Moderation ---
  app.get('/api/admin/reviews', authenticateToken, (req, res) => {
    res.json({ success: true, data: db.getReviews() });
  });

  app.put('/api/admin/reviews/:id/approve', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN', 'EDITOR']), (req: any, res) => {
    const updated = db.updateReviewStatus(req.params.id, 'APPROVED');
    if (!updated) return res.status(404).json({ success: false, message: 'Review not found' });
    db.logActivity(req.user.id, req.user.name, 'Approved Review', 'Review', req.params.id);
    res.json({ success: true, data: updated });
  });

  app.put('/api/admin/reviews/:id/reject', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN', 'EDITOR']), (req: any, res) => {
    const updated = db.updateReviewStatus(req.params.id, 'REJECTED');
    if (!updated) return res.status(404).json({ success: false, message: 'Review not found' });
    db.logActivity(req.user.id, req.user.name, 'Rejected Review', 'Review', req.params.id);
    res.json({ success: true, data: updated });
  });

  app.put('/api/admin/reviews/:id/reply', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN', 'EDITOR']), (req: any, res) => {
    const { reply } = req.body;
    const currentReview = db.getReviews().find(r => r.id === req.params.id);
    if (!currentReview) return res.status(404).json({ success: false, message: 'Review not found' });
    const updated = db.updateReviewStatus(req.params.id, currentReview.status, currentReview.isFeatured, reply);
    if (!updated) return res.status(404).json({ success: false, message: 'Review not found' });
    db.logActivity(req.user.id, req.user.name, 'Replied to Review', 'Review', req.params.id);
    res.json({ success: true, data: updated });
  });

  app.delete('/api/admin/reviews/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    db.deleteReview(req.params.id);
    db.logActivity(req.user.id, req.user.name, 'Deleted Review', 'Review', req.params.id);
    res.json({ success: true, message: 'Review deleted' });
  });

  // --- Gallery Media CRUD ---
  app.get('/api/admin/gallery', authenticateToken, (req, res) => {
    res.json({ success: true, data: db.getGalleryMedia() });
  });

  app.post('/api/admin/gallery', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN', 'EDITOR']), (req: any, res) => {
    const { imageUrl, category, caption, altText, isFeatured } = req.body;
    if (!imageUrl || !category) return res.status(400).json({ success: false, message: 'Image URL and category are required.' });

    const media = {
      id: 'gal-' + generateUUID(),
      imageUrl,
      category,
      caption: caption || '',
      altText: altText || caption || '',
      isFeatured: !!isFeatured,
      createdAt: new Date().toISOString()
    };

    db.addGalleryMedia(media);
    db.logActivity(req.user.id, req.user.name, 'Added Gallery Media', 'GalleryMedia', media.id);
    res.json({ success: true, data: media });
  });

  app.delete('/api/admin/gallery/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN', 'EDITOR']), (req: any, res) => {
    db.deleteGalleryMedia(req.params.id);
    db.logActivity(req.user.id, req.user.name, 'Deleted Gallery Media', 'GalleryMedia', req.params.id);
    res.json({ success: true, message: 'Gallery media deleted' });
  });

  // --- Dynamic settings ---
  app.get('/api/admin/settings', authenticateToken, (req, res) => {
    res.json({ success: true, data: db.getSettings() });
  });

  // Helper to resolve Google Maps short links (follows HTTP 301/302 redirects)
  async function resolveGoogleMapsUrl(url: string): Promise<string> {
    let currentUrl = url;
    const visited = new Set<string>();
    
    for (let i = 0; i < 5; i++) {
      if (visited.has(currentUrl)) break;
      visited.add(currentUrl);
      
      try {
        const response = await fetch(currentUrl, {
          method: 'GET',
          redirect: 'manual',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
          }
        });
        
        const location = response.headers.get('location');
        if (location) {
          currentUrl = new URL(location, currentUrl).toString();
        } else {
          break;
        }
      } catch (e) {
        break;
      }
    }
    return currentUrl;
  }

  // API to resolve map redirects for frontend
  app.get('/api/resolve-map-link', async (req, res) => {
    try {
      const { url } = req.query;
      if (!url || typeof url !== 'string') {
        return res.status(400).json({ error: 'Missing url parameter' });
      }
      const resolved = await resolveGoogleMapsUrl(url);
      res.json({ success: true, resolvedUrl: resolved });
    } catch (e: any) {
      res.status(500).json({ success: false, error: e.message });
    }
  });

  app.put('/api/admin/settings', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), async (req: any, res) => {
    try {
       const settingsToUpdate = { ...req.body };
       
       // If updating google_maps_link, automatically resolve if it's a short URL
       if (settingsToUpdate.google_maps_link && typeof settingsToUpdate.google_maps_link === 'string') {
         const link = settingsToUpdate.google_maps_link.trim();
         if (link.includes('maps.app.goo.gl') || link.includes('goo.gl/maps')) {
           try {
             const resolved = await resolveGoogleMapsUrl(link);
             if (resolved) {
               settingsToUpdate.google_maps_link = resolved;
             }
           } catch (err) {
             console.error('[Settings] Error resolving maps short URL:', err);
           }
         }
       }

       db.updateSettings(settingsToUpdate);
       db.logActivity(req.user.id, req.user.name, 'Updated settings', 'Setting', 'all');
       res.json({ success: true, message: 'Settings updated successfully' });
    } catch (e: any) {
       res.status(500).json({ success: false, message: e.message });
    }
  });

  // --- Admin Contact Messages ---
  app.get('/api/admin/contact-messages', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN', 'EDITOR']), (req, res) => {
    res.json({ success: true, data: db.getContactMessages() });
  });

  app.put('/api/admin/contact-messages/:id/read', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN', 'EDITOR']), (req: any, res) => {
    try {
      db.markContactMessageRead(req.params.id);
      db.logActivity(req.user.id, req.user.name, 'Marked Contact Message as Read', 'ContactMessage', req.params.id);
      res.json({ success: true, message: 'Message marked as read' });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  app.delete('/api/admin/contact-messages/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'CASHIER']), (req: any, res) => {
    try {
      db.deleteContactMessage(req.params.id);
      db.logActivity(req.user.id, req.user.name, 'Deleted Contact Message', 'ContactMessage', req.params.id);
      res.json({ success: true, message: 'Contact message deleted successfully' });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // --- Working hours ---
  app.get('/api/admin/working-hours', authenticateToken, (req, res) => {
    res.json({ success: true, data: db.getWorkingHours() });
  });

  app.put('/api/admin/working-hours/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req: any, res) => {
    const updated = db.updateWorkingHour(req.params.id, req.body);
    if (!updated) return res.status(404).json({ success: false, message: 'Working hour record not found' });
    db.logActivity(req.user.id, req.user.name, 'Updated Working Hours', 'WorkingHour', req.params.id);
    res.json({ success: true, data: updated });
  });

  // --- SEO Metadata CMS ---
  app.get('/api/admin/seo', authenticateToken, (req, res) => {
    res.json({ success: true, data: db.getSeoMetadata() });
  });

  app.put('/api/admin/seo/:id', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN', 'EDITOR']), (req: any, res) => {
    const updated = db.updateSeoMetadata(req.params.id, req.body);
    if (!updated) return res.status(404).json({ success: false, message: 'SEO metadata record not found' });
    db.logActivity(req.user.id, req.user.name, 'Updated SEO metadata', 'SeoMetadata', req.params.id);
    res.json({ success: true, data: updated });
  });

  // --- User Accounts ---
  app.get('/api/admin/users', authenticateToken, requireRole(['SUPER_ADMIN']), (req, res) => {
    res.json({ success: true, data: db.getUsers().map(({ passwordHash, ...u }) => u) });
  });

  app.post('/api/admin/users', authenticateToken, requireRole(['SUPER_ADMIN']), (req: any, res) => {
    const { name, email, password, phone, role } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ success: false, message: 'Missing name, email, password, or role' });
    }

    if (db.getUserByEmail(email)) {
      return res.status(400).json({ success: false, message: 'User with this email already exists' });
    }

    const newUser = {
      id: 'usr-' + generateUUID(),
      name,
      email,
      passwordHash: hashPassword(password),
      phone: phone || '',
      role: role as UserRole,
      status: 'ACTIVE' as const,
      lastLoginAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    db.addUser(newUser);
    db.logActivity(req.user.id, req.user.name, `Created admin user: ${name}`, 'User', newUser.id);
    res.json({ success: true, message: 'User account created successfully' });
  });

  app.put('/api/admin/users/:id', authenticateToken, requireRole(['SUPER_ADMIN']), (req: any, res) => {
    const { password, ...updates } = req.body;
    if (password) {
      updates.passwordHash = hashPassword(password);
    }
    const updated = db.updateUser(req.params.id, updates);
    if (!updated) return res.status(404).json({ success: false, message: 'User not found' });
    db.logActivity(req.user.id, req.user.name, `Updated admin user: ${updated.name}`, 'User', req.params.id);
    res.json({ success: true, message: 'User updated successfully' });
  });

  app.delete('/api/admin/users/:id', authenticateToken, requireRole(['SUPER_ADMIN']), (req: any, res) => {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot delete yourself!' });
    }
    db.deleteUser(req.params.id);
    db.logActivity(req.user.id, req.user.name, `Deleted admin user: ${req.params.id}`, 'User', req.params.id);
    res.json({ success: true, message: 'User deleted' });
  });

  // --- Activity logs ---
  app.get('/api/admin/activity-logs', authenticateToken, requireRole(['SUPER_ADMIN', 'ADMIN']), (req, res) => {
    res.json({ success: true, data: db.getActivityLogs() });
  });

  // --- VITE MIDDLEWARE FOR ASSET SERVING ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mustang Fries & Burger Full-Stack server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
