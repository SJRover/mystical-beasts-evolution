/**
 * Merge Beasts 1.5: the Interstellar Comet, the third world for beasts (UPDATE_1.5.md sections 3
 * and 5). It opens once both Prime and Low Gravity reach prestige 15.
 *
 * - Its beasts are fifteen alien species (comet_art.js draws them), every one Super Rare or rarer,
 *   the three rarest of a new rarity, Cosmic. Each species grows through Tiers 1 to 20 (a beast
 *   template per tier: `emerald_serpent_7`), its look in four stages.
 * - They come from comet eggs, not crates: eggs fall slowly on the comet's meadow, and shards
 *   (from the Shard Incubators in Prime and Low Gravity at prestige 15) buy more.
 * - Fusion, not merging: two comet beasts of one tier wrap themselves in a cocoon and come out a
 *   tier up, as the rarer of the two, after a wait that grows each tier; only a few cocoons at once.
 * - The comet earns its own essence and has its own prestige (0 to 10). Since 1.6 (Sam, 1 Dec) a
 *   prestige clears the comet's meadow and cocoons like any other; what it gives back is eggs that
 *   hatch higher, more cocoons at once, and more essence. Its shop's upgrades cost shards and stay.
 */
(() => {
  // ------------------------------------------------------------------ the Cosmic rarity
  // A reflecting, starry black (Sam, 23 Nov); its name and aura are drawn specially (style.css .rarity-cosmic, comet_art.js).
  RARITIES.COSMIC = { name: 'Cosmic', color: '#c8a8ff', multiplier: 5000, glow: 'rgba(160, 110, 255, 0.95)', cosmic: true };

  const SPECIES = [
    { id: 'emerald_serpent', name: 'Emerald Serpent', rarity: 'SUPER_RARE', element: 'EARTH', motion: 'swim', passive: 'thorns', special: 'anchor', lore: 'A jade serpent that hatched on the comet\'s first pass of a dead sun. The gems in its hood remember every world it has crossed.' },
    { id: 'grey_envoy', name: 'Grey Envoy', rarity: 'SUPER_RARE', element: 'COSMIC', motion: 'walk', passive: 'reflect', special: 'dispel', lore: 'It has visited a thousand worlds and spoken to none of them. The orb in its hands thinks faster than it does.' },
    { id: 'nebula_jelly', name: 'Nebula Jelly', rarity: 'SUPER_RARE', element: 'WATER', motion: 'float', passive: 'frostproof', special: 'ward', lore: 'There is a small nebula inside its bell, and it is still forming stars.' },
    { id: 'onyx_wyrm', name: 'Onyx Wyrm', rarity: 'ULTRA_RARE', element: 'FIRE', motion: 'walk', passive: 'fireproof', special: 'stagger', lore: 'Glossy black stone outside, molten rock within. It sleeps in the comet\'s core and wakes when it is warm.' },
    { id: 'void_stalker', name: 'Void Stalker', rarity: 'ULTRA_RARE', element: 'VOID', motion: 'walk', passive: 'lifesteal', special: 'sunder', lore: 'It has no eyes. It does not need them. The light along its body is how it talks to the rest of its pack.' },
    { id: 'prism_stag', name: 'Prism Stag', rarity: 'ULTRA_RARE', element: 'LIGHT', motion: 'walk', passive: 'haste', special: 'ward', lore: 'Its antlers split starlight into every colour there is, and a few there are not.' },
    { id: 'gilded_leafwing', name: 'Gilded Leafwing', rarity: 'LEGENDARY', element: 'WIND', motion: 'fly', passive: 'unshakeable', special: 'stagger', lore: 'A dragon no bigger than a dog, with wings of golden leaves that never fall in the same autumn twice.' },
    { id: 'mind_leviathan', name: 'Mind Leviathan', rarity: 'LEGENDARY', element: 'COSMIC', motion: 'float', passive: 'reflect', special: 'anchor', lore: 'A whale that swims through thought. Its brain is the size of a moon, and it is always listening.' },
    { id: 'quasar_phoenix', name: 'Quasar Phoenix', rarity: 'GODLY', element: 'FIRE', motion: 'fly', passive: 'revive', special: 'sunder', lore: 'A bird of living plasma. When it dies it burns brighter than a galaxy, and then it is born again.' },
    { id: 'chrononaut', name: 'Chrononaut', rarity: 'GODLY', element: 'DEITY', motion: 'walk', passive: 'parry', special: 'dispel', lore: 'A human from a very far future, with a little alien friend who keeps the time for them. Neither will say how they met.' },
    { id: 'astral_sage', name: 'Astral Sage', rarity: 'DARK_MATTER', element: 'LIGHT', motion: 'float', passive: 'haste', special: 'ward', lore: 'A scholar who read every book in the universe and wrote the rest. Her familiar has read them too, and has opinions.' },
    { id: 'eclipse_seraph', name: 'Eclipse Seraph', rarity: 'DARK_MATTER', element: 'DEITY', motion: 'float', passive: 'parry', special: 'stagger', lore: 'It wears an eclipse for a halo. Nobody has seen what is behind the mask, and lived to describe it badly.' },
    { id: 'singularity_dragon', name: 'The Singularity Dragon', rarity: 'COSMIC', element: 'VOID', motion: 'fly', passive: 'revive', special: 'sunder', lore: 'A dragon made of the night sky, with a black hole for a heart. Stars are born and die inside it as it breathes.' },
    { id: 'ouroboros', name: 'The Ouroboros', rarity: 'COSMIC', element: 'COSMIC', motion: 'float', passive: 'lifesteal', special: 'anchor', lore: 'The serpent that eats its own tail, coiled round a turning galaxy. It was here before the comet, and will be after.' },
    { id: 'architect', name: 'The Architect', rarity: 'COSMIC', element: 'DEITY', motion: 'float', passive: 'unshakeable', special: 'dispel', lore: 'A being drawn in lines of light, who shapes worlds in its hands for practice. The three moons are its first attempts.' },
  ];
  const BY_ID = {}; for (const s of SPECIES) BY_ID[s.id] = s;
  const RARITY_ORDER = ['SUPER_RARE', 'ULTRA_RARE', 'LEGENDARY', 'GODLY', 'DARK_MATTER', 'COSMIC'];
  const RARITY_CPS = { SUPER_RARE: 1, ULTRA_RARE: 1.6, LEGENDARY: 2.5, GODLY: 4, DARK_MATTER: 7, COSMIC: 12 };
  /** A tier's look: hatchling (1-5), young (6-10), adult (11-15), ascended (16-20). */
  const stageOf = (tier) => (tier <= 5 ? 1 : tier <= 10 ? 2 : tier <= 15 ? 3 : 4);
  const STAGE_WORD = ['', 'Hatchling', 'Young', 'Adult', 'Ascended'];
  // What each passive (from the start) and special (from Tier 10) does in World 7 (battle_engine.js).
  const PASSIVES = {
    fireproof: ['Fireproof', 'It never burns, and fire does it only half the damage.'],
    parry: ['Parry', 'Once a battle it survives a blow that would have killed it.'],
    thorns: ['Thorns', 'Anything that strikes it up close is hurt in return.'],
    lifesteal: ['Lifesteal', 'It heals by a share of the damage it deals.'],
    haste: ['Haste aura', 'Beasts near it attack faster.'],
    reflect: ['Reflect', 'Some of the shots fired at it fly back at whoever fired them.'],
    unshakeable: ['Unshakeable', 'Nothing can knock it back or stun it.'],
    revive: ['Revive', 'Once a battle it rises again ten seconds after it falls.'],
    frostproof: ['Frostproof', 'Nothing can slow it or freeze it.'],
  };
  const SPECIALS = {
    stagger: ['Stagger', 'A huge blow that knocks even a giant back up the field.'],
    anchor: ['Anchor', 'It holds a boss anywhere on the field for six seconds: the attack it was winding up stops, and it cannot start another.'],
    dispel: ['Dispel', 'It cancels an attack that a boss is winding up.'],
    ward: ['Ward', 'It shields the beasts around it against the next big blow.'],
    sunder: ['Sunder', 'For ten seconds its blows go straight through armour.'],
  };
  const idOf = (species, tier) => `${species}_${tier}`;

  // Every species at every tier, as a beast template (system 'comet').
  for (const s of SPECIES) for (let tier = 1; tier <= 20; tier++) {
    BEAST_TEMPLATES[idOf(s.id, tier)] = {
      id: idOf(s.id, tier), name: s.name, tier, rarity: s.rarity, element: s.element, system: 'comet',
      baseCps: Math.round(2000 * Math.pow(3.2, tier - 1) * RARITY_CPS[s.rarity]),
      cost: 0, lore: s.lore, comet: { species: s.id, stage: stageOf(tier) },
      evolutions: tier < 20 ? [{ to: idOf(s.id, tier + 1), weight: 100 }] : [],
      svgParams: { body: s.motion === 'fly' ? 'bird' : s.motion === 'float' ? 'jellyfish' : 'dragon', eyes: 'cute', color: ['#ffffff', '#888888'] },
    };
  }

  // ------------------------------------------------------------------ the comet's own numbers
  const PRESTIGE_MAX = 10;
  // (Tuned with a model of an active player, 24 Nov, for slow and hard progress: prestige 1 in about
  // an hour, 3 in about seven, 5 in about a day and a bit, 8 in about two hundred hours of play.
  // Retuned 1 Dec for a prestige that clears the meadow, at much the same pace: each run starts from
  // one hatchling, prestige 1 in about an hour, 3 in about eight, 5 in about thirty, 8 in about 165
  // and 10 in about 430 hours, the shop's upgrades bought with shards along the way.)
  const PRESTIGE_TARGETS = [2e10, 1e12, 1e13, 1e15, 2e16, 2e17, 1e19, 1e20, 2.5e20, 1e21];
  const BIOMES = ['Comet Crust', 'Ice Geyser Fields', 'Tail of Light', 'Crystal Hollows', 'Dust Storm Plains', 'Aurora Glacier', 'Chrono Craters', 'Nebula Wake', 'Stardust Sea', 'Heart of the Comet', 'The Origin'];
  /** Egg hatch odds by rarity (Sam: eggs, with a low chance of the rarest). */
  const EGG_ODDS = [['SUPER_RARE', 55], ['ULTRA_RARE', 27], ['LEGENDARY', 12], ['GODLY', 5], ['DARK_MATTER', 0.8], ['COSMIC', 0.2]];
  const SHARDS_PER_EGG = 120;
  /** 1.7 (Sam, 3 Dec): a comet egg sure to hatch at Tier 10, the ordinary egg's rarity odds. */
  const SHARDS_PER_EGG10 = 5000;

  const unlocked = () => {
    const p = (k) => (state.currentSolarSystem === k ? state.prestigeLevel : ((k === 'prime' ? state.primeSystem : state.lowGravitySystem) || {}).prestigeLevel) || 0;
    return state.currentSolarSystem === 'comet' || (p('prime') >= 15 && p('low_gravity') >= 15) || !!state.cometUnlocked;
  };
  const inComet = () => state.currentSolarSystem === 'comet' && !state.inBeastHub;

  // A premium crate opened on the comet is a premium egg: Ultra Rare or better, the same odds
  // between those as a comet egg has (these are the numbers the shop shows).
  const PREMIUM_EGG_ODDS = EGG_ODDS.filter(([r]) => RARITY_ORDER.indexOf(r) >= 1);
  const pick = (odds) => {
    const total = odds.reduce((a, [, w]) => a + w, 0);
    let x = Math.random() * total;
    for (const [r, w] of odds) { x -= w; if (x <= 0) return r; }
    return odds[0][0];
  };
  /** A beast of that rarity's species (any of them), at that tier. */
  const ofRarity = (rarity, tier) => {
    const pool = SPECIES.filter((s) => s.rarity === rarity);
    return idOf(pool[Math.floor(Math.random() * pool.length)].id, Math.max(1, Math.min(20, tier)));
  };

  /**
   * A hatched beast: a species by the odds, at a low tier (higher with Egg Quality and prestige).
   * A premium egg (premium crates are bought) is Ultra Rare or better and hatches at Tier 3 to 12.
   *
   * 1.6 (Sam, 1 Dec): the comet's prestige clears its meadow, and pays for it in eggs. Each prestige
   * raises the highest tier an egg can hatch at and makes the high ones likelier, and every fourth
   * lifts the lowest (Tier 2 from prestige 4, Tier 3 from prestige 8). At prestige 10 with every Egg
   * Quality level, an egg hatches at Tier 3 to 10, about Tier 6 on average, where at prestige 0 it is
   * Tier 1 to 4, about Tier 2.
   */
  function hatch(premium = false, minTier = 0, maxTier = 0) {
    const rarity = pick(premium ? PREMIUM_EGG_ODDS : EGG_ODDS);
    const q = (state.upgrades && state.upgrades.crateQuality) || 0;
    const p = Math.min(PRESTIGE_MAX, state.prestigeLevel || 0);
    // (1.5.2: a premium egg from a bought crate starts at minTier, Tier 10, up to Tier 13. 1.6.2: World 7's
    // chest crate at Tier 5; minTier only ever raises an egg, so at a high prestige it can hatch higher.)
    const low = Math.max(minTier, (premium ? 3 : 1) + Math.floor(p / 4));
    // (1.7: maxTier, the ultimate egg's top, Tier 16: Sam, 7 Dec.)
    const top = maxTier || Math.max(minTier ? minTier + 3 : 0, Math.min(premium ? 12 : 10, (premium ? 5 : 1) + q + Math.ceil(p * 0.6)));
    // Skewed low, less so with each prestige: a high tier is rare even with every upgrade.
    const skew = Math.max(premium ? 1 : 1.2, (premium ? 1.6 : 2.2) - 0.1 * p);
    const tier = Math.max(low, Math.min(top, low + Math.floor(Math.pow(Math.random(), skew) * (top - low + 1))));
    return ofRarity(rarity, tier);
  }
  /** 1.7: a beast at exactly `tier`, by an ordinary egg's rarity odds (the Tier 10 egg). */
  const hatchAt = (tier) => ofRarity(pick(EGG_ODDS), tier);
  /** The daily spin on the comet: the rarity the wheel landed on (Super Rare at least), a third of its tier. */
  const spinPrize = (tier, rarity) => ofRarity(RARITY_ORDER.includes(rarity) ? rarity : 'SUPER_RARE', Math.ceil(tier / 3));
  /** The premium egg's chances, for the shop (Apple guideline 3.1.1). */
  const premiumOdds = () => {
    const total = PREMIUM_EGG_ODDS.reduce((a, [, w]) => a + w, 0);
    return PREMIUM_EGG_ODDS.map(([r, w]) => ({ rarity: RARITIES[r].name, pct: (w / total) * 100 }));
  };

  // ------------------------------------------------------------------ fusion
  /** How long a cocoon takes to a tier (seconds): 20 s a tier, less with Fusion Speed. */
  const fusionTime = (toTier) => Math.round(20 * toTier * Math.pow(0.85, (state.upgrades && state.upgrades.fusionSpeed) || 0));
  /** Cocoons growing at once: two, a third at comet prestige 3, a fourth at 6, a fifth at 10, the highest (Sam, 1 Dec). */
  const cocoonSlotsAt = (p) => 2 + (p >= 3 ? 1 : 0) + (p >= 6 ? 1 : 0) + (p >= 10 ? 1 : 0);
  const cocoonSlots = () => cocoonSlotsAt(state.prestigeLevel || 0);
  const isComet = (id) => !!(BEAST_TEMPLATES[id] && BEAST_TEMPLATES[id].comet);
  /** The beast two comet beasts fuse into, or null with the reason. */
  function fusionOf(a, b) {
    const ta = BEAST_TEMPLATES[a], tb = BEAST_TEMPLATES[b];
    if (!ta || !tb || !ta.comet || !tb.comet) return { why: 'Only comet beasts fuse with comet beasts.' };
    if (ta.tier !== tb.tier) return { why: 'Comet beasts fuse only with another of the same tier.' };
    if (ta.tier >= 20) {
      // Two Tier 20 Dark Matter comet beasts make a Cosmic one (the only fusion that can).
      if (ta.rarity === 'DARK_MATTER' && tb.rarity === 'DARK_MATTER') { const c = SPECIES.filter((s) => s.rarity === 'COSMIC'); return { to: idOf(c[Math.floor(Math.random() * c.length)].id, 20) }; }
      return { why: 'Tier 20 is as high as a comet beast grows.' };
    }
    const ra = RARITY_ORDER.indexOf(ta.rarity), rb = RARITY_ORDER.indexOf(tb.rarity);
    const keep = ta.comet.species === tb.comet.species ? ta : ra > rb ? ta : rb > ra ? tb : Math.random() < 0.5 ? ta : tb;
    return { to: idOf(keep.comet.species, ta.tier + 1) };
  }

  // ------------------------------------------------------------------ the Shard Incubator (Prime and Low Gravity, prestige 15)
  /** Shards for a beast: about 2^(tier/3) times its rarity (Common 1 to Dark Matter 13), twice if evolved. */
  function shardsFor(id, evolved) {
    const t = BEAST_TEMPLATES[id];
    if (!t || t.comet) return 0;
    const r = { COMMON: 1, RARE: 1.5, SUPER_RARE: 2, ULTRA_RARE: 3, LEGENDARY: 5, GODLY: 8, DARK_MATTER: 13 }[t.rarity] || 1;
    return Math.max(1, Math.round(Math.pow(2, t.tier / 3) * r * (evolved ? 2 : 1)));
  }
  /** Seconds a beast takes to break down: a minute, longer for the big ones. */
  const shardTime = (id) => 30 + 6 * ((BEAST_TEMPLATES[id] || { tier: 1 }).tier);

  // ------------------------------------------------------------------ pictures
  /** A comet beast drawn on a canvas `px` square from its artwork (comet_art.js), feet near the bottom, its rarity glowing off it. */
  function canvasFor(id, px, glow = true) {
    const t = BEAST_TEMPLATES[id];
    const raw = document.createElement('canvas'); raw.width = raw.height = px;
    const g = raw.getContext('2d');
    g.translate(px / 2, px * 0.9);
    // (Young ones drawn as big as adults in pictures: their stage shrinks them, and a hatchling
    // was a speck in a menu. Sam, 24 Nov.)
    if (typeof COMET_ART !== 'undefined') COMET_ART.draw(g, t.comet.species, t.comet.stage, { t: 1.3 + (t.tier % 5) * 0.37 }, px * 0.6 * COMET_ART.grow(t.comet.stage, 1));
    if (!glow) return raw;
    const c = document.createElement('canvas'); c.width = c.height = px;
    const ctx = c.getContext('2d');
    ctx.shadowColor = (RARITIES[t.rarity] || {}).glow || 'rgba(255,255,255,0.6)';
    ctx.shadowBlur = px * 0.07; ctx.drawImage(raw, 0, 0);
    ctx.shadowBlur = px * 0.03; ctx.drawImage(raw, 0, 0);
    ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.drawImage(raw, 0, 0);
    return c;
  }
  const svgCache = new Map();
  /** For getBeastSVG (menus, cards, toasts): the picture inside an svg, made once. */
  function svg(id) {
    if (!svgCache.has(id)) svgCache.set(id, `<svg viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="overflow:hidden"><image href="${canvasFor(id, 192).toDataURL('image/png')}" x="0" y="0" width="100" height="100"/></svg>`);
    return svgCache.get(id);
  }

  /** A comet egg: dark and speckled with stars, a glowing crack across it. */
  /** 1.5.2: an Ultimate Crate on the comet: a holographic egg with a crown, a ring of light, a shine. */
  let ultEggN = 0;
  function ultimateEggSvg() {
    const k = 'cmUlt' + (++ultEggN);
    const egg = 'M50 12 C72 12 82 46 80 64 C78 84 64 94 50 94 C36 94 22 84 20 64 C18 46 28 12 50 12 Z';
    const stars = [[36, 30, 2.2], [60, 26, 1.6], [66, 70, 2], [40, 74, 1.4], [52, 38, 1.2], [30, 64, 1.2], [70, 40, 1.4], [46, 20, 1.3], [74, 58, 1.5], [26, 44, 1.1], [56, 82, 1.3]];
    const tw = (x, y, s, b) => (typeof ART !== 'undefined' && ART.twinkle ? ART.twinkle(x, y, s, b) : '');
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="overflow:visible"><defs>
      <radialGradient id="${k}e" cx="38%" cy="30%" r="78%"><stop offset="0" stop-color="#ffffff"/><stop offset="0.3" stop-color="#9ff3ff"/><stop offset="0.62" stop-color="#9d8cff"/><stop offset="1" stop-color="#2a1a6e"/></radialGradient>
      <radialGradient id="${k}g" cx="50%" cy="55%" r="50%"><stop offset="0" stop-color="#bff8ff" stop-opacity="0.9"/><stop offset="0.6" stop-color="#ff8fe0" stop-opacity="0.35"/><stop offset="1" stop-color="#ff8fe0" stop-opacity="0"/></radialGradient>
      <linearGradient id="${k}h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8ff7ff"/><stop offset="0.35" stop-color="#9d8cff"/><stop offset="0.7" stop-color="#ff8fe0"/><stop offset="1" stop-color="#ffe98a"/></linearGradient>
      <linearGradient id="${k}s" x1="0" y1="0" x2="1" y2="0.4"><stop offset="0.36" stop-color="#ffffff" stop-opacity="0"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="0.75"/><stop offset="0.64" stop-color="#ffffff" stop-opacity="0"/><animateTransform attributeName="gradientTransform" type="translate" values="-1 0;1.1 0;1.1 0" keyTimes="0;0.55;1" dur="2.6s" repeatCount="indefinite"/></linearGradient>
      <clipPath id="${k}c"><path d="${egg}"/></clipPath></defs>
      <ellipse cx="50" cy="56" rx="56" ry="54" fill="url(#${k}g)"/><ellipse cx="50" cy="94" rx="26" ry="5" fill="rgba(0,0,0,0.3)"/>
      <ellipse cx="50" cy="56" rx="44" ry="14" fill="none" stroke="url(#${k}h)" stroke-width="2.5" opacity="0.8" transform="rotate(-14 50 56)"/>
      <path d="${egg}" fill="url(#${k}e)" stroke="#1c1446" stroke-width="3"/>
      <path d="M21 66 Q50 76 79 66" fill="none" stroke="url(#${k}h)" stroke-width="6"/><path d="M21 66 Q50 76 79 66" fill="none" stroke="#ffffff" stroke-width="1.4" opacity="0.8"/>
      ${[30, 50, 70].map((x) => `<path d="M${x} ${x === 50 ? 66 : 65} l3.4 4.4 l-3.4 4.4 l-3.4 -4.4 z" fill="#ffffff" stroke="#6a4ad8" stroke-width="1"/>`).join('')}
      <path d="M40 18 L38 8 L45 13 L50 4 L55 13 L62 8 L60 18 Z" fill="#ffffff" stroke="#5b6a92" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cx="50" cy="4" r="2.4" fill="#ff8fe0" stroke="#1c1446" stroke-width="0.8"/>
      <path d="M28 50 L38 44 L44 54 L54 46 L60 56 L72 48" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linejoin="round" opacity="0.9"/>
      ${stars.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" opacity="0.9"/>`).join('')}
      <ellipse cx="38" cy="28" rx="7" ry="4" fill="#ffffff" opacity="0.7" transform="rotate(-30 38 28)"/>
      <rect x="0" y="0" width="100" height="100" fill="url(#${k}s)" clip-path="url(#${k}c)"/>
      ${tw(10, 26, 5, 0)}${tw(90, 34, 4, 0.6)}${tw(86, 84, 3.5, 1.2)}${tw(12, 76, 3, 0.9)}</svg>`;
  }
  /** 1.7: the Tier 10 egg: a silver shell full of stars, a gold band with a "10" on it, a ring of light. */
  let egg10N = 0;
  function egg10Svg() {
    const k = 'cmT10' + (++egg10N);
    const egg = 'M50 12 C72 12 82 46 80 64 C78 84 64 94 50 94 C36 94 22 84 20 64 C18 46 28 12 50 12 Z';
    const stars = [[34, 30, 2], [60, 24, 1.5], [68, 44, 1.3], [30, 48, 1.2], [44, 22, 1.1], [62, 84, 1.3], [38, 84, 1.2]];
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="overflow:visible"><defs>
      <radialGradient id="${k}e" cx="38%" cy="30%" r="78%"><stop offset="0" stop-color="#ffffff"/><stop offset="0.35" stop-color="#d8e4f4"/><stop offset="0.7" stop-color="#8a9ab8"/><stop offset="1" stop-color="#3a4462"/></radialGradient>
      <radialGradient id="${k}g" cx="50%" cy="55%" r="50%"><stop offset="0" stop-color="#e8f2ff" stop-opacity="0.85"/><stop offset="0.6" stop-color="#c8a8ff" stop-opacity="0.3"/><stop offset="1" stop-color="#c8a8ff" stop-opacity="0"/></radialGradient>
      <linearGradient id="${k}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="0.5" stop-color="#ffc83a"/><stop offset="1" stop-color="#b87a0a"/></linearGradient></defs>
      <ellipse cx="50" cy="56" rx="54" ry="52" fill="url(#${k}g)"/><ellipse cx="50" cy="94" rx="26" ry="5" fill="rgba(0,0,0,0.3)"/>
      <ellipse cx="50" cy="54" rx="42" ry="12" fill="none" stroke="#e8f2ff" stroke-width="2" opacity="0.7" transform="rotate(-12 50 54)"/>
      <path d="${egg}" fill="url(#${k}e)" stroke="#232a44" stroke-width="3"/>
      <path d="M20.6 58 Q50 70 79.4 58 L80 72 Q50 84 20 72 Z" fill="url(#${k}b)" stroke="#6a4400" stroke-width="1.6" stroke-linejoin="round"/>
      <text x="50" y="76.5" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="14" fill="#3a2400" stroke="#fff6c8" stroke-width="0.6">10</text>
      <path d="M30 42 L38 37 L44 45 L54 38 L60 46 L70 40" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linejoin="round" opacity="0.9"/>
      ${stars.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" opacity="0.95"/>`).join('')}
      <ellipse cx="38" cy="26" rx="7" ry="4" fill="#ffffff" opacity="0.75" transform="rotate(-30 38 26)"/></svg>`;
  }
  function eggSvg(premium = false, ultimate = false) {
    if (ultimate) return ultimateEggSvg();
    // (1.5, Sam 24 Nov: a premium crate on the comet is a premium egg: gold shell, gold glow, a band
    // of gold round it, more stars.)
    const k = premium ? 'P' : '';
    const shell = premium ? ['#ffe9a0', '#b8780a', '#3a2200'] : ['#7a6ad8', '#2a1a5a', '#0a0618'];
    const glow = premium ? '#ffd84a' : '#c8a8ff';
    const stars = [[36, 30, 2.2], [60, 26, 1.6], [66, 70, 2], [40, 74, 1.4], [52, 38, 1.2], [30, 64, 1.2], [70, 40, 1.4], ...(premium ? [[46, 20, 1.3], [74, 58, 1.5], [26, 44, 1.1], [56, 82, 1.3]] : [])];
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="overflow:visible"><defs><radialGradient id="cmEgg${k}" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="${shell[0]}"/><stop offset="0.55" stop-color="${shell[1]}"/><stop offset="1" stop-color="${shell[2]}"/></radialGradient><radialGradient id="cmEggGlow${k}" cx="50%" cy="55%" r="50%"><stop offset="0" stop-color="${glow}" stop-opacity="${premium ? 0.85 : 0.65}"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs>
      <ellipse cx="50" cy="58" rx="${premium ? 52 : 46}" ry="${premium ? 50 : 44}" fill="url(#cmEggGlow${k})"/><ellipse cx="50" cy="94" rx="26" ry="5" fill="rgba(0,0,0,0.3)"/>
      <path d="M50 12 C72 12 82 46 80 64 C78 84 64 94 50 94 C36 94 22 84 20 64 C18 46 28 12 50 12 Z" fill="url(#cmEgg${k})" stroke="#1c1426" stroke-width="3"/>
      ${premium ? '<path d="M21 66 Q50 76 79 66" fill="none" stroke="#fff3c0" stroke-width="5"/><path d="M21 66 Q50 76 79 66" fill="none" stroke="#c88a10" stroke-width="2"/>' + [30, 50, 70].map((x) => `<path d="M${x} ${x === 50 ? 67 : 66} l3 4 l-3 4 l-3 -4 z" fill="#ffffff" stroke="#c88a10" stroke-width="1"/>`).join('') : ''}
      <path d="M28 52 L38 46 L44 56 L54 48 L60 58 L72 50" fill="none" stroke="${premium ? '#fff8d8' : '#ffe8a0'}" stroke-width="3" stroke-linejoin="round"/><path d="M28 52 L38 46 L44 56 L54 48 L60 58 L72 50" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linejoin="round"/>
      ${stars.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" opacity="0.85"/>`).join('')}
      <ellipse cx="38" cy="28" rx="7" ry="4" fill="#ffffff" opacity="${premium ? 0.55 : 0.35}" transform="rotate(-30 38 28)"/></svg>`;
  }
  /** 1.5.2: a comet shard's icon, a violet crystal, sized to the text beside it (or `px`). */
  function shardSvg(px) {
    const sz = px ? `width="${px}" height="${px}"` : 'width="1.05em" height="1.05em"';
    return `<svg class="shard-icon" ${sz} viewBox="0 0 24 24" aria-hidden="true" style="vertical-align:-0.18em;display:inline-block;overflow:visible"><path d="M12 1.5 L18.5 9 L15 22.5 L9 22.5 L5.5 9 Z" fill="#8a5cff"/><path d="M12 1.5 L12 22.5 L9 22.5 L5.5 9 Z" fill="#b896ff"/><path d="M12 1.5 L18.5 9 L12 11.5 L5.5 9 Z" fill="#e8dcff" opacity="0.85"/><path d="M12 1.5 L18.5 9 L15 22.5 L9 22.5 L5.5 9 Z" fill="none" stroke="#24104e" stroke-width="1.5" stroke-linejoin="round"/><circle cx="9.2" cy="7.6" r="1.1" fill="#ffffff"/></svg>`;
  }
  /** A cocoon of light, tinted by what is growing inside it. */
  function cocoonSvg(rarity) {
    // (1.5, Sam 24 Nov: a Cosmic one growing is black, rimmed in violet, full of stars.)
    if (rarity === 'COSMIC') return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="overflow:visible" class="cocoon-svg cocoon-cosmic"><defs><radialGradient id="cmCocCosmic" cx="45%" cy="42%" r="70%"><stop offset="0" stop-color="#000000"/><stop offset="0.6" stop-color="#0a0418"/><stop offset="0.85" stop-color="#3a1a7a"/><stop offset="1" stop-color="#b46bff"/></radialGradient><radialGradient id="cmCocCosmicGlow" cx="50%" cy="50%" r="50%"><stop offset="0.55" stop-color="#000000" stop-opacity="0.7"/><stop offset="0.8" stop-color="#7a3cff" stop-opacity="0.35"/><stop offset="1" stop-color="#7a3cff" stop-opacity="0"/></radialGradient></defs>
      <ellipse cx="50" cy="52" rx="48" ry="52" fill="url(#cmCocCosmicGlow)"/><ellipse cx="50" cy="94" rx="22" ry="5" fill="rgba(0,0,0,0.4)"/>
      <path d="M50 6 C68 14 74 40 70 62 C66 82 58 94 50 94 C42 94 34 82 30 62 C26 40 32 14 50 6 Z" fill="url(#cmCocCosmic)" stroke="#c8a8ff" stroke-width="2.4"/>
      ${[[44, 30, 1.6, '#ffffff'], [56, 44, 1.2, '#c8a8ff'], [42, 58, 1.4, '#7ad8ff'], [58, 70, 1.6, '#ffffff'], [48, 80, 1.1, '#ffd36b'], [52, 22, 1, '#ffffff'], [62, 56, 1, '#ff9ae8'], [38, 44, 1, '#ffffff']].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('')}
      <path d="M46 30 l1 -4 l1 4 l4 1 l-4 1 l-1 4 l-1 -4 l-4 -1 z" fill="#ffffff"/>
      <path d="M50 6 Q46 0 52 -6" fill="none" stroke="#c8b8ff" stroke-width="2.4"/></svg>`;
    const c = (RARITIES[rarity] || {}).color || '#c8a8ff';
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="overflow:visible" class="cocoon-svg"><defs><radialGradient id="cmCoc${rarity}" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset="0.45" stop-color="${c}"/><stop offset="1" stop-color="#1a0a3a"/></radialGradient></defs>
      <ellipse cx="50" cy="94" rx="22" ry="5" fill="rgba(0,0,0,0.3)"/>
      <path d="M50 6 C68 14 74 40 70 62 C66 82 58 94 50 94 C42 94 34 82 30 62 C26 40 32 14 50 6 Z" fill="url(#cmCoc${rarity})" stroke="#1c1426" stroke-width="3"/>
      <path d="M36 30 Q50 38 64 30 M32 50 Q50 60 68 50 M34 70 Q50 80 66 70" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2.4"/>
      <path d="M50 6 Q46 0 52 -6" fill="none" stroke="#c8b8ff" stroke-width="2.4"/></svg>`;
  }

  // ------------------------------------------------------------------ achievements (the Comet tab)
  /**
   * 1.5 (Sam, 24 Nov): the comet's achievements, and the hardest of all in the Mutant Worlds, paying
   * comet eggs, shards, boosts and comet beasts at every stage. Progress comes from saved totals
   * (battle.js cometTotals), so it is never lost: count(c) gives [have, need].
   */
  const ACH = [
    { id: 'c_reach', group: 'comet', name: 'Comet Rider', desc: 'Reach the Interstellar Comet.', count: (c) => [c.reached, 1], reward: { eggs: 3 } },
    { id: 'c_fuse_10', group: 'comet', name: 'Cocoon Keeper', desc: 'Fuse comet beasts 10 times.', count: (c) => [c.fusions, 10], reward: { eggs: 2, boost: { mult: 1.5, minutes: 120 } } },
    { id: 'c_fuse_100', group: 'comet', name: 'Metamorphosis', desc: 'Fuse comet beasts 100 times.', count: (c) => [c.fusions, 100], reward: { comet: 'nebula_jelly_11' } },
    { id: 'c_young', group: 'comet', name: 'Growing Up', desc: 'Grow a comet beast to Tier 6, young.', count: (c) => [c.bestTier, 6], reward: { shards: 300 } },
    { id: 'c_adult', group: 'comet', name: 'Coming of Age', desc: 'Grow a comet beast to Tier 11, adult.', count: (c) => [c.bestTier, 11], reward: { eggs: 4, income: 240 } },
    { id: 'c_ascended', group: 'comet', name: 'Ascension', desc: 'Grow a comet beast to Tier 16, ascended.', count: (c) => [c.bestTier, 16], reward: { shards: 1500, boost: { mult: 2, minutes: 180 } } },
    { id: 'c_species_5', group: 'comet', name: 'Xenobiologist', desc: 'Find 5 kinds of comet beast.', count: (c) => [c.species, 5], reward: { shards: 600 } },
    { id: 'c_species_all', group: 'comet', name: 'Every Star-Born', desc: 'Find all 15 kinds of comet beast.', count: (c) => [c.species, 15], reward: { comet: 'architect_14' } }, // (Tier 14, not 20: Sam, 7 Dec.)
    { id: 'c_prestige_5', group: 'comet', name: 'Comet Ascendant', desc: 'Reach comet prestige 5.', count: (c) => [c.prestige, 5], reward: { eggs: 5 } },
    { id: 'c_prestige_10', group: 'comet', name: 'Comet Pinnacle', desc: 'Reach comet prestige 10, the highest.', count: (c) => [c.prestige, 10], reward: { comet: 'gilded_leafwing_18' } },
    { id: 'c_cosmic', group: 'comet', name: 'Born of Two Darknesses', desc: 'Fuse two Tier 20 Dark Matter comet beasts into a Cosmic one.', count: (c) => [c.cosmicFused, 1], reward: { income: 720, boost: { mult: 2, minutes: 360 } } },
    { id: 'c_shards', group: 'comet', name: 'Shardsmith', desc: 'Make 5,000 comet shards in the Shard Incubators.', count: (c) => [c.shardsMade, 5000], reward: { eggs: 4 } },
    { id: 'h_stars_7', group: 'hard', name: 'Stars of the Universal Mutants', desc: 'Earn every star in World 7.', count: (c) => [c.w7stars, 20], reward: { comet: 'prism_stag_16', shards: 800 } },
    { id: 'h_stars_8', group: 'hard', name: 'Apex of Apexes', desc: 'Earn every star in World 8.', count: (c) => [c.w8stars, 20], reward: { comet: 'eclipse_seraph_18' } },
    { id: 'h_stars_all', group: 'hard', name: 'A Star on Every Mutant', desc: 'Earn every star in both Mutant Worlds.', count: (c) => [c.w7stars + c.w8stars, 40], reward: { comet: 'astral_sage_20', boost: { mult: 2, minutes: 360 } } },
    { id: 'h_nc_dragon', group: 'hard', name: 'The Old Ways: Pyraxis', desc: 'Beat Pyraxis the Dragon (World 7, level 9) with no comet beasts in your six.', count: (c) => [c.noComet['7-9'] ? 1 : 0, 1], reward: { comet: 'onyx_wyrm_11' } },
    { id: 'h_nc_chimera', group: 'hard', name: 'The Old Ways: the Chimera', desc: 'Beat the Omega Chimera (World 7, level 20) with no comet beasts in your six.', count: (c) => [c.noComet['7-20'] ? 1 : 0, 1], reward: { comet: 'mind_leviathan_14' } },
    // (World 8's three are levels the best old six, specials fired well, can still just win at their
    // tuned strengths; the Wardens, the Hollow King and the World-Eater were out of reach without
    // comet beasts once World 8 was made super hard.)
    { id: 'h_nc_bull', group: 'hard', name: 'The Old Ways: Thunderhoof', desc: 'Beat Thunderhoof the Storm Bull (World 8, level 6) with no comet beasts in your six.', count: (c) => [c.noComet['8-6'] ? 1 : 0, 1], reward: { comet: 'quasar_phoenix_16' } },
    { id: 'h_nc_sand', group: 'hard', name: 'The Old Ways: Sand and Flesh', desc: 'Beat Sand and Flesh (World 8, level 15) with no comet beasts in your six.', count: (c) => [c.noComet['8-15'] ? 1 : 0, 1], reward: { comet: 'void_stalker_17' } },
    { id: 'h_nc_brood', group: 'hard', name: 'The Old Ways: Worm and Brood', desc: 'Beat Worm and Brood (World 8, level 11) with no comet beasts in your six.', count: (c) => [c.noComet['8-11'] ? 1 : 0, 1], reward: { comet: 'chrononaut_20' } },
  ];

  return void Object.assign(window, { COMET: {
    ACH,
    canvasFor, svg, eggSvg, egg10Svg, cocoonSvg, shardSvg,
    SPECIES, BY_ID, RARITY_ORDER, STAGE_WORD, PASSIVES, SPECIALS, PRESTIGE_MAX, PRESTIGE_TARGETS, BIOMES, EGG_ODDS, SHARDS_PER_EGG, SHARDS_PER_EGG10,
    stageOf, idOf, unlocked, inComet, hatch, hatchAt, spinPrize, premiumOdds, fusionTime, cocoonSlots, cocoonSlotsAt, isComet, fusionOf, shardsFor, shardTime,
  } });
})();
