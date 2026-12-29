'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Turns the covers of a shelf in 3D by where they are in it: posters leaving at either edge fold
 * away, and in `flow` everything but the centred cover is turned towards it.
 * Not a CSS view(inline) timeline: in a right-to-left scroller Chrome (157) measures the item from
 * the left but the scroll from the right, so the progress is always out of range.
 */
function fold(track: HTMLElement, flow: boolean) {
  const { scrollLeft, clientWidth } = track;
  const items = [...track.children].map(el => {
    const { offsetLeft, offsetWidth } = el as HTMLElement;
    return { el: el as HTMLElement, x: offsetLeft - scrollLeft, w: offsetWidth };
  });
  for (const { el, x, w } of items) {
    const art = el.querySelector<HTMLElement>('.art');
    if (!art) continue;
    if (flow) {
      const d = (x + w / 2 - clientWidth / 2) / w; // cards away from the centre, + to the right
      const near = Math.min(Math.abs(d), 1);
      const far = Math.max(Math.abs(d) - 1, 0);
      art.style.transform = `translateX(${-Math.sign(d) * (near * 12 + far * 30)}%) rotateY(${-Math.sign(d) * near * 42}deg) scale(${1 - near * 0.16 - Math.min(far, 3) * 0.05})`;
      el.style.zIndex = String(20 - Math.round(Math.abs(d)));
      (el.lastElementChild as HTMLElement).style.opacity = String(Math.max(0, 1 - Math.abs(d) * 2));
    } else {
      const t = (Math.min(Math.max(x + w - clientWidth, 0), w) - Math.min(Math.max(-x, 0), w)) / w; // share cut off, + on the right
      art.style.transform = t ? `rotateY(${t * -42}deg) scale(${1 - Math.abs(t) * 0.18})` : '';
    }
  }
}

/**
 * Titled horizontal shelf of posters: swipe on touch, arrow buttons on pointer devices.
 * `flow`: a cover flow instead, one centred cover with the rest turned away on both sides (.rail-flow).
 */
export default function Rail({ title, href, linkLabel, flow = false, children }: { title: string; flow?: boolean; href?: string; linkLabel?: string; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  // RTL: "next" content lies to the left, i.e. a negative scroll delta
  const scroll = (dir: 1 | -1) => track.current?.scrollBy({ left: -dir * (flow ? track.current.firstElementChild!.clientWidth : track.current.clientWidth * 0.85), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    // Open the cover flow on its third cover, so both sides have something to show
    const start = el.children[Math.min(2, el.children.length - 1)] as HTMLElement | undefined;
    if (flow && start) el.scrollLeft = start.offsetLeft - (el.clientWidth - start.offsetWidth) / 2;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame = 0;
    const update = () => { frame ||= requestAnimationFrame(() => { frame = 0; fold(el, flow); }); };
    const observer = new ResizeObserver(update); // also fires once on observe
    observer.observe(el);
    el.addEventListener('scroll', update, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      el.removeEventListener('scroll', update);
    };
  }, [flow]);

  return (
    <section className="reveal-rail">
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 className="font-display text-2xl font-bold text-ink sm:text-4xl">{title}</h2>
        <div className="flex shrink-0 items-center gap-2">
          {href && (
            <Link href={href} className="inline-flex min-h-11 items-center px-2 text-sm font-bold text-muted transition-colors hover:text-ink">
              {linkLabel}
            </Link>
          )}
          <button onClick={() => scroll(-1)} aria-label="السابق"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-chip max-md:hidden">
            <ChevronRight size={20} aria-hidden="true" />
          </button>
          <button onClick={() => scroll(1)} aria-label="التالي"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-chip max-md:hidden">
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div ref={track} className={flow ? 'rail rail-flow' : 'rail focus-grid'}>{children}</div>
    </section>
  );
}
