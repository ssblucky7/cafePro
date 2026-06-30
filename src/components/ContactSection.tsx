/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Mail, Phone, MapPin, Send, MessageSquare, AlertCircle, CheckCircle, Info, Facebook, Instagram, Youtube, Share2 } from 'lucide-react';
import { TikTokIcon } from './TikTokIcon';
import { APIProvider, Map, AdvancedMarker, Pin } from '@vis.gl/react-google-maps';
import { api } from '../lib/api';

// Retrieve Google Maps API key from multiple environment fallbacks
const API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  '';

const hasValidKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY';

export default function ContactSection() {
  const [siteSettings, setSiteSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [resolvedEmbedUrl, setResolvedEmbedUrl] = useState<string>('');

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.public.getSettings()
      .then(res => {
        if (res.success && Array.isArray(res.data)) {
          const settingsMap: Record<string, string> = {};
          res.data.forEach((s: any) => {
            settingsMap[s.key] = s.value;
          });
          setSiteSettings(settingsMap);
        }
      })
      .catch(err => console.error('Error loading contact settings:', err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const link = siteSettings['google_maps_link']?.trim() || '';
    if (!link) {
      setResolvedEmbedUrl('');
      return;
    }

    if (link.includes('maps.app.goo.gl') || link.includes('goo.gl/maps')) {
      fetch(`/api/resolve-map-link?url=${encodeURIComponent(link)}`)
        .then(res => res.json())
        .then(data => {
          if (data.success && data.resolvedUrl) {
            setResolvedEmbedUrl(data.resolvedUrl);
          } else {
            setResolvedEmbedUrl(link);
          }
        })
        .catch(err => {
          console.error('Error resolving map short URL:', err);
          setResolvedEmbedUrl(link);
        });
    } else {
      setResolvedEmbedUrl(link);
    }
  }, [siteSettings]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Name, email, and message are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.public.submitContact({
        name,
        email,
        phone,
        subject,
        message
      });

      if (res.success) {
        setSuccess(true);
        setName('');
        setEmail('');
        setPhone('');
        setSubject('');
        setMessage('');
      } else {
        setError(res.message || 'Failed to send inquiry.');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred while sending your message.');
    } finally {
      setSubmitting(false);
    }
  };

  // Coordinates resolution: settings first, then default Ektabasti Mandikhatar coordinates
  const lat = parseFloat(siteSettings['map_latitude'] || '27.7348');
  const lng = parseFloat(siteSettings['map_longitude'] || '85.3582');
  const zoom = parseInt(siteSettings['map_zoom'] || '15', 10);

  const address = siteSettings['restaurant_address'] || 'Ektabasti, Mandikhatar, Kathmandu, Nepal';
  const phoneVal = siteSettings['contact_phone'] || '+977 9808089844';
  const emailVal = siteSettings['contact_email'] || 'mustangfriesburger@gmail.com';
  const whatsappVal = siteSettings['whatsapp_number'] || '+9779808089844';

  const getMapEmbedUrl = () => {
    const link = (resolvedEmbedUrl || siteSettings['google_maps_link'] || '').trim();
    if (!link) {
      return `https://maps.google.com/maps?q=${encodeURIComponent(address)}&t=&z=${zoom}&ie=UTF8&iwloc=&output=embed`;
    }

    // If the user pasted a full iframe embed code, extract the src URL
    if (link.includes('<iframe') && link.includes('src=')) {
      const match = link.match(/src="([^"]+)"/);
      if (match && match[1]) {
        return match[1];
      }
    }

    // If the URL contains a CID, embed it directly using maps?cid=...&output=embed
    if (link.includes('cid=')) {
      try {
        const urlObj = new URL(link);
        const cid = urlObj.searchParams.get('cid');
        if (cid) {
          return `https://maps.google.com/maps?cid=${cid}&output=embed`;
        }
      } catch (e) {
        const match = link.match(/cid=([^&]+)/);
        if (match && match[1]) {
          return `https://maps.google.com/maps?cid=${match[1]}&output=embed`;
        }
      }
    }

    // If the resolved URL contains a place name like /maps/place/Place+Name/
    if (link.includes('/maps/place/')) {
      try {
        const parts = link.split('/maps/place/');
        if (parts.length > 1) {
          const placePart = parts[1].split('/')[0];
          if (placePart) {
            const decodedPlace = decodeURIComponent(placePart.replace(/\+/g, ' '));
            return `https://maps.google.com/maps?q=${encodeURIComponent(decodedPlace)}&t=&z=${zoom}&ie=UTF8&iwloc=&output=embed`;
          }
        }
      } catch (e) {
        console.error('Error parsing place name from Google Maps link:', e);
      }
    }

    // If the resolved URL contains coordinates like @27.7335607,85.3479901
    const coordMatch = link.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (coordMatch && coordMatch[1] && coordMatch[2]) {
      const latVal = coordMatch[1];
      const lngVal = coordMatch[2];
      return `https://maps.google.com/maps?q=${latVal},${lngVal}&t=&z=${zoom}&ie=UTF8&iwloc=&output=embed`;
    }

    // If it's already an embed URL, use it directly
    if (link.includes('maps/embed') || link.includes('output=embed')) {
      return link;
    }

    // Otherwise, encode it as a query parameter in the standard embed template
    return `https://maps.google.com/maps?q=${encodeURIComponent(link)}&t=&z=${zoom}&ie=UTF8&iwloc=&output=embed`;
  };

  return (
    <div className="space-y-12 animate-fade-in py-4 text-left">
      {/* Title & Introduction Banner */}
      <div className="bg-white border border-slate-100 p-8 sm:p-10 rounded-[32px] shadow-xs text-center space-y-4 max-w-4xl mx-auto">
        <span className="inline-flex items-center space-x-1.5 text-xs font-bold uppercase tracking-widest text-brand-orange bg-brand-orange/10 px-3 py-1.5 rounded-full">
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Get in Touch</span>
        </span>
        <h1 className="font-display font-black text-3xl sm:text-4xl text-slate-950 tracking-tight">
          Contact Us & Location Map
        </h1>
        <p className="text-slate-500 text-sm max-w-xl mx-auto leading-relaxed">
          Have any questions about catering, advance spit-roast chicken bookings, or special diets? Pop us a message or visit our community kitchen in Mandikhatar!
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Side: Contact details & Contact Form */}
        <div className="lg:col-span-6 space-y-6">
          {/* Contact Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <a 
              href={siteSettings['google_maps_link'] || 'https://maps.app.goo.gl/arn95CPhnQxxASUy7'}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white border border-slate-100 p-5 rounded-2xl flex flex-col items-start space-y-2 hover:border-brand-orange hover:shadow-md transition-all duration-300 cursor-pointer text-left group"
            >
              <div className="p-2.5 bg-brand-orange/5 text-brand-orange rounded-xl border border-brand-orange/10 group-hover:bg-brand-orange group-hover:text-white transition-colors duration-300">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-display font-bold text-xs uppercase text-slate-400 tracking-wider">Our Address</h4>
                <p className="text-slate-800 text-xs font-semibold mt-1 leading-normal group-hover:text-brand-orange transition-colors">
                  {address}
                </p>
                <span className="text-[9px] font-bold uppercase tracking-wider text-brand-orange/70 mt-1 block group-hover:underline">View on Map →</span>
              </div>
            </a>

            <div className="bg-white border border-slate-100 p-5 rounded-2xl flex flex-col items-start space-y-2 hover:border-emerald-500 hover:shadow-md transition-all duration-300">
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
                <Phone className="w-5 h-5" />
              </div>
              <div className="w-full space-y-1">
                <h4 className="font-display font-bold text-xs uppercase text-slate-400 tracking-wider">Phone / WhatsApp</h4>
                <div className="space-y-1.5 pt-1">
                  <a
                    href={`tel:${phoneVal.replace(/\s+/g, '')}`}
                    className="block text-slate-800 hover:text-brand-orange text-xs font-semibold transition font-mono hover:underline"
                  >
                    📞 {phoneVal}
                  </a>
                  {whatsappVal && (
                    <a
                      href={`https://wa.me/${whatsappVal.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center space-x-1.5 text-emerald-600 hover:text-emerald-700 text-xs font-bold transition-colors hover:underline"
                    >
                      <span className="text-sm">💬</span>
                      <span>WhatsApp Chat</span>
                    </a>
                  )}
                </div>
              </div>
            </div>

            <a
              href={`mailto:${emailVal}`}
              className="bg-white border border-slate-100 p-5 rounded-2xl flex flex-col items-start space-y-2 hover:border-indigo-600 hover:shadow-md transition-all duration-300 cursor-pointer text-left group w-full"
            >
              <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100 group-hover:bg-indigo-600 group-hover:text-white transition-colors duration-300">
                <Mail className="w-5 h-5" />
              </div>
              <div className="w-full overflow-hidden">
                <h4 className="font-display font-bold text-xs uppercase text-slate-400 tracking-wider">Email Inquiry</h4>
                <p className="text-slate-800 text-xs font-semibold mt-1 leading-normal group-hover:text-indigo-600 transition-colors break-all">
                  {emailVal}
                </p>
                <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-500 mt-1 block group-hover:underline">Send Email →</span>
              </div>
            </a>
          </div>

          {/* Contact Inquiry Form */}
          <form onSubmit={handleFormSubmit} className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-xs space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900 pb-3 border-b border-slate-50">
              Send an Inquiry Message
            </h3>

            {error && (
              <div className="bg-rose-50 border border-rose-100 p-3 rounded-xl flex items-center space-x-2 text-rose-700 text-xs">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="bg-emerald-50 border border-emerald-150 p-4 rounded-xl flex items-start space-x-3 text-emerald-800">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm">Message Sent Successfully!</p>
                  <p className="text-xs text-emerald-700 mt-0.5">
                    We have securely registered your inquiry. Our staff will respond to you shortly!
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Your Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Samir Thapa"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none transition"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. samir@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Phone Number (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. 9808089844"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none transition"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Subject Inquiry</label>
                <input
                  type="text"
                  placeholder="e.g. Catering Request"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none transition"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Your Message *</label>
              <textarea
                rows={4}
                required
                placeholder="What would you like to know or share with us?"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-brand-orange rounded-xl px-4 py-2.5 text-sm focus:outline-none transition resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-slate-950 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider py-3.5 rounded-xl transition flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer shadow-xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Submitting message...' : 'Send Message Inquiry'}</span>
            </button>
          </form>
        </div>

        {/* Right Side: Map Container */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-xs">
            <h3 className="font-display font-bold text-slate-900 text-sm mb-3 flex items-center space-x-1.5 px-1">
              <span>📍 Ektabasti Community Kitchen Location Map</span>
            </h3>

            {/* MAP COMPONENT FRAME OR INSTRUCTION SPLASH */}
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 aspect-video sm:aspect-square w-full" style={{ height: '450px' }}>
              {hasValidKey ? (
                <APIProvider apiKey={API_KEY} version="weekly">
                  <Map
                    defaultCenter={{ lat, lng }}
                    defaultZoom={zoom}
                    mapId="DEMO_MAP_ID"
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    style={{ width: '100%', height: '100%' }}
                  >
                    <AdvancedMarker position={{ lat, lng }} title="Mustang Fries & Burger">
                      <Pin background="#ea580c" glyphColor="#fff" borderColor="#9a3412" />
                    </AdvancedMarker>
                  </Map>
                </APIProvider>
              ) : (
                <div className="w-full h-full">
                  <iframe
                    src={getMapEmbedUrl()}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen={true}
                    loading="lazy"
                    title="Ektabasti Community Kitchen Location Map"
                    className="w-full h-full"
                  ></iframe>
                </div>
              )}
            </div>
          </div>

          {/* Social Profiles Connection Card */}
          {(siteSettings['social_facebook'] || siteSettings['social_instagram'] || siteSettings['social_tiktok'] || siteSettings['social_youtube']) && (
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs space-y-3">
              <h4 className="font-display font-black text-sm text-slate-950 flex items-center space-x-1.5 px-1 pb-2 border-b border-slate-100">
                <Share2 className="w-4 h-4 text-brand-orange" />
                <span>Follow Us on Social Media</span>
              </h4>
              <div className="grid grid-cols-2 gap-3 pt-1">
                {siteSettings['social_facebook'] && (
                  <a
                    href={siteSettings['social_facebook']}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-2.5 text-xs bg-slate-50 hover:bg-blue-50 border border-slate-100 hover:border-blue-200 text-slate-700 hover:text-blue-700 p-3 rounded-xl font-bold transition"
                  >
                    <Facebook className="w-4.5 h-4.5 text-blue-600" />
                    <span>Facebook</span>
                  </a>
                )}
                {siteSettings['social_instagram'] && (
                  <a
                    href={siteSettings['social_instagram']}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-2.5 text-xs bg-slate-50 hover:bg-pink-50 border border-slate-100 hover:border-pink-200 text-slate-700 hover:text-pink-700 p-3 rounded-xl font-bold transition"
                  >
                    <Instagram className="w-4.5 h-4.5 text-pink-600" />
                    <span>Instagram</span>
                  </a>
                )}
                {siteSettings['social_tiktok'] && (
                  <a
                    href={siteSettings['social_tiktok']}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-2.5 text-xs bg-slate-50 hover:bg-slate-100 border border-slate-100 hover:border-slate-300 text-slate-700 hover:text-slate-950 p-3 rounded-xl font-bold transition"
                  >
                    <TikTokIcon className="w-4.5 h-4.5" />
                    <span>TikTok</span>
                  </a>
                )}
                {siteSettings['social_youtube'] && (
                  <a
                    href={siteSettings['social_youtube']}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-2.5 text-xs bg-slate-50 hover:bg-red-50 border border-slate-100 hover:border-red-200 text-slate-700 hover:text-red-700 p-3 rounded-xl font-bold transition"
                  >
                    <Youtube className="w-4.5 h-4.5 text-red-600" />
                    <span>YouTube</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Slogan details and directions card */}
          <div className="bg-slate-900 text-slate-200 p-6 rounded-3xl border border-white/5 flex items-start space-x-4">
            <div className="p-3 bg-white/5 rounded-2xl border border-white/5 text-brand-yellow shrink-0">
              📍
            </div>
            <div className="space-y-1">
              <h4 className="font-display font-bold text-white text-sm">Getting Here / Delivery Range</h4>
              <p className="text-slate-400 text-xs leading-relaxed">
                Our kitchen is located right in the Ektabasti / Mandikhatar community. We provide hot delivery via WhatsApp to Mandikhatar, Kapan, Chabahil, Sukedhara, and Budhanilkantha areas! Rs. 100 flat delivery charge applies.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
