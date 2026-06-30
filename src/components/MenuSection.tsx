/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Search, SlidersHorizontal, Check, ShoppingBag, Send, CreditCard, ChevronRight, Upload, AlertCircle, Sparkles, AlertTriangle } from 'lucide-react';
import { api } from '../lib/api';
import { MenuItem, MenuCategory, ExtraTopping, PaymentMethod } from '../types';

export default function MenuSection() {
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [toppings, setToppings] = useState<ExtraTopping[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOption, setSortOption] = useState<string>('DEFAULT');
  const [filterVegOnly, setFilterVegOnly] = useState(false);
  const [filterSpicyOnly, setFilterSpicyOnly] = useState(false);
  const [filterBestsellerOnly, setFilterBestsellerOnly] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [priceMin, setPriceMin] = useState<string>('');
  const [priceMax, setPriceMax] = useState<string>('');

  // Active customization modal states
  const [activeItem, setActiveItem] = useState<MenuItem | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  const [customizationNote, setCustomizationNote] = useState('');
  const [quantity, setQuantity] = useState(1);

  // Checkout overlay states
  const [showCheckout, setShowCheckout] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState('pm-cash');
  const [spicePreference, setSpicePreference] = useState('Medium');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  // Post checkout QR portal states
  const [checkoutResult, setCheckoutResult] = useState<{
    orderNumber: string;
    invoiceNumber: string;
    publicToken: string;
    whatsappUrl: string;
    grandTotal: number;
  } | null>(null);

  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotBase64, setScreenshotBase64] = useState<string | null>(null);
  const [txnRef, setTxnRef] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  useEffect(() => {
    Promise.all([
      api.public.getCategories(),
      api.public.getMenuItems(),
      api.public.getToppings(), // fallback public topping pull
      api.public.getPaymentMethods()
    ])
      .then(([catsRes, itemsRes, topsRes, pmsRes]) => {
        if (catsRes.success) setCategories(catsRes.data);
        if (itemsRes.success) setItems(itemsRes.data);
        if (topsRes.success) setToppings(topsRes.data);
        if (pmsRes.success) {
          setPaymentMethods(pmsRes.data);
          if (pmsRes.data.length) {
            setSelectedPaymentMethodId(pmsRes.data[0].id);
          }
        }
      })
      .catch(err => console.error('Menu load error:', err))
      .finally(() => setLoading(false));
  }, []);

  // Calculate customized price for active item modal
  const calculateItemModalPrice = (): number => {
    if (!activeItem) return 0;
    
    // Base item price or variant price
    let base = activeItem.discountPrice !== null ? activeItem.discountPrice : activeItem.price;
    if (selectedVariantId && activeItem.variants) {
      const v = activeItem.variants.find(x => x.id === selectedVariantId);
      if (v) base = v.price;
    }

    // Add toppings
    const toppingsCost = selectedToppings.reduce((sum, topId) => {
      const t = toppings.find(x => x.id === topId);
      return sum + (t ? t.price : 0);
    }, 0);

    return (base + toppingsCost) * quantity;
  };

  // Convert File to Base64 helper
  const handleScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setScreenshotFile(file);

      const reader = new FileReader();
      reader.onloadend = () => {
        setScreenshotBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const submitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutResult || !screenshotBase64) return;

    setUploadingProof(true);
    try {
      const res = await api.public.uploadPaymentProof({
        invoiceNumber: checkoutResult.invoiceNumber,
        token: checkoutResult.publicToken,
        paymentMethodId: selectedPaymentMethodId,
        transactionReference: txnRef,
        base64Screenshot: screenshotBase64
      });

      if (res.success) {
        setUploadSuccess(true);
      } else {
        alert(res.message || 'Failed to upload payment proof.');
      }
    } catch (err: any) {
      alert(err.message || 'Error uploading screenshot.');
    } finally {
      setUploadingProof(false);
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError('');

    if (!customerName.trim() || !customerPhone.trim() || !customerAddress.trim()) {
      setCheckoutError('Name, phone number, and delivery address are required.');
      return;
    }

    if (!activeItem) return;

    setSubmittingOrder(true);
    try {
      const orderData = {
        customerName,
        customerPhone,
        customerAddress,
        customerEmail: customerEmail || null,
        paymentMethodId: selectedPaymentMethodId,
        notes: customizationNote || null,
        spicePreference,
        items: [
          {
            menuItemId: activeItem.id,
            variantId: selectedVariantId || null,
            quantity,
            toppings: selectedToppings,
            customizationNote: customizationNote || null
          }
        ]
      };

      const res = await api.public.submitOrder(orderData);
      if (res.success) {
        setCheckoutResult(res.data);
        // Automatically trigger the WhatsApp message redirect
        window.open(res.data.whatsappUrl, '_blank');
      } else {
        setCheckoutError(res.message || 'Failed to submit order.');
      }
    } catch (err: any) {
      setCheckoutError(err.message || 'Server error placing order.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  // Filter & Sort Logic
  const filteredItems = items.filter(item => {
    const matchesCategory = selectedCategory === 'ALL' || item.categoryId === selectedCategory;
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.shortDescription.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesVeg = !filterVegOnly || item.isVeg;
    const matchesSpicy = !filterSpicyOnly || item.isSpicy;
    const matchesBestseller = !filterBestsellerOnly || item.isBestseller;
    
    const p = item.discountPrice !== null ? item.discountPrice : item.price;
    const matchesPriceMin = priceMin === '' || p >= Number(priceMin);
    const matchesPriceMax = priceMax === '' || p <= Number(priceMax);

    return matchesCategory && matchesSearch && matchesVeg && matchesSpicy && matchesBestseller && matchesPriceMin && matchesPriceMax;
  });

  const sortedItems = [...filteredItems].sort((a, b) => {
    const pA = a.discountPrice !== null ? a.discountPrice : a.price;
    const pB = b.discountPrice !== null ? b.discountPrice : b.price;

    if (sortOption === 'PRICE_LOW_HIGH') return pA - pB;
    if (sortOption === 'PRICE_HIGH_LOW') return pB - pA;
    if (sortOption === 'NAME_AZ') return a.title.localeCompare(b.title);
    return a.sortOrder - b.sortOrder; // Default
  });

  return (
    <div className="space-y-8 py-4">
      {/* SEARCH, SORT & DETAILED TAG FILTER ROW */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative flex-1 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search burgers, tornadoes, pizzas..."
                aria-label="Search menu items"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
              />
            </div>
            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`p-2.5 rounded-xl border transition cursor-pointer flex-shrink-0 ${showAdvancedFilters ? 'bg-brand-orange/10 border-brand-orange text-brand-orange' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
              title="Advanced Filters"
            >
              <SlidersHorizontal className="w-5 h-5" />
            </button>
          </div>

          {/* Sort Dropdown */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center space-x-1 text-xs text-slate-400 font-semibold uppercase">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Sort</span>
            </div>
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              aria-label="Sort menu items"
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 font-medium focus:outline-none"
            >
              <option value="DEFAULT">Recommended</option>
              <option value="PRICE_LOW_HIGH">Price: Low to High</option>
              <option value="PRICE_HIGH_LOW">Price: High to Low</option>
              <option value="NAME_AZ">Name: A to Z</option>
            </select>

            {/* Quick Filters */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={() => setFilterVegOnly(!filterVegOnly)}
                aria-pressed={filterVegOnly}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${filterVegOnly ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
              >
                Veg Only
              </button>
              <button
                onClick={() => setFilterSpicyOnly(!filterSpicyOnly)}
                aria-pressed={filterSpicyOnly}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${filterSpicyOnly ? 'bg-rose-50 border-rose-300 text-rose-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
              >
                Spicy
              </button>
              <button
                onClick={() => setFilterBestsellerOnly(!filterBestsellerOnly)}
                aria-pressed={filterBestsellerOnly}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${filterBestsellerOnly ? 'bg-brand-yellow/10 border-brand-yellow/30 text-amber-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
              >
                Bestsellers
              </button>
            </div>
          </div>
        </div>

        {/* Advanced Filters Drawer */}
        {showAdvancedFilters && (
          <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-6 animate-in slide-in-from-top-2">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Price Range (Rs.)</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={priceMin}
                  onChange={(e) => setPriceMin(e.target.value)}
                  className="w-24 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-brand-orange"
                />
                <span className="text-slate-400">-</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={priceMax}
                  onChange={(e) => setPriceMax(e.target.value)}
                  className="w-24 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-brand-orange"
                />
              </div>
            </div>
            {/* Can add more advanced filters here if needed */}
          </div>
        )}
      </div>

      {/* CATEGORIES HORIZONTAL NAVIGATION BAR */}
      <div className="sticky top-0 z-10 bg-offwhite py-2 flex items-center space-x-2 overflow-x-auto no-scrollbar scroll-smooth">
        <button
          onClick={() => setSelectedCategory('ALL')}
          aria-pressed={selectedCategory === 'ALL'}
          className={`shrink-0 px-5 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${selectedCategory === 'ALL' ? 'bg-brand-orange text-white shadow-md' : 'bg-white border border-slate-150 text-slate-600 hover:bg-slate-50'}`}
        >
          Full Menu
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            aria-pressed={selectedCategory === cat.id}
            className={`shrink-0 px-5 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${selectedCategory === cat.id ? 'bg-brand-orange text-white shadow-md' : 'bg-white border border-slate-150 text-slate-600 hover:bg-slate-50'}`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* ITEMS CARD GRID */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse bg-white border border-slate-100 p-4 rounded-3xl space-y-3">
              <div className="bg-slate-200 aspect-video rounded-2xl w-full"></div>
              <div className="h-4 bg-slate-200 rounded w-2/3"></div>
              <div className="h-3 bg-slate-200 rounded w-full"></div>
              <div className="flex justify-between items-center">
                <div className="h-4 bg-slate-200 rounded w-1/4"></div>
                <div className="h-8 bg-slate-200 rounded w-1/3"></div>
              </div>
            </div>
          ))}
        </div>
      ) : sortedItems.length === 0 ? (
        <div className="text-center py-16 bg-white border border-dashed border-slate-200 rounded-3xl max-w-md mx-auto">
          <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display font-semibold text-slate-700">No Food Items Match</h3>
          <p className="text-sm text-slate-400 mt-1">Try resetting your filters or typing another keywords.</p>
          {(searchQuery || filterVegOnly || filterSpicyOnly || filterBestsellerOnly || selectedCategory !== 'ALL') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setFilterVegOnly(false);
                setFilterSpicyOnly(false);
                setFilterBestsellerOnly(false);
                setSelectedCategory('ALL');
              }}
              className="mt-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-4 py-2 rounded-lg cursor-pointer"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedItems.map((item) => {
            const categoryObj = categories.find(c => c.id === item.categoryId);
            return (
              <div
                key={item.id}
                className="bg-white border border-slate-100 hover:border-slate-200 rounded-3xl overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* Item Banner Row */}
                  <div className="relative aspect-video bg-slate-100 overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover transition duration-300 hover:scale-105"
                      referrerPolicy="no-referrer"
                    />

                    {/* Badge Pill Overlays */}
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      {item.isBestseller && (
                        <span className="inline-flex items-center space-x-1 text-[10px] font-bold bg-brand-yellow text-amber-950 px-2.5 py-1 rounded-lg uppercase tracking-wider shadow-sm">
                          <Sparkles className="w-3 h-3 fill-amber-950" />
                          <span>Bestseller</span>
                        </span>
                      )}
                      {item.isVeg ? (
                        <span className="text-[10px] font-bold bg-emerald-500 text-white px-2 py-0.5 rounded-md border border-emerald-600/10 uppercase">
                          Veg
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold bg-slate-700 text-white px-2 py-0.5 rounded-md uppercase">
                          Non-Veg
                        </span>
                      )}
                      {item.isSpicy && (
                        <span className="text-[10px] font-bold bg-brand-red text-white px-2 py-0.5 rounded-md border border-brand-red/10 uppercase">
                          🌶️ Spicy {item.spiceLevel > 1 && 'x' + item.spiceLevel}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Body Info */}
                  <div className="p-5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-bold text-lg text-slate-900 leading-tight">
                        {item.title}
                      </h3>
                      {categoryObj && (
                        <span className="text-[10px] font-bold uppercase tracking-wide text-brand-orange/80 bg-brand-orange/5 px-2 py-0.5 rounded border border-brand-orange/10 self-center">
                          {categoryObj.name}
                        </span>
                      )}
                    </div>

                    <p className="text-slate-500 text-xs leading-relaxed line-clamp-2">
                      {item.shortDescription}
                    </p>
                  </div>
                </div>

                {/* Footer Price Row */}
                <div className="p-5 pt-0 border-t border-slate-50 mt-auto flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-400 font-semibold">Price</span>
                    <div className="flex items-center space-x-1.5">
                      <span className="font-mono font-bold text-lg text-slate-900">
                        Rs. {item.discountPrice !== null ? item.discountPrice : item.price}
                      </span>
                      {item.discountPrice !== null && (
                        <span className="font-mono text-xs text-slate-400 line-through">
                          Rs. {item.price}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setActiveItem(item);
                      setQuantity(1);
                      setSelectedToppings([]);
                      setCustomizationNote('');
                      setCheckoutResult(null);
                      setUploadSuccess(false);
                      setScreenshotBase64(null);
                      setScreenshotFile(null);
                      setTxnRef('');
                      if (item.variants && item.variants.length) {
                        setSelectedVariantId(item.variants[0].id);
                      } else {
                        setSelectedVariantId('');
                      }
                    }}
                    className="bg-charcoal-dark hover:bg-brand-orange hover:text-white text-white text-xs font-bold px-4 py-2.5 rounded-xl transition duration-150 cursor-pointer shadow-sm"
                  >
                    Order Now
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* DETAILED ORDER CUSTOMIZATION DRAWER / MODAL */}
      {activeItem && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl relative my-8 space-y-6 max-h-[90vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-display font-bold text-xl text-slate-900">{activeItem.title}</h3>
                <p className="text-xs text-slate-500 mt-1">{activeItem.shortDescription}</p>
              </div>
              <button
                onClick={() => {
                  setActiveItem(null);
                  setShowCheckout(false);
                }}
                aria-label="Close modal"
                className="text-slate-400 hover:text-slate-600 text-sm font-semibold p-1.5 hover:bg-slate-50 rounded-full cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* IF COMPLETED CHECKOUT: SHOW QR & STATUS PANEL */}
            {checkoutResult ? (
              <div className="space-y-6">
                <div className="bg-emerald-50 border border-emerald-100 p-5 rounded-2xl text-center space-y-3">
                  <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-500 text-white font-bold text-xl">
                    ✓
                  </span>
                  <h4 className="font-display font-bold text-emerald-950 text-lg">Order Successfully Sent!</h4>
                  <p className="text-sm text-emerald-800 leading-relaxed max-w-sm mx-auto">
                    We registered your inquiry! An invoice draft has been successfully built on our local server. Click below to continue placing it on WhatsApp.
                  </p>

                  <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                    <a
                      href={checkoutResult.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold px-5 py-3 rounded-xl shadow-sm transition"
                    >
                      <Send className="w-4 h-4" />
                      <span>Send Message on WhatsApp</span>
                    </a>
                    <a
                      href={`/invoice/${checkoutResult.invoiceNumber}?token=${checkoutResult.publicToken}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-900 text-white text-sm font-bold px-5 py-3 rounded-xl shadow-sm transition"
                    >
                      <span>View Online Invoice</span>
                    </a>
                  </div>
                </div>

                {/* QR / PAYMENT SCREENSHOT PROOF UPLOADER */}
                {(selectedPaymentMethodId === 'pm-esewa' || selectedPaymentMethodId === 'pm-khalti' || selectedPaymentMethodId === 'pm-fonepay') && (
                  <div className="border border-slate-100 p-5 rounded-2xl bg-slate-50 space-y-4">
                    <div className="flex items-start space-x-3">
                      <CreditCard className="w-5 h-5 text-brand-orange shrink-0 mt-0.5" />
                      <div>
                        <h5 className="font-display font-bold text-sm text-slate-900 uppercase">E-Wallet QR Payment</h5>
                        <p className="text-xs text-slate-500 mt-0.5">Please transfer exactly <strong className="text-slate-800">Rs. {checkoutResult.grandTotal}</strong> using the payment details below, then upload your screenshot for verifying.</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                      <div className="bg-white p-3 rounded-xl border border-slate-100 flex items-center justify-center">
                        {/* Sample QR image or dynamic QR pull */}
                        <img
                          src={paymentMethods.find(x => x.id === selectedPaymentMethodId)?.qrImageUrl || "https://images.unsplash.com/photo-1595079676339-1534801ad6cf?auto=format&fit=crop&q=80&w=200"}
                          alt="Payment QR Code"
                          className="w-32 h-32 object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="space-y-2 text-xs text-slate-600">
                        <p><strong>Method:</strong> {paymentMethods.find(x => x.id === selectedPaymentMethodId)?.name}</p>
                        <p><strong>Account Name:</strong> {paymentMethods.find(x => x.id === selectedPaymentMethodId)?.accountName}</p>
                        <p><strong>ID/Number:</strong> <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded font-semibold text-slate-800">{paymentMethods.find(x => x.id === selectedPaymentMethodId)?.accountNumber}</span></p>
                        <p className="text-[10px] text-slate-400 italic mt-1">{paymentMethods.find(x => x.id === selectedPaymentMethodId)?.instructions}</p>
                      </div>
                    </div>

                    {uploadSuccess ? (
                      <div className="bg-emerald-100/50 p-4 rounded-xl text-center border border-emerald-200">
                        <p className="text-xs font-bold text-emerald-800">Screenshot proof uploaded! The Cashier has been notified and is verifying your payment.</p>
                      </div>
                    ) : (
                      <form onSubmit={submitProof} className="space-y-3 pt-3 border-t border-slate-200/60">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Transaction Reference ID (optional)</label>
                          <input
                            type="text"
                            value={txnRef}
                            onChange={(e) => setTxnRef(e.target.value)}
                            placeholder="e.g. 192834789"
                            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-brand-orange"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Upload screenshot proof (Max 5MB)</label>
                          <div className="flex items-center space-x-2">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleScreenshotChange}
                              className="hidden"
                              id="screenshot-uploader"
                            />
                            <label
                              htmlFor="screenshot-uploader"
                              className="bg-white border border-slate-200 text-slate-700 font-semibold px-4 py-2 rounded-lg text-xs hover:bg-slate-50 cursor-pointer flex items-center space-x-1 border-dashed"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>{screenshotFile ? screenshotFile.name : 'Choose Screenshot Image'}</span>
                            </label>
                            {screenshotFile && <span className="text-[10px] text-emerald-600">✓ Selected</span>}
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={uploadingProof || !screenshotBase64}
                          className="w-full bg-brand-orange text-white text-xs font-semibold py-2.5 rounded-lg hover:bg-brand-orange/95 disabled:opacity-50 cursor-pointer flex items-center justify-center space-x-1"
                        >
                          <span>{uploadingProof ? 'Uploading proof...' : 'Submit Payment Proof'}</span>
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            ) : showCheckout ? (
              /* THE CHECKOUT PANEL FORM */
              <form onSubmit={handleCheckoutSubmit} className="space-y-4">
                <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl flex items-start space-x-2.5 text-amber-900 text-xs">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    You are checking out <strong>{quantity}x {activeItem.title}</strong>. Submitting this form builds the order inquiry invoice dynamically and redirects you to WhatsApp to place it instantly.
                  </p>
                </div>

                {checkoutError && (
                  <div className="bg-rose-50 border border-rose-100 p-3 rounded-xl flex items-center space-x-2 text-rose-700 text-xs">
                    <AlertTriangle className="w-4 h-4 text-rose-500" />
                    <span>{checkoutError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Your Name *</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Sujan Shrestha"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="e.g. 9841XXXXXX"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Delivery Address *</label>
                  <input
                    type="text"
                    required
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="e.g. Mandikhatar, near Ektabasti, Kathmandu"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Email (optional)</label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="e.g. sujan@example.com"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brand-orange text-slate-800"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Spice Preference</label>
                    <select
                      value={spicePreference}
                      onChange={(e) => setSpicePreference(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-700 font-medium focus:outline-none"
                    >
                      <option value="Non-Spicy">Non-Spicy (Regular)</option>
                      <option value="Mild">Mild</option>
                      <option value="Medium">Medium</option>
                      <option value="Spicy">Spicy 🌶️</option>
                      <option value="Fire">Extreme Fire 🌶️🌶️</option>
                    </select>
                  </div>
                </div>

                {/* Payment Method Select */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Select Payment Method *</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {paymentMethods.map((pm) => (
                      <label
                        key={pm.id}
                        onClick={() => setSelectedPaymentMethodId(pm.id)}
                        className={`border rounded-xl p-3 flex items-center justify-between cursor-pointer transition hover:bg-slate-50 ${selectedPaymentMethodId === pm.id ? 'border-brand-orange bg-brand-orange/5' : 'border-slate-200'}`}
                      >
                        <div className="flex flex-col text-left">
                          <span className="text-xs font-bold text-slate-900">{pm.name}</span>
                          <span className="text-[10px] text-slate-400">{pm.type} • {pm.provider}</span>
                        </div>
                        <input
                          type="radio"
                          name="payment_method"
                          checked={selectedPaymentMethodId === pm.id}
                          onChange={() => setSelectedPaymentMethodId(pm.id)}
                          className="accent-brand-orange text-brand-orange h-4 w-4"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Totals Summary */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Grand Total</span>
                    <span className="font-mono text-xl font-bold text-slate-900">Rs. {calculateItemModalPrice()}</span>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => setShowCheckout(false)}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={submittingOrder}
                      className="bg-brand-orange hover:bg-brand-orange/95 text-white text-xs font-bold px-5 py-2.5 rounded-xl flex items-center space-x-1 cursor-pointer shadow-sm disabled:opacity-50"
                    >
                      <span>{submittingOrder ? 'Processing...' : 'Place Order & WhatsApp Redirect'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              /* BASE MODAL SELECTIONS (Variant, Extra Toppings, Quantity) */
              <div className="space-y-6 text-left">
                {/* 1. Variants Choices if Wings */}
                {activeItem.variants && activeItem.variants.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider">Select Serving Size</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {activeItem.variants.map((v) => (
                        <button
                          key={v.id}
                          onClick={() => setSelectedVariantId(v.id)}
                          className={`p-3 rounded-xl border text-left flex flex-col justify-between transition cursor-pointer ${selectedVariantId === v.id ? 'border-brand-orange bg-brand-orange/5 font-semibold text-brand-orange' : 'border-slate-200 bg-white'}`}
                        >
                          <span className="text-xs font-bold">{v.name}</span>
                          <span className="font-mono text-sm mt-1">Rs. {v.price}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 2. Extra Toppings choices */}
                {toppings.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider">Add Extra Toppings</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {toppings.map((t) => {
                        const isSel = selectedToppings.includes(t.id);
                        return (
                          <button
                            key={t.id}
                            onClick={() => {
                              if (isSel) {
                                setSelectedToppings(selectedToppings.filter(id => id !== t.id));
                              } else {
                                setSelectedToppings([...selectedToppings, t.id]);
                              }
                            }}
                            className={`p-2.5 rounded-xl border text-left flex items-start justify-between transition cursor-pointer ${isSel ? 'border-brand-yellow bg-brand-yellow/5 text-amber-950 font-medium' : 'border-slate-100 bg-slate-50'}`}
                          >
                            <div className="flex flex-col">
                              <span className="text-[11px] leading-tight font-semibold">{t.name}</span>
                              <span className="font-mono text-[10px] text-slate-400 mt-0.5">+Rs. {t.price}</span>
                            </div>
                            <div className={`w-3.5 h-3.5 rounded border mt-0.5 flex items-center justify-center ${isSel ? 'bg-brand-yellow border-brand-yellow text-amber-950' : 'border-slate-300 bg-white'}`}>
                              {isSel && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3. Custom Preparation Notes */}
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold uppercase text-slate-500 tracking-wider">Customization Notes</h4>
                  <input
                    type="text"
                    value={customizationNote}
                    onChange={(e) => setCustomizationNote(e.target.value)}
                    placeholder="e.g. Extra napkins, no tomato, sauce on side..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-brand-orange text-slate-800"
                  />
                </div>

                {/* 4. Quantity Picker */}
                <div className="flex items-center justify-between py-3 border-t border-b border-slate-100">
                  <span className="text-xs font-bold uppercase text-slate-500 tracking-wider">Select Quantity</span>
                  <div className="flex items-center space-x-3">
                    <button
                      type="button"
                      onClick={() => setQuantity(prev => Math.max(1, prev - 1))}
                      aria-label="Decrease quantity"
                      className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="font-mono font-bold text-base w-6 text-center" aria-live="polite">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity(prev => prev + 1)}
                      aria-label="Increase quantity"
                      className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Checkout CTA row */}
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Total Price</span>
                    <span className="font-mono text-xl font-bold text-slate-900">Rs. {calculateItemModalPrice()}</span>
                  </div>
                  <button
                    onClick={() => setShowCheckout(true)}
                    className="bg-brand-orange hover:bg-brand-orange/95 text-white text-xs font-bold px-6 py-3 rounded-xl flex items-center space-x-1.5 cursor-pointer shadow-sm hover:shadow-md transition"
                  >
                    <span>Proceed to Checkout</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
