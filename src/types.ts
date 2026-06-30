/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// --- USER & AUTH TYPES ---
export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'CASHIER' | 'EDITOR';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  phone: string;
  role: UserRole;
  status: 'ACTIVE' | 'INACTIVE';
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string | null;
  userName: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata: string; // JSON string
  ipAddress: string;
  userAgent: string;
  createdAt: string;
}

// --- MENU TYPES ---
export interface MenuCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
  seoTitle: string;
  seoDescription: string;
  createdAt: string;
  updatedAt: string;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: number;
  discountPrice: number | null;
  imageUrl: string;
  videoUrl: string | null;
  isVeg: boolean;
  isSpicy: boolean;
  spiceLevel: number; // 0 to 3
  isFeatured: boolean;
  isBestseller: boolean;
  isAvailable: boolean;
  isAdvanceOrder: boolean;
  advanceOrderNote: string | null;
  preparationTime: string | null; // e.g. "15 mins"
  sortOrder: number;
  seoTitle: string;
  seoDescription: string;
  variants?: MenuItemVariant[];
  createdAt: string;
  updatedAt: string;
}

export interface MenuItemVariant {
  id: string;
  menuItemId: string;
  name: string; // e.g. "4 pcs", "8 pcs"
  price: number;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ExtraTopping {
  id: string;
  name: string;
  price: number;
  description: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Combo {
  id: string;
  name: string;
  slug: string;
  description: string;
  includedItemNames: string[]; // List of items included
  originalPrice: number;
  comboPrice: number;
  imageUrl: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

// --- UNIVERSAL TAXONOMY ---
export type TaxonomyNodeType = 'ROOT' | 'CATEGORY' | 'SUBCATEGORY' | 'MENU_ITEM' | 'VARIANT' | 'TOPPING_GROUP' | 'TOPPING' | 'COMBO_GROUP' | 'COMBO_ITEM' | 'ADDON';

export interface TaxonomyNode {
  id: string;
  parentId: string | null;
  type: TaxonomyNodeType;
  name: string;
  slug: string;
  description: string | null;
  price: number | null; // Base price for items/variants/toppings
  originalPrice: number | null; // For combos
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  isFeatured: boolean;
  isBestseller: boolean;
  isVeg: boolean;
  isSpicy: boolean;
  spiceLevel: number;
  isAvailable: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  metadata: string | null; // JSON string for extra rules like min/max selections, prep time, etc.
  createdAt: string;
  updatedAt: string;
  children?: TaxonomyNode[]; // Used in API responses for recursive hierarchy
}

// --- ORDER TYPES ---
export type OrderStatus = 'NEW' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'OUT_FOR_DELIVERY' | 'COMPLETED' | 'CANCELLED';
export type PaymentStatus = 'PENDING' | 'PAID' | 'PARTIALLY_PAID' | 'FAILED' | 'REFUNDED' | 'CANCELLED';

export interface Order {
  id: string;
  orderNumber: string; // MFB-YYYY-MM-XXXX
  customerName: string;
  customerEmail: string | null;
  customerPhone: string;
  customerAddress: string;
  subtotal: number;
  discountAmount: number;
  deliveryCharge: number;
  serviceCharge: number;
  taxAmount: number;
  grandTotal: number;
  paymentMethodId: string;
  paymentMethodName: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  whatsappMessage: string;
  notes: string | null;
  spicePreference?: string | null;
  createdAt: string;
  updatedAt: string;
  items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  variantId: string | null;
  itemName: string;
  variantName: string | null;
  quantity: number;
  unitPrice: number;
  toppingsTotal: number;
  lineTotal: number;
  customizationNote: string | null;
  toppings?: OrderTopping[];
}

export interface OrderTopping {
  id: string;
  orderItemId: string;
  toppingId: string;
  toppingName: string;
  toppingPrice: number;
  quantity: number;
}

// --- INVOICE TYPES ---
export type InvoiceStatus = 'DRAFT' | 'ISSUED' | 'PAID' | 'PARTIALLY_PAID' | 'UNPAID' | 'CANCELLED' | 'REFUNDED';

export interface Invoice {
  id: string;
  invoiceNumber: string; // MFB-YYYY-MM-XXXX
  orderId: string | null;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string;
  customerAddress: string;
  subtotal: number;
  discountAmount: number;
  deliveryCharge: number;
  serviceCharge: number;
  taxAmount: number;
  grandTotal: number;
  invoiceStatus: InvoiceStatus;
  paymentStatus: PaymentStatus;
  publicToken: string; // secure uuid for sharing links
  notes: string | null;
  issuedAt: string | null;
  paidAt: string | null;
  createdBy: string | null; // User name or ID
  createdAt: string;
  updatedAt: string;
  items?: InvoiceItem[];
}

export interface InvoiceItem {
  id: string;
  invoiceId: string;
  menuItemId: string;
  variantId: string | null;
  itemName: string;
  variantName: string | null;
  quantity: number;
  unitPrice: number;
  toppingsTotal: number;
  discountAmount: number;
  lineTotal: number;
  customizationNote: string | null;
}

// --- PAYMENT TYPES ---
export interface Payment {
  id: string;
  invoiceId: string;
  paymentMethodId: string;
  paymentMethodName: string;
  amount: number;
  paymentStatus: 'PENDING' | 'PAID' | 'REJECTED' | 'FAILED';
  transactionReference: string | null;
  paymentScreenshotUrl: string | null;
  paidAt: string | null;
  verifiedBy: string | null; // User ID/Name
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  type: 'CASH' | 'QR' | 'WALLET' | 'BANK_TRANSFER' | 'PAY_LATER';
  provider: string; // e.g. "eSewa", "Khalti", "Fonepay", "Nabil Bank"
  accountName: string;
  accountNumber: string;
  qrImageUrl: string;
  instructions: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

// --- REVIEW TYPES ---
export type ReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SPAM';

export interface Review {
  id: string;
  name: string;
  email: string;
  rating: number; // 1 to 5
  message: string;
  imageUrl: string | null;
  status: ReviewStatus;
  isFeatured: boolean;
  adminReply: string | null;
  createdAt: string;
  updatedAt: string;
}

// --- SETTINGS, WORKING HOURS & GENERAL TYPES ---
export interface WorkingHour {
  id: string;
  day: string; // e.g. "Monday", "Sunday"
  openingTime: string; // e.g. "10:30 AM"
  closingTime: string; // e.g. "10:00 PM"
  isClosed: boolean;
  note: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Setting {
  id: string;
  key: string;
  value: string;
  type: 'text' | 'number' | 'boolean' | 'json';
  group: 'general' | 'contact' | 'invoice' | 'whatsapp' | 'social';
  createdAt: string;
  updatedAt: string;
}

export interface GalleryMedia {
  id: string;
  imageUrl: string;
  category: 'FOOD' | 'RESTAURANT' | 'CUSTOMERS' | 'EVENTS' | 'OFFERS';
  caption: string;
  altText: string;
  isFeatured: boolean;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface SeoMetadata {
  id: string;
  pageType: 'HOME' | 'MENU' | 'CATEGORY' | 'ITEM' | 'ABOUT' | 'GALLERY' | 'CONTACT' | 'REVIEWS';
  pageSlug: string; // e.g. "burgers"
  title: string;
  description: string;
  keywords: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  schemaJson: string; // structured data json string
  indexStatus: 'INDEX' | 'NOINDEX';
  createdAt: string;
  updatedAt: string;
}
