'use client';
import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { WhatsAppIcon } from './BrandIcons';
import { whatsappLink, GENERAL_INQUIRY } from '@/lib/contact';

/** Product pages carry their own sticky mobile WhatsApp buy bar. */
export const useOnProductPage = () => /^\/products\/[^/]+/.test(usePathname());

export default function WhatsAppFloat() {
  const [visible, setVisible] = useState(false);
  // pathname is only trusted after mount (see Navbar): the server may not see the real route
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const inAdmin = mounted && pathname.startsWith('/admin');
  // The buy bar already is the WhatsApp action there, so the float would only duplicate it
  const offset = useOnProductPage() ? 'max-md:hidden' : '';

  // On a phone the first screen already carries its own order button and this one sat on top of it,
  // so there it waits for the first scroll. On wider screens the hero leaves room for it.
  useEffect(() => {
    const show = () => setVisible(true);
    if (window.matchMedia('(min-width: 768px)').matches) {
      const t = setTimeout(show, 1500);
      return () => clearTimeout(t);
    }
    const sync = () => setVisible(window.scrollY > window.innerHeight * 0.6);
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    return () => window.removeEventListener('scroll', sync);
  }, [pathname]);

  if (inAdmin) return null;

  return (
    <a
      href={whatsappLink(GENERAL_INQUIRY)}
      target="_blank"
      rel="noopener noreferrer"
      title="تواصل معنا على واتساب"
      aria-label="تواصل معنا على واتساب"
      className={`site-float fixed bottom-6 left-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-green-600 text-white shadow-float transition-[opacity,translate,scale,visibility,background-color] duration-300 hover:scale-105 hover:bg-green-500 ${offset} ${visible ? 'translate-y-0 opacity-100' : 'invisible translate-y-10 opacity-0'}`}
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  );
}
