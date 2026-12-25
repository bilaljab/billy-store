import { cache } from 'react';
import { getBestDiscount, type AppliedDiscount, type DiscountRule, type GlobalDiscount } from './discounts';
import { availabilityOf, validDate, withoutPreorderTag, type Availability } from './product-meta';

export interface CatalogProduct {
  id: number;
  name: string;
  description: string;
  price: number;
  image: string | null;
  category: string;
  featured: number;
  release_date: string | null;
  featured_order: number | null;
  discount: AppliedDiscount | null;
  /** Released or not (Riyadh date), resolved on the server so both renders agree */
  availability: Availability;
}

/** The fields a product card needs. Client components get only these: descriptions tripled the /products payload. */
export type CardProduct = Pick<CatalogProduct, 'id' | 'name' | 'price' | 'image' | 'category' | 'featured' | 'release_date' | 'availability'>
  & { discount: Pick<AppliedDiscount, 'percentage'> | null };

export function toCard({ id, name, price, image, category, featured, release_date, availability, discount }: CatalogProduct): CardProduct {
  return { id, name, price, image, category, featured, release_date, availability, discount: discount && { percentage: discount.percentage } };
}

export interface Catalog {
  products: CatalogProduct[];
  globalDiscount: GlobalDiscount | null;
}

/**
 * Every visible product with its applicable discount already resolved, in three
 * parallel queries. Server-only; call from ISR pages so it runs per revalidation,
 * not per visitor. cache() shares one result between everything in the same render.
 *
 * Throws on a DB failure, on purpose: Next then keeps serving the last good page.
 * Returning an empty catalogue instead would get cached as an empty shop.
 */
export const getCatalog = cache(async (order: 'newest' | 'random' = 'newest'): Promise<Catalog> => {
  const { getDb, initDb, serializeProduct, col } = await import('./db');
  await initDb();
  const db = getDb();
  const orderBy = order === 'random' ? 'RANDOM()' : 'created_at DESC, id DESC';

  const [productsResult, globalResult, targetedResult] = await Promise.all([
    db.execute(`SELECT * FROM products WHERE deleted_at IS NULL ORDER BY ${orderBy}`),
    db.execute({ sql: "SELECT value FROM settings WHERE key = 'discount'", args: [] }),
    db.execute({ sql: "SELECT value FROM settings WHERE key = 'targeted_discounts'", args: [] }),
  ]);

  const global: GlobalDiscount | null = globalResult.rows[0]
    ? JSON.parse(String(col(globalResult.rows[0], 'value')))
    : null;
  const targeted: DiscountRule[] = targetedResult.rows[0]
    ? JSON.parse(String(col(targetedResult.rows[0], 'value')))
    : [];

  const products = productsResult.rows.map(serializeProduct).map(product => ({
    ...product,
    name: withoutPreorderTag(product.name),
    release_date: validDate(product.release_date),
    discount: getBestDiscount(product, targeted, global),
    availability: availabilityOf(product),
  }));

  return { products, globalDiscount: global?.active ? global : null };
});
