import { NextResponse } from 'next/server';
import { getCatalog } from '@/lib/catalog';
import { fold } from '@/lib/product-meta';

// Folded descriptions by product id. The store search asks for them only when no product name
// matches ("سباق", "زومبي"), so they don't have to ship with every /products page load.
export const revalidate = 300;

export async function GET() {
  const { products } = await getCatalog();
  return NextResponse.json(Object.fromEntries(products.filter(p => p.description).map(p => [p.id, fold(p.description)])));
}
