'use client';
/**
 * Thin, project-facing wrappers around the ORIGINAL registry components installed
 * with the shadcn CLI into `components/vendor` (Magic UI + Aceternity UI). The vendor
 * files stay untouched so they can be re-pulled; anything project-specific — RTL,
 * design tokens, reduced motion — lives here.
 */
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import { Marquee as VendorMarquee } from '@/components/vendor/marquee';
import { BorderBeam as VendorBorderBeam } from '@/components/vendor/border-beam';
import { NumberTicker as VendorNumberTicker } from '@/components/vendor/number-ticker';
import { Backlight as VendorBacklight } from '@/components/vendor/backlight';
import { cn } from '@/lib/utils';

/** Magic UI marquee. The track runs LTR so its translate maths holds on an RTL page; items stay RTL. */
export function Marquee({ children, className, duration = 40 }: { children: ReactNode; className?: string; duration?: number }) {
  return (
    <VendorMarquee dir="ltr" pauseOnHover className={cn('p-0 [--gap:2.5rem]', className)} style={{ '--duration': `${duration}s` } as React.CSSProperties}>
      <span dir="rtl" className="flex items-center gap-10">{children}</span>
    </VendorMarquee>
  );
}

/** Magic UI border beam, tinted with the store palette and silenced for reduced motion. */
export function BorderBeam({ size = 90, duration = 8, colorFrom = 'var(--accent)', colorTo = 'var(--brand)', delay = 0 }:
  { size?: number; duration?: number; colorFrom?: string; colorTo?: string; delay?: number }) {
  const reduce = useReducedMotion();
  // JS-driven infinite loop: only mount where there is room for it (md+), never for reduced motion.
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  if (reduce || !wide) return null;
  return <VendorBorderBeam size={size} duration={duration} colorFrom={colorFrom} colorTo={colorTo} delay={delay} />;
}

/**
 * Pointer-following glow and lit border, after Magic UI's magic-card. Drawn in CSS (`.spotlight`);
 * the only JS is handing it the pointer position, so a card costs nothing until it is hovered.
 */
export function Spotlight({ children, className, tone = 'accent' }: { children: ReactNode; className?: string; tone?: 'accent' | 'gold' }) {
  return (
    <div className={cn('spotlight h-full', tone === 'gold' && 'spotlight-gold', className)}
      onPointerMove={e => {
        const box = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--x', `${e.clientX - box.left}px`);
        e.currentTarget.style.setProperty('--y', `${e.clientY - box.top}px`);
      }}>
      {children}
    </div>
  );
}

/**
 * Magic UI number ticker. It renders "0" until it is animated, so crawlers and screen readers
 * get the real number from a separate element.
 */
export function NumberTicker({ value, className }: { value: number; className?: string }) {
  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true"><VendorNumberTicker value={value} className={cn('tracking-normal text-inherit dark:text-inherit', className)} /></span>
    </>
  );
}

/** Magic UI backlight: the child glows with its own colours. */
export function Backlight({ children, className, blur = 28 }: { children: ReactElement; className?: string; blur?: number }) {
  return <VendorBacklight blur={blur} className={className}>{children}</VendorBacklight>;
}
