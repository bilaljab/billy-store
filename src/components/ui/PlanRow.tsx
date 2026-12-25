import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import PlatformTags from './PlatformTags';
import { applyDiscount } from '@/lib/discounts';
import { durationOf, titleOf } from '@/lib/product-meta';
import type { CatalogProduct } from '@/lib/catalog';

/** One PS Plus plan inside a tier column: console, duration, price. */
export default function PlanRow({ plan }: { plan: CatalogProduct }) {
  const duration = durationOf(plan.name);
  return (
    <li>
      <Link href={`/products/${plan.id}`}
        className="group flex min-h-14 items-center gap-3 rounded-2xl bg-white/5 px-4 text-ink transition-colors hover:bg-gold hover:text-canvas-a">
        <PlatformTags product={plan} />
        {duration && <span className="sr-only">{titleOf(plan.name)}</span>}
        <span className="min-w-0 flex-1 truncate text-sm font-bold">{duration ?? titleOf(plan.name)}</span>
        {plan.discount && <span className="text-xs tabular-nums line-through opacity-60">{plan.price}</span>}
        <span className="shrink-0 text-lg font-bold tabular-nums">{applyDiscount(plan.price, plan.discount)} <span className="text-xs font-normal">ر.س</span></span>
        <ArrowLeft size={16} className="shrink-0 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
      </Link>
    </li>
  );
}
