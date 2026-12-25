'use client';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Search, SearchX, X } from 'lucide-react';
import ProductGrid from './ProductGrid';
import Button from './Button';
import { WhatsAppIcon } from './BrandIcons';
import type { CardProduct } from '@/lib/catalog';
import { searchNames } from '@/lib/arabic-names';
import { applyDiscount } from '@/lib/discounts';
import { fold, matches, matchesProse, platformsOf, queryTokens, titleOf, type Platform } from '@/lib/product-meta';
import { whatsappLink } from '@/lib/contact';

const CATEGORIES = [
  { value: 'all', label: 'الكل' },
  { value: 'games', label: 'الألعاب' },
  { value: 'subscription', label: 'الاشتراكات' },
] as const;

const PLATFORMS = [
  { value: 'all', label: 'كل الأجهزة' },
  { value: 'ps5', label: 'PS5' },
  { value: 'ps4', label: 'PS4' },
] as const;

const SORTS = [
  { value: 'default', label: 'الترتيب الافتراضي' },
  { value: 'newest', label: 'الأحدث' },
  { value: 'asc', label: 'السعر: من الأرخص' },
  { value: 'desc', label: 'السعر: من الأغلى' },
  { value: 'discount', label: 'أكبر خصم' },
] as const;

interface Filters {
  category: typeof CATEGORIES[number]['value'];
  platform: typeof PLATFORMS[number]['value'];
  sort: typeof SORTS[number]['value'];
  q: string;
}
const DEFAULTS: Filters = { category: 'all', platform: 'all', sort: 'default', q: '' };

/** كل قيمة تمر عبر allow-list؛ أي قيمة غير معروفة تسقط للافتراضي. */
function readUrl(search = window.location.search): Filters {
  const sp = new URLSearchParams(search);
  return {
    category: CATEGORIES.find(c => c.value === sp.get('category'))?.value ?? 'all',
    platform: PLATFORMS.find(p => p.value === sp.get('platform'))?.value ?? 'all',
    sort: SORTS.find(s => s.value === sp.get('sort'))?.value ?? 'default',
    q: (sp.get('q') ?? '').slice(0, 100),
  };
}

function toUrl(f: Filters): string {
  const sp = new URLSearchParams();
  for (const key of Object.keys(DEFAULTS) as (keyof Filters)[]) {
    if (f[key].trim() && f[key] !== DEFAULTS[key]) sp.set(key, f[key].trim());
  }
  const query = sp.toString();
  return window.location.pathname + (query && `?${query}`);
}

