/**
 * Merge Beasts 1.7: the Land of the Giants, the fourth world for beasts (Sam, 4 Dec 2026).
 *
 * It works the way the Interstellar Comet does (comet.js), with giants in place of comet beasts:
 *
 * - It opens at comet prestige 5 ("unlock it after getting to prestige 5 in comet world").
 * - Its beasts are the sixteen egg giants of giants.js, Super Rare to Cosmic, Tiers 1 to 20 in four
 *   life stages. They come from giant eggs, not crates: eggs fall slowly on its meadow, and comet
 *   shards buy more ("again u need shards fore eggs").
 * - Fusion, not merging: two giants of one tier wrap themselves in a stone cocoon and come out a tier
 *   up, as the rarer of the two; two Tier 20 Dark Matter giants make a Cosmic one.
 * - Its own essence and prestige (0 to 10), its upgrades bought with comet shards, and Rumblebelly
 *   in its shop too.
 *
 * game.js treats the comet and this land alike as "egg worlds" (eggMod); this module has the same
 * shape as window.COMET. Its achievements (ACH) live on the Comet tab of the achievements sheet.
 */
(() => {
  if (typeof GIANTS === 'undefined') return;
  const SPECIES = GIANTS.SPECIES, BY_ID = GIANTS.BY_ID, idOf = GIANTS.idOf, stageOf = GIANTS.stageOf;
  const RARITY_ORDER = ['SUPER_RARE', 'ULTRA_RARE', 'LEGENDARY', 'GODLY', 'DARK_MATTER', 'COSMIC'];
  const STAGE_WORD = GIANTS.STAGE_WORD;

  // ------------------------------------------------------------------ its own numbers
  const PRESTIGE_MAX = 10;
  // (A giant earns two and a half times what a comet beast of its tier and rarity does, so the targets
  // are three times the comet's: much the comet's pace, a little slower, as the later world.)
  const PRESTIGE_TARGETS = [6e10, 3e12, 3e13, 3e15, 6e16, 6e17, 3e19, 3e20, 7.5e20, 3e21];
  const BIOMES = ['Giants\' Foothills', 'The Boneyard', 'Mossback Valley', 'The Drowned Fen', 'Ember Barrows', 'Thunder Steppe', 'Geode Deeps', 'Rimewall Peaks', 'Moonfall Basin', 'The Sunken Shrines', 'The Titans\' Throne'];
  const EGG_ODDS = [['SUPER_RARE', 55], ['ULTRA_RARE', 27], ['LEGENDARY', 12], ['GODLY', 5], ['DARK_MATTER', 0.8], ['COSMIC', 0.2]];
  /** Comet shards for a giant egg, and for one sure to hatch at Tier 10. */
  const SHARDS_PER_EGG = 200;
  const SHARDS_PER_EGG10 = 8000;
  /** Its upgrades' prices in comet shards, level by level (about double the comet's). */
  const SHARD_PRICES = {
    meadowCapacity: [500, 900, 1600, 3000, 5000],
    crateSpeed: [300, 500, 800, 1400, 2400, 4000],
    crateQuality: [800, 2000, 5000],
    autoCollector: [200, 400, 1000],
    essenceMagnet: [120, 300, 600],
    fusionSpeed: [600, 1100, 2000, 3500, 6000],
  };
  /** Where game.js saves this world's things. */
  const KEYS = { branch: 'giantsSystem', cocoons: 'giantCocoons', bank: 'giantEggBank', bank10: 'giantEggBank10', stats: 'giantStats', intro: 'giantIntroSeen', unlocked: 'giantsUnlocked' };

  const cometPrestige = () => (state.currentSolarSystem === 'comet' ? state.prestigeLevel : (state.cometSystem || {}).prestigeLevel) || 0;
  const unlocked = () => state.currentSolarSystem === 'giants' || !!state.giantsUnlocked || cometPrestige() >= 5;
  const inGiants = () => state.currentSolarSystem === 'giants' && !state.inBeastHub;

  const PREMIUM_EGG_ODDS = EGG_ODDS.filter(([r]) => RARITY_ORDER.indexOf(r) >= 1);
  const pick = (odds) => {
    const total = odds.reduce((a, [, w]) => a + w, 0);
    let x = Math.random() * total;
    for (const [r, w] of odds) { x -= w; if (x <= 0) return r; }
    return odds[0][0];
  };
  const ofRarity = (rarity, tier) => {
    const pool = SPECIES.filter((s) => s.rarity === rarity);
    return idOf(pool[Math.floor(Math.random() * pool.length)].id, Math.max(1, Math.min(20, tier)));
  };
  /** A hatched giant, as a comet egg hatches (comet.js hatch): higher with Egg Quality and prestige. */
  function hatch(premium = false, minTier = 0, maxTier = 0) {
    const rarity = pick(premium ? PREMIUM_EGG_ODDS : EGG_ODDS);
    const q = (state.upgrades && state.upgrades.crateQuality) || 0;
    const p = Math.min(PRESTIGE_MAX, state.prestigeLevel || 0);
    const low = Math.max(minTier, (premium ? 3 : 1) + Math.floor(p / 4));
    const top = maxTier || Math.max(minTier ? minTier + 3 : 0, Math.min(premium ? 12 : 10, (premium ? 5 : 1) + q + Math.ceil(p * 0.6)));
    const skew = Math.max(premium ? 1 : 1.2, (premium ? 1.6 : 2.2) - 0.1 * p);
    const tier = Math.max(low, Math.min(top, low + Math.floor(Math.pow(Math.random(), skew) * (top - low + 1))));
    return ofRarity(rarity, tier);
  }
  const hatchAt = (tier) => ofRarity(pick(EGG_ODDS), tier);
  const spinPrize = (tier, rarity) => ofRarity(RARITY_ORDER.includes(rarity) ? rarity : 'SUPER_RARE', Math.ceil(tier / 3));
  const premiumOdds = () => {
    const total = PREMIUM_EGG_ODDS.reduce((a, [, w]) => a + w, 0);
    return PREMIUM_EGG_ODDS.map(([r, w]) => ({ rarity: RARITIES[r].name, pct: (w / total) * 100 }));
  };

  // ------------------------------------------------------------------ fusion
  /** A stone cocoon takes 25 seconds a tier, less with Fusion Speed (a comet cocoon 20). */
  const fusionTime = (toTier) => Math.round(25 * toTier * Math.pow(0.85, (state.upgrades && state.upgrades.fusionSpeed) || 0));
  const cocoonSlotsAt = (p) => 2 + (p >= 3 ? 1 : 0) + (p >= 6 ? 1 : 0) + (p >= 10 ? 1 : 0);
  const cocoonSlots = () => cocoonSlotsAt(state.prestigeLevel || 0);
  /** An egg giant (not a titan, which never fuses). */
  const isEgg = (id) => { const t = BEAST_TEMPLATES[id]; return !!(t && t.giant && t.giant.species && t.system === 'giants'); };
  function fusionOf(a, b) {
    const ta = BEAST_TEMPLATES[a], tb = BEAST_TEMPLATES[b];
    if (!isEgg(a) || !isEgg(b)) return { why: 'Only giants fuse with giants.' };
    if (ta.tier !== tb.tier) return { why: 'Giants fuse only with another of the same tier.' };
    if (ta.tier >= 20) {
      if (ta.rarity === 'DARK_MATTER' && tb.rarity === 'DARK_MATTER') { const c = SPECIES.filter((s) => s.rarity === 'COSMIC'); return { to: idOf(c[Math.floor(Math.random() * c.length)].id, 20) }; }
      return { why: 'Tier 20 is as big as a giant grows.' };
    }
    const ra = RARITY_ORDER.indexOf(ta.rarity), rb = RARITY_ORDER.indexOf(tb.rarity);
    const keep = ta.giant.species === tb.giant.species ? ta : ra > rb ? ta : rb > ra ? tb : Math.random() < 0.5 ? ta : tb;
    return { to: idOf(keep.giant.species, ta.tier + 1) };
  }

  // ------------------------------------------------------------------ pictures
  const EGG = 'M50 12 C72 12 82 46 80 64 C78 84 64 94 50 94 C36 94 22 84 20 64 C18 46 28 12 50 12 Z';
  // A moss cap: a lumpy edge over the top of the egg.
  const MOSS = 'M26 36 C28 22 38 12 50 12 C62 12 72 22 74 36 C70 34 68 40 63 37 C60 42 55 36 51 40 C47 35 43 41 38 37 C34 41 30 34 26 36 Z';
  const CRACK = 'M23 58 L33 52 L38 61 L47 53 L53 62 L61 54 L68 61 L77 55';
  let eggN = 0;
  /** A giant's egg: weathered granite under a cap of moss, a crack glowing like a forge, a giant's footprint carved below. */
  function plainEgg() {
    const k = 'glEgg' + (++eggN);
    const specks = [[34, 46, 1.6], [62, 44, 1.3], [44, 72, 1.5], [66, 74, 1.2], [30, 70, 1.1], [56, 84, 1.3], [40, 84, 1], [70, 66, 1.1]];
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="overflow:visible"><defs>
      <radialGradient id="${k}e" cx="38%" cy="34%" r="76%"><stop offset="0" stop-color="#d8cbb0"/><stop offset="0.5" stop-color="#8f7f64"/><stop offset="1" stop-color="#3a3024"/></radialGradient>
      <radialGradient id="${k}g" cx="50%" cy="58%" r="50%"><stop offset="0" stop-color="#ffc870" stop-opacity="0.75"/><stop offset="1" stop-color="#ff9a3a" stop-opacity="0"/></radialGradient>
      <linearGradient id="${k}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ad860"/><stop offset="1" stop-color="#3e6a2a"/></linearGradient></defs>
      <ellipse cx="50" cy="58" rx="46" ry="44" fill="url(#${k}g)"/><ellipse cx="50" cy="94" rx="28" ry="5" fill="rgba(0,0,0,0.35)"/>
      <path d="${EGG}" fill="url(#${k}e)" stroke="#2a2218" stroke-width="3"/>
      ${specks.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.4}" ry="${r}" fill="#4a3e2e" opacity="0.55"/>`).join('')}
      <path d="${MOSS}" fill="url(#${k}m)" stroke="#2a4a1a" stroke-width="1.6" stroke-linejoin="round"/>
      <circle cx="40" cy="22" r="2" fill="#c8f08a" opacity="0.8"/><circle cx="58" cy="19" r="1.5" fill="#c8f08a" opacity="0.7"/>
      <path d="${CRACK}" fill="none" stroke="#ff8a1a" stroke-width="4.5" stroke-linejoin="round"/>
      <path d="${CRACK}" fill="none" stroke="#fff2b0" stroke-width="1.6" stroke-linejoin="round"/>
      <g fill="#3a2e20" opacity="0.75"><ellipse cx="50" cy="78" rx="6" ry="7.5"/><ellipse cx="43" cy="68.5" rx="2.2" ry="2.8"/><ellipse cx="50" cy="66.5" rx="2.2" ry="2.8"/><ellipse cx="57" cy="68.5" rx="2.2" ry="2.8"/></g>
      <ellipse cx="36" cy="44" rx="6" ry="3.2" fill="#ffffff" opacity="0.25" transform="rotate(-30 36 44)"/></svg>`;
  }
  /** A premium giant's egg: black basalt veined with gold, a gold band set with three gems. */
  function premiumEgg() {
    const k = 'glEggP' + (++eggN);
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="overflow:visible"><defs>
      <radialGradient id="${k}e" cx="38%" cy="32%" r="76%"><stop offset="0" stop-color="#8a8a98"/><stop offset="0.5" stop-color="#34343e"/><stop offset="1" stop-color="#0e0e14"/></radialGradient>
      <radialGradient id="${k}g" cx="50%" cy="56%" r="50%"><stop offset="0" stop-color="#ffe08a" stop-opacity="0.85"/><stop offset="1" stop-color="#ffb43a" stop-opacity="0"/></radialGradient>
      <linearGradient id="${k}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="0.5" stop-color="#ffc83a"/><stop offset="1" stop-color="#a86a08"/></linearGradient></defs>
      <ellipse cx="50" cy="58" rx="52" ry="50" fill="url(#${k}g)"/><ellipse cx="50" cy="94" rx="28" ry="5" fill="rgba(0,0,0,0.35)"/>
      <path d="${EGG}" fill="url(#${k}e)" stroke="#0a0a10" stroke-width="3"/>
      <path d="M34 20 Q40 34 33 46 M64 22 Q58 32 66 44 M30 74 Q38 80 36 88 M70 72 Q62 80 66 88" fill="none" stroke="#ffd24a" stroke-width="1.8" stroke-linecap="round" opacity="0.9"/>
      <path d="M20.6 56 Q50 68 79.4 56 L80 66 Q50 78 20 66 Z" fill="url(#${k}b)" stroke="#6a4400" stroke-width="1.6" stroke-linejoin="round"/>
      ${[[32, 63, '#7ad8ff'], [50, 67, '#ff5a7a'], [68, 63, '#9aff7a']].map(([x, y, c]) => `<path d="M${x} ${y - 4} l3.4 4 l-3.4 4 l-3.4 -4 z" fill="${c}" stroke="#6a4400" stroke-width="1"/>`).join('')}
      <path d="M28 40 L38 35 L44 43 L54 36 L60 44 L72 38" fill="none" stroke="#ffe08a" stroke-width="2.4" stroke-linejoin="round"/>
      <ellipse cx="38" cy="27" rx="7" ry="4" fill="#ffffff" opacity="0.4" transform="rotate(-30 38 27)"/></svg>`;
  }
  /** A bought premium crate here: an obsidian egg veined with every colour, crowned with a ring of standing stones. */
  function ultimateEgg() {
    const k = 'glEggU' + (++eggN);
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="overflow:visible"><defs>
      <radialGradient id="${k}e" cx="38%" cy="30%" r="78%"><stop offset="0" stop-color="#6a5a8a"/><stop offset="0.45" stop-color="#1e1630"/><stop offset="1" stop-color="#050308"/></radialGradient>
      <radialGradient id="${k}g" cx="50%" cy="55%" r="50%"><stop offset="0" stop-color="#bff8ff" stop-opacity="0.85"/><stop offset="0.6" stop-color="#ffb45a" stop-opacity="0.35"/><stop offset="1" stop-color="#ffb45a" stop-opacity="0"/></radialGradient>
      <linearGradient id="${k}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8ff7ff"/><stop offset="0.35" stop-color="#9aff7a"/><stop offset="0.7" stop-color="#ffd24a"/><stop offset="1" stop-color="#ff7ab6"/></linearGradient>
      <linearGradient id="${k}s" x1="0" y1="0" x2="1" y2="0.4"><stop offset="0.36" stop-color="#ffffff" stop-opacity="0"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="0.6"/><stop offset="0.64" stop-color="#ffffff" stop-opacity="0"/><animateTransform attributeName="gradientTransform" type="translate" values="-1 0;1.1 0;1.1 0" keyTimes="0;0.55;1" dur="2.6s" repeatCount="indefinite"/></linearGradient>
      <clipPath id="${k}c"><path d="${EGG}"/></clipPath></defs>
      <ellipse cx="50" cy="56" rx="56" ry="54" fill="url(#${k}g)"/><ellipse cx="50" cy="94" rx="28" ry="5" fill="rgba(0,0,0,0.35)"/>
      <path d="${EGG}" fill="url(#${k}e)" stroke="#05030a" stroke-width="3"/>
      <path d="M30 24 Q42 40 34 56 Q28 70 40 86 M66 22 Q56 38 64 52 Q72 66 60 86 M48 14 Q52 30 48 44" fill="none" stroke="url(#${k}h)" stroke-width="2.6" stroke-linecap="round"/>
      <path d="${CRACK}" fill="none" stroke="url(#${k}h)" stroke-width="4"/><path d="${CRACK}" fill="none" stroke="#ffffff" stroke-width="1.2"/>
      ${[[34, 14, 7], [42, 9, 10], [50, 6, 12], [58, 9, 10], [66, 14, 7]].map(([x, y, h]) => `<path d="M${x - 2.6} ${y + h} L${x - 2.2} ${y + 1} Q${x} ${y - 1.4} ${x + 2.2} ${y + 1} L${x + 2.6} ${y + h} Z" fill="#8a8aa0" stroke="#2a2a3a" stroke-width="1"/>`).join('')}
      <circle cx="50" cy="3" r="2.6" fill="#ffd24a" stroke="#6a4400" stroke-width="0.8"/>
      <ellipse cx="37" cy="30" rx="7" ry="4" fill="#ffffff" opacity="0.45" transform="rotate(-30 37 30)"/>
      <rect x="0" y="0" width="100" height="100" fill="url(#${k}s)" clip-path="url(#${k}c)"/></svg>`;
  }
  function eggSvg(premium = false, ultimate = false) { return ultimate ? ultimateEgg() : premium ? premiumEgg() : plainEgg(); }
  /** The Tier 10 giant egg: weathered sandstone, a gold band with a "10" on it. */
  function egg10Svg() {
    const k = 'glEgg10' + (++eggN);
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="overflow:visible"><defs>
      <radialGradient id="${k}e" cx="38%" cy="30%" r="78%"><stop offset="0" stop-color="#fff0c8"/><stop offset="0.45" stop-color="#d8b070"/><stop offset="1" stop-color="#5a3e1e"/></radialGradient>
      <radialGradient id="${k}g" cx="50%" cy="55%" r="50%"><stop offset="0" stop-color="#ffe8b0" stop-opacity="0.85"/><stop offset="1" stop-color="#ffb45a" stop-opacity="0"/></radialGradient>
      <linearGradient id="${k}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="0.5" stop-color="#ffc83a"/><stop offset="1" stop-color="#b87a0a"/></linearGradient></defs>
      <ellipse cx="50" cy="56" rx="54" ry="52" fill="url(#${k}g)"/><ellipse cx="50" cy="94" rx="28" ry="5" fill="rgba(0,0,0,0.35)"/>
      <path d="${EGG}" fill="url(#${k}e)" stroke="#3a2610" stroke-width="3"/>
      <path d="M26 34 Q50 40 74 34 M24 46 Q50 52 76 46 M22 84 Q50 90 70 84" fill="none" stroke="#a87a40" stroke-width="1.4" opacity="0.6"/>
      <path d="M20.6 58 Q50 70 79.4 58 L80 72 Q50 84 20 72 Z" fill="url(#${k}b)" stroke="#6a4400" stroke-width="1.6" stroke-linejoin="round"/>
      <text x="50" y="76.5" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="14" fill="#3a2400" stroke="#fff6c8" stroke-width="0.6">10</text>
      <path d="M30 42 L38 37 L44 45 L54 38 L60 46 L70 40" fill="none" stroke="#ff8a1a" stroke-width="3" stroke-linejoin="round"/><path d="M30 42 L38 37 L44 45 L54 38 L60 46 L70 40" fill="none" stroke="#fff2b0" stroke-width="1.1" stroke-linejoin="round"/>
      <ellipse cx="38" cy="26" rx="7" ry="4" fill="#ffffff" opacity="0.55" transform="rotate(-30 38 26)"/></svg>`;
  }
  /** A stone cocoon: a standing stone bound in roots, its cracks glowing in the colour of what grows inside. */
  function cocoonSvg(rarity) {
    const k = 'glCoc' + (++eggN);
    const cosmic = rarity === 'COSMIC';
    const c = cosmic ? '#c8a8ff' : (RARITIES[rarity] || {}).color || '#ffb45a';
    const stone = cosmic ? ['#2a2040', '#0a0614', '#000000'] : ['#b8ae98', '#6e6450', '#2a241a'];
    const STONE = 'M50 4 C66 8 72 30 71 54 C70 76 64 94 50 94 C36 94 30 76 29 54 C28 30 34 8 50 4 Z';
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="overflow:visible" class="cocoon-svg ${cosmic ? 'cocoon-cosmic' : ''}"><defs>
      <radialGradient id="${k}s" cx="40%" cy="34%" r="72%"><stop offset="0" stop-color="${stone[0]}"/><stop offset="0.6" stop-color="${stone[1]}"/><stop offset="1" stop-color="${stone[2]}"/></radialGradient>
      <radialGradient id="${k}g" cx="50%" cy="55%" r="50%"><stop offset="0" stop-color="${c}" stop-opacity="0.7"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>
      <ellipse cx="50" cy="52" rx="44" ry="52" fill="url(#${k}g)"/><ellipse cx="50" cy="95" rx="26" ry="5" fill="rgba(0,0,0,0.4)"/>
      <path d="${STONE}" fill="url(#${k}s)" stroke="${cosmic ? '#c8a8ff' : '#221c12'}" stroke-width="2.6"/>
      <path d="M44 18 L50 30 L45 42 L53 54 L47 68 L52 82" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round"/><path d="M44 18 L50 30 L45 42 L53 54 L47 68 L52 82" fill="none" stroke="#ffffff" stroke-width="1.3" stroke-linejoin="round" opacity="0.9"/>
      <path d="M30 40 C40 46 58 34 70 42 M29 62 C42 70 56 56 71 64 M33 82 C42 88 58 80 67 86" fill="none" stroke="${cosmic ? '#8a5cff' : '#5a3a1e'}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M30 40 C40 46 58 34 70 42 M29 62 C42 70 56 56 71 64" fill="none" stroke="${cosmic ? '#e0d0ff' : '#a8784a'}" stroke-width="1" stroke-linecap="round" opacity="0.7"/>
      ${cosmic ? [[40, 26, 1.4], [60, 34, 1.1], [38, 54, 1.2], [62, 74, 1.4], [56, 18, 1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff"/>`).join('') : '<path d="M30 88 C34 80 40 84 42 88 C46 82 54 82 58 88 C62 82 68 84 70 88 Z" fill="#5a8a3a" stroke="#2a4a1a" stroke-width="1.2"/>'}
      </svg>`;
  }
  const canvasFor = (id, px, glow) => GIANTS.canvasFor(id, px, glow);
  const svg = (id) => GIANTS.svg(id);

  // ------------------------------------------------------------------ achievements (the Comet tab)
  // Counted from battle.js cometTotals (giant: the land's own totals). geggs: giant eggs; giant: a giant.
  const ACH = [
    { id: 'g_reach', group: 'giants', name: 'Where Giants Walk', desc: 'Reach the Land of the Giants.', count: (c) => [c.giant.reached, 1], reward: { geggs: 3 } },
    { id: 'g_fuse_10', group: 'giants', name: 'Stone Cradle', desc: 'Fuse giants 10 times.', count: (c) => [c.giant.fusions, 10], reward: { geggs: 2, boost: { mult: 1.5, minutes: 120 } } },
    { id: 'g_fuse_100', group: 'giants', name: 'Mountains Grow', desc: 'Fuse giants 100 times.', count: (c) => [c.giant.fusions, 100], reward: { giant: 'briarbone_12' } },
    { id: 'g_young', group: 'giants', name: 'A Young Giant', desc: 'Grow a giant to Tier 6, young.', count: (c) => [c.giant.bestTier, 6], reward: { shards: 600 } },
    { id: 'g_grown', group: 'giants', name: 'Fully Grown', desc: 'Grow a giant to Tier 11, grown.', count: (c) => [c.giant.bestTier, 11], reward: { geggs: 4, income: 240 } },
    { id: 'g_colossal', group: 'giants', name: 'Colossal', desc: 'Grow a giant to Tier 16, colossal.', count: (c) => [c.giant.bestTier, 16], reward: { shards: 3000, boost: { mult: 2, minutes: 180 } } },
    { id: 'g_species_5', group: 'giants', name: 'Giant-Spotter', desc: 'Find 5 kinds of egg giant.', count: (c) => [c.giant.species, 5], reward: { shards: 1000 } },
    { id: 'g_species_all', group: 'giants', name: 'Every Giant That Walks', desc: 'Find all 16 kinds of egg giant.', count: (c) => [c.giant.species, 16], reward: { giant: 'moonmaw_16', premium: 3 } }, // (Sam, 6 Dec: Tier 20s only for the hardest feats, never the same one twice; Prismarch 20 is The Complete Bestiary's.)
    { id: 'g_prestige_5', group: 'giants', name: 'Giants Ascendant', desc: 'Reach prestige 5 in the Land of the Giants.', count: (c) => [c.giant.prestige, 5], reward: { geggs: 5, premium: 2 } },
    { id: 'g_prestige_10', group: 'giants', name: 'The Titans\' Throne', desc: 'Reach prestige 10 in the Land of the Giants, the highest.', count: (c) => [c.giant.prestige, 10], reward: { giant: 'sunhollow_18', premium: 3 } },
    { id: 'g_cosmic', group: 'giants', name: 'Two Dark Mountains', desc: 'Fuse two Tier 20 Dark Matter giants into a Cosmic one.', count: (c) => [c.giant.cosmicFused, 1], reward: { income: 720, boost: { mult: 2, minutes: 360 } } },
  ];

  window.GIANT_LAND = {
    SYS: 'giants', KEYS, ACH, SHARD_PRICES, START: 'mournroot_1', NAME: 'the Land of the Giants', ICON: '⛰',
    canvasFor, svg, eggSvg, egg10Svg, cocoonSvg,
    SPECIES, BY_ID, RARITY_ORDER, STAGE_WORD, PRESTIGE_MAX, PRESTIGE_TARGETS, BIOMES, EGG_ODDS, SHARDS_PER_EGG, SHARDS_PER_EGG10,
    stageOf, idOf, unlocked, inGiants, here: inGiants, hatch, hatchAt, spinPrize, premiumOdds, fusionTime, cocoonSlots, cocoonSlotsAt, isEgg, fusionOf,
    speciesOf: (id) => (BEAST_TEMPLATES[id] && BEAST_TEMPLATES[id].giant ? BEAST_TEMPLATES[id].giant.species : null),
    stageOfId: (id) => (BEAST_TEMPLATES[id] && BEAST_TEMPLATES[id].giant ? BEAST_TEMPLATES[id].giant.stage : 0),
  };
})();
