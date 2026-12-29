import ProductCard from './ProductCard';
import { toCard, type CatalogProduct } from '@/lib/catalog';
import { relatedTo } from '@/lib/product-meta';

/** Same series first, then other games for the same console (see relatedTo). */
export default function RelatedProducts({ product, catalog }: { product: CatalogProduct; catalog: CatalogProduct[] }) {
  const related = relatedTo(product, catalog);
  if (related.length === 0) return null;

  return (
    <section className="reveal mt-16 border-t border-line pt-10 sm:mt-20">
      <h2 className="mb-6 font-display text-2xl font-bold text-ink sm:text-4xl">قد يعجبك أيضًا</h2>
      <div className="focus-grid grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
        {related.map(p => <ProductCard key={p.id} product={toCard(p)} />)}
      </div>
    </section>
  );
}
