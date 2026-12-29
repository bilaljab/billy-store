import { Fragment } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Clock, Headset, ShieldCheck, Wallet } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/ui/ProductCard';
import HeroSlider from '@/components/ui/HeroSlider';
import Rail from '@/components/ui/Rail';
import Button from '@/components/ui/Button';
import { WhatsAppIcon, InstagramIcon, TelegramIcon } from '@/components/ui/BrandIcons';
import PlanRow from '@/components/ui/PlanRow';
import ProductArt from '@/components/ui/ProductArt';
import { BorderBeam, Marquee, NumberTicker, Spotlight } from '@/components/fx';
import { getCatalog, toCard, type CatalogProduct } from '@/lib/catalog';
import { applyDiscount } from '@/lib/discounts';
import { COLLECTIONS } from '@/lib/collections';
import { onePerTitle, platformsOf, twinOf } from '@/lib/product-meta';
import { TIERS, tierOf } from '@/lib/psplus';
import { whatsappLink, GENERAL_INQUIRY, INSTAGRAM_URL, TELEGRAM_URL } from '@/lib/contact';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://billy-store.vercel.app';

// ISR: the whole page is rebuilt at most once a minute, not per visitor
export const revalidate = 60;

const TICKER = ['ضمان مدى الحياة', 'تسليم رقمي خلال دقائق', 'تحويل بنكي أو STC Pay', 'دعم على مدار الساعة', 'متجر موثوق منذ 2017', 'ألعاب PS4 و PS5'];

const ASSURANCES = [
  { Icon: Clock, title: 'تسليم خلال دقائق', desc: 'رقمي بالكامل، بدون شحن أو انتظار.' },
  { Icon: Wallet, title: 'دفع سهل وآمن', desc: 'تحويل بنكي مباشر أو STC Pay.' },
  { Icon: Headset, title: 'دعم على مدار الساعة', desc: 'عبر واتساب، كل أيام الأسبوع.' },
];

const STEPS = [
  { title: 'اختر منتجك', desc: 'تصفح الألعاب والاشتراكات وافتح صفحة المنتج اللي يناسبك.' },
  { title: 'راسلنا', desc: 'زر واتساب يجهز لك رسالة باسم المنتج وسعره، وأرسلها كما هي.' },
  { title: 'ادفع', desc: 'نرسل لك تفاصيل الدفع: تحويل بنكي مباشر أو STC Pay.' },
  { title: 'استلم والعب', desc: 'تستلم بيانات حساب جاهز خلال دقائق، وتفعله على جهازك.' },
];

/** `catalog`: also name the other console's price, because these rails show each title once. */
function Posters({ products, catalog = [] }: { products: CatalogProduct[]; catalog?: CatalogProduct[] }) {
  return <>{products.map(p => {
    const twin = twinOf(p, catalog);
    return <ProductCard key={p.id} product={toCard(p)} twin={twin ? { platform: platformsOf(twin)[0], price: applyDiscount(twin.price, twin.discount) } : undefined} />;
  })}</>;
}

/** Rows of covers drifting against each other behind the closing call to action. Decoration only. */
function CoverWall({ products }: { products: CatalogProduct[] }) {
  return (
    <div className="cover-wall pointer-events-none absolute -inset-x-1/4 -inset-y-10 flex -rotate-6 flex-col justify-center gap-3 opacity-45" aria-hidden="true">
      {[0, 1, 2, 3].map(row => (
        <div key={row} className="flex justify-center gap-3">
          {products.slice(row * 9, row * 9 + 9).map(p => (
            <span key={p.id} className="relative aspect-square w-28 shrink-0 overflow-hidden rounded-2xl max-sm:nth-[n+8]:hidden sm:w-40"><ProductArt product={{ ...p, name: '' }} sizes="(max-width: 639px) 112px, 160px" /></span>
          ))}
        </div>
      ))}
    </div>
  );
}

const HEADLINE = ['نفس المتعة، نفس اللعبة', 'بسعر أقل من المتجر الرسمي بكثير'].map(line => line.split(' '));

