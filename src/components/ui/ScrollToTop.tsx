'use client';
import { useState, useEffect } from 'react';
import { ChevronUp } from 'lucide-react';
import { useOnProductPage } from './WhatsAppFloat';

export default function ScrollToTop() {
  const [visible, setVisible] = useState(false);
  const offset = useOnProductPage() ? 'max-md:bottom-24' : '';

  useEffect(() => {
    // Only while scrolling back up: that is when it's wanted, and otherwise it covers prices on phones
    let last = window.scrollY;
    const handler = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setVisible(y > 800 && y < last);
      last = y;
    };
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className={`fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-line bg-raised text-ink shadow-float transition-[opacity,translate,visibility,border-color] duration-300 hover:border-accent/60 ${offset} ${visible ? 'translate-y-0 opacity-100' : 'invisible translate-y-10 opacity-0'}`}
      aria-label="العودة لأعلى"
    >
      {/* How far down the page you are; drawn by scroll in CSS */}
      <svg viewBox="0 0 48 48" className="absolute -inset-px -rotate-90" aria-hidden="true">
        <circle className="scroll-ring" cx="24" cy="24" r="23" fill="none" stroke="var(--accent)" strokeWidth="2" pathLength={1} strokeDasharray={1} strokeDashoffset={1} />
      </svg>
      <ChevronUp size={22} aria-hidden="true" />
    </button>
  );
}
