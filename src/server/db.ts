/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import Database from 'better-sqlite3';
import {
  User,
  UserRole,
  ActivityLog,
  MenuCategory,
  MenuItem,
  MenuItemVariant,
  ExtraTopping,
  Combo,
  Order,
  OrderItem,
  OrderTopping,
  Invoice,
  InvoiceItem,
  Payment,
  PaymentMethod,
  Review,
  WorkingHour,
  Setting,
  GalleryMedia,
  ContactMessage,
  SeoMetadata,
  TaxonomyNode,
  TaxonomyNodeType,
  OrderStatus,
  PaymentStatus,
  InvoiceStatus,
  ReviewStatus
} from '../types';

// Native Crypto Hashing helpers
export function hashPassword(password: string): string {
  const salt = 'mustang_fries_salt_2026';
  return crypto.createHmac('sha256', salt).update(password).digest('hex');
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function generateUUID(): string {
  return crypto.randomBytes(16).toString('hex');
}

// Data Store Interface
interface DataStore {
  users: User[];
  activityLogs: ActivityLog[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  menuItemVariants: MenuItemVariant[];
  extraToppings: ExtraTopping[];
  combos: Combo[];
  taxonomyNodes: TaxonomyNode[];
  orders: Order[];
  orderItems: OrderItem[];
  orderToppings: OrderTopping[];
  invoices: Invoice[];
  invoiceItems: InvoiceItem[];
  payments: Payment[];
  paymentMethods: PaymentMethod[];
  reviews: Review[];
  workingHours: WorkingHour[];
  settings: Setting[];
  galleryMedia: GalleryMedia[];
  contactMessages: ContactMessage[];
  seoMetadata: SeoMetadata[];
}

const DB_FILE_PATH = path.join(process.cwd(), 'db.json');
const DB_SQLITE_PATH = path.join(process.cwd(), 'db.sqlite');

class DatabaseService {
  private data!: DataStore;
  private sqliteDb!: any;

  constructor() {
    this.load();
  }

  private load() {
    try {
      this.sqliteDb = new Database(DB_SQLITE_PATH);
      
      // Initialize key-value style schema for direct document/record persistence
      this.sqliteDb.exec(`
        CREATE TABLE IF NOT EXISTS records (
          collection TEXT,
          id TEXT,
          data TEXT,
          PRIMARY KEY (collection, id)
        )
      `);

      const rowCountRow = this.sqliteDb.prepare("SELECT count(*) as count FROM records").get();
      const rowCount = rowCountRow ? rowCountRow.count : 0;

      if (rowCount === 0) {
        // SQLite database is currently empty.
        // Check if there is an existing legacy JSON database to auto-migrate.
        if (fs.existsSync(DB_FILE_PATH)) {
          console.log('[SQLite DB] Migrating legacy db.json data to SQLite store...');
          try {
            const raw = fs.readFileSync(DB_FILE_PATH, 'utf8');
            this.data = JSON.parse(raw);
            this.ensureCollections();
            this.saveToSqliteAll();
            console.log('[SQLite DB] Migration completed successfully.');
          } catch (migrateErr) {
            console.error('[SQLite DB] Failed migrating db.json, seeding new database:', migrateErr);
            this.data = this.getInitialSeedData();
            this.ensureCollections();
            this.saveToSqliteAll();
          }
        } else {
          console.log('[SQLite DB] No existing database. Seeding initial records...');
          this.data = this.getInitialSeedData();
          this.ensureCollections();
          this.saveToSqliteAll();
        }
      } else {
        console.log('[SQLite DB] Loading database tables from SQLite...');
        const allRecords = this.sqliteDb.prepare("SELECT collection, id, data FROM records").all();
        
        // Initialize an empty structure
        this.data = {} as any;
        this.ensureCollections(); // Populates all keys with empty arrays
        
        for (const row of allRecords) {
          try {
            const parsed = JSON.parse(row.data);
            const key = row.collection as keyof DataStore;
            if (this.data[key]) {
              (this.data[key] as any[]).push(parsed);
            }
          } catch (e) {
            console.error('[SQLite DB] Parse error on record row:', row, e);
          }
        }
        
        this.ensureCollections();
      }

      this.autoSeedAndHeal();
    } catch (e) {
      console.error('[SQLite DB] Failed to load SQLite database, falling back to db.json / in-memory:', e);
      if (fs.existsSync(DB_FILE_PATH)) {
        const raw = fs.readFileSync(DB_FILE_PATH, 'utf8');
        this.data = JSON.parse(raw);
      } else {
        this.data = this.getInitialSeedData();
      }
      this.ensureCollections();
      this.autoSeedAndHeal();
    }
  }

  private saveToSqliteAll() {
    if (!this.sqliteDb) return;
    try {
      const insertStmt = this.sqliteDb.prepare("INSERT OR REPLACE INTO records (collection, id, data) VALUES (?, ?, ?)");
      const deleteStmt = this.sqliteDb.prepare("DELETE FROM records");
      
      const runTransaction = this.sqliteDb.transaction((store: DataStore) => {
        deleteStmt.run(); // clear old rows
        for (const [colName, items] of Object.entries(store)) {
          if (Array.isArray(items)) {
            for (const item of items) {
              const id = item.id || 'gen-' + generateUUID();
              insertStmt.run(colName, id, JSON.stringify(item));
            }
          }
        }
      });
      runTransaction(this.data);
    } catch (e) {
      console.error('[SQLite DB] Failed to save database to SQLite file:', e);
    }
  }

  private ensureCollections() {
    const keys: (keyof DataStore)[] = [
      'users', 'activityLogs', 'categories', 'menuItems', 'menuItemVariants',
      'extraToppings', 'combos', 'taxonomyNodes', 'orders', 'orderItems', 'orderToppings',
      'invoices', 'invoiceItems', 'payments', 'paymentMethods', 'reviews',
      'workingHours', 'settings', 'galleryMedia', 'contactMessages', 'seoMetadata'
    ];
    for (const key of keys) {
      if (!this.data[key]) {
        (this.data as any)[key] = [];
      }
    }
  }

  private autoSeedAndHeal() {
    let hasSeededMenu = false;
    if (!this.data.categories || this.data.categories.length === 0) {
      console.log('[SQLite DB] Categories/Menu is empty! Auto-healing and seeding initial menu data...');
      const seed = this.getInitialSeedData();
      this.data.categories = seed.categories;
      this.data.menuItems = seed.menuItems;
      this.data.menuItemVariants = seed.menuItemVariants;
      this.data.extraToppings = seed.extraToppings;
      this.data.combos = seed.combos;
      if (!this.data.workingHours || this.data.workingHours.length === 0) {
        this.data.workingHours = seed.workingHours;
      }
      if (!this.data.paymentMethods || this.data.paymentMethods.length === 0) {
        this.data.paymentMethods = seed.paymentMethods;
      }
      if (!this.data.galleryMedia || this.data.galleryMedia.length === 0) {
        this.data.galleryMedia = seed.galleryMedia;
      }
      if (!this.data.reviews || this.data.reviews.length === 0) {
        this.data.reviews = seed.reviews;
      }
      if (!this.data.seoMetadata || this.data.seoMetadata.length === 0) {
        this.data.seoMetadata = seed.seoMetadata;
      }
      if (!this.data.users || this.data.users.length === 0) {
        this.data.users = seed.users;
      }
      hasSeededMenu = true;
    }

    // Ensure brand/SEO settings are dynamically populated if missing
    const defaultKeys = [
      { key: 'site_logo', value: '🍟', type: 'text', group: 'general' },
      { key: 'seo_meta_title', value: 'Mustang Fries & Burger', type: 'text', group: 'general' },
      { key: 'seo_meta_description', value: 'Hand-cooking the crispest double-fried potato chips, seasoned burger buns, spit roast grill chickens, and stone-baked pizza crusts with love in Kathmandu.', type: 'text', group: 'general' },
      { key: 'seo_meta_keywords', value: 'mustang fries, burger kathmandu, fast food nepal, Mandikhatar restaurant, loaded fries', type: 'text', group: 'general' },
      { key: 'seo_feature_image', value: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&q=80&w=1200', type: 'text', group: 'general' },
      { key: 'google_maps_link', value: 'https://maps.app.goo.gl/vvBKnLEaJwcma2cL8', type: 'text', group: 'contact' },
      { key: 'social_facebook', value: 'https://facebook.com/mustangfries', type: 'text', group: 'social' },
      { key: 'social_instagram', value: 'https://instagram.com/mustangfries', type: 'text', group: 'social' },
      { key: 'social_tiktok', value: 'https://tiktok.com/@mustangfries', type: 'text', group: 'social' },
      { key: 'social_youtube', value: '', type: 'text', group: 'social' }
    ];
    
    let hasDeduplicated = false;
    for (const [colName, items] of Object.entries(this.data)) {
      if (Array.isArray(items)) {
        const seen = new Set<string>();
        const uniqueItems = [];
        for (const item of items) {
          const id = item.id;
          if (id) {
            if (!seen.has(id)) {
              seen.add(id);
              uniqueItems.push(item);
            }
          } else {
            uniqueItems.push(item);
          }
        }
        if (uniqueItems.length !== items.length) {
          console.log(`[SQLite DB] Deduplicated ${items.length - uniqueItems.length} duplicate items from collection "${colName}"`);
          (this.data as any)[colName] = uniqueItems;
          hasDeduplicated = true;
        }
      }
    }

    if (this.data.settings) {
      const nowStr = new Date().toISOString();
      let hasChanges = false;
      for (const dk of defaultKeys) {
        const existing = this.data.settings.find(s => s.key === dk.key);
        if (!existing) {
          this.data.settings.push({
            id: 'cfg-' + dk.key,
            key: dk.key,
            value: dk.value,
            type: dk.type as any,
            group: dk.group as any,
            createdAt: nowStr,
            updatedAt: nowStr
          });
          hasChanges = true;
        } else if (dk.key === 'google_maps_link' && (
          existing.value === 'https://maps.google.com/?q=Ektabasti+Mandikhatar+Kathmandu' || 
          existing.value === 'https://maps.app.goo.gl/arn95CPhnQxxASUy7' || 
          existing.value.includes('cid=13834063835557574723') || 
          !existing.value
        )) {
          existing.value = dk.value;
          existing.updatedAt = nowStr;
          hasChanges = true;
        }
      }
      if (hasChanges || hasSeededMenu || hasDeduplicated) {
        this.save();
      }
    } else if (hasSeededMenu || hasDeduplicated) {
      this.save();
    }
  }

  public save() {
    // 1. Write immediately to SQLite file
    this.saveToSqliteAll();

    // 2. Write backup JSON as an exportable/readable backup file
    try {
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (e) {
      console.error('[SQLite DB] Failed to write fallback db.json:', e);
    }
  }

  // Generic accessors
  public getStore(): DataStore {
    return this.data;
  }

  // --- REPOSITORIES ---

  // Users
  public getUsers() { return this.data.users; }
  public getUserById(id: string) { return this.data.users.find(u => u.id === id); }
  public getUserByEmail(email: string) { return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase()); }
  public addUser(user: User) {
    this.data.users.push(user);
    this.save();
  }
  public updateUser(id: string, updates: Partial<User>) {
    const idx = this.data.users.findIndex(u => u.id === id);
    if (idx !== -1) {
      this.data.users[idx] = { ...this.data.users[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save();
      return this.data.users[idx];
    }
    return null;
  }
  public deleteUser(id: string) {
    this.data.users = this.data.users.filter(u => u.id !== id);
    this.save();
  }

  // Categories
  public getCategories() { return this.data.categories.sort((a, b) => a.sortOrder - b.sortOrder); }
  public getCategoryById(id: string) { return this.data.categories.find(c => c.id === id); }
  public getCategoryBySlug(slug: string) { return this.data.categories.find(c => c.slug === slug); }
  public addCategory(cat: MenuCategory) {
    this.data.categories.push(cat);
    this.save();
  }
  public updateCategory(id: string, updates: Partial<MenuCategory>) {
    const idx = this.data.categories.findIndex(c => c.id === id);
    if (idx !== -1) {
      this.data.categories[idx] = { ...this.data.categories[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save();
      return this.data.categories[idx];
    }
    return null;
  }
  public deleteCategory(id: string) {
    this.data.categories = this.data.categories.filter(c => c.id !== id);
    this.save();
  }

  // Menu Items & Variants
  public getMenuItems() { return this.data.menuItems.sort((a, b) => a.sortOrder - b.sortOrder); }
  public getMenuItemById(id: string) { return this.data.menuItems.find(m => m.id === id); }
  public getMenuItemBySlug(slug: string) { return this.data.menuItems.find(m => m.slug === slug); }
  public addMenuItem(item: MenuItem) {
    this.data.menuItems.push(item);
    this.save();
  }
  public updateMenuItem(id: string, updates: Partial<MenuItem>) {
    const idx = this.data.menuItems.findIndex(m => m.id === id);
    if (idx !== -1) {
      this.data.menuItems[idx] = { ...this.data.menuItems[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save();
      return this.data.menuItems[idx];
    }
    return null;
  }
  public deleteMenuItem(id: string) {
    this.data.menuItems = this.data.menuItems.filter(m => m.id !== id);
    // clean variants too
    this.data.menuItemVariants = this.data.menuItemVariants.filter(v => v.menuItemId !== id);
    this.save();
  }

  public getMenuItemVariants(itemId: string) {
    return this.data.menuItemVariants.filter(v => v.menuItemId === itemId).sort((a, b) => a.sortOrder - b.sortOrder);
  }
  public addMenuItemVariant(v: MenuItemVariant) {
    this.data.menuItemVariants.push(v);
    this.save();
  }
  public deleteMenuItemVariants(itemId: string) {
    this.data.menuItemVariants = this.data.menuItemVariants.filter(v => v.menuItemId !== itemId);
    this.save();
  }

  // Extra Toppings
  public getExtraToppings() { return this.data.extraToppings.sort((a, b) => a.sortOrder - b.sortOrder); }
  public getToppingById(id: string) { return this.data.extraToppings.find(t => t.id === id); }
  public addTopping(t: ExtraTopping) {
    this.data.extraToppings.push(t);
    this.save();
  }
  public updateTopping(id: string, updates: Partial<ExtraTopping>) {
    const idx = this.data.extraToppings.findIndex(t => t.id === id);
    if (idx !== -1) {
      this.data.extraToppings[idx] = { ...this.data.extraToppings[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save();
      return this.data.extraToppings[idx];
    }
    return null;
  }
  public deleteTopping(id: string) {
    this.data.extraToppings = this.data.extraToppings.filter(t => t.id !== id);
    this.save();
  }

  // Combos
  public getCombos() { return this.data.combos.sort((a, b) => a.sortOrder - b.sortOrder); }
  public getComboById(id: string) { return this.data.combos.find(c => c.id === id); }
  public getComboBySlug(slug: string) { return this.data.combos.find(c => c.slug === slug); }
  public addCombo(c: Combo) {
    this.data.combos.push(c);
    this.save();
  }
  public updateCombo(id: string, updates: Partial<Combo>) {
    const idx = this.data.combos.findIndex(c => c.id === id);
    if (idx !== -1) {
      this.data.combos[idx] = { ...this.data.combos[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save();
      return this.data.combos[idx];
    }
    return null;
  }
  public deleteCombo(id: string) {
    this.data.combos = this.data.combos.filter(c => c.id !== id);
    this.save();
  }

  // Orders
  public getOrders() { return this.data.orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); }
  public getOrderById(id: string) {
    const order = this.data.orders.find(o => o.id === id);
    if (order) {
      const items = this.data.orderItems.filter(i => i.orderId === order.id).map(item => {
        const toppings = this.data.orderToppings.filter(t => t.orderItemId === item.id);
        return { ...item, toppings };
      });
      return { ...order, items };
    }
    return null;
  }
  public addOrder(order: Order, items: { item: OrderItem; toppings: OrderTopping[] }[]) {
    this.data.orders.push(order);
    for (const entry of items) {
      this.data.orderItems.push(entry.item);
      for (const t of entry.toppings) {
        this.data.orderToppings.push(t);
      }
    }
    this.save();
  }
  public updateOrderStatus(id: string, status: OrderStatus) {
    const idx = this.data.orders.findIndex(o => o.id === id);
    if (idx !== -1) {
      this.data.orders[idx].orderStatus = status;
      this.data.orders[idx].updatedAt = new Date().toISOString();
      this.save();
      return this.data.orders[idx];
    }
    return null;
  }
  public updateOrderPaymentStatus(id: string, status: PaymentStatus) {
    const idx = this.data.orders.findIndex(o => o.id === id);
    if (idx !== -1) {
      this.data.orders[idx].paymentStatus = status;
      this.data.orders[idx].updatedAt = new Date().toISOString();
      this.save();
      return this.data.orders[idx];
    }
    return null;
  }
  public deleteOrder(id: string) {
    this.data.orders = this.data.orders.filter(o => o.id !== id);
    this.save();
  }

  // Invoices
  public getInvoices() { return this.data.invoices.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); }
  public getInvoiceById(id: string) {
    const invoice = this.data.invoices.find(i => i.id === id);
    if (invoice) {
      const items = this.data.invoiceItems.filter(i => i.invoiceId === invoice.id);
      return { ...invoice, items };
    }
    return null;
  }
  public getInvoiceByNumber(num: string) {
    const invoice = this.data.invoices.find(i => i.invoiceNumber.toLowerCase() === num.toLowerCase());
    if (invoice) {
      const items = this.data.invoiceItems.filter(i => i.invoiceId === invoice.id);
      return { ...invoice, items };
    }
    return null;
  }
  public addInvoice(invoice: Invoice, items: InvoiceItem[]) {
    this.data.invoices.push(invoice);
    for (const item of items) {
      this.data.invoiceItems.push(item);
    }
    this.save();
  }
  public updateInvoiceStatus(id: string, status: InvoiceStatus, paymentStatus?: PaymentStatus) {
    const idx = this.data.invoices.findIndex(i => i.id === id);
    if (idx !== -1) {
      this.data.invoices[idx].invoiceStatus = status;
      if (paymentStatus) {
        this.data.invoices[idx].paymentStatus = paymentStatus;
        if (paymentStatus === 'PAID') {
          this.data.invoices[idx].paidAt = new Date().toISOString();
        }
      }
      this.data.invoices[idx].updatedAt = new Date().toISOString();
      this.save();
      return this.data.invoices[idx];
    }
    return null;
  }
  public deleteInvoice(id: string) {
    this.data.invoices = this.data.invoices.filter(i => i.id !== id);
    this.save();
  }

  // Payments
  public getPayments() { return this.data.payments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); }
  public getPaymentById(id: string) { return this.data.payments.find(p => p.id === id); }
  public getPaymentsByInvoiceId(invoiceId: string) { return this.data.payments.filter(p => p.invoiceId === invoiceId); }
  public addPayment(payment: Payment) {
    this.data.payments.push(payment);
    this.save();
  }
  public updatePaymentStatus(id: string, status: 'PENDING' | 'PAID' | 'REJECTED' | 'FAILED', verifiedBy?: string, notes?: string) {
    const idx = this.data.payments.findIndex(p => p.id === id);
    if (idx !== -1) {
      this.data.payments[idx].paymentStatus = status;
      this.data.payments[idx].updatedAt = new Date().toISOString();
      if (verifiedBy) this.data.payments[idx].verifiedBy = verifiedBy;
      if (notes) this.data.payments[idx].notes = notes;
      if (status === 'PAID') this.data.payments[idx].paidAt = new Date().toISOString();
      this.save();
      return this.data.payments[idx];
    }
    return null;
  }
  public deletePayment(id: string) {
    this.data.payments = this.data.payments.filter(p => p.id !== id);
    this.save();
  }

  // Payment Methods
  public getPaymentMethods() { return this.data.paymentMethods.sort((a, b) => a.sortOrder - b.sortOrder); }
  public getPaymentMethodById(id: string) { return this.data.paymentMethods.find(p => p.id === id); }
  public addPaymentMethod(pm: PaymentMethod) {
    this.data.paymentMethods.push(pm);
    this.save();
  }
  public updatePaymentMethod(id: string, updates: Partial<PaymentMethod>) {
    const idx = this.data.paymentMethods.findIndex(p => p.id === id);
    if (idx !== -1) {
      this.data.paymentMethods[idx] = { ...this.data.paymentMethods[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save();
      return this.data.paymentMethods[idx];
    }
    return null;
  }
  public deletePaymentMethod(id: string) {
    this.data.paymentMethods = this.data.paymentMethods.filter(p => p.id !== id);
    this.save();
  }

  // Taxonomy Nodes
  public getTaxonomyNodes() { return this.data.taxonomyNodes.sort((a, b) => a.sortOrder - b.sortOrder); }
  public getTaxonomyNodeById(id: string) { return this.data.taxonomyNodes.find(t => t.id === id); }
  public addTaxonomyNode(node: TaxonomyNode) {
    this.data.taxonomyNodes.push(node);
    this.save();
  }
  public updateTaxonomyNode(id: string, updates: Partial<TaxonomyNode>) {
    const idx = this.data.taxonomyNodes.findIndex(t => t.id === id);
    if (idx !== -1) {
      this.data.taxonomyNodes[idx] = { ...this.data.taxonomyNodes[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save();
      return this.data.taxonomyNodes[idx];
    }
    return null;
  }
  public deleteTaxonomyNode(id: string) {
    // Collect all descendant IDs to delete them as well (cascade)
    const idsToDelete = new Set<string>();
    const collectDescendants = (parentId: string) => {
      idsToDelete.add(parentId);
      const children = this.data.taxonomyNodes.filter(n => n.parentId === parentId);
      for (const child of children) {
        collectDescendants(child.id);
      }
    };
    collectDescendants(id);
    
    this.data.taxonomyNodes = this.data.taxonomyNodes.filter(t => !idsToDelete.has(t.id));
    this.save();
  }

  // Reviews
  public getReviews() { return this.data.reviews.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); }
  public getApprovedReviews() { return this.data.reviews.filter(r => r.status === 'APPROVED').sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); }
  public addReview(review: Review) {
    this.data.reviews.push(review);
    this.save();
  }
  public updateReviewStatus(id: string, status: ReviewStatus, isFeatured?: boolean, adminReply?: string | null) {
    const idx = this.data.reviews.findIndex(r => r.id === id);
    if (idx !== -1) {
      this.data.reviews[idx].status = status;
      if (isFeatured !== undefined) this.data.reviews[idx].isFeatured = isFeatured;
      if (adminReply !== undefined) this.data.reviews[idx].adminReply = adminReply;
      this.data.reviews[idx].updatedAt = new Date().toISOString();
      this.save();
      return this.data.reviews[idx];
    }
    return null;
  }
  public deleteReview(id: string) {
    this.data.reviews = this.data.reviews.filter(r => r.id !== id);
    this.save();
  }

  // Working Hours
  public getWorkingHours() { return this.data.workingHours.sort((a, b) => a.sortOrder - b.sortOrder); }
  public updateWorkingHour(id: string, updates: Partial<WorkingHour>) {
    const idx = this.data.workingHours.findIndex(w => w.id === id);
    if (idx !== -1) {
      this.data.workingHours[idx] = { ...this.data.workingHours[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save();
      return this.data.workingHours[idx];
    }
    return null;
  }

  // Gallery
  public getGalleryMedia() { return this.data.galleryMedia.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); }
  public addGalleryMedia(media: GalleryMedia) {
    this.data.galleryMedia.push(media);
    this.save();
  }
  public deleteGalleryMedia(id: string) {
    this.data.galleryMedia = this.data.galleryMedia.filter(m => m.id !== id);
    this.save();
  }

  // SEO Metadata
  public getSeoMetadata() { return this.data.seoMetadata; }
  public getSeoMetadataByPage(pageType: SeoMetadata['pageType'], pageSlug = '') {
    return this.data.seoMetadata.find(s => s.pageType === pageType && s.pageSlug === pageSlug);
  }
  public updateSeoMetadata(id: string, updates: Partial<SeoMetadata>) {
    const idx = this.data.seoMetadata.findIndex(s => s.id === id);
    if (idx !== -1) {
      this.data.seoMetadata[idx] = { ...this.data.seoMetadata[idx], ...updates, updatedAt: new Date().toISOString() };
      this.save();
      return this.data.seoMetadata[idx];
    }
    return null;
  }

  // Settings
  public getSettings() { return this.data.settings; }
  public getSettingByKey(key: string) { return this.data.settings.find(s => s.key === key); }
  public updateSettings(keyValues: Record<string, string>) {
    for (const [key, value] of Object.entries(keyValues)) {
      const idx = this.data.settings.findIndex(s => s.key === key);
      if (idx !== -1) {
        this.data.settings[idx].value = value;
        this.data.settings[idx].updatedAt = new Date().toISOString();
      } else {
        this.data.settings.push({
          id: generateUUID(),
          key,
          value,
          type: 'text',
          group: 'general',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      }
    }
    this.save();
  }

  // Contact Messages
  public getContactMessages() { return this.data.contactMessages.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); }
  public addContactMessage(msg: ContactMessage) {
    this.data.contactMessages.push(msg);
    this.save();
  }
  public markContactMessageRead(id: string) {
    const idx = this.data.contactMessages.findIndex(m => m.id === id);
    if (idx !== -1) {
      this.data.contactMessages[idx].isRead = true;
      this.save();
    }
  }
  public deleteContactMessage(id: string) {
    const idx = this.data.contactMessages.findIndex(m => m.id === id);
    if (idx !== -1) {
      this.data.contactMessages.splice(idx, 1);
      this.save();
    }
  }

  // Activity Logs
  public getActivityLogs() { return this.data.activityLogs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); }
  public logActivity(userId: string | null, userName: string | null, action: string, entityType: string, entityId: string, metadata: any = {}, ipAddress = '127.0.0.1', userAgent = '') {
    const log: ActivityLog = {
      id: generateUUID(),
      userId,
      userName,
      action,
      entityType,
      entityId,
      metadata: JSON.stringify(metadata),
      ipAddress,
      userAgent,
      createdAt: new Date().toISOString()
    };
    this.data.activityLogs.push(log);
    this.save();
  }

  // Generate unique order/invoice numbers
  public getNextOrderNumber(): string {
    const now = new Date();
    const prefix = `MFB-ORD-${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, '0')}`;
    const count = this.data.orders.filter(o => o.orderNumber.startsWith(prefix)).length + 1;
    return `${prefix}-${count.toString().padStart(4, '0')}`;
  }

  public getNextInvoiceNumber(): string {
    const now = new Date();
    const prefix = `MFB-${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, '0')}`;
    const count = this.data.invoices.filter(i => i.invoiceNumber.startsWith(prefix)).length + 1;
    return `${prefix}-${count.toString().padStart(4, '0')}`;
  }

  // --- INITIAL SEEDING LOGIC ---
  private getInitialSeedData(): DataStore {
    const nowStr = new Date().toISOString();

    // Default Super Admin User
    const adminUser: User = {
      id: 'usr-superadmin',
      name: 'Super Admin',
      email: process.env.SEED_ADMIN_EMAIL || 'mustangfriesburger@gmail.com',
      passwordHash: hashPassword(process.env.SEED_ADMIN_PASSWORD || 'Mustang@Fb62'),
      phone: '+977 9808089844',
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
      lastLoginAt: null,
      createdAt: nowStr,
      updatedAt: nowStr
    };

    // 13 Menu Categories
    const categories: MenuCategory[] = [
      { id: 'cat-burgers', name: 'Burgers', slug: 'burgers', description: 'Every burger comes with a side of crispy golden chips when dining in.', imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=400', sortOrder: 1, isActive: true, seoTitle: 'Juicy Gourmet Burgers in Mandikhatar | Mustang Fries & Burger', seoDescription: 'Enjoy Kathmandu\'s finest gourmet burgers, served fresh with in-house sauces and custom toppings. Located in Ektabasti, Mandikhatar.', createdAt: nowStr, updatedAt: nowStr },
      { id: 'cat-fries', name: 'Fries', slug: 'fries', description: 'Fresh, crispy fries, from plain and peri-peri to cheesy loaded boxes.', imageUrl: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&q=80&w=400', sortOrder: 2, isActive: true, seoTitle: 'Signature Loaded Fries Kathmandu | Mustang Fries & Burger', seoDescription: 'Savor our crispy Tornado fries, peri-peri specials, or the ultimate Meat Lovers Loaded Fries in Kathmandu.', createdAt: nowStr, updatedAt: nowStr },
      { id: 'cat-chips', name: 'Chips', slug: 'chips', description: 'Crispy hand-cut chips with masala, loaded cheese, or Mustang special flavorings.', imageUrl: 'https://images.unsplash.com/photo-1518047601542-79f18c655718?auto=format&fit=crop&q=80&w=400', sortOrder: 3, isActive: true, seoTitle: 'Crispy Mustang Special Chips | Best Hand-cut Chips Kathmandu', seoDescription: 'Try our hand-cut specialty chips, spiced with our secret Mustang masala blend or topped with creamy cheese sauce.', createdAt: nowStr, updatedAt: nowStr },
      { id: 'cat-pizza', name: 'Pizza', slug: 'pizza', description: 'Stone-baked pizzas featuring local spices and rich mozzarella toppings.', imageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=400', sortOrder: 4, isActive: true, seoTitle: 'Fresh Stone-baked Pizza in Ektabasti | Mustang Fries & Burger', seoDescription: 'Explore our authentic 10-inch and 12-inch stone-baked pizzas, topped with premium cheese and fresh local ingredients.', createdAt: nowStr, updatedAt: nowStr },
      { id: 'cat-hot-dogs', name: 'Hot Dogs', slug: 'hot-dogs', description: 'Sizzling grilled hot dogs loaded with relish, cheese, and special barbecue sauces.', imageUrl: 'https://images.unsplash.com/photo-1619740455993-9e612b1af08a?auto=format&fit=crop&q=80&w=400', sortOrder: 5, isActive: true, seoTitle: 'Gourmet Loaded Hot Dogs Kathmandu | Mustang Fries & Burger', seoDescription: 'Deliciously grilled hot dogs, BLT specials, and cheesy sausage dogs crafted with local Kathmandu flavors.', createdAt: nowStr, updatedAt: nowStr },
      { id: 'cat-sandwiches', name: 'Sandwiches', slug: 'sandwiches', description: 'Gourmet toasted sandwiches loaded with grilled chicken, salami, ham, or cheese steak fillings.', imageUrl: 'https://images.unsplash.com/photo-1521390188846-e2a3a97453a0?auto=format&fit=crop&q=80&w=400', sortOrder: 6, isActive: true, seoTitle: 'Toasted Sandwiches & Philly Steaks in Mandikhatar', seoDescription: 'Feast on our hearty Chicken Tandoori, Ham & Cheese, or legendary Philly Chicken & Cheese Steak sandwiches.', createdAt: nowStr, updatedAt: nowStr },
      { id: 'cat-wings', name: 'Wings', slug: 'wings', description: 'Juicy, saucy chicken wings glazed with Buffalo, Teriyaki, BBQ, or Grill Spices.', imageUrl: 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&q=80&w=400', sortOrder: 7, isActive: true, seoTitle: 'Spicy Buffalo & Barbecue Wings in Kathmandu | Mustang Fries', seoDescription: 'Choose from 4 or 8 pieces of glazed wings in spicy, smoky BBQ, sweet teriyaki, or fire-grilled seasoning.', createdAt: nowStr, updatedAt: nowStr },
      { id: 'cat-salad', name: 'Salads', slug: 'salad', description: 'Fresh, crunchy garden and grilled chicken salads for a lighter meal option.', imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=400', sortOrder: 8, isActive: true, seoTitle: 'Fresh Garden & Chicken Salads | Healthy Eating Mandikhatar', seoDescription: 'Light and refreshing garden greens or grilled breast salads with custom olive oil and herb dressings.', createdAt: nowStr, updatedAt: nowStr },
      { id: 'cat-snacks', name: 'Snacks', slug: 'snacks', description: 'Quick bites including golden nuggets, sausage sticks, and garlic toasts.', imageUrl: 'https://images.unsplash.com/photo-1541532713592-79a0317b6b77?auto=format&fit=crop&q=80&w=400', sortOrder: 9, isActive: true, seoTitle: 'Crispy Snack Bites & Appetizers Kathmandu | Mustang Fries', seoDescription: 'Order tasty side bites like Chicken Nuggets, Garlic Bread, and Chilli Cheese Toast.', createdAt: nowStr, updatedAt: nowStr },
      { id: 'cat-drinks', name: 'Drinks', slug: 'drinks', description: 'Hot tea, premium coffees, masala cokes, lemonade, and soft cold drinks.', imageUrl: 'https://images.unsplash.com/photo-1497534446932-c925b458314e?auto=format&fit=crop&q=80&w=400', sortOrder: 10, isActive: true, seoTitle: 'Refreshing Cold & Hot Drinks | Cafe Menu Mandikhatar', seoDescription: 'Quench your thirst with lemon teas, cold coffees, masala cokes, and fresh lime sodas.', createdAt: nowStr, updatedAt: nowStr },
      { id: 'cat-extra-toppings', name: 'Toppings', slug: 'toppings', description: 'Add-on toppings to customize your burgers, pizzas, or loaded fries.', imageUrl: 'https://images.unsplash.com/photo-1516685018646-549198525c1b?auto=format&fit=crop&q=80&w=400', sortOrder: 11, isActive: true, seoTitle: 'Custom Toppings & Sauces | Mustang Fries & Burger', seoDescription: 'Customize your burger or fries with extra bacon, melted cheese sauce, black olives, or jalapeños.', createdAt: nowStr, updatedAt: nowStr },
      { id: 'cat-advance', name: 'Advance Orders', slug: 'advance-orders', description: 'Special whole chicken and 12-inch pizza orders, prepared on 4-5 hours advance request.', imageUrl: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?auto=format&fit=crop&q=80&w=400', sortOrder: 12, isActive: true, seoTitle: 'Advance Order Oven Grilled Whole Chicken Kathmandu', seoDescription: 'Order our whole spit-fired spicy grilled chicken, seasoned and slow-cooked to perfection. Require 4 hours notice.', createdAt: nowStr, updatedAt: nowStr },
      { id: 'cat-combos', name: 'Combos', slug: 'combos', description: 'Pocket-friendly student deals, couple sharing meals, and loaded combo packs.', imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=400', sortOrder: 13, isActive: true, seoTitle: 'Value Sharing Combos & Student Deals Kathmandu | Mustang Fries', seoDescription: 'Save big with our customized sharing platters, couple burger-fries meals, and student party packages.', createdAt: nowStr, updatedAt: nowStr }
    ];

    // Menu Items
    const menuItems: MenuItem[] = [];
    const variants: MenuItemVariant[] = [];

    // --- BURGERS ---
    const burgersData = [
      { id: 'b-veg', title: 'Veg Burger', price: 150, desc: 'Healthy vegetarian patty made with fresh garden veggies and herbs.' },
      { id: 'b-shroom', title: 'Crunchy Mushroom', price: 180, desc: 'Crispy fried gourmet mushroom patty with our signature garlic mayo sauce.' },
      { id: 'b-chk', title: 'Chicken Burger', price: 200, desc: 'Juicy, flame-grilled ground chicken breast patty with crispy lettuce.' },
      { id: 'b-crunch', title: 'Crunchy Chicken', price: 220, desc: 'Crispy fried golden chicken breast with melted cheddar slice.' },
      { id: 'b-grill', title: 'Grilled Chicken', price: 240, desc: 'Fresh chicken breast grilled on fire with our spice marinade.' },
      { id: 'b-spicy', title: 'Spicy Chicken', price: 250, desc: 'Fire-spiced crispy chicken breast with spicy cayenne mayo and jalapeños.', isSpicy: true, spiceLevel: 2 },
      { id: 'b-dbl-chs', title: 'Double Cheese', price: 280, desc: 'Double gourmet beef or chicken patty with dual melted American cheddar layers.' },
      { id: 'b-mex', title: 'Mexican Chicken', price: 280, desc: 'Zesty burger loaded with melted cheese sauce, tangy fresh salsa, sweet & spicy dressing.' },
      { id: 'b-ham', title: 'Ham Burger', price: 280, desc: 'Wood-smoked ham layered with pickle, dynamic cheese, and special mustard sauce.' },
      { id: 'b-tandoori', title: 'Tandoori Chicken', price: 320, desc: 'Traditional fire-roasted tandoori chicken chunks with dynamic coriander chutney.' },
      { id: 'b-hawaii', title: 'Chicken Hawaiian', price: 340, desc: 'Grilled chicken topped with juicy caramelized pineapple rings, sweet BBQ glaze, and cheese.' },
      { id: 'b-dbl-ham', title: 'Double Ham & Cheese', price: 360, desc: 'Extra loaded double smoked ham slices with dual cheddar cheese layers.' },
      { id: 'b-steak', title: 'Chicken Steak', price: 380, desc: 'Thick-cut grilled chicken steak served in a bun with heavy creamy mozzarella cheese.' },
      { id: 'b-lovers', title: 'Meat Lovers', price: 420, desc: 'The ultimate burger: thick chicken steak, smoked ham, crispy bacon, cheese & stuffed fries.' }
    ];

    burgersData.forEach((b, i) => {
      menuItems.push({
        id: b.id,
        categoryId: 'cat-burgers',
        title: b.title,
        slug: b.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        shortDescription: b.desc,
        description: b.desc + ' Served with a complimentary side of crispy chips when dining in at Ektabasti, Kathmandu.',
        price: b.price,
        discountPrice: b.id === 'b-lovers' ? 390 : b.id === 'b-grill' ? 220 : null,
        imageUrl: `https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=400`,
        videoUrl: null,
        isVeg: b.id === 'b-veg' || b.id === 'b-shroom',
        isSpicy: !!(b as any).isSpicy,
        spiceLevel: (b as any).spiceLevel || 0,
        isFeatured: b.id === 'b-lovers' || b.id === 'b-mex' || b.id === 'b-tandoori',
        isBestseller: b.id === 'b-lovers' || b.id === 'b-mex' || b.id === 'b-grill',
        isAvailable: true,
        isAdvanceOrder: false,
        advanceOrderNote: null,
        preparationTime: '12 mins',
        sortOrder: i + 1,
        seoTitle: `${b.title} in Mandikhatar, Kathmandu | Mustang Fries & Burger`,
        seoDescription: `${b.title}: ${b.desc} Hot and fresh fast food delivery in Kathmandu.`,
        createdAt: nowStr,
        updatedAt: nowStr
      });
    });

    // --- FRIES ---
    const friesData = [
      { id: 'f-torn', title: 'Tornado Fries (2 pcs)', price: 80, desc: 'Spiral-cut golden potatoes on skewers, spiced with local dry rubs.' },
      { id: 'f-sm', title: 'French Fries (Small)', price: 100, desc: 'Crispy salted classic cut fries.' },
      { id: 'f-md', title: 'French Fries (Medium)', price: 180, desc: 'Crispy salted classic cut fries - medium sharing size.' },
      { id: 'f-chs-torn', title: 'Cheesy Tornado Fries', price: 150, desc: 'Spiral-cut tornado skewers drizzled with rich cheddar cheese sauce.' },
      { id: 'f-masala', title: 'Masala Fries', price: 180, desc: 'Hot fries tossed in a custom Kathmandu masala dry spice mix.' },
      { id: 'f-load', title: 'Loaded Fries', price: 180, desc: 'Crispy fries topped with minced sausage, dynamic house sauces, and spring onions.' },
      { id: 'f-nacho', title: 'Nacho Fries', price: 200, desc: 'Spiced fries topped with crunchy tortilla chips, jalapenos, and salsa.' },
      { id: 'f-peri', title: 'Peri Peri Fries', price: 220, desc: 'Super spicy fries tossed in imported African peri-peri chili mix.', isSpicy: true, spiceLevel: 2 },
      { id: 'f-chs-fr', title: 'Cheesy French Fries', price: 250, desc: 'Generous serving of golden fries loaded with double liquid cheese sauce.' },
      { id: 'f-chs-load', title: 'Cheesy Loaded Fries', price: 280, desc: 'Loaded fries topped with minced sausages and heavily covered in cheese sauce.' },
      { id: 'f-bac-load', title: 'Chicken & Bacon Loaded Fries', price: 300, desc: 'Golden fries loaded with grilled chicken strips, crispy bacon bits, and dual house dressings.' },
      { id: 'f-lovers-load', title: 'Meat Lovers Loaded Fries', price: 340, desc: 'Ultimate loaded platter with grilled chicken, bacon, ham, chicken sausage, buff salami & cheese sauce.' }
    ];

    friesData.forEach((f, i) => {
      menuItems.push({
        id: f.id,
        categoryId: 'cat-fries',
        title: f.title,
        slug: f.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        shortDescription: f.desc,
        description: f.desc + ' Prepared fresh with premium vegetable oil and served sizzling hot.',
        price: f.price,
        discountPrice: f.id === 'f-lovers-load' ? 320 : null,
        imageUrl: `https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&q=80&w=400`,
        videoUrl: null,
        isVeg: f.id !== 'f-load' && f.id !== 'f-chs-load' && f.id !== 'f-bac-load' && f.id !== 'f-lovers-load',
        isSpicy: !!(f as any).isSpicy,
        spiceLevel: (f as any).spiceLevel || 0,
        isFeatured: f.id === 'f-lovers-load' || f.id === 'f-load',
        isBestseller: f.id === 'f-lovers-load' || f.id === 'f-load' || f.id === 'f-sm',
        isAvailable: true,
        isAdvanceOrder: false,
        advanceOrderNote: null,
        preparationTime: '8 mins',
        sortOrder: i + 1,
        seoTitle: `${f.title} in Ektabasti Kathmandu | Mustang Fries & Burger`,
        seoDescription: `${f.title}: ${f.desc} Best crispy fries in Mandikhatar, Kathmandu.`,
        createdAt: nowStr,
        updatedAt: nowStr
      });
    });

    // --- CHIPS ---
    const chipsData = [
      { id: 'ch-crunch', title: 'Crunchy Chips', price: 160, desc: 'Super crispy house-sliced potato chips.' },
      { id: 'ch-masala', title: 'Masala Chips', price: 180, desc: 'House chips tossed with hot Nepali spices.' },
      { id: 'ch-load', title: 'Loaded Chips', price: 180, desc: 'Chips loaded with seasoned toppings and spicy sauces.' },
      { id: 'ch-peri', title: 'Peri Peri Chips', price: 200, desc: 'Crispy potato chips tossed with hot peri-peri fire spice.' },
      { id: 'ch-chs', title: 'Cheesy Chips', price: 180, desc: 'Crispy house chips baked with a thick cheese drizzle.' },
      { id: 'ch-spec', title: 'Mustang Special Chips', price: 250, desc: 'Double crispy potato chips seasoned in our secret Himalayan masala blend.' }
    ];

    chipsData.forEach((c, i) => {
      menuItems.push({
        id: c.id,
        categoryId: 'cat-chips',
        title: c.title,
        slug: c.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        shortDescription: c.desc,
        description: c.desc + ' Perfect crispy snack crafted from selected local potatoes.',
        price: c.price,
        discountPrice: null,
        imageUrl: `https://images.unsplash.com/photo-1518047601542-79f18c655718?auto=format&fit=crop&q=80&w=400`,
        videoUrl: null,
        isVeg: c.id !== 'ch-load',
        isSpicy: c.id === 'ch-spec' || c.id === 'ch-peri',
        spiceLevel: c.id === 'ch-peri' ? 2 : c.id === 'ch-spec' ? 1 : 0,
        isFeatured: c.id === 'ch-spec',
        isBestseller: c.id === 'ch-spec',
        isAvailable: true,
        isAdvanceOrder: false,
        advanceOrderNote: null,
        preparationTime: '10 mins',
        sortOrder: i + 1,
        seoTitle: `${c.title} Mandikhatar | Mustang Fries & Burger`,
        seoDescription: `${c.title}: ${c.desc} Hand-crafted crispy chips delivery in Kathmandu.`,
        createdAt: nowStr,
        updatedAt: nowStr
      });
    });

    // --- PIZZA ---
    const pizzaData = [
      { id: 'pz-marg', title: 'Margherita', price: 450, desc: 'Traditional stone-baked pizza with house marinara, melted mozzarella, and fresh basil oil.' },
      { id: 'pz-shroom', title: 'Magic Mushroom', price: 480, desc: 'Topped with premium local mushrooms, garlic oil, and heavy cheese.' },
      { id: 'pz-gard', title: 'Garden Party', price: 480, desc: 'Rich vegetable mix including green peppers, sweet onions, tomatoes, mushrooms, and corn.' },
      { id: 'pz-heat', title: 'Mustang Heat Wave', price: 500, desc: 'Spicy feast with local mushrooms, fresh garlic, sliced chili, and hot paprika.', isSpicy: true, spiceLevel: 3 },
      { id: 'pz-dbl-chs', title: 'Double Cheese Pizza', price: 520, desc: 'Extra loaded dynamic layers of premium melted mozzarella.' },
      { id: 'pz-chk-del', title: 'Chicken Delight', price: 550, desc: 'Succulent grilled chicken chunks, sweet onions, and melted mozzarella.' },
      { id: 'pz-tandoori', title: 'Tandoori Chicken Pizza', price: 550, desc: 'Layered with tender clay-oven spiced tandoori chicken pieces and fresh coriander.' },
      { id: 'pz-supreme', title: 'Chicken Supreme', price: 580, desc: 'Supreme combination of juicy chicken, black olives, jalapenos, and bell peppers.' },
      { id: 'pz-bbq', title: 'Chicken BBQ Pizza', price: 590, desc: 'Smokey BBQ grilled chicken breast, red onions, and rich hickory glaze.' },
      { id: 'pz-spec', title: 'Mustang Special Pizza', price: 600, desc: 'Our head-chef special: spicy Nepali grilled chicken, dynamic chilies, and in-house sauce.' },
      { id: 'pz-salami', title: 'Salami Pizza', price: 600, desc: 'Generously topped with local buff salami slices and extra stringy mozzarella.' },
      { id: 'pz-hawaii', title: 'Hawaiian Pizza', price: 620, desc: 'Smoked ham slices, caramelized pineapples, and a dynamic sweet & savory touch.' },
      { id: 'pz-feast', title: 'Meat Feast', price: 650, desc: 'The ultimate meat lover\'s slice: grilled chicken breast, smoked ham, and buff salami.' },
      { id: 'pz-carb', title: 'Pizza Carbonara', price: 650, desc: 'Creamy white alfredo base, crispy bacon, local egg yolk, and cracked black pepper.' },
      { id: 'pz-tuna', title: 'Tuna Supreme', price: 700, desc: 'Topped with rich tuna flakes, black olives, sliced jalapenos, and sweet corn.' }
    ];

    pizzaData.forEach((p, i) => {
      menuItems.push({
        id: p.id,
        categoryId: 'cat-pizza',
        title: p.title,
        slug: p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        shortDescription: p.desc,
        description: p.desc + ' Stone-baked at 400 degrees. Note: 12-inch sizes are available on 4-hour advance order.',
        price: p.price,
        discountPrice: p.id === 'pz-spec' ? 550 : null,
        imageUrl: `https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=400`,
        videoUrl: null,
        isVeg: p.id === 'pz-marg' || p.id === 'pz-shroom' || p.id === 'pz-gard' || p.id === 'pz-dbl-chs',
        isSpicy: !!(p as any).isSpicy,
        spiceLevel: (p as any).spiceLevel || 0,
        isFeatured: p.id === 'pz-spec' || p.id === 'pz-bbq',
        isBestseller: p.id === 'pz-spec' || p.id === 'pz-supreme',
        isAvailable: true,
        isAdvanceOrder: false,
        advanceOrderNote: '12-inch giant size available on advance order.',
        preparationTime: '15 mins',
        sortOrder: i + 1,
        seoTitle: `${p.title} in Mandikhatar Kathmandu | Mustang Fries & Burger`,
        seoDescription: `${p.title}: ${p.desc} Hot stone-baked pizza delivery in Ektabasti.`,
        createdAt: nowStr,
        updatedAt: nowStr
      });
    });

    // --- HOT DOGS ---
    const hotdogsData = [
      { id: 'hd-classic', title: 'Hot Dog', price: 180, desc: 'Classic toasted hot dog bun with dynamic chicken sausage, ketchup, and yellow mustard.' },
      { id: 'hd-blt', title: 'BLT Hot Dog', price: 200, desc: 'Hot dog topped with crispy bacon strips, fresh lettuce, and tomato slices.' },
      { id: 'hd-grill', title: 'Grilled Hot Dog', price: 220, desc: 'Sausage grilled on flames, stuffed with caramelized sweet onions and local relishes.' },
      { id: 'hd-chs', title: 'Cheesy Hot Dog', price: 240, desc: 'Grilled sausage completely smothered in our warm liquid cheddar cheese sauce.' },
      { id: 'hd-bbq', title: 'BBQ Hot Dog', price: 250, desc: 'Sausage glazed with smokey BBQ sauce, topped with bacon bits and crispy fried onions.' }
    ];

    hotdogsData.forEach((hd, i) => {
      menuItems.push({
        id: hd.id,
        categoryId: 'cat-hot-dogs',
        title: hd.title,
        slug: hd.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        shortDescription: hd.desc,
        description: hd.desc + ' Crafted with premium toasted buns and seasoned local sausages.',
        price: hd.price,
        discountPrice: null,
        imageUrl: `https://images.unsplash.com/photo-1619740455993-9e612b1af08a?auto=format&fit=crop&q=80&w=400`,
        videoUrl: null,
        isVeg: false,
        isSpicy: false,
        spiceLevel: 0,
        isFeatured: hd.id === 'hd-chs',
        isBestseller: hd.id === 'hd-chs',
        isAvailable: true,
        isAdvanceOrder: false,
        advanceOrderNote: null,
        preparationTime: '7 mins',
        sortOrder: i + 1,
        seoTitle: `${hd.title} Delivery Kathmandu | Mustang Fries & Burger`,
        seoDescription: `${hd.title}: ${hd.desc} Order loaded hot dogs in Mandikhatar.`,
        createdAt: nowStr,
        updatedAt: nowStr
      });
    });

    // --- SANDWICHES ---
    const sandwichData = [
      { id: 'sd-veg', title: 'Veg Sandwich', price: 180, desc: 'Fresh cucumber, tomatoes, leafy lettuce, and sliced cheese on toasted white/brown bread.' },
      { id: 'sd-shroom', title: 'Crunchy Mushroom Sandwich', price: 180, desc: 'Crispy mushrooms with melting cheese and fresh greens.' },
      { id: 'sd-chs-tom', title: 'Cheese & Tomato Sandwich', price: 180, desc: 'Classic comfort sandwich with melted cheese and juicy tomato slices.' },
      { id: 'sd-chk-grill', title: 'Grilled Chicken Sandwich', price: 240, desc: 'Toasted bread filled with juicy fire-grilled chicken breasts and herb mayonnaise.' },
      { id: 'sd-chk-crunch', title: 'Crunchy Chicken Sandwich', price: 250, desc: 'Crispy fried chicken breast fillet with melted cheese in standard toasted slices.' },
      { id: 'sd-chk-tand', title: 'Chicken Tandoori Sandwich', price: 250, desc: 'Rich tandoori spiced chicken cubes with dynamic green mint spread.' },
      { id: 'sd-salami', title: 'Salami Sandwich', price: 260, desc: 'Loaded with premium buff salami slices, cheddar, lettuce, and custom honey mustard.' },
      { id: 'sd-chk-teri', title: 'Chicken Teriyaki Sandwich', price: 280, desc: 'Grilled chicken breast glazed in Japanese teriyaki glaze, with crisp vegetables.' },
      { id: 'sd-ham-chs', title: 'Smoked Ham & Cheese Sandwich', price: 280, desc: 'Savory smoked ham slices baked with double melting swiss cheese layers.' },
      { id: 'sd-philly', title: 'Philly Chicken & Cheese Steak', price: 320, desc: 'Shredded juicy chicken sautéed with peppers, sweet onions, and baked under heavy melting provolone/cheddar.' },
      { id: 'sd-tuna', title: 'Tuna Sandwich', price: 350, desc: 'Toasted slices filled with tuna flakes, black olive taps, sweet corn, and rich creamy mayonnaise.' }
    ];

    sandwichData.forEach((s, i) => {
      menuItems.push({
        id: s.id,
        categoryId: 'cat-sandwiches',
        title: s.title,
        slug: s.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        shortDescription: s.desc,
        description: s.desc + ' Toasted perfectly to a golden brown and served warm.',
        price: s.price,
        discountPrice: s.id === 'sd-philly' ? 290 : null,
        imageUrl: `https://images.unsplash.com/photo-1521390188846-e2a3a97453a0?auto=format&fit=crop&q=80&w=400`,
        videoUrl: null,
        isVeg: s.id === 'sd-veg' || s.id === 'sd-shroom' || s.id === 'sd-chs-tom',
        isSpicy: s.id === 'sd-chk-tand',
        spiceLevel: s.id === 'sd-chk-tand' ? 1 : 0,
        isFeatured: s.id === 'sd-philly',
        isBestseller: s.id === 'sd-philly' || s.id === 'sd-ham-chs',
        isAvailable: true,
        isAdvanceOrder: false,
        advanceOrderNote: null,
        preparationTime: '9 mins',
        sortOrder: i + 1,
        seoTitle: `${s.title} Mandikhatar Kathmandu | Mustang Fries & Burger`,
        seoDescription: `${s.title}: ${s.desc} Toasted gourmet sandwich delivery in Kathmandu.`,
        createdAt: nowStr,
        updatedAt: nowStr
      });
    });

    // --- WINGS (With Variants) ---
    const wingsRaw = [
      { id: 'w-grill', title: 'Grilled Spicy Wings', desc: 'Flame-grilled tender wings basted in local hot chili marinade.', p4: 220, p8: 400, spicy: true, lvl: 2 },
      { id: 'w-buff', title: 'Buffalo Wings', desc: 'Crispy fried wings tossed in traditional hot and tangy buffalo cayenne sauce.', p4: 240, p8: 480, spicy: true, lvl: 3 },
      { id: 'w-teri', title: 'Teriyaki Wings', desc: 'Juicy wings glazed in a sweet soy-ginger Japanese teriyaki dressing.', p4: 250, p8: 480 },
      { id: 'w-bbq', title: 'Barbecue Wings', desc: 'Wings tossed in rich, sweet, and smoky slow-cooked BBQ glaze.', p4: 250, p8: 500 }
    ];

    wingsRaw.forEach((w, i) => {
      menuItems.push({
        id: w.id,
        categoryId: 'cat-wings',
        title: w.title,
        slug: w.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        shortDescription: w.desc,
        description: w.desc + ' Available in 4 pieces and 8 pieces boxes. Served with celery sticks.',
        price: w.p4, // default to 4 pcs price
        discountPrice: null,
        imageUrl: `https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&q=80&w=400`,
        videoUrl: null,
        isVeg: false,
        isSpicy: !!w.spicy,
        spiceLevel: w.lvl || 0,
        isFeatured: w.id === 'w-buff',
        isBestseller: w.id === 'w-buff' || w.id === 'w-bbq',
        isAvailable: true,
        isAdvanceOrder: false,
        advanceOrderNote: null,
        preparationTime: '10 mins',
        sortOrder: i + 1,
        seoTitle: `${w.title} Kathmandu | Mustang Fries & Burger`,
        seoDescription: `${w.title}: ${w.desc} Served hot with choice of 4 pcs or 8 pcs wings in Mandikhatar.`,
        createdAt: nowStr,
        updatedAt: nowStr
      });

      // Add Variants for wings
      variants.push({
        id: `${w.id}-4pcs`,
        menuItemId: w.id,
        name: '4 Pieces',
        price: w.p4,
        description: 'Perfect personal portion box.',
        sortOrder: 1,
        isActive: true,
        createdAt: nowStr,
        updatedAt: nowStr
      });

      variants.push({
        id: `${w.id}-8pcs`,
        menuItemId: w.id,
        name: '8 Pieces',
        price: w.p8,
        description: 'Value sharing portion box.',
        sortOrder: 2,
        isActive: true,
        createdAt: nowStr,
        updatedAt: nowStr
      });
    });

    // --- SALAD ---
    const saladData = [
      { id: 'sl-garden', title: 'Crunchy Garden Salad', price: 200, desc: 'Fresh garden greens, cucumber, carrots, bell peppers, olives dressed in crisp vinaigrette.' },
      { id: 'sl-chicken', title: 'Grilled Chicken Salad', price: 250, desc: 'Grilled chicken breast strips served over a bed of fresh romaine lettuce, croutons, and Caesar herb dressing.' }
    ];

    saladData.forEach((s, i) => {
      menuItems.push({
        id: s.id,
        categoryId: 'cat-salad',
        title: s.title,
        slug: s.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        shortDescription: s.desc,
        description: s.desc + ' Tossed fresh upon order with local organic farm greens.',
        price: s.price,
        discountPrice: null,
        imageUrl: `https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=400`,
        videoUrl: null,
        isVeg: s.id === 'sl-garden',
        isSpicy: false,
        spiceLevel: 0,
        isFeatured: false,
        isBestseller: s.id === 'sl-chicken',
        isAvailable: true,
        isAdvanceOrder: false,
        advanceOrderNote: null,
        preparationTime: '6 mins',
        sortOrder: i + 1,
        seoTitle: `${s.title} Delivery Kathmandu | Mustang Fries & Burger`,
        seoDescription: `${s.title}: ${s.desc} Refreshing healthy salads in Mandikhatar.`,
        createdAt: nowStr,
        updatedAt: nowStr
      });
    });

    // --- SNACKS ---
    const snackData = [
      { id: 'sn-sausage', title: 'Chicken Sausage (2 pcs)', price: 100, desc: 'Dual grilled premium chicken sausages served with dynamic dipping sauces.' },
      { id: 'sn-nuggets', title: 'Chicken Nuggets (8 pcs)', price: 180, desc: 'Eight golden, crispy bite-sized chicken breast nuggets.' },
      { id: 'sn-garlic', title: 'Garlic Bread', price: 150, desc: 'Toasted French baguette spread with in-house roasted garlic herb butter.' },
      { id: 'sn-toast', title: 'Chilli Cheese Toast', price: 220, desc: 'Crispy toasted baguette topped with dynamic green chilies, herbs, and melted mozzarella cheese.', isSpicy: true, spiceLevel: 1 }
    ];

    snackData.forEach((s, i) => {
      menuItems.push({
        id: s.id,
        categoryId: 'cat-snacks',
        title: s.title,
        slug: s.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        shortDescription: s.desc,
        description: s.desc + ' Classic fast food snacks prepared fresh to crunch.',
        price: s.price,
        discountPrice: null,
        imageUrl: `https://images.unsplash.com/photo-1541532713592-79a0317b6b77?auto=format&fit=crop&q=80&w=400`,
        videoUrl: null,
        isVeg: s.id === 'sn-garlic' || s.id === 'sn-toast',
        isSpicy: !!s.isSpicy,
        spiceLevel: s.spiceLevel || 0,
        isFeatured: false,
        isBestseller: s.id === 'sn-nuggets',
        isAvailable: true,
        isAdvanceOrder: false,
        advanceOrderNote: null,
        preparationTime: '7 mins',
        sortOrder: i + 1,
        seoTitle: `${s.title} Kathmandu | Mustang Fries & Burger`,
        seoDescription: `${s.title}: ${s.desc} Tasty snacks delivery in Mandikhatar.`,
        createdAt: nowStr,
        updatedAt: nowStr
      });
    });

    // --- DRINKS ---
    const drinksData = [
      { id: 'dr-amer', title: 'Americano', price: 100, desc: 'Hot premium espresso shot diluted with hot water.' },
      { id: 'dr-mcoffee', title: 'Milk Coffee', price: 140, desc: 'Hot creamy espresso with steamed fresh milk.' },
      { id: 'dr-ccoffee', title: 'Cold Coffee', price: 120, desc: 'Chilled sweet espresso blended with milk and vanilla ice cream.' },
      { id: 'dr-mtea', title: 'Milk Tea', price: 40, desc: 'Traditional Nepalese milk tea spiced with local cardamom.' },
      { id: 'dr-btea', title: 'Black Tea', price: 25, desc: 'Steeped black tea leaf liquor.' },
      { id: 'dr-ltea', title: 'Lemon Tea', price: 40, desc: 'Hot black tea infused with fresh citrus lemon juices.' },
      { id: 'dr-hlemon', title: 'Hot Lemon', price: 50, desc: 'Soothing hot fresh lemon squeeze.' },
      { id: 'dr-soft', title: 'Coke / Fanta / Sprite', price: 70, desc: 'Refreshing chilled carbonated canned soft drinks.' },
      { id: 'dr-mcoke', title: 'Masala Coke', price: 120, desc: 'Coca-cola spiked with custom dynamic black salt, lemon, and spices.' },
      { id: 'dr-flime', title: 'Fresh Lime Soda', price: 120, desc: 'Fizzy soda with fresh squeezed lime juice and sugar syrup.' },
      { id: 'dr-lemonade', title: 'Lemonade', price: 100, desc: 'Chilled sweet and tangy house-crafted lemon lemonade.' }
    ];

    drinksData.forEach((d, i) => {
      menuItems.push({
        id: d.id,
        categoryId: 'cat-drinks',
        title: d.title,
        slug: d.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        shortDescription: d.desc,
        description: d.desc + ' Served at perfect chilled or brewing hot temperature.',
        price: d.price,
        discountPrice: null,
        imageUrl: `https://images.unsplash.com/photo-1497534446932-c925b458314e?auto=format&fit=crop&q=80&w=400`,
        videoUrl: null,
        isVeg: true,
        isSpicy: false,
        spiceLevel: 0,
        isFeatured: false,
        isBestseller: d.id === 'dr-ccoffee' || d.id === 'dr-mcoke',
        isAvailable: true,
        isAdvanceOrder: false,
        advanceOrderNote: null,
        preparationTime: '4 mins',
        sortOrder: i + 1,
        seoTitle: `${d.title} in Mandikhatar Kathmandu | Mustang Fries & Burger`,
        seoDescription: `${d.title}: ${d.desc} Hot brews and cold refreshments in Ektabasti.`,
        createdAt: nowStr,
        updatedAt: nowStr
      });
    });

    // --- EXTRA TOPPINGS (Items in standard menu too) ---
    const toppingsData = [
      { id: 't-chs-pwd', name: 'Cheese Powder', price: 30, desc: 'Rich dynamic cheddar cheese powder dusting.' },
      { id: 't-sweetcorn', name: 'Sweet Corn', price: 30, desc: 'Steamed tender sweet corn kernels.' },
      { id: 't-jalapeno', name: 'Jalapeño', price: 30, desc: 'Tangy and hot pickled jalapeno slices.' },
      { id: 't-chs-sc', name: 'Cheese Sauce', price: 40, desc: 'Warm flowing cheddar cheese sauce.' },
      { id: 't-salsa', name: 'Salsa Sauce', price: 40, desc: 'Tangy house-made fresh tomato salsa sauce.' },
      { id: 't-egg', name: 'Sunny Side Egg', price: 40, desc: 'Sizzling pan-fried egg with a runny golden yolk.' },
      { id: 't-olives', name: 'Black Olives', price: 40, desc: 'Sliced dark Mediterranean black olives.' },
      { id: 't-saus', name: 'Chicken Sausage', price: 40, desc: 'Slices of grilled dynamic chicken sausage.' },
      { id: 't-sl-chs', name: 'Sliced Cheese', price: 50, desc: 'Melted American cheddar slice.' },
      { id: 't-gr-chk', name: 'Grilled Chicken', price: 60, desc: 'Shredded seasoned fire-grilled chicken breast.' },
      { id: 't-sm-ham', name: 'Smoked Ham', price: 80, desc: 'Slices of premium smoked pork ham.' },
      { id: 't-bacon', name: 'Bacon', price: 80, desc: 'Crispy fried pork bacon strips.' },
      { id: 't-salami', name: 'Buff Salami', price: 80, desc: 'Savory local spiced buff salami slices.' },
      { id: 't-tuna', name: 'Tuna Flakes', price: 140, desc: 'Selected dark oil-preserved premium tuna flakes.' }
    ];

    const toppings: ExtraTopping[] = toppingsData.map((t, i) => {
      // Also register as a menu item under toppings category for standard browse/pricing consistency
      menuItems.push({
        id: `m-topping-${t.id}`,
        categoryId: 'cat-extra-toppings',
        title: t.name,
        slug: t.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        shortDescription: t.desc,
        description: t.desc + ' Perfect to add as extra on burgers, pizza, or loaded fries.',
        price: t.price,
        discountPrice: null,
        imageUrl: `https://images.unsplash.com/photo-1516685018646-549198525c1b?auto=format&fit=crop&q=80&w=400`,
        videoUrl: null,
        isVeg: t.id !== 't-egg' && t.id !== 't-gr-chk' && t.id !== 't-sm-ham' && t.id !== 't-bacon' && t.id !== 't-salami' && t.id !== 't-tuna' && t.id !== 't-saus',
        isSpicy: false,
        spiceLevel: 0,
        isFeatured: false,
        isBestseller: false,
        isAvailable: true,
        isAdvanceOrder: false,
        advanceOrderNote: null,
        preparationTime: '1 mins',
        sortOrder: i + 1,
        seoTitle: `Extra ${t.name} Topping | Mustang Fries & Burger`,
        seoDescription: `Add extra ${t.name} to customize your fast food in Kathmandu.`,
        createdAt: nowStr,
        updatedAt: nowStr
      });

      return {
        id: t.id,
        name: t.name,
        price: t.price,
        description: t.desc,
        isActive: true,
        sortOrder: i + 1,
        createdAt: nowStr,
        updatedAt: nowStr
      };
    });

    // --- SPECIAL ADVANCE ORDERS ---
    menuItems.push({
      id: 'adv-whole-chicken',
      categoryId: 'cat-advance',
      title: 'Oven Grilled Spicy Whole Chicken',
      slug: 'oven-grilled-spicy-whole-chicken',
      shortDescription: 'Full chicken seasoned in special Nepalese spices, spit-roasted slowly to juicy perfection.',
      description: 'Slow-roasted whole spit chicken basted in hot mountain spices, mustard oil, and herbs. MUST be ordered 4–5 hours in advance as we slow cook it to retain extreme juiciness.',
      price: 999, // illustrative price for whole chicken
      discountPrice: 899,
      imageUrl: `https://images.unsplash.com/photo-1598103442097-8b74394b95c6?auto=format&fit=crop&q=80&w=400`,
      videoUrl: null,
      isVeg: false,
      isSpicy: true,
      spiceLevel: 3,
      isFeatured: true,
      isBestseller: true,
      isAvailable: true,
      isAdvanceOrder: true,
      advanceOrderNote: 'Order MUST be placed 4–5 hours in advance for marination and slow spit-roasting.',
      preparationTime: '4 hours',
      sortOrder: 1,
      seoTitle: 'Oven Grilled Spicy Whole Chicken Kathmandu | Mustang Fries & Burger',
      seoDescription: 'Order our whole spit-fired spicy grilled chicken, seasoned and slow-cooked to perfection. Require 4 hours notice in Kathmandu.',
      createdAt: nowStr,
      updatedAt: nowStr
    });

    // --- COMBOS ---
    const combos: Combo[] = [
      {
        id: 'cb-student',
        name: 'Student Double Burger Deal',
        slug: 'student-double-burger-deal',
        description: 'Two Veg or Chicken Burgers with a double side of crispy French fries and two cold soft drinks. Super saving deal for students!',
        includedItemNames: ['2x Chicken Burger', '1x Loaded French Fries', '2x Coca-Cola'],
        originalPrice: 580,
        comboPrice: 450,
        imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=400',
        isFeatured: true,
        isActive: true,
        sortOrder: 1,
        createdAt: nowStr,
        updatedAt: nowStr
      },
      {
        id: 'cb-couple',
        name: 'Mustang Couple Fiesta',
        slug: 'mustang-couple-fiesta',
        description: 'One Meat Lovers Burger, one loaded French fries, 4 pieces of Buffalo wings, and two fresh lime sodas.',
        includedItemNames: ['1x Meat Lovers Burger', '1x Loaded Fries', '4x Buffalo Wings', '2x Fresh Lime Soda'],
        originalPrice: 1000,
        comboPrice: 799,
        imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=400',
        isFeatured: true,
        isActive: true,
        sortOrder: 2,
        createdAt: nowStr,
        updatedAt: nowStr
      }
    ];

    // Mirror combos in menu items list for ordering consistency
    combos.forEach((c, idx) => {
      menuItems.push({
        id: `m-combo-${c.id}`,
        categoryId: 'cat-combos',
        title: c.name,
        slug: c.slug,
        shortDescription: c.description,
        description: c.description + ' Included: ' + c.includedItemNames.join(', '),
        price: c.comboPrice,
        discountPrice: null,
        imageUrl: c.imageUrl,
        videoUrl: null,
        isVeg: false,
        isSpicy: false,
        spiceLevel: 0,
        isFeatured: c.isFeatured,
        isBestseller: true,
        isAvailable: c.isActive,
        isAdvanceOrder: false,
        advanceOrderNote: null,
        preparationTime: '15 mins',
        sortOrder: idx + 1,
        seoTitle: `${c.name} in Mandikhatar | Mustang Fries & Burger`,
        seoDescription: `${c.name}: Save with our ultimate sharing combo. Order now on WhatsApp.`,
        createdAt: nowStr,
        updatedAt: nowStr
      });
    });

    // Default Settings
    const settings: Setting[] = [
      { id: generateUUID(), key: 'site_name', value: 'Mustang Fries & Burger', type: 'text', group: 'general', createdAt: nowStr, updatedAt: nowStr },
      { id: generateUUID(), key: 'site_logo', value: '🍟', type: 'text', group: 'general', createdAt: nowStr, updatedAt: nowStr },
      { id: generateUUID(), key: 'seo_meta_title', value: 'Mustang Fries & Burger', type: 'text', group: 'general', createdAt: nowStr, updatedAt: nowStr },
      { id: generateUUID(), key: 'seo_meta_description', value: 'Hand-cooking the crispest double-fried potato chips, seasoned burger buns, spit roast grill chickens, and stone-baked pizza crusts with love in Kathmandu.', type: 'text', group: 'general', createdAt: nowStr, updatedAt: nowStr },
      { id: generateUUID(), key: 'seo_meta_keywords', value: 'mustang fries, burger kathmandu, fast food nepal, Mandikhatar restaurant, loaded fries', type: 'text', group: 'general', createdAt: nowStr, updatedAt: nowStr },
      { id: generateUUID(), key: 'seo_feature_image', value: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&q=80&w=1200', type: 'text', group: 'general', createdAt: nowStr, updatedAt: nowStr },
      { id: generateUUID(), key: 'site_description', value: 'The best burgers, loaded fries, hand-cut chips, and pizza in Kathmandu. Visit us at Ektabasti, Mandikhatar.', type: 'text', group: 'general', createdAt: nowStr, updatedAt: nowStr },
      { id: generateUUID(), key: 'restaurant_address', value: 'Ektabasti / Mandikhatar (near Kapan), Budhanilkantha, Kathmandu, Nepal', type: 'text', group: 'contact', createdAt: nowStr, updatedAt: nowStr },
      { id: generateUUID(), key: 'contact_phone', value: '+977 9808089844', type: 'text', group: 'contact', createdAt: nowStr, updatedAt: nowStr },
      { id: generateUUID(), key: 'contact_email', value: 'mustangfriesburger@gmail.com', type: 'text', group: 'contact', createdAt: nowStr, updatedAt: nowStr },
      { id: generateUUID(), key: 'whatsapp_number', value: '+9779808089844', type: 'text', group: 'whatsapp', createdAt: nowStr, updatedAt: nowStr },
      { id: generateUUID(), key: 'google_maps_link', value: 'https://maps.app.goo.gl/vvBKnLEaJwcma2cL8', type: 'text', group: 'contact', createdAt: nowStr, updatedAt: nowStr },
      { id: generateUUID(), key: 'social_facebook', value: 'https://facebook.com/mustangfries', type: 'text', group: 'social', createdAt: nowStr, updatedAt: nowStr },
      { id: generateUUID(), key: 'social_instagram', value: 'https://instagram.com/mustangfries', type: 'text', group: 'social', createdAt: nowStr, updatedAt: nowStr },
      { id: generateUUID(), key: 'social_tiktok', value: 'https://tiktok.com/@mustangfries', type: 'text', group: 'social', createdAt: nowStr, updatedAt: nowStr },
      { id: generateUUID(), key: 'social_youtube', value: '', type: 'text', group: 'social', createdAt: nowStr, updatedAt: nowStr },
      { id: generateUUID(), key: 'tax_rate', value: '0', type: 'number', group: 'invoice', createdAt: nowStr, updatedAt: nowStr }, // 0% as default fast casual unless VAT enabled
      { id: generateUUID(), key: 'service_charge_rate', value: '0', type: 'number', group: 'invoice', createdAt: nowStr, updatedAt: nowStr },
      { id: generateUUID(), key: 'delivery_charge', value: '100', type: 'number', group: 'invoice', createdAt: nowStr, updatedAt: nowStr } // 100 Rs flat delivery
    ];

    // Default Working Hours
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const workingHours: WorkingHour[] = days.map((day, idx) => ({
      id: `wh-${day.toLowerCase()}`,
      day,
      openingTime: '10:30 AM',
      closingTime: '10:00 PM',
      isClosed: false,
      note: day === 'Saturday' ? 'Weekend special items available!' : null,
      sortOrder: idx + 1,
      createdAt: nowStr,
      updatedAt: nowStr
    }));

    // Default Payment Methods
    const paymentMethods: PaymentMethod[] = [
      { id: 'pm-cash', name: 'Cash on Delivery', type: 'CASH', provider: 'Cash', accountName: '', accountNumber: '', qrImageUrl: '', instructions: 'Pay cash directly upon delivery or pickup.', isActive: true, sortOrder: 1, createdAt: nowStr, updatedAt: nowStr },
      { id: 'pm-esewa', name: 'eSewa Transfer', type: 'WALLET', provider: 'eSewa', accountName: 'Mustang Fries & Burger', accountNumber: '9808089844', qrImageUrl: 'https://images.unsplash.com/photo-1595079676339-1534801ad6cf?auto=format&fit=crop&q=80&w=400', instructions: 'Transfer manually to eSewa ID: 9808089844 or scan the QR below and upload payment screenshot.', isActive: true, sortOrder: 2, createdAt: nowStr, updatedAt: nowStr },
      { id: 'pm-fonepay', name: 'Fonepay QR', type: 'QR', provider: 'Fonepay', accountName: 'Mustang Fries & Burger', accountNumber: 'Nabil Bank - 0451000203045', qrImageUrl: 'https://images.unsplash.com/photo-1595079676339-1534801ad6cf?auto=format&fit=crop&q=80&w=400', instructions: 'Scan Fonepay QR code to transfer directly from any mobile banking app. Upload the payment screenshot.', isActive: true, sortOrder: 3, createdAt: nowStr, updatedAt: nowStr },
      { id: 'pm-khalti', name: 'Khalti Transfer', type: 'WALLET', provider: 'Khalti', accountName: 'Mustang Fries & Burger', accountNumber: '9808089844', qrImageUrl: 'https://images.unsplash.com/photo-1595079676339-1534801ad6cf?auto=format&fit=crop&q=80&w=400', instructions: 'Transfer manually to Khalti ID: 9808089844 and upload screenshot proof.', isActive: true, sortOrder: 4, createdAt: nowStr, updatedAt: nowStr }
    ];

    // Seed SEO Metadata
    const seoMetadata: SeoMetadata[] = [
      {
        id: generateUUID(),
        pageType: 'HOME',
        pageSlug: '',
        title: 'Mustang Fries & Burger | Best Loaded Fries & Juicy Burgers in Kathmandu',
        description: 'Savor gourmet flame-grilled burgers, authentic stone-baked pizza, crunchy wings, and legendary loaded fries in Mandikhatar, Kathmandu. Visit or order now via WhatsApp!',
        keywords: 'Mustang Fries, Burgers Kathmandu, Fast Food Mandikhatar, Pizza Ektabasti, Loaded Fries Budhanilkantha, Kapan restaurant',
        canonicalUrl: '',
        ogTitle: 'Mustang Fries & Burger | Best Loaded Fries & Juicy Burgers in Kathmandu',
        ogDescription: 'Savor gourmet flame-grilled burgers, authentic stone-baked pizza, crunchy wings, and legendary loaded fries in Mandikhatar, Kathmandu.',
        ogImage: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=400',
        schemaJson: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Restaurant',
          'name': 'Mustang Fries & Burger',
          'image': 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=400',
          'address': {
            '@type': 'PostalAddress',
            'streetAddress': 'Ektabasti / Mandikhatar',
            'addressLocality': 'Kathmandu',
            'addressCountry': 'NP'
          },
          'geo': {
            '@type': 'GeoCoordinates',
            'latitude': '27.7333',
            'longitude': '85.3500'
          },
          'telephone': '+9779808089844',
          'servesCuisine': 'Burgers, Pizza, Loaded Fries, Hot Dogs, Fast Food'
        }),
        indexStatus: 'INDEX',
        createdAt: nowStr,
        updatedAt: nowStr
      }
    ];

    // Pre-populate some reviews for social proof
    const reviews: Review[] = [
      {
        id: 'rev-1',
        name: 'Aayush Shrestha',
        email: 'aayush@gmail.com',
        rating: 5,
        message: 'Mustang Special Chips and Meat Lovers Loaded Fries are absolutely legendary! The portions are massive and the cheese sauce is outstanding. Highly recommended in Mandikhatar!',
        imageUrl: null,
        status: 'APPROVED',
        isFeatured: true,
        adminReply: 'Thank you Aayush! We are thrilled that you loved the Meat Lovers Loaded Fries! Hope to see you again soon.',
        createdAt: nowStr,
        updatedAt: nowStr
      },
      {
        id: 'rev-2',
        name: 'Prerna Karki',
        email: 'prerna@gmail.com',
        rating: 5,
        message: 'Best burgers around Budhanilkantha area. The Crunchy Mushroom Burger is super crunchy and flavorful. Clean place and very friendly staff.',
        imageUrl: null,
        status: 'APPROVED',
        isFeatured: true,
        adminReply: 'Thanks Prerna! We take pride in our hand-crafted crispy mushroom patties. Glad you enjoyed it!',
        createdAt: nowStr,
        updatedAt: nowStr
      },
      {
        id: 'rev-3',
        name: 'Deepak Thapa',
        email: 'deepak@thapa.com',
        rating: 4,
        message: 'Tried the Mustang Special Pizza. It has a unique local spice flavor which is delicious. The base was perfectly cooked. Will try the wings next time.',
        imageUrl: null,
        status: 'APPROVED',
        isFeatured: false,
        adminReply: null,
        createdAt: nowStr,
        updatedAt: nowStr
      }
    ];

    return {
      users: [adminUser],
      activityLogs: [],
      categories,
      menuItems,
      menuItemVariants: variants,
      extraToppings: toppings,
      combos,
      taxonomyNodes: [],
      orders: [],
      orderItems: [],
      orderToppings: [],
      invoices: [],
      invoiceItems: [],
      payments: [],
      paymentMethods,
      reviews,
      workingHours,
      settings,
      galleryMedia: [
        { id: 'gal-1', imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=400', category: 'FOOD', caption: 'Signature Flame Grilled Beef & Cheese Burgers', altText: 'Signature flame grilled cheese burger with chips', isFeatured: true, createdAt: nowStr },
        { id: 'gal-2', imageUrl: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&q=80&w=400', category: 'FOOD', caption: 'Legendary Meat Lovers Loaded Fries layered in premium cheddar', altText: 'Loaded french fries with bacon and sausages', isFeatured: true, createdAt: nowStr },
        { id: 'gal-3', imageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=400', category: 'FOOD', caption: 'Fresh Stone-baked Pizzas right out of the fire deck', altText: 'Italian stone baked pizza slices', isFeatured: false, createdAt: nowStr }
      ],
      contactMessages: [],
      seoMetadata
    };
  }
}

export const db = new DatabaseService();
export default db;
