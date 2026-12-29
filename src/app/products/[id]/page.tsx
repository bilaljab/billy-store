import { cache } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarClock, ChevronLeft, CircleCheck, Clock, Eye, Headset, ShieldCheck, Star, Wallet } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ProductActions from '@/components/ui/ProductActions';
import RelatedProducts from '@/components/ui/RelatedProducts';
import ProductArt from '@/components/ui/ProductArt';
import Price from '@/components/ui/Price';
import Badge from '@/components/ui/Badge';
import { Backlight, BorderBeam } from '@/components/fx';
import { getCatalog } from '@/lib/catalog';
import { getDb } from '@/lib/db';
import { applyDiscount } from '@/lib/discounts';
import { buildInquiryMessage, ORDER_LABEL } from '@/lib/messages';
import { collectionFor } from '@/lib/collections';
import { arabicNameOf } from '@/lib/arabic-names';
import { formatDate, platformsOf, titleOf, twinOf } from '@/lib/product-meta';
import { og } from '@/lib/og';

// ISR: serve from cache, rebuild in background every 30 seconds
// This means near-instant page loads after first visit
export const revalidate = 30;

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://billy-store.vercel.app';

// Pre-render all product pages at build time for instant loads
export async function generateStaticParams() {
  const { products } = await getCatalog();
  return products.map(p => ({ id: String(p.id) }));
}

/**
 * null = no such product (404). A DB failure throws instead: it used to be swallowed into null,
 * so one blip turned a live product into a cached 404 that Google could pick up.
 */
