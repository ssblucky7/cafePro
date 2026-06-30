/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Image, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../lib/api';
import { GalleryMedia } from '../types';

export default function GallerySection() {
  const [media, setMedia] = useState<GalleryMedia[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<'ALL' | GalleryMedia['category']>('ALL');
  
  // Lightbox States
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    api.public.getGallery()
      .then(res => {
        if (res.success) {
          setMedia(res.data);
        }
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const categories: { label: string; value: 'ALL' | GalleryMedia['category'] }[] = [
    { label: 'All Photos', value: 'ALL' },
    { label: 'Our Food', value: 'FOOD' },
    { label: 'Restaurant / Dining', value: 'RESTAURANT' },
    { label: 'Customers & Smiles', value: 'CUSTOMERS' },
    { label: 'Events & Parties', value: 'EVENTS' },
    { label: 'Special Offers', value: 'OFFERS' }
  ];

  const filteredMedia = activeFilter === 'ALL' 
    ? media 
    : media.filter(m => m.category === activeFilter);

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (lightboxIndex === null) return;
    setLightboxIndex(prev => (prev !== null && prev > 0) ? prev - 1 : filteredMedia.length - 1);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (lightboxIndex === null) return;
    setLightboxIndex(prev => (prev !== null && prev < filteredMedia.length - 1) ? prev + 1 : 0);
  };

  return (
    <div className="space-y-8 py-4">
      <div className="text-center max-w-lg mx-auto space-y-2">
        <h2 className="text-3xl font-display font-bold text-slate-900 tracking-tight">Our Food Gallery</h2>
        <p className="text-slate-500 text-sm">A visual feast of our juicy handcrafted burgers, loaded crispy fries, and stone-baked pizza crusts.</p>
      </div>

      {/* FILTER TABS */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {categories.map((c) => (
          <button
            key={c.value}
            onClick={() => {
              setActiveFilter(c.value);
              setLightboxIndex(null);
            }}
            className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-xl border transition-all duration-150 cursor-pointer ${activeFilter === c.value ? 'bg-charcoal-dark border-charcoal-dark text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* GRID CONTAINER */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse bg-slate-200 rounded-2xl aspect-square"></div>
          ))}
        </div>
      ) : filteredMedia.length === 0 ? (
        <div className="text-center py-12 bg-white border border-dashed border-slate-200 rounded-3xl max-w-md mx-auto">
          <Image className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display font-semibold text-slate-700">No Media Found</h3>
          <p className="text-xs text-slate-400 mt-1">Check back later as our team uploads delicious food shots!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {filteredMedia.map((m, idx) => (
            <div
              key={m.id}
              onClick={() => setLightboxIndex(idx)}
              className="group relative aspect-square bg-slate-50 border border-slate-100 rounded-2xl overflow-hidden cursor-pointer hover:shadow-lg transition-all duration-300 transform hover:-translate-y-0.5"
            >
              <img
                src={m.imageUrl}
                alt={m.altText || m.caption}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                referrerPolicy="no-referrer"
              />
              
              {/* HOVER CAPTION OVERLAY */}
              <div className="absolute inset-0 bg-gradient-to-t from-charcoal-dark/90 via-charcoal-dark/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-orange bg-brand-orange/10 border border-brand-orange/15 px-2 py-0.5 rounded-md self-start mb-2">
                  {m.category}
                </span>
                <p className="font-display font-bold text-sm text-white leading-snug">
                  {m.caption}
                </p>
                {m.altText && m.altText !== m.caption && (
                  <p className="text-[11px] text-slate-300 mt-0.5 leading-tight line-clamp-1">
                    {m.altText}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* LIGHTBOX SLIDER MODAL */}
      {lightboxIndex !== null && filteredMedia[lightboxIndex] && (
        <div className="fixed inset-0 bg-black/95 z-50 flex flex-col items-center justify-center p-4">
          <button
            onClick={() => setLightboxIndex(null)}
            className="absolute top-4 right-4 p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <button
            onClick={handlePrev}
            className="absolute left-4 p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <button
            onClick={handleNext}
            className="absolute right-4 p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition cursor-pointer"
          >
            <ChevronRight className="w-6 h-6" />
          </button>

          {/* Core lightboxed item */}
          <div className="max-w-4xl max-h-[75vh] p-2 flex items-center justify-center">
            <img
              src={filteredMedia[lightboxIndex].imageUrl}
              alt={filteredMedia[lightboxIndex].altText}
              className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-2xl"
              referrerPolicy="no-referrer"
            />
          </div>

          {/* Lightbox Caption block */}
          <div className="text-center max-w-xl mt-4 space-y-1 px-4">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-orange">
              {filteredMedia[lightboxIndex].category}
            </span>
            <p className="font-display font-semibold text-white text-lg">
              {filteredMedia[lightboxIndex].caption}
            </p>
            {filteredMedia[lightboxIndex].altText && filteredMedia[lightboxIndex].altText !== filteredMedia[lightboxIndex].caption && (
              <p className="text-xs text-slate-400">
                {filteredMedia[lightboxIndex].altText}
              </p>
            )}
            <p className="text-[11px] text-slate-500 font-medium">
              Image {lightboxIndex + 1} of {filteredMedia.length}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
