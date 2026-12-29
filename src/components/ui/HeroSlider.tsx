'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from './Button';
import Price from './Price';
import ProductArt from './ProductArt';
import { WhatsAppIcon } from './BrandIcons';
import { BorderBeam } from '@/components/fx';
import { applyDiscount } from '@/lib/discounts';
import { buildInquiryMessage, ORDER_LABEL } from '@/lib/messages';
import { whatsappLink } from '@/lib/contact';
import { titleOf } from '@/lib/product-meta';
import PlatformTags from './PlatformTags';
import type { CatalogProduct } from '@/lib/catalog';

const SLIDE_MS = 7000;
const EASE = [0.16, 1, 0.3, 1] as const;

/** The cover turns in from the side it comes from. RTL: the next one (dir 1) waits on the left. */
const COVER = {
  enter: (dir: number) => ({ opacity: 0, transform: `translateX(${dir * -22}%) rotateY(${dir * 38}deg) scale(0.9)` }),
  center: { opacity: 1, transform: 'translateX(0%) rotateY(0deg) scale(1)' },
  exit: (dir: number) => ({ opacity: 0, transform: `translateX(${dir * 16}%) rotateY(${dir * -30}deg) scale(0.94)`, transition: { duration: 0.22, ease: EASE } }),
};

/** Full-bleed cinematic showcase: one catalogue product owns the whole first screen at a time. */
export default function HeroSlider({ products }: { products: CatalogProduct[] }) {
  const [[index, dir], setSlide] = useState([0, 1]);
  const [warm, setWarm] = useState(false);
  const [paused, setPaused] = useState(false);
  const swipe = useRef<number | null>(null);
  const reduce = useReducedMotion();
  const count = products.length;
  const go = useCallback((i: number) => setSlide(([from]) => [(i + count) % count, i < from ? -1 : 1]), [count]);

  // Fetch the next slide's artwork once the page has settled, so a change never shows an empty frame
  useEffect(() => {
    const t = setTimeout(() => setWarm(true), 3000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (paused || reduce || count < 2) return;
    const t = setTimeout(() => go(index + 1), SLIDE_MS);
    return () => clearTimeout(t);
  }, [index, paused, reduce, count, go]);

  if (count === 0) return null;
  const product = products[index];
  const next = products[(index + 1) % count];
  const isSub = product.category === 'subscription';
  const finalPrice = applyDiscount(product.price, product.discount);

  return (
    <section
      aria-roledescription="carousel" aria-label="منتجات مختارة"
      data-scene className="hero-scene relative isolate flex min-h-svh flex-col overflow-hidden"
      onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)} onBlurCapture={() => setPaused(false)}
    >
      {/* Backdrop: the cover itself, enlarged and softened, cross-fading between slides */}
      <div data-depth className="hero-backdrop absolute inset-0 -z-10">
      <AnimatePresence initial={false}>
        <motion.div key={product.id} className="absolute inset-0"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 1.1, ease: [0.16, 1, 0.3, 1] }}>
          {product.image ? (
            // Backdrop is the mobile LCP element. 360px CSS = 1080w at DPR3: the cover-cropped square
            // spans ~2500 device px tall on phones (x1.5 zoom to crop out cover logos), so smaller
            // sources (384w) still looked pixelated.
            // Blur is desktop-only (filter on the mobile LCP layer measured slower).
            // First slide: preload plus an explicit fetchPriority (`priority` alone leaves it at Low).
            <Image src={product.image} alt="" fill {...(index === 0 ? { priority: true, fetchPriority: 'high' as const } : { loading: 'eager' as const })} sizes="(max-width: 768px) 360px, 640px" className="object-cover saturate-150 max-md:scale-150 md:scale-105 md:blur-sm" />
          ) : (
            <div className={`absolute inset-0 ${isSub
              ? 'bg-[radial-gradient(70%_70%_at_30%_30%,rgb(var(--gold-bg-rgb)/.35),transparent)]'
              : 'bg-[radial-gradient(70%_70%_at_30%_30%,rgb(var(--brand-rgb)/.5),transparent)]'}`} />
          )}
        </motion.div>
      </AnimatePresence>
      </div>
      {/* 1px past the edge: at a fractional scale the bright backdrop bled out beside them */}
      <div className="absolute -inset-px -z-10 bg-linear-to-t from-canvas-a via-canvas-a/70 to-canvas-a/30" aria-hidden="true" />
      <div className="absolute -inset-px -z-10 bg-linear-to-l from-canvas-a/80 via-transparent to-transparent max-md:hidden" aria-hidden="true" />

      <div className="mx-auto my-auto grid w-full max-w-7xl items-center gap-8 px-4 pb-8 pt-32 sm:px-6 md:grid-cols-[1.1fr_minmax(0,24rem)] md:gap-14 md:pb-12 lg:px-8">
        {/* Copy */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={product.id} aria-live="polite"
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -12 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="max-md:order-2">
            <p className={`mb-3 flex items-center gap-3 text-sm font-bold ${isSub ? 'text-gold' : 'text-accent'}`}>
              <span>{isSub ? 'اشتراك PS Plus' : 'لعبة PlayStation'}{product.featured === 1 && ' · مميز'}</span>
              <PlatformTags product={product} />
            </p>
            <h2 className="font-display text-4xl font-bold leading-[1.3] text-ink sm:text-6xl sm:leading-tight lg:text-7xl lg:leading-[1.2]">
              <bdi>{titleOf(product.name)}</bdi>
            </h2>
            {product.description && (
              <p className="mt-4 line-clamp-2 max-w-xl leading-relaxed text-ink/75 max-sm:text-sm">{product.description}</p>
            )}
            <Price price={product.price} discount={product.discount} size="lg" className="mt-6" />
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button href={whatsappLink(buildInquiryMessage(product, finalPrice))} external size="lg" icon={<WhatsAppIcon />}>
                {ORDER_LABEL[product.availability]}{product.availability === 'available' && ' الآن'}
              </Button>
              <Button href={`/products/${product.id}`} variant="secondary" size="lg">تفاصيل المنتج</Button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Sharp cover: swipe it to change slide (vertical swipes still scroll the page) */}
        <div className="hero-cover tilt-stage mx-auto w-full max-w-68 max-md:order-1 md:max-w-none">
          <div data-tilt className="relative rounded-3xl transition-[rotate] duration-300 ease-out"
            style={{ perspective: 900, touchAction: 'pan-y' }}
            onPointerDown={e => { swipe.current = e.clientX; }}
            onPointerUp={e => {
              const moved = e.clientX - (swipe.current ?? e.clientX);
              swipe.current = null;
              if (Math.abs(moved) > 40) go(index + Math.sign(moved));
            }}
            onPointerCancel={() => { swipe.current = null; }}
            onDragStart={e => e.preventDefault()}>
            <AnimatePresence mode="wait" initial={false} custom={dir}>
              <motion.div key={product.id} data-cover={product.id} custom={dir} variants={COVER}
                initial={reduce ? false : 'enter'} animate="center" exit={reduce ? undefined : 'exit'}
                transition={{ duration: 0.6, ease: EASE }}
                className="relative aspect-square overflow-hidden rounded-3xl shadow-[0_40px_80px_-20px_rgba(0,0,0,.9)] ring-1 ring-white/15">
                <ProductArt product={product} priority={index === 0} eager sizes="(max-width: 768px) 70vw, 384px" />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        {warm && next.image && (
          <div className="hidden" aria-hidden="true">
            <ProductArt product={next} eager sizes="(max-width: 768px) 70vw, 384px" />
            <ProductArt product={next} eager sizes="(max-width: 768px) 360px, 640px" />
          </div>
        )}
      </div>

      {/* Thumbnails + controls. The left padding keeps the "next" arrow clear of the floating WhatsApp button. */}
      {count > 1 && (
        <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 pb-14 sm:px-6 md:pl-24 lg:pr-8 min-[90rem]:pl-8">
          <button onClick={() => go(index - 1)} aria-label="المنتج السابق"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-ink backdrop-blur-sm transition-colors hover:bg-white/20 max-sm:hidden">
            <ChevronRight size={20} aria-hidden="true" />
          </button>
          <div className="flex min-w-0 flex-1 gap-2 sm:gap-3">
            {products.map((p, i) => {
              const active = i === index;
              return (
                <button key={p.id} onClick={() => go(i)} aria-label={`${titleOf(p.name)} ${applyDiscount(p.price, p.discount)} ر.س`} aria-current={active}
                  className={`group relative min-w-0 flex-1 overflow-hidden rounded-xl text-start transition-[background-color,opacity] duration-300 sm:max-w-56 ${active ? 'bg-white/15' : 'bg-white/5 opacity-70 hover:opacity-100'}`}>
                  <span className="flex items-center gap-3 p-1.5 sm:p-2">
                    <span className="relative aspect-square w-full shrink-0 overflow-hidden rounded-lg sm:w-12">
                      <ProductArt product={p} sizes="64px" />
                    </span>
                    <span className="min-w-0 max-sm:hidden">
                      {/* ltr: an RTL box cuts off the beginning of a long Latin title */}
                      <span dir="ltr" className="block truncate text-end text-sm font-bold text-ink">{titleOf(p.name)}</span>
                      <span className="block text-xs tabular-nums text-muted">{applyDiscount(p.price, p.discount)} ر.س</span>
                    </span>
                  </span>
                  {active && !reduce && !paused && (
                    <span key={index} aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 origin-right bg-ink"
                      style={{ animation: `fillBar ${SLIDE_MS}ms linear forwards` }} />
                  )}
                  {active && <BorderBeam size={60} duration={6} />}
                </button>
              );
            })}
          </div>
          <button onClick={() => go(index + 1)} aria-label="المنتج التالي"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-ink backdrop-blur-sm transition-colors hover:bg-white/20 max-sm:hidden">
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
