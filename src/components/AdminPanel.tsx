/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  FolderTree,
  UtensilsCrossed,
  Plus,
  Trash2,
  Edit,
  ClipboardList,
  Receipt,
  FileCheck,
  Star,
  Settings,
  History,
  LogOut,
  Sparkles,
  Search,
  Eye,
  AlertCircle,
  Clock,
  Printer,
  ChevronDown,
  Mail,
  Share2,
  Download,
  Facebook,
  Instagram,
  Youtube,
  Image as ImageIcon,
  Menu,
  X
} from 'lucide-react';
import { TaxonomyTreeNode } from './TaxonomyTreeNode';
import { TikTokIcon } from './TikTokIcon';
import { domToBlob } from 'modern-screenshot';
import { api } from '../lib/api';
import {
  MenuCategory,
  MenuItem,
  ExtraTopping,
  Combo,
  Order,
  Invoice,
  Payment,
  Review,
  WorkingHour,
  Setting,
  ActivityLog,
  UserRole,
  ContactMessage,
  GalleryMedia
} from '../types';

interface FileUploadProps {
  onUploadSuccess: (url: string) => void;
  currentValue: string;
}

function LocalMediaUploader({ onUploadSuccess, currentValue }: FileUploadProps) {
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Only image files are allowed.');
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const res = await api.admin.uploadMedia(file);
      if (res.success && res.url) {
        onUploadSuccess(res.url);
      } else {
        setError(res.message || 'Upload failed');
      }
    } catch (err: any) {
      console.error('File upload failed:', err);
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="mt-1.5 flex items-center space-x-3 bg-slate-50 border border-slate-150 p-2 rounded-xl">
      {currentValue && (
        <img
          src={currentValue}
          alt="Preview"
          referrerPolicy="no-referrer"
          className="w-10 h-10 object-cover rounded-lg border border-slate-200"
        />
      )}
      <div className="flex-1 min-w-0">
        <label className="inline-flex items-center px-2.5 py-1.5 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-[11px] font-bold text-slate-700 cursor-pointer transition shadow-xs">
          <span>{uploading ? 'Uploading...' : 'Choose Local Image'}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
            disabled={uploading}
          />
        </label>
        {error && <p className="text-[10px] text-rose-500 font-medium mt-1">{error}</p>}
      </div>
    </div>
  );
}

