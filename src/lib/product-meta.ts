/**
 * Facts read out of a catalogue row: platform, clean title, preorder state, PS4/PS5 twin,
 * related games, search text. Pure functions with no runtime imports, so
 * `node --experimental-strip-types src/lib/product-meta.check.mjs` can test them.
 */
export type Platform = 'PS5' | 'PS4';

interface Named { id: number; name: string; category: string; release_date?: string | null }

/**
 * Platforms from the name ("… [PS5]", "… (PS4)", "… PS4"). Store convention: a game whose name
 * carries no platform tag is PS5-only. An untagged subscription is not tied to one console.
 */
export function platformsOf(p: { name: string; category: string }): Platform[] {
  const ps4 = /\bPS4\b/i.test(p.name);
  const ps5 = /\bPS5\b/i.test(p.name);
  if (!ps4 && !ps5) return p.category === 'subscription' ? ['PS5', 'PS4'] : ['PS5'];
  return [...(ps5 ? ['PS5' as const] : []), ...(ps4 ? ['PS4' as const] : [])];
}

/** Name without the platform tag and the PREORDER marker; both are shown as badges instead. */
export function titleOf(name: string): string {
  return withoutPreorderTag(name)
    .replace(/\s*[[(]\s*PS[45](\s*[&+/,]\s*PS[45])?\s*[\])]/gi, '')
    .replace(/\s+PS[45]\s*$/i, '')
    .trim() || name;
}

/** Today in Saudi Arabia (UTC+3, no DST) as YYYY-MM-DD. */
export const riyadhToday = (now = Date.now()) => new Date(now + 3 * 3600_000).toISOString().slice(0, 10);

/** A real calendar date as YYYY-MM-DD, else null: imports can store anything ("2027", an Excel serial), and formatting that would throw. */
export function validDate(date: string | null | undefined): string | null {
  const day = date?.slice(0, 10) ?? '';
  const time = /^\d{4}-\d{2}-\d{2}$/.test(day) ? Date.parse(`${day}T00:00:00Z`) : NaN;
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(day) ? day : null;
}

/** Not released yet. The date decides, because names keep "PREORDER" after launch; the name is only used when there is no date. */
export function isPreorder(p: { name: string; release_date?: string | null }, today = riyadhToday()): boolean {
  const date = validDate(p.release_date);
  return date ? date > today : /\bPRE-?ORDER\b/i.test(p.name);
}

/** 'unknown' = a game with no release date: we can't tell whether it is out, so no page may promise delivery. */
export type Availability = 'available' | 'preorder' | 'unknown';
export function availabilityOf(p: { name: string; category: string; release_date?: string | null }, today?: string): Availability {
  if (isPreorder(p, today)) return 'preorder';
  return p.category === 'games' && !validDate(p.release_date) ? 'unknown' : 'available';
}

/** The name without its PREORDER marker, which stays in the data after launch; Availability is what pages show. */
export const withoutPreorderTag = (name: string) => name.replace(/\s*\bPRE-?ORDER\b/gi, '').trim() || name;

