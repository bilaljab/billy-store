import { platformsOf } from '@/lib/product-meta';

/** Which console a product is for. PS4 and PS5 versions are separate products at different prices, so this must never be cut off. */
export default function PlatformTags({ product, className = '' }: { product: { name: string; category: string }; className?: string }) {
  return (
    <span dir="ltr" className={`inline-flex shrink-0 gap-1 ${className}`}>
      {platformsOf(product).map(p => (
        <span key={p} className="rounded-md border border-current/30 px-1.5 py-0.5 text-[11px] font-bold leading-none">{p}</span>
      ))}
    </span>
  );
}