function Segmented<T extends string>({ id, label, options, value, onChange, counts }: {
  id: string; label: string; options: readonly { value: T; label: string }[]; value: T; onChange: (v: T) => void; counts?: Record<T, number>;
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-full bg-white/5 p-1">
      {options.map(o => {
        const active = value === o.value;
        return (
          <button key={o.value} onClick={() => onChange(o.value)} aria-pressed={active}
            className={`relative flex min-h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sm font-bold transition-colors lg:px-5 ${active ? 'text-canvas-a' : 'text-muted hover:text-ink'}`}>
            {active && <motion.span layoutId={id} className="absolute inset-0 rounded-full bg-ink" transition={{ type: 'spring', bounce: 0.15, duration: 0.5 }} />}
            <span className="relative">{o.label}</span>
            {/* no opacity: dimmed digits failed contrast on the active (light) pill */}
            {counts && <span className="relative text-xs tabular-nums">{counts[o.value]}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** `single`: every product is a game for one console (/ps5, /ps4), so those two filters are left out. */
export default function ProductsBrowser({ products, single = false }: { products: CardProduct[]; single?: boolean }) {
  const [filters, setFilters] = useState(DEFAULTS);
  const [descriptions, setDescriptions] = useState<Record<string, string> | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const touched = useRef(false);
  const update = (patch: Partial<Filters>) => {
    touched.current = true;
    if (window.history.state?.shown) window.history.replaceState({ ...window.history.state, shown: 0 }, ''); // new list: see ProductGrid
    setFilters(f => ({ ...f, ...patch }));
  };

  // قراءة الفلاتر من الرابط بعد الـmount (لا useSearchParams ولا searchParams بالسيرفر):
  // بهالشكل يبقى الـHTML الأولي فيه المنتجات (بدون CSR bailout) والصفحة ISR.
  // Depends on `products` because a link to /products?sort=… clicked while already here
  // doesn't remount this component, it only hands it a fresh payload.
  useEffect(() => {
    touched.current = false;
    setFilters(readUrl());
    if (window.location.hash === '#product-search') input.current?.focus();
  }, [products]);

  // The other direction: filters stay in the URL, so Back from a product page (or a shared link)
  // restores them. Delayed because Safari throws after 100 replaceState calls in 30 seconds.
  useEffect(() => {
    if (!touched.current) return;
    const t = setTimeout(() => window.history.replaceState(null, '', toUrl(filters)), 300);
    return () => clearTimeout(t);
  }, [filters]);

  // Links to this same page (المتجر in the menu while a search is open) and Back between two of its
  // URLs often bring no new `products`, so the effect above never runs: take the filters from the link.
  // Leaving within the 300ms above would lose the last keystrokes, so any link click writes them first.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a');
      if (!a || a.target || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (touched.current) window.history.replaceState(null, '', toUrl(filters) + window.location.hash);
      if (a.origin === window.location.origin && a.pathname === window.location.pathname) {
        touched.current = false;
        setFilters(readUrl(a.search));
      }
    };
    const onPop = () => { touched.current = false; setFilters(readUrl()); };
    document.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onPop);
    return () => { document.removeEventListener('click', onClick, true); window.removeEventListener('popstate', onPop); };
  }, [filters]);

  const { category, platform, sort } = filters;
  const q = useDeferredValue(filters.q).trim();
  const tokens = useMemo(() => queryTokens(q), [q]);
  const searching = tokens.length > 0;

  // Built on the first search, not on page load
  const names = useMemo(() => searching ? new Map(products.map(p => [p.id, fold(searchNames(p))])) : null, [products, searching]);
  const byName = useMemo(() => {
    if (!names) return products;
    const start = fold(q);
    const rank = (p: CardProduct) => fold(titleOf(p.name)).startsWith(start) ? 0 : 1;
    return products.filter(p => matches(names.get(p.id)!, tokens)).sort((a, b) => rank(a) - rank(b));
  }, [names, products, tokens, q]);

  // No name matches: fall back to the descriptions ("سباق", "زومبي")
  const needDescriptions = searching && byName.length === 0;
  useEffect(() => {
    if (!needDescriptions || descriptions) return;
    let stale = false;
    fetch('/api/search-text').then(r => r.ok ? r.json() : {}).catch(() => ({})).then(d => { if (!stale) setDescriptions(d); });
    return () => { stale = true; };
  }, [needDescriptions, descriptions]);

  const searched = useMemo(() => {
    const found = needDescriptions ? products.filter(p => matchesProse(descriptions?.[p.id] ?? '', tokens)) : byName;
    return platform === 'all' ? found : found.filter(p => platformsOf(p).includes(platform.toUpperCase() as Platform));
  }, [needDescriptions, products, descriptions, tokens, byName, platform]);

  const counts = useMemo(() => ({
    all: searched.length,
    games: searched.filter(p => p.category === 'games').length,
    subscription: searched.filter(p => p.category === 'subscription').length,
  }), [searched]);

  const filtered = useMemo(() => searched
    .filter(p => category === 'all' || p.category === category)
    .sort((a, b) => {
      // الأحدث إصداراً أولاً؛ بدون تاريخ (اشتراكات/ألعاب بلا تاريخ) تنزل للآخر وتحافظ على ترتيب الإضافة (sort ثابت)
      if (sort === 'newest') return (b.release_date ?? '').localeCompare(a.release_date ?? '');
      if (sort === 'asc') return applyDiscount(a.price, a.discount) - applyDiscount(b.price, b.discount);
      if (sort === 'desc') return applyDiscount(b.price, b.discount) - applyDiscount(a.price, a.discount);
      if (sort === 'discount') return (b.discount?.percentage ?? 0) - (a.discount?.percentage ?? 0);
      return 0;
    }), [searched, category, sort]);

  const loading = needDescriptions && !descriptions;

  return (
    <>
      <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-center">
        {!single && <Segmented id="category-pill" label="الفئة" options={CATEGORIES} value={category} onChange={v => update({ category: v })} counts={counts} />}
        <div className="relative lg:flex-1">
          <label htmlFor="product-search" className="sr-only">ابحث عن لعبة أو اشتراك</label>
          <Search size={16} className="pointer-events-none absolute inset-s-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            ref={input}
            type="search"
            id="product-search"
            name="search"
            value={filters.q}
            maxLength={100}
            onChange={e => update({ q: e.target.value })}
            placeholder={single ? 'فيفا 27، قراند، كود...' : 'فيفا 27، قراند، بلس...'}
            className="field scroll-mt-32 rounded-full! ps-10!"
          />
        </div>
      </div>

      <div className="relative mb-4 flex items-center justify-between gap-3">
        {!single && <Segmented id="platform-pill" label="الجهاز" options={PLATFORMS} value={platform} onChange={v => update({ platform: v })} />}
        <label htmlFor="product-sort" className="sr-only">ترتيب المنتجات</label>
        <select id="product-sort" value={sort} onChange={e => update({ sort: e.target.value as Filters['sort'] })}
          className="field w-auto! min-w-0 cursor-pointer rounded-full! font-bold">
          {SORTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      <p className="mb-5 text-sm text-muted" role="status">
        {loading ? 'جارٍ البحث...' : <><span className="tabular-nums">{filtered.length}</span> منتج{searching && <> لـ «<bdi>{q}</bdi>»</>}</>}
      </p>

      <h2 className="sr-only">نتائج البحث</h2>
      {loading ? null : filtered.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface px-6 py-16 text-center">
          <SearchX size={40} className="mx-auto mb-4 text-muted" aria-hidden="true" />
          <h3 className="mb-2 text-xl font-bold text-ink">لا توجد نتائج</h3>
          <p className="mb-6 text-muted">{q ? 'اكتب لنا اسم اللعبة على واتساب ونخبرك إذا نقدر نوفرها.' : 'جرب فلترًا مختلفًا.'}</p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            {q && <Button href={whatsappLink(`مرحباً، أبحث عن: ${q}`)} external variant="whatsapp" icon={<WhatsAppIcon />}>اسأل عنها على واتساب</Button>}
            <Button variant="secondary" onClick={() => update(DEFAULTS)} icon={<X size={16} aria-hidden="true" />}>مسح البحث والفلاتر</Button>
          </div>
        </div>
      ) : (
        <ProductGrid key={`${category}|${platform}|${sort}|${q}`} products={filtered} />
      )}
    </>
  );
}