export default function AdminPanel() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  
  // Login form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Active sub-navigation state
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Metrics & Data states
  const [stats, setStats] = useState<any>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // CMS Tables Data
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [taxonomyNodes, setTaxonomyNodes] = useState<any[]>([]); // Flat array
  const [taxonomyTree, setTaxonomyTree] = useState<any[]>([]); // Tree structure
  const [items, setItems] = useState<MenuItem[]>([]);
  const [toppings, setToppings] = useState<ExtraTopping[]>([]);
  const [combos, setCombos] = useState<Combo[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [settings, setSettings] = useState<Setting[]>([]);
  const [workingHours, setWorkingHours] = useState<WorkingHour[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [galleryMedia, setGalleryMedia] = useState<GalleryMedia[]>([]);

  // Review Reply states
  const [replyingToReviewId, setReplyingToReviewId] = useState<string | null>(null);
  const [reviewReplyText, setReviewReplyText] = useState('');

  // Gallery Management Form states
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [newGalleryCategory, setNewGalleryCategory] = useState<'FOOD' | 'RESTAURANT' | 'CUSTOMERS' | 'EVENTS' | 'OFFERS'>('FOOD');
  const [newGalleryCaption, setNewGalleryCaption] = useState('');
  const [newGalleryAltText, setNewGalleryAltText] = useState('');
  const [newGalleryIsFeatured, setNewGalleryIsFeatured] = useState(false);
  const [newGallerySubmitting, setNewGallerySubmitting] = useState(false);
  const [newGalleryError, setNewGalleryError] = useState('');

  // Search/Filters in Admin list
  const [adminSearch, setAdminSearch] = useState('');
  const [adminSortBy, setAdminSortBy] = useState('DEFAULT'); // e.g., 'DATE_DESC', 'DATE_ASC', 'PRICE_HIGH', 'PRICE_LOW'
  const [adminStatusFilter, setAdminStatusFilter] = useState('ALL');

  // Creation/Edit modal generic states
  const [activeModal, setActiveModal] = useState<string | null>(null); // e.g. 'cat-create', 'item-create'
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form parameters (generic buffers)
  const [formData, setFormData] = useState<any>({});

  // Payment Screenshot zoom modal
  const [zoomScreenshot, setZoomScreenshot] = useState<string | null>(null);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);

  // Invoice detailed print layout state
  const [printingInvoice, setPrintingInvoice] = useState<Invoice | null>(null);
  const [isSharingInvoice, setIsSharingInvoice] = useState(false);

  // Custom non-blocking notification and confirmation systems to bypass iframe limitations
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const [toasts, setToasts] = useState<{
    id: string;
    type: 'success' | 'error' | 'info';
    message: string;
  }[]>([]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Math.random().toString(36).substring(2);
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const showConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmDialog({
      isOpen: true,
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmDialog(null);
      }
    });
  };

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  useEffect(() => {
    setSelectedIds([]);
  }, [activeTab]);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };
  
  const toggleSelectAll = (ids: string[]) => {
    if (selectedIds.length === ids.length && ids.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(ids);
    }
  };

  const handleBulkDelete = async (type: 'categories' | 'items' | 'toppings' | 'combos' | 'reviews' | 'contact_messages' | 'orders' | 'invoices' | 'payments' | 'gallery') => {
    if (selectedIds.length === 0) return;
    showConfirm('Bulk Delete', `Are you sure you want to delete ${selectedIds.length} selected items?`, async () => {
      try {
        let promises: Promise<any>[] = [];
        if (type === 'categories') promises = selectedIds.map(id => api.admin.deleteCategory(id));
        if (type === 'items') promises = selectedIds.map(id => api.admin.deleteItem(id));
        if (type === 'toppings') promises = selectedIds.map(id => api.admin.deleteTopping(id));
        if (type === 'combos') promises = selectedIds.map(id => api.admin.deleteCombo(id));
        if (type === 'reviews') promises = selectedIds.map(id => api.admin.deleteReview(id));
        if (type === 'contact_messages') promises = selectedIds.map(id => api.admin.deleteContactMessage(id));
        if (type === 'orders') promises = selectedIds.map(id => api.admin.deleteOrder(id));
        if (type === 'invoices') promises = selectedIds.map(id => api.admin.deleteInvoice(id));
        if (type === 'payments') promises = selectedIds.map(id => api.admin.deletePayment(id));
        if (type === 'gallery') promises = selectedIds.map(id => api.admin.deleteGallery(id));

        await Promise.all(promises);
        showToast(`Successfully deleted ${selectedIds.length} items.`, 'success');
        setSelectedIds([]);
        loadDashboardData();
      } catch (error: any) {
        showToast(error.message || 'Bulk delete failed', 'error');
      }
    });
  };

  useEffect(() => {
    const cachedToken = api.getToken();
    const cachedUser = api.getUser();
    if (cachedToken && cachedUser) {
      setIsLoggedIn(true);
      setCurrentUser(cachedUser);
      loadDashboardData();
    }

    
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    if (!email || !password) {
      setAuthError('Please fill in both email and password.');
      setAuthLoading(false);
      return;
    }

    try {
      const res = await api.admin.login({ email, password });
      if (res.success) {
        api.setToken(res.data.token);
        api.setUser(res.data.user);
        setIsLoggedIn(true);
        setCurrentUser(res.data.user);
        loadDashboardData();
      } else {
        setAuthError(res.message || 'Login failed.');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Invalid admin credentials or server error.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    api.clearToken();
    api.clearUser();
    setIsLoggedIn(false);
    setCurrentUser(null);
  };

  const loadDashboardData = () => {
    setStatsLoading(true);
    api.admin.getDashboard()
      .then(res => {
        if (res.success) setStats(res.data);
      })
      .catch(err => console.error(err))
      .finally(() => setStatsLoading(false));

    // Pre-load essential lists for tables
    api.admin.getTaxonomy().then(res => {
      if (res.success) {
        setTaxonomyNodes(res.data);
        setTaxonomyTree(res.tree);
      }
    }).catch(err => console.error(err));
    api.admin.getInvoices().then(res => res.success && setInvoices(res.data)).catch(err => console.error(err));
    api.admin.getOrders().then(res => res.success && setOrders(res.data)).catch(err => console.error(err));
    api.admin.getPayments().then(res => res.success && setPayments(res.data)).catch(err => console.error(err));
    api.admin.getReviews().then(res => res.success && setReviews(res.data)).catch(err => console.error(err));
    api.admin.getCategories().then(res => res.success && setCategories(res.data)).catch(err => console.error(err));
    api.admin.getItems().then(res => res.success && setItems(res.data)).catch(err => console.error(err));
    api.admin.getToppings().then(res => res.success && setToppings(res.data)).catch(err => console.error(err));
    api.admin.getCombos().then(res => res.success && setCombos(res.data)).catch(err => console.error(err));
    api.admin.getSettings().then(res => res.success && setSettings(res.data)).catch(err => console.error(err));
    api.admin.getWorkingHours().then(res => res.success && setWorkingHours(res.data)).catch(err => console.error(err));
    api.admin.getActivityLogs().then(res => res.success && setActivityLogs(res.data)).catch(err => console.error(err));
    api.admin.getContactMessages().then(res => res.success && setContactMessages(res.data)).catch(err => console.error(err));
    api.admin.getGallery().then(res => res.success && setGalleryMedia(res.data)).catch(err => console.error(err));
  };

  // --- ACTIONS ---

  // Order status progression
  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    try {
      const res = await api.admin.updateOrderStatus(orderId, status);
      if (res.success) {
        showToast(`Order status updated to ${status}`, 'success');
        loadDashboardData();
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // Gallery CMS actions
  const handleAddGalleryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGalleryUrl) {
      setNewGalleryError('Please upload or enter an image URL.');
      return;
    }
    setNewGallerySubmitting(true);
    setNewGalleryError('');
    try {
      const res = await api.admin.addGallery({
        imageUrl: newGalleryUrl,
        category: newGalleryCategory,
        caption: newGalleryCaption,
        altText: newGalleryAltText || newGalleryCaption || 'Gallery image',
        isFeatured: newGalleryIsFeatured
      });
      if (res.success) {
        // Refresh gallery
        setGalleryMedia(prev => [res.data, ...prev]);
        // Reset form
        setNewGalleryUrl('');
        setNewGalleryCaption('');
        setNewGalleryAltText('');
        setNewGalleryIsFeatured(false);
      } else {
        setNewGalleryError(res.message || 'Failed to add gallery image.');
      }
    } catch (err: any) {
      setNewGalleryError(err.message || 'Error adding gallery image.');
    } finally {
      setNewGallerySubmitting(false);
    }
  };

  const handleDeleteGalleryItem = async (id: string) => {
    showConfirm('Delete Gallery Image', 'Are you sure you want to delete this gallery image?', async () => {
      try {
        const res = await api.admin.deleteGallery(id);
        if (res.success) {
          setGalleryMedia(prev => prev.filter(item => item.id !== id));
          showToast('Gallery image deleted successfully.', 'success');
        } else {
          showToast(res.message || 'Failed to delete gallery image', 'error');
        }
      } catch (err: any) {
        console.error(err);
        showToast(err.message || 'Error deleting gallery image', 'error');
      }
    });
  };

  // Invoice payment reconciliation manually
  const handleUpdateInvoiceStatus = async (id: string, status: string, payStatus: string) => {
    try {
      const res = await api.admin.updateInvoiceStatus(id, status, payStatus);
      if (res.success) {
        showToast('Invoice and payment status updated!', 'success');
        loadDashboardData();
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // Review approval/moderation
  const handleApproveReview = async (id: string) => {
    try {
      const res = await api.admin.approveReview(id);
      if (res.success) {
        showToast('Review approved for public display!', 'success');
        loadDashboardData();
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleRejectReview = async (id: string) => {
    try {
      const res = await api.admin.rejectReview(id);
      if (res.success) {
        showToast('Review rejected.', 'info');
        loadDashboardData();
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteReview = async (id: string) => {
    showConfirm('Delete Review', 'Are you sure you want to delete this review permanently?', async () => {
      try {
        const res = await api.admin.deleteReview(id);
        if (res.success) {
          showToast('Review deleted successfully.', 'success');
          loadDashboardData();
        }
      } catch (err: any) {
        showToast(err.message, 'error');
      }
    });
  };

  const handleSubmitReviewReply = async () => {
    if (!replyingToReviewId) return;
    try {
      const res = await api.admin.replyReview(replyingToReviewId, reviewReplyText.trim() === '' ? null : reviewReplyText.trim());
      if (res.success) {
        showToast('Review reply updated successfully.', 'success');
        setReplyingToReviewId(null);
        setReviewReplyText('');
        loadDashboardData();
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // Payment screenshot validation
  const handleVerifyPaymentScreenshot = async (id: string) => {
    try {
      const res = await api.admin.verifyPayment(id);
      if (res.success) {
        showToast('Payment proof successfully verified! Invoice marked as PAID.', 'success');
        setZoomScreenshot(null);
        setSelectedPaymentId(null);
        loadDashboardData();
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleRejectPaymentScreenshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPaymentId) return;

    try {
      const res = await api.admin.rejectPayment(selectedPaymentId, rejectReason);
      if (res.success) {
        showToast('Payment proof rejected. Notification logged.', 'info');
        setZoomScreenshot(null);
        setSelectedPaymentId(null);
        setShowRejectBox(false);
        setRejectReason('');
        loadDashboardData();
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  // Categories CRUD Form Actions
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let res;
      if (editingId) {
        res = await api.admin.updateCategory(editingId, formData);
      } else {
        res = await api.admin.createCategory(formData);
      }

      if (res.success) {
        showToast('Category saved successfully!', 'success');
        setActiveModal(null);
        setEditingId(null);
        setFormData({});
        loadDashboardData();
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    showConfirm('Delete Category', 'Are you sure you want to delete this category? It will affect items inside.', async () => {
      try {
        const res = await api.admin.deleteCategory(id);
        if (res.success) {
          showToast('Category deleted successfully.', 'success');
          loadDashboardData();
        }
      } catch (err: any) {
        showToast(err.message, 'error');
      }
    });
  };

  // Menu Items CRUD Form Actions
  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let res;
      if (editingId) {
        res = await api.admin.updateItem(editingId, formData);
      } else {
        res = await api.admin.createItem(formData);
      }

      if (res.success) {
        showToast('Menu item saved successfully!', 'success');
        setActiveModal(null);
        setEditingId(null);
        setFormData({});
        loadDashboardData();
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteItem = async (id: string) => {
    showConfirm('Delete Menu Item', 'Are you sure you want to delete this menu item?', async () => {
      try {
        const res = await api.admin.deleteItem(id);
        if (res.success) {
          showToast('Item deleted successfully.', 'success');
          loadDashboardData();
        }
      } catch (err: any) {
        showToast(err.message, 'error');
      }
    });
  };

  // Topping CRUD Actions
  const handleSaveTopping = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let res;
      if (editingId) {
        res = await api.admin.updateTopping(editingId, formData);
      } else {
        res = await api.admin.createTopping(formData);
      }
      if (res.success) {
        showToast('Topping saved successfully!', 'success');
        setActiveModal(null);
        setEditingId(null);
        setFormData({});
        loadDashboardData();
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteTopping = async (id: string) => {
    showConfirm('Delete Topping', 'Are you sure you want to delete this topping?', async () => {
      try {
        const res = await api.admin.deleteTopping(id);
        if (res.success) {
          showToast('Topping deleted successfully.', 'success');
          loadDashboardData();
        }
      } catch (err: any) {
        showToast(err.message, 'error');
      }
    });
  };

  // Combo CRUD Actions
  const handleSaveCombo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let res;
      // Convert includedItems string buffer into real list
      const cleanIncluded = formData.includedItemsRaw
        ? formData.includedItemsRaw.split('\n').map((s: string) => s.trim()).filter(Boolean)
        : [];
      const payload = { ...formData, includedItemNames: cleanIncluded };

      if (editingId) {
        res = await api.admin.updateCombo(editingId, payload);
      } else {
        res = await api.admin.createCombo(payload);
      }

      if (res.success) {
        showToast('Combo saved successfully!', 'success');
        setActiveModal(null);
        setEditingId(null);
        setFormData({});
        loadDashboardData();
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCombo = async (id: string) => {
    showConfirm('Delete Combo', 'Are you sure you want to delete this combo?', async () => {
      try {
        const res = await api.admin.deleteCombo(id);
        if (res.success) {
          showToast('Combo deleted successfully.', 'success');
          loadDashboardData();
        }
      } catch (err: any) {
        showToast(err.message, 'error');
      }
    });
  };

  // Settings modification
  const handleSettingChange = (key: string, value: string) => {
    setSettings(prev => {
      const idx = prev.findIndex(s => s.key === key);
      if (idx !== -1) {
        return prev.map(s => s.key === key ? { ...s, value } : s);
      } else {
        return [
          ...prev,
          {
            id: key,
            key,
            value,
            type: 'text',
            group: 'general',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          } as any
        ];
      }
    });
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Record<string, string> = {};
      settings.forEach(s => {
        payload[s.key] = s.value;
      });

      const res = await api.admin.updateSettings(payload);
      if (res.success) {
        showToast('Settings updated successfully!', 'success');
        // Refresh only settings, not the entire dashboard
        api.admin.getSettings().then(r => r.success && setSettings(r.data)).catch(err => console.error(err));
      }
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleUpdateWorkingHour = async (id: string, updates: Partial<WorkingHour>) => {
    // Update local state immediately (no full reload)
    setWorkingHours(prev => prev.map(wh => wh.id === id ? { ...wh, ...updates } : wh));
    try {
      const res = await api.admin.updateWorkingHour(id, updates);
      if (res.success) {
        showToast('Working hours updated!', 'success');
      }
    } catch (err: any) {
      showToast(err.message, 'error');
      // Revert on error
      api.admin.getWorkingHours().then(r => r.success && setWorkingHours(r.data)).catch(console.error);
    }
  };

  // Invoice Print Action
  const handleViewInvoice = async (inv: Invoice) => {
    try {
      const res = await api.admin.getInvoice(inv.id);
      if (res.success && res.data) {
        setPrintingInvoice(res.data);
      } else {
        showToast('Failed to load invoice details.', 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Error loading invoice details.', 'error');
    }
  };

  const handlePrintInvoice = () => {
    setTimeout(() => {
      window.print();
      if (window !== window.parent) {
        setTimeout(() => {
           showToast('If printing didn\'t start, open app in a New Tab first.', 'info');
        }, 500);
      }
    }, 100);
  };

  const handleDownloadInvoice = async () => {
    const el = document.getElementById('invoice-print-area');
    if (!el) return;
    try {
      showToast('Preparing download...', 'info');
      const blob = await domToBlob(el, { scale: 2 });
      if (!blob) {
        showToast('Failed to generate image', 'error');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Invoice-${printingInvoice?.invoiceNumber}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Iframe fallback notification
      if (window !== window.parent) {
        setTimeout(() => {
          showToast('If download didn\'t start, open app in a New Tab first.', 'info');
        }, 1500);
      } else {
        showToast('Download started', 'success');
      }
    } catch (error) {
      console.error('Download error:', error);
      showToast('Failed to download invoice', 'error');
    }
  };

  const handleShareInvoice = async () => {
    if (isSharingInvoice) return;
    const el = document.getElementById('invoice-print-area');
    if (!el) return;
    try {
      setIsSharingInvoice(true);
      showToast('Preparing image...', 'info');
      const blob = await domToBlob(el, { scale: 2 });
      if (!blob) {
        showToast('Failed to prepare image', 'error');
        setIsSharingInvoice(false);
        return;
      }
      
      if (navigator.share) {
        const file = new File([blob], `Invoice-${printingInvoice?.invoiceNumber}.png`, { type: 'image/png' });
        try {
          await navigator.share({
            title: `Invoice ${printingInvoice?.invoiceNumber}`,
            text: 'Here is your invoice from Mustang Fries & Burger.',
            files: [file]
          });
          setIsSharingInvoice(false);
          return;
        } catch (shareErr: any) {
          if (shareErr.name !== 'AbortError') {
             console.error(shareErr);
          } else {
             setIsSharingInvoice(false);
             return; // User cancelled
          }
        }
      }
      
      // Fallback if share is not supported or failed
      showToast('Native share unavailable, downloading instead...', 'info');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Invoice-${printingInvoice?.invoiceNumber}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Share error:', error);
      showToast('Failed to share invoice', 'error');
    } finally {
      setIsSharingInvoice(false);
    }
  };

  const handleMarkContactMessageRead = async (id: string) => {
    try {
      const res = await api.admin.markContactMessageRead(id);
      if (res.success) {
        showToast('Message marked as read.', 'success');
        loadDashboardData();
      }
    } catch (err: any) {
      showToast(err.message || 'Error marking message as read.', 'error');
    }
  };

  const handleDeleteContactMessage = async (id: string) => {
    showConfirm('Delete Inquiry', 'Are you sure you want to delete this inquiry permanently?', async () => {
      try {
        const res = await api.admin.deleteContactMessage(id);
        if (res.success) {
          showToast('Inquiry deleted successfully.', 'success');
          loadDashboardData();
        }
      } catch (err: any) {
        showToast(err.message || 'Error deleting inquiry.', 'error');
      }
    });
  };

  // --- UNAUTHENTICATED RENDER (SECURE ADMIN LOGIN) ---
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-charcoal-dark flex flex-col justify-center items-center p-4">
        <div className="bg-charcoal-light border border-white/5 p-8 rounded-3xl max-w-md w-full shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <span className="text-4xl">🔥</span>
            <h2 className="font-display font-bold text-2xl text-white tracking-tight">Mustang Admin Core</h2>
            <p className="text-xs text-slate-400">Authenticating restaurant cashier, chef, and management roles.</p>
          </div>

          {authError && (
            <div className="bg-rose-500/10 border border-rose-500/15 p-3 rounded-xl flex items-center space-x-2 text-rose-400 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@mustangfries.com"
                className="w-full bg-charcoal-dark border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-orange"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-charcoal-dark border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-orange"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full bg-brand-orange hover:bg-brand-orange/90 text-white font-bold py-3.5 rounded-xl text-sm transition disabled:opacity-50 cursor-pointer shadow-md hover:shadow-lg"
            >
              {authLoading ? 'Signing secure portal...' : 'Unlock Console'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --- MAIN AUTHENTICATED PANEL LAYOUT ---
  return (
    <div className="min-h-screen bg-slate-50 flex overflow-hidden text-slate-800">
      
      {/* 1. SLIDING SIDENAV */}
      {/* Backdrop for mobile & desktop */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 transition-opacity duration-300"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
      
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-charcoal-dark text-slate-300 flex flex-col shrink-0 no-print transform transition-transform duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} shadow-2xl`}>
        {/* Brand Banner */}
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-xl">🍟</span>
            <div>
              <h1 className="font-display font-bold text-sm text-white leading-none">Mustang Portal</h1>
              <span className="text-[10px] font-semibold text-brand-orange tracking-wider uppercase block mt-1">
                {currentUser?.role?.replace('_', ' ')}
              </span>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleLogout}
              className="p-1.5 hover:bg-white/5 text-slate-400 hover:text-white rounded-lg transition"
              title="Log out"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="p-1.5 hover:bg-white/5 text-slate-400 hover:text-white rounded-lg transition"
              title="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto no-scrollbar">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'taxonomy', label: 'Universal Hierarchy', icon: FolderTree },
            { id: 'categories', label: 'Legacy Categories', icon: FolderTree },
            { id: 'items', label: 'Legacy Menu Items', icon: UtensilsCrossed },
            { id: 'toppings', label: 'Extra Toppings', icon: Plus },
            { id: 'combos', label: 'Combos', icon: Sparkles },
            { id: 'orders', label: 'Orders List', icon: ClipboardList, badge: orders.filter(o => o.orderStatus === 'NEW').length },
            { id: 'invoices', label: 'Billing & Invoices', icon: Receipt },
            { id: 'payments', label: 'Verify Payments', icon: FileCheck, badge: payments.filter(p => p.paymentStatus === 'PENDING').length },
            { id: 'reviews', label: 'Moderation', icon: Star, badge: reviews.filter(r => r.status === 'PENDING').length },
            { id: 'gallery', label: 'Our Gallery', icon: ImageIcon },
            { id: 'settings', label: 'Store Config', icon: Settings },
            { id: 'contact_messages', label: 'Customer Inquiries', icon: Mail, badge: contactMessages.filter(m => !m.isRead).length },
            { id: 'logs', label: 'Audit Trail', icon: History }
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setAdminSearch('');
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider transition cursor-pointer ${activeTab === item.id ? 'bg-brand-orange text-white' : 'hover:bg-white/5 hover:text-white text-slate-400'}`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="bg-brand-yellow text-amber-950 font-bold px-1.5 py-0.5 rounded-md text-[10px]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer info */}
        <div className="p-4 border-t border-white/5 text-[10px] text-slate-500 text-center">
          <p>Logged in: {currentUser?.name}</p>
          <p className="mt-1 font-mono">v1.2.6 (Production)</p>
        </div>
      </aside>

      {/* 2. CORE VIEW SWITCHER */}
      <main className="flex-1 h-screen overflow-y-auto p-4 md:p-6 lg:p-8 space-y-8 no-print">
        {/* Admin Section Title header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition cursor-pointer bg-white border border-slate-200 shadow-sm"
              title="Toggle Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 hidden sm:block">Mustang CMS Control</span>
              <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 uppercase tracking-tight sm:mt-1">{activeTab} panel</h2>
            </div>
          </div>
          <button
            onClick={loadDashboardData}
            className="text-xs font-bold text-brand-orange bg-brand-orange/15 border border-brand-orange/15 px-3 py-1.5 rounded-lg cursor-pointer flex items-center space-x-2"
          >
            <span className="hidden sm:inline">Refresh Data</span>
            <History className="w-3.5 h-3.5 sm:hidden" />
          </button>
        </div>

        {/* LOADING SHIM */}
        {statsLoading && (
          <div className="text-center py-20">
            <span className="text-xs font-bold text-slate-400 uppercase animate-pulse">Syncing Mustang database collections...</span>
          </div>
        )}

        {!statsLoading && (
          <>
            {/* TABS VIEW ROUTER */}

            {/* TAB: DASHBOARD */}
            {activeTab === 'dashboard' && stats && (
              <div className="space-y-8">
                {/* Metrics boxes row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Sales</span>
                    <p className="font-mono text-2xl font-bold text-slate-900 mt-2">Rs. {stats.totalSales}</p>
                    <span className="text-[10px] text-emerald-600 block mt-1 font-semibold">🟢 Fully Paid invoices</span>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Unreconciled / Pending</span>
                    <p className="font-mono text-2xl font-bold text-slate-900 mt-2 font-semibold text-brand-orange">Rs. {stats.pendingSales}</p>
                    <span className="text-[10px] text-slate-400 block mt-1">Issued draft & unpaid balances</span>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">New Order Inquiries</span>
                    <p className="font-mono text-2xl font-bold text-slate-900 mt-2">{stats.newOrders}</p>
                    <span className="text-[10px] text-slate-400 block mt-1">Total orders: {stats.totalOrders}</span>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Action Queue</span>
                    <div className="flex items-center space-x-2 mt-2.5">
                      <span className="bg-rose-50 text-rose-700 font-bold px-2 py-1 rounded text-xs">
                        {stats.pendingProofs} Proofs
                      </span>
                      <span className="bg-brand-yellow/15 text-amber-800 font-bold px-2 py-1 rounded text-xs">
                        {stats.pendingReviews} Reviews
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 block mt-2">Needs Cashier intervention</span>
                  </div>
                </div>

                {/* Dashboard layout rows */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Left Recent incoming orders */}
                  <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-100 space-y-4">
                    <h3 className="font-display font-bold text-lg text-slate-900">Recent Customer Inquiries</h3>
                    <div className="divide-y divide-slate-100">
                      {stats.latestOrders.map((o: Order) => (
                        <div key={o.id} className="py-3 flex items-center justify-between text-sm">
                          <div className="space-y-1">
                            <p className="font-semibold text-slate-950">{o.customerName} ({o.customerPhone})</p>
                            <p className="text-xs text-slate-400 font-mono">{o.orderNumber} • Rs. {o.grandTotal}</p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="text-xs bg-slate-100 px-2.5 py-1 rounded-md uppercase font-semibold text-slate-600">
                              {o.orderStatus}
                            </span>
                            <button
                              onClick={() => {
                                setActiveTab('orders');
                                setAdminSearch(o.orderNumber);
                              }}
                              className="p-1 bg-slate-50 text-slate-600 hover:bg-slate-100 rounded-lg transition"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right Bestsellers aggregated */}
                  <div className="bg-white p-6 rounded-3xl border border-slate-100 space-y-4">
                    <h3 className="font-display font-bold text-lg text-slate-900">Popular Selling Dishes</h3>
                    <div className="space-y-3">
                      {stats.topSelling.map((ts: any, idx: number) => (
                        <div key={idx} className="flex items-center justify-between text-xs py-2 border-b border-slate-50">
                          <div>
                            <p className="font-semibold text-slate-900">{ts.title}</p>
                            <p className="text-slate-400 mt-0.5">Quantity Sold: {ts.count}</p>
                          </div>
                          <span className="font-mono font-bold text-slate-800">Rs. {ts.total}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: TAXONOMY */}
            {activeTab === 'taxonomy' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display font-bold text-lg text-slate-900">Universal Hierarchy Builder</h3>
                    <p className="text-xs text-slate-500 mt-1">Manage all categories, items, variants, and addons in a single nested tree.</p>
                  </div>
                  <button
                    onClick={() => {
                      setEditingId(null);
                      setFormData({ 
                        parentId: null, 
                        type: 'CATEGORY', 
                        name: '', 
                        slug: '', 
                        sortOrder: 10, 
                        isActive: true 
                      });
                      setActiveModal('taxonomy-form');
                    }}
                    className="inline-flex items-center space-x-1.5 bg-brand-orange text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer transition hover:bg-brand-orange/90"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create Root Node</span>
                  </button>
                </div>

                <div className="bg-white rounded-[24px] border border-slate-100 shadow-xs p-6">
                  {taxonomyTree.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 text-sm">
                      <FolderTree className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      No nodes found in the hierarchy. Create a root node to get started.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {taxonomyTree.map(node => (
                        <TaxonomyTreeNode 
                          key={node.id} 
                          node={node} 
                          onEdit={(n) => {
                            setEditingId(n.id);
                            setFormData({ ...n });
                            setActiveModal('taxonomy-form');
                          }}
                          onAddChild={(n) => {
                            setEditingId(null);
                            setFormData({
                              parentId: n.id,
                              type: n.type === 'CATEGORY' ? 'SUBCATEGORY' : 'MENU_ITEM',
                              name: '',
                              slug: '',
                              sortOrder: 10,
                              isActive: true
                            });
                            setActiveModal('taxonomy-form');
                          }}
                          onDelete={(id) => {
                            showConfirm('Delete Node', 'Are you sure? All children will also be deleted.', async () => {
                              try {
                                await api.admin.deleteTaxonomyNode(id);
                                showToast('Node deleted', 'success');
                                loadDashboardData();
                              } catch (err: any) {
                                showToast(err.message, 'error');
                              }
                            });
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB: CATEGORIES */}
            {activeTab === 'categories' && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <h3 className="font-display font-bold text-lg text-slate-900 hidden md:block">Manage Menu Categories</h3>
                    <div className="relative max-w-xs w-full">
                      <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        value={adminSearch}
                        onChange={(e) => setAdminSearch(e.target.value)}
                        placeholder="Search categories..."
                        className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-3 w-full md:w-auto">
                    <select
                      value={adminStatusFilter}
                      onChange={(e) => setAdminStatusFilter(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                    >
                      <option value="ALL">All Status</option>
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                    </select>
                    {selectedIds.length > 0 && (
                      <button
                        onClick={() => handleBulkDelete('categories')}
                        className="inline-flex items-center space-x-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer transition"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete ({selectedIds.length})</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setEditingId(null);
                        setFormData({ sortOrder: 10, isActive: true });
                        setActiveModal('cat-form');
                      }}
                      className="inline-flex items-center space-x-1.5 bg-brand-orange text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer transition hover:bg-brand-orange/90 whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Create Category</span>
                    </button>
                  </div>
                </div>

                {(() => {
                  let filteredCategories = categories.filter(c => c.name.toLowerCase().includes(adminSearch.toLowerCase()));
                  if (adminStatusFilter !== 'ALL') {
                    filteredCategories = filteredCategories.filter(c => (adminStatusFilter === 'ACTIVE' ? c.isActive : !c.isActive));
                  }

                  return (
                    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead className="bg-slate-50 border-b border-slate-150 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                          <tr>
                            <th className="p-4 w-12">
                              <input 
                                type="checkbox" 
                                className="w-4 h-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                                checked={selectedIds.length === filteredCategories.length && filteredCategories.length > 0}
                                onChange={() => toggleSelectAll(filteredCategories.map(c => c.id))}
                              />
                            </th>
                        <th className="p-4">Name & Slug</th>
                        <th className="p-4">Description</th>
                        <th className="p-4">Sort Order</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCategories.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50/50">
                          <td className="p-4 w-12">
                            <input 
                              type="checkbox" 
                              className="w-4 h-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                              checked={selectedIds.includes(c.id)}
                              onChange={() => toggleSelect(c.id)}
                            />
                          </td>
                          <td className="p-4">
                            <div className="font-bold text-slate-950">{c.name}</div>
                            <div className="text-xs text-slate-400 font-mono mt-0.5">/{c.slug}</div>
                          </td>
                          <td className="p-4 text-slate-500 max-w-xs truncate">{c.description || 'No description'}</td>
                          <td className="p-4 font-mono font-semibold">{c.sortOrder}</td>
                          <td className="p-4">
                            <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                              {c.isActive ? 'ACTIVE' : 'INACTIVE'}
                            </span>
                          </td>
                          <td className="p-4 text-right space-x-1.5">
                            <button
                              onClick={() => {
                                setEditingId(c.id);
                                setFormData(c);
                                setActiveModal('cat-form');
                              }}
                              className="p-1.5 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg transition"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteCategory(c.id)}
                              className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                );
              })()}
              </div>
            )}

            {/* TAB: MENU ITEMS */}
            {activeTab === 'items' && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="relative max-w-xs w-full">
                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={adminSearch}
                      onChange={(e) => setAdminSearch(e.target.value)}
                      placeholder="Search menu items..."
                      className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-brand-orange text-slate-800"
                    />
                  </div>

                  <div className="flex items-center gap-3 w-full md:w-auto overflow-x-auto no-scrollbar">
                    <select
                      value={adminStatusFilter}
                      onChange={(e) => setAdminStatusFilter(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-orange text-slate-800 whitespace-nowrap"
                    >
                      <option value="ALL">All Categories</option>
                      {categories.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>

                    <select
                      value={adminSortBy}
                      onChange={(e) => setAdminSortBy(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-brand-orange text-slate-800 whitespace-nowrap"
                    >
                      <option value="DEFAULT">Recommended Sort</option>
                      <option value="PRICE_HIGH">Price: High to Low</option>
                      <option value="PRICE_LOW">Price: Low to High</option>
                      <option value="NAME_AZ">Name: A to Z</option>
                    </select>

                    {selectedIds.length > 0 && (
                      <button
                        onClick={() => handleBulkDelete('items')}
                        className="inline-flex items-center space-x-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold text-xs px-4 py-2 rounded-xl cursor-pointer transition whitespace-nowrap"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete ({selectedIds.length})</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setEditingId(null);
                        setFormData({ price: 100, sortOrder: 10, isActive: true, isAvailable: true, variants: [] });
                        setActiveModal('item-form');
                      }}
                      className="inline-flex items-center space-x-1.5 bg-brand-orange text-white font-bold text-xs px-4 py-2 rounded-xl cursor-pointer transition hover:bg-brand-orange/90 whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Create Menu Item</span>
                    </button>
                  </div>
                </div>

                {(() => {
                  let filteredItems = items.filter(i => i.title.toLowerCase().includes(adminSearch.toLowerCase()));
                  if (adminStatusFilter !== 'ALL') {
                    filteredItems = filteredItems.filter(i => i.categoryId === adminStatusFilter);
                  }

                  let sortedItems = [...filteredItems].sort((a, b) => {
                    const priceA = a.discountPrice ?? a.price;
                    const priceB = b.discountPrice ?? b.price;
                    if (adminSortBy === 'PRICE_HIGH') return priceB - priceA;
                    if (adminSortBy === 'PRICE_LOW') return priceA - priceB;
                    if (adminSortBy === 'NAME_AZ') return a.title.localeCompare(b.title);
                    return a.sortOrder - b.sortOrder;
                  });

                  return (
                    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead className="bg-slate-50 border-b border-slate-150 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                          <tr>
                            <th className="p-4 w-12">
                              <input 
                                type="checkbox" 
                                className="w-4 h-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                                checked={selectedIds.length === sortedItems.length && sortedItems.length > 0}
                                onChange={() => toggleSelectAll(sortedItems.map(i => i.id))}
                              />
                            </th>
                        <th className="p-4">Item details</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Base Price</th>
                        <th className="p-4">Spicy/Veg</th>
                        <th className="p-4">Bestseller/Featured</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sortedItems.map((i) => {
                          const cat = categories.find(c => c.id === i.categoryId);
                          return (
                            <tr key={i.id} className="hover:bg-slate-50/50">
                              <td className="p-4 w-12">
                                <input 
                                  type="checkbox" 
                                  className="w-4 h-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                                  checked={selectedIds.includes(i.id)}
                                  onChange={() => toggleSelect(i.id)}
                                />
                              </td>
                              <td className="p-4">
                                <div className="font-bold text-slate-950">{i.title}</div>
                                <div className="text-[11px] text-slate-400 font-mono mt-0.5">/{i.slug}</div>
                              </td>
                              <td className="p-4">
                                <span className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-600 font-medium">{cat?.name || 'Unknown'}</span>
                              </td>
                              <td className="p-4 font-mono font-semibold">
                                {i.discountPrice !== null ? (
                                  <div className="flex flex-col">
                                    <span className="text-emerald-700">Rs. {i.discountPrice}</span>
                                    <span className="text-[10px] text-slate-400 line-through">Rs. {i.price}</span>
                                  </div>
                                ) : (
                                  `Rs. ${i.price}`
                                )}
                              </td>
                              <td className="p-4 space-y-1">
                                <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold ${i.isVeg ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{i.isVeg ? 'VEG' : 'NON-VEG'}</span>
                                {i.isSpicy && <span className="block text-[10px] text-brand-red font-semibold">🌶️ Spicy (x{i.spiceLevel})</span>}
                              </td>
                              <td className="p-4 space-y-1">
                                {i.isBestseller && <span className="inline-block bg-brand-yellow/15 text-amber-800 font-bold px-1.5 py-0.5 rounded text-[9px]">BESTSELLER</span>}
                                {i.isFeatured && <span className="inline-block bg-brand-orange/5 text-brand-orange font-bold px-1.5 py-0.5 rounded text-[9px] ml-1">FEATURED</span>}
                              </td>
                              <td className="p-4">
                                <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${i.isAvailable ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                                  {i.isAvailable ? 'AVAILABLE' : 'OUT_OF_STOCK'}
                                </span>
                              </td>
                              <td className="p-4 text-right space-x-1.5">
                                <button
                                  onClick={() => {
                                    setEditingId(i.id);
                                    setFormData(i);
                                    setActiveModal('item-form');
                                  }}
                                  className="p-1.5 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg transition"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteItem(i.id)}
                                  className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg transition"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
                );
              })()}
              </div>
            )}

            {/* TAB: EXTRA TOPPINGS */}
            {activeTab === 'toppings' && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <h3 className="font-display font-bold text-lg text-slate-900 hidden md:block">Manage Extra Toppings</h3>
                    <div className="relative max-w-xs w-full">
                      <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        value={adminSearch}
                        onChange={(e) => setAdminSearch(e.target.value)}
                        placeholder="Search toppings..."
                        className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-3 w-full md:w-auto">
                    <select
                      value={adminStatusFilter}
                      onChange={(e) => setAdminStatusFilter(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                    >
                      <option value="ALL">All Status</option>
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                    </select>
                    {selectedIds.length > 0 && (
                      <button
                        onClick={() => handleBulkDelete('toppings')}
                        className="inline-flex items-center space-x-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer transition"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete ({selectedIds.length})</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setEditingId(null);
                        setFormData({ price: 30, sortOrder: 10, isActive: true });
                        setActiveModal('topping-form');
                      }}
                      className="inline-flex items-center space-x-1.5 bg-brand-orange text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer transition hover:bg-brand-orange/90 whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Create Topping</span>
                    </button>
                  </div>
                </div>

                {(() => {
                  let filteredToppings = toppings.filter(t => t.name.toLowerCase().includes(adminSearch.toLowerCase()));
                  if (adminStatusFilter !== 'ALL') {
                    filteredToppings = filteredToppings.filter(t => (adminStatusFilter === 'ACTIVE' ? t.isActive : !t.isActive));
                  }

                  return (
                    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead className="bg-slate-50 border-b border-slate-150 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                          <tr>
                            <th className="p-4 w-12">
                              <input 
                                type="checkbox" 
                                className="w-4 h-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                                checked={selectedIds.length === filteredToppings.length && filteredToppings.length > 0}
                                onChange={() => toggleSelectAll(filteredToppings.map(t => t.id))}
                              />
                            </th>
                        <th className="p-4">Name</th>
                        <th className="p-4">Price</th>
                        <th className="p-4">Description</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredToppings.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50/50">
                          <td className="p-4 w-12">
                            <input 
                              type="checkbox" 
                              className="w-4 h-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                              checked={selectedIds.includes(t.id)}
                              onChange={() => toggleSelect(t.id)}
                            />
                          </td>
                          <td className="p-4 font-bold text-slate-950">{t.name}</td>
                          <td className="p-4 font-mono font-bold text-slate-900">Rs. {t.price}</td>
                          <td className="p-4 text-slate-500 max-w-xs truncate">{t.description || 'No description'}</td>
                          <td className="p-4">
                            <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${t.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                              {t.isActive ? 'ACTIVE' : 'INACTIVE'}
                            </span>
                          </td>
                          <td className="p-4 text-right space-x-1.5">
                            <button
                              onClick={() => {
                                setEditingId(t.id);
                                setFormData(t);
                                setActiveModal('topping-form');
                              }}
                              className="p-1.5 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg transition"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteTopping(t.id)}
                              className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                );
              })()}
              </div>
            )}

            {/* TAB: COMBOS */}
            {activeTab === 'combos' && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <h3 className="font-display font-bold text-lg text-slate-900 hidden md:block">Value Sharing Combos</h3>
                    <div className="relative max-w-xs w-full">
                      <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        value={adminSearch}
                        onChange={(e) => setAdminSearch(e.target.value)}
                        placeholder="Search combos..."
                        className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-3 w-full md:w-auto">
                    <select
                      value={adminStatusFilter}
                      onChange={(e) => setAdminStatusFilter(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                    >
                      <option value="ALL">All Status</option>
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                    </select>
                    {selectedIds.length > 0 && (
                      <button
                        onClick={() => handleBulkDelete('combos')}
                        className="inline-flex items-center space-x-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer transition"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete ({selectedIds.length})</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setEditingId(null);
                        setFormData({ originalPrice: 500, comboPrice: 399, sortOrder: 10, isActive: true, includedItemsRaw: '' });
                        setActiveModal('combo-form');
                      }}
                      className="inline-flex items-center space-x-1.5 bg-brand-orange text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer transition hover:bg-brand-orange/90 whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Create Combo</span>
                    </button>
                  </div>
                </div>

                {(() => {
                  let filteredCombos = combos.filter(c => c.name.toLowerCase().includes(adminSearch.toLowerCase()));
                  if (adminStatusFilter !== 'ALL') {
                    filteredCombos = filteredCombos.filter(c => (adminStatusFilter === 'ACTIVE' ? c.isActive : !c.isActive));
                  }

                  return (
                    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead className="bg-slate-50 border-b border-slate-150 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                          <tr>
                            <th className="p-4 w-12">
                              <input 
                                type="checkbox" 
                                className="w-4 h-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                                checked={selectedIds.length === filteredCombos.length && filteredCombos.length > 0}
                                onChange={() => toggleSelectAll(filteredCombos.map(c => c.id))}
                              />
                            </th>
                        <th className="p-4">Combo Detail</th>
                        <th className="p-4">Pricing</th>
                        <th className="p-4">Included Dishes</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCombos.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50/50">
                          <td className="p-4 w-12">
                            <input 
                              type="checkbox" 
                              className="w-4 h-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                              checked={selectedIds.includes(c.id)}
                              onChange={() => toggleSelect(c.id)}
                            />
                          </td>
                          <td className="p-4">
                            <div className="font-bold text-slate-950">{c.name}</div>
                            <div className="text-xs text-slate-400 font-mono mt-0.5">/{c.slug}</div>
                          </td>
                          <td className="p-4">
                            <div className="flex flex-col font-mono">
                              <span className="font-bold text-slate-900">Rs. {c.comboPrice}</span>
                              <span className="text-[10px] text-slate-400 line-through">Rs. {c.originalPrice}</span>
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="space-y-0.5 max-w-xs text-xs text-slate-600">
                              {c.includedItemNames.map((itm, idx) => (
                                <div key={idx}>• {itm}</div>
                              ))}
                            </div>
                          </td>
                          <td className="p-4">
                            <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                              {c.isActive ? 'ACTIVE' : 'INACTIVE'}
                            </span>
                          </td>
                          <td className="p-4 text-right space-x-1.5">
                            <button
                              onClick={() => {
                                setEditingId(c.id);
                                setFormData({
                                  ...c,
                                  includedItemsRaw: c.includedItemNames.join('\n')
                                });
                                setActiveModal('combo-form');
                              }}
                              className="p-1.5 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg transition"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteCombo(c.id)}
                              className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                );
              })()}
              </div>
            )}

            {/* TAB: ORDERS */}
            {activeTab === 'orders' && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="relative max-w-sm w-full">
                    <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={adminSearch}
                      onChange={(e) => setAdminSearch(e.target.value)}
                      placeholder="Search order number or customer name..."
                      className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                    />
                  </div>
                  <div className="flex items-center gap-3 w-full md:w-auto">
                    <select
                      value={adminStatusFilter}
                      onChange={(e) => setAdminStatusFilter(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                    >
                      <option value="ALL">All Status</option>
                      <option value="NEW">New</option>
                      <option value="CONFIRMED">Confirmed</option>
                      <option value="PREPARING">Preparing</option>
                      <option value="READY">Ready</option>
                      <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>

                    <select
                      value={adminSortBy}
                      onChange={(e) => setAdminSortBy(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                    >
                      <option value="DATE_DESC">Newest First</option>
                      <option value="DATE_ASC">Oldest First</option>
                      <option value="AMOUNT_HIGH">Amount: High to Low</option>
                      <option value="AMOUNT_LOW">Amount: Low to High</option>
                    </select>

                    {selectedIds.length > 0 && (
                      <button
                        onClick={() => handleBulkDelete('orders')}
                        className="inline-flex items-center space-x-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer transition"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete ({selectedIds.length})</span>
                      </button>
                    )}
                  </div>
                </div>

                {(() => {
                  let filteredOrders = orders.filter(o => 
                    o.orderNumber.toLowerCase().includes(adminSearch.toLowerCase()) || 
                    o.customerName.toLowerCase().includes(adminSearch.toLowerCase()) ||
                    (o.customerPhone && o.customerPhone.toLowerCase().includes(adminSearch.toLowerCase()))
                  );
                  if (adminStatusFilter !== 'ALL') {
                    filteredOrders = filteredOrders.filter(o => o.orderStatus === adminStatusFilter);
                  }
                  
                  let sortedOrders = [...filteredOrders].sort((a, b) => {
                    if (adminSortBy === 'DATE_DESC') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                    if (adminSortBy === 'DATE_ASC') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                    if (adminSortBy === 'AMOUNT_HIGH') return b.grandTotal - a.grandTotal;
                    if (adminSortBy === 'AMOUNT_LOW') return a.grandTotal - b.grandTotal;
                    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                  });

                  return (
                    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead className="bg-slate-50 border-b border-slate-150 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                          <tr>
                            <th className="p-4 w-12">
                              <input 
                                type="checkbox" 
                                className="w-4 h-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                                checked={selectedIds.length === sortedOrders.length && sortedOrders.length > 0}
                                onChange={() => toggleSelectAll(sortedOrders.map(o => o.id))}
                              />
                            </th>
                            <th className="p-4">Order info</th>
                            <th className="p-4">Customer Details</th>
                            <th className="p-4">Amount</th>
                            <th className="p-4">Order Status</th>
                            <th className="p-4">Payment Status</th>
                            <th className="p-4">Inquiry Date</th>
                            <th className="p-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {sortedOrders.map((o) => (

                          <tr key={o.id} className="hover:bg-slate-50/50">
                            <td className="p-4 w-12">
                              <input 
                                type="checkbox" 
                                className="w-4 h-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                                checked={selectedIds.includes(o.id)}
                                onChange={() => toggleSelect(o.id)}
                              />
                            </td>
                            <td className="p-4 font-mono font-bold text-slate-900">{o.orderNumber}</td>
                            <td className="p-4">
                              <div className="font-bold text-slate-950">{o.customerName}</div>
                              <div className="text-xs text-slate-400 mt-0.5">{o.customerPhone} • {o.customerAddress}</div>
                            </td>
                            <td className="p-4 font-mono font-semibold">Rs. {o.grandTotal}</td>
                            <td className="p-4">
                              <div className="relative inline-block text-left">
                                <select
                                  value={o.orderStatus}
                                  onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                                  className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700 font-semibold focus:outline-none"
                                >
                                  <option value="NEW">🆕 NEW</option>
                                  <option value="CONFIRMED">👍 CONFIRMED</option>
                                  <option value="PREPARING">🍳 PREPARING</option>
                                  <option value="READY">🛎️ READY</option>
                                  <option value="OUT_FOR_DELIVERY">🚴 OUT FOR DELIVERY</option>
                                  <option value="COMPLETED">✅ COMPLETED</option>
                                  <option value="CANCELLED">❌ CANCELLED</option>
                                </select>
                              </div>
                            </td>
                            <td className="p-4">
                              <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${o.paymentStatus === 'PAID' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                                {o.paymentStatus}
                              </span>
                            </td>
                            <td className="p-4 text-xs text-slate-400 font-medium">
                              {new Date(o.createdAt).toLocaleString()}
                            </td>
                            <td className="p-4 text-right">
                              {/* Message Client via WhatsApp */}
                              <a
                                href={`https://wa.me/${o.customerPhone.replace(/\D/g, '').startsWith('977') ? o.customerPhone.replace(/\D/g, '') : '977' + o.customerPhone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${o.customerName}, this is Mustang Fries & Burger. We are contacting you regarding your order #${o.orderNumber}.`)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center space-x-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-xs px-3 py-1.5 rounded-lg transition"
                              >
                                <span>WhatsApp Client</span>
                              </a>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                );
              })()}
              </div>
            )}

            {/* TAB: INVOICES */}
            {activeTab === 'invoices' && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="relative max-w-sm w-full">
                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={adminSearch}
                      onChange={(e) => setAdminSearch(e.target.value)}
                      placeholder="Search invoice number or customer name..."
                      className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                    />
                  </div>

                  <div className="flex items-center gap-3 w-full md:w-auto">
                    <select
                      value={adminStatusFilter}
                      onChange={(e) => setAdminStatusFilter(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                    >
                      <option value="ALL">All Status</option>
                      <option value="DRAFT">Draft</option>
                      <option value="ISSUED">Issued</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>

                    <select
                      value={adminSortBy}
                      onChange={(e) => setAdminSortBy(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                    >
                      <option value="DATE_DESC">Newest First</option>
                      <option value="DATE_ASC">Oldest First</option>
                      <option value="AMOUNT_HIGH">Amount: High to Low</option>
                      <option value="AMOUNT_LOW">Amount: Low to High</option>
                    </select>

                    {selectedIds.length > 0 && (
                      <button
                        onClick={() => handleBulkDelete('invoices')}
                        className="inline-flex items-center space-x-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer transition"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete ({selectedIds.length})</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setEditingId(null);
                        setFormData({ items: [] });
                        setActiveModal('invoice-manual');
                      }}
                      className="inline-flex items-center space-x-1.5 bg-brand-orange text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer transition hover:bg-brand-orange/90"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Create Manual</span>
                    </button>
                  </div>
                </div>

                {(() => {
                  let filteredInvoices = invoices.filter(i => 
                    i.invoiceNumber.toLowerCase().includes(adminSearch.toLowerCase()) || 
                    i.customerName.toLowerCase().includes(adminSearch.toLowerCase()) ||
                    (i.customerPhone && i.customerPhone.toLowerCase().includes(adminSearch.toLowerCase()))
                  );
                  if (adminStatusFilter !== 'ALL') {
                    filteredInvoices = filteredInvoices.filter(i => i.invoiceStatus === adminStatusFilter);
                  }
                  
                  let sortedInvoices = [...filteredInvoices].sort((a, b) => {
                    if (adminSortBy === 'DATE_DESC') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                    if (adminSortBy === 'DATE_ASC') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                    if (adminSortBy === 'AMOUNT_HIGH') return b.grandTotal - a.grandTotal;
                    if (adminSortBy === 'AMOUNT_LOW') return a.grandTotal - b.grandTotal;
                    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                  });

                  return (
                    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead className="bg-slate-50 border-b border-slate-150 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                          <tr>
                            <th className="p-4 w-12">
                              <input 
                                type="checkbox" 
                                className="w-4 h-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                                checked={selectedIds.length === sortedInvoices.length && sortedInvoices.length > 0}
                                onChange={() => toggleSelectAll(sortedInvoices.map(i => i.id))}
                              />
                            </th>
                        <th className="p-4">Invoice #</th>
                        <th className="p-4">Customer Details</th>
                        <th className="p-4">Subtotal</th>
                        <th className="p-4">Grand Total</th>
                        <th className="p-4">Invoice Status</th>
                        <th className="p-4">Payment Status</th>
                        <th className="p-4">Issued At</th>
                        <th className="p-4 text-right">Receipt / Print</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sortedInvoices.map((i) => (
                          <tr key={i.id} className="hover:bg-slate-50/50">
                            <td className="p-4 w-12">
                              <input 
                                type="checkbox" 
                                className="w-4 h-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                                checked={selectedIds.includes(i.id)}
                                onChange={() => toggleSelect(i.id)}
                              />
                            </td>
                            <td className="p-4 font-mono font-bold text-slate-900">{i.invoiceNumber}</td>
                            <td className="p-4">
                              <div className="font-bold text-slate-950">{i.customerName}</div>
                              <div className="text-xs text-slate-400 mt-0.5">{i.customerPhone}</div>
                            </td>
                            <td className="p-4 font-mono">Rs. {i.subtotal}</td>
                            <td className="p-4 font-mono font-bold text-slate-950">Rs. {i.grandTotal}</td>
                            <td className="p-4">
                              <select
                                value={i.invoiceStatus}
                                onChange={(e) => handleUpdateInvoiceStatus(i.id, e.target.value, i.paymentStatus)}
                                className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700 font-semibold focus:outline-none"
                              >
                                <option value="DRAFT">📋 DRAFT</option>
                                <option value="ISSUED">📬 ISSUED</option>
                                <option value="PAID">✅ PAID</option>
                                <option value="UNPAID">🔴 UNPAID</option>
                                <option value="CANCELLED">❌ CANCELLED</option>
                                <option value="REFUNDED">↩️ REFUNDED</option>
                              </select>
                            </td>
                            <td className="p-4">
                              <select
                                value={i.paymentStatus}
                                onChange={(e) => handleUpdateInvoiceStatus(i.id, i.invoiceStatus, e.target.value)}
                                className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700 font-semibold focus:outline-none"
                              >
                                <option value="PENDING">⏳ PENDING</option>
                                <option value="PAID">💳 PAID</option>
                                <option value="FAILED">🚨 FAILED</option>
                                <option value="CANCELLED">❌ CANCELLED</option>
                                <option value="REFUNDED">↩️ REFUNDED</option>
                              </select>
                            </td>
                            <td className="p-4 text-xs text-slate-400 font-medium">
                              {i.issuedAt ? new Date(i.issuedAt).toLocaleString() : 'Not issued'}
                            </td>
                            <td className="p-4 text-right">
                              <button
                                onClick={() => handleViewInvoice(i)}
                                className="inline-flex items-center space-x-1 p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition text-xs font-semibold"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>View Bill</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                );
              })()}
              </div>
            )}

            {/* TAB: VERIFY PAYMENTS */}
            {activeTab === 'payments' && (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <h3 className="font-display font-bold text-lg text-slate-900 hidden md:block">Manage Payment Proofs</h3>
                    <div className="relative max-w-xs w-full">
                      <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        value={adminSearch}
                        onChange={(e) => setAdminSearch(e.target.value)}
                        placeholder="Search invoice or txn reference..."
                        className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-3 w-full md:w-auto">
                    <select
                      value={adminStatusFilter}
                      onChange={(e) => setAdminStatusFilter(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                    >
                      <option value="ALL">All Status</option>
                      <option value="PENDING">Pending</option>
                      <option value="PAID">Verified (Paid)</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                    {selectedIds.length > 0 && (
                      <button
                        onClick={() => handleBulkDelete('payments')}
                        className="inline-flex items-center space-x-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer transition"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete ({selectedIds.length})</span>
                      </button>
                    )}
                  </div>
                </div>
                {(() => {
                  let filteredPayments = payments.filter(p => {
                    const linkedInv = invoices.find(inv => inv.id === p.invoiceId);
                    const invNoMatch = linkedInv?.invoiceNumber?.toLowerCase().includes(adminSearch.toLowerCase());
                    const refMatch = p.transactionReference?.toLowerCase().includes(adminSearch.toLowerCase());
                    return invNoMatch || refMatch;
                  });
                  if (adminStatusFilter !== 'ALL') {
                    filteredPayments = filteredPayments.filter(p => p.paymentStatus === adminStatusFilter);
                  }

                  return (
                    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead className="bg-slate-50 border-b border-slate-150 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                          <tr>
                            <th className="p-4 w-12">
                              <input 
                                type="checkbox" 
                                className="w-4 h-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                                checked={selectedIds.length === filteredPayments.length && filteredPayments.length > 0}
                                onChange={() => toggleSelectAll(filteredPayments.map(p => p.id))}
                              />
                            </th>
                        <th className="p-4">Linked Invoice</th>
                        <th className="p-4">E-Wallet Method</th>
                        <th className="p-4">Amount</th>
                        <th className="p-4">Txn Reference</th>
                        <th className="p-4">Proof Screenshot</th>
                        <th className="p-4">Verification Status</th>
                        <th className="p-4 text-right">Verify actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPayments.map((p) => {
                        const linkedInv = invoices.find(inv => inv.id === p.invoiceId);
                        return (
                          <tr key={p.id} className="hover:bg-slate-50/50">
                            <td className="p-4 w-12">
                              <input 
                                type="checkbox" 
                                className="w-4 h-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                                checked={selectedIds.includes(p.id)}
                                onChange={() => toggleSelect(p.id)}
                              />
                            </td>
                            <td className="p-4 font-mono font-bold text-slate-900">
                              {linkedInv?.invoiceNumber || 'Unknown'}
                            </td>
                            <td className="p-4">
                              <span className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-600 font-semibold">{p.paymentMethodName}</span>
                            </td>
                            <td className="p-4 font-mono font-semibold">Rs. {p.amount}</td>
                            <td className="p-4 font-mono text-xs">{p.transactionReference || 'N/A'}</td>
                            <td className="p-4">
                              {p.paymentScreenshotUrl ? (
                                <button
                                  onClick={() => {
                                    setZoomScreenshot(p.paymentScreenshotUrl);
                                    setSelectedPaymentId(p.id);
                                    setShowRejectBox(false);
                                  }}
                                  className="inline-flex items-center space-x-1 bg-brand-orange/10 text-brand-orange text-xs font-bold px-2.5 py-1.5 rounded-lg border border-brand-orange/15"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>View Receipt</span>
                                </button>
                              ) : (
                                <span className="text-slate-400 text-xs italic">No screenshot</span>
                              )}
                            </td>
                            <td className="p-4">
                              <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${p.paymentStatus === 'PAID' ? 'bg-emerald-50 text-emerald-700' : p.paymentStatus === 'REJECTED' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>
                                {p.paymentStatus}
                              </span>
                            </td>
                            <td className="p-4 text-right space-x-1.5">
                              {p.paymentStatus === 'PENDING' && (
                                <>
                                  <button
                                    onClick={() => handleVerifyPaymentScreenshot(p.id)}
                                    className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg transition"
                                  >
                                    Verify
                                  </button>
                                  <button
                                    onClick={() => {
                                      setSelectedPaymentId(p.id);
                                      setZoomScreenshot(p.paymentScreenshotUrl);
                                      setShowRejectBox(true);
                                    }}
                                    className="text-xs bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold px-3 py-1.5 rounded-lg transition"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                );
              })()}
              </div>
            )}

            {/* TAB: REVIEWS MODERATION */}
            {activeTab === 'reviews' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-lg text-slate-900">Manage Customer Reviews</h3>
                  <div className="flex items-center gap-3">
                    {selectedIds.length > 0 && (
                      <button
                        onClick={() => handleBulkDelete('reviews')}
                        className="inline-flex items-center space-x-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer transition"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete Selected ({selectedIds.length})</span>
                      </button>
                    )}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead className="bg-slate-50 border-b border-slate-150 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                      <tr>
                        <th className="p-4 w-12">
                          <input 
                            type="checkbox" 
                            className="w-4 h-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                            checked={selectedIds.length === reviews.length && reviews.length > 0}
                            onChange={() => toggleSelectAll(reviews.map(r => r.id))}
                          />
                        </th>
                        <th className="p-4">Author Name & Email</th>
                        <th className="p-4">Rating</th>
                        <th className="p-4">Feedback message</th>
                        <th className="p-4">Date</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {reviews.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50/50">
                          <td className="p-4 w-12">
                            <input 
                              type="checkbox" 
                              className="w-4 h-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                              checked={selectedIds.includes(r.id)}
                              onChange={() => toggleSelect(r.id)}
                            />
                          </td>
                          <td className="p-4">
                            <div className="font-bold text-slate-950">{r.name}</div>
                            <div className="text-xs text-slate-400 font-mono mt-0.5">{r.email}</div>
                          </td>
                          <td className="p-4">
                            <div className="flex space-x-0.5">
                              {[1, 2, 3, 4, 5].map(star => (
                                <span key={star} className={`text-sm ${star <= r.rating ? 'text-brand-yellow' : 'text-slate-200'}`}>★</span>
                              ))}
                            </div>
                          </td>
                          <td className="p-4 text-slate-600 max-w-sm font-medium">
                            <p>{r.message}</p>
                            {r.adminReply && (
                              <div className="mt-2 p-2.5 bg-slate-50 border-l-2 border-brand-orange rounded-r-lg text-xs">
                                <span className="font-bold text-slate-700 block mb-1">Admin Reply:</span>
                                {r.adminReply}
                              </div>
                            )}
                            {replyingToReviewId === r.id && (
                              <div className="mt-3 space-y-2">
                                <textarea
                                  value={reviewReplyText}
                                  onChange={(e) => setReviewReplyText(e.target.value)}
                                  placeholder="Write your reply..."
                                  className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:outline-none focus:border-brand-orange"
                                  rows={2}
                                />
                                <div className="flex space-x-2">
                                  <button
                                    onClick={handleSubmitReviewReply}
                                    className="bg-brand-orange text-white px-3 py-1 rounded text-xs font-bold transition hover:bg-brand-orange/90"
                                  >
                                    Submit Reply
                                  </button>
                                  <button
                                    onClick={() => setReplyingToReviewId(null)}
                                    className="bg-slate-100 text-slate-600 px-3 py-1 rounded text-xs font-bold transition hover:bg-slate-200"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            )}
                          </td>
                          <td className="p-4 text-xs text-slate-400 font-medium">
                            {new Date(r.createdAt).toLocaleString()}
                          </td>
                          <td className="p-4">
                            <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${r.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : r.status === 'REJECTED' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>
                              {r.status}
                            </span>
                          </td>
                          <td className="p-4 text-right space-x-1.5 flex justify-end items-center h-full">
                            {r.status === 'PENDING' && (
                              <>
                                <button
                                  onClick={() => handleApproveReview(r.id)}
                                  className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg transition"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => handleRejectReview(r.id)}
                                  className="text-xs bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold px-3 py-1.5 rounded-lg transition mr-1.5"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            {r.status === 'APPROVED' && replyingToReviewId !== r.id && (
                              <button
                                onClick={() => {
                                  setReplyingToReviewId(r.id);
                                  setReviewReplyText(r.adminReply || '');
                                }}
                                className="text-xs bg-brand-orange/10 hover:bg-brand-orange/20 text-brand-orange font-bold px-3 py-1.5 rounded-lg transition mr-1.5"
                              >
                                {r.adminReply ? 'Edit Reply' : 'Reply'}
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteReview(r.id)}
                              className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: STORE CONFIG / SETTINGS */}
            {activeTab === 'settings' && (
              <div className="space-y-8 animate-fade-in">
                {/* Master form enclosing all settings */}
                <form onSubmit={handleSaveSettings} className="space-y-8">
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                    
                    {/* CARD 1: BRANDING & SEO META SETTINGS */}
                    <div className="bg-white p-6 sm:p-8 rounded-[24px] border border-slate-100 shadow-sm space-y-5">
                      <div className="flex items-center space-x-2.5 border-b border-slate-100 pb-3">
                        <div className="p-2 bg-brand-orange/10 rounded-xl text-brand-orange">
                          <Sparkles className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-display font-black text-lg text-slate-950">Brand & SEO Meta</h3>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none mt-0.5">Customize your public storefront look & search optimization</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Site Brand Name</label>
                          <input
                            type="text"
                            placeholder="Mustang Fries & Burger"
                            value={settings.find(s => s.key === 'site_name')?.value || ''}
                            onChange={(e) => handleSettingChange('site_name', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Logo Emoji / Icon</label>
                          <input
                            type="text"
                            placeholder="🍟"
                            value={settings.find(s => s.key === 'site_logo')?.value || ''}
                            onChange={(e) => handleSettingChange('site_logo', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                          />
                          <LocalMediaUploader
                            currentValue={settings.find(s => s.key === 'site_logo')?.value || ''}
                            onUploadSuccess={(url) => handleSettingChange('site_logo', url)}
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">SEO Meta Title</label>
                        <input
                          type="text"
                          placeholder="Mustang Fries & Burger | Best Fries & Burger Kathmandu"
                          value={settings.find(s => s.key === 'seo_meta_title')?.value || ''}
                          onChange={(e) => handleSettingChange('seo_meta_title', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">SEO Meta Keywords</label>
                        <input
                          type="text"
                          placeholder="mustang fries, burger kathmandu, fast food nepal"
                          value={settings.find(s => s.key === 'seo_meta_keywords')?.value || ''}
                          onChange={(e) => handleSettingChange('seo_meta_keywords', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">SEO Meta Description</label>
                        <textarea
                          rows={2}
                          placeholder="Hand-cooking the crispest double-fried potato chips..."
                          value={settings.find(s => s.key === 'seo_meta_description')?.value || ''}
                          onChange={(e) => handleSettingChange('seo_meta_description', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-medium transition resize-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">SEO Share Feature Image URL</label>
                        <input
                          type="text"
                          placeholder="https://images.unsplash.com/..."
                          value={settings.find(s => s.key === 'seo_feature_image')?.value || ''}
                          onChange={(e) => handleSettingChange('seo_feature_image', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                        />
                        <LocalMediaUploader
                          currentValue={settings.find(s => s.key === 'seo_feature_image')?.value || ''}
                          onUploadSuccess={(url) => handleSettingChange('seo_feature_image', url)}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Site Description (About Banner)</label>
                        <textarea
                          rows={2}
                          placeholder="The best burgers, loaded fries, hand-cut chips, and pizza in Kathmandu..."
                          value={settings.find(s => s.key === 'site_description')?.value || ''}
                          onChange={(e) => handleSettingChange('site_description', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-medium transition resize-none"
                        />
                      </div>
                    </div>

                    {/* CARD 2: OPERATIONS, CONTACT & FINANCIAL CONFIG */}
                    <div className="bg-white p-6 sm:p-8 rounded-[24px] border border-slate-100 shadow-sm space-y-5">
                      <div className="flex items-center space-x-2.5 border-b border-slate-100 pb-3">
                        <div className="p-2 bg-slate-100 rounded-xl text-slate-700">
                          <Settings className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-display font-black text-lg text-slate-950">Operations & Finance</h3>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none mt-0.5">Control business metrics, tax, delivery, and contacts</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Contact Phone</label>
                          <input
                            type="text"
                            placeholder="+977 9808089844"
                            value={settings.find(s => s.key === 'contact_phone')?.value || ''}
                            onChange={(e) => handleSettingChange('contact_phone', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">WhatsApp Contact Number</label>
                          <input
                            type="text"
                            placeholder="+9779808089844"
                            value={settings.find(s => s.key === 'whatsapp_number')?.value || ''}
                            onChange={(e) => handleSettingChange('whatsapp_number', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Restaurant Address</label>
                        <input
                          type="text"
                          placeholder="Ektabasti, Mandikhatar, Kathmandu, Nepal"
                          value={settings.find(s => s.key === 'restaurant_address')?.value || ''}
                          onChange={(e) => handleSettingChange('restaurant_address', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Google Maps Location Link</label>
                        <input
                          type="text"
                          placeholder="https://maps.google.com/..."
                          value={settings.find(s => s.key === 'google_maps_link')?.value || ''}
                          onChange={(e) => handleSettingChange('google_maps_link', e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Map Latitude</label>
                          <input
                            type="text"
                            placeholder="27.7348"
                            value={settings.find(s => s.key === 'map_latitude')?.value || ''}
                            onChange={(e) => handleSettingChange('map_latitude', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Map Longitude</label>
                          <input
                            type="text"
                            placeholder="85.3582"
                            value={settings.find(s => s.key === 'map_longitude')?.value || ''}
                            onChange={(e) => handleSettingChange('map_longitude', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Map Zoom Level</label>
                          <input
                            type="text"
                            placeholder="15"
                            value={settings.find(s => s.key === 'map_zoom')?.value || ''}
                            onChange={(e) => handleSettingChange('map_zoom', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Delivery Charge (Rs.)</label>
                          <input
                            type="text"
                            placeholder="100"
                            value={settings.find(s => s.key === 'delivery_charge')?.value || ''}
                            onChange={(e) => handleSettingChange('delivery_charge', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Service Charge (%)</label>
                          <input
                            type="text"
                            placeholder="0"
                            value={settings.find(s => s.key === 'service_charge_rate')?.value || ''}
                            onChange={(e) => handleSettingChange('service_charge_rate', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tax / VAT Rate (%)</label>
                          <input
                            type="text"
                            placeholder="0"
                            value={settings.find(s => s.key === 'tax_rate')?.value || ''}
                            onChange={(e) => handleSettingChange('tax_rate', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                          />
                        </div>
                      </div>
                    </div>

                    {/* CARD 3: SOCIAL MEDIA CONTROL */}
                    <div className="bg-white p-6 sm:p-8 rounded-[24px] border border-slate-100 shadow-sm space-y-5">
                      <div className="flex items-center space-x-2.5 border-b border-slate-100 pb-3">
                        <div className="p-2 bg-slate-100 rounded-xl text-slate-700">
                          <Share2 className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-display font-black text-lg text-slate-950">Social Media Links</h3>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none mt-0.5">Control the public social media connections of your restaurant</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1.5">
                            <Facebook className="w-3.5 h-3.5 text-blue-600" />
                            <span>Facebook URL</span>
                          </label>
                          <input
                            type="text"
                            placeholder="https://facebook.com/username"
                            value={settings.find(s => s.key === 'social_facebook')?.value || ''}
                            onChange={(e) => handleSettingChange('social_facebook', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1.5">
                            <Instagram className="w-3.5 h-3.5 text-pink-600" />
                            <span>Instagram URL</span>
                          </label>
                          <input
                            type="text"
                            placeholder="https://instagram.com/username"
                            value={settings.find(s => s.key === 'social_instagram')?.value || ''}
                            onChange={(e) => handleSettingChange('social_instagram', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1.5 flex items-center">
                            <TikTokIcon className="w-3.5 h-3.5 text-slate-950" />
                            <span>TikTok URL</span>
                          </label>
                          <input
                            type="text"
                            placeholder="https://tiktok.com/@username"
                            value={settings.find(s => s.key === 'social_tiktok')?.value || ''}
                            onChange={(e) => handleSettingChange('social_tiktok', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1.5">
                            <Youtube className="w-3.5 h-3.5 text-red-600" />
                            <span>YouTube Channel URL</span>
                          </label>
                          <input
                            type="text"
                            placeholder="https://youtube.com/channel/..."
                            value={settings.find(s => s.key === 'social_youtube')?.value || ''}
                            onChange={(e) => handleSettingChange('social_youtube', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SAVE ALL BUTTON ROW */}
                  <div className="flex items-center justify-end bg-slate-50 px-6 py-4 rounded-2xl border border-slate-150">
                    <button
                      type="submit"
                      className="bg-brand-orange hover:bg-brand-orange/95 text-white font-bold text-xs uppercase tracking-wider px-8 py-3.5 rounded-xl transition cursor-pointer shadow-md hover:shadow-lg shadow-brand-orange/15"
                    >
                      Save Configuration
                    </button>
                  </div>
                </form>

                {/* Working hours configuration */}
                <div className="bg-white p-6 sm:p-8 rounded-[24px] border border-slate-100 space-y-4">
                  <div className="flex items-center space-x-2.5 border-b border-slate-100 pb-3">
                    <div className="p-2 bg-amber-500/10 rounded-xl text-amber-600">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display font-black text-lg text-slate-950">Store Opening Hours Range</h3>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none mt-0.5">Control daily schedules for orders and pre-bookings</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {workingHours.map((wh) => (
                      <div key={wh.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 p-3 border border-slate-50 rounded-xl text-sm hover:bg-slate-50/50 transition">
                        <span className="font-bold text-slate-800">{wh.day}</span>
                        
                        <div className="flex items-center space-x-2">
                          <input
                            type="text"
                            defaultValue={wh.openingTime}
                            onBlur={(e) => { if (e.target.value !== wh.openingTime) handleUpdateWorkingHour(wh.id, { openingTime: e.target.value }); }}
                            className="bg-slate-100 px-2 py-1 rounded w-20 text-center font-mono text-xs border focus:outline-none focus:border-brand-orange"
                            title="Opening Time"
                          />
                          <span className="text-slate-400">to</span>
                          <input
                            type="text"
                            defaultValue={wh.closingTime}
                            onBlur={(e) => { if (e.target.value !== wh.closingTime) handleUpdateWorkingHour(wh.id, { closingTime: e.target.value }); }}
                            className="bg-slate-100 px-2 py-1 rounded w-20 text-center font-mono text-xs border focus:outline-none focus:border-brand-orange"
                            title="Closing Time"
                          />

                          <label className="flex items-center space-x-1 text-xs select-none cursor-pointer">
                            <input
                              type="checkbox"
                              checked={wh.isClosed}
                              onChange={(e) => handleUpdateWorkingHour(wh.id, { isClosed: e.target.checked })}
                              className="accent-brand-orange"
                            />
                            <span className="text-slate-500 font-semibold uppercase text-[10px]">Closed</span>
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: GALLERY MANAGEMENT */}
            {activeTab === 'gallery' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* 1. ADD NEW MEDIA FORM */}
                <div className="lg:col-span-1 bg-white p-6 sm:p-8 rounded-[24px] border border-slate-100 shadow-xs h-fit space-y-5">
                  <div className="flex items-center space-x-2.5 border-b border-slate-100 pb-3">
                    <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display font-black text-lg text-slate-950">Add Photo</h3>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none mt-0.5">Publish a new photo to the website gallery</p>
                    </div>
                  </div>

                  {newGalleryError && (
                    <div className="bg-rose-50 border border-rose-100 text-rose-700 text-xs font-semibold p-3.5 rounded-xl flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{newGalleryError}</span>
                    </div>
                  )}

                  <form onSubmit={handleAddGalleryItem} className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Image Source</label>
                      <input
                        type="text"
                        placeholder="https://images.unsplash.com/photo-..."
                        value={newGalleryUrl}
                        onChange={(e) => setNewGalleryUrl(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                      />
                      <LocalMediaUploader
                        onUploadSuccess={(url) => setNewGalleryUrl(url)}
                        currentValue={newGalleryUrl}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Category</label>
                      <select
                        value={newGalleryCategory}
                        onChange={(e) => setNewGalleryCategory(e.target.value as any)}
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition cursor-pointer"
                      >
                        <option value="FOOD">Food & Cooking</option>
                        <option value="RESTAURANT">Dining & Vibes</option>
                        <option value="CUSTOMERS">Our Customers</option>
                        <option value="EVENTS">Special Events</option>
                        <option value="OFFERS">Vouchers & Offers</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Caption</label>
                      <input
                        type="text"
                        placeholder="Double fried Mustang Fries with special mayo..."
                        value={newGalleryCaption}
                        onChange={(e) => setNewGalleryCaption(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Alt Text (For accessibility)</label>
                      <input
                        type="text"
                        placeholder="Bowl of crisp double cooked potato chips..."
                        value={newGalleryAltText}
                        onChange={(e) => setNewGalleryAltText(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold transition"
                      />
                    </div>

                    <div className="pt-2">
                      <label className="flex items-center space-x-2.5 select-none cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newGalleryIsFeatured}
                          onChange={(e) => setNewGalleryIsFeatured(e.target.checked)}
                          className="w-4 h-4 accent-brand-orange rounded cursor-pointer"
                        />
                        <span className="text-xs text-slate-700 font-bold">Pin as Featured/Highlights</span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={newGallerySubmitting}
                      className="w-full bg-brand-orange hover:bg-brand-orange/95 text-white font-bold text-xs uppercase tracking-wider py-3 rounded-xl transition cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-2 shadow-md shadow-brand-orange/10"
                    >
                      {newGallerySubmitting ? (
                        <span>Publishing Photo...</span>
                      ) : (
                        <span>Add to Gallery</span>
                      )}
                    </button>
                  </form>
                </div>

                {/* 2. MEDIA DIRECTORY GRID */}
                <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-[24px] border border-slate-100 shadow-xs space-y-6">
                  <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <h3 className="font-display font-black text-lg text-slate-950">Active Gallery Photos</h3>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none mt-0.5">Manage existing visuals showcased in your food gallery</p>
                    </div>
                    <div className="flex items-center gap-3">
                      {selectedIds.length > 0 && (
                        <button
                          onClick={() => handleBulkDelete('gallery')}
                          className="inline-flex items-center space-x-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold text-xs px-3 py-1.5 rounded-lg cursor-pointer transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete ({selectedIds.length})</span>
                        </button>
                      )}
                      <button 
                        onClick={() => toggleSelectAll(galleryMedia.map(m => m.id))}
                        className="text-[10px] font-bold text-slate-500 hover:text-slate-800 uppercase tracking-widest px-2 transition cursor-pointer"
                      >
                        {selectedIds.length === galleryMedia.length && galleryMedia.length > 0 ? 'Deselect All' : 'Select All'}
                      </button>
                      <div className="text-xs font-bold text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                        Total: {galleryMedia.length}
                      </div>
                    </div>
                  </div>

                  {galleryMedia.length === 0 ? (
                    <div className="text-center py-16 border-2 border-dashed border-slate-150 rounded-2xl max-w-sm mx-auto">
                      <div className="text-3xl mb-2">📸</div>
                      <h4 className="font-display font-bold text-slate-700">No Photos Published Yet</h4>
                      <p className="text-xs text-slate-400 mt-1 max-w-[240px] mx-auto">Use the form on the left to upload or link pictures of your dining highlights.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {galleryMedia.map((mediaItem) => (
                        <div key={mediaItem.id} className="group relative bg-slate-50 border border-slate-150 rounded-2xl overflow-hidden shadow-xs hover:shadow-sm hover:border-slate-300 transition-all">
                          <div className="absolute top-2.5 right-2.5 z-10">
                            <input 
                              type="checkbox" 
                              className="w-4 h-4 rounded border-white shadow-sm text-brand-orange focus:ring-brand-orange"
                              checked={selectedIds.includes(mediaItem.id)}
                              onChange={() => toggleSelect(mediaItem.id)}
                            />
                          </div>
                          <div className="relative aspect-square w-full bg-slate-200">
                            <img
                              src={mediaItem.imageUrl}
                              alt={mediaItem.altText || mediaItem.caption}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            
                            {/* Category Badge */}
                            <span className="absolute top-2.5 left-2.5 text-[9px] font-black uppercase tracking-wider px-2 py-1 rounded-lg bg-black/75 text-white backdrop-blur-xs">
                              {mediaItem.category}
                            </span>

                            {/* Featured Highlight Star */}
                            {mediaItem.isFeatured && (
                              <span className="absolute top-2.5 right-2.5 text-[10px] bg-brand-orange text-white p-1 rounded-lg" title="Featured Highlight">
                                <Sparkles className="w-3 h-3" />
                              </span>
                            )}
                          </div>

                          <div className="p-3 space-y-2.5">
                            <p className="text-xs text-slate-800 font-semibold line-clamp-2 leading-snug">
                              {mediaItem.caption || <span className="text-slate-400 italic font-medium">No caption provided</span>}
                            </p>
                            
                            <div className="flex items-center justify-between border-t border-slate-150 pt-2.5">
                              <span className="text-[10px] font-mono text-slate-400">
                                {new Date(mediaItem.createdAt).toLocaleDateString()}
                              </span>
                              
                              <button
                                onClick={() => handleDeleteGalleryItem(mediaItem.id)}
                                className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition cursor-pointer"
                                title="Delete Photo"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB: AUDIT TRAIL / LOGS */}
            {activeTab === 'logs' && (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead className="bg-slate-50 border-b border-slate-150 text-slate-500 font-semibold text-xs uppercase tracking-wider">
                      <tr>
                        <th className="p-4">Staff Name</th>
                        <th className="p-4">Activity Logged</th>
                        <th className="p-4">Entity reference</th>
                        <th className="p-4">IP / Browser Metadata</th>
                        <th className="p-4">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {activityLogs.map((l) => (
                        <tr key={l.id} className="hover:bg-slate-50/50">
                          <td className="p-4 font-bold text-slate-950">{l.userName || 'System / Customer'}</td>
                          <td className="p-4 text-slate-700">{l.action}</td>
                          <td className="p-4">
                            <span className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-600 font-semibold">{l.entityType}: {l.entityId}</span>
                          </td>
                          <td className="p-4 text-xs text-slate-400">
                            {l.ipAddress} <span className="block text-[10px] truncate max-w-xs">{l.userAgent}</span>
                          </td>
                          <td className="p-4 text-xs text-slate-400 font-mono">
                            {new Date(l.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: CUSTOMER INQUIRIES / CONTACT MESSAGES */}
            {activeTab === 'contact_messages' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-display font-black text-slate-950">Customer Inquiries</h2>
                    <p className="text-xs text-slate-500 mt-1">Manage contact submissions from the public website contact form.</p>
                  </div>
                  <div className="flex items-center gap-4">
                    {selectedIds.length > 0 && (
                      <button
                        onClick={() => handleBulkDelete('contact_messages')}
                        className="inline-flex items-center space-x-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold text-xs px-4 py-2 rounded-xl cursor-pointer transition"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete Selected ({selectedIds.length})</span>
                      </button>
                    )}
                    <button 
                      onClick={() => toggleSelectAll(contactMessages.map(m => m.id))}
                      className="text-[10px] font-bold text-slate-500 hover:text-slate-800 uppercase tracking-widest px-2 transition cursor-pointer"
                    >
                      {selectedIds.length === contactMessages.length && contactMessages.length > 0 ? 'Deselect All' : 'Select All'}
                    </button>
                    <div className="text-xs bg-slate-100 text-slate-600 px-3 py-1.5 rounded-xl font-bold uppercase tracking-wider">
                      Total: {contactMessages.length} Messages ({contactMessages.filter(m => !m.isRead).length} Unread)
                    </div>
                  </div>
                </div>

                {contactMessages.length === 0 ? (
                  <div className="text-center py-16 bg-white border border-dashed border-slate-200 rounded-[24px] max-w-lg mx-auto">
                    <span className="text-4xl">✉️</span>
                    <h3 className="font-display font-semibold text-slate-700 mt-3">No Inquiries Found</h3>
                    <p className="text-xs text-slate-400 mt-1">When customers fill out the Contact Us form, their messages will appear here.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {contactMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`p-6 rounded-[24px] border transition duration-150 relative ${msg.isRead ? 'bg-white border-slate-100 shadow-xs' : 'bg-brand-orange/5 border-brand-orange/25 shadow-sm'}`}
                      >
                        <div className="absolute top-6 left-6">
                          <input 
                            type="checkbox" 
                            className="w-4 h-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                            checked={selectedIds.includes(msg.id)}
                            onChange={() => toggleSelect(msg.id)}
                          />
                        </div>
                        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 pl-8">
                          <div className="space-y-2 flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${msg.isRead ? 'bg-slate-100 text-slate-500' : 'bg-brand-orange text-white'}`}>
                                {msg.isRead ? 'Read' : 'New Inquiry'}
                              </span>
                              <span className="text-xs text-slate-400 font-medium font-mono">
                                {new Date(msg.createdAt).toLocaleString()}
                              </span>
                            </div>

                            <h3 className="font-display font-bold text-slate-950 text-base">
                              Subject: {msg.subject || 'General Inquiry'}
                            </h3>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-1 text-xs text-slate-500">
                              <p>🧑 <strong className="text-slate-800 font-semibold">{msg.name}</strong></p>
                              <p>✉️ <a href={`mailto:${msg.email}`} className="text-brand-orange hover:underline">{msg.email}</a></p>
                              {msg.phone && (
                                <p>📞 <a href={`tel:${msg.phone}`} className="text-brand-orange hover:underline font-mono">{msg.phone}</a></p>
                              )}
                            </div>

                            <div className="mt-4 bg-slate-50 border border-slate-100 p-4 rounded-xl text-slate-700 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
                              {msg.message}
                            </div>
                          </div>

                          <div className="flex sm:flex-col items-stretch gap-2 shrink-0 self-stretch md:self-start justify-end sm:justify-start">
                            {!msg.isRead && (
                              <button
                                onClick={() => handleMarkContactMessageRead(msg.id)}
                                className="inline-flex items-center justify-center space-x-1.5 bg-brand-orange hover:bg-brand-orange/90 text-white font-bold text-[10px] uppercase tracking-wider px-4 py-2 rounded-xl transition cursor-pointer"
                              >
                                <span>Mark as Read</span>
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteContactMessage(msg.id)}
                              className="inline-flex items-center justify-center space-x-1.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 font-bold text-[10px] uppercase tracking-wider px-4 py-2 rounded-xl transition cursor-pointer"
                            >
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </>
        )}
      </main>

      {/* --- FORM MODALS SWITCHER --- */}

      {/* MODAL: TAXONOMY NODE */}
      {activeModal === 'taxonomy-form' && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <form 
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                if (editingId) {
                  await api.admin.updateTaxonomyNode(editingId, formData);
                  showToast('Node updated', 'success');
                } else {
                  await api.admin.createTaxonomyNode(formData);
                  showToast('Node created', 'success');
                }
                setActiveModal(null);
                loadDashboardData();
              } catch (err: any) {
                showToast(err.message, 'error');
              }
            }} 
            className="bg-white rounded-[24px] max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto no-scrollbar"
          >
            <h3 className="font-display font-bold text-lg text-slate-900 pb-2 border-b border-slate-100">
              {editingId ? 'Edit Taxonomy Node' : 'Create Taxonomy Node'}
            </h3>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Node Type</label>
                  <select
                    value={formData.type || 'CATEGORY'}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold"
                  >
                    <option value="CATEGORY">Category</option>
                    <option value="SUBCATEGORY">Subcategory</option>
                    <option value="MENU_ITEM">Menu Item</option>
                    <option value="VARIANT">Variant</option>
                    <option value="COMBO_GROUP">Combo Group</option>
                    <option value="COMBO_ITEM">Combo Item</option>
                    <option value="TOPPING_GROUP">Topping Group</option>
                    <option value="TOPPING">Topping</option>
                    <option value="ADDON">Add-on</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Parent Node (Optional)</label>
                  <select
                    value={formData.parentId || ''}
                    onChange={(e) => setFormData({ ...formData, parentId: e.target.value || null })}
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold"
                  >
                    <option value="">-- Root Level --</option>
                    {taxonomyNodes.filter(n => n.id !== editingId).map(n => (
                      <option key={n.id} value={n.id}>{n.name} ({n.type})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Name</label>
                <input
                  type="text" required
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') })}
                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Slug (URL)</label>
                <input
                  type="text" required
                  value={formData.slug || ''}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold font-mono"
                />
              </div>

              {['MENU_ITEM', 'VARIANT', 'TOPPING', 'COMBO_GROUP'].includes(formData.type) && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Base Price (Rs)</label>
                    <input
                      type="number" step="0.01"
                      value={formData.price || ''}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value ? Number(e.target.value) : null })}
                      className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold"
                    />
                  </div>
                  {formData.type === 'COMBO_GROUP' && (
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Original Price (Rs)</label>
                      <input
                        type="number" step="0.01"
                        value={formData.originalPrice || ''}
                        onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value ? Number(e.target.value) : null })}
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold"
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Description</label>
                <textarea
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none text-slate-800 font-semibold h-20 resize-none"
                />
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isActive !== false}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4 rounded text-brand-orange focus:ring-brand-orange"
                  />
                  <span className="text-sm font-semibold text-slate-700">Active / Visible</span>
                </label>
                {formData.type === 'MENU_ITEM' && (
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isVeg === true}
                      onChange={(e) => setFormData({ ...formData, isVeg: e.target.checked })}
                      className="w-4 h-4 rounded text-green-500 focus:ring-green-500"
                    />
                    <span className="text-sm font-semibold text-slate-700">Veg</span>
                  </label>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 text-xs font-bold bg-brand-orange text-white rounded-xl hover:bg-brand-orange/90 transition shadow-md shadow-brand-orange/20"
              >
                Save Node
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: CATEGORY CREATE / EDIT FORM */}
      {activeModal === 'cat-form' && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveCategory} className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900 pb-2 border-b border-slate-100">
              {editingId ? 'Edit Menu Category' : 'Create Menu Category'}
            </h3>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Category Name</label>
              <input
                type="text"
                required
                value={formData.name || ''}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Burgers, Tornado Fries"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Banner Image URL</label>
              <input
                type="text"
                value={formData.imageUrl || ''}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                placeholder="https://..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
              />
              <LocalMediaUploader
                currentValue={formData.imageUrl || ''}
                onUploadSuccess={(url) => setFormData({ ...formData, imageUrl: url })}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Description</label>
              <textarea
                value={formData.description || ''}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Short customer-facing category memo..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm resize-none"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sort Order</label>
                <input
                  type="number"
                  value={formData.sortOrder ?? 10}
                  onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Active Status</label>
                <label className="inline-flex items-center space-x-2 mt-2">
                  <input
                    type="checkbox"
                    checked={formData.isActive !== false}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="accent-brand-orange h-4 w-4"
                  />
                  <span className="text-sm font-semibold text-slate-600">Active</span>
                </label>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-150 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 py-2.5 rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-brand-orange text-white font-bold px-5 py-2.5 rounded-xl text-xs cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: MENU ITEM CREATE / EDIT FORM */}
      {activeModal === 'item-form' && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSaveItem} className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto my-8">
            <h3 className="font-display font-bold text-lg text-slate-900 pb-2 border-b border-slate-100">
              {editingId ? 'Edit Menu Dish' : 'Create Menu Dish'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Dish Name *</label>
                <input
                  type="text"
                  required
                  value={formData.title || ''}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Philly Cheese Steak"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Category ID *</label>
                <select
                  required
                  value={formData.categoryId || ''}
                  onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm"
                >
                  <option value="">-- Select Category --</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Base Price (Rs.) *</label>
                <input
                  type="number"
                  required
                  value={formData.price ?? 100}
                  onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Discount Price (optional)</label>
                <input
                  type="number"
                  value={formData.discountPrice ?? ''}
                  onChange={(e) => setFormData({ ...formData, discountPrice: e.target.value ? parseFloat(e.target.value) : null })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Banner Image URL</label>
              <input
                type="text"
                value={formData.imageUrl || ''}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                placeholder="https://..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
              />
              <LocalMediaUploader
                currentValue={formData.imageUrl || ''}
                onUploadSuccess={(url) => setFormData({ ...formData, imageUrl: url })}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Short Description</label>
              <input
                type="text"
                value={formData.shortDescription || ''}
                onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                placeholder="Juicy steak basted with garlic butter..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            {/* Veg, Spicy flags */}
            <div className="grid grid-cols-2 gap-4 border border-slate-100 p-3 rounded-2xl bg-slate-50/50">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={!!formData.isVeg}
                  onChange={(e) => setFormData({ ...formData, isVeg: e.target.checked })}
                  className="accent-brand-orange h-4 w-4"
                />
                <span className="text-xs font-semibold text-slate-700">Vegetarian Dish</span>
              </label>

              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={!!formData.isSpicy}
                  onChange={(e) => setFormData({ ...formData, isSpicy: e.target.checked })}
                  className="accent-brand-orange h-4 w-4"
                />
                <span className="text-xs font-semibold text-slate-700">Spicy Dish (🌶️)</span>
              </label>
            </div>

            {/* Bestseller, featured available */}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <label className="flex items-center space-x-1">
                <input
                  type="checkbox"
                  checked={!!formData.isBestseller}
                  onChange={(e) => setFormData({ ...formData, isBestseller: e.target.checked })}
                  className="accent-brand-orange h-4.5 w-4.5"
                />
                <span>Bestseller Badge</span>
              </label>
              <label className="flex items-center space-x-1">
                <input
                  type="checkbox"
                  checked={!!formData.isFeatured}
                  onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                  className="accent-brand-orange h-4.5 w-4.5"
                />
                <span>Featured Dish</span>
              </label>
              <label className="flex items-center space-x-1">
                <input
                  type="checkbox"
                  checked={formData.isAvailable !== false}
                  onChange={(e) => setFormData({ ...formData, isAvailable: e.target.checked })}
                  className="accent-brand-orange h-4.5 w-4.5"
                />
                <span>Available</span>
              </label>
            </div>

            {/* Serving Variants (e.g. Wings variants sizing) */}
            <div className="border border-slate-100 p-3 rounded-2xl space-y-2 bg-slate-50/50">
              <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Serving Sizes / Slices (Optional)</h4>
              <p className="text-[10px] text-slate-400">Specify sizing variants if needed (e.g., 4 Pieces, 8 Pieces, 12-inch). For standard dishes, leave blank.</p>
              
              <button
                type="button"
                onClick={() => {
                  const curr = formData.variants || [];
                  setFormData({
                    ...formData,
                    variants: [...curr, { name: '', price: 100, description: '' }]
                  });
                }}
                className="text-[11px] font-bold text-brand-orange hover:underline cursor-pointer"
              >
                + Add size variant
              </button>

              <div className="space-y-2">
                {(formData.variants || []).map((v: any, idx: number) => (
                  <div key={idx} className="flex items-center space-x-2">
                    <input
                      type="text"
                      placeholder="e.g. 4 Pieces"
                      required
                      value={v.name}
                      onChange={(e) => {
                        const copy = [...formData.variants];
                        copy[idx].name = e.target.value;
                        setFormData({ ...formData, variants: copy });
                      }}
                      className="bg-white border rounded p-1.5 text-xs flex-1 focus:outline-none"
                    />
                    <input
                      type="number"
                      placeholder="Rs."
                      required
                      value={v.price}
                      onChange={(e) => {
                        const copy = [...formData.variants];
                        copy[idx].price = parseFloat(e.target.value);
                        setFormData({ ...formData, variants: copy });
                      }}
                      className="bg-white border rounded p-1.5 text-xs w-20 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const copy = [...formData.variants];
                        copy.splice(idx, 1);
                        setFormData({ ...formData, variants: copy });
                      }}
                      className="text-rose-500 text-xs font-bold"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-150 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 py-2.5 rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-brand-orange text-white font-bold px-5 py-2.5 rounded-xl text-xs cursor-pointer"
              >
                Save Dish
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: TOPPING FORM */}
      {activeModal === 'topping-form' && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveTopping} className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900 pb-2 border-b border-slate-100">
              Topping Configuration
            </h3>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Topping Name *</label>
              <input
                type="text"
                required
                value={formData.name || ''}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Extra Bacon"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Price (Rs.) *</label>
                <input
                  type="number"
                  required
                  value={formData.price ?? 30}
                  onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sort Order</label>
                <input
                  type="number"
                  value={formData.sortOrder ?? 10}
                  onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Description</label>
              <input
                type="text"
                value={formData.description || ''}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Wood smoked strips..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div className="pt-4 border-t border-slate-150 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 py-2.5 rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-brand-orange text-white font-bold px-5 py-2.5 rounded-xl text-xs cursor-pointer"
              >
                Save Topping
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: COMBO FORM */}
      {activeModal === 'combo-form' && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveCombo} className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900 pb-2 border-b border-slate-100">
              Sharing Combo Deal
            </h3>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Combo Name *</label>
              <input
                type="text"
                required
                value={formData.name || ''}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Couple Burger Platter"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Normal Total (Rs.)</label>
                <input
                  type="number"
                  value={formData.originalPrice ?? 0}
                  onChange={(e) => setFormData({ ...formData, originalPrice: parseFloat(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Combo Offer Price *</label>
                <input
                  type="number"
                  required
                  value={formData.comboPrice ?? 399}
                  onChange={(e) => setFormData({ ...formData, comboPrice: parseFloat(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Dishes Included (One item per line)</label>
              <textarea
                value={formData.includedItemsRaw || ''}
                onChange={(e) => setFormData({ ...formData, includedItemsRaw: e.target.value })}
                placeholder="e.g.&#10;2x Chicken Burgers&#10;1x French Fries Small&#10;2x Coca-Cola"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-mono"
                rows={4}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Description</label>
              <input
                type="text"
                value={formData.description || ''}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Special saving deal for students..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div className="pt-4 border-t border-slate-150 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 py-2.5 rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-brand-orange text-white font-bold px-5 py-2.5 rounded-xl text-xs cursor-pointer"
              >
                Save Combo
              </button>
            </div>
          </form>
        </div>
      )}

      {/* INVOICE MANUAL CREATE MODAL */}
      {activeModal === 'invoice-manual' && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <h3 className="font-display font-bold text-lg text-slate-900">Create Manual Invoice</h3>
              <button onClick={() => setActiveModal(null)} className="p-2 hover:bg-slate-100 rounded-xl transition cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={async (e) => {
              e.preventDefault();
              const f = formData as any;
              const items = f.items || [];
              if (!items.length) { showToast('Add at least one item.', 'error'); return; }
              try {
                const res = await api.admin.createInvoice({
                  customerName: f.customerName,
                  customerPhone: f.customerPhone,
                  customerAddress: f.customerAddress || '',
                  items,
                  discountAmount: parseFloat(f.discountAmount) || 0,
                  deliveryCharge: parseFloat(f.deliveryCharge) || 0,
                  serviceCharge: parseFloat(f.serviceCharge) || 0,
                  taxAmount: parseFloat(f.taxAmount) || 0,
                  notes: f.notes || ''
                });
                if (res.success) {
                  showToast('Invoice created successfully!', 'success');
                  setActiveModal(null);
                  setFormData({ items: [] });
                  api.admin.getInvoices().then(r => r.success && setInvoices(r.data));
                } else {
                  showToast(res.message || 'Failed to create invoice.', 'error');
                }
              } catch (err: any) {
                showToast(err.message || 'Error creating invoice.', 'error');
              }
            }} className="p-6 space-y-5">

              {/* Customer Details */}
              <div className="space-y-1">
                <h4 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Customer Details</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Full Name *</label>
                    <input required type="text" placeholder="e.g. Samir Thapa"
                      value={(formData as any).customerName || ''}
                      onChange={e => setFormData((p: any) => ({ ...p, customerName: e.target.value }))}
                      className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-orange" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Phone *</label>
                    <input required type="text" placeholder="e.g. 9808089844"
                      value={(formData as any).customerPhone || ''}
                      onChange={e => setFormData((p: any) => ({ ...p, customerPhone: e.target.value }))}
                      className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-orange" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Address</label>
                  <input type="text" placeholder="e.g. Mandikhatar, Kathmandu"
                    value={(formData as any).customerAddress || ''}
                    onChange={e => setFormData((p: any) => ({ ...p, customerAddress: e.target.value }))}
                    className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-orange" />
                </div>
              </div>

              {/* Line Items */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Items *</h4>
                  <button type="button"
                    onClick={() => setFormData((p: any) => ({ ...p, items: [...(p.items || []), { itemName: '', quantity: 1, unitPrice: 0 }] }))}
                    className="text-xs font-bold text-brand-orange hover:underline cursor-pointer">+ Add Item</button>
                </div>
                {((formData as any).items || []).length === 0 && (
                  <p className="text-xs text-slate-400 italic">No items added yet. Click "+ Add Item" to begin.</p>
                )}
                {((formData as any).items || []).map((item: any, idx: number) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-5">
                      <input type="text" required placeholder="Item name"
                        value={item.itemName}
                        onChange={e => setFormData((p: any) => { const it = [...p.items]; it[idx].itemName = e.target.value; return { ...p, items: it }; })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-orange" />
                    </div>
                    <div className="col-span-3">
                      <input type="number" required min="1" placeholder="Qty"
                        value={item.quantity}
                        onChange={e => setFormData((p: any) => { const it = [...p.items]; it[idx].quantity = parseInt(e.target.value) || 1; return { ...p, items: it }; })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-orange" />
                    </div>
                    <div className="col-span-3">
                      <input type="number" required min="0" placeholder="Price"
                        value={item.unitPrice}
                        onChange={e => setFormData((p: any) => { const it = [...p.items]; it[idx].unitPrice = parseFloat(e.target.value) || 0; return { ...p, items: it }; })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand-orange" />
                    </div>
                    <div className="col-span-1 flex justify-center">
                      <button type="button"
                        onClick={() => setFormData((p: any) => ({ ...p, items: p.items.filter((_: any, i: number) => i !== idx) }))}
                        className="text-rose-400 hover:text-rose-600 font-bold text-lg cursor-pointer">×</button>
                    </div>
                  </div>
                ))}
                {((formData as any).items || []).length > 0 && (
                  <div className="text-right text-xs font-bold text-slate-600 pt-1">
                    Subtotal: Rs. {((formData as any).items || []).reduce((s: number, i: any) => s + (parseFloat(i.unitPrice) || 0) * (parseInt(i.quantity) || 1), 0).toFixed(0)}
                  </div>
                )}
              </div>

              {/* Charges */}
              <div className="space-y-1">
                <h4 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Charges & Adjustments</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[['Discount (Rs.)', 'discountAmount'], ['Delivery (Rs.)', 'deliveryCharge'], ['Service (Rs.)', 'serviceCharge'], ['Tax (Rs.)', 'taxAmount']].map(([label, key]) => (
                    <div key={key}>
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{label}</label>
                      <input type="number" min="0" placeholder="0"
                        value={(formData as any)[key] || ''}
                        onChange={e => setFormData((p: any) => ({ ...p, [key]: e.target.value }))}
                        className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-orange" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Notes (Optional)</label>
                <textarea rows={2} placeholder="Any special notes for this invoice..."
                  value={(formData as any).notes || ''}
                  onChange={e => setFormData((p: any) => ({ ...p, notes: e.target.value }))}
                  className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-brand-orange resize-none" />
              </div>

              {/* Grand Total Preview */}
              <div className="bg-slate-50 rounded-2xl p-4 flex items-center justify-between">
                <span className="text-sm font-bold text-slate-600">Grand Total</span>
                <span className="text-lg font-black text-brand-orange font-mono">
                  Rs. {(
                    ((formData as any).items || []).reduce((s: number, i: any) => s + (parseFloat(i.unitPrice) || 0) * (parseInt(i.quantity) || 1), 0)
                    - (parseFloat((formData as any).discountAmount) || 0)
                    + (parseFloat((formData as any).deliveryCharge) || 0)
                    + (parseFloat((formData as any).serviceCharge) || 0)
                    + (parseFloat((formData as any).taxAmount) || 0)
                  ).toFixed(0)}
                </span>
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button type="button" onClick={() => setActiveModal(null)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-5 py-2.5 rounded-xl text-xs cursor-pointer">Cancel</button>
                <button type="submit"
                  className="bg-brand-orange text-white font-bold px-6 py-2.5 rounded-xl text-xs cursor-pointer shadow-md">Create Invoice</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SCREENSHOT LIGHTBOX OVERLAY */}
      {zoomScreenshot && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
          <div className="bg-charcoal-light border border-white/5 p-6 rounded-3xl max-w-lg w-full shadow-2xl relative space-y-6">
            <button
              onClick={() => {
                setZoomScreenshot(null);
                setSelectedPaymentId(null);
                setShowRejectBox(false);
              }}
              className="absolute top-4 right-4 text-white hover:text-slate-200 text-lg font-bold"
            >
              ✕
            </button>

            <h4 className="font-display font-bold text-white text-base">E-Wallet Payment Receipt Scan</h4>
            
            <div className="bg-black/40 p-2 rounded-2xl flex items-center justify-center border border-white/5">
              <img
                src={zoomScreenshot}
                alt="Client uploaded receipt transfer scan proof"
                className="max-h-[55vh] object-contain rounded-lg shadow"
                referrerPolicy="no-referrer"
              />
            </div>

            {showRejectBox ? (
              <form onSubmit={handleRejectPaymentScreenshot} className="space-y-3">
                <div className="space-y-1 text-left">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Rejection Reason *</label>
                  <input
                    type="text"
                    required
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="e.g. Senders name didn't match, or amount incorrect."
                    className="w-full bg-charcoal-dark border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-orange"
                  />
                </div>
                <div className="flex space-x-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowRejectBox(false)}
                    className="bg-slate-800 text-slate-300 font-bold px-4 py-2 text-xs rounded-xl"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="bg-brand-red text-white font-bold px-4 py-2 text-xs rounded-xl"
                  >
                    Confirm Rejection
                  </button>
                </div>
              </form>
            ) : (
              selectedPaymentId && (
                <div className="flex space-x-3 pt-2">
                  <button
                    onClick={() => handleVerifyPaymentScreenshot(selectedPaymentId)}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-xs tracking-wide shadow"
                  >
                    Verify & Mark Paid
                  </button>
                  <button
                    onClick={() => setShowRejectBox(true)}
                    className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-bold px-5 rounded-xl text-xs border border-rose-500/15"
                  >
                    Reject Proof
                  </button>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* --- OFFLINE / PRINTER COMPLIANT INVOICE BILL PREVIEW SHEET --- */}
      {printingInvoice && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 overflow-y-auto p-4 md:p-8 flex flex-col items-center">
          
          {/* Action Bar (Not Printed) */}
          <div className="w-full max-w-3xl bg-white rounded-2xl shadow-xl p-4 mb-4 flex items-center justify-between no-print animate-in slide-in-from-bottom-4">
            <div>
              <h3 className="font-bold text-slate-800">Invoice Preview</h3>
              <p className="text-xs text-slate-500">Bill No: {printingInvoice.invoiceNumber}</p>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={handlePrintInvoice}
                className="flex items-center space-x-1 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-lg text-xs font-bold transition"
              >
                <Printer className="w-4 h-4" />
                <span className="hidden sm:inline">Print</span>
              </button>
              <button
                onClick={handleDownloadInvoice}
                className="flex items-center space-x-1 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-lg text-xs font-bold transition"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Download</span>
              </button>
              <button
                onClick={handleShareInvoice}
                className="flex items-center space-x-1 bg-brand-orange hover:bg-brand-orange/90 text-white px-3 py-2 rounded-lg text-xs font-bold transition"
              >
                <Share2 className="w-4 h-4" />
                <span className="hidden sm:inline">Share</span>
              </button>
              <div className="w-px h-8 bg-slate-200 mx-1"></div>
              <button
                onClick={() => setPrintingInvoice(null)}
                className="flex items-center justify-center p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-500 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Printable container sheet */}
          <div id="invoice-print-area" className="w-full max-w-3xl bg-white border border-slate-200 p-8 rounded-3xl space-y-6 shadow-2xl print-shadow-none text-black font-sans leading-relaxed text-sm shrink-0">
            <div className="flex justify-between items-start pb-4 border-b border-slate-150">
              <div className="space-y-1">
                <h1 className="text-xl font-bold tracking-tight">MUSTANG FRIES & BURGER</h1>
                <p className="text-xs text-slate-500 font-semibold uppercase">Ektabasti, Mandikhatar, Kathmandu</p>
                <p className="text-xs text-slate-400">Phone/WhatsApp: +977 9808089844</p>
              </div>
              <div className="text-right space-y-1">
                <span className="bg-slate-100 px-3 py-1 rounded text-xs font-bold uppercase block">INVOICE BILL</span>
                <p className="text-xs font-mono font-bold text-slate-800 mt-2">Bill No: {printingInvoice.invoiceNumber}</p>
                <p className="text-[11px] text-slate-400">Date: {printingInvoice.issuedAt ? new Date(printingInvoice.issuedAt).toLocaleString() : ''}</p>
              </div>
            </div>

            {/* Client address summary */}
            <div className="grid grid-cols-2 gap-4 border-b border-slate-100 pb-4 text-xs">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Customer Details</p>
                <p className="font-bold text-slate-900 mt-1">{printingInvoice.customerName}</p>
                <p className="text-slate-500 mt-0.5">{printingInvoice.customerPhone}</p>
                <p className="text-slate-500">{printingInvoice.customerAddress}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Payment Method</p>
                <p className="font-bold text-slate-900 mt-1">{printingInvoice.paymentStatus === 'PAID' ? '💳 PAID' : '⏳ PENDING'}</p>
                <p className="text-slate-400">Draft Status: {printingInvoice.invoiceStatus}</p>
              </div>
            </div>

            {/* Items details table */}
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="p-2.5">Item Name / Size option</th>
                  <th className="p-2.5 font-mono text-center">Qty</th>
                  <th className="p-2.5 font-mono text-right">Unit Price</th>
                  <th className="p-2.5 font-mono text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-semibold text-slate-800">
                {(printingInvoice.items || []).map((itm, idx) => (
                  <tr key={idx}>
                    <td className="p-2.5">
                      <p>{itm.itemName}</p>
                      {itm.variantName && <span className="text-[10px] text-slate-400 font-normal">Serving: {itm.variantName}</span>}
                      {itm.customizationNote && <span className="block text-[10px] text-brand-orange font-normal">Note: {itm.customizationNote}</span>}
                    </td>
                    <td className="p-2.5 font-mono text-center">{itm.quantity}</td>
                    <td className="p-2.5 font-mono text-right">Rs. {itm.unitPrice}</td>
                    <td className="p-2.5 font-mono text-right">Rs. {itm.lineTotal}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Invoicing summations */}
            <div className="flex justify-end pt-4 border-t border-slate-150">
              <div className="w-64 space-y-2 text-xs font-semibold text-slate-600">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-mono">Rs. {printingInvoice.subtotal}</span>
                </div>
                {printingInvoice.deliveryCharge > 0 && (
                  <div className="flex justify-between">
                    <span>Delivery Fee:</span>
                    <span className="font-mono">Rs. {printingInvoice.deliveryCharge}</span>
                  </div>
                )}
                {printingInvoice.discountAmount > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>Discount:</span>
                    <span className="font-mono">-Rs. {printingInvoice.discountAmount}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-slate-900 text-sm">
                  <span>Grand Total:</span>
                  <span className="font-mono">Rs. {printingInvoice.grandTotal}</span>
                </div>
              </div>
            </div>

            <div className="pt-8 text-center text-[10px] text-slate-400 border-t border-slate-100 italic">
              <p>Thank you for ordering from Mustang Fries & Burger!</p>
              <p className="mt-1">Prepared fresh upon request. Please visit us again near Mandikhatar, Kathmandu.</p>
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {confirmDialog && confirmDialog.isOpen && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 no-print">
          <div className="bg-white rounded-3xl max-w-sm w-full border border-slate-100 shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="text-center space-y-2">
              <span className="text-3xl">⚠️</span>
              <h3 className="font-display font-bold text-lg text-slate-800">{confirmDialog.title}</h3>
              <p className="text-slate-500 text-xs leading-relaxed">{confirmDialog.message}</p>
            </div>
            <div className="flex space-x-3 pt-2">
              <button
                onClick={() => setConfirmDialog(null)}
                className="flex-1 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold py-2.5 rounded-xl text-xs transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmDialog.onConfirm}
                className="flex-1 bg-rose-500 hover:bg-rose-600 text-white font-bold py-2.5 rounded-xl text-xs transition cursor-pointer shadow-md hover:shadow-lg"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Non-blocking Toast Alerts */}
      <div className="fixed bottom-6 right-6 z-[1000] space-y-2 max-w-sm w-full no-print">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`p-4 rounded-2xl border flex items-start space-x-3 shadow-lg animate-in slide-in-from-bottom-5 duration-300 ${
              t.type === 'success'
                ? 'bg-emerald-50 border-emerald-100 text-emerald-800'
                : t.type === 'error'
                ? 'bg-rose-50 border-rose-100 text-rose-800'
                : 'bg-indigo-50 border-indigo-100 text-indigo-800'
            }`}
          >
            <span className="text-lg">
              {t.type === 'success' ? '✅' : t.type === 'error' ? '❌' : 'ℹ️'}
            </span>
            <div className="flex-1 text-xs font-semibold leading-relaxed">
              {t.message}
            </div>
            <button
              onClick={() => setToasts(prev => prev.filter(x => x.id !== t.id))}
              className="text-slate-400 hover:text-slate-600 transition"
            >
              ×
            </button>
          </div>
        ))}
      </div>

    </div>
  );
}
