/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Clock, AlertCircle } from 'lucide-react';
import { api } from '../lib/api';
import { WorkingHour } from '../types';

export default function WorkingHoursWidget() {
  const [hours, setHours] = useState<WorkingHour[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [currentTimeStr, setCurrentTimeStr] = useState('');
  const [todayHours, setTodayHours] = useState<WorkingHour | null>(null);

  useEffect(() => {
    api.public.getWorkingHours()
      .then(res => {
        if (res.success) {
          setHours(res.data);
          calculateStatus(res.data);
        }
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));

    // Update status clock every minute
    const timer = setInterval(() => {
      if (hours.length) calculateStatus(hours);
    }, 30000);

    return () => clearInterval(timer);
  }, [hours.length]);

  const calculateStatus = (workingHoursList: WorkingHour[]) => {
    try {
      // 1. Get exact current time in Kathmandu (UTC + 5:45)
      const now = new Date();
      const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
      const ktmTime = new Date(utc + (3600000 * 5.75));

      const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const ktmDayName = daysOfWeek[ktmTime.getDay()];
      
      const ktmHours = ktmTime.getHours();
      const ktmMinutes = ktmTime.getMinutes();
      const currentDecimalHours = ktmHours + (ktmMinutes / 60);

      // Formatted time string in Kathmandu
      const ampm = ktmHours >= 12 ? 'PM' : 'AM';
      const displayHour = ktmHours % 12 || 12;
      const displayMinutes = ktmMinutes.toString().padStart(2, '0');
      setCurrentTimeStr(`${displayHour}:${displayMinutes} ${ampm} (Kathmandu Time)`);

      // Find matching configuration for today
      const todayConfig = workingHoursList.find(h => h.day.toLowerCase() === ktmDayName.toLowerCase());
      setTodayHours(todayConfig || null);

      if (!todayConfig || todayConfig.isClosed) {
        setIsOpen(false);
        return;
      }

      // Helper to parse "10:30 AM" or "10:00 PM" into decimal hours
      const parseTimeToDecimal = (timeStr: string): number => {
        const clean = timeStr.trim().toUpperCase();
        const [time, modifier] = clean.split(' ');
        if (!time) return 0;
        let [hrs, mins] = time.split(':').map(Number);
        
        if (modifier === 'PM' && hrs !== 12) {
          hrs += 12;
        } else if (modifier === 'AM' && hrs === 12) {
          hrs = 0;
        }
        return hrs + (mins / 60);
      };

      const openDecimal = parseTimeToDecimal(todayConfig.openingTime);
      const closeDecimal = parseTimeToDecimal(todayConfig.closingTime);

      if (currentDecimalHours >= openDecimal && currentDecimalHours < closeDecimal) {
        setIsOpen(true);
      } else {
        setIsOpen(false);
      }
    } catch (e) {
      console.error('Error calculating open status:', e);
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse bg-white p-4 rounded-xl border border-slate-100 flex items-center space-x-3">
        <div className="w-5 h-5 bg-slate-200 rounded-full"></div>
        <div className="h-4 bg-slate-200 rounded w-24"></div>
      </div>
    );
  }

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2 text-slate-800 font-medium">
          <Clock className="w-5 h-5 text-brand-orange" />
          <span className="font-display">Opening Hours</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className={`w-2 h-2 rounded-full ${isOpen ? 'bg-emerald-500 pulse-green' : 'bg-rose-500'}`}></span>
          <span className={`text-xs font-semibold uppercase tracking-wider ${isOpen ? 'text-emerald-600' : 'text-rose-600'}`}>
            {isOpen ? 'Open Now' : 'Closed'}
          </span>
        </div>
      </div>

      <div className="space-y-2 mb-4">
        {hours.map((h) => {
          const isToday = h.day === todayHours?.day;
          return (
            <div
              key={h.id}
              className={`flex items-center justify-between text-sm py-1 px-2 rounded-lg ${isToday ? 'bg-brand-orange/5 font-semibold text-brand-orange border border-brand-orange/10' : 'text-slate-600'}`}
            >
              <span>{h.day}</span>
              <span>{h.isClosed ? 'Closed' : `${h.openingTime} - ${h.closingTime}`}</span>
            </div>
          );
        })}
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-start space-x-2 text-xs text-slate-400">
        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
        <div>
          <p>Current Time: <span className="font-medium text-slate-500">{currentTimeStr}</span></p>
          <p className="mt-1">Visit us at Ektabasti, Kathmandu. Order advance items 4 hours before.</p>
        </div>
      </div>
    </div>
  );
}
