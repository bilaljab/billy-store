import Link from 'next/link';
import { Star } from 'lucide-react';
import ProductArt from './ProductArt';
import PlatformTags from './PlatformTags';
import { applyDiscount } from '@/lib/discounts';
import { formatDate, titleOf, type Platform } from '@/lib/product-meta';
import type { CardProduct } from '@/lib/catalog';

/** Pure presentational card (server-renderable). Callers must pass the resolved `discount`. */
export default function ProductCard({ product, priority = false, twin }: {
  product: CardProduct; priority?: boolean;
  /** The same title on the other console, where a list shows each title once */
  twin?: { platform: Platform; price: number };
}) {
  const discount = product.discount ?? null;

  return (
    <Link href={`/products/${product.id}`} className="poster group flex h-full flex-col gap-3 rounded-2xl transition-[scale] duration-150 active:scale-[0.98]">
      <div data-tilt data-cover={product.id} className="art relative aspect-square overflow-hidden rounded-2xl bg-raised ring-1 ring-white/10 transition-transform duration-300 ease-out group-hover:-translate-y-1.5 group-hover:ring-2 group-hover:ring-white/70">
        <ProductArt
          product={product}
          sizes="(max-width: 640px) 46vw, (max-width: 1024px) 31vw, 20vw"
          priority={priority}
          imageClassName="transition-transform duration-700 ease-out group-hover:scale-[1.06]"
        />
        {discount && (
          <span dir="ltr" className="absolute inset-e-2 top-2 rounded-full bg-sale px-2 py-0.5 text-xs font-bold tabular-nums text-canvas-a">
            -{discount.percentage}%
          </span>
        )}
        {product.availability !== 'available' ? (
          <span className="absolute inset-s-2 top-2 rounded-full bg-canvas-a/90 px-2 py-1 text-[11px] font-bold text-accent">{product.availability === 'preorder' ? 'طلب مسبق' : 'اسأل عن التوفر'}</span>
        ) : product.featured === 1 && (
          <span className="absolute inset-s-2 top-2 inline-flex items-center gap-1 rounded-full bg-canvas-a/90 px-2 py-1 text-[11px] font-bold text-gold">
            <Star size={12} fill="currentColor" aria-hidden="true" />
            مميز
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 px-1">
        {/* bdi: a Latin title ending in punctuation ("Paradox!") must not have it flipped by the RTL page */}
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-ink sm:text-base"><bdi>{titleOf(product.name)}</bdi></h3>
        {product.availability === 'preorder' && product.release_date && <p className="text-xs text-muted">تصدر {formatDate(product.release_date)}</p>}
        <p className="relative mt-auto flex items-center gap-2 pt-1 tabular-nums">
          <span className="flex items-baseline gap-2">
            <span className={`text-base font-bold sm:text-lg ${discount ? 'text-sale' : 'text-ink'}`}>{applyDiscount(product.price, discount)}</span>
            <span className="text-xs text-muted">ر.س</span>
            {discount && <span className="text-xs text-muted line-through"><span className="sr-only">السعر قبل الخصم </span>{product.price}</span>}
          </span>
          <PlatformTags product={product} className="ms-auto text-ink/80" />
        </p>
        {twin && <p className="text-xs tabular-nums text-muted">نسخة {twin.platform}: {twin.price} ر.س</p>}
      </div>
    </Link>
  );
}
