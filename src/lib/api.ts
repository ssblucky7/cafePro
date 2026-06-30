/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const API_BASE_URL = ''; // Relative path because backend serves frontend on same port

export const api = {
  // --- AUTH HELPER ---
  getToken() {
    return localStorage.getItem('mustang_admin_token');
  },
  setToken(token: string) {
    localStorage.setItem('mustang_admin_token', token);
  },
  clearToken() {
    localStorage.removeItem('mustang_admin_token');
  },
  getUser() {
    const userStr = localStorage.getItem('mustang_admin_user');
    return userStr ? JSON.parse(userStr) : null;
  },
  setUser(user: any) {
    localStorage.setItem('mustang_admin_user', JSON.stringify(user));
  },
  clearUser() {
    localStorage.removeItem('mustang_admin_user');
  },

  // --- GENERIC FETCH ---
  async request(endpoint: string, options: RequestInit = {}): Promise<any> {
    const token = this.getToken();
    const headers = new Headers(options.headers || {});
    
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const config: RequestInit = {
      ...options,
      headers,
      credentials: 'include'
    };

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
      
      let result: any = null;
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        result = await response.json();
      } else {
        const text = await response.text();
        result = { success: response.ok, message: text || response.statusText };
      }

      if (!response.ok) {
        // Only clear token on 401 if it's not a login request
        if (response.status === 401 && !endpoint.includes('/login')) {
          this.clearToken();
          this.clearUser();
        }
        throw new Error(result?.message || `Error ${response.status}: ${response.statusText}`);
      }

      return result;
    } catch (error: any) {
      console.error(`API Error on ${endpoint}:`, error);
      throw error;
    }
  },

  // --- ENDPOINTS ---
  public: {
    getSettings() { return api.request('/api/settings'); },
    getWorkingHours() { return api.request('/api/working-hours'); },
    getCategories() { return api.request('/api/menu/categories'); },
    getMenuItems() { return api.request('/api/menu/items'); },
    getToppings() { return api.request('/api/toppings'); },
    getItemBySlug(slug: string) { return api.request(`/api/menu/items/${slug}`); },
    getCategoryItems(categorySlug: string) { return api.request(`/api/menu/categories/${categorySlug}/items`); },
    getCombos() { return api.request('/api/combos'); },
    getReviews() { return api.request('/api/reviews'); },
    postReview(data: any) { return api.request('/api/reviews', { method: 'POST', body: JSON.stringify(data) }); },
    getGallery() { return api.request('/api/gallery'); },
    getPaymentMethods() { return api.request('/api/payment-methods'); },
    getInvoice(invoiceNumber: string, token: string) { return api.request(`/api/invoices/${invoiceNumber}?token=${token}`); },
    submitOrder(data: any) { return api.request('/api/orders/whatsapp', { method: 'POST', body: JSON.stringify(data) }); },
    uploadPaymentProof(data: any) { return api.request('/api/payments/upload-proof', { method: 'POST', body: JSON.stringify(data) }); },
    submitContact(data: any) { return api.request('/api/contact', { method: 'POST', body: JSON.stringify(data) }); }
  },

  admin: {
    login(credentials: any) { return api.request('/api/admin/auth/login', { method: 'POST', body: JSON.stringify(credentials) }); },
    getMe() { return api.request('/api/admin/auth/me'); },
    getDashboard() { return api.request('/api/admin/dashboard'); },
    
    async uploadMedia(file: File) {
      return new Promise<any>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
          const base64 = reader.result as string;
          api.request('/api/admin/media/upload', {
            method: 'POST',
            body: JSON.stringify({ base64, filename: file.name })
          }).then(resolve).catch(reject);
        };
        reader.onerror = error => reject(error);
      });
    },
    
    // Categories CMS
    getCategories() { return api.request('/api/admin/menu-categories'); },
    createCategory(data: any) { return api.request('/api/admin/menu-categories', { method: 'POST', body: JSON.stringify(data) }); },
    updateCategory(id: string, data: any) { return api.request(`/api/admin/menu-categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }); },
    deleteCategory(id: string) { return api.request(`/api/admin/menu-categories/${id}`, { method: 'DELETE' }); },

    // Menu Items CMS
    getItems() { return api.request('/api/admin/menu-items'); },
    createItem(data: any) { return api.request('/api/admin/menu-items', { method: 'POST', body: JSON.stringify(data) }); },
    updateItem(id: string, data: any) { return api.request(`/api/admin/menu-items/${id}`, { method: 'PUT', body: JSON.stringify(data) }); },
    deleteItem(id: string) { return api.request(`/api/admin/menu-items/${id}`, { method: 'DELETE' }); },

    // Toppings CMS
    getToppings() { return api.request('/api/admin/toppings'); },
    createTopping(data: any) { return api.request('/api/admin/toppings', { method: 'POST', body: JSON.stringify(data) }); },
    updateTopping(id: string, data: any) { return api.request(`/api/admin/toppings/${id}`, { method: 'PUT', body: JSON.stringify(data) }); },
    deleteTopping(id: string) { return api.request(`/api/admin/toppings/${id}`, { method: 'DELETE' }); },

    // Combos CMS
    getCombos() { return api.request('/api/admin/combos'); },
    createCombo(data: any) { return api.request('/api/admin/combos', { method: 'POST', body: JSON.stringify(data) }); },
    updateCombo(id: string, data: any) { return api.request(`/api/admin/combos/${id}`, { method: 'PUT', body: JSON.stringify(data) }); },
    deleteCombo(id: string) { return api.request(`/api/admin/combos/${id}`, { method: 'DELETE' }); },

    // Orders CMS
    getOrders() { return api.request('/api/admin/orders'); },
    getOrder(id: string) { return api.request(`/api/admin/orders/${id}`); },
    updateOrderStatus(id: string, status: string) { return api.request(`/api/admin/orders/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }); },
    deleteOrder(id: string) { return api.request(`/api/admin/orders/${id}`, { method: 'DELETE' }); },

    // Invoices CMS
    getInvoices() { return api.request('/api/admin/invoices'); },
    getInvoice(id: string) { return api.request(`/api/admin/invoices/${id}`); },
    createInvoice(data: any) { return api.request('/api/admin/invoices', { method: 'POST', body: JSON.stringify(data) }); },
    updateInvoiceStatus(id: string, status: string, paymentStatus: string) {
      return api.request(`/api/admin/invoices/${id}/status`, { method: 'PUT', body: JSON.stringify({ status, paymentStatus }) });
    },
    deleteInvoice(id: string) { return api.request(`/api/admin/invoices/${id}`, { method: 'DELETE' }); },

    // Payments CMS
    getPayments() { return api.request('/api/admin/payments'); },
    verifyPayment(id: string) { return api.request(`/api/admin/payments/${id}/verify`, { method: 'PUT' }); },
    rejectPayment(id: string, reason: string) { return api.request(`/api/admin/payments/${id}/reject`, { method: 'PUT', body: JSON.stringify({ reason }) }); },
    deletePayment(id: string) { return api.request(`/api/admin/payments/${id}`, { method: 'DELETE' }); },

    // Payment Methods CMS
    getPaymentMethods() { return api.request('/api/admin/payment-methods'); },
    createPaymentMethod(data: any) { return api.request('/api/admin/payment-methods', { method: 'POST', body: JSON.stringify(data) }); },
    updatePaymentMethod(id: string, data: any) { return api.request(`/api/admin/payment-methods/${id}`, { method: 'PUT', body: JSON.stringify(data) }); },
    deletePaymentMethod(id: string) { return api.request(`/api/admin/payment-methods/${id}`, { method: 'DELETE' }); },

    // Taxonomy CMS
    getTaxonomy() { return api.request('/api/admin/taxonomy'); },
    createTaxonomyNode(data: any) { return api.request('/api/admin/taxonomy', { method: 'POST', body: JSON.stringify(data) }); },
    updateTaxonomyNode(id: string, data: any) { return api.request(`/api/admin/taxonomy/${id}`, { method: 'PUT', body: JSON.stringify(data) }); },
    deleteTaxonomyNode(id: string) { return api.request(`/api/admin/taxonomy/${id}`, { method: 'DELETE' }); },

    // Reviews CMS
    getReviews() { return api.request('/api/admin/reviews'); },
    approveReview(id: string) { return api.request(`/api/admin/reviews/${id}/approve`, { method: 'PUT' }); },
    rejectReview(id: string) { return api.request(`/api/admin/reviews/${id}/reject`, { method: 'PUT' }); },
    replyReview(id: string, reply: string | null) { return api.request(`/api/admin/reviews/${id}/reply`, { method: 'PUT', body: JSON.stringify({ reply }) }); },
    deleteReview(id: string) { return api.request(`/api/admin/reviews/${id}`, { method: 'DELETE' }); },

    // Gallery CMS
    getGallery() { return api.request('/api/admin/gallery'); },
    addGallery(data: any) { return api.request('/api/admin/gallery', { method: 'POST', body: JSON.stringify(data) }); },
    deleteGallery(id: string) { return api.request(`/api/admin/gallery/${id}`, { method: 'DELETE' }); },

    // Settings & Working Hours CMS
    getSettings() { return api.request('/api/admin/settings'); },
    updateSettings(data: any) { return api.request('/api/admin/settings', { method: 'PUT', body: JSON.stringify(data) }); },
    getWorkingHours() { return api.request('/api/admin/working-hours'); },
    updateWorkingHour(id: string, data: any) { return api.request(`/api/admin/working-hours/${id}`, { method: 'PUT', body: JSON.stringify(data) }); },

    // Contact Messages CMS
    getContactMessages() { return api.request('/api/admin/contact-messages'); },
    markContactMessageRead(id: string) { return api.request(`/api/admin/contact-messages/${id}/read`, { method: 'PUT' }); },
    deleteContactMessage(id: string) { return api.request(`/api/admin/contact-messages/${id}`, { method: 'DELETE' }); },

    // Activity Logs
    getActivityLogs() { return api.request('/api/admin/activity-logs'); },

    // Users (Super Admin only)
    getUsers() { return api.request('/api/admin/users'); },
    createUser(data: any) { return api.request('/api/admin/users', { method: 'POST', body: JSON.stringify(data) }); },
    updateUser(id: string, data: any) { return api.request(`/api/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }); },
    deleteUser(id: string) { return api.request(`/api/admin/users/${id}`, { method: 'DELETE' }); }
  }
};
