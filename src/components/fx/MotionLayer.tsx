'use client';
import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';

const TILT_DEG = 9;
const PULL = 0.22; // share of the pointer's offset a magnetic button follows
const NAV_TIMEOUT = 350; // the page is frozen while a view transition waits, so never wait longer

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
const onScreen = (el: HTMLElement | null) => {
  if (!el) return null;
  const { top, bottom } = el.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight ? el : null;
};
const cardCover = (id?: string) => (id ? document.querySelector<HTMLElement>(`[data-cover="${id}"]`) : null);
const productId = (path: string) => path.match(/^\/products\/(\d+)$/)?.[1];

/**
 * The site's motion that needs JavaScript, delegated from one place so cards and pages stay
 * server-rendered. Styles live in globals.css ("Motion layer").
 *
 * 1. Page transitions: internal link clicks run inside the browser's View Transitions API and the
 *    clicked cover ([data-cover=id]) morphs into the product page's cover ([data-cover-page]).
 *    Not Next's `experimental.viewTransition`: that switches the whole store to experimental React.
 *    Back/Forward are left to the browser (scroll and "show more" restoration depend on it).
 * 2. Pointer: [data-tilt] leans in 3D with a glare, [data-magnetic] follows the pointer slightly,
 *    [data-depth] inside [data-scene] drifts the other way. Mouse only.
 */
export default function MotionLayer() {
  const router = useRouter();
  const pathname = usePathname();
  const arrived = useRef<(() => void) | null>(null);

  useEffect(() => {
    arrived.current?.();
    arrived.current = null;
  }, [pathname]);

  useEffect(() => {
    const root = document.documentElement;
    let current: ViewTransition | null = null;

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.('a');
      if (!a || a.target || a.hasAttribute('download') || a.getAttribute('aria-disabled') === 'true') return;
      // Same path = only the query or hash changes: nothing to transition, and `arrived` would never fire
      if (a.origin !== location.origin || a.pathname === location.pathname) return;
      if (a.pathname.startsWith('/admin') || location.pathname.startsWith('/admin')) return;
      if (!document.startViewTransition || reduced()) return;

      e.preventDefault(); // next/link stands down when the event is already handled
      const href = a.pathname + a.search + a.hash;
      const leaving = productId(location.pathname);
      const named: HTMLElement[] = [];
      const name = (el: HTMLElement, value: string) => { el.style.viewTransitionName = value; named.push(el); };

      // Names must be unique, and one product can sit in several rails: only the clicked cover gets one
      const from = a.querySelector<HTMLElement>('[data-cover]') ?? onScreen(cardCover(productId(a.pathname)));
      if (from) {
        document.querySelectorAll<HTMLElement>('[data-cover-page]').forEach(el => name(el, 'none'));
        name(from, 'cover');
      }
      root.classList.add('vt');

      const vt = document.startViewTransition(async () => {
        const landed = new Promise<true>(resolve => { arrived.current = () => resolve(true); });
        router.push(href);
        if (!(await Promise.race([landed, wait(NAV_TIMEOUT)]))) return vt.skipTransition(); // slow network: plain navigation
        const cover = document.querySelector<HTMLImageElement>('[data-cover-page] img');
        if (cover) await Promise.race([cover.decode().catch(() => {}), wait(150)]);
        else {
          const back = onScreen(cardCover(leaving)); // product to list: the cover returns to its card
          if (back) name(back, 'cover');
        }
      });
      current = vt;
      vt.ready.catch(() => {}); // rejects when skipped or superseded by a second click
      vt.finished.catch(() => {}).finally(() => {
        named.forEach(el => { el.style.viewTransitionName = ''; });
        if (current === vt) root.classList.remove('vt');
      });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [router]);

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || reduced()) return;
    let active: HTMLElement | null = null;
    let layer: HTMLElement | null = null;
    let last: PointerEvent;
    let frame = 0;
    const release = () => {
      if (active) { active.style.rotate = ''; active.style.translate = ''; }
      active = null;
    };
    /** Pointer position inside the element, -0.5 to 0.5 on each axis */
    const inside = (el: Element) => {
      const box = el.getBoundingClientRect();
      return { x: (last.clientX - box.left) / box.width - 0.5, y: (last.clientY - box.top) / box.height - 0.5, box };
    };
    const apply = () => {
      frame = 0;
      const target = last.target as Element;
      const el = target.closest?.<HTMLElement>('[data-tilt], [data-magnetic]') ?? null;
      if (el !== active) release();
      active = el;
      if (el) {
        const { x, y, box } = inside(el);
        if (el.hasAttribute('data-tilt')) {
          // `rotate` and `translate`, not `transform`: scroll animations own that one
          el.style.rotate = `${-y} ${x} 0 ${Math.min(Math.hypot(x, y) * 2, 1) * TILT_DEG}deg`;
          el.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
          el.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
        } else {
          el.style.translate = `${x * box.width * PULL}px ${y * box.height * PULL}px`;
        }
      }
      const scene = target.closest?.('[data-scene]');
      if (scene) {
        layer = scene.querySelector<HTMLElement>('[data-depth]');
        const { x, y } = inside(scene);
        if (layer) layer.style.translate = `${x * -28}px ${y * -18}px`;
      } else if (layer) {
        layer.style.translate = '';
        layer = null;
      }
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      last = e;
      frame ||= requestAnimationFrame(apply);
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', release);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', release);
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