const getPageData = cache(async (id: string) => {
  const { products } = await getCatalog();
  const product = products.find(p => String(p.id) === id);
  if (!product) return null;
  const result = await getDb().execute({ sql: 'SELECT views FROM product_views WHERE product_id = ?', args: [product.id] });
  return { product, catalog: products, views: Number(result.rows[0]?.['views'] ?? 0) };
});

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const data = await getPageData(id);
  if (!data) return {};

  const { product } = data;
  const ar = arabicNameOf(product.name);
  // Our own price and terms, not the PSN blurb every reseller shows; people search "سعر فيفا 27"
  const price = applyDiscount(product.price, product.discount);
  const description = [
    `سعر ${ar ? `${ar} (${titleOf(product.name)})` : titleOf(product.name)} لجهاز ${platformsOf(product).join(' و')}: ${price} ر.س${product.discount ? ` بدل ${product.price}` : ''}.`,
    product.availability === 'unknown'
      ? 'اسألنا على واتساب عن التوفر.'
      : product.availability === 'preorder'
      ? `طلب مسبق${product.release_date ? `، تصدر اللعبة في ${formatDate(product.release_date)}` : ''}.`
      : 'تسليم رقمي خلال دقائق.',
    'الدفع بتحويل بنكي أو STC Pay، مع ضمان استبدال مدى الحياة.',
  ].join(' ');
  // keep "<name> | Billy Store" within ~60 chars
  const shortName = product.name.length > 48 ? product.name.slice(0, 47).replace(/\s+\S*$/, '') + '…' : product.name;
  const url = `${SITE_URL}/products/${product.id}`;
  const image = product.image || `${SITE_URL}/logos/billy-store-icon.png`;

  return {
    title: ar ? `${ar} - ${shortName} | Billy Store` : `${shortName} | Billy Store`,
    description,
    alternates: { canonical: url },
    openGraph: og(url, ar ? `${ar} - ${product.name}` : product.name, description, image),
  };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getPageData(id);
  if (!data) notFound();

  const { product, catalog, views } = data;
  const { discount, availability } = product;
  const preorder = availability === 'preorder';
  const unknown = availability === 'unknown';
  const isSub = product.category === 'subscription';
  const categoryLabel = isSub ? 'اشتراك PS Plus' : 'لعبة PlayStation';
  const finalPrice = applyDiscount(product.price, discount);
  const message = buildInquiryMessage(product, finalPrice);

  const platforms = platformsOf(product);
  const platform = platforms.join(isSub ? ' أو ' : ' و');
  const twin = twinOf(product, catalog);
  const versions = twin ? [product, twin].sort((a, b) => platformsOf(b)[0].localeCompare(platformsOf(a)[0])) : [];
  const collection = collectionFor(product);
  const productUrl = `${SITE_URL}/products/${product.id}`;
  const ar = arabicNameOf(product.name);
  const released = product.release_date ? formatDate(product.release_date) : null;
  const gameName = ar ? `لعبة ${ar} (${product.name})` : product.name;

  // Store-specific lead line: the PSN description is the same text every reseller shows
  const lead = isSub
    ? `${product.name} على حساب PlayStation جاهز، بسعر ${finalPrice} ر.س بدل سعر المتجر الرسمي. تفعّله على جهازك ${platform} خلال دقائق من تأكيد الدفع.`
    : preorder
      ? `${gameName} طلب مسبق لجهاز ${platform} على حساب PlayStation جاهز، بسعر ${finalPrice} ر.س.${released ? ` تصدر اللعبة في ${released}.` : ''}`
      : unknown
        ? `${gameName} نسخة رقمية لجهاز ${platform} على حساب PlayStation جاهز، بسعر ${finalPrice} ر.س. اسألنا على واتساب عن التوفر قبل الدفع.`
        : `${gameName} نسخة رقمية لجهاز ${platform} على حساب PlayStation جاهز، بسعر ${finalPrice} ر.س. تستلمها خلال دقائق من تأكيد الدفع وتلعبها من حسابك أنت.`;
  const delivery = preorder ? 'اللعبة لم تصدر بعد. اسألنا على واتساب عن موعد التسليم' : unknown ? 'اسألنا على واتساب عن التوفر' : 'خلال دقائق من تأكيد الدفع';
  // Owner's terms: a preorder is paid when it is booked, not at release
  const payment = preorder ? 'عند الحجز، بتحويل بنكي أو STC Pay' : 'تحويل بنكي أو STC Pay';
  const specs = [
    ['النوع', isSub ? 'اشتراك PlayStation Plus' : 'لعبة رقمية'],
    ['الجهاز', platform],
    ...(released && !isSub ? [['تاريخ الإصدار', released]] : []),
    ['طريقة التسليم', 'حساب PlayStation جاهز، يُفعَّل كحساب أساسي'],
    ['وقت التسليم', delivery],
    ['الدفع', payment],
    ['الضمان', 'استبدال مدى الحياة'],
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: product.name,
        sku: String(product.id),
        description: product.description || lead,
        image: [product.image || `${SITE_URL}/logos/billy-store-icon.png`],
        category: categoryLabel,
        ...(product.release_date && { releaseDate: product.release_date.slice(0, 10) }),
        offers: {
          '@type': 'Offer',
          url: productUrl,
          priceCurrency: 'SAR',
          price: finalPrice,
          ...(!unknown && { availability: `https://schema.org/${preorder ? 'PreOrder' : 'InStock'}` }),
          seller: { '@type': 'Organization', name: 'Billy Store' },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: SITE_URL },
          collection
            ? { '@type': 'ListItem', position: 2, name: collection.h1, item: `${SITE_URL}/${collection.slug}` }
            : { '@type': 'ListItem', position: 2, name: 'المنتجات', item: `${SITE_URL}/products` },
          { '@type': 'ListItem', position: 3, name: product.name, item: productUrl },
        ],
      },
    ],
  };
  const assurances = [
    preorder
      ? { Icon: CalendarClock, text: released ? `تصدر اللعبة في ${released}` : 'اللعبة لم تصدر بعد' }
      : unknown
      ? { Icon: Clock, text: 'اسألنا عن التوفر قبل الدفع' }
      : { Icon: Clock, text: 'تسليم رقمي خلال دقائق بعد تأكيد الدفع' },
    { Icon: ShieldCheck, text: 'ضمان استبدال مدى الحياة' },
    { Icon: Wallet, text: `الدفع ${preorder ? 'عند الحجز ' : ''}بتحويل بنكي أو STC Pay` },
    { Icon: Headset, text: 'دعم على مدار الساعة عبر واتساب' },
  ];

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <Navbar />
      <main id="main" className="relative">
        {/* The cover's own colours, blurred, light the top of the page */}
        {product.image && (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-184 overflow-hidden" aria-hidden="true">
            <Image src={product.image} alt="" fill sizes="128px" className="ambient scale-125 object-cover opacity-50 blur-3xl saturate-150" />
            <div className="absolute inset-0 bg-linear-to-b from-canvas-a/20 via-canvas-a/70 to-canvas-a" />
          </div>
        )}

        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-24 sm:px-6 sm:pt-28">
          <nav aria-label="مسار التنقل" className="mb-6 flex items-center gap-1.5 text-sm text-muted">
            <Link href="/" className="inline-flex min-h-11 shrink-0 items-center transition-colors hover:text-ink">الرئيسية</Link>
            <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
            <Link href={collection ? `/${collection.slug}` : '/products'} className="inline-flex min-h-11 shrink-0 items-center transition-colors hover:text-ink">{collection ? collection.h1 : 'المنتجات'}</Link>
            <ChevronLeft size={14} className="shrink-0" aria-hidden="true" />
            <span className="line-clamp-1 font-bold text-ink" aria-current="page"><bdi>{titleOf(product.name)}</bdi></span>
          </nav>

          <div className="grid items-start gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-12">
            <div className="tilt-stage max-md:mx-auto max-md:w-full max-md:max-w-xs md:sticky md:top-24">
              {/* The tilt sits outside the backlight: turning the finished layer is cheap, re-blurring it per frame is not */}
              <div data-tilt className="relative rounded-3xl transition-[rotate] duration-300 ease-out">
              <Backlight blur={product.image ? 18 : 0}>
                <div data-cover-page className="relative aspect-square overflow-hidden rounded-3xl bg-raised ring-1 ring-white/15">
                  <ProductArt product={product} priority sizes="(max-width: 767px) 320px, (max-width: 1152px) 42vw, 480px" />
                </div>
              </Backlight>
              </div>
            </div>

            <div className="flex flex-col gap-6">
              <div>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Badge variant={isSub ? 'gold' : 'category'}>{categoryLabel}</Badge>
                  <Badge>لجهاز {platform}</Badge>
                  {product.featured === 1 && (
                    <Badge variant="gold" icon={<Star size={14} fill="currentColor" aria-hidden="true" />}>منتج مميز</Badge>
                  )}
                  {/* CRO: a counter like "1 مشاهدة" reads as an unpopular product; only show real traction */}
                  {views >= 50 && (
                    <span className="inline-flex items-center gap-1 text-xs text-muted">
                      <Eye size={14} aria-hidden="true" />
                      <span className="tabular-nums">{views}</span> مشاهدة
                    </span>
                  )}
                </div>
                <h1 className="font-display text-4xl font-bold leading-[1.3] text-ink sm:text-5xl sm:leading-tight"><bdi>{product.name}</bdi></h1>
                {ar && <p className="mt-2 text-xl font-bold text-muted">{ar}</p>}
              </div>

              {/* PS4 and PS5 versions are separate products at different prices: make sure nobody buys the wrong one */}
              {twin && (
                <nav aria-label="اختر جهازك">
                  <p className="mb-2 text-sm font-bold text-ink">أي جهاز عندك؟</p>
                  <div className="grid grid-cols-2 gap-3">
                    {versions.map(v => {
                      const body = (
                        <>
                          <span dir="ltr" className="text-lg font-bold">{platformsOf(v)[0]}</span>
                          <span className="text-sm tabular-nums">{applyDiscount(v.price, v.discount)} ر.س</span>
                        </>
                      );
                      const box = 'flex min-h-14 items-center justify-between rounded-2xl border px-4';
                      return v.id === product.id
                        ? <span key={v.id} aria-current="page" className={`${box} border-ink bg-ink text-canvas-a`}>{body}</span>
                        : <Link key={v.id} href={`/products/${v.id}`} className={`${box} border-line bg-surface/80 text-ink transition-colors hover:border-ink`}>{body}</Link>;
                    })}
                  </div>
                </nav>
              )}

              <div className="relative rounded-3xl border border-line bg-surface/80 p-6 backdrop-blur-sm">
                <BorderBeam size={100} duration={9} />
                <Price price={product.price} discount={discount} size="lg" />
                {discount && <p className="mt-3 text-sm font-bold text-sale">{discount.label}</p>}
                {preorder ? (
                  <p className="mt-3 flex items-center gap-2 text-sm text-accent">
                    <CalendarClock size={16} aria-hidden="true" />
                    طلب مسبق{released && ` — تصدر اللعبة في ${released}`}
                  </p>
                ) : unknown ? (
                  <p className="mt-3 flex items-center gap-2 text-sm text-accent">
                    <Clock size={16} aria-hidden="true" />
                    اسألنا على واتساب عن التوفر
                  </p>
                ) : (
                  <p className="mt-3 flex items-center gap-2 text-sm text-green-400">
                    <CircleCheck size={16} aria-hidden="true" />
                    متوفر — تسليم رقمي سريع
                  </p>
                )}
              </div>

              <ProductActions product={{ id: product.id, name: product.name, price: finalPrice }} message={message} orderLabel={ORDER_LABEL[availability]} />

              <ul className="divide-y divide-line rounded-3xl border border-line">
                {assurances.map(({ Icon, text }) => (
                  <li key={text} className="flex items-center gap-3 px-4 py-3 text-sm text-ink">
                    <Icon size={18} className="shrink-0 text-accent" aria-hidden="true" />
                    {text}
                  </li>
                ))}
              </ul>

              <section className="reveal">
                <h2 className="mb-2 text-lg font-bold text-ink">الوصف</h2>
                <p className="max-w-prose leading-loose text-ink/90">{lead}</p>
                {product.description && (
                  <p className="mt-3 max-w-prose whitespace-pre-line leading-loose text-muted">{product.description}</p>
                )}
              </section>

              <section className="reveal">
                <h2 className="mb-2 text-lg font-bold text-ink">تفاصيل المنتج</h2>
                <dl className="divide-y divide-line rounded-3xl border border-line text-sm">
                  {specs.map(([k, v]) => (
                    <div key={k} className="flex gap-4 px-4 py-3">
                      <dt className="w-28 shrink-0 text-muted">{k}</dt>
                      <dd className="text-ink">{v}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className="reveal">
                <h2 className="mb-2 text-lg font-bold text-ink">طريقة الاستلام</h2>
                <p className="max-w-prose leading-loose text-muted">
                  {isSub
                    ? 'نوفر لك بيانات حساب PlayStation جاهز بالاشتراك المطلوب. تسجّل الدخول به وتفعّله كحساب أساسي (Primary) على جهازك، فتستفيد من مزايا PS Plus من كل الحسابات المحلية على نفس الجهاز.'
                    : `${preorder ? 'نرسل' : 'بعد إتمام الدفع نرسل'} لك بيانات حساب PlayStation جاهز يحتوي على اللعبة. تسجّل الدخول به وتفعّله كحساب أساسي (Primary) على جهازك، ثم تحمّل اللعبة وتلعبها من حسابك أنت.`}
                  {' '}
                  <Link href="/faq" className="font-bold text-accent underline-offset-4 hover:underline">تفاصيل أكثر في الأسئلة الشائعة</Link>
                </p>
              </section>
            </div>
          </div>

          <RelatedProducts product={product} catalog={catalog} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
