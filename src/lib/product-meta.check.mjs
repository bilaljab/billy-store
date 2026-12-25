// Runnable check: `node --experimental-strip-types src/lib/product-meta.check.mjs`
import assert from 'node:assert/strict';
import { platformsOf, titleOf, isPreorder, riyadhToday, durationOf, fold, queryTokens, matches, twinOf, relatedTo, onePerTitle, validDate, availabilityOf, withoutPreorderTag, matchesProse } from './product-meta.ts';
import { searchNames, arabicNameOf } from './arabic-names.ts';

const game = (id, name, release_date = null) => ({ id, name, category: 'games', release_date });
const sub = (id, name) => ({ id, name, category: 'subscription', release_date: null });

// platform: untagged game = PS5 only (store convention), untagged subscription = both
assert.deepEqual(platformsOf(game(1, 'Battlefield 6')), ['PS5']);
assert.deepEqual(platformsOf(game(1, 'Mortal Kombat 11 Ultimate PS4')), ['PS4']);
assert.deepEqual(platformsOf(game(1, 'X PS4 & PS5')), ['PS5', 'PS4']);
assert.deepEqual(platformsOf(sub(1, 'PS Plus Extra 12 Months [PS4]')), ['PS4']);
assert.deepEqual(platformsOf(sub(1, 'PS Plus Essential - شهر')), ['PS5', 'PS4']);

// clean title
assert.equal(titleOf('F1 24 [PS4]'), 'F1 24');
assert.equal(titleOf('Fable [PS5] PREORDER'), 'Fable');
assert.equal(titleOf('Ghost of Yōtei [PS5] (Yotei)'), 'Ghost of Yōtei (Yotei)');
assert.equal(titleOf('Mortal Kombat 11 Ultimate PS5'), 'Mortal Kombat 11 Ultimate');
assert.equal(titleOf('PS5'), 'PS5');

// preorder: the date wins over a stale name, and the day rolls over at midnight in Riyadh
assert.equal(isPreorder(game(1, 'Fable [PS5] PREORDER', '2027-02-23'), '2026-12-25'), true);
assert.equal(isPreorder(game(1, 'Attack on Titan 3 [PS5] PREORDER', '2026-12-10'), '2026-12-25'), false);
assert.equal(isPreorder(game(1, 'Fable', '2027-02-23'), '2027-02-23'), false);
assert.equal(isPreorder(game(1, 'Fable PREORDER'), '2026-12-25'), true);
assert.equal(isPreorder(game(1, 'Fable'), '2026-12-25'), false);
for (const bad of ['46050', '15/01/2027', '2026-13-01', '2026-02-30', '2027', '', null]) assert.equal(validDate(bad), null, String(bad));
assert.equal(validDate('2027-01-15T00:00:00Z'), '2027-01-15');
assert.equal(availabilityOf(game(1, 'Atomic Heart 2')), 'unknown', 'an undated game must not promise delivery');
assert.equal(availabilityOf(game(1, 'Fable', '2027')), 'unknown');
assert.equal(availabilityOf(game(1, 'Fable PREORDER')), 'preorder');
assert.equal(availabilityOf(game(1, 'Fable', '2020-01-01')), 'available');
assert.equal(availabilityOf(sub(1, 'PS Plus Extra 12 Months [PS4]')), 'available');
assert.equal(withoutPreorderTag('Attack on Titan 3 [PS5] PREORDER'), 'Attack on Titan 3 [PS5]');
assert.equal(riyadhToday(Date.UTC(2026, 11, 24, 21, 0)), '2026-12-25');

assert.equal(durationOf('PS Plus Extra 12 Months [PS4]'), '12 شهرًا');
assert.equal(durationOf('PS Plus Essential 1 Month'), 'شهر');
assert.equal(durationOf('PS Plus Essential 3 Months'), '3 أشهر');
assert.equal(durationOf('Battlefield 6'), null);

