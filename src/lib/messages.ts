import { platformsOf, type Availability } from './product-meta';

const OPENING: Record<Availability, string> = {
  available: 'مرحباً، أريد الاستفسار عن:',
  preorder: 'مرحباً، أريد الاستفسار عن الحجز المسبق:',
  unknown: 'مرحباً، هل هذه اللعبة متوفرة؟',
};

/** The console gets its own line: a name without a tag means PS5, and the shopper can't know that. */
export function buildInquiryMessage(p: { name: string; category: string; availability: Availability }, price: number): string {
  return `${OPENING[p.availability]}\n🎮 ${p.name}\n🕹️ الجهاز: ${platformsOf(p).join(' أو ')}\n💰 السعر: ${price} ريال`;
}

/** What the WhatsApp button says for each state. */
export const ORDER_LABEL: Record<Availability, string> = { available: 'اطلب', preorder: 'احجز', unknown: 'اسأل عن التوفر' };
