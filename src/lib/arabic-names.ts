/**
 * Arabic names Saudi shoppers type into Google for games the catalogue lists in English
 * ("فيفا 26" ~6.6k searches/month vs "fc 26 ps5" ~480; OpenSEO keyword data, 2026-11-14).
 * Shown under the product H1, prepended to the <title>, and matched by the store search.
 * Order matters: the first pattern that matches wins (e.g. GTA VI before GTA V).
 * ponytail: hand-kept list of the high-demand titles only; add a row when a new big release lands.
 */
const NAMES: [RegExp, string | ((m: RegExpMatchArray) => string)][] = [
  [/\bFC (\d{2})\b/i, m => `فيفا ${m[1]}`],
  [/Black Ops 7/i, 'بلاك اوبس 7'],
  [/Black Ops 6/i, 'بلاك اوبس 6'],
  [/Black Ops Cold War/i, 'بلاك اوبس كولد وار'],
  [/Grand Theft Auto VI/i, 'قراند 6'],
  [/Grand Theft Auto V\b/i, 'قراند 5'],
  [/Spider-Man 2/i, 'سبايدر مان 2'],
  [/Spider-Man Miles Morales/i, 'سبايدر مان مايلز موراليس'],
  [/Battlefield 6/i, 'باتلفيلد 6'],
  [/Ghost of Y[oō]tei/i, 'قوست اوف يوتي'],
  [/Ghost of Tsushima/i, 'قوست اوف تسوشيما'],
  [/God of War Ragnar/i, 'قود اوف وار راجناروك'],
  [/God of War 2018/i, 'قود اوف وار'],
  [/Red Dead Redemption 2/i, 'ريد ديد ريدمبشن 2'],
  [/Gran Turismo 7/i, 'قران تورزمو 7'],
  [/Mortal Kombat 1\b/i, 'مورتال كومبات 1'],
  [/Mortal Kombat 11/i, 'مورتال كومبات 11'],
  [/Tekken 8/i, 'تيكن 8'],
  [/Elden Ring Nightreign/i, 'الدن رينق نايت رين'],
  [/Elden Ring/i, 'الدن رينق'],
  [/Minecraft/i, 'ماين كرافت'],
  [/It Takes Two/i, 'ات تيكس تو'],
  [/Resident Evil Village/i, 'رزدنت ايفل فيليج'],
  [/Resident Evil (\d)/i, m => `رزدنت ايفل ${m[1]}`],
  [/Assassin's Creed Shadows/i, 'اساسنز كريد شادوز'],
  [/Assassin's Creed Mirage/i, 'اساسنز كريد ميراج'],
  [/Assassin's Creed Valhalla/i, 'اساسنز كريد فالهالا'],
  [/Assassin's Creed/i, 'اساسنز كريد'],
  [/WWE 2K(\d{2})/i, m => `المصارعة WWE 2K${m[1]}`],
  [/Modern Warfare 4\b/i, 'مودرن وارفير 4'],
  [/Modern Warfare (III|3)\b/i, 'مودرن وارفير 3'],
  [/Modern Warfare (II|2)\b/i, 'مودرن وارفير 2'],
  [/Modern Warfare/i, 'مودرن وارفير'],
  [/Call of Duty/i, 'كول اوف ديوتي'],
  [/Captain Tsubasa/i, 'كابتن ماجد'],
  [/Hogwarts Legacy/i, 'هوقورتس ليقاسي'],
  [/The Last of Us Part II/i, 'ذا لاست اوف اس 2'],
  [/The Last of Us/i, 'ذا لاست اوف اس'],
  [/UNCHARTED/i, 'انشارتد'],
  [/Horizon Forbidden West/i, 'هورايزن فوربيدن ويست'],
  [/Forza Horizon (\d)/i, m => `فورزا هورايزن ${m[1]}`],
  [/Cyberpunk 2077/i, 'سايبر بانك'],
  [/Witcher 3/i, 'ذا ويتشر 3'],
  [/Black Myth Wukong/i, 'بلاك ميث ووكونق'],
  [/Street Fighter 6/i, 'ستريت فايتر 6'],
  [/DRAGON BALL/i, 'دراغون بول'],
  [/NARUTO/i, 'ناروتو'],
  [/Need for Speed/i, 'نيد فور سبيد'],
  [/\bF1 (\d{2})\b/i, m => `فورمولا 1 20${m[1]}`],
  [/NBA 2K(\d{2})/i, m => `ان بي اي 2K${m[1]}`],
  [/UFC\D*(\d)/i, m => `يو اف سي ${m[1]}`],
  [/Crash/i, 'كراش'],
  [/SONIC/i, 'سونيك'],
  [/SpongeBob/i, 'سبونج بوب'],
  [/Batman/i, 'باتمان'],
  [/Mafia/i, 'مافيا'],
  [/FAR CRY/i, 'فار كراي'],
  [/Days Gone/i, 'دايز قون'],
  [/Bloodborne/i, 'بلودبورن'],
  [/Sekiro/i, 'سيكيرو'],
  [/Dying Light/i, 'داينق لايت'],
  [/HITMAN/i, 'هتمان'],
  [/METAL GEAR SOLID/i, 'ميتل قير سوليد'],
  [/SILENT HILL/i, 'سايلنت هيل'],
  [/Monster Hunter/i, 'مونستر هنتر'],
  [/HELLDIVERS 2/i, 'هيلدايفرز 2'],
  [/Split Fiction/i, 'سبليت فيكشن'],
  [/A Way Out/i, 'اي واي اوت'],
  [/Red Dead Redemption/i, 'ريد ديد ريدمبشن'],
  [/Tomb Raider/i, 'تومب رايدر'],
  [/\bBully\b/i, 'بولي'],
  [/Attack on Titan (\d)/i, m => `هجوم العمالقة ${m[1]}`],
  [/Marvel.s Wolverine/i, 'وولفرين'],
  [/ASTRO BOT/i, 'استرو بوت'],
  [/Stellar Blade/i, 'ستيلر بليد'],
  [/Demon Slayer/i, 'قاتل الشياطين'],
  [/BLEACH/i, 'بليتش'],
  [/FINAL FANTASY/i, 'فاينل فانتسي'],
  [/Dark Souls/i, 'دارك سولز'],
  [/Devil May Cry 5/i, 'ديفل ماي كراي 5'],
  [/Harry Potter/i, 'هاري بوتر'],
  [/STAR WARS/i, 'ستار وورز'],
  [/Sleeping Dogs/i, 'سليبنق دوقز'],
  [/Outlast/i, 'اوت لاست'],
  [/The Forest/i, 'ذا فورست'],
  [/Until Dawn 2/i, 'انتل داون 2'],
  [/Injustice 3/i, 'انجستس 3'],
  [/Cuphead/i, 'كب هيد'],
  [/Little Nightmares/i, 'ليتل نايتميرز'],
  [/Flight Simulator/i, 'محاكي الطيران'],
  [/\b007\b/, 'جيمس بوند 007'],
];

/** Search-only synonyms (abbreviations, nicknames, other spellings); never displayed. */
const ALIASES: [RegExp, string][] = [
  [/PS Plus Essential/i, 'اساسي اسنشال ايسنشال'],
  [/PS Plus Extra/i, 'اضافي اكسترا'],
  [/PS Plus Deluxe/i, 'فاخر ديلوكس ديلكس'],
  [/\bLEGO\b/i, 'ليقو'],
  [/Grand Theft Auto/i, 'gta قتا جي تي اي حرامي السيارات'],
  [/EA SPORTS FC/i, 'fifa fc كرة قدم كورة'],
  [/Call of Duty/i, 'cod كود كولد'],
  [/Black Ops/i, 'bo بلاك اوبس'],
  [/Modern Warfare/i, 'mw'],
  [/Red Dead Redemption/i, 'rdr رد ديد'],
  [/God of War/i, 'gow قود اوف وور'],
  [/Resident Evil/i, 're ريزدنت ايفل'],
  [/Elden Ring/i, 'ايلدن رينق'],
  [/Hogwarts/i, 'هاري بوتر هوقوورتس'],
  [/Assassin/i, 'اساسن كريد'],
  [/Need for Speed/i, 'nfs'],
  [/The Last of Us/i, 'tlou لاست اوف اس'],
  [/Mortal Kombat/i, 'mk'],
  [/WWE/i, 'مصارعة المصارعة'],
  [/NBA/i, 'كرة سلة السلة'],
  [/TopSpin/i, 'تنس'],
  [/Yakuza|Like a Dragon/i, 'ياكوزا'],
  [/Persona/i, 'بيرسونا'],
  [/Minecraft/i, 'ماينكرافت'],
  [/Ghost of/i, 'قوست'],
  [/Attack on Titan/i, 'اتاك اون تايتن'],
];

export function arabicNameOf(name: string): string | null {
  for (const [re, ar] of NAMES) {
    const m = name.match(re);
    if (m) return typeof ar === 'string' ? ar : ar(m);
  }
  return null;
}

/**
 * Everything a shopper might type for a product: its name, every matching Arabic name and synonym
 * (not only the displayed one: Black Ops 7 is also "كول اوف ديوتي"), and the console.
 */
export function searchNames(p: { name: string; category: string }): string {
  const arabic = NAMES.flatMap(([re, ar]) => {
    const m = p.name.match(re);
    return m ? [typeof ar === 'string' ? ar : ar(m)] : [];
  });
  const aliases = ALIASES.filter(([re]) => re.test(p.name)).map(([, a]) => a);
  const extra = p.category === 'subscription' ? 'اشتراك سوني بلايستيشن بلس plus شهر شهور اشهر' + (/\b12 months?\b/i.test(p.name) ? ' سنة سنوي' : '') : '';
  const platform = /\bPS[45]\b/i.test(p.name) ? '' : p.category === 'subscription' ? 'ps4 ps5' : 'ps5';
  return [p.name, ...arabic, ...aliases, extra, platform].join(' ');
}