// search
const hit = (query, name, category = 'games') => matches(fold(searchNames({ name, category })), queryTokens(query));
assert.ok(hit('فيفا ٢٦', 'EA SPORTS FC 26 [PS5]'));
assert.ok(hit('fifa 26', 'EA SPORTS FC 26 [PS5]'));
assert.ok(hit('fc26', 'EA SPORTS FC 26 [PS5]'));
assert.ok(!hit('fc26', 'EA SPORTS FC 25 (FIFA 25) [PS5]'));
assert.ok(hit('فيفا 26 سوني 4', 'EA SPORTS FC 26 [PS4]'));
assert.ok(!hit('فيفا 26 سوني 4', 'EA SPORTS FC 26 [PS5]'));
assert.ok(hit('gta 6', 'Grand Theft Auto VI (GTA)'));
assert.ok(hit('gta6', 'Grand Theft Auto VI (GTA)'));
assert.ok(hit('rdr2', 'Red Dead Redemption 2 [PS5]'));
assert.ok(!hit('rdr2', 'Red Dead Redemption Remastered [PS5]'));
assert.ok(hit('gta v', 'Grand Theft Auto V [PS4]'));
assert.ok(!hit('gta 6', 'Grand Theft Auto V [PS4]'));
for (const q of ['قراند ٦', 'جراند 6', 'غراند 6']) assert.ok(hit(q, 'Grand Theft Auto VI (GTA)'), q);
assert.ok(hit('سبايدرمان', "Marvel's Spider-Man 2 [PS5] (SpiderMan 2)"));
assert.ok(hit('كول أوف ديوتي', 'Call of Duty: Black Ops 7 [PS5]'));
assert.ok(hit('اساسنز', "Assassin's Creed Mirage [PS4]"));
assert.ok(hit('assassins creed', "Assassin's Creed Mirage [PS4]"));
assert.ok(hit('اشتراك بلس', 'PS Plus Extra 12 Months [PS4]', 'subscription'));
assert.ok(hit('بلس سنة', 'PS Plus Extra 12 Months [PS4]', 'subscription'));
assert.ok(hit('resident evil 4', 'Resident Evil 4 Remake [PS4]'));
assert.ok(!hit('resident evil 4', 'Resident Evil 2 [PS4]'), 'the 4 of PS4 is not a sequel number');
for (const q of ['بلس اكسترا', 'بلس إضافي', 'سوني بلس', 'اشتراك سوني', 'اشتراك 12 شهر', 'اشتراك شهر']) assert.ok(hit(q, 'PS Plus Extra 12 Months [PS4]', 'subscription'), q);
assert.ok(!hit('بلس فاخر', 'PS Plus Extra 12 Months [PS4]', 'subscription'));
assert.ok(hit('جي تي اي 6', 'Grand Theft Auto VI (GTA)'));
assert.ok(hit('رد ديد', 'Red Dead Redemption 2 [PS4]'));
assert.ok(hit('قود اوف وور', 'God of War Ragnarök [PS5]'));
const prose = (q, text) => matchesProse(fold(text), queryTokens(q));
assert.ok(prose('سباق', 'أفضل السباقات') && prose('رعب', 'لعبة الرعب') && !prose('ون بيس', 'بدون رئيس') && !prose('رد', 'فرد'));
assert.ok(!hit('zzz', 'Battlefield 6'));
assert.equal(arabicNameOf('Call of Duty: Modern Warfare 4 (CoD MW 4) [PS5]'), 'مودرن وارفير 4');
assert.equal(arabicNameOf('Call of Duty: Modern Warfare III [PS5]'), 'مودرن وارفير 3');
assert.equal(arabicNameOf('Grand Theft Auto V [PS4]'), 'قراند 5');

// twins: other console only, same edition only, punctuation and ® ignored
const all = [
  game(1, 'Call of Duty®: Black Ops (PS4)', '2010-11-09'), game(2, 'Call of Duty: Black Ops (PS5)', '2010-11-09'),
  game(3, 'Call of Duty: Black Ops II (PS5)', '2012-11-13'), game(4, 'Forza Horizon 5', '2025-04-29'),
  game(5, 'Forza Horizon 5 Premium', '2025-04-29'), game(6, 'ILL', '2026-01-01'), game(7, 'ILL', '2026-01-01'),
  sub(8, 'PS Plus Extra 12 Months [PS4]'), sub(9, 'PS Plus Extra 12 Months [PS5]'), sub(10, 'PS Plus Deluxe 12 Months [PS5]'),
];
assert.equal(twinOf(all[0], all).id, 2);
assert.equal(twinOf(all[1], all).id, 1);
assert.equal(twinOf(all[3], all), null);
assert.equal(twinOf(all[5], all), null, 'a duplicate on the same console is not a twin');
assert.equal(twinOf(all[7], all).id, 9);

assert.deepEqual(onePerTitle([all[1], all[2], all[0], all[3]]).map(p => p.id), [2, 3, 4], 'first of each title, order kept');

// related: same console, never itself or its twin, series first, and every product is linked by another
const rel = relatedTo(all[1], all, 3).map(p => p.id);
assert.equal(rel[0], 3);
assert.ok(!rel.includes(1) && !rel.includes(2));
const many = Array.from({ length: 60 }, (_, i) => game(i + 1, `Call of Duty ${i} [PS5]`, `20${10 + (i % 15)}-01-01`));
const linked = new Set(many.flatMap(p => relatedTo(p, many).map(r => r.id)));
assert.equal(linked.size, many.length);

console.log('product-meta ok');