export default async function HomePage() {
  const { products } = await getCatalog('newest');

  const hasArt = (p: CatalogProduct) => (p.image ? 1 : 0);
  // The showcase leads with real artwork: products with a cover first, featured breaking ties
  const showcase = [...products].sort((a, b) => hasArt(b) - hasArt(a) || b.featured - a.featured || (a.featured_order ?? 1e9) - (b.featured_order ?? 1e9)).slice(0, 5);
  const discounted = products.filter(p => p.discount).sort((a, b) => b.discount!.percentage - a.discount!.percentage);
  const offers = onePerTitle(discounted).slice(0, 12);
  const featured = products.filter(p => p.featured === 1)
    .sort((a, b) => (a.featured_order ?? 1e9) - (b.featured_order ?? 1e9)).slice(0, 12);
  const newest = onePerTitle(products.filter(p => p.category === 'games' && p.availability === 'available')).slice(0, 12);
  const upcoming = onePerTitle(products.filter(p => p.availability === 'preorder').sort((a, b) => (a.release_date ?? '9').localeCompare(b.release_date ?? '9'))).slice(0, 12);
  const games = products.filter(p => p.category === 'games');
  const wall = onePerTitle(games.filter(p => p.image)).slice(12, 48);
  const subscriptions = products.filter(p => p.category === 'subscription').sort((a, b) => applyDiscount(a.price, a.discount) - applyDiscount(b.price, b.discount));
  const tiers = TIERS.map(t => ({ tier: t.en, plans: subscriptions.filter(p => tierOf(p.name)?.key === t.key) })).filter(t => t.plans.length > 0);
  const untiered = subscriptions.filter(p => !tierOf(p.name));
  const counters = [
    { n: games.length, label: 'لعبة' },
    { n: subscriptions.length, label: 'اشتراك' },
    { n: discounted.length, label: 'عرض الآن' },
  ].filter(c => c.n > 0);
  const consoles = COLLECTIONS.map(c => {
    const items = products.filter(c.match);
    return { slug: c.slug, h1: c.h1, count: items.length, from: Math.min(...items.map(p => applyDiscount(p.price, p.discount))) };
  }).filter(c => c.count > 0);

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@graph': [
            { '@type': 'Organization', name: 'Billy Store', alternateName: 'بيلي ستور', url: SITE_URL, logo: `${SITE_URL}/logos/billy-store-logo.png`, sameAs: [INSTAGRAM_URL, TELEGRAM_URL] },
            { '@type': 'WebSite', name: 'Billy Store', url: SITE_URL, inLanguage: 'ar' },
          ],
        }).replace(/</g, '\\u003c') }}
      />
      <Navbar />

      <main id="main">

        {showcase.length > 0 ? (
          <HeroSlider products={showcase} />
        ) : (
          <section className="flex min-h-[70svh] items-center justify-center px-4 pt-28 text-center">
            <p className="max-w-md text-muted">لا توجد منتجات متاحة حالياً — تواصل معنا وسنساعدك مباشرة.</p>
          </section>
        )}

        {/* The rest of the page is a sheet that slides over the receding hero.
            overflow-clip, not hidden: hidden would become the scroll container of every view() inside. */}
        <div className="relative z-10 -mt-8 overflow-clip rounded-t-[2.5rem] border-t border-white/10 bg-canvas-a shadow-[0_-30px_60px_-10px_rgba(0,0,0,.8)]">
        {/* ── TICKER (Magic UI marquee) ── */}
        <Marquee className="border-b border-line bg-canvas-b py-4" duration={45}>
          {TICKER.map(item => (
            <span key={item} className="flex items-center gap-10 whitespace-nowrap text-sm font-bold text-ink/80 sm:text-base">
              {item}
              <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-accent" />
            </span>
          ))}
        </Marquee>

        <div className="mx-auto max-w-7xl space-y-20 px-4 pt-16 sm:px-6 lg:space-y-28 lg:px-8 lg:pt-24">
          {/* ── STATEMENT ── */}
          <div>
            <section className="reveal grid items-end gap-8 lg:grid-cols-[1.4fr_1fr]">
              {/* The page's visible H1 (the hero above is a product carousel, its titles are h2) */}
              <h1 className="font-display text-4xl font-bold leading-[1.35] text-ink text-balance sm:text-6xl sm:leading-[1.3]">
                {HEADLINE.map((words, line) => (
                  <span key={line} className={`lit-words block ${line ? 'text-accent' : ''}`}>
                    {words.map((w, i) => <Fragment key={i}><span style={{ '--i': line * HEADLINE[0].length + i } as React.CSSProperties}>{w}</span>{' '}</Fragment>)}
                  </span>
                ))}
              </h1>
              <div>
                <p className="max-w-md leading-relaxed text-muted">
                  بيلي ستور (Billy Store): تشكيلة ضخمة من ألعاب PS4 و PS5 واشتراكات PS Plus. تسليم رقمي خلال دقائق وخدمة عملاء على مدار الساعة.
                </p>
                <dl className="mt-6 flex gap-8">
                  {counters.map(({ n, label }) => (
                    <div key={label} className="flex flex-col-reverse">
                      <dt className="text-sm text-muted">{label}</dt>
                      <dd className="text-4xl font-bold text-ink"><NumberTicker value={n} /></dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>

            {/* ── CONSOLES: the first question every shopper has is "does it work on mine?" ── */}
            <nav aria-label="تسوق حسب الجهاز" className="reveal mt-12 grid gap-3 sm:grid-cols-3">
              {consoles.map(c => (
                <Link key={c.slug} href={`/${c.slug}`}
                  className="group flex min-h-24 items-center justify-between gap-4 rounded-3xl border border-line bg-surface p-5 text-ink transition-colors hover:border-ink sm:p-6">
                  <span>
                    <span className="block text-xl font-bold sm:text-2xl">{c.h1}</span>
                    <span className="mt-1 block text-sm tabular-nums text-muted">{c.count} منتج، من {c.from} ر.س</span>
                  </span>
                  <ArrowLeft size={22} className="shrink-0 text-muted transition-[translate,color] group-hover:-translate-x-1 group-hover:text-ink" aria-hidden="true" />
                </Link>
              ))}
            </nav>
          </div>

          {offers.length > 0 && (
            <Rail title="عروض وخصومات" href="/products?sort=discount" linkLabel="كل العروض"><Posters products={offers} catalog={products} /></Rail>
          )}

          {featured.length > 0 && (
            <Rail title="المنتجات المميزة" href="/products" linkLabel="عرض الكل"><Posters products={featured} catalog={products} /></Rail>
          )}

          {/* ── PS PLUS: one column per tier, every row a real catalogue item ── */}
          {subscriptions.length > 0 && (
            <section className="reveal aura">
              <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center">
                <Image src="/logos/ps-plus.png" alt="" width={640} height={618} sizes="80px" className="h-20 w-auto self-start" />
                <div className="flex-1">
                  <h2 className="font-display text-3xl font-bold text-ink sm:text-5xl">اشتراكات PS Plus</h2>
                  <p className="mt-2 max-w-xl leading-relaxed text-muted">اختر الباقة ونسخة جهازك، والتفعيل خلال دقائق.</p>
                </div>
                <Button href="/ps-plus" variant="secondary">كل الاشتراكات</Button>
              </div>

              <div className={`grid gap-4 ${tiers.length >= 3 ? 'lg:grid-cols-3' : tiers.length === 2 ? 'sm:grid-cols-2' : ''}`}>
                {tiers.map(({ tier, plans }, i) => (
                  <Spotlight key={tier} tone="gold" className="rounded-3xl">
                    <div className="p-6">
                      <p className="text-sm font-bold text-gold">PS Plus</p>
                      <h3 dir="ltr" className="text-end text-3xl font-bold text-ink">{tier}</h3>
                      <ul className="mt-5 space-y-2">
                        {plans.map(p => <PlanRow key={p.id} plan={p} />)}
                      </ul>
                    </div>
                    {i === tiers.length - 1 && <BorderBeam colorFrom="var(--gold-bg)" colorTo="#fff" size={110} duration={9} />}
                  </Spotlight>
                ))}
              </div>
              {untiered.length > 0 && <div className="rail focus-grid mt-6"><Posters products={untiered} /></div>}
            </section>
          )}

          {newest.length > 0 && (
            <Rail title="وصل حديثاً" href="/products" linkLabel="كل المنتجات"><Posters products={newest} catalog={products} /></Rail>
          )}

          {upcoming.length > 0 && (
            <Rail title="احجزها قبل إصدارها" href="/products?sort=newest" linkLabel="كل الجديد" flow={upcoming.length >= 5}><Posters products={upcoming} catalog={products} /></Rail>
          )}

          {/* ── WHY + HOW: bento (after the Aceternity / Magic UI bento grids) ── */}
          <section className="reveal">
            <h2 className="mb-8 font-display text-3xl font-bold text-ink sm:text-5xl">تشتري وأنت مطمئن</h2>
            <div className="grid gap-4 md:grid-cols-6">
              <Spotlight className="rounded-3xl md:col-span-4">
                <div className="flex h-full flex-col justify-between gap-10 p-6 sm:p-8">
                  <ShieldCheck size={40} className="text-accent" aria-hidden="true" />
                  <div>
                    <h3 className="text-2xl font-bold text-ink sm:text-3xl">ضمان استبدال مدى الحياة</h3>
                    <p className="mt-2 max-w-lg leading-relaxed text-muted">في الحالة النادرة التي تواجه فيها أي مشكلة، نستبدل المنتج خلال دقائق بدون أي تعقيدات.</p>
                  </div>
                </div>
              </Spotlight>
              <div className="flex flex-col justify-between gap-6 rounded-3xl bg-ink p-6 text-canvas-a sm:p-8 md:col-span-2">
                <p className="text-sm font-bold">متجر موثوق منذ</p>
                <p dir="ltr" className="text-end text-7xl font-bold leading-none">2017</p>
                <Link href="/about" className="inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline">
                  قصة بيلي ستور <ArrowLeft size={16} aria-hidden="true" />
                </Link>
              </div>
              {ASSURANCES.map(({ Icon, title, desc }) => (
                <Spotlight key={title} className="rounded-3xl md:col-span-2">
                  <div className="flex h-full flex-col justify-between gap-10 p-6 sm:p-8">
                    <Icon size={40} className="text-accent" aria-hidden="true" />
                    <div>
                      <h3 className="text-2xl font-bold text-ink">{title}</h3>
                      <p className="mt-2 leading-relaxed text-muted">{desc}</p>
                    </div>
                  </div>
                </Spotlight>
              ))}
            </div>

            <h2 className="mb-6 mt-16 font-display text-3xl font-bold text-ink sm:text-5xl">كيف تطلب؟</h2>
            <ol className="steps grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, i) => (
                <li key={step.title} style={{ '--i': i } as React.CSSProperties} className="relative rounded-3xl border border-line bg-surface p-6">
                  <span className="block text-5xl font-bold tabular-nums leading-none text-accent">{i + 1}</span>
                  <h3 className="mb-1.5 mt-5 text-lg font-bold text-ink">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-muted">{step.desc}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* ── CONTACT ── */}
          <section className="reveal-panel relative overflow-hidden rounded-4xl border border-line bg-surface px-6 py-14 text-center sm:px-10 sm:py-20">
            <CoverWall products={wall} />
            <div className="absolute inset-0 bg-[radial-gradient(55%_65%_at_50%_50%,rgb(var(--canvas-a-rgb)/.94)_35%,rgb(var(--canvas-a-rgb)/.55))]" aria-hidden="true" />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_0%,rgb(var(--brand-rgb)/.25),transparent_70%)]" aria-hidden="true" />
            <div className="relative">
              <h2 className="font-display text-4xl font-bold text-ink sm:text-6xl">جاهز تبدأ تلعب؟</h2>
              <p className="mx-auto mt-4 max-w-md text-muted">تواصل معنا الآن واحصل على أفضل صفقة</p>
              <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                <Button href={whatsappLink(GENERAL_INQUIRY)} external variant="whatsapp" size="lg" icon={<WhatsAppIcon />}>واتساب</Button>
                <Button href={INSTAGRAM_URL} external variant="secondary" size="lg" icon={<InstagramIcon className="h-5 w-5 text-pink-400" />}>إنستقرام</Button>
                <Button href={TELEGRAM_URL} external variant="secondary" size="lg" icon={<TelegramIcon className="h-5 w-5 text-sky-400" />}>تيليجرام</Button>
              </div>
            </div>
            <BorderBeam size={140} duration={12} />
          </section>
        </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
