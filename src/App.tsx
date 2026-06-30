/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, Suspense } from 'react';
import { Flame, Compass, Star, Image as ImageIcon, Utensils, ShieldCheck, Heart, ArrowRight, Home, Mail, Facebook, Instagram, Youtube, Menu, X, MessageCircle } from 'lucide-react';
import { TikTokIcon } from './components/TikTokIcon';
import { WhatsAppIcon } from './components/WhatsAppIcon';
import WorkingHoursWidget from './components/WorkingHoursWidget';
import MenuSection from './components/MenuSection';
import GallerySection from './components/GallerySection';
import ReviewsSection from './components/ReviewsSection';
import AboutSection from './components/AboutSection';
import HomeSection from './components/HomeSection';
import ContactSection from './components/ContactSection';
import { api } from './lib/api';

const AdminPanel = React.lazy(() => import('./components/AdminPanel'));

export default function App() {
  const [viewMode, setViewMode] = useState<'public' | 'admin'>(() => {
    // Persist admin mode in sessionStorage
    return sessionStorage.getItem('admin_view_mode') === 'admin' ? 'admin' : 'public';
  });
  const [activeTab, setActiveTab] = useState<'home' | 'menu' | 'gallery' | 'reviews' | 'about' | 'contact'>('home');
  const [siteSettings, setSiteSettings] = useState<Record<string, string>>({});
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Update sessionStorage when viewMode changes
  useEffect(() => {
    if (viewMode === 'admin') {
      sessionStorage.setItem('admin_view_mode', 'admin');
    } else {
      sessionStorage.removeItem('admin_view_mode');
    }
  }, [viewMode]);

  useEffect(() => {
    api.public.getSettings().then(res => {
      if (res.success && Array.isArray(res.data)) {
        const settingsMap: Record<string, string> = {};
        res.data.forEach((s: any) => {
          settingsMap[s.key] = s.value;
        });
        setSiteSettings(settingsMap);

        // Update SEO metadata dynamically
        const metaTitle = settingsMap['seo_meta_title'] || settingsMap['site_name'] || 'Mustang Fries & Burger';
        document.title = metaTitle;

        // Meta Description
        let metaDescEl = document.querySelector('meta[name="description"]');
        if (!metaDescEl) {
          metaDescEl = document.createElement('meta');
          metaDescEl.setAttribute('name', 'description');
          document.head.appendChild(metaDescEl);
        }
        metaDescEl.setAttribute('content', settingsMap['seo_meta_description'] || '');

        // Meta Keywords
        let metaKeywordsEl = document.querySelector('meta[name="keywords"]');
        if (!metaKeywordsEl) {
          metaKeywordsEl = document.createElement('meta');
          metaKeywordsEl.setAttribute('name', 'keywords');
          document.head.appendChild(metaKeywordsEl);
        }
        metaKeywordsEl.setAttribute('content', settingsMap['seo_meta_keywords'] || '');

        // OG OpenGraph Title
        let ogTitleEl = document.querySelector('meta[property="og:title"]');
        if (!ogTitleEl) {
          ogTitleEl = document.createElement('meta');
          ogTitleEl.setAttribute('property', 'og:title');
          document.head.appendChild(ogTitleEl);
        }
        ogTitleEl.setAttribute('content', metaTitle);

        // OG OpenGraph Description
        let ogDescEl = document.querySelector('meta[property="og:description"]');
        if (!ogDescEl) {
          ogDescEl = document.createElement('meta');
          ogDescEl.setAttribute('property', 'og:description');
          document.head.appendChild(ogDescEl);
        }
        ogDescEl.setAttribute('content', settingsMap['seo_meta_description'] || '');

        // OG OpenGraph Image (Feature Image)
        let ogImageEl = document.querySelector('meta[property="og:image"]');
        if (!ogImageEl) {
          ogImageEl = document.createElement('meta');
          ogImageEl.setAttribute('property', 'og:image');
          document.head.appendChild(ogImageEl);
        }
        ogImageEl.setAttribute('content', settingsMap['seo_feature_image'] || '');
      }
    }).catch(err => console.error('Error fetching settings:', err));
  }, [viewMode]); // Refetch settings when returning to public view

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isMobileMenuOpen]);

  const navigateToSection = (tabId: 'home' | 'menu' | 'gallery' | 'reviews' | 'about' | 'contact') => {
    setIsMobileMenuOpen(false);
    if (tabId === 'menu') {
      setActiveTab('menu');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (tabId === 'contact') {
      setActiveTab('contact');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (tabId === 'home') {
      setActiveTab('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setActiveTab(tabId);
      const targetId = tabId === 'about' ? 'introduction' : tabId;
      setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 150);
    }
  };

  if (viewMode === 'admin') {
    return (
      <div className="relative">
        {/* Floating Return Button */}
        <div className="fixed bottom-6 right-6 z-50 no-print">
          <button
            onClick={() => {
              sessionStorage.removeItem('admin_view_mode');
              setViewMode('public');
            }}
            aria-label="Exit Admin mode"
            className="flex items-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider px-5 py-3 rounded-xl shadow-2xl border border-white/10 transition cursor-pointer"
          >
            <span>← Exit Admin & View Site</span>
          </button>
        </div>
        
        {/* Administration console */}
        <Suspense fallback={<div className="flex items-center justify-center min-h-screen bg-slate-50"><div className="animate-spin w-8 h-8 border-4 border-brand-orange border-t-transparent rounded-full"></div></div>}>
          <AdminPanel />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-offwhite flex flex-col selection:bg-brand-orange selection:text-white">
      
      {/* 1. STICKY BRAND HEADER */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          
          {/* Logo Brand Brand */}
          <button 
            onClick={() => navigateToSection('home')}
            className="flex items-center space-x-2.5 cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange rounded-xl p-1 -ml-1 transition hover:opacity-80"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-red to-brand-orange flex items-center justify-center shadow-md shadow-brand-orange/10 overflow-hidden">
              {siteSettings['site_logo'] && (siteSettings['site_logo'].startsWith('/') || siteSettings['site_logo'].startsWith('http')) ? (
                <img
                  src={siteSettings['site_logo']}
                  alt="Logo"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xl">{siteSettings['site_logo'] || '🍟'}</span>
              )}
            </div>
            <div>
              <span className="font-display font-bold text-base text-slate-950 uppercase tracking-tight block">
                {siteSettings['site_name'] ? siteSettings['site_name'].split(' ')[0] : 'Mustang'}
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block leading-none">
                {siteSettings['site_name'] ? siteSettings['site_name'].split(' ').slice(1).join(' ') : 'Fries & Burger'}
              </span>
            </div>
          </button>

          {/* Sidenavigation tabs */}
          <nav className="hidden md:flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
            {[
              { id: 'home', label: 'Home', icon: Home },
              { id: 'menu', label: 'Full Menu', icon: Utensils },
              { id: 'about', label: 'Our Story', icon: Heart },
              { id: 'gallery', label: 'Food Gallery', icon: ImageIcon },
              { id: 'reviews', label: 'Guest Reviews', icon: Star },
              { id: 'contact', label: 'Contact Us', icon: Mail }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => navigateToSection(tab.id as any)}
                  aria-label={tab.label}
                  aria-current={activeTab === tab.id ? 'page' : undefined}
                  className={`flex items-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer ${activeTab === tab.id ? 'bg-white text-brand-orange shadow-xs' : 'text-slate-500 hover:text-slate-950'}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Secure Admin Switching / Mobile Toggle */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMobileMenuOpen}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
            {/* Admin access button removed */}
          </div>
        </div>

        {/* MOBILE OVERLAY MENU */}
        {isMobileMenuOpen && (
          <div className="md:hidden absolute top-[100%] left-0 w-full h-[calc(100vh-80px)] bg-white/95 backdrop-blur-xl border-t border-slate-100 flex flex-col items-center justify-center space-y-6 z-50 overflow-y-auto pb-20">
            {[
              { id: 'home', label: 'Home', icon: Home },
              { id: 'menu', label: 'Full Menu', icon: Utensils },
              { id: 'about', label: 'Our Story', icon: Heart },
              { id: 'gallery', label: 'Food Gallery', icon: ImageIcon },
              { id: 'reviews', label: 'Guest Reviews', icon: Star },
              { id: 'contact', label: 'Contact Us', icon: Mail }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => navigateToSection(tab.id as any)}
                  aria-label={tab.label}
                  aria-current={activeTab === tab.id ? 'page' : undefined}
                  className={`flex items-center space-x-4 px-6 py-4 rounded-2xl w-11/12 max-w-sm mx-auto text-lg font-bold uppercase tracking-wider transition cursor-pointer ${activeTab === tab.id ? 'bg-brand-orange text-white shadow-lg shadow-brand-orange/20' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  <Icon className="w-6 h-6" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* 2. PUBLIC SITE CORE LAYOUT */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12 w-full">

        {/* CORE RENDERED CHUNKS SWITCHER */}
        <section className="min-h-[450px]">
          {activeTab === 'menu' ? (
            <MenuSection />
          ) : activeTab === 'contact' ? (
            <ContactSection />
          ) : (
            <HomeSection onNavigateToMenu={() => navigateToSection('menu')} />
          )}
        </section>

      </main>

      {/* 3. COHESIVE FOOTER BRANDING */}
      <footer className="bg-charcoal-dark border-t border-white/5 text-slate-400 pt-12 pb-6 mt-12 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-white/5 text-sm">
          
          {/* Left Block info */}
          <div className="space-y-4 text-left">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-brand-orange flex items-center justify-center overflow-hidden">
                {siteSettings['site_logo'] && (siteSettings['site_logo'].startsWith('/') || siteSettings['site_logo'].startsWith('http')) ? (
                  <img
                    src={siteSettings['site_logo']}
                    alt="Logo"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-sm">{siteSettings['site_logo'] || '🍟'}</span>
                )}
              </div>
              <span className="font-display font-bold text-white uppercase tracking-tight">
                {siteSettings['site_name'] || 'Mustang Fries & Burger'}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
              {siteSettings['seo_meta_description'] || 'Hand-cooking the crispest double-fried potato chips, seasoned burger buns, spit roast grill chickens, and stone-baked pizza crusts with love.'}
            </p>
          </div>

          {/* Middle Contact address details */}
          <div className="space-y-3 text-left">
            <h4 className="font-display font-bold text-xs uppercase text-slate-200 tracking-wider">Kitchen Location</h4>
            <div className="flex flex-col space-y-2">
              <a 
                href={siteSettings['google_maps_link'] || 'https://maps.app.goo.gl/arn95CPhnQxxASUy7'}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-slate-400 hover:text-brand-orange transition-colors flex items-start space-x-1.5"
              >
                <span>📍</span>
                <span className="hover:underline leading-relaxed">{siteSettings['restaurant_address'] || 'Ektabasti, Mandikhatar, Kathmandu, Nepal'}</span>
              </a>
              <a 
                href={`tel:${(siteSettings['contact_phone'] || '+977 9808089844').replace(/\s+/g, '')}`}
                className="text-xs text-slate-400 hover:text-brand-orange transition-colors flex items-start space-x-1.5"
              >
                <span>📞</span>
                <span className="hover:underline">Phone: {siteSettings['contact_phone'] || '+977 9808089844'}</span>
              </a>
              <a 
                href={`https://wa.me/${(siteSettings['whatsapp_number'] || '+9779808089844').replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-slate-400 hover:text-emerald-400 transition-colors flex items-start space-x-1.5"
              >
                <span className="text-sm leading-none">💬</span>
                <span className="hover:underline font-bold text-emerald-400">WhatsApp: {siteSettings['whatsapp_number'] || '+9779808089844'}</span>
              </a>
              <a 
                href={`mailto:${siteSettings['contact_email'] || 'mustangfriesburger@gmail.com'}`}
                className="text-xs text-slate-400 hover:text-brand-orange transition-colors flex items-start space-x-1.5"
              >
                <span>✉️</span>
                <span className="hover:underline">Email: {siteSettings['contact_email'] || 'mustangfriesburger@gmail.com'}</span>
              </a>
            </div>
          </div>

          {/* Right quick list */}
          <div className="space-y-3 text-left">
            <h4 className="font-display font-bold text-xs uppercase text-slate-200 tracking-wider">Our Slogan</h4>
            <p className="text-xs leading-relaxed italic text-brand-yellow">
              "We take potato peeling and spice grinding seriously, so your fast food tastes like home cooking."
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {siteSettings['social_facebook'] && (
                <a
                  href={siteSettings['social_facebook']}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-1.5 text-xs bg-white/5 hover:bg-brand-orange hover:text-white text-slate-300 px-2.5 py-1.5 rounded-lg font-semibold transition"
                >
                  <Facebook className="w-3.5 h-3.5" />
                  <span>Facebook</span>
                </a>
              )}
              {siteSettings['social_instagram'] && (
                <a
                  href={siteSettings['social_instagram']}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-1.5 text-xs bg-white/5 hover:bg-brand-orange hover:text-white text-slate-300 px-2.5 py-1.5 rounded-lg font-semibold transition"
                >
                  <Instagram className="w-3.5 h-3.5" />
                  <span>Instagram</span>
                </a>
              )}
              {siteSettings['social_tiktok'] && (
                <a
                  href={siteSettings['social_tiktok']}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-1.5 text-xs bg-white/5 hover:bg-brand-orange hover:text-white text-slate-300 px-2.5 py-1.5 rounded-lg font-semibold transition"
                >
                  <TikTokIcon className="w-3.5 h-3.5" />
                  <span>TikTok</span>
                </a>
              )}
              {siteSettings['social_youtube'] && (
                <a
                  href={siteSettings['social_youtube']}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-1.5 text-xs bg-white/5 hover:bg-brand-orange hover:text-white text-slate-300 px-2.5 py-1.5 rounded-lg font-semibold transition"
                >
                  <Youtube className="w-3.5 h-3.5" />
                  <span>YouTube</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Legal copyright footer */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500">
          <p>© 2026 Mustang Fries & Burger Portal. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 mt-3 sm:mt-0 font-medium">
            <button onClick={() => setViewMode('admin')} className="hover:text-white transition">Staff Admin Login</button>
            <span className="hidden sm:inline">•</span>
            <span>Ektabasti Community Kitchen</span>
            <span className="hidden sm:inline">•</span>
            <a
              href="https://ssblucky7.dev/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-brand-orange transition"
            >
              Developed by S.S.B Lucky 7
            </a>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Bubble */}
      <a
        href={`https://wa.me/${(siteSettings['whatsapp_number'] || '+9779808089844').replace(/[^0-9]/g, '')}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
        className="fixed bottom-6 right-6 z-50 bg-[#25D366] hover:bg-[#20bd5a] text-white p-4 rounded-full shadow-2xl transition-transform hover:scale-110 flex items-center justify-center animate-in zoom-in slide-in-from-bottom-6 duration-300 group"
      >
        <WhatsAppIcon className="w-8 h-8" />
        <span className="absolute right-full mr-4 bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded-xl whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl">
          Chat with us
        </span>
      </a>

    </div>
  );
}
