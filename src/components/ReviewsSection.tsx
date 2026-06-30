/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Star, MessageSquare, Plus, AlertCircle, CheckCircle } from 'lucide-react';
import { api } from '../lib/api';
import { Review } from '../types';

export default function ReviewsSection() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Review form states
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchReviews();
  }, []);

  const fetchReviews = () => {
    api.public.getReviews()
      .then(res => {
        if (res.success) {
          setReviews(res.data);
        }
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitSuccess(false);

    if (!name.trim() || !email.trim() || !message.trim()) {
      setFormError('All fields are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.public.postReview({
        name,
        email,
        rating,
        message
      });

      if (res.success) {
        setSubmitSuccess(true);
        setName('');
        setEmail('');
        setRating(5);
        setMessage('');
        setShowForm(false);
        // Refresh reviews in case there is instant feedback, but usually it requires admin approval
      } else {
        setFormError(res.message || 'Failed to submit review.');
      }
    } catch (err: any) {
      setFormError(err.message || 'An error occurred while submitting.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = (count: number, sizeClass = "w-4 h-4") => {
    return (
      <div className="flex space-x-0.5">
        {[1, 2, 3, 4, 5].map((s) => (
          <Star
            key={s}
            className={`${sizeClass} ${s <= count ? 'text-brand-yellow fill-brand-yellow' : 'text-slate-200'}`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-8 py-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-3xl font-display font-bold text-slate-900 tracking-tight">Customer Reviews</h2>
          <p className="text-slate-500 text-sm">Real reviews and thoughts from our lovely Ektabasti guests.</p>
        </div>

        <button
          onClick={() => {
            setShowForm(!showForm);
            setSubmitSuccess(false);
            setFormError('');
          }}
          className="inline-flex items-center space-x-2 bg-brand-orange hover:bg-brand-orange/95 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition duration-150 cursor-pointer shadow-sm hover:shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>Write a Review</span>
        </button>
      </div>

      {/* SUCCESS ALERTS */}
      {submitSuccess && (
        <div className="bg-emerald-50 border border-emerald-150 p-4 rounded-xl flex items-start space-x-3 text-emerald-800">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Thank you for your feedback!</p>
            <p className="text-sm text-emerald-700 mt-0.5">Your review was submitted successfully. Our administrators will moderate and approve it shortly before it displays on the homepage.</p>
          </div>
        </div>
      )}

      {/* REVIEW SUBMISSION FORM */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-6 md:p-8 rounded-2xl border border-slate-100 shadow-md space-y-4 max-w-2xl">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="font-display font-bold text-lg text-slate-900">Share Your Dining Experience</h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-semibold text-slate-400 hover:text-slate-600"
            >
              Cancel
            </button>
          </div>

          {formError && (
            <div className="bg-rose-50 border border-rose-100 p-3 rounded-lg flex items-center space-x-2 text-rose-700 text-sm">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Stars Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Your Rating</label>
            <div className="flex items-center space-x-1">
              {[1, 2, 3, 4, 5].map((starVal) => (
                <button
                  key={starVal}
                  type="button"
                  onClick={() => setRating(starVal)}
                  onMouseEnter={() => setHoverRating(starVal)}
                  onMouseLeave={() => setHoverRating(null)}
                  className="p-1 focus:outline-none cursor-pointer"
                >
                  <Star
                    className={`w-7 h-7 transition duration-150 ${(hoverRating !== null ? starVal <= hoverRating : starVal <= rating) ? 'text-brand-yellow fill-brand-yellow scale-110' : 'text-slate-200'}`}
                  />
                </button>
              ))}
              <span className="text-xs font-semibold text-slate-400 ml-2">
                {rating === 5 ? 'Excellent!' : rating === 4 ? 'Very Good' : rating === 3 ? 'Good / Average' : rating === 2 ? 'Needs Improvement' : 'Disappointed'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Samir Thapa"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brand-orange"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. samir@example.com"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brand-orange"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Your Review Message</label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell other foodies what you loved! Mention the fries, burgers, or our in-house sauces..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brand-orange resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-charcoal-dark text-white font-semibold py-3 rounded-xl hover:bg-charcoal-dark/95 transition disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Submitting review...' : 'Publish My Review'}
          </button>
        </form>
      )}

      {/* REVIEWS GRID LIST */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="animate-pulse bg-white border border-slate-100 p-6 rounded-2xl space-y-3">
              <div className="flex space-x-2">
                <div className="w-10 h-10 bg-slate-200 rounded-full"></div>
                <div className="space-y-1 w-24">
                  <div className="h-4 bg-slate-200 rounded"></div>
                  <div className="h-3 bg-slate-200 rounded w-16"></div>
                </div>
              </div>
              <div className="h-3 bg-slate-200 rounded w-full"></div>
              <div className="h-3 bg-slate-200 rounded w-3/4"></div>
            </div>
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-12 bg-white border border-dashed border-slate-200 rounded-3xl max-w-lg mx-auto">
          <MessageSquare className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display font-semibold text-slate-700">No Reviews Published Yet</h3>
          <p className="text-sm text-slate-400 mt-1">Be the first to share your thoughts on our food! Click the button above to write a review.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="bg-white border border-slate-100 p-6 rounded-2xl shadow-xs hover:shadow-md transition duration-200 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-display font-bold text-slate-900 leading-none">{r.name}</h4>
                    <span className="text-[10px] text-slate-400 font-medium tracking-wide block mt-1">
                      {new Date(r.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  </div>
                  {renderStars(r.rating)}
                </div>

                <p className="text-slate-600 text-sm leading-relaxed italic">
                  "{r.message}"
                </p>
              </div>

              {/* Admin reply section */}
              {r.adminReply && (
                <div className="mt-4 pt-4 border-t border-slate-100 bg-brand-orange/5 p-3 rounded-xl border border-brand-orange/10">
                  <p className="text-xs font-bold text-brand-orange font-display">Reply from Mustang Fries & Burger:</p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {r.adminReply}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
