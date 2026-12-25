'use client';
import { startTransition } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/layout/Navbar';
import Button from '@/components/ui/Button';
import { WhatsAppIcon } from '@/components/ui/BrandIcons';
import { whatsappLink, GENERAL_INQUIRY } from '@/lib/contact';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  // reset() alone re-renders the failed payload; refresh() asks the server again
  const retry = () => startTransition(() => { router.refresh(); reset(); });

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-32">
        <div className="max-w-md text-center">
          <h1 className="text-3xl font-bold text-ink">تعذّر تحميل الصفحة</h1>
          <p className="mb-8 mt-3 leading-relaxed text-muted">حدث خطأ مؤقت من عندنا. جرّب مرة ثانية، أو راسلنا على واتساب ونكمل طلبك هناك.</p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Button onClick={retry}>إعادة المحاولة</Button>
            <Button href={whatsappLink(GENERAL_INQUIRY)} external variant="whatsapp" icon={<WhatsAppIcon />}>واتساب</Button>
          </div>
        </div>
      </main>
    </div>
  );
}
