/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState, useEffect } from 'react';
import { 
  Flame, 
  ArrowRight, 
  Sparkles, 
  TrendingUp, 
  ChevronRight, 
  Clock, 
  Compass, 
  Heart, 
  Award,
  Star,
  MessageSquare,
  Plus,
  AlertCircle,
  CheckCircle,
  Image as ImageIcon,
  X,
  ChevronLeft
} from 'lucide-react';
import { api } from '../lib/api';
import { MenuItem, Combo, GalleryMedia, Review } from '../types';
import WorkingHoursWidget from './WorkingHoursWidget';

interface HomeSectionProps {
  onNavigateToMenu: () => void;
}

export default function HomeSection({ onNavigateToMenu }: HomeSectionProps) {
  // Data states
  const [featuredItems, setFeaturedItems] = useState<MenuItem[]>([]);
  const [featuredCombos, setFeaturedCombos] = useState<Combo[]>([]);
  const [media, setMedia] = useState<GalleryMedia[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [loadingMedia, setLoadingMedia] = useState(true);
  const [loadingReviews, setLoadingReviews] = useState(true);

  // Review form states
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewName, setReviewName] = useState('');
  const [reviewEmail, setReviewEmail] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewHoverRating, setReviewHoverRating] = useState<number | null>(null);
  const [reviewMessage, setReviewMessage] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState(false);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  // Gallery active filter & lightbox
  const [galleryFilter, setGalleryFilter] = useState<'ALL' | GalleryMedia['category']>('ALL');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Load Home data
  useEffect(() => {
    // 1. Fetch menu items and filter for featured / bestsellers
    api.public.getMenuItems()
      .then(res => {
        if (res.success && Array.isArray(res.data)) {
          const featured = res.data.filter((item: MenuItem) => item.isFeatured || item.isBestseller);
          setFeaturedItems(featured.slice(0, 6)); // show up to 6
        }
      })
      .catch(err => console.error('Error fetching featured items:', err))
      .finally(() => setLoadingMenu(false));

    // 2. Fetch combos and filter for featured
    api.public.getCombos()
      .then(res => {
        if (res.success && Array.isArray(res.data)) {
          const combos = res.data.filter((c: Combo) => c.isFeatured);
          setFeaturedCombos(combos);
        }
      })
      .catch(err => console.error('Error fetching combos:', err));

    // 3. Fetch Gallery Media
    api.public.getGallery()
      .then(res => {
        if (res.success) {
          setMedia(res.data);
        }
      })
      .catch(err => console.error('Error fetching gallery:', err))
      .finally(() => setLoadingMedia(false));

    // 4. Fetch Reviews
    fetchReviewsList();
  }, []);

  const fetchReviewsList = () => {
    api.public.getReviews()
      .then(res => {
        if (res.success) {
          setReviews(res.data);
        }
      })
      .catch(err => console.error('Error fetching reviews:', err))
      .finally(() => setLoadingReviews(false));
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess(false);

    if (!reviewName.trim() || !reviewEmail.trim() || !reviewMessage.trim()) {
      setReviewError('All fields are required.');
      return;
    }

    setReviewSubmitting(true);
    try {
      const res = await api.public.postReview({
        name: reviewName,
        email: reviewEmail,
        rating: reviewRating,
        message: reviewMessage
      });

      if (res.success) {
        setReviewSuccess(true);
        setReviewName('');
        setReviewEmail('');
        setReviewRating(5);
        setReviewMessage('');
        setShowReviewForm(false);
      } else {
        setReviewError(res.message || 'Failed to submit review.');
      }
    } catch (err: any) {
      setReviewError(err.message || 'An error occurred while submitting.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const galleryCategories: { label: string; value: 'ALL' | GalleryMedia['category'] }[] = [
    { label: 'All Photos', value: 'ALL' },
    { label: 'Our Food', value: 'FOOD' },
    { label: 'Restaurant / Dining', value: 'RESTAURANT' },
    { label: 'Customers & Smiles', value: 'CUSTOMERS' }
  ];

  const filteredMedia = galleryFilter === 'ALL' 
    ? media 
    : media.filter(m => m.category === galleryFilter);

  const handlePrevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (lightboxIndex === null) return;
    setLightboxIndex(prev => (prev !== null && prev > 0) ? prev - 1 : filteredMedia.length - 1);
  };

  const handleNextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (lightboxIndex === null) return;
    setLightboxIndex(prev => (prev !== null && prev < filteredMedia.length - 1) ? prev + 1 : 0);
  };

  const brandValues = [
    {
      icon: Flame,
      title: 'Double-Fried Perfection',
      desc: 'Our hand-cut fries and Mustang specialty chips are twice-fried using professional techniques to ensure a crisp, golden shell and fluffy, piping-hot potato centers.'
    },
    {
      icon: Compass,
      title: 'Himalayan Spice Infusion',
      desc: 'Our chefs season burgers and side snacks using our signature spices sourced directly, giving standard fast food an aromatic, bold mountain kick.'
    },
    {
      icon: Award,
      title: 'In-house Signature Sauces',
      desc: 'We craft our creamy garlic mayo, spicy cayenne sauce, and hickory barbecue spreads fresh in-house daily—no artificial preservatives, just pure flavor.'
    },
    {
      icon: Heart,
      title: 'Ektabasti Community Focus',
      desc: 'Sourcing ingredients from Kathmandu suppliers, we are proud to serve the local Mandikhatar, Kapan, and Budhanilkantha communities as a welcoming food spot.'
    }
  ];

  return (
    <div className="space-y-20 pb-12">
      
      {/* 1. HERO BANNER BLOCK */}
      <section id="hero" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white border border-slate-100 p-6 sm:p-10 rounded-[32px] shadow-xs">
        {/* Hero text */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center space-x-2 bg-brand-yellow/15 border border-brand-yellow/20 px-3 py-1.5 rounded-full text-xs font-bold text-amber-800">
            <Flame className="w-4 h-4 text-brand-orange fill-brand-orange" />
            <span>Double-fried Himalayan Chips & Fresh Craft Patties</span>
          </div>

          <h1 className="font-display font-black text-4xl sm:text-5xl lg:text-6xl text-slate-950 tracking-tight leading-[1.05]">
            Real Taste of <span className="text-brand-orange">Mustang Spices</span> in Kathmandu.
          </h1>

          <p className="text-slate-500 text-sm sm:text-base leading-relaxed max-w-xl">
            Freshly peeled hand-cut tornado fries, double-cooked signature potato chips, juicy thick gourmet burgers, and stone-baked pizza crusts. Hand-seasoned using Himalayan mountain seasonings, made fresh upon order in Ektabasti, Kathmandu.
          </p>

          <div className="bg-brand-red/5 border border-brand-red/10 p-4 rounded-2xl flex items-start space-x-3 text-brand-red max-w-lg">
            <span className="text-lg">🍗</span>
            <p className="text-xs leading-relaxed">
              <strong className="font-bold block">Spit Roast Chicken Advance Booking</strong>
              Our special oven-grilled full spicy chicken requires <strong>4 hours</strong> spit roasting advance booking. Check it out on the menu!
            </p>
          </div>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              onClick={onNavigateToMenu}
              className="bg-brand-orange hover:bg-brand-orange/95 text-white font-bold text-xs uppercase tracking-wider px-6 py-4 rounded-xl transition cursor-pointer flex items-center space-x-2 shadow-md hover:shadow-lg shadow-brand-orange/15"
            >
              <span>Explore Full Menu</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => scrollToSection('introduction')}
              className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs uppercase tracking-wider px-6 py-4 rounded-xl transition cursor-pointer flex items-center space-x-1"
            >
              <span>Our Story</span>
            </button>
          </div>
        </div>

        {/* Live Hours Widget Row */}
        <div className="lg:col-span-5 w-full">
          <WorkingHoursWidget />
        </div>
      </section>

      {/* 2. INTRODUCTION SECTION */}
      <section id="introduction" className="space-y-12 scroll-mt-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center space-x-1.5 text-xs font-bold uppercase tracking-widest text-brand-orange bg-brand-orange/10 px-3 py-1.5 rounded-full">
              <Compass className="w-3.5 h-3.5" />
              <span>Introduction & Heritage</span>
            </span>
            <h2 className="text-3xl md:text-4xl font-display font-bold tracking-tight text-slate-950">
              Juicy Burgers, Crispy Fries & Bold Mustang Flavors
            </h2>
            <p className="text-slate-600 leading-relaxed text-sm sm:text-base">
              Founded with a passion for elevated fast-casual dining, <strong className="text-brand-orange">Mustang Fries & Burger</strong> has quickly become a local favorite in the heart of Ektabasti / Mandikhatar, Kathmandu. We noticed standard fast foods often compromise on freshness, so we set out to build a kitchen that does things the right way.
            </p>
            <p className="text-slate-600 leading-relaxed text-sm sm:text-base">
              Every burger patty we grill is carefully seasoned. Our stone-baked pizzas are built with hand-stretched dough and real mozzarella cheese. And for our specialty—the loaded fries and chips—we source local premium potatoes, cut them fresh, and double-fry them for that legendary crunch.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-4 pt-2">
              <div className="border-l-4 border-brand-orange pl-4">
                <p className="text-xl sm:text-2xl font-bold font-display text-slate-900">100%</p>
                <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Fresh Local Ingredients</p>
              </div>
              <div className="border-l-4 border-brand-yellow pl-4">
                <p className="text-xl sm:text-2xl font-bold font-display text-slate-900 break-words">Complimentary</p>
                <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold mt-1">Chips side when Dining In</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div className="aspect-square rounded-3xl overflow-hidden shadow-md border border-slate-100">
              <img 
                src="https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&q=80&w=600" 
                alt="Gourmet Cheese Burger being assembled" 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="absolute -bottom-6 -left-6 bg-charcoal-dark text-white p-5 rounded-2xl shadow-lg border border-white/5 max-w-[210px] hidden sm:block">
              <p className="font-display font-bold text-sm text-brand-orange">Spit Roast Grill</p>
              <p className="text-[11px] text-slate-300 mt-1 leading-snug">Order our Oven Grilled Spicy Whole Chicken 4 hours in advance!</p>
            </div>
          </div>
        </div>

        {/* Brand Values Grid */}
        <div className="bg-white p-6 sm:p-10 rounded-3xl border border-slate-100 shadow-xs">
          <div className="text-center max-w-xl mx-auto mb-10 space-y-2">
            <h3 className="text-2xl font-display font-bold text-slate-900">What Makes Us Stand Out</h3>
            <p className="text-sm text-slate-500">From potato peeling to spice grinding, we take no shortcuts.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {brandValues.map((v, idx) => {
              const Icon = v.icon;
              return (
                <div key={idx} className="flex space-x-4 items-start">
                  <div className="p-3 bg-brand-orange/5 rounded-2xl border border-brand-orange/10 text-brand-orange shrink-0">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-display font-semibold text-slate-900 text-sm sm:text-base">{v.title}</h4>
                    <p className="text-slate-500 text-xs sm:text-sm leading-relaxed">{v.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. FEATURED MENU SECTION */}
      <section id="featured-menu" className="space-y-10 scroll-mt-24">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center space-x-1 bg-amber-500/10 border border-amber-500/15 px-3 py-1 rounded-full text-xs font-bold text-amber-700">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Sizzling Hot list</span>
            </span>
            <h2 className="text-3xl font-display font-bold text-slate-900 tracking-tight">Our Featured Menu</h2>
            <p className="text-slate-500 text-sm max-w-xl">
              A curated selection of our highest-rated gourmet burgers, legendary double-fried potato chips, and stone-baked pizza specials.
            </p>
          </div>

          <button
            onClick={onNavigateToMenu}
            className="inline-flex items-center space-x-2 bg-charcoal-dark hover:bg-charcoal-dark/95 text-white font-bold text-xs uppercase tracking-wider px-5 py-3 rounded-xl transition cursor-pointer shadow-xs self-start"
          >
            <span>View Full Menu</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* COMBOS INSET ROW (IF EXISTS) */}
        {featuredCombos.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center space-x-2">
              <TrendingUp className="w-3.5 h-3.5 text-brand-orange" />
              <span>Featured Sharing Combos</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredCombos.map((combo) => (
                <div 
                  key={combo.id}
                  className="bg-white border border-slate-100 rounded-2xl overflow-hidden hover:shadow-md transition duration-250 flex flex-col justify-between"
                >
                  <div>
                    <div className="h-44 relative bg-slate-50 overflow-hidden">
                      <img 
                        src={combo.imageUrl} 
                        alt={combo.name} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <span className="absolute top-3 left-3 bg-brand-orange text-white font-bold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-md">
                        Value Combo Save
                      </span>
                    </div>
                    <div className="p-4 space-y-2">
                      <h4 className="font-display font-bold text-slate-900 text-base">{combo.name}</h4>
                      <p className="text-slate-500 text-xs leading-relaxed line-clamp-2">{combo.description}</p>
                      
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {combo.includedItemNames.map((name, i) => (
                          <span key={i} className="bg-slate-50 border border-slate-200 text-slate-600 text-[10px] font-medium px-2 py-0.5 rounded-md">
                            {name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 pt-0 flex items-center justify-between border-t border-slate-50 mt-4">
                    <div>
                      <span className="text-slate-400 line-through text-xs mr-1.5">Rs. {combo.originalPrice}</span>
                      <span className="text-brand-orange font-bold text-sm">Rs. {combo.comboPrice}</span>
                    </div>
                    <button
                      onClick={onNavigateToMenu}
                      className="bg-brand-orange/10 hover:bg-brand-orange text-brand-orange hover:text-white transition text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg"
                    >
                      Customize & Order
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* FEATURED ITEMS GRID */}
        {loadingMenu ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse bg-white border border-slate-100 p-4 rounded-2xl space-y-3 aspect-[4/5]"></div>
            ))}
          </div>
        ) : featuredItems.length === 0 ? (
          <div className="text-center py-10 bg-white border border-dashed border-slate-200 rounded-3xl max-w-md mx-auto">
            <h4 className="font-display font-semibold text-slate-700">No Featured Items Selected</h4>
            <p className="text-xs text-slate-400 mt-1">Please use the admin CMS panel to toggle "Is Featured" or "Is Bestseller" on your menu items!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredItems.map((item) => (
              <div 
                key={item.id}
                className="bg-white border border-slate-100 rounded-2xl overflow-hidden hover:shadow-md transition duration-250 flex flex-col justify-between"
              >
                <div>
                  <div className="h-48 relative bg-slate-50 overflow-hidden">
                    <img 
                      src={item.imageUrl} 
                      alt={item.title} 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    
                    {/* Tags block */}
                    <div className="absolute top-3 left-3 flex flex-col space-y-1">
                      {item.isBestseller && (
                        <span className="bg-brand-yellow text-amber-950 font-bold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-md self-start">
                          🔥 Bestseller
                        </span>
                      )}
                      {item.isFeatured && (
                        <span className="bg-slate-900 text-white font-bold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-md self-start">
                          ✨ Chef Special
                        </span>
                      )}
                    </div>

                    <div className="absolute bottom-3 right-3 flex space-x-1">
                      {item.isVeg ? (
                        <span className="bg-emerald-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">VEG</span>
                      ) : (
                        <span className="bg-rose-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">NON-VEG</span>
                      )}
                      {item.isSpicy && (
                        <span className="bg-amber-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                          🌶️ SPICY Lvl {item.spiceLevel}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between">
                      <h4 className="font-display font-bold text-slate-900 text-base">{item.title}</h4>
                    </div>
                    <p className="text-slate-500 text-xs leading-relaxed line-clamp-2">{item.shortDescription}</p>
                    
                    {item.isAdvanceOrder && (
                      <span className="inline-block bg-rose-50 text-rose-700 text-[10px] font-semibold px-2 py-0.5 rounded-md">
                        ⏰ {item.advanceOrderNote || 'Requires Advance Booking'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-4 pt-0 flex items-center justify-between border-t border-slate-50 mt-4">
                  <div>
                    {item.discountPrice !== null ? (
                      <div className="flex flex-col">
                        <span className="text-slate-400 line-through text-[10px] leading-none">Rs. {item.price}</span>
                        <span className="text-brand-orange font-bold text-sm">Rs. {item.discountPrice}</span>
                      </div>
                    ) : (
                      <span className="text-slate-900 font-bold text-sm">Rs. {item.price}</span>
                    )}
                  </div>
                  <button
                    onClick={onNavigateToMenu}
                    className="bg-brand-orange/10 hover:bg-brand-orange text-brand-orange hover:text-white transition text-[10px] font-bold uppercase tracking-wider px-3.5 py-2 rounded-xl"
                  >
                    Customize & Add
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. GALLERY SECTION */}
      <section id="gallery" className="space-y-10 scroll-mt-24">
        <div className="text-center max-w-xl mx-auto space-y-3">
          <span className="inline-flex items-center space-x-1 bg-emerald-500/10 border border-emerald-500/15 px-3 py-1 rounded-full text-xs font-bold text-emerald-700">
            <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
            <span>Our Highlights</span>
          </span>
          <h2 className="text-3xl font-display font-bold text-slate-900 tracking-tight">Our Gallery</h2>
          <p className="text-slate-500 text-sm">
            Check out real photos of our hand-cut potato chips, thick juicy burgers, dynamic customers, and vibrant dining smiles in Mandikhatar.
          </p>
        </div>

        {/* FILTER BAR */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {galleryCategories.map((c) => (
            <button
              key={c.value}
              onClick={() => {
                setGalleryFilter(c.value);
                setLightboxIndex(null);
              }}
              className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-xl border transition-all duration-150 cursor-pointer ${galleryFilter === c.value ? 'bg-charcoal-dark border-charcoal-dark text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* GALLERY MEDIA GRID */}
        {loadingMedia ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="animate-pulse bg-slate-200 rounded-2xl aspect-square"></div>
            ))}
          </div>
        ) : filteredMedia.length === 0 ? (
          <div className="text-center py-10 bg-white border border-dashed border-slate-200 rounded-3xl max-w-sm mx-auto">
            <h4 className="font-display font-semibold text-slate-700">No Photos In Category</h4>
            <p className="text-xs text-slate-400 mt-1">Our team has not uploaded any photos in this category yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {filteredMedia.slice(0, 8).map((m, idx) => (
              <div
                key={m.id}
                onClick={() => setLightboxIndex(idx)}
                className="group relative aspect-square bg-slate-50 border border-slate-100 rounded-2xl overflow-hidden cursor-pointer hover:shadow-md transition-all duration-300"
              >
                <img
                  src={m.imageUrl}
                  alt={m.caption}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                />
                
                {/* Overlay caption */}
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal-dark/95 via-charcoal-dark/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-250 flex flex-col justify-end p-4">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-brand-orange bg-brand-orange/10 border border-brand-orange/15 px-2 py-0.5 rounded-md self-start mb-1.5">
                    {m.category}
                  </span>
                  <p className="font-display font-bold text-xs text-white leading-snug line-clamp-2">
                    {m.caption}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* LIGHTBOX FOR INSTAGRAM */}
        {lightboxIndex !== null && filteredMedia[lightboxIndex] && (
          <div className="fixed inset-0 bg-black/95 z-50 flex flex-col items-center justify-center p-4">
            <button
              onClick={() => setLightboxIndex(null)}
              aria-label="Close image gallery"
              className="absolute top-4 right-4 p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <button
              onClick={handlePrevImage}
              aria-label="Previous image"
              className="absolute left-4 p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <button
              onClick={handleNextImage}
              aria-label="Next image"
              className="absolute right-4 p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>

            <div className="max-w-3xl max-h-[70vh] p-2">
              <img
                src={filteredMedia[lightboxIndex].imageUrl}
                alt={filteredMedia[lightboxIndex].caption}
                className="max-w-full max-h-[65vh] object-contain rounded-lg shadow-2xl"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="text-center max-w-xl mt-4 space-y-1 px-4 text-white">
              <span className="text-xs font-bold uppercase tracking-widest text-brand-orange">
                {filteredMedia[lightboxIndex].category}
              </span>
              <p className="font-display font-semibold text-base">
                {filteredMedia[lightboxIndex].caption}
              </p>
              <p className="text-[10px] text-slate-500 font-medium">
                Image {lightboxIndex + 1} of {filteredMedia.length}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 5. GUEST REVIEWS SECTION */}
      <section id="reviews" className="space-y-10 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center space-x-1 bg-amber-500/10 border border-amber-500/15 px-3 py-1 rounded-full text-xs font-bold text-amber-700">
              <MessageSquare className="w-3.5 h-3.5 text-amber-500" />
              <span>Real Guest Feedback</span>
            </span>
            <h2 className="text-3xl font-display font-bold text-slate-900 tracking-tight">What Our Customers Say</h2>
            <p className="text-slate-500 text-sm">
              Approved reviews and direct dining experiences left by food lovers in Ektabasti.
            </p>
          </div>

          <button
            onClick={() => {
              setShowReviewForm(!showReviewForm);
              setReviewSuccess(false);
              setReviewError('');
            }}
            className="inline-flex items-center space-x-2 bg-brand-orange hover:bg-brand-orange/95 text-white text-xs font-bold uppercase tracking-wider px-5 py-3 rounded-xl transition cursor-pointer shadow-xs self-start"
          >
            <Plus className="w-4 h-4" />
            <span>Write a Review</span>
          </button>
        </div>

        {/* SUCCESS ALERT */}
        {reviewSuccess && (
          <div className="bg-emerald-50 border border-emerald-150 p-4 rounded-xl flex items-start space-x-3 text-emerald-800">
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">Thank you for your feedback!</p>
              <p className="text-xs text-emerald-700 mt-0.5">Your review was submitted successfully. Our administrators will moderate and approve it shortly before it displays on the homepage.</p>
            </div>
          </div>
        )}

        {/* REVIEW FORM COLLAPSE */}
        {showReviewForm && (
          <form onSubmit={handleReviewSubmit} className="bg-white p-6 md:p-8 rounded-2xl border border-slate-100 shadow-md space-y-4 max-w-2xl mx-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-display font-bold text-base text-slate-900">Share Your Dining Experience</h3>
              <button
                type="button"
                onClick={() => setShowReviewForm(false)}
                className="text-xs font-semibold text-slate-400 hover:text-slate-600"
              >
                Cancel
              </button>
            </div>

            {reviewError && (
              <div className="bg-rose-50 border border-rose-100 p-3 rounded-lg flex items-center space-x-2 text-rose-700 text-xs">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{reviewError}</span>
              </div>
            )}

            {/* Stars Input */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Your Rating</label>
              <div className="flex items-center space-x-1">
                {[1, 2, 3, 4, 5].map((starVal) => (
                  <button
                    key={starVal}
                    type="button"
                    onClick={() => setReviewRating(starVal)}
                    onMouseEnter={() => setReviewHoverRating(starVal)}
                    onMouseLeave={() => setReviewHoverRating(null)}
                    className="p-1 focus:outline-none cursor-pointer"
                  >
                    <Star
                      className={`w-6 h-6 transition duration-150 ${(reviewHoverRating !== null ? starVal <= reviewHoverRating : starVal <= reviewRating) ? 'text-brand-yellow fill-brand-yellow scale-110' : 'text-slate-200'}`}
                    />
                  </button>
                ))}
                <span className="text-xs font-semibold text-slate-400 ml-2">
                  {reviewRating === 5 ? 'Excellent!' : reviewRating === 4 ? 'Very Good' : reviewRating === 3 ? 'Good / Average' : reviewRating === 2 ? 'Needs Improvement' : 'Disappointed'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Full Name</label>
                <input
                  type="text"
                  value={reviewName}
                  onChange={(e) => setReviewName(e.target.value)}
                  placeholder="e.g. Samir Thapa"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brand-orange"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Email Address</label>
                <input
                  type="email"
                  value={reviewEmail}
                  onChange={(e) => setReviewEmail(e.target.value)}
                  placeholder="e.g. samir@example.com"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brand-orange"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Your Review Message</label>
              <textarea
                rows={4}
                value={reviewMessage}
                onChange={(e) => setReviewMessage(e.target.value)}
                placeholder="Tell other foodies what you loved! Mention the chips, burgers, or our in-house seasonings..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brand-orange resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={reviewSubmitting}
              className="w-full bg-charcoal-dark text-white font-semibold py-3 rounded-xl hover:bg-charcoal-dark/95 transition disabled:opacity-50 cursor-pointer text-xs uppercase tracking-wider"
            >
              {reviewSubmitting ? 'Submitting review...' : 'Publish My Review'}
            </button>
          </form>
        )}

        {/* REVIEWS GRID SHOWCASE */}
        {loadingReviews ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2].map((i) => (
              <div key={i} className="animate-pulse bg-white border border-slate-100 p-6 rounded-2xl h-40"></div>
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-10 bg-white border border-dashed border-slate-200 rounded-3xl max-w-sm mx-auto">
            <h4 className="font-display font-semibold text-slate-700">No Reviews Yet</h4>
            <p className="text-xs text-slate-400 mt-1">Be the first to review us by clicking the button above!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reviews.slice(0, 4).map((r) => (
              <div
                key={r.id}
                className="bg-white border border-slate-100 p-6 rounded-2xl shadow-xs flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-display font-bold text-slate-950 text-sm leading-none">{r.name}</h4>
                      <span className="text-[10px] text-slate-400 font-medium tracking-wide block mt-1">
                        {new Date(r.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>
                    
                    {/* Stars */}
                    <div className="flex space-x-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${s <= r.rating ? 'text-brand-yellow fill-brand-yellow' : 'text-slate-200'}`}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-slate-600 text-xs sm:text-sm leading-relaxed italic">
                    "{r.message}"
                  </p>
                </div>

                {/* Reply section */}
                {r.adminReply && (
                  <div className="mt-4 pt-4 border-t border-slate-100 bg-brand-orange/5 p-3 rounded-xl border border-brand-orange/10">
                    <p className="text-[10px] font-bold text-brand-orange font-display">Reply from Mustang Fries & Burger:</p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {r.adminReply}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
}
