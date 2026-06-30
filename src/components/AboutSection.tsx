/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Flame, Compass, Heart, Award } from 'lucide-react';

export default function AboutSection() {
  const values = [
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
    <div className="space-y-12 py-4">
      {/* Visual Story Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-orange bg-brand-orange/10 px-3 py-1 rounded-full">
            Our Story
          </span>
          <h2 className="text-3xl md:text-4xl font-display font-bold tracking-tight text-slate-950">
            Juicy Burgers, Crispy Fries & Bold Mustang Flavors
          </h2>
          <p className="text-slate-600 leading-relaxed">
            Founded with a passion for elevated fast-casual dining, <strong className="text-brand-orange">Mustang Fries & Burger</strong> has quickly become a local favorite in the heart of Ektabasti / Mandikhatar, Kathmandu. We noticed standard fast foods often compromise on freshness, so we set out to build a kitchen that does things the right way.
          </p>
          <p className="text-slate-600 leading-relaxed">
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
          <div className="aspect-square rounded-3xl overflow-hidden shadow-md">
            <img 
              src="https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&q=80&w=600" 
              alt="Gourmet Cheese Burger being assembled" 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="absolute -bottom-6 -left-6 bg-charcoal-dark text-white p-5 rounded-2xl shadow-lg border border-white/5 max-w-[200px] hidden sm:block">
            <p className="font-display font-bold text-lg text-brand-orange">Advance Spit Roast</p>
            <p className="text-xs text-slate-300 mt-1 leading-snug">Order our Oven Grilled Spicy Whole Chicken 4 hours before!</p>
          </div>
        </div>
      </div>

      {/* Brand Values Grid */}
      <div className="bg-white p-8 md:p-12 rounded-3xl border border-slate-100 shadow-xs">
        <div className="text-center max-w-xl mx-auto mb-10 space-y-2">
          <h3 className="text-2xl font-display font-bold text-slate-900">What Makes Us Stand Out</h3>
          <p className="text-sm text-slate-500">From potato peeling to sauce blending, we take no shortcuts.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {values.map((v, idx) => {
            const Icon = v.icon;
            return (
              <div key={idx} className="flex space-x-4 items-start">
                <div className="p-3 bg-brand-orange/5 rounded-2xl border border-brand-orange/10 text-brand-orange">
                  <Icon className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-display font-semibold text-slate-900">{v.title}</h4>
                  <p className="text-slate-500 text-sm leading-relaxed">{v.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
