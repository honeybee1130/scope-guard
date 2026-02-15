'use client';

import { useState, useEffect } from 'react';

const TRIAL_HOURS = 24;
const PRICE = '$10';
const STRIPE_LINK = 'https://buy.stripe.com/3cI9ASboO2dH1TS6Ir5AQ00'; // Replace per app

interface PaywallProps {
  appName: string;
  children: React.ReactNode;
  bookingUrl?: string;
  stripeLink?: string;
}

export default function Paywall({ appName, children, bookingUrl, stripeLink }: PaywallProps) {
  const [status, setStatus] = useState<'loading' | 'trial' | 'expired' | 'paid'>('loading');
  const [hoursLeft, setHoursLeft] = useState(0);

  useEffect(() => {
    const paid = localStorage.getItem(`${appName}_paid`);
    if (paid === 'true') {
      setStatus('paid');
      return;
    }

    let trialStart = localStorage.getItem(`${appName}_trial_start`);
    if (!trialStart) {
      trialStart = Date.now().toString();
      localStorage.setItem(`${appName}_trial_start`, trialStart);
    }

    const elapsed = Date.now() - parseInt(trialStart);
    const trialMs = TRIAL_HOURS * 60 * 60 * 1000;

    if (elapsed < trialMs) {
      setStatus('trial');
      setHoursLeft(Math.ceil((trialMs - elapsed) / (60 * 60 * 1000)));
    } else {
      setStatus('expired');
    }
  }, [appName]);

  if (status === 'loading') return null;

  if (status === 'expired') {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-gray-900 rounded-2xl p-8 text-center border border-gray-800">
          <div className="text-5xl mb-4">⏰</div>
          <h2 className="text-2xl font-bold text-white mb-2">Free trial ended</h2>
          <p className="text-gray-400 mb-6">
            Your 24-hour free trial of {appName} has expired.
            Keep it forever for just {PRICE}.
          </p>
          <a
            href={stripeLink || STRIPE_LINK}
            className="block w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 px-6 rounded-xl transition-colors mb-4"
          >
            Get lifetime access — {PRICE}
          </a>
          {bookingUrl && (
            <div className="mt-6 pt-6 border-t border-gray-800">
              <p className="text-gray-500 text-sm mb-2">Need something more custom?</p>
              <a
                href={bookingUrl}
                className="text-indigo-400 hover:text-indigo-300 text-sm font-medium transition-colors"
              >
                Book a free call →
              </a>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {status === 'trial' && (
        <div className="fixed top-0 left-0 right-0 bg-indigo-600/90 backdrop-blur-sm text-white text-center py-2 px-4 text-sm z-50">
          <span className="font-medium">Free trial</span> — {hoursLeft}h remaining
          <span className="mx-2">·</span>
          <a href={stripeLink || STRIPE_LINK} className="underline hover:no-underline font-medium">
            Keep it forever for {PRICE}
          </a>
        </div>
      )}
      <div className={status === 'trial' ? 'pt-10' : ''}>
        {children}
      </div>
    </>
  );
}