/** "15 يناير 2027" (Gregorian, Latin digits like every price on the site) */
export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${date.slice(0, 10)}T00:00:00Z`));
}

/** "PS Plus Extra 12 Months [PS4]" → "12 شهرًا"; null when the name has no duration. */
export function durationOf(name: string): string | null {
  const m = name.match(/(\d+)\s*(?:months?\b|شهر|أشهر|اشهر)/i);
  if (!m) return null;
  const n = Number(m[1]);
  return n === 1 ? 'شهر' : n === 2 ? 'شهران' : n <= 10 ? `${n} أشهر` : `${n} شهرًا`;
}

// ── Search ──────────────────────────────────────────────────────────────────

const ROMAN: Record<string, string> = { ii: '2', iii: '3', iv: '4', v: '5', vi: '6', vii: '7', viii: '8', ix: '9' };

/**
 * Folds text so that different spellings of the same thing compare equal: case, accents, harakat,
 * hamza forms, ة/ه, ى/ي, Arabic digits, roman numerals, punctuation. Arabic has no letter for the
 * hard G, so shoppers write قراند / جراند / غراند: all fold to ق.
 */
export function fold(text: string): string {
  return text
    .replace(/[™®©]/g, '')
    .normalize('NFKD') // also splits أ إ آ ؤ ئ into the bare letter + a combining mark
    .toLowerCase()
    .replace(/[\p{M}ـ'’]/gu, '')
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06f0))
    .replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/[جغگڨ]/g, 'ق').replace(/ڤ/g, 'ف').replace(/پ/g, 'ب')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\b(viii|vii|vi|iv|v|iii|ii|ix)\b/g, r => ROMAN[r]);
}

/** Query → tokens. "سوني 5" / "بلايستيشن 5" mean the console, not a sequel number. */
export function queryTokens(query: string): string[] {
  return fold(query)
    .replace(/(سوني|بلايستيشن|بلاي ستيشن|بلاستيشن|playstation|بي اس|ps) ?([45])(?!\d)/g, ' ps$2 ')
    .split(' ')
    .filter(t => t && t !== 'لعبه' && t !== 'العاب' && t !== 'سعر');
}

/** Every token must appear. Numbers match whole words only, so "gta 6" doesn't hit "2026". `text` must already be folded. */
export function matches(text: string, tokens: string[]): boolean {
  const words = text.split(' ');
  const squashed = words.join('');
  return tokens.every(t => {
    if (/^(\d+|ps[45])$/.test(t)) return words.includes(t);
    if (text.includes(t) || (t.length >= 4 && squashed.includes(t))) return true; // "سبايدرمان"
    const glued = t.match(/^(\D+)(\d+)$/); // "rdr2", "gta6"
    return !!glued && words.includes(glued[1]) && words.includes(glued[2]);
  });
}

/**
 * Descriptions are prose, so a token must start a word there (after ال, وال, لل…), and up to three
 * letters must be the whole word: otherwise "ون" and "رد" hit the middle of unrelated words.
 */
export function matchesProse(text: string, tokens: string[]): boolean {
  const words = text.split(' ');
  return tokens.every(t => words.some(w => [w, w.replace(/^([وفبك]?ال|لل)/, '')].some(x => t.length > 3 ? x.startsWith(t) : x === t)));
}

// ── Links between products ──────────────────────────────────────────────────

/** The same title on the other console, if the store sells it (editions never pair with each other). */
export function twinOf<T extends Named>(product: Named, all: T[]): T | null {
  const key = fold(titleOf(product.name));
  const own = platformsOf(product);
  return all.find(p => p.id !== product.id && p.category === product.category
    && fold(titleOf(p.name)) === key && !platformsOf(p).some(x => own.includes(x))) ?? null;
}

/** First product of each title, so a 12-card rail doesn't spend two cards on the PS4 and PS5 versions of one game. */
export function onePerTitle<T extends Named>(list: T[]): T[] {
  const seen = new Set<string>();
  return list.filter(p => {
    const title = fold(titleOf(p.name));
    return !seen.has(title) && seen.add(title);
  });
}

const GENERIC = new Set('the of and a an in to for edition deluxe ultimate complete definitive enhanced special gold bundle collection trilogy remastered remake dlc game year directors cut pass expansion world vs x ps4 ps5 preorder plus months'.split(' '));
const nameWords = (name: string) => fold(titleOf(name)).split(' ').filter(w => w.length > 1 && !GENERIC.has(w));

/**
 * Up to `count` suggestions for the same console: same series first, then the games released right
 * after this one. That second part is a ring over the whole catalogue, and it always gets at least
 * two slots, so every product page is linked from other product pages (the grids only render 24).
 */
export function relatedTo<T extends Named>(product: T, all: T[], count = 8): T[] {
  const own = platformsOf(product);
  const twin = twinOf(product, all);
  const ring = all
    .filter(p => p.category === product.category && platformsOf(p).some(x => own.includes(x)))
    .sort((a, b) => (b.release_date ?? '').localeCompare(a.release_date ?? '') || a.id - b.id);
  const at = ring.findIndex(p => p.id === product.id);
  const next = [...ring.slice(at + 1), ...ring.slice(0, Math.max(at, 0))].filter(p => p.id !== twin?.id);

  // Same series = same first meaningful word ("Resident …", "Call …"); more shared words rank higher
  const mine = nameWords(product.name);
  const series = next
    .map(p => ({ p, theirs: nameWords(p.name) }))
    .filter(x => x.theirs[0] === mine[0])
    .map(({ p, theirs }) => ({ p, shared: theirs.filter(w => !/^\d+$/.test(w) && mine.includes(w)).length }))
    .sort((a, b) => b.shared - a.shared)
    .map(x => x.p)
    .slice(0, count - 2);
  return [...series, ...next.filter(p => !series.includes(p))].slice(0, count);
}
