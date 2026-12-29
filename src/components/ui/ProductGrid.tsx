'use client';
import { memo, useLayoutEffect, useState } from 'react';
import ProductCard from './ProductCard';
import Button from './Button';
import type { CardProduct } from '@/lib/catalog';

const MemoCard = memo(ProductCard);
const PAGE_SIZE = 24;

// يعرض أول 24 كرت فقط بالـHTML الأولي ثم "عرض المزيد" — بدل رندر ~485 كرت دفعة وحدة (2MB HTML).
// الصفحات الأخرى تبقى قابلة للاكتشاف عبر الـsitemap. المستهلك يمرّر key يتغير مع الفلتر ليرجع العدّاد للبداية.
export default function ProductGrid({ products }: { products: CardProduct[] }) {
  const [shown, setShown] = useState(PAGE_SIZE);
  // Only cards added by the button animate in: cards restored on Back must be there at once
  const [firstNew, setFirstNew] = useState(Infinity);
  const remaining = products.length - shown;

  // The open row count lives in the history entry, so Back from a product page lands on the same card
  // instead of a 24-card page too short to scroll to it. ProductsBrowser clears it when a filter changes.
  useLayoutEffect(() => {
    if (window.history.state?.shown > PAGE_SIZE) setShown(window.history.state.shown);
  }, []);
  const showMore = () => {
    setFirstNew(shown);
    setShown(shown + PAGE_SIZE);
    window.history.replaceState({ ...window.history.state, shown: shown + PAGE_SIZE }, '');
  };

  return (
    <>
      <div className="focus-grid grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
        {products.slice(0, shown).map((product, i) => (
          // content-visibility: المتصفح يتخطى layout/paint للكروت خارج الشاشة
          <div key={product.id} className={`h-full ${i >= firstNew ? 'animate-rise' : ''}`}
            style={i < 8 ? undefined : { contentVisibility: 'auto', containIntrinsicSize: 'auto 280px', animationDelay: i >= firstNew ? `${(i - firstNew) * 30}ms` : undefined }}>
            <MemoCard product={product} priority={i === 0} />
          </div>
        ))}
      </div>
      {remaining > 0 && (
        <div className="mt-10 flex justify-center">
          <Button variant="secondary" onClick={showMore}>
            عرض المزيد ({remaining})
          </Button>
        </div>
      )}
    </>
  );
}
