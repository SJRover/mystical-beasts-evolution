/**
 * Mystic Beasts Evolution - Main Game Logic (Polish & Outbreak Version)
 * Implements biomes, locked Incubators, infected plague loops, and unmirroring text offsets.
 */

// Global state
const state = {
  currentSolarSystem: 'prime', // 'prime' or 'low_gravity'
  autoOpenCrates: true,
  autoCrateDrops: true,
  doubleEssenceEndTime: 0,
  premiumCratesCount: 0,
  inBeastHub: false,
  beastHubBeasts: [],
  lastDailySpinDate: '',
  maxTimeSeen: 0,
  isTutorialCompleted: false,
  tutorialStage: 0,
  isResetting: false,

  essence: 0,
  prestigeLevel: 0,
  unlockedBeasts: ['sparky', 'floaty_ray'],
  unlockedEvolved: [],
  beastsOnField: [],
  shopPurchases: {}, // { beastId: count }
  unlockedIncubators: [false, false, false], // [Alpha, Beta, Gamma] buy flags
  upgrades: {
    meadowCapacity: 0,
    crateSpeed: 0,
    crateQuality: 0,
    luckCharms: 0,
    autoCollector: 0,
    activeClicks: 0,
    crateAutoOpener: 0,
    essenceMagnet: 0,
    doubleMergeChance: 0
  },
  sanctuaryBeasts: [],
  trophyCounts: { sparky: 1, floaty_ray: 1 },
  // Dual/Triple Incubators
  incubators: [
    { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false }, // Alpha
    { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false }, // Beta
    { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false }  // Gamma
  ],
  t20MergesCount: 0,
  lastTrashedBeast: null,
  lastSaved: Date.now(),

  primeSystem: null,
  lowGravitySystem: null
};
window.state = state;

// Exponential Prestige targets: 5B, 250B, 10T, 500T, 25Qa, 1Qi
const PRESTIGE_TARGETS = [
  5000000000,              // lvl 0 -> 1 (5B)
  250000000000,            // lvl 1 -> 2 (250B)
  10000000000000,          // lvl 2 -> 3 (10T)
  500000000000000,         // lvl 3 -> 4 (500T)
  25000000000000000,       // lvl 4 -> 5 (25Qa)
  1000000000000000000,     // lvl 5 -> 6 (1Qi)
  50000000000000000000,    // lvl 6 -> 7 (50Qi)
  // 1.5 (Sam, 25 Nov: at prestige 12, four Tier 20s overnight made 7%; evolutions take far longer
  // since 1.4): from level 7 the targets are lower, half at 7, a fifth from 8 on.
  1.25e21,                 // lvl 7 -> 8 (1.25Sx; was 2.5Sx)
  2.5e22,                  // lvl 8 -> 9 (25Sx; was 125Sx)
  1e24,                    // lvl 9 -> 10 (1Sp; was 5Sp)
  // 1.5.2 (Sam, 29 Nov: at prestige 12 four Tier 20s made 6% an hour and 12 -> 13 took days): the
  // prestige bonus only adds one a level, so from 10 on the targets climb gently instead of fifty-fold.
  2e25,                    // lvl 10 -> 11 (20Sp; 1.5 had 50Sp)
  4e26,                    // lvl 11 -> 12 (400Sp; 1.5 had 2Oc)
  8e27,                    // lvl 12 -> 13 (8Oc; 1.5 had 100Oc)
  2e28,                    // lvl 13 -> 14 (20Oc; 1.5 had 5No)
  5e28                     // lvl 14 -> 15 (50Oc; 1.5 had 200No)
];
// 1.5: prestige 15 is the highest in each solar system (16 biomes, prestige 0 to 15).
const PRESTIGE_MAX = 15;
/*
 * 1.7: the egg worlds, where beasts hatch from eggs and grow by fusing in cocoons: the Interstellar
 * Comet (comet.js) and the Land of the Giants (giant_land.js, Sam 4 Dec: "just like how it works with
 * the comet world"). Both modules have the same shape; eggMod gives the one for a world, or null.
 */
const isEggSys = (sys) => sys === 'comet' || sys === 'giants';
const eggMod = (sys = state.currentSolarSystem) => (sys === 'comet' && typeof COMET !== 'undefined' ? COMET : sys === 'giants' && typeof GIANT_LAND !== 'undefined' ? GIANT_LAND : null);
/** The egg world being played now (not the Beast Hub), or null. */
const eggHere = () => (state.inBeastHub ? null : eggMod());
/** An egg world's saved field (cocoons, bank, bank10, stats, intro, unlocked, branch). */
const eggKey = (sys, k) => { const m = eggMod(sys); return m && m.KEYS ? m.KEYS[k] : null; };
/** Which egg world a beast hatches in (an egg giant, a comet beast), or null. */
const eggSysOf = (id) => { const t = BEAST_TEMPLATES[id]; return !t ? null : t.comet ? 'comet' : t.giant && t.giant.species && t.system === 'giants' ? 'giants' : null; };
// (The comet's module given the shape the Land of the Giants has.)
if (typeof COMET !== 'undefined') Object.assign(COMET, {
  SYS: 'comet', START: 'nebula_jelly_1', NAME: 'the Interstellar Comet', ICON: '☄',
  KEYS: { branch: 'cometSystem', cocoons: 'cometCocoons', bank: 'cometEggBank', bank10: 'cometEggBank10', stats: 'cometStats', intro: 'cometIntroSeen', unlocked: 'cometUnlocked' },
  isEgg: COMET.isComet, here: COMET.inComet,
  speciesOf: (id) => (BEAST_TEMPLATES[id] && BEAST_TEMPLATES[id].comet ? BEAST_TEMPLATES[id].comet.species : null),
  stageOfId: (id) => (BEAST_TEMPLATES[id] && BEAST_TEMPLATES[id].comet ? BEAST_TEMPLATES[id].comet.stage : 0),
});
const prestigeMaxHere = () => { const m = eggMod(); return m ? m.PRESTIGE_MAX : PRESTIGE_MAX; };
const atPrestigeMax = () => (state.prestigeLevel || 0) >= prestigeMaxHere();

// Upgrade details
const UPGRADE_CONFIGS = {
  meadowCapacity: {
    name: 'Meadow Expansion',
    desc: 'Increases the maximum number of beasts on the field (+3 per level).',
    baseCost: 5000000,
    costMultiplier: 11.5,
    maxLevel: 5,
    getValue: (lvl) => 10 + lvl * 3
  },
  crateSpeed: {
    name: 'Crate Drop Rate',
    desc: 'Reduces the time between free crate spawns (-1.5s per level).',
    baseCost: 2000000,
    costMultiplier: 11.0,
    maxLevel: 6,
    getValue: (lvl) => 15 - lvl * 1.5
  },
  crateQuality: {
    name: 'Crate Enchantment',
    desc: 'Crates have a chance to contain higher-tier beasts (T2 or T3).',
    baseCost: 50000000,
    costMultiplier: 13.5,
    maxLevel: 3,
    getValue: (lvl) => lvl
  },
  luckCharms: {
    name: 'Mutation Luck Charms',
    desc: 'Increases the chance of Rare, Super, and Ultra mutations (+15% per level).',
    baseCost: 25000000,
    costMultiplier: 12.5,
    maxLevel: 5,
    getValue: (lvl) => 1.0 + lvl * 0.15
  },
  autoCollector: {
    name: 'Essence Vacuum',
    desc: 'Automatically sweeps essence crystals from the ground instantly and silently.',
    baseCost: 12000000,
    costMultiplier: 12.5,
    maxLevel: 3,
    getValue: (lvl) => [Infinity, 4000, 2500, 1000][lvl] // ms intervals
  },
  activeClicks: {
    name: 'Active Core Click',
    desc: 'Increases the essence generated when tapping beasts directly.',
    baseCost: 1200000,
    costMultiplier: 11.5,
    maxLevel: 5,
    getValue: (lvl) => [1, 3, 8, 20, 50, 150][lvl]
  },
  crateAutoOpener: {
    name: 'Crate Auto-Opener',
    desc: 'Crates open by themselves sooner: 30s by default, 20s down to 5s with this upgrade.',
    baseCost: 15000000,
    costMultiplier: 12.0,
    maxLevel: 3,
    getValue: (lvl) => [20, 15, 10, 5][lvl]
  },
  essenceMagnet: {
    name: 'Essence Magnet',
    desc: 'Expands the hover detection radius for vacuuming essence crystals.',
    baseCost: 6000000,
    costMultiplier: 11.5,
    maxLevel: 3,
    getValue: (lvl) => [40, 80, 140, 220][lvl] // pixels radius
  },
  doubleMergeChance: {
    name: 'Double Evolution',
    desc: 'Merged beasts have a chance to evolve two tiers up at once (+5% per level).',
    baseCost: 35000000,
    costMultiplier: 13.5,
    maxLevel: 5,
    getValue: (lvl) => lvl * 0.05 // chance 0% to 25%
  },
  // 1.5: the comet's own: cocoons hatch sooner.
  fusionSpeed: {
    name: 'Fusion Speed',
    desc: 'Cocoons hatch 15% sooner per level.',
    baseCost: 1000000,
    costMultiplier: 14,
    maxLevel: 5,
    getValue: (lvl) => lvl
  },
  // 1.5: prestige 15 in Prime or Low Gravity only, slow on purpose.
  shardFeeder: {
    name: 'Shard Feeder',
    desc: 'Feeds the Shard Incubator by itself with your lowest Common, Rare or Super Rare beast: up to Tier 6, two tiers more each level, one every 25 minutes, five minutes sooner each level.',
    baseCost: 2e33,
    costMultiplier: 12,
    maxLevel: 5,
    getValue: (lvl) => lvl
  }
};
/** 1.5: which upgrades a world's shop offers (the comet drops the ones only the early worlds needed). */
const COMET_DROPPED_UPGRADES = ['luckCharms', 'activeClicks', 'crateAutoOpener', 'doubleMergeChance'];
const upgradeOffered = (id) => (isEggSys(state.currentSolarSystem) ? !COMET_DROPPED_UPGRADES.includes(id) && id !== 'shardFeeder' : id !== 'fusionSpeed' && (id !== 'shardFeeder' || state.prestigeLevel >= PRESTIGE_MAX));
const COMET_UPGRADE_WORDS = { crateSpeed: ['Egg Speed', 'Eggs fall sooner.'], crateQuality: ['Egg Quality', 'Eggs can hatch a tier higher (each level).'] };
/**
 * 1.6 (Sam, 1 Dec): the comet's upgrades cost comet shards, its own currency, and so they stay through
 * the comet's prestige (which clears its essence and meadow). The price of each level, from level 0.
 * (About 20,000 shards for all of them: a day or two of Shard Incubators.)
 */
const COMET_SHARD_PRICES = {
  meadowCapacity: [250, 450, 800, 1500, 2500],
  crateSpeed: [150, 250, 400, 700, 1200, 2000],
  crateQuality: [400, 1000, 2500],
  autoCollector: [100, 200, 500],
  essenceMagnet: [60, 150, 300],
  fusionSpeed: [300, 550, 1000, 1750, 3000],
};
/** This egg world's upgrade prices in shards (the Land of the Giants has its own, giant_land.js). */
const shardPrices = () => (state.currentSolarSystem === 'giants' && typeof GIANT_LAND !== 'undefined' ? GIANT_LAND.SHARD_PRICES : COMET_SHARD_PRICES);
const shardPriced = (id) => !state.inBeastHub && !!eggMod() && typeof COMET !== 'undefined' && !!shardPrices()[id];
/** What an upgrade's next level costs here, and in what (shards on the comet, essence elsewhere). */
function upgradeCost(id, lvl) {
  if (shardPriced(id)) { const p = shardPrices()[id]; return p[Math.min(lvl, p.length - 1)]; }
  const c = UPGRADE_CONFIGS[id];
  return Math.round(c.baseCost * Math.pow(c.costMultiplier, lvl));
}
/** Whether a shop button's price can be paid now (a data-shards button is paid in comet shards). */
function canAffordBtn(btn) {
  const cost = parseFloat(btn.getAttribute('data-cost'));
  if (!(cost >= 0)) return true;
  return (btn.hasAttribute('data-shards') ? state.cometShards || 0 : state.essence) >= cost;
}

// Biome settings
const BIOME_CONFIGS = [
  { name: 'Forest Meadow', theme: 'biome-0' },
  { name: 'Volcanic Canyon', theme: 'biome-1' },
  { name: 'Crystal Cavern', theme: 'biome-2' },
  { name: 'Sky Sanctuary', theme: 'biome-3' },
  { name: 'Cosmic Nebula', theme: 'biome-4' },
  { name: 'Celestial Cosmos', theme: 'biome-5' },
  { name: 'Demonic Abyss', theme: 'biome-6' },
  { name: 'Omega Nexus', theme: 'biome-7' },
  { name: 'Eldritch Spire', theme: 'biome-8' },
  { name: 'Singularity Void', theme: 'biome-9' },
  { name: 'Glittery Lava Plains', theme: 'biome-10' },
  { name: 'Dark Matter Core', theme: 'biome-11' },
  // 1.5: prestige 12 to 15.
  { name: 'Chrono Rift', theme: 'biome-12' },
  { name: 'Astral Throne', theme: 'biome-13' },
  { name: 'Shattered Heavens', theme: 'biome-14' },
  { name: 'Edge of Creation', theme: 'biome-15' }
];

const LOW_GRAVITY_BIOME_CONFIGS = [
  { name: 'Methane River', theme: 'biome-0' },
  { name: 'Iron Core', theme: 'biome-1' },
  { name: 'Helium Canopy', theme: 'biome-2' },
  { name: 'Ammonia Clouds', theme: 'biome-3' },
  { name: 'Carbon Frost', theme: 'biome-4' },
  { name: 'Nebula Shroud', theme: 'biome-5' },
  { name: 'Plasma Ocean', theme: 'biome-6' },
  { name: 'Dark Energy Void', theme: 'biome-7' },
  { name: 'Antimatter Abyss', theme: 'biome-8' },
  { name: 'Gravitational Core', theme: 'biome-9' },
  { name: 'Hypernova Plain', theme: 'biome-10' },
  { name: 'Quantum Singularity', theme: 'biome-11' },
  // 1.5: prestige 12 to 15.
  { name: 'Pulsar Fields', theme: 'biome-12' },
  { name: 'Magnetar Storm', theme: 'biome-13' },
  { name: 'Wormhole Reef', theme: 'biome-14' },
  { name: 'Event Horizon', theme: 'biome-15' }
];

function getActiveBiomes() {
  const em = eggMod();
  if (em) return em.BIOMES.map((name, i) => ({ name, theme: `biome-${i}` }));
  return state.currentSolarSystem === 'low_gravity' ? LOW_GRAVITY_BIOME_CONFIGS : BIOME_CONFIGS;
}

// 1.5: three worlds of beasts (Prime, Low Gravity and the Interstellar Comet), each its own saved branch.
// (1.7: and a fourth, the Land of the Giants.)
const SYSTEM_BRANCH = { prime: 'primeSystem', low_gravity: 'lowGravitySystem', comet: 'cometSystem', giants: 'giantsSystem' };
const SYSTEM_NAME = { prime: 'Solar System Prime', low_gravity: 'Low Gravity Solar System', comet: 'the Interstellar Comet', giants: 'the Land of the Giants' };
const branchOf = (sys) => state[SYSTEM_BRANCH[sys] || 'primeSystem'];
/** The beast a fresh field starts with: a Sparky, a Floaty Ray, or a hatchling Nebula Jelly on the comet. */
const startBeastFor = (sys) => (sys === 'low_gravity' ? 'floaty_ray' : sys === 'comet' ? 'nebula_jelly_1' : sys === 'giants' ? 'mournroot_1' : 'sparky');
const freshBranch = (sys) => ({
  essence: 0, prestigeLevel: 0, shopPurchases: {}, unlockedIncubators: [false, false, false],
  upgrades: { meadowCapacity: 0, crateSpeed: 0, crateQuality: 0, luckCharms: 0, autoCollector: 0, activeClicks: 0, crateAutoOpener: 0, essenceMagnet: 0, doubleMergeChance: 0, fusionSpeed: 0 },
  incubators: [0, 1, 2].map(() => ({ active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false })),
  beastsOnField: [{ type: startBeastFor(sys), x: 40, y: 50, evolved: false, infected: false, deathTimer: 45.0 }],
});

// Game engines
let audio = null;
let particles = null;

// UI variables
let activeTab = 'shop';
let draggedBeast = null;
let dragElement = null;
let dragStartedMoving = false;
// (1.7: where the finger is while a beast is dragged, for the trash bin: see overTrash. dragFromBin: the
// beast was just taken back out of the bin and the finger has not left the bin yet.)
let dragPointer = null;
let dragFromBin = false;
let dragStartX = 0;
let dragStartY = 0;
let detailsBeastId = 'sparky';
let detailsStateEvolved = false;
let lastClickedOrbTime = 0;
let consecutiveOrbsClicked = 0;

// Spawner loops variables
let crateTimer = 15;
let crateQueue = 0;
let lastFrameTime = Date.now();
let autoCollectTimer = 0;
let mouseX = 0;
let mouseY = 0;

// Cached playground dimensions to prevent layout thrashing inside gameLoop
let playgroundRect = { left: 0, top: 0, width: 0, height: 0 };
let gameLoopFrameCount = 0;

function updatePlaygroundRect() {
  const playground = document.getElementById('beast-playground');
  if (playground) {
    const rect = playground.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      playgroundRect = rect;
    }
  }
}

// Init game
window.addEventListener('DOMContentLoaded', () => {
  updatePlaygroundRect();
  window.addEventListener('resize', updatePlaygroundRect);

  // Disable pinch-zoom and double-tap zoom on iOS completely
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length > 1) {
      e.preventDefault();
    }
  }, { passive: false });

  let lastTouchEnd = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) {
      e.preventDefault();
    }
    lastTouchEnd = now;
  }, false);

  audio = new AudioEngine();
  particles = new ParticleSystem(document.getElementById('particles-canvas'));
  particles.loop();
  // 1.5: while a limited beast's event is live, a banner a moment after opening (limited.js).
  setTimeout(() => { if (typeof LIMITED !== 'undefined') try { LIMITED.banner(); } catch (e) { console.error(e); } }, 3500);

  // Load save data
  loadGame();
  // 1.4: battle mode (battle.js): the Battle tab, and noting beasts' prestige from here on.
  if (typeof BATTLE !== 'undefined') { try { BATTLE.init(); } catch (e) { console.error('battle init', e); } }
  // 1.4: the premium crate button showed none (and could not be pressed) after a restart until
  // a crate was bought, so crates won in battle seemed unusable. Show what is saved.
  updatePremiumCratesDisplay();

  // Mobile drawer listeners
  const menuBtn = document.getElementById('menu-toggle-btn');
  const sidebar = document.getElementById('sidebar-panel');
  const backdrop = document.getElementById('sidebar-backdrop');
  
  if (menuBtn && sidebar && backdrop) {
    const toggleMenu = () => {
      sidebar.classList.toggle('active');
      backdrop.classList.toggle('active');
      if (audio) audio.playClick();
    };
    menuBtn.addEventListener('click', toggleMenu);
    backdrop.addEventListener('click', toggleMenu);
  }

  // Setup UI components
  setupSidebarTabs();
  setupSettingsListeners();
  setupPlaygroundListeners();
  setupSpawnerListeners();
  setupModals();
  setupIncubatorListeners();
  setupDailySpin();
  setupBeastHub();
  setupSanctuaryFilters();
  
  // Render tabs
  renderShop();
  renderBeastopedia();
  renderSanctuary();
  
  // Start background timers
  setInterval(tickGameSeconds, 1000);
  requestAnimationFrame(gameLoop);

  // Click starts audio
  document.body.addEventListener('click', () => {
    if (audio && !audio.musicPlaying && !document.body.classList.contains('bt-in-battle') && !document.getElementById('battle-screen')) {
      audio.startMusic();
    }
  });

  window.__mbBooted = true;
  // App Store purchases last, once the game is running, and never able to stop it starting.
  // (15 Nov 2026: the 1.3 TestFlight build froze at launch because the purchase plugin was ready
  // at this point and a call in its setup threw, which ended this function before the save loaded.)
  startStoreKitWhenReady();
});

function startStoreKitWhenReady() {
  const tryInitStore = () => {
    if (typeof CdvPurchase === 'undefined') return false;
    try { initStoreKit(); } catch (e) { console.error('StoreKit: setup failed', e); }
    return true;
  };
  if (tryInitStore()) return;
  document.addEventListener('deviceready', tryInitStore);
  let attempts = 0;
  const interval = setInterval(() => {
    attempts++;
    if (tryInitStore() || attempts >= 30) clearInterval(interval);
  }, 100);
}

// Get dynamic target
function getPrestigeTarget() {
  if (atPrestigeMax()) return Infinity;
  const em = eggMod();
  if (em) return em.PRESTIGE_TARGETS[state.prestigeLevel || 0];
  const idx = Math.min(state.prestigeLevel, PRESTIGE_TARGETS.length - 1);
  return PRESTIGE_TARGETS[idx];
}

// Save game
function saveGame() {
  if (state.isResetting) return;
  state.maxTimeSeen = Math.max(state.maxTimeSeen || 0, Date.now());
  state.lastSaved = Date.now();
  
  // Serialize active beasts
  const savedBeasts = state.beastsOnField.map(b => ({
    type: b.type,
    x: b.x,
    y: b.y,
    evolved: b.evolved || false,
    infected: b.infected || false,
    deathTimer: b.deathTimer || 45.0
  }));

  // 1.3 fix: in the Beast Hub the beasts on screen are the hub's. Saving them as the solar system's
  // field (as 1.2.2 did, on entering the hub and every 10 seconds there) replaced the player's
  // field with the hub's beasts when they left. In the hub, the field's own beasts are kept as
  // they were and the hub's are saved as the hub's.
  const keptBranch = branchOf(state.currentSolarSystem);
  if (state.inBeastHub) {
    state.beastHubBeasts = savedBeasts.map(b => ({ type: b.type, x: b.x, y: b.y, evolved: b.evolved, infected: b.infected }));
  }
  const activeBranch = {
    essence: state.essence,
    prestigeLevel: state.prestigeLevel,
    shopPurchases: state.shopPurchases,
    unlockedIncubators: state.unlockedIncubators,
    upgrades: state.upgrades,
    incubators: state.incubators,
    beastsOnField: state.inBeastHub ? ((keptBranch && keptBranch.beastsOnField) || []) : savedBeasts
  };

  state[SYSTEM_BRANCH[state.currentSolarSystem] || 'primeSystem'] = activeBranch;

  const saveData = {
    currentSolarSystem: state.currentSolarSystem,
    autoOpenCrates: state.autoOpenCrates,
    autoCrateDrops: state.autoCrateDrops,
    doubleEssenceEndTime: state.doubleEssenceEndTime,
    rewardBoostUntil: state.rewardBoostUntil || 0,
    rewardBoostMult: state.rewardBoostMult || 1.5,
    hatchLift: state.hatchLift || {},
    premiumCratesCount: state.premiumCratesCount,
    unlockedBeasts: state.unlockedBeasts,
    unlockedEvolved: state.unlockedEvolved || [],
    sanctuaryBeasts: state.sanctuaryBeasts,
    trophyCounts: state.trophyCounts,
    t20MergesCount: state.t20MergesCount || 0,
    // 1.4.1: the merge achievements' counts and each species' road to its evolved form.
    mergeStats: state.mergeStats || null,
    evolveProgress: state.evolveProgress || {},
    lastTrashedBeast: state.lastTrashedBeast,
    lastSaved: state.lastSaved,
    primeSystem: state.primeSystem,
    lowGravitySystem: state.lowGravitySystem,
    // 1.5: the comet's branch, its cocoons, comet shards, whether it has been announced.
    cometSystem: state.cometSystem || null,
    cometCocoons: state.cometCocoons || [],
    cometShards: state.cometShards || 0,
    cometStats: state.cometStats || {},
    limited: state.limited || {},
    starborn: state.starborn || {},
    titans: state.titans || {},
    unparalleled: state.unparalleled || {},
    tales: state.tales || {},
    meadowGifts: state.meadowGifts || {},
    cometIntroSeen: !!state.cometIntroSeen,
    cometEggBank: state.cometEggBank || 0,
    // 1.7: Tier 10 eggs waiting, and what lies unopened on the meadow now (put back on load).
    cometEggBank10: state.cometEggBank10 || 0,
    fieldStash: state.inBeastHub ? null : unopenedOnField(true),
    cometUnlocked: !!state.cometUnlocked,
    // 1.7: the Land of the Giants, saved as the comet is.
    giantsSystem: state.giantsSystem || null,
    giantCocoons: state.giantCocoons || [],
    giantEggBank: state.giantEggBank || 0,
    giantEggBank10: state.giantEggBank10 || 0,
    giantStats: state.giantStats || {},
    giantIntroSeen: !!state.giantIntroSeen,
    giantsUnlocked: !!state.giantsUnlocked,
    shardIncubator: state.shardIncubator || null,
    shardFeedAt: state.shardFeedAt || 0,
    inBeastHub: state.inBeastHub,
    beastHubBeasts: state.beastHubBeasts,
    lastDailySpinDate: state.lastDailySpinDate,
    maxTimeSeen: state.maxTimeSeen,
    isTutorialCompleted: state.isTutorialCompleted,
    // 1.4: battle mode's progress (battle.js); older saves have none and start fresh.
    battle: state.battle || null
  };

  localStorage.setItem('mystic_beasts_evolution_save', JSON.stringify(saveData));
}

// Load game
function loadGame() {
  const data = localStorage.getItem('mystic_beasts_evolution_save');

  if (!data) {
    state.currentSolarSystem = 'prime';
    state.primeSystem = {
      essence: 0,
      prestigeLevel: 0,
      shopPurchases: {},
      unlockedIncubators: [false, false, false],
      upgrades: { meadowCapacity: 0, crateSpeed: 0, crateQuality: 0, luckCharms: 0, autoCollector: 0, activeClicks: 0, crateAutoOpener: 0, essenceMagnet: 0, doubleMergeChance: 0 },
      incubators: [
        { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
        { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
        { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false }
      ],
      beastsOnField: [
        { type: 'sparky', x: 30, y: 50, evolved: false, infected: false, deathTimer: 45.0 },
        { type: 'sparky', x: 60, y: 50, evolved: false, infected: false, deathTimer: 45.0 }
      ]
    };
    state.lowGravitySystem = {
      essence: 0,
      prestigeLevel: 0,
      shopPurchases: {},
      unlockedIncubators: [false, false, false],
      upgrades: { meadowCapacity: 0, crateSpeed: 0, crateQuality: 0, luckCharms: 0, autoCollector: 0, activeClicks: 0, crateAutoOpener: 0, essenceMagnet: 0, doubleMergeChance: 0 },
      incubators: [
        { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
        { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
        { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false }
      ],
      beastsOnField: [
        { type: 'floaty_ray', x: 30, y: 50, evolved: false, infected: false, deathTimer: 45.0 },
        { type: 'floaty_ray', x: 60, y: 50, evolved: false, infected: false, deathTimer: 45.0 }
      ]
    };
    
    // Load defaults to active
    state.essence = state.primeSystem.essence;
    state.prestigeLevel = state.primeSystem.prestigeLevel;
    state.shopPurchases = state.primeSystem.shopPurchases;
    state.unlockedIncubators = state.primeSystem.unlockedIncubators;
    state.upgrades = state.primeSystem.upgrades;
    state.incubators = state.primeSystem.incubators;
    
    applyBiomeBg(state.prestigeLevel);
    
    if (!state.isTutorialCompleted) {
      state.beastsOnField = [];
      setTimeout(() => {
        showTutorialStep(0);
      }, 1000);
    } else {
      state.primeSystem.beastsOnField.forEach(b => {
        spawnBeastOnField(b.type, b.x, b.y, b.evolved, b.infected, b.deathTimer);
      });
    }
    return;
  }

  try {
    const saveData = JSON.parse(data);
    state.currentSolarSystem = saveData.currentSolarSystem || 'prime';
    state.cometSystem = saveData.cometSystem || null;
    state.cometCocoons = saveData.cometCocoons || [];
    state.cometShards = saveData.cometShards || 0;
    state.cometStats = saveData.cometStats || {};
    state.limited = saveData.limited || {};
    state.starborn = saveData.starborn || {};
    state.titans = saveData.titans || {};
    state.unparalleled = saveData.unparalleled || {};
    state.tales = saveData.tales || {};
    state.meadowGifts = saveData.meadowGifts || {};
    state.cometIntroSeen = !!saveData.cometIntroSeen;
    state.cometEggBank = saveData.cometEggBank || 0;
    state.cometEggBank10 = saveData.cometEggBank10 || 0;
    state.cometUnlocked = !!saveData.cometUnlocked;
    state.giantsSystem = saveData.giantsSystem || null;
    state.giantCocoons = saveData.giantCocoons || [];
    state.giantEggBank = saveData.giantEggBank || 0;
    state.giantEggBank10 = saveData.giantEggBank10 || 0;
    state.giantStats = saveData.giantStats || {};
    state.giantIntroSeen = !!saveData.giantIntroSeen;
    state.giantsUnlocked = !!saveData.giantsUnlocked;
    state.shardIncubator = saveData.shardIncubator && typeof saveData.shardIncubator === 'object' ? saveData.shardIncubator : null;
    state.shardFeedAt = saveData.shardFeedAt || 0;
    state.autoOpenCrates = typeof saveData.autoOpenCrates !== 'undefined' ? saveData.autoOpenCrates : true;
    state.autoCrateDrops = typeof saveData.autoCrateDrops !== 'undefined' ? saveData.autoCrateDrops : true;
    state.doubleEssenceEndTime = saveData.doubleEssenceEndTime || 0;
    state.rewardBoostUntil = saveData.rewardBoostUntil || 0;
    state.rewardBoostMult = saveData.rewardBoostMult || 1.5;
    state.hatchLift = saveData.hatchLift || {};
    state.premiumCratesCount = saveData.premiumCratesCount || 0;
    state.unlockedBeasts = saveData.unlockedBeasts || ['sparky', 'floaty_ray'];
    state.unlockedEvolved = saveData.unlockedEvolved || [];
    state.sanctuaryBeasts = saveData.sanctuaryBeasts || [];
    state.trophyCounts = saveData.trophyCounts || { sparky: 1, floaty_ray: 1 };
    state.t20MergesCount = saveData.t20MergesCount || 0;
    state.mergeStats = saveData.mergeStats || null;
    state.evolveProgress = saveData.evolveProgress || {};
    state.lastTrashedBeast = saveData.lastTrashedBeast || null;
    state.lastSaved = saveData.lastSaved || Date.now();
    state.inBeastHub = saveData.inBeastHub || false;
    state.beastHubBeasts = saveData.beastHubBeasts || [];
    state.lastDailySpinDate = saveData.lastDailySpinDate || '';
    state.maxTimeSeen = saveData.maxTimeSeen || 0;
    state.isTutorialCompleted = typeof saveData.isTutorialCompleted !== 'undefined' ? saveData.isTutorialCompleted : false;
    state.battle = saveData.battle || null;
    // (1.7: eggs and crates that lay unopened on the meadow at the last save, put back where they came from.)
    putBackUnopened(saveData.fieldStash);

    // Map Prime System
    if (saveData.primeSystem) {
      state.primeSystem = saveData.primeSystem;
    } else {
      state.primeSystem = {
        essence: saveData.essence || 0,
        prestigeLevel: saveData.prestigeLevel || 0,
        shopPurchases: saveData.shopPurchases || {},
        unlockedIncubators: Array.isArray(saveData.unlockedIncubators) ? saveData.unlockedIncubators : [!!saveData.unlockedIncubators, false, false],
        upgrades: saveData.upgrades || {},
        incubators: saveData.incubators || [],
        beastsOnField: saveData.beastsOnField || []
      };
    }

    // Map Low Gravity System
    if (saveData.lowGravitySystem) {
      state.lowGravitySystem = saveData.lowGravitySystem;
    } else {
      state.lowGravitySystem = {
        essence: 0,
        prestigeLevel: 0,
        shopPurchases: {},
        unlockedIncubators: [false, false, false],
        upgrades: { meadowCapacity: 0, crateSpeed: 0, crateQuality: 0, luckCharms: 0, autoCollector: 0, activeClicks: 0, crateAutoOpener: 0, essenceMagnet: 0, doubleMergeChance: 0 },
        incubators: [
          { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
          { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
          { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false }
        ],
        beastsOnField: [
          { type: 'floaty_ray', x: 30, y: 50, evolved: false, infected: false, deathTimer: 45.0 },
          { type: 'floaty_ray', x: 60, y: 50, evolved: false, infected: false, deathTimer: 45.0 }
        ]
      };
    }

    // 1.5: prestige stops at 15 in each solar system. A save past it comes down to 15 (nothing else
    // is lost), and the player is told once.
    let cappedPrestige = false;
    for (const sys of [state.primeSystem, state.lowGravitySystem]) {
      if (sys && (sys.prestigeLevel || 0) > PRESTIGE_MAX) { sys.prestigeLevel = PRESTIGE_MAX; cappedPrestige = true; }
    }
    // (The comet's own prestige stops at 10.)
    if (state.cometSystem && typeof COMET !== 'undefined' && (state.cometSystem.prestigeLevel || 0) > COMET.PRESTIGE_MAX) state.cometSystem.prestigeLevel = COMET.PRESTIGE_MAX;
    if (state.giantsSystem && (state.giantsSystem.prestigeLevel || 0) > 10) state.giantsSystem.prestigeLevel = 10;
    // (1.6, Sam 1 Dec: comet beasts won before the comet opened were put on its meadow, and it opened
    // with its first prestiges all but done. A comet you have never been to starts fresh.)
    if (state.cometSystem && !state.cometIntroSeen && state.currentSolarSystem !== 'comet' && !((state.cometSystem.prestigeLevel || 0) > 0) && !(state.cometCocoons || []).length) state.cometSystem = null;
    if (cappedPrestige) setTimeout(() => showWarning('Prestige 15', 'Prestige now stops at 15 in each solar system, the sixteenth biome. Your prestige above 15 has come down to 15, and nothing else has changed.'), 2500);

    // Load active variables
    if (state.currentSolarSystem === 'comet' && !state.cometSystem) state.cometSystem = freshBranch('comet');
    if (state.currentSolarSystem === 'giants' && !state.giantsSystem) state.giantsSystem = freshBranch('giants');
    const activeSys = branchOf(state.currentSolarSystem);
    state.essence = activeSys.essence;
    state.prestigeLevel = activeSys.prestigeLevel;
    state.shopPurchases = activeSys.shopPurchases;
    state.unlockedIncubators = activeSys.unlockedIncubators;
    state.upgrades = activeSys.upgrades;
    state.incubators = activeSys.incubators;

    applyBiomeBg(state.prestigeLevel);

    // Spawn saved active beasts or Hub beasts
    if (state.inBeastHub) {
      if (state.beastHubBeasts && state.beastHubBeasts.length > 0) {
        state.beastHubBeasts.forEach(b => {
          spawnBeastOnField(b.type, b.x, b.y, b.evolved || false, b.infected || false);
        });
      } else {
        spawnBeastOnField(startBeastFor(state.currentSolarSystem), 50, 50, false, false);
      }
      document.getElementById('game-container').className = 'game-container biome-hub';
      const hubControls = document.getElementById('hub-controls');
      if (hubControls) hubControls.style.display = 'flex';
    } else {
      if (!state.isTutorialCompleted) {
        state.beastsOnField = [];
      } else if (activeSys.beastsOnField && activeSys.beastsOnField.length > 0) {
        activeSys.beastsOnField.forEach(b => {
          spawnBeastOnField(b.type, b.x, b.y, b.evolved, b.infected, b.deathTimer);
        });
      } else {
        spawnBeastOnField(startBeastFor(state.currentSolarSystem), 30, 50, false, false);
      }
    }
    if (isEggSys(state.currentSolarSystem)) setTimeout(drawCocoons, 300);

    // Refresh UI checkboxes
    const autoOpenToggle = document.getElementById('toggle-auto-open');
    if (autoOpenToggle) autoOpenToggle.checked = state.autoOpenCrates;
    const autoDropsToggle = document.getElementById('toggle-auto-drops');
    if (autoDropsToggle) autoDropsToggle.checked = state.autoCrateDrops;

    // Refresh locks
    updateIncubatorsVisibility();
    restoreIncubatorSlotUI(0);
    restoreIncubatorSlotUI(1);
    restoreIncubatorSlotUI(2);
    
    // Refresh trash UI
    updateTrashBinUI();
    updateBeastopediaProgressBar();

    // Offline progress
    const timePassedMs = Date.now() - state.lastSaved;
    const timePassedSec = Math.floor(timePassedMs / 1000);

    if (timePassedSec > 30) {
      // (1.6: every solar system's meadow earns for the time away, not only the one you left open.)
      const r = earnWhileAway(timePassedSec, state.lastSaved);
      if (r.here > 0 || r.others.length) {
        setTimeout(() => {
          showOfflineEarningsPopup(r.here, r.away, r.others, r.eggs);
        }, 800);
      }
    }
    if (!state.isTutorialCompleted) {
      state.essence = 0;
      state.prestigeLevel = 0;
      state.shopPurchases = {};
      state.unlockedIncubators = [false, false, false];
      state.upgrades = { meadowCapacity: 0, crateSpeed: 0, crateQuality: 0, luckCharms: 0, autoCollector: 0, activeClicks: 0, crateAutoOpener: 0, essenceMagnet: 0, doubleMergeChance: 0 };
      state.unlockedBeasts = ['sparky', 'floaty_ray'];
      state.unlockedEvolved = [];
      state.sanctuaryBeasts = [];
      state.trophyCounts = { sparky: 1, floaty_ray: 1 };
      state.t20MergesCount = 0;
      state.mergeStats = null;
      state.evolveProgress = {};
      state.premiumCratesCount = 0;
      state.doubleEssenceEndTime = 0;
      state.battle = null;
      state.beastsOnField = [];

      state.primeSystem = {
        essence: 0,
        prestigeLevel: 0,
        shopPurchases: {},
        unlockedIncubators: [false, false, false],
        upgrades: { meadowCapacity: 0, crateSpeed: 0, crateQuality: 0, luckCharms: 0, autoCollector: 0, activeClicks: 0, crateAutoOpener: 0, essenceMagnet: 0, doubleMergeChance: 0 },
        incubators: [
          { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
          { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
          { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false }
        ],
        beastsOnField: []
      };
      state.lowGravitySystem = {
        essence: 0,
        prestigeLevel: 0,
        shopPurchases: {},
        unlockedIncubators: [false, false, false],
        upgrades: { meadowCapacity: 0, crateSpeed: 0, crateQuality: 0, luckCharms: 0, autoCollector: 0, activeClicks: 0, crateAutoOpener: 0, essenceMagnet: 0, doubleMergeChance: 0 },
        incubators: [
          { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
          { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
          { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false }
        ],
        beastsOnField: []
      };

      updateHUD();
      renderShop();
      renderBeastopedia();
      renderSanctuary();

      setTimeout(() => {
        showTutorialStep(0);
      }, 1000);
    }
  } catch (e) {
    console.error("Failed to load save:", e);
    spawnBeastOnField(startBeastFor(state.currentSolarSystem), 30, 50, false, false);
  }
}

// Updates locks in HTML
function updateIncubatorsVisibility() {
  const ped1 = document.getElementById('incubator-pedestal');
  const ped2 = document.getElementById('incubator-pedestal-2');
  const ped3 = document.getElementById('incubator-pedestal-3');

  if (typeof COMET !== 'undefined') drawShardIncubator();
  // (1.5: comet beasts grow by fusion and never go in an incubator, so the comet has none; nor the Land of the Giants.)
  if (state.inBeastHub || isEggSys(state.currentSolarSystem)) {
    if (ped1) ped1.style.display = 'none';
    if (ped2) ped2.style.display = 'none';
    if (ped3) ped3.style.display = 'none';
    return;
  }

  if (ped1) ped1.style.display = 'flex';
  const lock1 = document.getElementById('incubator-1-lock');
  const lock2 = document.getElementById('incubator-2-lock');
  const lock3 = document.getElementById('incubator-3-lock');

  // Alpha
  if (state.unlockedIncubators[0]) {
    if (lock1) lock1.style.display = 'none';
  } else {
    if (lock1) lock1.style.display = 'flex';
  }

  // Beta unlocked at prestige 3+
  if (state.prestigeLevel >= 3) {
    if (ped2) ped2.style.display = 'flex';
    if (state.unlockedIncubators[1]) {
      if (lock2) lock2.style.display = 'none';
    } else {
      if (lock2) lock2.style.display = 'flex';
    }
  } else {
    if (ped2) ped2.style.display = 'none';
  }

  // Gamma unlocked at prestige 5+
  if (state.prestigeLevel >= 5) {
    if (ped3) ped3.style.display = 'flex';
    if (state.unlockedIncubators[2]) {
      if (lock3) lock3.style.display = 'none';
    } else {
      if (lock3) lock3.style.display = 'flex';
    }
  } else {
    if (ped3) ped3.style.display = 'none';
  }
}

// Restores slot SVG and rings on load
function restoreIncubatorSlotUI(slotNum) {
  const inc = state.incubators[slotNum];
  let suffix = '';
  if (slotNum === 1) suffix = '-2';
  if (slotNum === 2) suffix = '-3';
  const pedestal = document.getElementById(`incubator-pedestal${suffix}`);
  const slot = document.getElementById(`incubator-slot-render${suffix}`);
  const overlay = document.getElementById(`incubator-progress-overlay${suffix}`);
  const ring = document.getElementById(`incubator-progress-ring${suffix}`);
  const label = document.getElementById(`incubator-countdown${suffix}`);

  if (inc && inc.active) {
    if (slot) slot.innerHTML = getBeastSVG(inc.beastType, inc.evolvedState, inc.isInfected);
    if (overlay) overlay.style.display = 'flex';
    if (inc.complete) {
      if (slotNum === 2) {
        if (label) label.innerText = 'Purified!';
      } else {
        const done = ((state.evolveProgress || {})[inc.beastType] || 0) + 1;
        if (label) label.innerText = inc.isInfected ? 'Cured!' : done >= EVOLVE_NEEDED ? 'Evolved!' : `${done}/${EVOLVE_NEEDED}`;
      }
      if (ring) ring.style.strokeDashoffset = 0;
      if (pedestal) pedestal.classList.add('hovering-compatible');
    } else {
      if (slotNum === 2) {
        if (label) label.innerText = `Purifying: ${Math.ceil(inc.timer)}s`;
      } else {
        if (label) label.innerText = inc.isInfected ? `Curing: ${Math.ceil(inc.timer)}s` : `${Math.ceil(inc.timer)}s`;
      }
      const offset = 263.89 - (inc.timer / inc.maxTime) * 263.89;
      if (ring) ring.style.strokeDashoffset = offset;
    }
  } else {
    if (slot) slot.innerHTML = '';
    if (overlay) overlay.style.display = 'none';
    if (pedestal) pedestal.classList.remove('hovering-compatible');
  }
}

// Applies dynamic biome themes
// Applies dynamic biome themes
function applyBiomeBg(prestigeLevel) {
  const bg = document.getElementById('meadow-bg');
  if (!bg) return;
  bg.className = '';

  if (state.inBeastHub) {
    bg.classList.add('biome-hub');
    if (audio) {
      try {
        audio.changeBiomeMusic(4); // Play space music (Cosmic track)
      } catch (e) {
        console.error('Audio hub transition failed:', e);
      }
    }
    // Clear space background decorations
    const container = document.getElementById('biome-decoration-layer');
    if (container) container.innerHTML = '';
    return;
  }

  const activeBiomes = getActiveBiomes();
  const idx = Math.min(prestigeLevel, activeBiomes.length - 1);
  bg.classList.add(activeBiomes[idx].theme);

  if (state.currentSolarSystem === 'low_gravity') {
    bg.classList.add('low-gravity');
  }
  if (state.currentSolarSystem === 'comet') bg.classList.add('low-gravity', 'comet');
  if (state.currentSolarSystem === 'giants') bg.classList.add('giants');

  // Update generative music dynamically to match the theme of the new biome
  if (audio) {
    try {
      audio.changeBiomeMusic(idx);
    } catch (e) {
      console.error('Audio biome transition failed:', e);
    }
  }

  // Render space background decorations if in low_gravity system
  renderSpaceBackground(idx);
}

// Renders GPU-accelerated stars, galaxies, and meteorites in the background
function renderSpaceBackground(biomeIndex) {
  const container = document.getElementById('biome-decoration-layer');
  if (!container) return;
  container.innerHTML = '';

  if (state.currentSolarSystem !== 'low_gravity' && state.currentSolarSystem !== 'comet') {
    return; // Only space biomes get this night sky
  }

  let html = '';

  // Twinkling stars
  const starsCount = 35;
  for (let i = 0; i < starsCount; i++) {
    const left = (Math.random() * 100).toFixed(2);
    const top = (Math.random() * 70).toFixed(2);
    const size = (Math.random() * 2 + 1).toFixed(1);
    const delay = (Math.random() * 5).toFixed(2);
    const duration = (Math.random() * 3 + 2).toFixed(2);
    const op = (Math.random() * 0.4 + 0.4).toFixed(2);
    html += `<div class="space-star" style="left: ${left}%; top: ${top}%; width: ${size}px; height: ${size}px; opacity: ${op}; animation: space-twinkle ${duration}s ease-in-out infinite alternate; animation-delay: ${delay}s;"></div>`;
  }

  // Shooting stars
  const shootingStarsCount = 3;
  for (let i = 0; i < shootingStarsCount; i++) {
    const left = (Math.random() * 60 + 20).toFixed(2);
    const top = (Math.random() * 30 + 5).toFixed(2);
    const delay = (Math.random() * 15).toFixed(2);
    const duration = (Math.random() * 4 + 3).toFixed(2);
    html += `<div class="space-shooting-star" style="left: ${left}%; top: ${top}%; animation: space-shooting ${duration}s linear infinite; animation-delay: ${delay}s;"></div>`;
  }

  // Meteorites
  const meteoritesCount = 2;
  for (let i = 0; i < meteoritesCount; i++) {
    const left = (Math.random() * 90).toFixed(2);
    const top = (Math.random() * 40 + 10).toFixed(2);
    const size = (Math.random() * 15 + 10).toFixed(0);
    const delay = (Math.random() * -20).toFixed(2); // Negative delay to start immediately
    const duration = (Math.random() * 40 + 40).toFixed(0);
    html += `
      <div class="space-meteorite" style="left: ${left}%; top: ${top}%; width: ${size}px; height: ${size}px; animation: space-meteor-drift ${duration}s linear infinite; animation-delay: ${delay}s;">
        <svg viewBox="0 0 24 24" style="width:100%; height:100%; fill:#2d2d35; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4));">
          <path d="M12 2L4 6l-2 6 3 7 7 3 8-4 2-6-3-8z" fill="#202025" />
          <path d="M12 2l4 2 2 6-3 8-7 3-3-7-2-6z" fill="#2d2d35" />
          <circle cx="8" cy="8" r="1.5" fill="#1b1b22" />
          <circle cx="15" cy="12" r="2" fill="#1b1b22" />
          <circle cx="11" cy="16" r="1.2" fill="#1b1b22" />
        </svg>
      </div>
    `;
  }

  // Spinning galaxies
  const galaxiesCount = 2;
  for (let i = 0; i < galaxiesCount; i++) {
    const left = (i === 0 ? Math.random() * 25 + 10 : Math.random() * 25 + 65).toFixed(2);
    const top = (Math.random() * 25 + 10).toFixed(2);
    const size = (Math.random() * 40 + 60).toFixed(0);
    const duration = (Math.random() * 60 + 60).toFixed(0);
    const rot = (Math.random() * 360).toFixed(0);

    html += `
      <div class="space-galaxy-container" style="left: ${left}%; top: ${top}%; width: ${size}px; height: ${size}px; transform: rotate(${rot}deg);">
        <svg class="space-galaxy" viewBox="0 0 100 100" style="animation: space-galaxy-spin ${duration}s linear infinite; width:100%; height:100%;">
          <defs>
            <radialGradient id="galaxy-grad-${biomeIndex}-${i}" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="var(--space-glow)" stop-opacity="1" />
              <stop offset="25%" stop-color="var(--space-core)" stop-opacity="0.8" />
              <stop offset="60%" stop-color="var(--space-arms)" stop-opacity="0.35" />
              <stop offset="100%" stop-color="var(--space-arms)" stop-opacity="0" />
            </radialGradient>
          </defs>
          <!-- Spiral Arm 1 -->
          <path d="M 50 50 Q 65 35 80 50 T 50 80 Q 25 75 35 60 T 50 50" fill="none" stroke="url(#galaxy-grad-${biomeIndex}-${i})" stroke-width="6" stroke-linecap="round" opacity="0.7" />
          <!-- Spiral Arm 2 -->
          <path d="M 50 50 Q 35 65 20 50 T 50 20 Q 75 25 65 40 T 50 50" fill="none" stroke="url(#galaxy-grad-${biomeIndex}-${i})" stroke-width="6" stroke-linecap="round" opacity="0.7" />
          <!-- Center core -->
          <circle cx="50" cy="50" r="8" fill="var(--space-glow)" />
        </svg>
      </div>
    `;
  }

  container.innerHTML = html;
}


// Calculates the sanctuary perk multiplier based on beast tier and rarity
function getBeastPerkScale(template) {
  if (!template) return 1.0;
  const tier = template.tier || 1;
  const tierMult = 1.0 + (tier - 1) * 0.10;
  let rarityMult = 1.0;
  switch (template.rarity) {
    case 'COMMON': rarityMult = 1.0; break;
    case 'RARE': rarityMult = 1.4; break;
    case 'SUPER_RARE': rarityMult = 1.8; break;
    case 'ULTRA_RARE': rarityMult = 2.2; break;
    case 'LEGENDARY': rarityMult = 2.6; break;
    case 'GODLY': rarityMult = 3.0; break;
  }
  return tierMult * rarityMult;
}

// Calculate passive income
function calculateTotalCps() {
  let fieldCps = 0;
  state.beastsOnField.forEach(b => {
    // Infected beasts generate 0 CPS!
    if (b.infected) return;

    const template = BEAST_TEMPLATES[b.type];
    if (template) {
      const evolvedMultiplier = b.evolved ? 3.0 : 1.0;
      fieldCps += template.baseCps * evolvedMultiplier;
    }
  });

  const prestigeMult = 1.0 + state.prestigeLevel * 1.0;

  return fieldCps * prestigeMult * sanctuaryIncomeMult();
}

/** The sanctuary's bonus to every meadow's income (its Earth, Cosmic, Void, Deity and Light beasts). */
function sanctuaryIncomeMult() {
  let sanctuaryPassiveMult = 1.0;
  state.sanctuaryBeasts.forEach(beastId => {
    const template = BEAST_TEMPLATES[beastId];
    if (template) {
      const scale = getBeastPerkScale(template);
      if (template.element === 'EARTH') {
        sanctuaryPassiveMult += 0.25 * scale;
      } else if (['COSMIC', 'VOID', 'DEITY'].includes(template.element)) {
        sanctuaryPassiveMult += 0.15 * scale;
      } else if (template.element === 'LIGHT') {
        sanctuaryPassiveMult += 0.15 * scale;
      }
    }
  });

  return sanctuaryPassiveMult;
}

/**
 * 1.6 (Sam, 30 Nov: left overnight in Low Gravity, his Prime meadow earned nothing towards its
 * prestige): every solar system's meadow earns all the time, whichever one you are in, and in the
 * Beast Hub too. A system you are not in earns from its saved field at its own prestige, just as it
 * would on screen.
 */
function branchCps(br) {
  if (!br || !Array.isArray(br.beastsOnField)) return 0;
  let fieldCps = 0;
  for (const b of br.beastsOnField) {
    if (!b || b.infected) continue;
    const template = BEAST_TEMPLATES[b.type];
    if (template) fieldCps += template.baseCps * (b.evolved ? 3.0 : 1.0);
  }
  return fieldCps * (1.0 + (br.prestigeLevel || 0)) * sanctuaryIncomeMult();
}
/** What the system you are in earns a second (in the Beast Hub, its meadow's beasts still earn). */
const hereCps = () => (state.inBeastHub ? branchCps(branchOf(state.currentSolarSystem)) : calculateTotalCps());
/** The systems you are not in, with their saved branches. */
const otherBranches = () => Object.entries(SYSTEM_BRANCH).filter(([sys, key]) => sys !== state.currentSolarSystem && state[key] && (!isEggSys(sys) || state[eggKey(sys, 'unlocked')])).map(([sys, key]) => [sys, state[key]]);
const SYSTEM_WHERE = { prime: 'in Prime', low_gravity: 'in Low Gravity', comet: 'on the Comet', giants: 'in the Land of the Giants' };
/**
 * Time away (the app closed, or the phone asleep with the app open): every system earns for it, up to
 * twelve hours, doubled for the part a 2x boost still had to run. Returns what each earned.
 */
function earnWhileAway(sec, since) {
  const eggs = cometEggsWhileAway(sec);
  const away = Math.min(sec, 12 * 3600);
  const boosted = Math.min(away, Math.max(0, Math.floor((state.doubleEssenceEndTime - since) / 1000)));
  const secs = away + boosted;
  const here = hereCps() * secs;
  state.essence += here;
  const others = [];
  for (const [sys, br] of otherBranches()) {
    const got = branchCps(br) * secs;
    if (got > 0) { br.essence = (br.essence || 0) + got; others.push([sys, got]); }
  }
  return { away, here, others, eggs };
}
/**
 * 1.6 (Sam, 1 Dec): on the comet, the egg countdown keeps running while you are away (the app closed,
 * or the phone asleep). The eggs that would have fallen wait in the comet's egg bank and fall as room
 * allows: as many as would have been waiting had the app stayed open, up to five on the meadow with
 * automatic drops on and five more in the delivery queue, none if the meadow was full.
 */
function cometEggsWhileAway(sec) {
  const em = eggHere();
  if (!em || !(sec > 0)) return 0;
  const cool = Math.max(1, Math.round(getCrateCooldown()));
  let fell = sec >= crateTimer ? 1 + Math.floor((sec - crateTimer) / cool) : 0;
  crateTimer = fell ? cool - ((sec - crateTimer) % cool) : crateTimer - sec;
  const meadow = UPGRADE_CONFIGS.meadowCapacity.getValue(state.upgrades.meadowCapacity) - state.beastsOnField.length - cratesOnField();
  if (meadow <= 0) return 0;
  const onField = state.autoCrateDrops ? Math.max(0, Math.min(meadow, MAX_FIELD_CRATES - cratesOnField())) : 0;
  const queued = meadow > onField ? Math.max(0, 5 - crateQueue) : 0;
  fell = Math.min(fell, onField + queued);
  if (fell > 0) state[em.KEYS.bank] = (state[em.KEYS.bank] || 0) + fell;
  return fell;
}

// Calculate active clicker values
function getClickMultiplier() {
  let clickUpgradeVal = UPGRADE_CONFIGS.activeClicks.getValue(state.upgrades.activeClicks);
  let clickMultiplier = 1.0;
  state.sanctuaryBeasts.forEach(beastId => {
    const template = BEAST_TEMPLATES[beastId];
    if (template) {
      const scale = getBeastPerkScale(template);
      if (template.element === 'FIRE') {
        clickMultiplier += 0.25 * scale;
      } else if (template.element === 'LIGHT') {
        clickMultiplier += 0.10 * scale;
      }
    }
  });
  return clickUpgradeVal * clickMultiplier;
}

// Calculate crate drop speed cooldown
function getCrateCooldown() {
  // (1.5: comet eggs fall two and a half times as slowly; 1.7 giant eggs too.)
  const baseVal = UPGRADE_CONFIGS.crateSpeed.getValue(state.upgrades.crateSpeed) * (eggHere() ? 2.5 : 1);
  let speedMultiplier = 1.0;
  state.sanctuaryBeasts.forEach(beastId => {
    const template = BEAST_TEMPLATES[beastId];
    if (template && template.element === 'WATER') {
      const scale = getBeastPerkScale(template);
      speedMultiplier += 0.25 * scale;
    }
  });
  return baseVal / speedMultiplier;
}

// Spawns a beast object on field
/**
 * 1.7 (Sam, 7 Dec): giants (the titans too, who live in the Prime meadow) and comet beasts never catch
 * the plague, and on the comet and in the Land of the Giants nothing does. A save that has one sick is
 * cured as it is laid out.
 */
function plagueProof(type) {
  const t = BEAST_TEMPLATES[type];
  return !!(t && (t.comet || t.giant)) || (!state.inBeastHub && (state.currentSolarSystem === 'comet' || state.currentSolarSystem === 'giants'));
}

function spawnBeastOnField(beastId, x, y, evolved = false, infected = false, deathTimer = 45.0) {
  const template = BEAST_TEMPLATES[beastId];
  if (!template) return null;
  if (infected && plagueProof(beastId)) infected = false;

  const instanceId = 'beast-' + Math.random().toString(36).substr(2, 9);
  
  const container = document.createElement('div');
  container.className = 'beast-container';
  container.id = instanceId;
  container.style.left = '0px';
  container.style.top = '0px';

  // 1.3: size reads by tier (10.5% a tier to Tier 12, gentler after); rarity only nudges it now
  // that the glow shows rarity. The old formula is kept below for reference but not used.
  const tierCurve = 56 * Math.pow(1.105, Math.min(template.tier, 12) - 1) * Math.pow(1.05, Math.max(0, template.tier - 12));
  const rarityNudge = { COMMON: 1, RARE: 1.03, SUPER_RARE: 1.06, ULTRA_RARE: 1.09, LEGENDARY: 1.12, GODLY: 1.15, DARK_MATTER: 1.18 }[template.rarity] || 1;
  let baseSize = 75; // base Sparky size
  let tierBonus = (template.tier - 1) * 6; // +6px per tier (up to +72px for T13)
  
  let rarityScale = 1.0;
  if (template.rarity === 'RARE') rarityScale = 1.12;
  else if (template.rarity === 'SUPER_RARE') rarityScale = 1.25;
  else if (template.rarity === 'ULTRA_RARE') rarityScale = 1.38;
  else if (template.rarity === 'LEGENDARY') rarityScale = 1.45;
  else if (template.rarity === 'GODLY') rarityScale = 1.55;
  else if (template.rarity === 'DARK_MATTER') rarityScale = 1.65;
  
  let evolvedScale = evolved ? 1.18 : 1.0;
  let tierScale = 1.0;
  if (template.tier > 15) {
    tierScale = 1.0 + (template.tier - 15) * 0.08; // T16: 1.08x, T17: 1.16x, T18: 1.24x, T19: 1.32x, T20: 1.40x
  }
  const oldSize = Math.round((baseSize + tierBonus) * rarityScale * evolvedScale * tierScale);
  // (1.5, Sam 24 Nov: low comet beasts were tiny; a comet beast's box is never under 96.)
  // (1.6, Sam 29 Nov: the Starborn stand a third bigger than other beasts.)
  // (1.7: a giant's box a fifth bigger, and its picture fills more of it than a comet beast's does, so it
  // stands well over any other beast without covering the whole meadow.)
  const finalSize = Math.round(Math.max(template.comet ? 96 : 0, template.giant ? 130 : 0, Math.round(tierCurve * rarityNudge * (evolved ? 1.1 : 1)) || oldSize) * (template.starborn ? 1.3 : template.giant ? 1.2 : 1));

  container.style.width = `${finalSize}px`;
  container.style.height = `${finalSize}px`;

  // 1.3: the beast's finished picture, its rarity glow and its shadow (field.js, art.js).
  FIELD.dress(container, beastId, evolved, infected);

  // Add tag
  const tag = document.createElement('div');
  tag.className = `beast-tag ${evolved ? 'evolved-tag' : ''} ${infected ? 'infected-tag' : ''}`;
  
  let tagColor = '#b0c4de';
  if (template.rarity === 'RARE') tagColor = 'var(--rarity-rare)';
  else if (template.rarity === 'SUPER_RARE') tagColor = 'var(--rarity-super-rare)';
  else if (template.rarity === 'ULTRA_RARE') tagColor = 'var(--rarity-ultra-rare)';
  else if (template.rarity === 'LEGENDARY') tagColor = 'var(--rarity-legendary)';
  else if (template.rarity === 'GODLY') tagColor = 'var(--rarity-godly)';
  else if (template.rarity === 'DARK_MATTER') tagColor = 'var(--rarity-dark-matter)';
  
  if (isBossBeast(beastId)) {
    tag.innerHTML = `<span style="color:#ff3333">☠</span> ${template.name}`;
    tag.style.background = 'rgba(0, 0, 0, 0.7)';
    tag.style.borderColor = '#ff3333';
  } else {
    const star = evolved ? '<span style="color:#ffd700">✦</span>' : `<span style="color:${tagColor}">★</span>`;
    tag.innerHTML = `${star} T${template.tier}${evolved ? ' Ev' : ''}`;
  }
  container.appendChild(tag);

  // If infected, draw death timer label capsules
  if (infected) {
    const dTag = document.createElement('div');
    dTag.className = 'death-timer-label';
    dTag.innerHTML = `☠ <span class="death-time-num">${Math.ceil(deathTimer)}</span>s`;
    container.appendChild(dTag);
  }

  document.getElementById('beast-playground').appendChild(container);

  // Wandering angles
  const angle = Math.random() * Math.PI * 2;
  
  let windSpeedMult = 1.0;
  state.sanctuaryBeasts.forEach(sBeast => {
    const sTemplate = BEAST_TEMPLATES[sBeast];
    if (sTemplate && sTemplate.element === 'WIND') {
      const scale = getBeastPerkScale(sTemplate);
      windSpeedMult += 0.25 * scale;
    }
  });

  let speed = (0.2 + Math.random() * 0.4) * windSpeedMult;
  if (beastId === 'shadow_fiend' || beastId === 'void_parasite') {
    speed = 0.8 + Math.random() * 0.4;
  } else if (beastId === 'shadow_fiend_evolved' || beastId === 'void_parasite_evolved') {
    speed = 1.4 + Math.random() * 0.4;
  }

  const beast = {
    id: instanceId,
    type: beastId,
    dom: container,
    x: x,
    y: y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    speed: speed,
    direction: Math.cos(angle) > 0 ? 1 : -1,
    lastWalkChange: Date.now() + Math.random() * 2000,
    evolved: evolved,
    infected: infected,
    deathTimer: deathTimer,
    spreadTimer: (state.prestigeLevel >= 5) ? 5.0 : 10.0,
    orbTimer: Math.random() * 5000
  };

  // Flip unmirroring & positioning (1.3: in the world's own pixels, whatever the camera's zoom)
  const w = WORLD.worldSize().w;
  const h = WORLD.worldSize().h;
  const pxX = (x / 100) * w;
  const pxY = (y / 100) * h;
  container.style.transform = `translate3d(${pxX}px, ${pxY}px, 0) scaleX(${beast.direction < 0 ? -1 : 1})`;
  tag.style.transform = beast.direction < 0 ? 'scaleX(-1)' : 'scaleX(1)';

  state.beastsOnField.push(beast);
  updateHUD();
  
  return beast;
}

// Spawns a physical Crate on the field
// 1.3: crates on the field (unopened), and whether the meadow has room for one more to hatch.
const MAX_FIELD_CRATES = 5;
function cratesOnField() {
  return document.querySelectorAll('#beast-playground .crate-container').length;
}
function fieldHasRoom() {
  const maxCap = UPGRADE_CONFIGS.meadowCapacity.getValue(state.upgrades.meadowCapacity);
  return state.beastsOnField.length + cratesOnField() < maxCap;
}

function spawnCrateOnField(opts = {}) {
  // 1.3: never more than MAX_FIELD_CRATES on the field, whatever asks; any extra waits in the queue.
  if (cratesOnField() >= MAX_FIELD_CRATES) {
    if (crateQueue < 5) crateQueue++;
    updateCrateQueueBadge();
    return;
  }
  const playground = document.getElementById('beast-playground');
  
  const instanceId = 'crate-' + Math.random().toString(36).substr(2, 9);
  const crateAt = WORLD.viewPct(10 + Math.random() * 70, 30 + Math.random() * 35);
  const landX = crateAt.x;
  const landY = crateAt.y;

  const container = document.createElement('div');
  container.className = 'crate-container';
  container.id = instanceId;
  container.style.left = `${landX}%`;
  container.style.top = `${landY}%`;
  // Start offscreen high above with a slight squash/stretch scale
  container.style.transform = 'translateY(-100vh) scaleY(1.3)';
  container.style.opacity = '0';
  
  container.setAttribute('data-spawned-at', Date.now());
  container.setAttribute('data-land-x', landX);
  container.setAttribute('data-land-y', landY);

  const em = eggHere();
  if (em) container.classList.add('comet-egg');
  if (em === (typeof GIANT_LAND !== 'undefined' ? GIANT_LAND : 0)) container.classList.add('giant-egg');
  container.innerHTML = em ? em.eggSvg() : ART.crate(false); // 1.3; 1.5 an egg on the comet; 1.7 a giant's egg in their land
  if (em && opts.tier10) { container.dataset.tier10 = '1'; container.classList.add('egg-10'); container.innerHTML = em.egg10Svg(); }

  playground.appendChild(container);

  if (audio) audio.playCrateDrop();

  // Force reflow
  void container.offsetWidth;

  // Apply smooth drop transition using transform (compositor thread)
  container.style.transition = 'transform 0.65s cubic-bezier(0.25, 1, 0.5, 1), opacity 0.3s ease-out';
  container.style.transform = 'translateY(0) scaleY(1)';
  container.style.opacity = '1';

  // Listen for transition end to apply shake effect and spawn collision particles
  container.addEventListener('transitionend', function onFallEnd(e) {
    if (e.propertyName === 'transform') {
      container.removeEventListener('transitionend', onFallEnd);
      container.style.transition = ''; // reset transition
      container.classList.add('shake');
      if (particles) {
        const absolutePos = getAbsolutePosition(landX, landY);
        particles.spawnClick(absolutePos.x, absolutePos.y);
      }
    }
  });
  
  container.addEventListener('click', (e) => {
    e.stopPropagation();
    openCrate(instanceId, landX, landY);
  });
}

function getHighestUnlockedTier() {
  let highest = 1;
  const currentSys = state.currentSolarSystem || 'prime';
  state.unlockedBeasts.forEach(id => {
    const template = BEAST_TEMPLATES[id];
    if (template && (template.system || 'prime') === currentSys) {
      if (template.tier > highest) {
        highest = template.tier;
      }
    }
  });
  return highest;
}

// Helper to calculate the mean tier of active beasts on the field (including active incubators)
function getMeanTierOnField() {
  let count = state.beastsOnField.length;
  let sum = 0;
  
  state.beastsOnField.forEach(b => {
    const template = BEAST_TEMPLATES[b.type];
    if (template) sum += template.tier;
  });
  
  // Include beasts currently in incubators
  state.incubators.forEach(inc => {
    if (inc.active && inc.beastType) {
      const template = BEAST_TEMPLATES[inc.beastType];
      if (template) {
        sum += template.tier;
        count++;
      }
    }
  });

  if (count === 0) return 1;
  return sum / count;
}

// Opens crate (with 8% plague infection chance starting at prestige 3)
function openCrate(crateId, x, y) {
  if (!state.isTutorialCompleted) {
    if (state.tutorialStage !== 1) {
      return;
    }
  }
  const maxCap = state.inBeastHub ? 25 : UPGRADE_CONFIGS.meadowCapacity.getValue(state.upgrades.meadowCapacity);
  if (state.beastsOnField.length >= maxCap) {
    showWarning("Meadow Full", "Meadow is full! Clear some space first.");
    return;
  }

  const dom = document.getElementById(crateId);
  if (!dom) return;
  const tier10 = dom.dataset.tier10 === '1';

  dom.remove();

  // 1.5: on the comet, an egg hatches a comet beast (no shadow breeds, no plague).
  if (eggHere()) { hatchCometEgg(x, y, tier10 ? 10 : 0); return; }

  // Shadow enemy spawn check (Biome 6+)
  if (state.prestigeLevel >= 5) {
    const enemyChance = 0.01 + (state.prestigeLevel - 5) * 0.005;
    if (Math.random() <= enemyChance) {
      const bossId = state.currentSolarSystem === 'low_gravity' ? 'void_parasite' : 'shadow_fiend';
      spawnBeastOnField(bossId, x, y, false, false);
      if (audio) audio.playUnlock('ULTRA_RARE');
      spawnToastNotification(
        '🚨 SHADOW BREED!',
        `A corrupted <b>${BEAST_TEMPLATES[bossId].name}</b> has breached the meadow! Drag it to the Trash Bin or Containment Chamber!`,
        getBeastSVG(bossId, false, false)
      );
      saveGame();
      return;
    }
  }

  const abs = getAbsolutePosition(x, y);
  if (particles) particles.spawnMerge(abs.x, abs.y, '#e8a710');
  if (audio) audio.playCrateOpen();

  // Decide beast tier inside crate
  const roll = Math.random();
  const lvl = state.upgrades.crateQuality;
  
  // Tiers 3 to 6 below the mean, chosen uniformly
  const roundedMean = Math.round(getMeanTierOnField());
  const possibleOffsets = [3, 4, 5, 6];
  const chosenOffset = possibleOffsets[Math.floor(Math.random() * possibleOffsets.length)];
  const meanScaledTier = Math.max(1, roundedMean - chosenOffset);

  let upgradeTier = 1;
  if (lvl === 1) {
    if (roll < 0.3) upgradeTier = 2;
  } else if (lvl === 2) {
    if (roll < 0.1) upgradeTier = 3;
    else if (roll < 0.4) upgradeTier = 2;
  } else if (lvl >= 3) {
    if (roll < 0.25) upgradeTier = 3;
    else if (roll < 0.6) upgradeTier = 2;
  }

  // The actual tier is the max of the mean-scaled tier and the upgrade-based tier
  const targetTier = Math.max(meanScaledTier, upgradeTier);

  const allowedMaxTier = getMaxAllowedTier();
  const actualTier = Math.min(targetTier, allowedMaxTier);

  const currentSys = state.currentSolarSystem || 'prime';
  
  // Get all templates of actualTier in current system
  const allOfTier = Object.values(BEAST_TEMPLATES).filter(b => {
    const bSys = b.system || 'prime';
    return b.tier === actualTier && bSys === currentSys && !isBossBeast(b.id);
  });

  const commonTemplates = allOfTier.filter(b => b.rarity === 'COMMON');
  const mutantTemplates = allOfTier.filter(b => b.rarity !== 'COMMON');

  let chosenTemplate = null;
  // Super low chance (2%) of a rarer mutant
  if (mutantTemplates.length > 0 && Math.random() < 0.02) {
    chosenTemplate = mutantTemplates[Math.floor(Math.random() * mutantTemplates.length)];
  } else {
    chosenTemplate = commonTemplates[Math.floor(Math.random() * commonTemplates.length)] || commonTemplates[0];
  }

  // Fallback if no matching beast
  if (!chosenTemplate) {
    const defaultBeast = currentSys === 'prime' ? BEAST_TEMPLATES.sparky : BEAST_TEMPLATES.floaty_ray;
    chosenTemplate = allOfTier[Math.floor(Math.random() * allOfTier.length)] || defaultBeast;
  }

  // Play mutation unlock sound and show toast if rarer mutant hatched
  if (chosenTemplate.rarity !== 'COMMON') {
    if (audio) {
      if (['GODLY', 'DARK_MATTER'].includes(chosenTemplate.rarity)) {
        audio.playUnlock('GODLY');
      } else if (['ULTRA_RARE', 'LEGENDARY'].includes(chosenTemplate.rarity)) {
        audio.playUnlock('ULTRA_RARE');
      } else {
        audio.playUnlock(chosenTemplate.rarity);
      }
    }
    spawnToastNotification(
      '🌟 RARE MUTATION HATCH!',
      `Directly hatched a ${RARITIES[chosenTemplate.rarity].name} <b>${chosenTemplate.name}</b> from a normal crate!`,
      getBeastSVG(chosenTemplate.id, false, false)
    );
  }

  // LUCK-BASED EVOLVED HATCH (0.1% chance)
  const evolvedHatchRoll = Math.random();
  const isEvolvedHatch = evolvedHatchRoll <= 0.001;

  // OUTBREAK PLAGUE MUTATION ROLL (starts at 8% at Prestige 3, scales up by 2% per biome)
  let isInfected = false;
  if (state.prestigeLevel >= 3 && !isEvolvedHatch) {
    const plagueChance = 0.08 + (state.prestigeLevel - 3) * 0.02;
    isInfected = Math.random() <= plagueChance;
  }

  spawnBeastOnField(chosenTemplate.id, x, y, isEvolvedHatch, isInfected);
  // 1.3: a burst in the colour of the hatched beast's rarity.
  if (typeof FX !== 'undefined') FX.burst(abs.x, abs.y, isInfected ? 'ULTRA_RARE' : chosenTemplate.rarity, 1);

  if (isEvolvedHatch) {
    if (audio) audio.playUnlock('ULTRA_RARE');
    spawnToastNotification(
      '🏆 LUCKY HATCH!', 
      `Directly hatched an Evolved <b>${chosenTemplate.name}</b> (0.1% chance)!`, 
      getBeastSVG(chosenTemplate.id, true)
    );
    if (!state.unlockedEvolved.includes(chosenTemplate.id)) {
      state.unlockedEvolved.push(chosenTemplate.id);
    }
  }

  if (isInfected) {
    spawnToastNotification(
      '☣ PLAGUE OUTBREAK!', 
      `An infected <b>${chosenTemplate.name}</b> was hatched! Drag to an Incubator to cure it before it spreads or dies!`, 
      getBeastSVG(chosenTemplate.id, false, true)
    );
  }

  checkDiscovery(chosenTemplate.id);

  if (!state.isTutorialCompleted) {
    if (state.tutorialStage === 1) {
      const remainingCrates = document.querySelectorAll('.crate-container').length;
      if (remainingCrates === 0) {
        state.tutorialStage = 2;
        updateTutorialStage();
      }
    }
  }
}

// Toast notification
// 1.5 (Sam, 25 Nov: a double mutation, Tier 15 evolutions or a plague stacked popups down the whole
// screen): two at the top at most, a new one taking the oldest one's place; a tap on one closes it.
(function capToastStack() {
  const go = () => {
    const c = document.getElementById('toast-container');
    if (!c) return;
    const trim = () => { const list = [...c.children]; while (list.length > 2) list.shift().remove(); };
    new MutationObserver(trim).observe(c, { childList: true });
    c.addEventListener('click', (e) => { const t = e.target.closest('#toast-container > *'); if (t) t.remove(); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();

function spawnToastNotification(title, desc, iconSvg) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast-alert';
  let color = '#ffd700';
  if (title.includes('PLAGUE')) color = '#a800ff';
  else if (title.includes('SHADOW') || title.includes('BREACH') || title.includes('DEVOUR') || title.includes('OUTBREAK') || title.includes('PURIFICATION')) color = '#ff3333';
  toast.style.borderColor = color;
  
  toast.innerHTML = `
    <div class="toast-icon">
      ${iconSvg}
    </div>
    <div>
      <div class="toast-title" style="color: ${color}">${title}</div>
      <div style="margin-top:2px">${desc}</div>
    </div>
  `;

  container.appendChild(toast);

  toast.addEventListener('click', () => {
    toast.remove();
  });

  setTimeout(() => {
    if (toast.parentNode) {
      toast.classList.add('fade-out');
      setTimeout(() => {
        if (toast.parentNode) toast.remove();
      }, 400);
    }
  }, 6000);
}

// Convert coordinates pct to absolute px using cached rect
function getAbsolutePosition(pctX, pctY) {
  return {
    x: playgroundRect.left + (pctX / 100) * playgroundRect.width,
    y: playgroundRect.top + (pctY / 100) * playgroundRect.height
  };
}

// Main 60fps Game Loop
let battleIdleDt = 0;
function gameLoop() {
  const now = Date.now();
  const dt = (now - lastFrameTime) / 1000;
  lastFrameTime = now;

  gameLoopFrameCount++;
  // (1.7, Sam 7 Dec: lag in Worlds 10 and 11. During a battle the hidden meadow does only what has to
  // go on, the incubators' clocks, twice a second: no measuring, bumping, crystal sweeps or drawing.)
  if (document.body.classList.contains('bt-in-battle')) {
    battleIdleDt += dt;
    if (battleIdleDt >= 0.5) { for (let k = 0; k < 3; k++) tickIncubatorFrames(k, battleIdleDt); battleIdleDt = 0; }
    requestAnimationFrame(gameLoop);
    return;
  }
  if (playgroundRect.width === 0 || gameLoopFrameCount % 30 === 0) {
    updatePlaygroundRect();
  }
  if (state.meadowGifts) landMeadowGifts();

  // 1.3: the world's own size (the camera's zoom does not change how far beasts walk)
  const width = WORLD.worldSize().w;
  const height = WORLD.worldSize().h;

  // 1. Move and update active beasts on field (1.4: not during a battle, when the meadow is hidden:
  // no wandering, no plague clocks or spreading, no shadow attacks)
  const meadowPaused = document.body.classList.contains('bt-in-battle');
  for (let i = state.beastsOnField.length - 1; i >= 0; i--) {
    const b = state.beastsOnField[i];
    if (meadowPaused) continue;
    
    // 1.4: under a bar on screen: head out into the open.
    if (!isBossBeast(b.type) && draggedBeast !== b && WORLD.underBar && now > (b._barCheck || 0)) {
      b._barCheck = now + 400;
      const s = b._size || 80;
      const out = WORLD.underBar(b.x, b.y, s);
      if (out) {
        const ang = Math.atan2(out.dy, out.dx);
        b.tvx = Math.cos(ang) * b.speed * 1.3;
        b.tvy = Math.sin(ang) * b.speed * 1.3;
        b.lastWalkChange = now + 900;
      }
    }
    // Wander direction changes
    if (now > b.lastWalkChange) {
      // 1.3: a new heading to steer towards (field.js turns them smoothly and faces them the right way).
      // In the bigger world beasts are about ten times more spread out than on the old field, so
      // shadow enemies hunt the nearest beast and the infected drift towards the nearest healthy
      // one: the plague and the shadows threaten as often as they did (Sam, 15 Nov playtest).
      let angle = Math.random() * Math.PI * 2;
      const hunter = isBossBeast(b.type), sick = b.infected && !hunter;
      if (hunter || sick) {
        let prey = null, best = Infinity;
        for (const o of state.beastsOnField) {
          if (o === b || isBossBeast(o.type) || (sick && (o.infected || plagueProof(o.type)))) continue;
          const d = Math.hypot((o.x - b.x) * width, (o.y - b.y) * height);
          if (d < best) { best = d; prey = o; }
        }
        if (prey) angle = Math.atan2((prey.y - b.y) * height, (prey.x - b.x) * width) + (Math.random() - 0.5) * (hunter ? 0.35 : 0.8);
      }
      b.tvx = Math.cos(angle) * b.speed;
      b.tvy = Math.sin(angle) * b.speed;
      
      b.lastWalkChange = now + ((isBossBeast(b.type) || b.infected) ? 600 + Math.random() * 700 : 1500 + Math.random() * 3000);
    }

    // 1.5 (Sam, 25 Nov: holding a beast to merge was very laggy on the phone): while one is held, the
    // rest stand still (no wandering, no body language), so a hold costs little and the beast you
    // aim for stays where it is. Their crystals, clocks and the plague go on.
    if (!(draggedBeast && dragStartedMoving && draggedBeast !== b)) {
    // Move in percentage space using cached dimensions
    // 1.3: speeding up and slowing down over time, and bursts of speed (averages 1).
    const spdMul = FIELD.speed(b, dt);
    const pctVx = (b.vx / width) * 100 * 60 * dt * spdMul;
    const pctVy = (b.vy / height) * 100 * 60 * dt * spdMul;

    b.x += pctVx;
    b.y += pctVy;

    // 1.3: the whole world to roam, each beast kept inside it by its own size
    const beastSize = b._size || parseFloat(b.dom.style.width) || 80;
    const paddingXMin = 1;
    const paddingXMax = 99 - (beastSize / width) * 100;
    const paddingYMin = 6; // below the sky along the top of the world
    const paddingYMax = 98 - (beastSize / height) * 100;

    if (b.x < paddingXMin) { 
      b.x = paddingXMin; b.vx = Math.abs(b.vx); if (b.tvx !== undefined) b.tvx = Math.abs(b.tvx); b.direction = 1; 
      const tagEl = b.dom.querySelector('.beast-tag');
      if (tagEl) tagEl.style.transform = 'scaleX(1)';
    }
    if (b.x > paddingXMax) { 
      b.x = paddingXMax; b.vx = -Math.abs(b.vx); if (b.tvx !== undefined) b.tvx = -Math.abs(b.tvx); b.direction = -1; 
      const tagEl = b.dom.querySelector('.beast-tag');
      if (tagEl) tagEl.style.transform = 'scaleX(-1)';
    }
    if (b.y < paddingYMin) { b.y = paddingYMin; b.vy = Math.abs(b.vy); if (b.tvy !== undefined) b.tvy = Math.abs(b.tvy); }
    if (b.y > paddingYMax) { b.y = paddingYMax; b.vy = -Math.abs(b.vy); if (b.tvy !== undefined) b.tvy = -Math.abs(b.tvy); }

    if (draggedBeast !== b) {
      const pxX = (b.x / 100) * width;
      const pxY = (b.y / 100) * height;
      b.dom.style.transform = `translate3d(${pxX}px, ${pxY}px, 0) scaleX(${b.direction < 0 ? -1 : 1})`;
    }
    // 1.3: body language and actions (hops, swirls, bursts) with their particles.
    FIELD.animate(b, dt);
    }

    // Drop crystals (Infected beasts and shadow enemies drop nothing!)
    if (!b.infected && !isBossBeast(b.type)) {
      b.orbTimer += dt * 1000;
      if (b.orbTimer >= 12000) {
        b.orbTimer = 0;
        dropEssenceCrystalOnGround(b.type, b.x, b.y, b.evolved);
      }
    }

    // SHADOW ENEMY ATTACK & DEVOUR TICK
    if (isBossBeast(b.type)) {
      if (typeof b.attackCooldown === 'undefined') {
        b.attackCooldown = (b.type === 'shadow_fiend' || b.type === 'void_parasite') ? 6.0 : 3.0;
      }
      b.attackCooldown -= dt;
      if (b.attackCooldown <= 0) {
        let closestFriendly = null;
        let minDist = Infinity;
        
        state.beastsOnField.forEach(other => {
          if (other.id !== b.id && !isBossBeast(other.type)) {
            const dx = other.x - b.x;
            const dy = other.y - b.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < minDist) {
              minDist = dist;
              closestFriendly = other;
            }
          }
        });
        
        if (closestFriendly && minDist < 6.0 / (window.WORLD_SCALE || 1)) {
          const victimIdx = state.beastsOnField.findIndex(other => other.id === closestFriendly.id);
          if (victimIdx !== -1) {
            const victimName = BEAST_TEMPLATES[closestFriendly.type].name;
            const abs = getAbsolutePosition(closestFriendly.x, closestFriendly.y);
            
            if (particles) particles.spawnMerge(abs.x, abs.y, '#ff0000');
            if (audio) audio.playMerge();
            
            removeBeastFromField(closestFriendly.id);
            if (victimIdx < i) {
              i--;
            }
            
            spawnToastNotification(
              '⚠️ BEAST DEVOUR!',
              `A <b>${BEAST_TEMPLATES[b.type].name}</b> devoured your friendly <b>${victimName}</b>!`,
              getBeastSVG(b.type, false, false)
            );
            saveGame();
          }
          b.attackCooldown = (b.type === 'shadow_fiend' || b.type === 'void_parasite') ? 6.0 : 3.0;
        }
      }
    }

    // PLAGUE INFECTION OUTBREAK CLOCK TICK
    if (b.infected) {
      b.deathTimer -= dt;
      const tLabel = b.dom.querySelector('.death-time-num');
      if (tLabel) tLabel.innerText = Math.ceil(b.deathTimer);

      if (b.deathTimer <= 0) {
        // Die and delete!
        const abs = getAbsolutePosition(b.x, b.y);
        if (particles) particles.spawnMerge(abs.x, abs.y, '#a800ff');
        
        spawnToastNotification(
          '☠ BEAST DIED!', 
          `An infected <b>${BEAST_TEMPLATES[b.type].name}</b> has succumbed to the plague!`, 
          getBeastSVG(b.type, false, true)
        );

        b.dom.remove();
        state.beastsOnField.splice(i, 1);
        updateHUD();
        saveGame();
        continue; // skip other loops
      }

      // Plague spread logic: only spread to the nearest healthy beast within 10% distance range after cooldown
      if (!b.spreadTimer) {
        b.spreadTimer = (state.prestigeLevel >= 5) ? 5.0 : 10.0;
      }
      b.spreadTimer -= dt;
      if (b.spreadTimer <= 0) {
        let closestBeast = null;
        let minDist = Infinity;
        state.beastsOnField.forEach(other => {
          if (other.id !== b.id && !other.infected && !isBossBeast(other.type) && !plagueProof(other.type)) {
            const dx = other.x - b.x;
            const dy = other.y - b.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < minDist) {
              minDist = dist;
              closestBeast = other;
            }
          }
        });
        if (closestBeast && minDist < 10.0) {
          infectBeast(closestBeast);
          b.spreadTimer = (state.prestigeLevel >= 5) ? 5.0 : 10.0;
        } else {
          // If no healthy beast in range, wait 1 second before checking again
          b.spreadTimer = 1.0;
        }
      }
    }

    // Ambient glow particles
    if (particles && now % 5 === 0) {
      const abs = getAbsolutePosition(b.x, b.y);
      if (b.infected) {
        particles.spawnAmbient(abs.x, abs.y, 'ULTRA_RARE'); // toxic purple glow trails
      } else {
        particles.spawnAmbient(abs.x, abs.y, BEAST_TEMPLATES[b.type].rarity);
        if (b.evolved) {
          particles.spawnAmbient(abs.x, abs.y, 'ULTRA_RARE');
        }
      }
    }
  }

  // 1.3: beasts bump off one another instead of walking through (not the one being dragged, nor
  // shadow enemies, which must reach their prey).
  if (!(draggedBeast && dragStartedMoving)) FIELD.collide(state.beastsOnField, width, height); // (none while a beast is held: the rest stand still then)

  // 2. Autocollector timers
  if (state.upgrades.autoCollector > 0) {
    autoCollectTimer += dt * 1000;
    const interval = UPGRADE_CONFIGS.autoCollector.getValue(state.upgrades.autoCollector);
    if (autoCollectTimer >= interval) {
      autoCollectTimer = 0;
      autoVacuumCrystals();
    }
  }

  // 3. Magnet hover collection
  sweepMagnetCrystals();

  // 4. Dual/Triple Incubator progress ticker
  tickIncubatorFrames(0, dt);
  tickIncubatorFrames(1, dt);
  tickIncubatorFrames(2, dt);

  requestAnimationFrame(gameLoop);
}

// Infects healthy beast
function infectBeast(beast) {
  if (plagueProof(beast.type)) return;
  beast.infected = true;
  beast.deathTimer = 45.0;
  beast.spreadTimer = (state.prestigeLevel >= 5) ? 5.0 : 10.0;
  
  const template = BEAST_TEMPLATES[beast.type];
  if (!template) return;

  // Re-draw SVG (this wipes out all child elements, so we must recreate tag and labels)
  beast.dom.innerHTML = '';
  beast._sprite = null;
  beast._shadow = null;
  FIELD.dress(beast.dom, beast.type, beast.evolved, true);
  
  // Re-create the level/rarity tag
  const tag = document.createElement('div');
  tag.className = `beast-tag ${beast.evolved ? 'evolved-tag' : ''} infected-tag`;
  
  let tagColor = '#b0c4de';
  if (template.rarity === 'RARE') tagColor = 'var(--rarity-rare)';
  else if (template.rarity === 'SUPER_RARE') tagColor = 'var(--rarity-super-rare)';
  else if (template.rarity === 'ULTRA_RARE') tagColor = 'var(--rarity-ultra-rare)';
  else if (template.rarity === 'LEGENDARY') tagColor = 'var(--rarity-legendary)';
  else if (template.rarity === 'GODLY') tagColor = 'var(--rarity-godly)';
  else if (template.rarity === 'DARK_MATTER') tagColor = 'var(--rarity-dark-matter)';
  
  const star = beast.evolved ? '<span style="color:#ffd700">✦</span>' : `<span style="color:${tagColor}">★</span>`;
  tag.innerHTML = `${star} T${template.tier}${beast.evolved ? ' Ev' : ''}`;
  beast.dom.appendChild(tag);

  // Add the capsule clock label for death timer
  const dTag = document.createElement('div');
  dTag.className = 'death-timer-label';
  dTag.innerHTML = `☠ <span class="death-time-num">45</span>s`;
  beast.dom.appendChild(dTag);

  // Flip unmirroring logic
  beast.dom.style.transform = beast.direction < 0 ? 'scaleX(-1)' : 'scaleX(1)';
  tag.style.transform = beast.direction < 0 ? 'scaleX(-1)' : 'scaleX(1)';

  spawnToastNotification(
    '☣ INFECTION SPREAD!', 
    `Plague spread to <b>${template.name}</b>!`, 
    getBeastSVG(beast.type, beast.evolved, true)
  );

  updateHUD();
  saveGame();
}

// Drops a physical crystal DOM element on the ground
function dropEssenceCrystalOnGround(beastId, pctX, pctY, evolved = false) {
  const playground = document.getElementById('beast-playground');
  const crystal = document.createElement('div');
  
  crystal.className = 'essence-crystal anim-float';
  crystalSerial++;
  crystalSet.add(crystal);
  
  const landX = Math.max(5, Math.min(pctX + (Math.random() * 8 - 4), 90));
  const landY = Math.max(30, Math.min(pctY + (Math.random() * 10 - 5), 75));
  
  const template = BEAST_TEMPLATES[beastId];
  const mult = evolved ? 3.0 : 1.0;
  const value = template.baseCps * mult * (1.0 + state.prestigeLevel * 1.0) * 3;

  crystal.style.left = `${landX}%`;
  crystal.style.top = `${landY}%`;
  crystal.style.position = 'absolute';
  crystal.style.width = '24px';
  crystal.style.height = '24px';
  crystal.style.cursor = 'pointer';
  crystal.style.zIndex = '4';
  
  const crystalId = 'crystal-' + Math.random().toString(36).substr(2, 9);
  crystal.id = crystalId;
  crystal.setAttribute('data-value', value);
  crystal.setAttribute('data-pct-x', landX);
  crystal.setAttribute('data-pct-y', landY);

  // 1.3: an essence coin (art.js), a picture rather than live vector art.
  // (Sam, 15 Nov: the coins were a bit small and hard to see.)
  crystal.style.width = '44px';
  crystal.style.height = '44px';
  crystal.innerHTML = `<img src="${ART.coin(evolved)}" alt="" draggable="false" style="width:100%;height:100%;display:block;pointer-events:none">`;
  // 1.3: a coin left lying for a while flies to the essence counter by itself (Sam, 14 Nov: they
  // piled up on the field), quietly, worth just what it was.
  setTimeout(() => autoCollectCrystal(crystalId), 8000);

  playground.appendChild(crystal);

  crystal.addEventListener('mouseenter', () => collectCrystal(crystalId));
  crystal.addEventListener('click', () => collectCrystal(crystalId));
}

// Collect crystal
function collectCrystal(crystalId) {
  const crystal = document.getElementById(crystalId);
  if (!crystal) return;

  let value = parseFloat(crystal.getAttribute('data-value'));
  if (isBoostActive()) {
    value *= 2;
  }
  value *= rewardBoostMult();
  const pctX = parseFloat(crystal.getAttribute('data-pct-x'));
  const pctY = parseFloat(crystal.getAttribute('data-pct-y'));

  crystal.remove();

  const abs = getAbsolutePosition(pctX, pctY);
  const hudPos = document.querySelector('.essence-icon').getBoundingClientRect();
  const hudCenter = {
    x: hudPos.left + hudPos.width/2,
    y: hudPos.top + hudPos.height/2
  };

  const now = Date.now();
  if (now - lastClickedOrbTime < 300) {
    consecutiveOrbsClicked++;
  } else {
    consecutiveOrbsClicked = 0;
  }
  lastClickedOrbTime = now;
  if (audio) audio.playOrbCollect(consecutiveOrbsClicked);

  if (particles) {
    particles.spawnOrb(abs.x, abs.y, hudCenter.x, hudCenter.y, value, (val) => {
      state.essence += val;
      spawnFloatingText(`+${formatNumber(val)}`, hudCenter.x, hudCenter.y);
      updateHUD();
    });
  } else {
    state.essence += value;
    updateHUD();
  }
}

// 1.3: one coin, quietly, flying to the counter (no sound: it happens on its own).
function autoCollectCrystal(crystalId) {
  const crystal = document.getElementById(crystalId);
  if (!crystal) return;
  let value = parseFloat(crystal.getAttribute('data-value'));
  if (isBoostActive()) value *= 2;
  value *= rewardBoostMult();
  const abs = getAbsolutePosition(parseFloat(crystal.getAttribute('data-pct-x')), parseFloat(crystal.getAttribute('data-pct-y')));
  crystal.remove();
  const hudPos = document.querySelector('.essence-icon').getBoundingClientRect();
  if (particles) {
    particles.spawnOrb(abs.x, abs.y, hudPos.left + hudPos.width / 2, hudPos.top + hudPos.height / 2, value, (val) => { state.essence += val; updateHUD(); });
  } else {
    state.essence += value;
    updateHUD();
  }
}

// Auto vacuum crystals - QUIET AND INSTANT collection Y Y
function autoVacuumCrystals() {
  const crystals = document.querySelectorAll('.essence-crystal');
  let totalCollectedValue = 0;

  crystals.forEach(c => {
    const val = parseFloat(c.getAttribute('data-value'));
    totalCollectedValue += val;
    c.remove();
  });

  if (totalCollectedValue > 0) {
    state.essence += totalCollectedValue;
    updateHUD();
  }
}

// Magnet sweeps
// A live list kept by the browser: no search of the whole page every frame (1.4: in battle the
// page is large and the search ran every frame for nothing).
// The crystals on the field, kept as they are made (1.4: looking them up in the page every frame
// made the browser search the whole page each time, as the battle screen changes it every frame).
// Crystals do not move: the sweep only has something new to find when the pointer, the view, the
// magnet or the crystals have changed.
var crystalSerial = 0;
var crystalSet = new Set();
let magnetKey = '';
function sweepMagnetCrystals() {
  if (!crystalSet.size) return;
  for (const c of crystalSet) if (!c.isConnected) crystalSet.delete(c);
  if (!crystalSet.size) return;
  const key = `${mouseX}|${mouseY}|${crystalSerial}|${crystalSet.size}|${playgroundRect.left}|${playgroundRect.top}|${playgroundRect.width}|${playgroundRect.height}|${state.upgrades.essenceMagnet}`;
  if (key === magnetKey) return;
  magnetKey = key;
  const crystals = Array.from(crystalSet);
  const magnetRadius = UPGRADE_CONFIGS.essenceMagnet.getValue(state.upgrades.essenceMagnet);

  crystals.forEach(c => {
    const pctX = parseFloat(c.getAttribute('data-pct-x'));
    const pctY = parseFloat(c.getAttribute('data-pct-y'));
    
    const abs = getAbsolutePosition(pctX, pctY);
    
    const dx = abs.x - mouseX;
    const dy = abs.y - mouseY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < magnetRadius) {
      collectCrystal(c.id);
    }
  });
}

// Tracks cursor position
window.addEventListener('mousemove', (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
});
window.addEventListener('touchmove', (e) => {
  if (e.touches.length > 0) {
    mouseX = e.touches[0].clientX;
    mouseY = e.touches[0].clientY;
  }
});

// 1-second clock loop
/**
 * Comet eggs won elsewhere, bought, or put back fall on the comet's meadow, one at a time, as room
 * allows. (Sam, 24 Nov: with automatic drops off they wait in the delivery queue instead, to be dropped
 * with the crate button like any other.) 1.7: a Tier 10 egg first, and only ever onto the meadow.
 */
function dropBankedEggs() {
  const em = eggHere();
  if (!em) return;
  const B = em.KEYS.bank, B10 = em.KEYS.bank10;
  if (state[B10] > 0 && cratesOnField() < MAX_FIELD_CRATES && fieldHasRoom()) { state[B10]--; spawnCrateOnField({ tier10: true }); return; }
  if (!(state[B] > 0)) return;
  if (state.autoCrateDrops) { if (cratesOnField() < MAX_FIELD_CRATES && fieldHasRoom()) { state[B]--; spawnCrateOnField(); } }
  else if (crateQueue < 5) { state[B]--; crateQueue++; updateCrateQueueBadge(); }
}

/**
 * 1.7: what lies unopened on the meadow goes back where it came from instead of being lost: comet eggs
 * to the egg bank, a crate won in battle to the battle queue, an Ultimate Crate to your count. Warping
 * to another world and opening the Beast Hub used to delete them, bought ones included, and so did
 * closing the app. With `queue`, an egg world's delivery queue goes back to the bank too.
 */
function unopenedOnField(queue = false) {
  // (1.7: whose eggs they are, so that they go back to that world's bank.)
  const out = { eggs: 0, eggs10: 0, battle: [], ultimate: 0, sys: state.currentSolarSystem };
  const eggWorld = isEggSys(state.currentSolarSystem);
  document.querySelectorAll('#beast-playground .crate-container').forEach((c) => {
    if (c.id.startsWith('premium-crate-')) {
      if (c.getAttribute('data-bought') === '1') out.ultimate++;
      else { const cap = Number(c.getAttribute('data-max-tier')) || 20, min = Number(c.getAttribute('data-comet-min')) || 0; out.battle.push(min ? { cap, cometMin: min } : cap); }
    } else if (eggWorld) { if (c.dataset.tier10 === '1') out.eggs10++; else out.eggs++; }
  });
  if (queue && eggWorld) out.eggs += crateQueue;
  return out;
}
function putBackUnopened(o) {
  if (!o) return;
  const B = eggKey(o.sys === 'giants' ? 'giants' : 'comet', 'bank') || 'cometEggBank', B10 = eggKey(o.sys === 'giants' ? 'giants' : 'comet', 'bank10') || 'cometEggBank10';
  state[B] = (state[B] || 0) + (o.eggs || 0);
  state[B10] = (state[B10] || 0) + (o.eggs10 || 0);
  if (o.battle && o.battle.length) { state.battle = state.battle || {}; state.battle.crates = state.battle.crates || []; state.battle.crates.unshift(...o.battle); }
  state.premiumCratesCount = (state.premiumCratesCount || 0) + (o.ultimate || 0);
  if (typeof updatePremiumCratesDisplay === 'function') updatePremiumCratesDisplay();
}

let lastTickAt = 0;
function tickGameSeconds() {
  state.maxTimeSeen = Math.max(state.maxTimeSeen || 0, Date.now());
  if (typeof COMET !== 'undefined') {
    tickCocoons(); tickShardIncubators();
    // Comet eggs won elsewhere fall on the comet's meadow, as room allows.
    // (Sam, 24 Nov: with automatic drops off they still fell; now they wait in the delivery queue
    // instead, to be dropped with the crate button like any other.)
    dropBankedEggs();
    // The comet's achievements (and the giants', and the siege worlds'), every few seconds.
    if (typeof BATTLE !== 'undefined' && BATTLE.checkCometAch && !((state._cometAchAt || 0) > Date.now())) { state._cometAchAt = Date.now() + 4000; BATTLE.checkCometAch(); }
  }
  // (1.6: back from the phone sleeping with the app open, when no second ticked: the time away earns.)
  const tickNow = Date.now();
  if (lastTickAt && tickNow - lastTickAt > 30000 && state.isTutorialCompleted) {
    const r = earnWhileAway(Math.floor((tickNow - lastTickAt) / 1000) - 1, lastTickAt);
    if (r.away >= 300 && (r.here > 0 || r.others.length)) showOfflineEarningsPopup(r.here, r.away, r.others, r.eggs);
  }
  lastTickAt = tickNow;
  let cps = hereCps();
  if (isBoostActive()) {
    cps *= 2;
  }
  cps *= rewardBoostMult();
  state.essence += cps;
  // (1.6: the other systems' meadows earn too.)
  const boostNow = (isBoostActive() ? 2 : 1) * rewardBoostMult();
  for (const [, br] of otherBranches()) br.essence = (br.essence || 0) + branchCps(br) * boostNow;

  if (Math.floor(Date.now() / 1000) % 10 === 0) {
    saveGame();
  }

  // Crate timers
  const maxCap = UPGRADE_CONFIGS.meadowCapacity.getValue(state.upgrades.meadowCapacity);

  // 1.3: an unopened crate is a beast waiting to hatch, so it counts towards the meadow's space,
  // and at most MAX_FIELD_CRATES lie on the field at once; the rest wait in the delivery queue
  // (Sam, 15 Nov: crates piled up across the field).
  if (fieldHasRoom() && !state.inBeastHub) {
    crateTimer--;
    if (crateTimer <= 0) {
      if (state.autoCrateDrops && cratesOnField() < MAX_FIELD_CRATES) {
        spawnCrateOnField();
      } else {
        if (crateQueue < 5) {
          crateQueue++;
          updateCrateQueueBadge();
          if (audio) audio.playClick();
        }
      }
      crateTimer = Math.round(getCrateCooldown());
    }
  } else {
    crateTimer = Math.round(getCrateCooldown());
  }

  // Auto drop queued crates if space becomes available and autoCrateDrops is ON
  if (state.autoCrateDrops && !state.inBeastHub) {
    while (crateQueue > 0 && fieldHasRoom() && cratesOnField() < MAX_FIELD_CRATES) {
      crateQueue--;
      spawnCrateOnField();
      updateCrateQueueBadge();
    }
  }

  if (!state.inBeastHub) {
    checkAutoOpenCrates();
  }
  updateHUD();
  updateCrateSpawnerDisplay();
  
  // Re-enable/disable buy buttons
  const buyButtons = document.querySelectorAll('.shop-buy-btn');
  buyButtons.forEach(btn => {
    btn.disabled = !canAffordBtn(btn);
  });
}

// Auto open crates check
function checkAutoOpenCrates() {
  // 1.3: every crate opens by itself after 30 s before any upgrade (Sam, 15 Nov); the Auto-Opener
  // upgrade brings it down from 20 s to 5 s. Not while the meadow is full, nor in the tutorial.
  if (state.autoOpenCrates === false) return;
  if (!state.isTutorialCompleted) return;
  const maxCap = UPGRADE_CONFIGS.meadowCapacity.getValue(state.upgrades.meadowCapacity);
  if (state.beastsOnField.length >= maxCap) return;
  const lvl = state.upgrades.crateAutoOpener || 0;
  const crates = document.querySelectorAll('#beast-playground .crate-container:not([id^="premium-crate-"])');
  const openDelay = lvl > 0 ? UPGRADE_CONFIGS.crateAutoOpener.getValue(lvl) : 30;

  crates.forEach(crate => {
    const spawnedAt = parseFloat(crate.getAttribute('data-spawned-at'));
    const elapsed = (Date.now() - spawnedAt) / 1000;
    
    if (elapsed >= openDelay) {
      const id = crate.id;
      const x = parseFloat(crate.getAttribute('data-land-x'));
      const y = parseFloat(crate.getAttribute('data-land-y'));
      openCrate(id, x, y);
    }
  });
}

// Update HUD texts
function updateHUD() {
  const display = document.getElementById('essence-display');
  display.innerText = formatNumber(state.essence);

  const shopTitleEl = document.querySelector('#content-shop .shop-section-title');
  if (shopTitleEl) {
    shopTitleEl.innerHTML = state.inBeastHub ? 'Hub Spawner' : `Mystic Beasts <span style="color:#ffd43b; font-size:13px; margin-left:8px; font-weight:normal;">(Balance: ${formatNumber(state.essence)} Essence)</span>`;
  }

  const cpsDisplay = document.getElementById('cps-display');
  let currentCps = calculateTotalCps();
  if (isBoostActive()) {
    currentCps *= 2;
  }
  cpsDisplay.innerText = formatNumber(currentCps);

  const countDisplay = document.getElementById('beast-count');
  countDisplay.innerText = state.beastsOnField.length;

  const capDisplay = document.getElementById('max-capacity');
  const maxCap = UPGRADE_CONFIGS.meadowCapacity.getValue(state.upgrades.meadowCapacity);
  capDisplay.innerText = maxCap;

  const target = getPrestigeTarget();
  const progressPercent = atPrestigeMax() ? 100 : Math.min((state.essence / target) * 100, 100);

  const pctEl = document.getElementById('prestige-progress-pct');
  const maxed = atPrestigeMax();
  const ascentLabel = document.querySelector('.prestige-progress-label span');
  if (ascentLabel && ascentLabel.textContent !== (maxed ? 'Final Biome' : 'Next Biome Ascent')) ascentLabel.textContent = maxed ? 'Final Biome' : 'Next Biome Ascent';
  const pBtn = document.getElementById('prestige-btn');
  const pBtnText = maxed ? `Prestige ${prestigeMaxHere()}, the highest` : 'Ascend to Next Tier';
  if (pBtn && pBtn.textContent.trim() !== pBtnText) pBtn.textContent = pBtnText;
  if (maxed) {
    pctEl.innerText = `Prestige ${prestigeMaxHere()}`;
    pctEl.classList.remove('ready-pulse');
    pctEl.style.cursor = '';
  } else if (progressPercent >= 100) {
    pctEl.innerText = 'Ready to Ascend!';
    pctEl.classList.add('ready-pulse');
    pctEl.style.cursor = 'pointer';
  } else {
    pctEl.innerText = `${Math.floor(progressPercent)}%`;
    pctEl.classList.remove('ready-pulse');
    pctEl.style.cursor = '';
  }
  document.getElementById('prestige-progress-bar').style.width = `${progressPercent}%`;

  const prestigeBtn = document.getElementById('prestige-btn');
  if (prestigeBtn) {
    prestigeBtn.disabled = state.essence < target;
  }

  const multDisplay = document.getElementById('multiplier-display');
  const prestigeMult = 1.0 + state.prestigeLevel * 1.0;
  multDisplay.innerText = `Essence Multiplier: ${prestigeMult.toFixed(1)}x`;

  // Update double essence timer badge
  const doubleEssenceEl = document.getElementById('double-essence-timer');
  if (doubleEssenceEl) {
    if (isBoostActive()) {
      const remainingMs = state.doubleEssenceEndTime - Date.now();
      const remainingSecTotal = Math.max(0, Math.floor(remainingMs / 1000));
      const hours = Math.floor(remainingSecTotal / 3600);
      const minutes = Math.floor((remainingSecTotal % 3600) / 60);
      const seconds = remainingSecTotal % 60;
      
      let timeStr = '';
      if (hours > 0) {
        timeStr = `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
      } else {
        timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;
      }
      
      doubleEssenceEl.innerText = `x${2 * rewardBoostMult()} Active: ${timeStr}`;
      doubleEssenceEl.style.display = 'block';
    } else if (rewardBoostMult() > 1) {
      // An achievement's boost, with its own time left.
      const s = Math.max(0, Math.floor((state.rewardBoostUntil - Date.now()) / 1000));
      const hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
      doubleEssenceEl.innerText = `x${rewardBoostMult()} Boost: ${hh ? `${hh}:${String(mm).padStart(2, '0')}` : mm}:${String(ss).padStart(2, '0')}`;
      doubleEssenceEl.style.display = 'block';
    } else {
      doubleEssenceEl.style.display = 'none';
    }
    // (1.7: hatch boosts, shown while you play an egg world.)
    const lifts = isEggSys(state.currentSolarSystem) && !state.inBeastHub ? Object.keys(HATCH_LIFTS).filter(liftOn) : [];
    if (lifts.length) {
      const left = (k) => { const s = Math.max(0, Math.floor((state.hatchLift[k] - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
      const txt = lifts.map((k) => `${HATCH_LIFTS[k].icon} ${HATCH_LIFTS[k].name} ${left(k)}`).join(' · ');
      doubleEssenceEl.innerText = doubleEssenceEl.style.display === 'block' ? `${doubleEssenceEl.innerText} · ${txt}` : txt;
      doubleEssenceEl.style.display = 'block';
    }
  }

  // Update active biome in settings tab
  const activeBiomes = getActiveBiomes();
  const biomeIdx = Math.min(state.prestigeLevel, activeBiomes.length - 1);
  const activeBiomeName = activeBiomes[biomeIdx].name;
  const settingsBiomeEl = document.getElementById('settings-active-biome');
  if (settingsBiomeEl) {
    if (state.inBeastHub) {
      settingsBiomeEl.innerText = "Beast Hub Showcase";
    } else {
      settingsBiomeEl.innerText = `${activeBiomeName} (Prestige ${state.prestigeLevel})`;
    }
  }

  const warpLocked = document.getElementById('warp-portal-locked');
  const warpUnlocked = document.getElementById('warp-portal-unlocked');
  const warpBtn = document.getElementById('warp-btn');
  const hasUnlockedPortal = (state.primeSystem && state.primeSystem.prestigeLevel >= 9) || (state.prestigeLevel >= 9) || (state.currentSolarSystem === 'low_gravity');

  // Update enter beast hub button text based on status (always visible in settings)
  const hubBtn = document.getElementById('hub-btn');
  if (hubBtn) {
    hubBtn.innerText = state.inBeastHub ? '🚪 Leave Beast Hub' : '🚀 Enter Beast Hub (Showcase)';
    hubBtn.style.display = 'block';
  }

  // 1.5: the comet opens once both solar systems are at prestige 15 (said once).
  if (typeof COMET !== 'undefined' && !state.cometUnlocked && COMET.unlocked()) {
    state.cometUnlocked = true;
    showWarning('☄ The Interstellar Comet', 'Both solar systems are at prestige 15, and a comet has come into view. Warp to it from Settings: its beasts are the rarest in the universe, and they hatch from eggs.');
  }
  // 1.7: the Land of the Giants opens at comet prestige 5 (Sam, 4 Dec), said once.
  if (typeof GIANT_LAND !== 'undefined' && !state.giantsUnlocked && GIANT_LAND.unlocked()) {
    state.giantsUnlocked = true;
    showWarning('⛰ The Land of the Giants', 'The comet has reached prestige 5, and from its tail you can see a land where giants walk. Warp to it from Settings: giants hatch there from eggs that comet shards buy, and grow by fusing as comet beasts do.');
  }
  if (hasUnlockedPortal || isEggSys(state.currentSolarSystem)) {
    if (warpLocked) warpLocked.style.display = 'none';
    if (warpUnlocked) warpUnlocked.style.display = 'flex';
    // A button for each other world you can reach.
    const targets = ['prime', 'low_gravity', 'comet', 'giants'].filter((sys) => sys !== state.currentSolarSystem && (!isEggSys(sys) || (eggMod(sys) && eggMod(sys).unlocked())));
    const label = { prime: '🌀 Warp to Solar System Prime', low_gravity: '🌀 Warp to Low Gravity Solar System', comet: '☄ Warp to the Interstellar Comet', giants: '⛰ Warp to the Land of the Giants' };
    [warpBtn, document.getElementById('warp-btn-2'), document.getElementById('warp-btn-3')].forEach((btn, i) => {
      if (!btn) return;
      const to = targets[i];
      btn.style.display = to ? '' : 'none';
      if (to && btn.dataset.to !== to) { btn.dataset.to = to; btn.innerText = label[to]; }
    });
  } else {
    if (warpLocked) warpLocked.style.display = 'block';
    if (warpUnlocked) warpUnlocked.style.display = 'none';
  }
}

// Crate Spawner UI elements
function updateCrateSpawnerDisplay() {
  const timerLabel = document.getElementById('crate-timer');
  const maxCap = UPGRADE_CONFIGS.meadowCapacity.getValue(state.upgrades.meadowCapacity);
  const currentCount = state.beastsOnField.length;

  if (currentCount >= maxCap) {
    timerLabel.innerText = "Meadow Full!";
    timerLabel.style.color = '#ff6b6b';
  } else {
    timerLabel.innerText = `Next Crate: ${crateTimer}s`;
    timerLabel.style.color = 'var(--color-text-dim)';
  }
}

// Format numbers
function formatNumber(num) {
  if (num < 1000) return Math.floor(num).toString();
  // 1.5: names up to 1e45 (prestige 15 costs 1Dc, 1e33).
  const suffixes = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'UDc', 'DDc', 'TDc'];
  const i = Math.floor(Math.log10(num) / 3);
  const formatted = (num / Math.pow(10, i * 3)).toFixed(2);
  return `${formatted}${suffixes[i] || ''}`;
}

// --- MERGING DRAG & DROP LOGIC ---

function setupPlaygroundListeners() {
  const playground = document.getElementById('beast-playground');

  playground.addEventListener('mousedown', dragStart);
  window.addEventListener('mousemove', dragMove);
  window.addEventListener('mouseup', dragEnd);

  playground.addEventListener('touchstart', dragStart, { passive: false });
  window.addEventListener('touchmove', dragMove, { passive: false });
  window.addEventListener('touchend', dragEnd);

  playground.addEventListener('click', (e) => {
    if (e.target === playground || e.target.id === 'particles-canvas') {
      if (particles) particles.spawnClick(e.clientX, e.clientY);
      if (audio) audio.playClick();
    }
  });

  playground.addEventListener('dragover', (e) => {
    if (state.inBeastHub) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    }
  });

  playground.addEventListener('drop', (e) => {
    if (state.inBeastHub) {
      e.preventDefault();
      const beastId = e.dataTransfer.getData('text/plain');
      if (!beastId || !BEAST_TEMPLATES[beastId]) return;

      updatePlaygroundRect();
      const w = playgroundRect.width || 800;
      const h = playgroundRect.height || 600;
      const x = e.clientX - playgroundRect.left;
      const y = e.clientY - playgroundRect.top;
      const pctX = (x / w) * 100;
      const pctY = (y / h) * 100;

      const isEvoUnlocked = state.unlockedEvolved.includes(beastId);
      if (isEvoUnlocked) {
        showSpawnChoiceDialogAtCoord(beastId, pctX, pctY);
      } else {
        spawnBeastInHubAtCoord(beastId, false, pctX, pctY);
      }
    }
  });
}

function dragStart(e) {
  if (!state.isTutorialCompleted) {
    if (state.tutorialStage !== 2) {
      return;
    }
  }
  updatePlaygroundRect();
  const pageX = e.touches ? e.touches[0].clientX : e.clientX;
  const pageY = e.touches ? e.touches[0].clientY : e.clientY;
  
  let target = e.target;
  while (target && target !== document.body && !target.classList.contains('beast-container')) {
    target = target.parentElement;
  }

  if (!target || !target.classList.contains('beast-container')) return;

  e.preventDefault();

  const beast = state.beastsOnField.find(b => b.id === target.id);
  if (!beast) return;

  harvestBeastDirectClick(beast, pageX, pageY);

  draggedBeast = beast;
  dragElement = target;
  
  const rect = target.getBoundingClientRect();
  dragStartX = rect.width / 2;
  dragStartY = rect.height / 2;

  dragStartedMoving = false;
  dragPointer = null;
  dragFromBin = false;
}

/**
 * 1.7 (Sam, 6 Dec: "can't seem to fit giants in the trash bin"): whether a dragged beast is over the bin.
 * It is if the finger is on the bin (or just beside it), or, as before, if the beast's middle is within
 * 65 pixels of the bin's. A giant's middle could never get that close: a dragged beast is kept inside
 * the meadow, whose bottom edge stops at the top of the bar, and a Colossal giant is two thirds of a
 * phone screen across, so its middle stayed far above the bin. `bRect` is the beast's box (or null), `ptr`
 * the finger (dragPointer: null until the beast has been moved in this drag).
 */
function overTrash(bin, bRect, ptr) {
  const t = bin.getBoundingClientRect(), m = 14;
  if (ptr && ptr.x > t.left - m && ptr.x < t.right + m && ptr.y > t.top - m && ptr.y < t.bottom + m) return true;
  return !!bRect && Math.hypot(t.left + t.width / 2 - (bRect.left + bRect.width / 2), t.top + t.height / 2 - (bRect.top + bRect.height / 2)) < 65;
}

function dragMove(e) {
  if (!draggedBeast || !dragElement) return;

  const pageX = e.touches ? e.touches[0].clientX : e.clientX;
  const pageY = e.touches ? e.touches[0].clientY : e.clientY;

  e.preventDefault();
  // (A beast just taken out of the bin counts as over the bin again only once the finger has left it.)
  const here = { x: pageX, y: pageY };
  if (dragFromBin) { const binEl = document.getElementById('trash-bin'); if (!binEl || !overTrash(binEl, null, here)) dragFromBin = false; }
  dragPointer = dragFromBin ? null : here;

  const rect = playgroundRect;

  const pctX = ((pageX - rect.left - dragStartX) / rect.width) * 100;
  const pctY = ((pageY - rect.top - dragStartY) / rect.height) * 100;

  // Only trigger highlights and dragging state once movement starts to prevent tap flashes
  if (!dragStartedMoving) {
    dragStartedMoving = true;
    dragElement.classList.add('dragging');

    // Highlight merge candidates
    // (1.5, Sam 24-25 Nov: comet beasts of different tiers, Tier 20s, and a Tier 19 with a Tier 20 lit
    // up though none of them merge. The rings now follow the merge's own rules: mergeWorks.)
    if (!isBossBeast(draggedBeast.type)) {
      for (const b of state.beastsOnField) if (mergeWorks(draggedBeast, b)) b.dom.classList.add('hovering-compatible');
    }

    // Highlight Incubators (if unlocked and vacant and NOT in Beast Hub)
    if (!state.inBeastHub) {
      const baseBossType = state.currentSolarSystem === 'low_gravity' ? 'void_parasite' : 'shadow_fiend';
      if (draggedBeast.type === baseBossType) {
        if (state.unlockedIncubators[2] && !state.incubators[2].active) {
          const ped3 = document.getElementById('incubator-pedestal-3');
          if (ped3) ped3.classList.add('hovering-compatible');
        }
      } else if (!isBossBeast(draggedBeast.type)) {
        if (state.unlockedIncubators[0] && !state.incubators[0].active) {
          document.getElementById('incubator-pedestal').classList.add('hovering-compatible');
        }
        if (state.unlockedIncubators[1] && !state.incubators[1].active) {
          document.getElementById('incubator-pedestal-2').classList.add('hovering-compatible');
        }
      }
    }

    // 1.5: the Shard Incubator, when it is free.
    if (typeof COMET !== 'undefined' && shardIncubatorHere() && !shardJobs()[state.currentSolarSystem] && shardable(draggedBeast.type)) {
      const sp = document.getElementById('shard-pedestal'); if (sp) sp.classList.add('hovering-compatible');
    }

    // Highlight Trash Bin
    const trashBin = document.getElementById('trash-bin');
    if (trashBin) {
      trashBin.classList.add('hovering-compatible');
    }
  }
  // (1.7: and more strongly while the finger is over it, so a drop there is plainly a drop in the bin.)
  const binNow = document.getElementById('trash-bin');
  if (binNow) binNow.classList.toggle('drop-over', overTrash(binNow, null, dragPointer));

  // 1.3: kept inside the world; placed in the world's own pixels
  const ws = WORLD.worldSize();
  const dragSize = draggedBeast._size || parseFloat(dragElement.style.width) || 80;
  draggedBeast.x = Math.max(0.5, Math.min(pctX, 99 - (dragSize / ws.w) * 100));
  draggedBeast.y = Math.max(5, Math.min(pctY, 98 - (dragSize / ws.h) * 100));

  const pxX = (draggedBeast.x / 100) * ws.w;
  const pxY = (draggedBeast.y / 100) * ws.h;
  dragElement.style.transform = `translate3d(${pxX}px, ${pxY}px, 0) scaleX(${draggedBeast.direction < 0 ? -1.15 : 1.15}) scaleY(1.15)`;
}

function dragEnd(e) {
  if (!draggedBeast) return;
  // (The finger as this drag left it, then forgotten: a beast taken back out of the bin and let go of
  // without moving must not count as dropped in the bin again.)
  const ptr = dragPointer, fromBin = dragFromBin;
  dragPointer = null;
  dragFromBin = false;

  if (dragElement) {
    dragElement.classList.remove('dragging');
  }
  dragStartedMoving = false;
  
  state.beastsOnField.forEach(b => b.dom.classList.remove('hovering-compatible'));
  document.getElementById('incubator-pedestal').classList.remove('hovering-compatible');
  document.getElementById('incubator-pedestal-2').classList.remove('hovering-compatible');
  const ped3 = document.getElementById('incubator-pedestal-3');
  if (ped3) ped3.classList.remove('hovering-compatible');
  const shardPed = document.getElementById('shard-pedestal');
  if (shardPed) shardPed.classList.remove('hovering-compatible');

  const trashBin = document.getElementById('trash-bin');
  if (trashBin) {
    trashBin.classList.remove('hovering-compatible', 'drop-over');
  }

  const bRect = dragElement.getBoundingClientRect();

  // 1.5: dropped on the Shard Incubator (if it takes the beast, nothing else happens).
  if (shardPed && typeof COMET !== 'undefined' && shardIncubatorHere()) {
    const sr = shardPed.getBoundingClientRect();
    if (Math.hypot(sr.left + sr.width / 2 - (bRect.left + bRect.width / 2), sr.top + sr.height / 2 - (bRect.top + bRect.height / 2)) < 75 && startShardJob(draggedBeast)) {
      draggedBeast = null;
      dragElement = null;
      return;
    }
  }

  // Check drop collisions with Trash Bin
  if (trashBin) {
    if (!fromBin && overTrash(trashBin, bRect, ptr)) {
      trashBeast(draggedBeast);
      draggedBeast = null;
      dragElement = null;
      return;
    }
  }

  if (!state.inBeastHub && !isEggSys(state.currentSolarSystem)) {
    // Check drop Y collisions with Incubator 1 (Alpha)
    const ped1 = document.getElementById('incubator-pedestal');
    const pRect1 = ped1.getBoundingClientRect();
    
    const dPed1 = Math.sqrt(
      Math.pow((pRect1.left + pRect1.width/2) - (bRect.left + bRect.width/2), 2) +
      Math.pow((pRect1.top + pRect1.height/2) - (bRect.top + bRect.height/2), 2)
    );

    if (dPed1 < 75 && isRelic(draggedBeast.type)) {
      showWarning('A Relic', 'Relics cannot go in an incubator.');
    } else if (dPed1 < 75) {
      if (isBossBeast(draggedBeast.type)) {
        showWarning("Incompatible", `${BEAST_TEMPLATES[draggedBeast.type].name}s cannot be placed in Incubator Alpha!`);
      } else if (!state.unlockedIncubators[0]) {
        showWarning("Slot Locked", "Unlock Incubator Alpha in the shop first!");
      } else if (state.incubators[0].active) {
        showWarning("Slot Busy", "Incubator Alpha is currently busy!");
      } else if (draggedBeast.evolved && !draggedBeast.infected) {
        showWarning("Already Evolved", "This beast is already evolved!");
      } else {
        startBeastIncubatorCycle(0, draggedBeast);
        draggedBeast = null;
        dragElement = null;
        return;
      }
    }

    // Check drop Y collisions with Incubator 2 (Beta)
    const ped2 = document.getElementById('incubator-pedestal-2');
    if (state.prestigeLevel >= 3) {
      const pRect2 = ped2.getBoundingClientRect();
      const dPed2 = Math.sqrt(
        Math.pow((pRect2.left + pRect2.width/2) - (bRect.left + bRect.width/2), 2) +
        Math.pow((pRect2.top + pRect2.height/2) - (bRect.top + bRect.height/2), 2)
      );

      if (dPed2 < 75 && isRelic(draggedBeast.type)) {
        showWarning('A Relic', 'Relics cannot go in an incubator.');
      } else if (dPed2 < 75) {
        if (isBossBeast(draggedBeast.type)) {
          showWarning("Incompatible", `${BEAST_TEMPLATES[draggedBeast.type].name}s cannot be placed in Incubator Beta!`);
        } else if (!state.unlockedIncubators[1]) {
          showWarning("Slot Locked", "Unlock Incubator Beta in the shop first!");
        } else if (state.incubators[1].active) {
          showWarning("Slot Busy", "Incubator Beta is currently busy!");
        } else if (draggedBeast.evolved && !draggedBeast.infected) {
          showWarning("Already Evolved", "This beast is already evolved!");
        } else {
          startBeastIncubatorCycle(1, draggedBeast);
          draggedBeast = null;
          dragElement = null;
          return;
        }
      }
    }

    // Check drop Y collisions with Incubator 3 (Gamma)
    if (ped3 && state.prestigeLevel >= 5) {
      const pRect3 = ped3.getBoundingClientRect();
      const dPed3 = Math.sqrt(
        Math.pow((pRect3.left + pRect3.width/2) - (bRect.left + bRect.width/2), 2) +
        Math.pow((pRect3.top + pRect3.height/2) - (bRect.top + bRect.height/2), 2)
      );

      if (dPed3 < 75) {
        const baseBossType = state.currentSolarSystem === 'low_gravity' ? 'void_parasite' : 'shadow_fiend';
        if (draggedBeast.type !== baseBossType) {
          showWarning("Incompatible", `Incubator Gamma is only for base ${BEAST_TEMPLATES[baseBossType].name}s!`);
        } else if (!state.unlockedIncubators[2]) {
          showWarning("Slot Locked", "Unlock Incubator Gamma in the shop first!");
        } else if (state.incubators[2].active) {
          showWarning("Slot Busy", "Incubator Gamma is currently busy!");
        } else {
          startBeastIncubatorCycle(2, draggedBeast);
          draggedBeast = null;
          dragElement = null;
          return;
        }
      }
    }
  }

  // Normal merges
  let mergeTarget = null, nearMismatch = null;
  const draggedTemplate = BEAST_TEMPLATES[draggedBeast.type];
  if (!isBossBeast(draggedBeast.type) && !isRelic(draggedBeast.type)) {
    const ws = WORLD.worldSize();
    let best = Infinity;
    for (let b of state.beastsOnField) {
      if (b.id === draggedBeast.id) continue;
      const bTemplate = BEAST_TEMPLATES[b.type];
      if (!draggedTemplate || !bTemplate) continue;
      if (bTemplate.tier !== draggedTemplate.tier || bTemplate.relic) continue;
      // Centre to centre in world pixels, allowed up to the bigger of the two bodies' half widths
      // (at least what it always was).
      const sa = draggedBeast._size || 80, sb = b._size || 80;
      const dx = ((b.x - draggedBeast.x) / 100) * ws.w + (sb - sa) / 2;
      const dy = ((b.y - draggedBeast.y) / 100) * ws.h + (sb - sa) / 2;
      const d = Math.hypot(dx, dy);
      const reach = Math.max((7.5 / (window.WORLD_SCALE || 1) / 100) * ws.w, Math.max(sa, sb) * 0.55);
      if (d >= reach) continue;
      if (b.evolved !== draggedBeast.evolved || b.infected !== draggedBeast.infected) { nearMismatch = b; continue; }
      if (d < best) { best = d; mergeTarget = b; }
    }
  }
  if (!mergeTarget && nearMismatch) {
    const why = nearMismatch.infected !== draggedBeast.infected ? 'An infected beast only merges with another infected one.' : 'An evolved beast only merges with another evolved one.';
    showWarning('No merge', why);
  }

  if (mergeTarget) {
    executeMerge(draggedBeast, mergeTarget);
  } else {
    if (audio) audio.playClick();
  }

  draggedBeast = null;
  dragElement = null;
}

// 1.4: merges, rare mutations, cures and evolutions are counted for the merge achievements.
function mergeStats() {
  return state.mergeStats || (state.mergeStats = { merges: 0, mergesOf: {}, mutations: 0, cures: 0, evolved: 0 });
}
function checkMergeAchievements() {
  if (typeof BATTLE !== 'undefined' && BATTLE.checkMergeAch) { try { BATTLE.checkMergeAch(); } catch (e) { console.error(e); } }
}

// Executes merger mutation
function executeMerge(beastA, beastB) {
  if (eggSysOf(beastA.type) || eggSysOf(beastB.type)) { startCometFusion(beastA, beastB); return; }
  executeMergeInner(beastA, beastB);
  checkMergeAchievements();
}
/**
 * 1.5: whether two beasts on the field would merge if one were dropped on the other: the drop's
 * rules (same tier, no relics or bosses, evolved with evolved, infected with infected) and
 * executeMergeInner's (the result must be able to evolve, or the Legendary, Tier 15 and Tier 19
 * specials); a comet beast by the comet's fusion rule. For the rings that show the matches.
 */
function mergeWorks(a, b) {
  const ta = BEAST_TEMPLATES[a.type], tb = BEAST_TEMPLATES[b.type];
  if (!ta || !tb || a.id === b.id) return false;
  if (eggSysOf(a.type) || eggSysOf(b.type)) { const em = eggMod(eggSysOf(a.type) || eggSysOf(b.type)); return !!em && !!em.fusionOf(a.type, b.type).to; }
  if (ta.titan || tb.titan) return false;
  if (isBossBeast(a.type) || isBossBeast(b.type) || ta.relic || tb.relic) return false;
  if (ta.tier !== tb.tier || a.evolved !== b.evolved || a.infected !== b.infected) return false;
  if ((ta.rarity === 'LEGENDARY' && tb.rarity === 'LEGENDARY' && ta.tier < 15) || ta.tier === 15 || ta.tier === 19) return true;
  let t = ta;
  if (a.type !== b.type) {
    if (ta.tier >= 16) {
      const R = ['COMMON', 'RARE', 'SUPER_RARE', 'ULTRA_RARE', 'LEGENDARY', 'GODLY', 'DARK_MATTER'];
      if (R.indexOf(tb.rarity) > R.indexOf(ta.rarity)) t = tb;
    } else {
      const sys = state.currentSolarSystem || 'prime';
      t = Object.values(BEAST_TEMPLATES).find((x) => x.tier === ta.tier && x.rarity === 'COMMON' && (x.system || 'prime') === sys) || ta;
    }
  }
  return !!(t.evolutions && t.evolutions.length);
}

function executeMergeInner(beastA, beastB) {
  let template = BEAST_TEMPLATES[beastA.type];
  const targetTemplate = BEAST_TEMPLATES[beastB.type];
  if (!template || !targetTemplate) {
    if (audio) audio.playClick();
    return;
  }

  // If different types, roll using the COMMON beast of this tier and system
  const originalTemplateA = template;
  if (beastA.type !== beastB.type) {
    const currentSys = state.currentSolarSystem || 'prime';
    if (template.tier >= 16) {
      // For T16+, select the template with the higher rarity to ensure linear progression to the next tier
      const RARITY_ORDER = ['COMMON', 'RARE', 'SUPER_RARE', 'ULTRA_RARE', 'LEGENDARY', 'GODLY', 'DARK_MATTER'];
      const rA = RARITY_ORDER.indexOf(template.rarity);
      const rB = RARITY_ORDER.indexOf(targetTemplate.rarity);
      if (rB > rA) {
        template = targetTemplate;
      }
    } else {
      const commonBeast = Object.values(BEAST_TEMPLATES).find(t => 
        t.tier === template.tier && 
        t.rarity === 'COMMON' && 
        (t.system || 'prime') === currentSys
      );
      if (commonBeast) {
        template = commonBeast;
      }
    }
  }

  const isBothLegendary = (originalTemplateA.rarity === 'LEGENDARY' && targetTemplate.rarity === 'LEGENDARY' && originalTemplateA.tier < 15);
  const isBothT15 = (originalTemplateA.tier === 15 && targetTemplate.tier === 15);
  const isBothT19 = (originalTemplateA.tier === 19 && targetTemplate.tier === 19);

  if (template.evolutions.length === 0 && !isBothLegendary && !isBothT15 && !isBothT19) {
    if (audio) audio.playClick();
    return;
  }

  const mergeX = (beastA.x + beastB.x) / 2;
  const mergeY = (beastA.y + beastB.y) / 2;
  const isEvolved = beastA.evolved;
  
  // MERGE PLAGUE SPREAD
  const isInfected = beastA.infected || beastB.infected;

  removeBeastFromField(beastA.id);
  removeBeastFromField(beastB.id);
  const ms = mergeStats();
  ms.merges++;
  ms.mergesOf[beastA.type] = (ms.mergesOf[beastA.type] || 0) + 1;
  if (typeof LIMITED !== 'undefined' && (BEAST_TEMPLATES[beastA.type] || { tier: 0 }).tier > 5) LIMITED.note('merge6');

  const abs = getAbsolutePosition(mergeX, mergeY);
  const elementColor = ELEMENTS[template.element].color;
  if (particles) particles.spawnMerge(abs.x, abs.y, elementColor);
  if (audio) audio.playMerge();

  // 1. If BOTH are Legendary, handle Godly roll
  if (isBothLegendary) {
    const isBiome5Plus = (state.prestigeLevel >= 4); // Biome 5 or higher
    
    if (isBiome5Plus && Math.random() < 0.10) {
      // 10% chance to yield a random Godly beast
      const godlyPool = state.currentSolarSystem === 'low_gravity'
        ? ['aurora_jellyfish', 'spectral_jellyfish', 'abyssal_jellyfish']
        : ['infinity', 'abyssus', 'solaris'];
      const resultType = godlyPool[Math.floor(Math.random() * godlyPool.length)];
      
      spawnToastNotification(
        (ms.mutations++, '🌌 GODLY MUTATION!'),
        `Legendary elements converged into the Godly <b>${BEAST_TEMPLATES[resultType].name}</b> (10% chance)!`,
        getBeastSVG(resultType, false)
      );
      if (audio) audio.playUnlock('GODLY');
      
      spawnBeastOnField(resultType, mergeX, mergeY, false, isInfected);
      checkDiscovery(resultType);
    } else {
      // 90% chance (or 100% in biomes below 5) to yield same Legendary but tier 15 (Prime/Omega)
      const primeMapping = state.currentSolarSystem === 'low_gravity'
        ? {
            gravity_lord_prime: 'gravity_lord_omega',
            abyssal_deity_prime: 'abyssal_deity_omega',
            cosmic_phoenix_prime: 'cosmic_phoenix_omega'
          }
        : {
            aurelion: 'aurelion_prime',
            voidwalker: 'voidwalker_prime',
            ragnarok: 'ragnarok_prime'
          };
      
      // Fallback in case they merge prime/omega legendaries
      const resultType = primeMapping[beastA.type] || beastA.type;
      
      spawnToastNotification(
        '🌟 LEGENDARY ASCENSION!',
        `Legendary elements fused into <b>${BEAST_TEMPLATES[resultType].name}</b>!`,
        getBeastSVG(resultType, isEvolved)
      );
      if (audio) audio.playUnlock('LEGENDARY');
      
      spawnBeastOnField(resultType, mergeX, mergeY, isEvolved, isInfected);
      checkDiscovery(resultType);
    }
    return;
  }

  // 1b. If BOTH are Tier 15, handle Godly merge gamble
  if (isBothT15) {
    const isGodlyA = originalTemplateA.rarity === 'GODLY';
    const isGodlyB = targetTemplate.rarity === 'GODLY';
    
    if (isGodlyA || isGodlyB) {
      // Direct Evolve for T15 Godlies: bypass gamble and evolve directly to Tier 16
      let resultType;
      if (template.evolutions && template.evolutions.length > 0) {
        resultType = rollMutation(template.evolutions);
      } else {
        resultType = state.currentSolarSystem === 'low_gravity' ? 'nova_jellyfish' : 'arachnomorph';
      }
      
      spawnToastNotification(
        '🌌 GODLY ASCENSION!',
        `Merging Godly elements succeeded! Evolved directly into <b>${BEAST_TEMPLATES[resultType].name}</b>!`,
        getBeastSVG(resultType, isEvolved, isInfected)
      );
      if (audio) audio.playUnlock('ULTRA_RARE');
      
      spawnBeastOnField(resultType, mergeX, mergeY, isEvolved, isInfected);
      checkDiscovery(resultType);
      return;
    }
    
    const isSuccess = Math.random() < 0.10; // small chance (10%)
    
    if (isSuccess) {
      const godlyPool = state.currentSolarSystem === 'low_gravity'
        ? ['aurora_jellyfish', 'spectral_jellyfish', 'abyssal_jellyfish']
        : ['infinity', 'abyssus', 'solaris'];
      const resultType = godlyPool[Math.floor(Math.random() * godlyPool.length)];
      
      spawnToastNotification(
        (mergeStats().mutations++, '🌌 GODLY CONVERGENCE!'),
        `Merging Tier 15 elements converged into the Godly <b>${BEAST_TEMPLATES[resultType].name}</b> (10% chance)!`,
        getBeastSVG(resultType, false)
      );
      if (audio) audio.playUnlock('GODLY');
      
      spawnBeastOnField(resultType, mergeX, mergeY, false, isInfected);
      checkDiscovery(resultType);
      return;
    } else if (state.prestigeLevel < 8) {
      // Unsuccessful in biomes below 9: spawn one of them back, meaning they net lost exactly 1 Tier 15 beast!
      spawnBeastOnField(beastA.type, mergeX, mergeY, beastA.evolved, beastA.infected);
      
      spawnToastNotification(
        '💥 MERGE FAILURE!',
        `Tier 15 merges succeed one time in ten until prestige 8. This one failed, and one <b>Beast</b> was lost.`,
        getBeastSVG(beastA.type, beastA.evolved, beastA.infected)
      );
      if (audio) audio.playClick();
      return;
    } else {
      // Biome 9 onwards: failed Godly roll produces its evolution (e.g. Tier 16) successfully!
      let resultType;
      if (template.evolutions && template.evolutions.length > 0) {
        resultType = rollMutation(template.evolutions);
      } else {
        const t16Pool = state.currentSolarSystem === 'low_gravity'
          ? ['nova_jellyfish', 'nova_ray']
          : ['arachnomorph', 'scarab'];
        resultType = t16Pool[Math.floor(Math.random() * t16Pool.length)];
      }
      
      spawnToastNotification(
        '🧬 EVOLUTION SUCCESS!',
        `Tier 15 merge succeeded! Evolved into <b>${BEAST_TEMPLATES[resultType].name}</b>!`,
        getBeastSVG(resultType, isEvolved, isInfected)
      );
      if (audio) audio.playUnlock('ULTRA_RARE');
      
      spawnBeastOnField(resultType, mergeX, mergeY, isEvolved, isInfected);
      checkDiscovery(resultType);
      return;
    }
  }

  // 1c. If BOTH are Tier 19, handle T20 / Dark Matter merges count
  if (isBothT19) {
    state.t20MergesCount = (state.t20MergesCount || 0) + 1;
    saveGame();
    
    let resultType;
    if (state.currentSolarSystem === 'low_gravity') {
      if (state.t20MergesCount >= 1000) {
        resultType = 'dark_pterodactyl';
        spawnBeastOnField(resultType, mergeX, mergeY, false, isInfected);
        checkDiscovery(resultType);
        
        spawnToastNotification(
          '🌌 COSMIC CONVERGENCE!',
          `Your 1000th Tier 20 merge has opened a rift! The supreme <b>Dark Matter Pterodactyl</b> has materialized!`,
          getBeastSVG(resultType, false)
        );
        if (audio) audio.playUnlock('GODLY');
      } else {
        resultType = 'singularity_monarch';
        spawnBeastOnField(resultType, mergeX, mergeY, isEvolved, isInfected);
        checkDiscovery(resultType);
        
        const left = 1000 - state.t20MergesCount;
        spawnToastNotification(
          '👑 SINGULARITY MONARCH MERGED!',
          `Singularity Monarch materialized! <b>${state.t20MergesCount}/1000</b> merges toward the Dark Matter rift (${left} left).`,
          getBeastSVG(resultType, isEvolved)
        );
        if (audio) audio.playUnlock('LEGENDARY');
      }
    } else {
      if (state.t20MergesCount >= 1000) {
        resultType = 'dark_matter_leviathan';
        spawnBeastOnField(resultType, mergeX, mergeY, false, isInfected);
        checkDiscovery(resultType);
        
        spawnToastNotification(
          '🌌 COSMIC CONVERGENCE!',
          `Your 1000th Tier 20 merge has opened a rift! The supreme <b>Singularity Devourer</b> has materialized!`,
          getBeastSVG(resultType, false)
        );
        if (audio) audio.playUnlock('GODLY');
      } else {
        resultType = 'void_monarch';
        spawnBeastOnField(resultType, mergeX, mergeY, isEvolved, isInfected);
        checkDiscovery(resultType);
        
        const left = 1000 - state.t20MergesCount;
        spawnToastNotification(
          '👑 VOID MONARCH MERGED!',
          `Void Monarch materialized! <b>${state.t20MergesCount}/1000</b> merges toward the Dark Matter rift (${left} left).`,
          getBeastSVG(resultType, isEvolved)
        );
        if (audio) audio.playUnlock('LEGENDARY');
      }
    }
    updateBeastopediaProgressBar();
    return;
  }

  // 2. Normal fusions
  // Legendary rates:
  // - Ragnarok / Gravity Lord Prime: T13 merges. 5% if base, 25% if evolved.
  // - Voidwalker / Abyssal Deity Prime: T12+ merges. 1.5% if base, 10% if evolved.
  // - Aurelion / Cosmic Phoenix Prime: Any merge. 0.1% if base, 1.0% if evolved.
  let resultType = null;
  let isLegendarySuccess = false;
  const roll = Math.random();
  const isT13Merge = (template.tier === 13);
  const isLg = (state.currentSolarSystem === 'low_gravity');
  
  // Ragnarok / Gravity Lord Prime check (T13 merges)
  if (isT13Merge) {
    const ragnarokChance = isEvolved ? 0.25 : 0.05;
    if (roll < ragnarokChance) {
      resultType = isLg ? 'gravity_lord_prime' : 'ragnarok';
      isLegendarySuccess = true;
      spawnToastNotification(
        '🌟 LEGENDARY MUTATION!',
        `Fusing Tier 13 elements transcended into the Legendary <b>${BEAST_TEMPLATES[resultType].name}</b>!`,
        getBeastSVG(resultType, isEvolved)
      );
      if (audio) audio.playUnlock('LEGENDARY');
    }
  }
  
  // Voidwalker / Abyssal Deity Prime check (T12+ merges)
  if (!isLegendarySuccess && template.tier >= 12 && template.tier < 14) {
    const voidwalkerChance = isEvolved ? 0.10 : 0.015;
    if (Math.random() < voidwalkerChance) {
      resultType = isLg ? 'abyssal_deity_prime' : 'voidwalker';
      isLegendarySuccess = true;
      spawnToastNotification(
        '🌟 LEGENDARY MUTATION!',
        `Deep elemental fusion collapsed space into the Legendary <b>${BEAST_TEMPLATES[resultType].name}</b>!`,
        getBeastSVG(resultType, isEvolved)
      );
      if (audio) audio.playUnlock('LEGENDARY');
    }
  }

  // Aurelion / Cosmic Phoenix Prime check (Any merge)
  if (!isLegendarySuccess && template.tier < 14) {
    const aurelionChance = isEvolved ? 0.01 : 0.001;
    if (Math.random() < aurelionChance) {
      resultType = isLg ? 'cosmic_phoenix_prime' : 'aurelion';
      isLegendarySuccess = true;
      spawnToastNotification(
        '🌟 LEGENDARY MUTATION!',
        `Fusing elements resonated with the stars into the Legendary <b>${BEAST_TEMPLATES[resultType].name}</b>!`,
        getBeastSVG(resultType, isEvolved)
      );
      if (audio) audio.playUnlock('LEGENDARY');
    }
  }

  // If no legendary success, roll standard mutation
  if (!isLegendarySuccess) {
    resultType = rollMutation(template.evolutions);
  }
  // A rare mutation: a Legendary, or anything but the usual result.
  if (isLegendarySuccess || (template.evolutions[0] && resultType !== template.evolutions[0].to)) ms.mutations++;

  // Double Evolve Upgrade (not applicable to T13 or legendary results)
  const doubleChance = UPGRADE_CONFIGS.doubleMergeChance.getValue(state.upgrades.doubleMergeChance);
  const isDoubleMerge = Math.random() < doubleChance && !isInfected && !isT13Merge && !isLegendarySuccess;

  if (isDoubleMerge) {
    const firstResultTemplate = BEAST_TEMPLATES[resultType];
    if (firstResultTemplate && firstResultTemplate.evolutions && firstResultTemplate.evolutions.length > 0) {
      resultType = rollMutation(firstResultTemplate.evolutions);
      spawnToastNotification(
        '⚡ DOUBLE EVOLUTION!', 
        `Triggered a tier skip! Mutated directly to <b>${BEAST_TEMPLATES[resultType].name}</b>!`, 
        getBeastSVG(resultType, isEvolved)
      );
      if (audio) audio.playUnlock('SUPER_RARE');
    }
  }

  // Spawn resulting mutated beast, transferring evolved and infected states
  spawnBeastOnField(resultType, mergeX, mergeY, isEvolved, isInfected);

  if (isInfected && !isLegendarySuccess) {
    spawnToastNotification(
      '☣ PLAGUE TRANSFERRED!', 
      `Merged with infected elements! Mutated <b>${BEAST_TEMPLATES[resultType].name}</b> is infected!`, 
      getBeastSVG(resultType, isEvolved, true)
    );
  }

  checkDiscovery(resultType);

  if (!state.isTutorialCompleted && state.tutorialStage === 2) {
    state.tutorialStage = 3;
    updateTutorialStage();
  }
}

// Weighted mutation roll helper
function rollMutation(evolutions) {
  if (evolutions.length === 1) return evolutions[0].to;

  const luckFactor = UPGRADE_CONFIGS.luckCharms.getValue(state.upgrades.luckCharms);
  
  let sanctuaryBuff = 1.0;
  state.sanctuaryBeasts.forEach(beastId => {
    const template = BEAST_TEMPLATES[beastId];
    if (template && ['COSMIC', 'VOID', 'DEITY'].includes(template.element)) {
      const scale = getBeastPerkScale(template);
      sanctuaryBuff += 0.1 * scale;
    }
  });

  const rarityMultiplier = luckFactor * sanctuaryBuff;

  const adjustedEvos = evolutions.map((evo, idx) => {
    if (idx === 0) return { to: evo.to, weight: evo.weight };
    return { to: evo.to, weight: evo.weight * rarityMultiplier };
  });

  let rareSum = 0;
  for (let i = 1; i < adjustedEvos.length; i++) {
    rareSum += adjustedEvos[i].weight;
  }

  adjustedEvos[0].weight = Math.max(100 - rareSum, 1);

  let sum = 0;
  adjustedEvos.forEach(e => sum += e.weight);
  
  const roll = Math.random() * sum;
  let currentSum = 0;
  for (let evo of adjustedEvos) {
    currentSum += evo.weight;
    if (roll <= currentSum) {
      return evo.to;
    }
  }
  return adjustedEvos[0].to;
}

// Check discovery
function checkDiscovery(beastId) {
  state.trophyCounts[beastId] = (state.trophyCounts[beastId] || 0) + 1;

  if (state.unlockedBeasts.includes(beastId)) {
    saveGame();
    return;
  }

  state.unlockedBeasts.push(beastId);
  saveGame();
  setTimeout(checkMergeAchievements, 0);

  renderBeastopedia();
  renderShop();
  renderSanctuary();

  triggerDiscoveryModal(beastId);
}

// Discovery modal
function triggerDiscoveryModal(beastId) {
  const template = BEAST_TEMPLATES[beastId];
  if (!template) return;
  // 1.4: a discovery made while a battle is on (the meadow keeps going) waits until it is over.
  if (document.body.classList.contains('bt-in-battle') || document.getElementById('battle-screen')) { setTimeout(() => triggerDiscoveryModal(beastId), 1500); return; }

  const rarityLabel = document.getElementById('discovery-beast-rarity');
  rarityLabel.innerHTML = rarityHtml(template.rarity);
  rarityLabel.className = `unlock-beast-rarity ${template.rarity.toLowerCase()}`;

  document.getElementById('discovery-beast-name').innerText = `${template.name} (Tier ${template.tier})`;
  document.getElementById('discovery-beast-lore').innerText = template.lore;
  
  const svgContainer = document.getElementById('discovery-beast-svg-container');
  svgContainer.innerHTML = getBeastSVG(beastId, !!(template.relic && (state.unlockedEvolved || []).includes(beastId)));

  if (audio) audio.playUnlock(template.rarity);

  const modal = document.getElementById('discovery-modal');
  // 1.4: a Relic says so.
  const title = modal.querySelector('.modal-title');
  if (title) title.textContent = template.unparalleled ? 'The Unparalleled Beast joins you!' : template.tale ? 'A beast of the old tales joins you!' : template.starborn ? 'A Starborn beast joins you!' : template.limited ? 'A limited beast joins you!' : template.titan ? 'A titan joins you!' : template.relic ? 'A Relic joins you!' : template.comet ? 'New Comet Beast!' : template.giant ? 'A new giant!' : 'New Mutation Discovered!';
  modal.classList.add('active');
}

// Spawn floating text
function spawnFloatingText(text, x, y) {
  const parent = document.body;
  const container = document.createElement('div');
  container.className = 'floating-text';
  container.style.left = `${x}px`;
  container.style.top = `${y}px`;
  container.innerText = text;
  parent.appendChild(container);
  
  setTimeout(() => container.remove(), 1200);
}

// --- INCUBATOR SYSTEM LOGIC (DUAL SLOTS) ---

function setupIncubatorListeners() {
  document.getElementById('incubator-pedestal').addEventListener('click', () => {
    // If locked, click to buy
    if (!state.unlockedIncubators[0]) {
      buyIncubatorAlphaFromPedestal();
    } else if (state.incubators[0].active && state.incubators[0].complete) {
      retrieveBeastFromIncubatorSlot(0);
    }
  });

  document.getElementById('incubator-pedestal-2').addEventListener('click', () => {
    // If locked, click to buy
    if (!state.unlockedIncubators[1]) {
      buyIncubatorBetaFromPedestal();
    } else if (state.incubators[1].active && state.incubators[1].complete) {
      retrieveBeastFromIncubatorSlot(1);
    }
  });

  const ped3 = document.getElementById('incubator-pedestal-3');
  if (ped3) {
    ped3.addEventListener('click', () => {
      // If locked, click to buy
      if (!state.unlockedIncubators[2]) {
        buyIncubatorGammaFromPedestal();
      } else if (state.incubators[2].active && state.incubators[2].complete) {
        retrieveBeastFromIncubatorSlot(2);
      }
    });
  }
}

function buyIncubatorAlphaFromPedestal() {
  const cost = 100000;
  if (state.essence >= cost) {
    state.essence -= cost;
    state.unlockedIncubators[0] = true;
    if (audio) audio.playUnlock('COMMON');
    updateIncubatorsVisibility();
    renderShop();
    updateHUD();
    saveGame();
  } else {
    showWarning("Locked Pedestal", "Requires 100,000 essence to unlock Incubator Alpha!");
  }
}

function buyIncubatorBetaFromPedestal() {
  const cost = 50000000;
  if (state.essence >= cost) {
    state.essence -= cost;
    state.unlockedIncubators[1] = true;
    if (audio) audio.playUnlock('COMMON');
    updateIncubatorsVisibility();
    renderShop();
    updateHUD();
    saveGame();
  } else {
    showWarning("Locked Pedestal", "Requires 50,000,000 essence to unlock Incubator Beta!");
  }
}

function buyIncubatorGammaFromPedestal() {
  const cost = 10000000000;
  if (state.essence >= cost) {
    state.essence -= cost;
    state.unlockedIncubators[2] = true;
    if (audio) audio.playUnlock('COMMON');
    updateIncubatorsVisibility();
    renderShop();
    updateHUD();
    saveGame();
  } else {
    showWarning("Locked Pedestal", "Requires 10,000,000,000 essence to unlock Incubator Gamma!");
  }
}

// Starts beast incubation/curing cycle
function startBeastIncubatorCycle(slotNum, beast) {
  const inc = state.incubators[slotNum];
  let suffix = '';
  if (slotNum === 1) suffix = '-2';
  if (slotNum === 2) suffix = '-3';

  // Cure takes 10s; Evolve takes 15s; Containment takes 15s. Godly evolution takes twice as long (30s).
  let duration = slotNum === 2 ? 15.0 : (beast.infected ? 10.0 : 15.0);
  const template = BEAST_TEMPLATES[beast.type];
  if (template && template.rarity === 'GODLY' && !beast.infected && slotNum !== 2) {
    duration = 30.0;
  }

  state.incubators[slotNum] = {
    active: true,
    beastType: beast.type,
    timer: duration,
    maxTime: duration,
    complete: false,
    isInfected: beast.infected,
    evolvedState: beast.evolved
  };

  removeBeastFromField(beast.id);

  if (audio) audio.playCrateOpen();

  // Render beast inside glass container
  const slot = document.getElementById(`incubator-slot-render${suffix}`);
  if (slot) slot.innerHTML = getBeastSVG(beast.type, beast.evolved, beast.infected);

  // Show timer overlay ring
  const overlay = document.getElementById(`incubator-progress-overlay${suffix}`);
  if (overlay) overlay.style.display = 'flex';
  
  const ring = document.getElementById(`incubator-progress-ring${suffix}`);
  if (ring) ring.style.strokeDashoffset = 263.89;
  
  const label = document.getElementById(`incubator-countdown${suffix}`);
  if (slotNum === 2) {
    if (label) label.innerText = `Purifying: ${Math.ceil(duration)}s`;
    if (ring) ring.setAttribute('stroke', '#ff3333');
    if (label) label.style.color = '#ff3333';
  } else {
    if (label) label.innerText = beast.infected ? `Curing: ${Math.ceil(duration)}s` : `${Math.ceil(duration)}s`;
    if (ring) ring.setAttribute('stroke', beast.infected ? '#a800ff' : '#ffd700');
    if (label) label.style.color = beast.infected ? '#a800ff' : '#ffd700';
  }

  saveGame();
}

/** 1.4: incubations of one species for one evolved beast of it. */
const EVOLVE_NEEDED = 100;

// Progress timer inside game loop
function tickIncubatorFrames(slotNum, dt) {
  if (state.inBeastHub) return;
  const inc = state.incubators[slotNum];
  if (!inc || !inc.active || inc.complete) return;

  inc.timer -= dt;

  let suffix = '';
  if (slotNum === 1) suffix = '-2';
  if (slotNum === 2) suffix = '-3';
  const ring = document.getElementById(`incubator-progress-ring${suffix}`);
  const label = document.getElementById(`incubator-countdown${suffix}`);

  if (inc.timer <= 0) {
    inc.timer = 0;
    inc.complete = true;
    
    if (slotNum === 2) {
      if (label) label.innerText = 'Purified!';
    } else {
      const done = ((state.evolveProgress || {})[inc.beastType] || 0) + 1;
      if (label) label.innerText = inc.isInfected ? 'Cured!' : done >= EVOLVE_NEEDED ? 'Evolved!' : `${done}/${EVOLVE_NEEDED}`;
    }
    if (ring) ring.style.strokeDashoffset = 0;

    // Glowing outline
    const pedestal = document.getElementById(`incubator-pedestal${suffix}`);
    if (pedestal) pedestal.classList.add('hovering-compatible');

    if (audio) audio.playUnlock('RARE');
    saveGame();
  } else {
    if (slotNum === 2) {
      if (label) label.innerText = `Purifying: ${Math.ceil(inc.timer)}s`;
    } else {
      if (label) label.innerText = inc.isInfected ? `Curing: ${Math.ceil(inc.timer)}s` : `${Math.ceil(inc.timer)}s`;
    }
    const offset = 263.89 - (inc.timer / inc.maxTime) * 263.89;
    if (ring) ring.style.strokeDashoffset = offset;
  }
}

// Retrieves the cured/evolved beast from the pedestal
// 1.3: a released beast appears just above its incubator, wherever the camera is in the bigger world.
function incubatorReleaseSpot(slotNum) {
  const ped = document.getElementById(['incubator-pedestal', 'incubator-pedestal-2', 'incubator-pedestal-3'][slotNum]);
  if (!ped) return WORLD.viewPct(50, 60);
  const r = ped.getBoundingClientRect();
  return WORLD.viewPct(((r.left + r.width / 2) / window.innerWidth) * 100 - 6, ((r.top - 70) / window.innerHeight) * 100);
}

function retrieveBeastFromIncubatorSlot(slotNum) {
  const inc = state.incubators[slotNum];
  if (!inc || !inc.active || !inc.complete) return;

  let suffix = '';
  if (slotNum === 1) suffix = '-2';
  if (slotNum === 2) suffix = '-3';

  if (slotNum === 2) {
    // Gamma purification outcome (10% random T14/T15 friendly, 90% evolved enemy)
    const isSuccess = Math.random() < 0.10;
    let resultType = '';
    
    const currentSys = state.currentSolarSystem || 'prime';
    const baseBossType = currentSys === 'low_gravity' ? 'void_parasite' : 'shadow_fiend';
    
    if (isSuccess) {
      const highTierKeys = Object.keys(BEAST_TEMPLATES).filter(key => {
        const t = BEAST_TEMPLATES[key];
        const tSys = t.system || 'prime';
        return (t.tier === 14 || t.tier === 15) && !isBossBeast(key) && tSys === currentSys;
      });
      resultType = highTierKeys.length > 0 ? highTierKeys[Math.floor(Math.random() * highTierKeys.length)] : (currentSys === 'prime' ? 'ifrit' : 'gravity_lord');
      
      const spot = incubatorReleaseSpot(slotNum);
      spawnBeastOnField(resultType, spot.x, spot.y, false, false);
      if (audio) audio.playCrateOpen();
      
      spawnToastNotification(
        '🌟 PURIFICATION!',
        `${BEAST_TEMPLATES[baseBossType].name} has been purified into a friendly <b>${BEAST_TEMPLATES[resultType].name}</b> (10% chance)!`,
        getBeastSVG(resultType, false, false)
      );
      checkDiscovery(resultType);
    } else {
      resultType = currentSys === 'low_gravity' ? 'void_parasite_evolved' : 'shadow_fiend_evolved';
      
      const spot = incubatorReleaseSpot(slotNum);
      spawnBeastOnField(resultType, spot.x, spot.y, false, false);
      if (audio) audio.playCrateOpen();
      
      spawnToastNotification(
        '🚨 CONTAINMENT BREACH!',
        `Purification failed! The ${BEAST_TEMPLATES[baseBossType].name} has mutated into an <b>${BEAST_TEMPLATES[resultType].name}</b>!`,
        getBeastSVG(resultType, false, false)
      );
    }
  } else {
    const spot = incubatorReleaseSpot(slotNum);
    if (inc.isInfected) {
      // Cured: back as it was, healthy.
      spawnBeastOnField(inc.beastType, spot.x, spot.y, inc.evolvedState, false);
      mergeStats().cures++;
      if (audio) audio.playCrateOpen();
    } else {
      // 1.4: one more towards its species' evolved form; at the hundredth, an evolved one comes out.
      const p = state.evolveProgress || (state.evolveProgress = {});
      p[inc.beastType] = (p[inc.beastType] || 0) + 1;
      const name = (BEAST_TEMPLATES[inc.beastType] || {}).name || 'Beast';
      if (p[inc.beastType] >= EVOLVE_NEEDED) {
        p[inc.beastType] = 0;
        mergeStats().evolved++;
        if (typeof LIMITED !== 'undefined' && (BEAST_TEMPLATES[inc.beastType] || { tier: 0 }).tier > 5) LIMITED.note('evolve6');
        spawnBeastOnField(inc.beastType, spot.x, spot.y, true, false);
        if (!state.unlockedEvolved.includes(inc.beastType)) state.unlockedEvolved.push(inc.beastType);
        spawnToastNotification('🧬 EVOLVED!', `${EVOLVE_NEEDED} incubations: an evolved <b>${name}</b>!`, getBeastSVG(inc.beastType, true, false));
        if (audio) audio.playUnlock('ULTRA_RARE');
      } else {
        spawnToastNotification('🧬 Evolution', `${name}: ${p[inc.beastType]} of ${EVOLVE_NEEDED}`, getBeastSVG(inc.beastType, false, false));
        if (audio) audio.playCrateOpen();
      }
    }
  }

  // Clear slots
  state.incubators[slotNum] = {
    active: false,
    beastType: null,
    timer: 0,
    maxTime: 15,
    complete: false,
    isInfected: false,
    evolvedState: false
  };

  const renderSlot = document.getElementById(`incubator-slot-render${suffix}`);
  if (renderSlot) renderSlot.innerHTML = '';
  const progressOverlay = document.getElementById(`incubator-progress-overlay${suffix}`);
  if (progressOverlay) progressOverlay.style.display = 'none';
  const pedestal = document.getElementById(`incubator-pedestal${suffix}`);
  if (pedestal) pedestal.classList.remove('hovering-compatible');

  saveGame();
  renderBeastopedia();
  renderShop();
  renderSanctuary();
  checkMergeAchievements();
}

// --- SHOP & UPGRADES UI ---

function renderShop() {
  const beastList = document.getElementById('shop-beast-list');
  beastList.innerHTML = '';

  const titleEl = document.querySelector('#content-shop .shop-section-title');
  if (titleEl) {
    titleEl.innerHTML = state.inBeastHub ? 'Hub Spawner' : `Mystic Beasts <span style="color:#ffd43b; font-size:13px; margin-left:8px; font-weight:normal;">(Balance: ${formatNumber(state.essence)} Essence)</span>`;
  }

  if (state.inBeastHub) {
    // Render Hub Spawner list of unlocked beasts
    const unlockedTemplates = Object.values(BEAST_TEMPLATES).filter(b => {
      return b.id !== 'shadow_fiend' && b.id !== 'shadow_fiend_evolved' &&
             b.id !== 'void_parasite' && b.id !== 'void_parasite_evolved' &&
             state.unlockedBeasts.includes(b.id);
    });

    unlockedTemplates.sort((a, b) => a.tier - b.tier || a.rarity.localeCompare(b.rarity));

    unlockedTemplates.forEach(template => {
      const card = document.createElement('div');
      card.className = 'shop-card';
      
      card.innerHTML = `
        <div class="shop-card-icon" style="width: 50px; height: 50px;">
          ${getBeastSVG(template.id, false, false)}
        </div>
        <div class="shop-card-info" style="display:flex; flex-direction:column; gap:2px; flex:1;">
          <div class="shop-card-name">${template.name}</div>
          <div class="shop-card-desc">Tier ${template.tier} | ${template.rarity}</div>
          <div class="shop-card-meta" style="color: #a8e6cf; font-size:11px; font-weight:bold;">Showcase Spawner</div>
        </div>
        <button class="shop-buy-btn" data-id="${template.id}" style="background: linear-gradient(135deg, #1eff00, #00ced1); border: none; border-radius: 8px; color: white; padding: 6px 12px; font-weight: bold; cursor: pointer; font-size: 11px;">
          Spawn
        </button>
      `;
      beastList.appendChild(card);
    });

    const spawnButtons = beastList.querySelectorAll('.shop-buy-btn');
    spawnButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const isEvoUnlocked = state.unlockedEvolved.includes(id);
        if (isEvoUnlocked) {
          showSpawnChoiceDialog(id);
        } else {
          spawnBeastInHub(id, false);
        }
      });
    });

    const upgradesList = document.getElementById('shop-upgrades-list');
    if (upgradesList) {
      upgradesList.innerHTML = `<div style="padding: 20px; text-align: center; color: var(--color-text-dim); font-size: 13px; width: 100%; grid-column: span 2;">Upgrades are disabled inside the Beast Hub.</div>`;
    }
    return;
  }

  const maxAllowedTier = getMaxAllowedTier();
  const currentSys = state.currentSolarSystem || 'prime';

  // 1.5: the comet sells no beasts, only eggs, and only for shards (Sam, 24 Nov: eggs for essence
  // came too easily and made shards pointless; essence buys the comet's prestige, and since 1.6 its
  // upgrades cost shards too).
  // 1.7 (Sam, 3 Dec: tapped again and again, the egg button took the shards but past the field's
  // limit no egg came): a bought egg goes into the comet's egg bank and falls as soon as there is room,
  // so none is lost and there is no limit. And a Tier 10 egg, for 5,000 shards.
  // 1.7: the Land of the Giants sells giant eggs the same way, for more shards.
  const shopEgg = isEggSys(currentSys) && typeof COMET !== 'undefined' ? eggMod(currentSys) : null;
  if (shopEgg) {
    const waiting = (n) => (n > 0 ? ` · <b>${n}</b> waiting to fall` : '');
    const giantShop = currentSys === 'giants';
    for (const [name, desc, icon, price, bank] of giantShop ? [
      ['Giant Egg', 'Hatches a giant: Super Rare to, very rarely, Cosmic.', shopEgg.eggSvg(), shopEgg.SHARDS_PER_EGG, shopEgg.KEYS.bank],
      ['Tier 10 Giant Egg', 'Hatches a Tier 10 giant, as rare as any giant egg\'s.', shopEgg.egg10Svg(), shopEgg.SHARDS_PER_EGG10, shopEgg.KEYS.bank10],
    ] : [
      ['Comet Egg', 'Hatches a comet beast: Super Rare to, very rarely, Cosmic.', COMET.eggSvg(), COMET.SHARDS_PER_EGG, 'cometEggBank'],
      ['Tier 10 Comet Egg', 'Hatches a Tier 10 comet beast, as rare as any comet egg\'s.', COMET.egg10Svg(), COMET.SHARDS_PER_EGG10, 'cometEggBank10'],
    ]) {
      const card = document.createElement('div');
      card.className = 'shop-card comet-egg-card';
      card.innerHTML = `<div class="shop-card-icon" style="width:54px;height:54px">${icon}</div><div class="shop-card-info"><div class="shop-card-name">${name}</div><div class="shop-card-desc">${desc}</div><div class="shop-card-meta">${COMET.shardSvg()}<span>You have ${formatNumber(state.cometShards || 0)} shards${waiting(state[bank] || 0)}</span></div></div><button class="shop-buy-btn" data-cost="${price}" data-shards="1" ${(state.cometShards || 0) >= price ? '' : 'disabled'}>${COMET.shardSvg()} ${formatNumber(price)}</button>`;
      onTap(card.querySelector('button'), () => {
        if ((state.cometShards || 0) < price) return;
        state.cometShards -= price;
        state[bank] = (state[bank] || 0) + 1;
        dropBankedEggs();
        if (audio) audio.playClick();
        saveGame(); renderShop(); updateHUD();
      });
      beastList.appendChild(card);
    }
  }

  // 1.7 (Sam, 3 Dec): Rumblebelly, the Godly giant, for 100,000 shards, as soon as the comet is found.
  if (typeof GIANTS !== 'undefined') {
    const gc = GIANTS.shopCard(() => { if (audio) audio.playClick(); saveGame(); renderShop(); updateHUD(); });
    if (gc) beastList.insertBefore(gc, beastList.firstChild);
  }

  const purchaseableTemplates = Object.values(BEAST_TEMPLATES).filter(b => {
    const bSys = b.system || 'prime';
    return b.tier <= maxAllowedTier && 
           b.rarity === 'COMMON' && 
           bSys === currentSys &&
           state.unlockedBeasts.includes(b.id);
  });

  purchaseableTemplates.sort((a, b) => a.tier - b.tier);

  purchaseableTemplates.forEach(template => {
    const buyCount = state.shopPurchases[template.id] || 0;
    const cost = Math.round(template.cost * Math.pow(1.18, buyCount));
    
    const card = document.createElement('div');
    card.className = 'shop-card';
    
    card.innerHTML = `
      <div class="shop-card-icon" style="width: 50px; height: 50px;">
        ${getBeastSVG(template.id, false, false)}
      </div>
      <div class="shop-card-info">
        <div class="shop-card-name">${template.name}</div>
        <div class="shop-card-desc">Tier ${template.tier} | Base +${template.baseCps}/s</div>
        <div class="shop-card-meta">
          <svg viewBox="0 0 24 24" style="width:12px;height:12px;fill:#ffa800"><polygon points="12,2 22,8.5 22,15.5 12,22 2,15.5 2,8.5"/></svg>
          Cost: ${formatNumber(cost)}
        </div>
      </div>
      <button class="shop-buy-btn" data-id="${template.id}" data-cost="${cost}" ${state.essence < cost ? 'disabled' : ''}>
        Buy
      </button>
    `;
    beastList.appendChild(card);
  });

  // (1.5, Sam 25 Nov: a delay before a bought beast came, as there was with upgrades: a tap now counts
  // as the finger lifts. Only beast buttons: the comet's egg buttons have their own.)
  const buyButtons = beastList.querySelectorAll('.shop-buy-btn[data-id]');
  buyButtons.forEach(btn => {
    onTap(btn, () => {
      const id = btn.getAttribute('data-id');
      const cost = parseFloat(btn.getAttribute('data-cost'));
      buyBeastFromShop(id, cost);
    });
  });

  renderUpgrades();
}

/**
 * 1.4/1.5: a tap that counts the moment the finger lifts (the browser's click comes late on a
 * phone, and a quick second tap was taken as a double tap and lost). A finger that moved is a
 * scroll. The click that follows is ignored; a click on its own (a mouse) still works.
 */
function onTap(btn, act) {
  let down = null, tapped = 0;
  btn.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  btn.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10 || btn.disabled) { down = null; return; }
    down = null;
    tapped = performance.now();
    act();
  });
  btn.addEventListener('click', () => { if (performance.now() - tapped < 600) return; act(); });
}

function buyBeastFromShop(beastId, cost) {
  const maxCap = UPGRADE_CONFIGS.meadowCapacity.getValue(state.upgrades.meadowCapacity);
  if (state.beastsOnField.length >= maxCap) {
    showWarning("Meadow Full", "Meadow is full! Clear some space by merging beasts first.");
    return;
  }

  if (state.essence >= cost) {
    state.essence -= cost;
    state.shopPurchases[beastId] = (state.shopPurchases[beastId] || 0) + 1;
    
    const buyAt = WORLD.viewPct(25 + Math.random() * 40, 30 + Math.random() * 25);
    const x = buyAt.x;
    const y = buyAt.y;

    spawnBeastOnField(beastId, x, y, false, false);
    if (audio) audio.playCrateOpen();

    saveGame();
    updateHUD();
    
    // Instead of rebuilding the entire Shop DOM (which causes lag and interrupts spam clicks),
    // we update the cost value and label in-place for the clicked item.
    const template = BEAST_TEMPLATES[beastId];
    const buyCount = state.shopPurchases[beastId] || 0;
    const newCost = Math.round(template.cost * Math.pow(1.18, buyCount));
    
    const btn = document.querySelector(`.shop-buy-btn[data-id="${beastId}"]`);
    if (btn) {
      btn.setAttribute('data-cost', newCost);
      const cardInfo = btn.previousElementSibling;
      if (cardInfo) {
        const meta = cardInfo.querySelector('.shop-card-meta');
        if (meta) {
          meta.innerHTML = `<svg viewBox="0 0 24 24" style="width:12px;height:12px;fill:#ffa800"><polygon points="12,2 22,8.5 22,15.5 12,22 2,15.5 2,8.5"/></svg> Cost: ${formatNumber(newCost)}`;
        }
      }
    }
    
    // Instantly update the disabled status of all buy buttons based on current essence
    document.querySelectorAll('.shop-buy-btn[data-id]').forEach(b => {
      const bCost = parseFloat(b.getAttribute('data-cost'));
      b.disabled = state.essence < bCost;
    });

    document.querySelectorAll('.shop-buy-btn[data-upgrade]').forEach(b => {
      b.disabled = !canAffordBtn(b);
    });

    document.querySelectorAll('.shop-buy-btn[data-buy-inc]').forEach(b => {
      const bCost = parseFloat(b.getAttribute('data-cost'));
      b.disabled = state.essence < bCost;
    });
  }
}

function renderUpgrades() {
  const upgradesList = document.getElementById('shop-upgrades-list');
  upgradesList.innerHTML = '';

  const noIncubators = isEggSys(state.currentSolarSystem);
  // 1. Add Incubator 1 buy card (if locked)
  if (!state.unlockedIncubators[0] && !noIncubators) {
    const card = document.createElement('div');
    card.className = 'shop-card';
    card.innerHTML = `
      <div class="shop-card-info" style="margin-left: 5px;">
        <div class="shop-card-name" style="color:#ffd700">Unlock Incubator Alpha</div>
        <div class="shop-card-desc">Unlocks the bottom-left pedestal to evolve healthy beasts or cure infected ones.</div>
        <div class="shop-card-meta">
          <svg viewBox="0 0 24 24" style="width:12px;height:12px;fill:#ffa800"><polygon points="12,2 22,8.5 22,15.5 12,22 2,15.5 2,8.5"/></svg>
          Cost: 100K
        </div>
      </div>
      <button class="shop-buy-btn" data-buy-inc="0" data-cost="100000" ${state.essence < 100000 ? 'disabled' : ''}>
        Unlock
      </button>
    `;
    upgradesList.appendChild(card);
  }

  // 2. Add Incubator 2 buy card (Prestige 3+ and Alpha unlocked and Beta locked)
  if (state.prestigeLevel >= 3 && state.unlockedIncubators[0] && !state.unlockedIncubators[1] && !noIncubators) {
    const card = document.createElement('div');
    card.className = 'shop-card';
    card.innerHTML = `
      <div class="shop-card-info" style="margin-left: 5px;">
        <div class="shop-card-name" style="color:#a800ff">Unlock Incubator Beta</div>
        <div class="shop-card-desc">Unlocks the bottom-right pedestal. Essential for managing double curing outbreaks!</div>
        <div class="shop-card-meta">
          <svg viewBox="0 0 24 24" style="width:12px;height:12px;fill:#ffa800"><polygon points="12,2 22,8.5 22,15.5 12,22 2,15.5 2,8.5"/></svg>
          Cost: 50M
        </div>
      </div>
      <button class="shop-buy-btn" data-buy-inc="1" data-cost="50000000" ${state.essence < 50000000 ? 'disabled' : ''}>
        Unlock
      </button>
    `;
    upgradesList.appendChild(card);
  }

  // 3. Add Incubator 3 buy card (Prestige 5+ and Beta unlocked and Gamma locked)
  if (state.prestigeLevel >= 5 && state.unlockedIncubators[1] && !state.unlockedIncubators[2] && !noIncubators) {
    const card = document.createElement('div');
    card.className = 'shop-card';
    card.innerHTML = `
      <div class="shop-card-info" style="margin-left: 5px;">
        <div class="shop-card-name" style="color:#ff3333">Unlock Incubator Gamma</div>
        <div class="shop-card-desc">Unlocks the Containment Chamber to purify corrupted Shadow Fiends. Cycle: 15s.</div>
        <div class="shop-card-meta">
          <svg viewBox="0 0 24 24" style="width:12px;height:12px;fill:#ffa800"><polygon points="12,2 22,8.5 22,15.5 12,22 2,15.5 2,8.5"/></svg>
          Cost: 10B
        </div>
      </div>
      <button class="shop-buy-btn" data-buy-inc="2" data-cost="10000000000" ${state.essence < 10000000000 ? 'disabled' : ''}>
        Unlock
      </button>
    `;
    upgradesList.appendChild(card);
  }

  // 1.6: on the comet, the shards you hold, since its upgrades cost them.
  if (isEggSys(state.currentSolarSystem) && typeof COMET !== 'undefined') {
    const wallet = document.createElement('div');
    wallet.className = 'comet-shard-wallet';
    const whose = state.currentSolarSystem === 'giants' ? ['The giants\' upgrades', 'their land ascends'] : ['The comet\'s upgrades', 'the comet ascends'];
    wallet.innerHTML = `${COMET.shardSvg()}<span>You have <b>${formatNumber(state.cometShards || 0)}</b> comet shards. ${whose[0]} cost shards, and they stay when ${whose[1]}.</span>`;
    upgradesList.appendChild(wallet);
  }

  // Add normal upgrades
  Object.entries(UPGRADE_CONFIGS).filter(([id]) => upgradeOffered(id)).forEach(([upgradeId, config0]) => {
    const words = isEggSys(state.currentSolarSystem) && COMET_UPGRADE_WORDS[upgradeId];
    const config = words ? { ...config0, name: words[0], desc: words[1] } : config0;
    const currentLvl = state.upgrades[upgradeId] || 0;
    const isMax = currentLvl >= config.maxLevel;
    const shards = shardPriced(upgradeId);
    const cost = upgradeCost(upgradeId, currentLvl);
    const money = shards ? COMET.shardSvg() : '<svg viewBox="0 0 24 24" style="width:12px;height:12px;fill:#ffa800"><polygon points="12,2 22,8.5 22,15.5 12,22 2,15.5 2,8.5"/></svg>';
    
    const card = document.createElement('div');
    card.className = 'shop-card';
    
    card.innerHTML = `
      <div class="shop-card-info" style="margin-left: 5px;">
        <div class="shop-card-name">${config.name} (${isMax ? 'MAX' : 'Lvl ' + currentLvl})</div>
        <div class="shop-card-desc" style="font-size:11px">${config.desc}</div>
        ${!isMax ? `
        <div class="shop-card-meta">
          ${money}
          Upgrade: ${formatNumber(cost)}${shards ? ' shards' : ''}
        </div>` : '<div class="shop-card-meta" style="color:#4ebc5b">Maximum Level Reached</div>'}
      </div>
      ${!isMax ? `
      <button class="shop-buy-btn" data-upgrade="${upgradeId}" data-cost="${cost}" ${shards ? 'data-shards="1"' : ''} ${(shards ? state.cometShards || 0 : state.essence) < cost ? 'disabled' : ''}>
        Level Up
      </button>` : ''}
    `;
    upgradesList.appendChild(card);
  });

  // Re-bind click listeners
  const buyUpgradesButtons = upgradesList.querySelectorAll('.shop-buy-btn');
  buyUpgradesButtons.forEach(btn => {
    // 1.4: a tap counts the moment the finger lifts (a quick second tap was taken as part of a
    // double tap and lost). A finger that moved is a scroll, not a tap. The click that follows is
    // ignored; a click on its own (a mouse, a keyboard) still works.
    let down = null, tapped = 0;
    btn.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
    btn.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10 || btn.disabled) { down = null; return; }
      down = null;
      tapped = performance.now();
      act();
    });
    btn.addEventListener('click', () => { if (performance.now() - tapped < 600) return; act(); });
    const act = () => {
      const upgradeId = btn.getAttribute('data-upgrade');
      const incSlot = btn.getAttribute('data-buy-inc');
      const cost = parseFloat(btn.getAttribute('data-cost'));
      
      if (incSlot !== null) {
        if (incSlot === '0') buyIncubatorAlphaFromPedestal();
        else if (incSlot === '1') buyIncubatorBetaFromPedestal();
        else if (incSlot === '2') buyIncubatorGammaFromPedestal();
      } else {
        buyUpgrade(upgradeId);
      }
    };
  });
}

function buyUpgrade(upgradeId) {
  const config = UPGRADE_CONFIGS[upgradeId];
  if (!config || (state.upgrades[upgradeId] || 0) >= config.maxLevel) return;
  // (1.6: the price is worked out here, in shards on the comet, rather than read off the button.)
  const shards = shardPriced(upgradeId);
  const cost = upgradeCost(upgradeId, state.upgrades[upgradeId] || 0);
  if ((shards ? state.cometShards || 0 : state.essence) < cost) return;
  if (shards) state.cometShards -= cost; else state.essence -= cost;
  state.upgrades[upgradeId] = (state.upgrades[upgradeId] || 0) + 1;
  if (audio) audio.playUnlock('COMMON');
  // 1.4: the card is updated where it is, so tap after tap all land on the same button (Sam: there
  // was a delay of about a second before the next tap counted, from the whole shop being rebuilt).
  const lvl = state.upgrades[upgradeId];
  const btn = document.querySelector(`.shop-buy-btn[data-upgrade="${upgradeId}"]`);
  if (btn && lvl < config.maxLevel) {
    const next = upgradeCost(upgradeId, lvl);
    btn.setAttribute('data-cost', next);
    const card = btn.closest('.shop-card');
    const name = card && card.querySelector('.shop-card-name');
    if (name) name.textContent = `${config.name} (Lvl ${lvl})`;
    const meta = card && card.querySelector('.shop-card-meta');
    if (meta && meta.lastChild) meta.lastChild.textContent = ` Upgrade: ${formatNumber(next)}${shards ? ' shards' : ''} `;
    const wallet = document.querySelector('.comet-shard-wallet b');
    if (wallet) wallet.textContent = formatNumber(state.cometShards || 0);
  } else {
    renderUpgrades();
  }
  document.querySelectorAll('.shop-buy-btn[data-cost]').forEach((b) => { b.disabled = !canAffordBtn(b); });
  updateHUD();
  clearTimeout(buyUpgrade.saveT);
  buyUpgrade.saveT = setTimeout(saveGame, 400);
}

// --- BEASTOPEDIA TAB ---

/** 1.4: a species' road to its evolved form, under its card in the Beastopedia. */
function evolveBadge(id) {
  if (isBossBeast(id) || isRelic(id)) return '';
  const n = (state.evolveProgress || {})[id] || 0;
  const got = (state.unlockedEvolved || []).includes(id);
  return `<div class="evolve-badge ${got ? 'got' : ''}"><i style="width:${(n / EVOLVE_NEEDED) * 100}%"></i><span>${got ? '✦ ' : ''}${n}/${EVOLVE_NEEDED}</span></div>`;
}

/** 1.7 (Sam, 5 Dec): every beast the Beastopedia lists, section by section, found and in all. The giants
 *  and the comet count once a species (at any tier), as their own sections do. `core` leaves out the
 *  giants and the limited beasts (the collection achievements in battle.js use it). */
function beastCollection() {
  const own = new Set(state.unlockedBeasts || []);
  const boss = ['shadow_fiend', 'shadow_fiend_evolved', 'void_parasite', 'void_parasite_evolved'];
  const tpl = Object.values(BEAST_TEMPLATES).filter((b) => !boss.includes(b.id));
  const of = (list, got) => ({ found: list.filter(got).length, total: list.length });
  const mine = (b) => own.has(b.id);
  const parts = {
    prime: of(tpl.filter((b) => (b.system || 'prime') === 'prime'), mine),
    lowGravity: of(tpl.filter((b) => b.system === 'low_gravity'), mine),
    relics: of(tpl.filter((b) => b.relic && !b.limited), mine),
  };
  if (typeof LIMITED !== 'undefined') parts.limited = LIMITED.count();
  if (typeof STARBORN !== 'undefined') parts.starborn = of(STARBORN.ORDER, STARBORN.won);
  if (typeof GIANTS !== 'undefined') parts.giants = GIANTS.count();
  if (typeof COMET !== 'undefined') parts.comet = of(COMET.SPECIES, (s) => { for (let t = 1; t <= 20; t++) if (own.has(COMET.idOf(s.id, t))) return true; return false; });
  if (typeof BATTLE !== 'undefined' && BATTLE.legendCount) parts.legends = BATTLE.legendCount();
  if (typeof UNPARALLELED !== 'undefined') parts.unparalleled = UNPARALLELED.count();
  // (1.7: the seven beasts of the old tales, won in Challenge Dojo 1: tales.js. Not in `core`.)
  if (typeof TALES !== 'undefined') parts.tales = TALES.count();
  const sum = (keys) => keys.reduce((a, k) => ({ found: a.found + parts[k].found, total: a.total + parts[k].total }), { found: 0, total: 0 });
  const keys = Object.keys(parts);
  return { parts, ...sum(keys), core: sum(keys.filter((k) => k !== 'giants' && k !== 'limited' && k !== 'unparalleled' && k !== 'tales')) };
}

function renderBeastopedia() {
  updateBeastopediaProgressBar();
  const grid = document.getElementById('beastopedia-grid');
  grid.innerHTML = '';
  grid.style.display = 'flex';
  grid.style.flexDirection = 'column';
  grid.style.gap = '15px';

  // We will divide BEAST_TEMPLATES into two lists
  const allTemplates = Object.values(BEAST_TEMPLATES).filter(b => {
    return b.id !== 'shadow_fiend' && b.id !== 'shadow_fiend_evolved' && b.id !== 'void_parasite' && b.id !== 'void_parasite_evolved';
  });

  const primeTemplates = allTemplates.filter(b => (b.system || 'prime') === 'prime');
  const lgTemplates = allTemplates.filter(b => b.system === 'low_gravity');

  // Sort both lists: by tier, then by rarity, Common to Dark Matter (1.7, Sam 3 Dec: rarities in order;
  // before, rarity sorted by its name, which put Legendary and Godly before Rare).
  const RANK_OF = ['COMMON', 'RARE', 'SUPER_RARE', 'ULTRA_RARE', 'LEGENDARY', 'GODLY', 'DARK_MATTER', 'LIMITED', 'COSMIC', 'TRANSCENDENT'];
  const rankOf = (r) => { const i = RANK_OF.indexOf(r); return i < 0 ? 99 : i; };
  const byRank = (a, b) => a.tier - b.tier || rankOf(a.rarity) - rankOf(b.rarity);
  primeTemplates.sort(byRank);
  lgTemplates.sort(byRank);

  const primeUnlocked = primeTemplates.filter(b => state.unlockedBeasts.includes(b.id)).length;
  const lgUnlocked = lgTemplates.filter(b => state.unlockedBeasts.includes(b.id)).length;
  const totalUnlocked = primeUnlocked + lgUnlocked;
  const totalBeasts = primeTemplates.length + lgTemplates.length;

  // (1.7, Sam 5 Dec: every section counts at the top now, the giants, comet and legends too, not just
  // the two solar systems.)
  const all = beastCollection();
  document.getElementById('beastopedia-pct').innerText = `${all.found} / ${all.total} (${Math.round((all.found / Math.max(1, all.total)) * 100)}%)`;

  // Helper to create a section
  const createSection = (title, templatesList, unlockedCount) => {
    const sectionHeader = document.createElement('div');
    sectionHeader.style = 'margin: 15px 0 5px 0; padding: 10px 14px; background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; font-weight: bold; display: flex; justify-content: space-between; align-items: center; color: #fff; box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);';
    sectionHeader.innerHTML = `
      <div style="display:flex; align-items:center; gap:8px;">
        <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:${title === 'Prime Solar System' ? '#ffd700' : '#8a2be2'}; box-shadow: 0 0 8px ${title === 'Prime Solar System' ? '#ffd700' : '#8a2be2'};"></span>
        <span style="font-size: 14px; font-family: 'Outfit', sans-serif;">${title}</span>
      </div>
      <span style="font-size: 11px; color: var(--color-text-dim); background: rgba(255,255,255,0.07); padding: 2px 8px; border-radius: 20px; font-family: monospace;">${unlockedCount} / ${templatesList.length}</span>
    `;
    grid.appendChild(sectionHeader);

    const subGrid = document.createElement('div');
    subGrid.className = 'beastopedia-grid'; // Use the original grid css rules

    templatesList.forEach((template, index) => {
      const isUnlocked = state.unlockedBeasts.includes(template.id);
      const card = document.createElement('div');
      card.className = `beastopedia-card ${isUnlocked ? '' : 'locked'}`;
      card.setAttribute('data-id', template.id);
      if (isUnlocked && state.inBeastHub) {
        card.setAttribute('draggable', 'true');
        card.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData('text/plain', template.id);
          e.dataTransfer.effectAllowed = 'copy';
        });
      }
      
      const rarityInfo = RARITIES[template.rarity];
      const rarityColor = rarityInfo ? rarityInfo.color : '#b0c4de';
      const rarityName = rarityInfo ? rarityInfo.name : 'Common';
      
      card.innerHTML = `
        ${isUnlocked && ELEMENT_ICON[template.element] ? `<span class="pedia-elem" title="${ELEMENTS[template.element].name}">${ELEMENT_ICON[template.element]}</span>` : ''}
        <div class="beastopedia-card-num">
          <span>#${(index + 1).toString().padStart(2, '0')}</span>
          <span class="beastopedia-card-rarity rarity-${template.rarity.toLowerCase()}" style="${template.rarity !== 'DARK_MATTER' ? `color: ${rarityColor};` : ''} font-weight: bold; font-size: 8px; text-transform: uppercase; ${isUnlocked ? '' : 'opacity: 0.45;'}">
            ${rarityName}
          </span>
        </div>
        <div class="beastopedia-card-icon">
          ${isUnlocked ? getBeastSVG(template.id, false, false) : `
            <svg viewBox="0 0 100 100" style="width:50%;height:50%">
              <text x="50" y="65" font-size="50" font-weight="bold" fill="rgba(255,255,255,0.15)" text-anchor="middle">?</text>
            </svg>
          `}
        </div>
        <div class="beastopedia-card-name" style="font-size: 9px; margin-top: 4px; text-align: center;">${isUnlocked ? template.name : 'Unknown'}</div>
        ${isUnlocked ? evolveBadge(template.id) : ''}
      `;
      subGrid.appendChild(card);
    });

    grid.appendChild(subGrid);
  };

  createSection('Prime Solar System', primeTemplates, primeUnlocked);
  createSection('Low Gravity Solar System', lgTemplates, lgUnlocked);
  // 1.4: the Relics, won by merge achievements (Battle tab, Achievements, Merge).
  const relicTemplates = Object.values(BEAST_TEMPLATES).filter((b) => b.relic && !b.limited).sort((a, b) => rankOf(a.rarity) - rankOf(b.rarity));
  if (relicTemplates.length) createSection('Relics', relicTemplates, relicTemplates.filter((b) => state.unlockedBeasts.includes(b.id)).length);
  // 1.5: limited-time beasts, in silver (limited.js).
  if (typeof LIMITED !== 'undefined') LIMITED.beastopedia(grid);
  // 1.6: the Starborn, won in World 9 (starborn.js).
  if (typeof STARBORN !== 'undefined') STARBORN.beastopedia(grid);
  // 1.7: the Giants (giants.js), after the comet's section (battle.js moves both to the bottom).
  if (typeof GIANTS !== 'undefined') GIANTS.beastopedia(grid);
  // 1.7 (Sam, 8 Dec): the Unparalleled Beast, below everything (unparalleled.js).
  // (1.7: the beasts of the old tales, won in Challenge Dojo 1: tales.js.)
  if (typeof TALES !== 'undefined') TALES.beastopedia(grid);
  if (typeof UNPARALLELED !== 'undefined') UNPARALLELED.beastopedia(grid);
  // 1.5: the comet's fifteen species, always shown, at the very bottom (battle.js moves them below the
  // Folded Legends), so everyone can see the extreme beasts waiting later on (Sam, 24 Nov). Each at
  // the highest tier you have had; one not found yet is a shadow with only its rarity.
  if (typeof COMET !== 'undefined') {
    const best = (sp) => { for (let t = 20; t >= 1; t--) if (state.unlockedBeasts.includes(COMET.idOf(sp, t))) return t; return 0; };
    const found = COMET.SPECIES.filter((s) => best(s.id)).length;
    {
      const head = document.createElement('div');
      head.className = 'beastopedia-section-head comet-section-head';
      head.dataset.comet = '1';
      head.innerHTML = `<div><span class="comet-dot"></span><span>The Interstellar Comet</span></div><span class="comet-count">${found} / ${COMET.SPECIES.length}</span>`;
      grid.appendChild(head);
      if (!COMET.unlocked()) {
        const note = document.createElement('div');
        note.className = 'comet-section-note';
        note.dataset.comet = '1';
        note.textContent = 'The rarest beasts in the universe live on a comet that comes into view once both solar systems reach prestige 15. They hatch from eggs and battle in the Mutant Worlds.';
        grid.appendChild(note);
      }
      const sub = document.createElement('div');
      sub.dataset.comet = '1';
      sub.className = 'beastopedia-grid';
      COMET.SPECIES.forEach((s, i) => {
        const tier = best(s.id), id = COMET.idOf(s.id, Math.max(1, tier)), t = BEAST_TEMPLATES[id], r = RARITIES[s.rarity];
        const card = document.createElement('div');
        card.className = `beastopedia-card comet-card ${tier ? '' : 'locked'}`;
        card.setAttribute('data-id', id);
        card.innerHTML = `
          ${tier && t && ELEMENT_ICON[t.element] ? `<span class="pedia-elem" title="${ELEMENTS[t.element].name}">${ELEMENT_ICON[t.element]}</span>` : ''}
          <div class="beastopedia-card-num"><span>#${String(i + 1).padStart(2, '0')}</span><span class="beastopedia-card-rarity rarity-${s.rarity.toLowerCase()}" style="color:${r.color}; font-weight:bold; font-size:8px; text-transform:uppercase;">${rarityHtml(s.rarity)}</span></div>
          <div class="beastopedia-card-icon ${tier ? '' : 'comet-shadow'}">${getBeastSVG(id, false, false)}</div>
          <div class="beastopedia-card-name" style="font-size:9px; margin-top:4px; text-align:center;">${tier ? s.name : 'Unknown'}</div>
          ${tier ? `<div class="comet-card-tier">T${tier} · ${COMET.STAGE_WORD[t.comet.stage]}</div>` : ''}`;
        sub.appendChild(card);
      });
      grid.appendChild(sub);
    }
  }

  grid.querySelectorAll('.beastopedia-card:not(.locked)').forEach(card => {
    card.addEventListener('click', () => {
      const id = card.getAttribute('data-id');
      if (state.inBeastHub) {
        const isEvoUnlocked = state.unlockedEvolved.includes(id);
        if (isEvoUnlocked) {
          showSpawnChoiceDialog(id);
        } else {
          spawnBeastInHub(id, false);
        }
      } else {
        showBeastDetailsModal(id);
      }
    });
  });
}

function showBeastDetailsModal(beastId) {
  detailsBeastId = beastId;
  detailsStateEvolved = false;

  document.getElementById('details-toggle-base').classList.add('active');
  document.getElementById('details-toggle-evolved').classList.remove('active');

  updateDetailsModalContent();

  if (audio) audio.playClick();
  document.getElementById('details-modal').classList.add('active');
}

/**
 * 1.6 (Sam, 30 Nov): a comet beast's page shows its four life stages, each at the highest tier you
 * have of it (or the top of the stage, if you have not grown one yet), with its battle stats.
 * 1.7 (Sam, 6 Dec): a giant's page the same way (Little, Young, Grown and Colossal); a titan has one form.
 */
function updateCometStages(template) {
  let tabs = document.getElementById('details-stage-tabs');
  let stats = document.getElementById('details-beast-stats');
  const info = document.getElementById('details-beast-info');
  if (!tabs) {
    tabs = document.createElement('div');
    tabs.id = 'details-stage-tabs';
    tabs.className = 'details-stage-tabs';
    const row = document.querySelector('#details-modal .details-toggle-container');
    if (row) row.after(tabs);
  }
  if (!stats && info) { stats = document.createElement('div'); stats.id = 'details-beast-stats'; stats.className = 'details-beast-stats'; info.after(stats); }
  const comet = template.comet && template.comet.species && typeof COMET !== 'undefined';
  const giant = !comet && template.giant && template.giant.species && !template.giant.titan && typeof GIANTS !== 'undefined';
  tabs.style.display = comet || giant ? '' : 'none';
  if (stats) stats.style.display = comet || giant ? '' : 'none';
  if (!comet && !giant) return;
  const K = comet ? COMET : GIANTS, life = comet ? template.comet : template.giant, sp = life.species;
  const stages = [1, 2, 3, 4].map((st) => {
    let own = 0;
    for (let t = st * 5; t > (st - 1) * 5; t--) if (state.unlockedBeasts.includes(K.idOf(sp, t))) { own = t; break; }
    return { st, tier: own || st * 5, own: !!own };
  });
  tabs.innerHTML = stages.map((s) => `<button class="details-tab-btn stage-tab ${s.st === life.stage ? 'active' : ''} ${s.own ? '' : 'not-grown'}" data-tier="${s.tier}">${K.STAGE_WORD[s.st]}<small>T${s.tier}</small></button>`).join('');
  tabs.querySelectorAll('.stage-tab').forEach((b) => b.addEventListener('click', () => {
    detailsBeastId = K.idOf(sp, Number(b.dataset.tier));
    updateDetailsModalContent();
    if (audio) audio.playClick();
  }));
  if (stats) {
    const here = stages.find((x) => x.st === life.stage);
    stats.innerHTML = `<div class="details-stage-note">${here && here.own ? `Its battle stats are for Tier ${template.tier}, the highest you have of this stage.` : `Not grown yet, so its battle stats are for Tier ${template.tier}, the top of this stage.`}</div>`;
  }
}

function updateDetailsModalContent() {
  const template = BEAST_TEMPLATES[detailsBeastId];
  if (!template) return;

  const isEvoUnlocked = state.unlockedEvolved.includes(detailsBeastId);

  const evoBtn = document.getElementById('details-toggle-evolved');
  // (1.5: comet beasts grow by stages rather than evolving, so they have no evolved form.)
  evoBtn.style.display = template.comet || template.limited || template.giant ? 'none' : '';
  document.getElementById('details-toggle-base').style.display = template.comet || template.limited || template.giant ? 'none' : '';
  if (isEvoUnlocked) {
    evoBtn.innerText = 'Evolved Form';
    evoBtn.disabled = false;
    evoBtn.style.opacity = '1.0';
  } else {
    evoBtn.innerText = 'Evolved (Locked)';
    evoBtn.disabled = true;
    evoBtn.style.opacity = '0.4';
    if (detailsStateEvolved) {
      detailsStateEvolved = false;
      document.getElementById('details-toggle-base').classList.add('active');
      evoBtn.classList.remove('active');
    }
  }

  const rarityLabel = document.getElementById('details-beast-rarity');
  rarityLabel.innerHTML = `${rarityHtml(template.rarity)} ${detailsStateEvolved ? '(Evolved)' : ''}`;
  rarityLabel.className = `unlock-beast-rarity ${template.rarity.toLowerCase()}`;

  document.getElementById('details-beast-name').innerText = `${template.name}${detailsStateEvolved ? ' (Evolved)' : ''}`;
  // (Sam, 24 Nov: the rarity shines, not the name.)
  document.getElementById('details-beast-name').classList.remove('cosmic-name', 'limited-name');
  
  const elementLabel = ELEMENTS[template.element].name;
  const mult = detailsStateEvolved ? 3.0 : 1.0;
  const cpsText = formatNumber(template.baseCps * mult * (1.0 + state.prestigeLevel * 1.0));
  const merges = state.trophyCounts[detailsBeastId] || 0;
  
  document.getElementById('details-beast-info').innerText = 
    `Tier ${template.tier} | ${ELEMENT_ICON[template.element] || ''} ${elementLabel} Element | Produces +${cpsText}/s | Merged: ${merges} times`;

  document.getElementById('details-beast-lore').innerText = template.lore;
  // 1.4: how far this species is towards its evolved form.
  let evoLine = document.getElementById('details-beast-evolve');
  const lore = document.getElementById('details-beast-lore');
  if (!evoLine && lore) { evoLine = document.createElement('div'); evoLine.id = 'details-beast-evolve'; evoLine.className = 'details-evolve'; lore.after(evoLine); }
  if (evoLine) {
    // (Relics never go in an incubator, so they have no count.)
    const n = (state.evolveProgress || {})[detailsBeastId] || 0;
    const got = (state.unlockedEvolved || []).includes(detailsBeastId);
    evoLine.style.display = isBossBeast(detailsBeastId) || isRelic(detailsBeastId) ? 'none' : '';
    evoLine.textContent = `${got ? 'Evolved form found. ' : ''}Incubations towards the next evolved one: ${n} of ${EVOLVE_NEEDED}.`;
    // 1.5: a comet beast's stage, and what it does in World 7.
    if (template.comet && typeof COMET !== 'undefined') {
      const sp = COMET.BY_ID[template.comet.species], pa = COMET.PASSIVES[sp.passive], spc = COMET.SPECIALS[sp.special];
      evoLine.innerHTML = `<b>${COMET.STAGE_WORD[template.comet.stage]}</b>, stage ${template.comet.stage} of 4. Comet beasts battle in World 7 and beyond. `
        + `<b>${pa[0]}</b> (always): ${pa[1]} `
        + `<b>${spc[0]}</b> (${template.tier >= 10 ? 'its special' : 'its special from Tier 10'}): ${spc[1]} `
        + (template.tier < 20 ? `Two comet beasts of one tier fuse in a cocoon into the next tier.` : '');
    }
    // 1.7: a giant's stage (or that it is a titan), and what it does in battle.
    if (template.giant && typeof GIANTS !== 'undefined') {
      const g = template.giant, pas = GIANTS.passiveHtml(detailsBeastId);
      evoLine.style.display = '';
      // (1.7, Sam 8 Dec: Elyrion, the Unparalleled Beast.)
      evoLine.innerHTML = g.unique ? `<b>Unparalleled</b>, the only beast of its kind. It never merges and battles in every world. It is as big as a giant but fast, with four attacks on clocks of their own that strike ahead of it and out to its sides, and it has the best stats in the game by far.`
        : (g.titan ? `<b>Titan</b>, a giant of one form that never merges. ` : `<b>${GIANTS.STAGE_WORD[g.stage]}</b>, stage ${g.stage} of 4. `)
        + `Giants battle in World 7 and beyond. They are slow and huge, cost more mana than any other beast and take longer to recharge. `
        + (pas ? `${pas} ` : '')
        + (!g.titan && template.tier < 20 ? `Two giants of one tier fuse in a cocoon into the next tier.` : '');
    }
  }
  document.getElementById('details-beast-svg-container').innerHTML = getBeastSVG(detailsBeastId, detailsStateEvolved, false);
  updateCometStages(template);

  // Possible mutations/evolutions display
  let evosHtml = '';
  const currentSys = template.system || 'prime';
  const isSpecialRarity = ['COMMON', 'LEGENDARY', 'GODLY', 'DARK_MATTER'].includes(template.rarity) || isBossBeast(template.id);
  
  if (!isSpecialRarity) {
    // It's a rare/super_rare/ultra_rare mutation
    const commonBeast = Object.values(BEAST_TEMPLATES).find(t => 
      t.tier === template.tier && 
      t.rarity === 'COMMON' && 
      (t.system || 'prime') === currentSys
    );
    
    if (commonBeast && commonBeast.id !== template.id) {
      evosHtml = `
        <div style="margin-top: 15px; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 12px; text-align: left;">
          <div style="font-size: 11px; color: #ffd700; text-transform: uppercase; font-weight: bold; margin-bottom: 4px; letter-spacing: 0.5px; font-family: 'Outfit', sans-serif;">Merge Outcomes (Same Type):</div>
          <div style="font-size: 10px; color: #aaa; margin-bottom: 6px; font-family: 'Outfit', sans-serif;">When merged with another ${template.name}:</div>
          <div style="display: flex; flex-wrap: wrap; gap: 6px; font-family: 'Outfit', sans-serif; margin-bottom: 12px;">
            ${template.evolutions.map(evo => {
              const target = BEAST_TEMPLATES[evo.to];
              if (!target) return '';
              const isUnlocked = state.unlockedBeasts.includes(evo.to);
              const targetName = isUnlocked ? target.name : '???';
              const rarityInfo = RARITIES[target.rarity];
              const badgeColor = rarityInfo ? rarityInfo.color : '#fff';
              return `
                <span style="font-size: 10px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); padding: 3px 8px; border-radius: 6px; color: ${isUnlocked ? badgeColor : '#888'}; font-weight: bold;">
                  ${targetName} (${evo.weight}%)
                </span>
              `;
            }).join('')}
          </div>
          
          <div style="font-size: 11px; color: #ffd700; text-transform: uppercase; font-weight: bold; margin-bottom: 4px; letter-spacing: 0.5px; font-family: 'Outfit', sans-serif;">Merge Outcomes (Different Type):</div>
          <div style="font-size: 10px; color: #aaa; margin-bottom: 6px; font-family: 'Outfit', sans-serif;">When merged with any other Tier ${template.tier} beast (uses ${commonBeast.name} base):</div>
          <div style="display: flex; flex-wrap: wrap; gap: 6px; font-family: 'Outfit', sans-serif;">
            ${commonBeast.evolutions.map(evo => {
              const target = BEAST_TEMPLATES[evo.to];
              if (!target) return '';
              const isUnlocked = state.unlockedBeasts.includes(evo.to);
              const targetName = isUnlocked ? target.name : '???';
              const rarityInfo = RARITIES[target.rarity];
              const badgeColor = rarityInfo ? rarityInfo.color : '#fff';
              return `
                <span style="font-size: 10px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); padding: 3px 8px; border-radius: 6px; color: ${isUnlocked ? badgeColor : '#888'}; font-weight: bold;">
                  ${targetName} (${evo.weight}%)
                </span>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }
  }
  
  if (!evosHtml) {
    if (template.evolutions && template.evolutions.length > 0) {
      evosHtml = `
        <div style="margin-top: 15px; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 12px; text-align: left;">
          <div style="font-size: 11px; color: #ffd700; text-transform: uppercase; font-weight: bold; margin-bottom: 6px; letter-spacing: 0.5px; font-family: 'Outfit', sans-serif;">Possible Mutations:</div>
          <div style="display: flex; flex-wrap: wrap; gap: 6px; font-family: 'Outfit', sans-serif;">
            ${template.evolutions.map(evo => {
              const target = BEAST_TEMPLATES[evo.to];
              if (!target) return '';
              const isUnlocked = state.unlockedBeasts.includes(evo.to);
              const targetName = isUnlocked ? target.name : '???';
              const rarityInfo = RARITIES[target.rarity];
              const badgeColor = rarityInfo ? rarityInfo.color : '#fff';
              return `
                <span style="font-size: 10px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); padding: 3px 8px; border-radius: 6px; color: ${isUnlocked ? badgeColor : '#888'}; font-weight: bold;">
                  ${targetName} (${evo.weight}%)
                </span>
              `;
            }).join('')}
          </div>
        </div>
      `;
    } else {
      evosHtml = `
        <div style="margin-top: 15px; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 12px; text-align: left; font-size: 11px; color: #888; font-style: italic; font-family: 'Outfit', sans-serif;">
          This beast is at the apex of its evolution path.
        </div>
      `;
    }
  }

  let evoContainer = document.getElementById('details-beast-evolutions');
  if (!evoContainer) {
    evoContainer = document.createElement('div');
    evoContainer.id = 'details-beast-evolutions';
    const loreEl = document.getElementById('details-beast-lore');
    if (loreEl) {
      loreEl.parentNode.insertBefore(evoContainer, loreEl.nextSibling);
    }
  }
  evoContainer.innerHTML = evosHtml;
}

// --- SANCTUARY & TROPHY ROOMS ---

function renderSanctuary() {
  const slots = document.querySelectorAll('.sanctuary-slot-card');
  
  slots.forEach((slot, index) => {
    const beastId = state.sanctuaryBeasts[index];
    const iconContainer = slot.querySelector('.sanctuary-slot-icon');
    const emptyText = slot.querySelector('.sanctuary-slot-empty-text');
    
    if (beastId) {
      const template = BEAST_TEMPLATES[beastId];
      slot.classList.add('filled');
      emptyText.style.display = 'none';
      iconContainer.innerHTML = getBeastSVG(beastId, false, false);

      let buffDesc = getBeastPerkDescription(template);

      let nameLabel = slot.querySelector('.sanctuary-slot-name');
      if (!nameLabel) {
        nameLabel = document.createElement('div');
        nameLabel.className = 'sanctuary-slot-name';
        slot.appendChild(nameLabel);
      }
      nameLabel.innerText = template.name;

      let buffLabel = slot.querySelector('.sanctuary-slot-buff');
      if (!buffLabel) {
        buffLabel = document.createElement('div');
        buffLabel.className = 'sanctuary-slot-buff';
        slot.appendChild(buffLabel);
      }
      buffLabel.innerText = buffDesc;
    } else {
      slot.classList.remove('filled');
      emptyText.style.display = 'block';
      iconContainer.innerHTML = '';
      
      const name = slot.querySelector('.sanctuary-slot-name');
      if (name) name.remove();
      const buff = slot.querySelector('.sanctuary-slot-buff');
      if (buff) buff.remove();
    }
  });

  const trophyGrid = document.getElementById('trophy-collection-grid');
  trophyGrid.innerHTML = '';

  const systemFilter = document.getElementById('filter-solar-system')?.value || 'all';
  const rarityFilter = document.getElementById('filter-rarity')?.value || 'all';
  const tierFilter = document.getElementById('filter-tier')?.value || 'all';

  const rareTemplates = Object.values(BEAST_TEMPLATES).filter(b => b.rarity !== 'COMMON' && !b.relic && !b.comet && !b.giant);
  
  // Sort by Tier ascending (Tier 1 at top down to Tier 20)
  rareTemplates.sort((a, b) => a.tier - b.tier);

  let renderedCount = 0;
  rareTemplates.forEach(template => {
    const isUnlocked = state.unlockedBeasts.includes(template.id);
    if (!isUnlocked) return;

    // Apply filters
    const bSys = template.system || 'prime';
    if (systemFilter !== 'all' && bSys !== systemFilter) return;
    if (rarityFilter !== 'all' && template.rarity !== rarityFilter) return;
    if (tierFilter !== 'all' && String(template.tier) !== tierFilter) return;

    renderedCount++;
    const merges = state.trophyCounts[template.id] || 0;
    const card = document.createElement('div');
    card.className = 'trophy-card';
    
    card.innerHTML = `
      <div class="trophy-icon">
        ${getBeastSVG(template.id, false, false)}
      </div>
      <div class="trophy-name">${template.name}</div>
      <div class="trophy-rarity ${template.rarity.toLowerCase()}">${rarityHtml(template.rarity)}</div>
      <div class="trophy-stats">Collected: ${merges}</div>
    `;

    // Click handler to open perk detailed modal
    card.addEventListener('click', () => {
      showTrophyPerkModal(template.id);
    });

    trophyGrid.appendChild(card);
  });

  if (renderedCount === 0) {
    if (systemFilter === 'all' && rarityFilter === 'all' && tierFilter === 'all') {
      trophyGrid.innerHTML = `<div class="sanctuary-intro" style="grid-column: 1/-1; text-align: center; opacity: 0.5; margin-top:10px;">No rare trophies collected yet. Merge beasts to trigger mutations!</div>`;
    } else {
      trophyGrid.innerHTML = `<div class="sanctuary-intro" style="grid-column: 1/-1; text-align: center; opacity: 0.5; margin-top:10px;">No matching trophies found.</div>`;
    }
  }
}

// Shows a beautiful modal outlining the beast perk details
function showTrophyPerkModal(beastId) {
  if (audio) audio.playClick();
  const template = BEAST_TEMPLATES[beastId];
  if (!template) return;

  const merges = state.trophyCounts[beastId] || 0;
  const perkDesc = getBeastPerkDescription(template);
  const systemName = template.system === 'comet' ? 'The Interstellar Comet' : template.system === 'giants' ? 'The Land of the Giants' : template.system === 'low_gravity' ? 'Low Gravity Solar System' : 'Original Prime Solar System';

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay active';
  overlay.style.zIndex = '1005';
  overlay.style.backdropFilter = 'blur(8px)';
  
  let elementColor = '#ffd700';
  if (template.element === 'FIRE') elementColor = '#ff5f00';
  if (template.element === 'WATER') elementColor = '#00cdff';
  if (template.element === 'EARTH') elementColor = '#5cd65c';
  if (template.element === 'WIND') elementColor = '#a8e6cf';
  if (['COSMIC', 'VOID', 'DEITY'].includes(template.element)) elementColor = '#a800ff';
  if (template.element === 'LIGHT') elementColor = '#ffffff';

  overlay.innerHTML = `
    <div class="modal-content" style="max-width: 360px; border-color: ${elementColor}; padding: 25px; text-align: center; background: rgba(18, 14, 30, 0.95); box-shadow: 0 10px 30px rgba(0,0,0,0.8), inset 0 0 20px rgba(121,40,202,0.15); border-radius:20px;">
      <div class="modal-title" style="font-size: 24px; color: ${elementColor}; text-shadow: 0 0 10px rgba(121,40,202,0.5); margin-bottom: 5px; font-family:'Outfit', sans-serif;">${template.name}</div>
      <div style="font-size: 11px; color: #888; text-transform: uppercase; font-weight: bold; margin-bottom: 20px; letter-spacing: 1px; font-family:'Outfit', sans-serif;">${systemName}</div>
      
      <div style="width: 100px; height: 100px; margin: 0 auto 20px; filter: drop-shadow(0 4px 15px rgba(255,215,0,0.2));">
        ${getBeastSVG(template.id, false, false)}
      </div>

      <div style="display:flex; justify-content:center; gap: 8px; margin-bottom: 20px; font-family:'Outfit', sans-serif;">
        <span style="background: rgba(255,255,255,0.06); padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: bold; border: 1px solid rgba(255,255,255,0.1);">Tier ${template.tier}</span>
        <span class="trophy-rarity ${template.rarity.toLowerCase()}" style="padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: bold;">${rarityHtml(template.rarity)}</span>
        <span style="background: rgba(255,255,255,0.06); padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: bold; border: 1px solid rgba(255,255,255,0.1); color: ${elementColor};">${template.element}</span>
      </div>

      <div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 15px; margin-bottom: 25px; font-family:'Outfit', sans-serif;">
        <div style="font-size: 11px; color: #ffd700; text-transform: uppercase; font-weight: bold; letter-spacing: 0.5px; margin-bottom: 6px;">Active Sanctuary Perk</div>
        <div style="font-size: 14px; color: #fff; font-weight: 500; line-height: 1.4;">${perkDesc}</div>
        <div style="font-size: 10px; color: #888; margin-top: 8px; font-style: italic;">Perk active when this beast is placed in a Sanctuary slot. (Collected ${merges} times)</div>
      </div>

      <button class="modal-btn" style="width: 100%; padding: 12px; font-size: 14px; font-family:'Outfit', sans-serif;" id="perk-modal-close-btn">Close</button>
    </div>
  `;

  document.body.appendChild(overlay);

  overlay.querySelector('#perk-modal-close-btn').addEventListener('click', () => {
    if (audio) audio.playClick();
    overlay.remove();
  });
}

// Set up changes listeners for Sanctuary dropdown selects
function setupSanctuaryFilters() {
  const fs = document.getElementById('filter-solar-system');
  const fr = document.getElementById('filter-rarity');
  const ft = document.getElementById('filter-tier');

  if (fs) fs.addEventListener('change', () => renderSanctuary());
  if (fr) fr.addEventListener('change', () => renderSanctuary());
  if (ft) ft.addEventListener('change', () => renderSanctuary());
}

// --- PRESTIGE RESET LOGIC ---

function setupSettingsListeners() {
  setupTutorialListeners();
  const volRange = document.getElementById('volume-range');
  volRange.addEventListener('input', (e) => {
    if (audio) audio.setVolume(e.target.value);
  });

  const musicToggle = document.getElementById('toggle-music');
  musicToggle.addEventListener('change', (e) => {
    if (audio) audio.toggleMusic(e.target.checked);
  });

  const skipSongBtn = document.getElementById('skip-song-btn');
  if (skipSongBtn) {
    skipSongBtn.addEventListener('click', () => {
      if (audio) audio.skipToNextSong();
    });
  }

  const sfxToggle = document.getElementById('toggle-sfx');
  sfxToggle.addEventListener('change', (e) => {
    if (audio) audio.toggleSfx(e.target.checked);
  });

  const autoOpenToggle = document.getElementById('toggle-auto-open');
  if (autoOpenToggle) {
    autoOpenToggle.addEventListener('change', (e) => {
      state.autoOpenCrates = e.target.checked;
      saveGame();
    });
  }

  const autoDropsToggle = document.getElementById('toggle-auto-drops');
  if (autoDropsToggle) {
    autoDropsToggle.addEventListener('change', (e) => {
      state.autoCrateDrops = e.target.checked;
      saveGame();
      if (state.autoCrateDrops && !state.inBeastHub) {
        const maxCap = UPGRADE_CONFIGS.meadowCapacity.getValue(state.upgrades.meadowCapacity);
        while (crateQueue > 0 && fieldHasRoom() && cratesOnField() < MAX_FIELD_CRATES) {
          crateQueue--;
          spawnCrateOnField();
        }
        updateCrateQueueBadge();
        updateHUD();
      }
    });
  }

  const buyBoostBtn = document.getElementById('buy-boost-btn');
  if (buyBoostBtn) {
    buyBoostBtn.addEventListener('click', () => {
      triggerIosPurchase('boost_2x');
    });
  }

  const buyCratesBtn = document.getElementById('buy-crates-btn');
  if (buyCratesBtn) {
    buyCratesBtn.addEventListener('click', () => {
      triggerIosPurchase('crates_premium_3x');
    });
  }

  const prestigeBtn = document.getElementById('prestige-btn');
  prestigeBtn.addEventListener('click', () => {
    const target = getPrestigeTarget();
    if (state.essence >= target) {
      openPrestigeSelectorModal();
    }
  });
  const ascendLabel = document.getElementById('prestige-progress-pct');
  if (ascendLabel) {
    ascendLabel.addEventListener('click', (e) => {
      if (state.essence < getPrestigeTarget()) return;
      e.stopPropagation();
      if (audio) audio.playClick();
      openPrestigeSelectorModal();
    });
  }

  // 1.5: two warp buttons, each to the world it names (data-to).
  for (const wb of [document.getElementById('warp-btn'), document.getElementById('warp-btn-2'), document.getElementById('warp-btn-3')]) {
    if (wb) wb.addEventListener('click', () => warpToSolarSystem(wb.dataset.to || (state.currentSolarSystem === 'prime' ? 'low_gravity' : 'prime')));
  }

  document.getElementById('reset-btn').addEventListener('click', () => {
    // (1.5: the game's own popup; the browser's confirm box does not show in the Windows app.)
    askConfirm('Reset everything?', 'This deletes all progress, save data, unlocked beasts and upgrades for good. It cannot be undone.', 'Reset', () => {
      state.isResetting = true;
      localStorage.removeItem('mystic_beasts_evolution_save');
      location.reload();
    }, '#ff6a6a');
  });
}

function warpToSolarSystem(systemId) {
  if (state.currentSolarSystem === systemId) return;

  if (audio) audio.playClick();

  // (1.7: nothing unopened is lost by warping: eggs back to the bank, crates back to their queues.)
  putBackUnopened(unopenedOnField(true));
  if (isEggSys(state.currentSolarSystem)) crateQueue = 0;

  // 1. Serialize active environment progress to state.[primeSystem|lowGravitySystem]
  const savedBeasts = state.beastsOnField.map(b => ({
    type: b.type,
    x: b.x,
    y: b.y,
    evolved: b.evolved || false,
    infected: b.infected || false,
    deathTimer: b.deathTimer || 45.0
  }));

  const activeBranch = {
    essence: state.essence,
    prestigeLevel: state.prestigeLevel,
    shopPurchases: state.shopPurchases,
    unlockedIncubators: state.unlockedIncubators,
    upgrades: state.upgrades,
    incubators: state.incubators,
    beastsOnField: savedBeasts,
    // (1.5: crates waiting in the queue stay in their own world: Prime's must not come out as comet eggs.)
    crateQueue
  };

  state[SYSTEM_BRANCH[state.currentSolarSystem] || 'primeSystem'] = activeBranch;

  // 2. Set current system
  state.currentSolarSystem = systemId;
  if (systemId === 'comet' && !state.cometSystem) state.cometSystem = freshBranch('comet');
  if (systemId === 'giants' && !state.giantsSystem) state.giantsSystem = freshBranch('giants');

  // 3. Clear active field DOM and arrays
  state.beastsOnField.forEach(b => b.dom.remove());
  state.beastsOnField = [];
  document.querySelectorAll('.essence-crystal').forEach(c => c.remove());
  document.querySelectorAll('.crate-container').forEach(c => c.remove());
  document.querySelectorAll('.comet-cocoon').forEach(c => c.remove());
  if (particles) particles.clear();

  // 4. Load new system branch
  const newSys = branchOf(systemId);
  
  state.essence = newSys.essence;
  state.prestigeLevel = newSys.prestigeLevel;
  crateQueue = newSys.crateQueue || 0;
  if (typeof updateCrateQueueBadge === 'function') updateCrateQueueBadge();
  state.shopPurchases = newSys.shopPurchases;
  state.unlockedIncubators = newSys.unlockedIncubators;
  state.upgrades = newSys.upgrades;
  state.incubators = newSys.incubators;

  // 5. Restore active biomes and spawn active beasts
  applyBiomeBg(state.prestigeLevel);

  if (newSys.beastsOnField && newSys.beastsOnField.length > 0) {
    newSys.beastsOnField.forEach(b => {
      spawnBeastOnField(b.type, b.x, b.y, b.evolved, b.infected, b.deathTimer);
    });
  } else {
    // Default fallback spawn
    spawnBeastOnField(startBeastFor(systemId), 30, 50, false, false);
  }
  if (isEggSys(systemId)) { drawCocoons(); setTimeout(cometIntro, 600); }

  // 6. Update UI
  updateIncubatorsVisibility();
  restoreIncubatorSlotUI(0);
  restoreIncubatorSlotUI(1);
  restoreIncubatorSlotUI(2);
  updateTrashBinUI();
  updateBeastopediaProgressBar();
  
  // Re-render Shop & Beastopedia
  renderShop();
  renderBeastopedia();
  renderSanctuary();
  updateHUD();

  // 7. Transition Music sequence
  if (audio) {
    audio.transitionSolarSystemMusic(systemId);
  }

  saveGame();

  spawnToastNotification(
    "WARP SUCCESS",
    `Warped to <b>${SYSTEM_NAME[systemId]}</b>!`,
    getBeastSVG(startBeastFor(systemId), false, false)
  );
}

let selectedSanctuaryIds = [];

function openPrestigeSelectorModal() {
  // 1.6 (Sam, 1 Dec): the comet's prestige clears its meadow and cocoons and starts its essence again,
  // like any other; its upgrades (bought with shards) stay, and its eggs hatch higher after it.
  if (state.currentSolarSystem === 'giants' && typeof GIANT_LAND !== 'undefined') {
    if (atPrestigeMax() || state.essence < getPrestigeTarget()) return;
    const next = state.prestigeLevel + 1, G = GIANT_LAND;
    const more = G.cocoonSlotsAt(next) > G.cocoonSlotsAt(next - 1) ? `, and ${G.cocoonSlotsAt(next)} cocoons can grow at once` : '';
    askConfirm(`Giants' prestige ${next}`, `Ascend the Land of the Giants? Its essence starts again, and the giants on its meadow and in its cocoons are gone; it starts again with one little Mournroot. Every giant you have found stays yours for battles and in the Beastopedia, and the shop's upgrades and your shards stay too. After it, giant eggs hatch at higher tiers${more}.`, 'Ascend', cometAscend, '#ffb45a');
    return;
  }
  if (state.currentSolarSystem === 'comet') {
    if (atPrestigeMax() || state.essence < getPrestigeTarget()) return;
    const next = state.prestigeLevel + 1;
    const more = COMET.cocoonSlotsAt(next) > COMET.cocoonSlotsAt(next - 1) ? `, and ${COMET.cocoonSlotsAt(next)} cocoons can grow at once` : '';
    askConfirm(`Comet prestige ${next}`, `Ascend the comet? Its essence starts again, and the comet beasts on its meadow and in its cocoons are gone; it starts again with one hatchling. Every comet beast you have found stays yours for battles and in the Beastopedia, and the shop's upgrades and your shards stay too. After it, comet eggs hatch at higher tiers${more}.`, 'Ascend', cometAscend);
    return;
  }
  openPrestigeSelectorModal2();
}
/** An egg world's prestige (the comet's or the giants'), once agreed. */
function cometAscend() {
  // (As in any prestige, from the Beast Hub it goes back to the meadow first, so that it is the
  // meadow that is cleared and not the hub's showcase.)
  if (state.inBeastHub) toggleBeastHub(false);
  if (atPrestigeMax() || state.essence < getPrestigeTarget()) return;
  const em = eggMod();
  if (!em) return;
  const giants = em.SYS === 'giants';
  const slotsBefore = em.cocoonSlots();
  state.prestigeLevel++;
  state.essence = 0;
  // The meadow and its cocoons start again. Eggs still lying unopened go back to fall again (a golden
  // premium egg stays where it is, to be opened); the upgrades, bought with shards, stay.
  const eggs = document.querySelectorAll('#beast-playground .crate-container:not(.premium-egg)');
  const tens = [...eggs].filter((c) => c.dataset.tier10 === '1').length;
  state[em.KEYS.bank] = (state[em.KEYS.bank] || 0) + eggs.length - tens;
  state[em.KEYS.bank10] = (state[em.KEYS.bank10] || 0) + tens;
  eggs.forEach((c) => c.remove());
  state.beastsOnField.forEach((b) => { if (b.dom) b.dom.remove(); });
  state.beastsOnField = [];
  state[em.KEYS.cocoons] = [];
  document.querySelectorAll('.comet-cocoon, .essence-crystal').forEach((c) => c.remove());
  if (particles) particles.clear();
  state.lastTrashedBeast = null;
  updateTrashBinUI();
  spawnBeastOnField(startBeastFor(em.SYS), 40, 50, false, false);
  if (audio) audio.playPrestige();
  applyBiomeBg(state.prestigeLevel);
  saveGame(); renderShop(); updateHUD();
  const slots = em.cocoonSlots();
  spawnToastNotification(giants ? '⛰ The giants\' land ascends' : '☄ The comet ascends', `${giants ? 'Giants\' prestige' : 'Comet prestige'} ${state.prestigeLevel}: ${em.BIOMES[Math.min(state.prestigeLevel, em.BIOMES.length - 1)]}. Production x${state.prestigeLevel + 1}, and eggs hatch at higher tiers${slots > slotsBefore ? `, and ${slots} cocoons can grow at once` : ''}.`, getBeastSVG(giants ? 'mournroot_5' : 'nebula_jelly_5'));
}
function openPrestigeSelectorModal2() {
  const grid = document.getElementById('prestige-selector-grid');
  grid.innerHTML = '';
  selectedSanctuaryIds = [];

  if (state.beastsOnField.length === 0) {
    grid.innerHTML = `<div class="sanctuary-intro" style="color:#ff6b6b">You must have at least one beast on your field to ascend.</div>`;
  } else {
    const uniqueBeastTypes = [...new Set(state.beastsOnField.map(b => b.type))];

    uniqueBeastTypes.forEach(beastId => {
      const template = BEAST_TEMPLATES[beastId];
      const card = document.createElement('div');
      card.className = 'selector-card';
      card.setAttribute('data-id', beastId);
      
      card.innerHTML = `
        <div style="width: 50px; height: 50px;">
          ${getBeastSVG(beastId, false, false)}
        </div>
        <div class="selector-card-check">✓</div>
      `;
      grid.appendChild(card);
    });

    grid.querySelectorAll('.selector-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-id');
        toggleSanctuarySelector(card, id);
      });
    });
  }

  updatePrestigeConfirmBtn();

  if (audio) audio.playClick();
  document.getElementById('prestige-modal').classList.add('active');
}

function toggleSanctuarySelector(card, beastId) {
  const idx = selectedSanctuaryIds.indexOf(beastId);
  if (idx !== -1) {
    selectedSanctuaryIds.splice(idx, 1);
    card.classList.remove('selected');
  } else {
    if (selectedSanctuaryIds.length >= 3) {
      showWarning("Sanctuary Full", "You can only keep a maximum of 3 beasts in your Sanctuary!");
      return;
    }
    selectedSanctuaryIds.push(beastId);
    card.classList.add('selected');
  }

  const template = BEAST_TEMPLATES[beastId];
  if (template) {
    const infoDisplay = document.getElementById('prestige-beast-info-display');
    if (infoDisplay) {
      const rarityName = RARITIES[template.rarity].name;
      const rarityColor = RARITIES[template.rarity].color;
      const perkDesc = getBeastPerkDescription(template);
      infoDisplay.innerHTML = `
        <div style="font-weight: bold; font-size: 14px; color: ${rarityColor}; margin-bottom: 4px;">${template.name} (${rarityName})</div>
        <div style="color: #ffd43b; font-weight: 600;">Perk: ${perkDesc}</div>
      `;
    }
  }

  updatePrestigeConfirmBtn();
}

function updatePrestigeConfirmBtn() {
  const confirmBtn = document.getElementById('prestige-confirm-btn');
  const preview = document.getElementById('prestige-buff-preview');

  confirmBtn.disabled = selectedSanctuaryIds.length === 0;

  if (selectedSanctuaryIds.length === 0) {
    preview.innerText = "Select at least 1 beast to preserve in the Sanctuary";
    preview.style.color = '#ff6b6b';
  } else {
    let clickPower = 0;
    let crateSpeed = 0;
    let passiveCps = 0;
    let walkSpeed = 0;
    let rareLuck = 0;

    selectedSanctuaryIds.forEach(id => {
      const template = BEAST_TEMPLATES[id];
      if (template) {
        if (template.element === 'FIRE') clickPower += 25;
        else if (template.element === 'WATER') crateSpeed += 25;
        else if (template.element === 'EARTH') passiveCps += 25;
        else if (template.element === 'WIND') walkSpeed += 25;
        else if (['COSMIC', 'VOID', 'DEITY'].includes(template.element)) {
          rareLuck += 10;
          passiveCps += 15;
        }
      }
    });

    let buffStrings = [];
    if (clickPower > 0) buffStrings.push(`+${clickPower}% click yield`);
    if (crateSpeed > 0) buffStrings.push(`+${crateSpeed}% crate speed`);
    if (passiveCps > 0) buffStrings.push(`+${passiveCps}% passive CPS`);
    if (walkSpeed > 0) buffStrings.push(`+${walkSpeed}% walk speed`);
    if (rareLuck > 0) buffStrings.push(`+${rareLuck}% rare mutation luck`);

    preview.innerText = `Preserved Buffs: ${buffStrings.join(', ')}`;
    preview.style.color = '#4ebc5b';
  }
}

function executePrestigeAscent() {
  // 1.4: from the Beast Hub, back to the field first, so the prestige clears the field and the hub
  // keeps its showcase. Prestiging in the hub cleared the showcase instead and left the field as
  // it was before, which came back on leaving the hub: the whole field went on into the next
  // prestige (Sam, 17 Nov).
  if (state.inBeastHub) toggleBeastHub(false);
  if (atPrestigeMax()) return;
  const target = getPrestigeTarget();
  if (state.essence < target) return;

  if (audio) audio.playPrestige();

  state.sanctuaryBeasts = [...selectedSanctuaryIds];
  state.prestigeLevel++;
  setTimeout(checkMergeAchievements, 1200);

  applyBiomeBg(state.prestigeLevel);

  // Clean field
  state.beastsOnField.forEach(b => b.dom.remove());
  state.beastsOnField = [];
  
  document.querySelectorAll('.essence-crystal').forEach(c => c.remove());
  document.querySelectorAll('.crate-container').forEach(c => c.remove());

  state.essence = 0;

  // Reset upgrades to balance
  state.upgrades = {
    meadowCapacity: 0,
    crateSpeed: 0,
    crateQuality: 0,
    luckCharms: 0,
    autoCollector: 0,
    activeClicks: 0,
    crateAutoOpener: 0,
    essenceMagnet: 0,
    doubleMergeChance: 0
  };

  state.shopPurchases = {};
  state.lastTrashedBeast = null;
  updateTrashBinUI();

  if (particles) particles.clear();

  const startBeast = state.currentSolarSystem === 'low_gravity' ? 'floaty_ray' : 'sparky';
  spawnBeastOnField(startBeast, 30, 50, false, false);
  spawnBeastOnField(startBeast, 60, 50, false, false);

  // Lock Incubators back to default on prestige to maintain progression cycle
  state.unlockedIncubators = [false, false, false];
  state.incubators = [
    { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
    { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
    { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false }
  ];
  
  updateIncubatorsVisibility();
  restoreIncubatorSlotUI(0);
  restoreIncubatorSlotUI(1);
  restoreIncubatorSlotUI(2);

  document.getElementById('prestige-modal').classList.remove('active');

  autoCollectTimer = 0;

  saveGame();
  renderShop();
  renderSanctuary();
  renderBeastopedia();
  updateHUD();

  // Success green checkmark icon
  const successIcon = `
    <svg viewBox="0 0 24 24" style="width:100%;height:100%;fill:#4ebc5b">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
    </svg>
  `;
  const activeBiomes = getActiveBiomes();
  spawnToastNotification(
    "🏆 ASCENSION SUCCESSFUL!", 
    `You have ascended to Prestige Level ${state.prestigeLevel} (${activeBiomes[Math.min(state.prestigeLevel, activeBiomes.length-1)].name}). Permanent +100% production multiplier applied!`, 
    successIcon
  );
}

// --- HUD SPINNER TIMERS & UI ---

function isBossBeast(type) {
  return ['shadow_fiend', 'shadow_fiend_evolved', 'void_parasite', 'void_parasite_evolved'].includes(type);
}

/**
 * 1.5: an essence boost won from an achievement (x1.5 for a while; Sam, 23 Nov: rewards that matter
 * late in the game). It stacks with the bought x2.
 */
function rewardBoostMult() {
  return (state.rewardBoostUntil || 0) > Date.now() ? (state.rewardBoostMult || 1.5) : 1;
}
window.rewardBoostMult = rewardBoostMult;

function isBoostActive() {
  return Date.now() < state.doubleEssenceEndTime;
}

// ---------------------------------------------------------------- App Store purchases (1.3)
// Real purchases only. 1.2.2 fell back to a made-up Apple Pay / Face ID sheet that gave the items
// away whenever the App Store was not ready (including before the products existed in App Store
// Connect), and its real path read the receipt in a shape cordova-plugin-purchase 13 does not
// give, so a paid purchase would have thrown before delivering or finishing. Now: the products are
// consumables; StoreKit charges the player and approves the transaction on the device; the item is
// delivered once per transaction id (kept on the device, so a transaction Apple sends again after
// a restart is not delivered twice) and the transaction is then finished. There is no server, so
// there is no server-side receipt check; StoreKit's own approval is what is trusted.
const IAP_PRODUCTS = {
  boost_2x: { grant: () => buyDoubleEssenceBoost(), fallbackPrice: '£1.99' },
  crates_premium_3x: { grant: () => buyPremiumCrates(), fallbackPrice: '£2.99' }
};
let isStoreKitInitiated = false;
let isStoreInitialized = false;
let storeSpinnerTimer = 0;
const IAP_GRANTED_KEY = 'mystic_beasts_iap_granted';

function iapGranted() {
  try { return new Set(JSON.parse(localStorage.getItem(IAP_GRANTED_KEY) || '[]')); } catch (e) { return new Set(); }
}
function iapRememberGranted(transactionId) {
  const done = iapGranted();
  done.add(transactionId);
  localStorage.setItem(IAP_GRANTED_KEY, JSON.stringify([...done].slice(-300)));
}
function isNativeApp() {
  return !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
}

function initStoreKit() {
  if (isStoreKitInitiated) return;
  isStoreKitInitiated = true;
  if (typeof CdvPurchase === 'undefined') return;

  const { store, ProductType, Platform, LogLevel } = CdvPurchase;
  store.verbosity = LogLevel.WARNING;
  store.register(Object.keys(IAP_PRODUCTS).map((id) => ({ id, type: ProductType.CONSUMABLE, platform: Platform.APPLE_APPSTORE })));

  store.when()
    .productUpdated(() => updateIapPrices())
    .approved((transaction) => {
      const productId = transaction.products && transaction.products[0] && transaction.products[0].id;
      const transactionId = transaction.transactionId;
      if (productId && IAP_PRODUCTS[productId] && transactionId && !iapGranted().has(transactionId)) {
        IAP_PRODUCTS[productId].grant();
        iapRememberGranted(transactionId);
      }
      transaction.finish();
      hideStoreLoadingSpinner();
    })
    .finished(() => hideStoreLoadingSpinner());

  // The plugin's error listener is store.error() (there is no store.onError in version 13).
  store.error((error) => {
    console.error(`StoreKit Error (${error.code}): ${error.message}`);
    hideStoreLoadingSpinner();
  });

  store.initialize([Platform.APPLE_APPSTORE])
    .then(() => {
      isStoreInitialized = true;
      updateIapPrices();
    })
    .catch((err) => console.error('StoreKit: initialisation failed', err));
}

/** The App Store's own price (in the player's currency) on the premium cards, once it is known. */
function updateIapPrices() {
  for (const id of Object.keys(IAP_PRODUCTS)) {
    let price = IAP_PRODUCTS[id].fallbackPrice;
    try {
      if (typeof CdvPurchase !== 'undefined') {
        const p = CdvPurchase.store.get(id, CdvPurchase.Platform.APPLE_APPSTORE);
        if (p && p.pricing && p.pricing.price) price = p.pricing.price;
      }
    } catch (e) { /* keep the fallback */ }
    const badge = document.getElementById(`iap-price-${id}`);
    if (badge) badge.textContent = price;
  }
}

/**
 * Chances of each rarity from a premium crate, from the same list openPremiumCrate draws from
 * (every eligible beast equally likely), so the numbers shown are always the real ones. Apple's
 * guideline 3.1.1 asks for the odds of each kind of item before a loot box is bought.
 */
function premiumCrateOdds(system) {
  if (isEggSys(system) && eggMod(system)) return eggMod(system).premiumOdds();
  const targetRarities = ['RARE', 'SUPER_RARE', 'ULTRA_RARE', 'LEGENDARY', 'GODLY', 'DARK_MATTER'];
  const pool = Object.values(BEAST_TEMPLATES).filter((b) => (b.system || 'prime') === system && b.tier >= 5 && b.tier <= 20 && targetRarities.includes(b.rarity) && !isBossBeast(b.id));
  return targetRarities
    .map((r) => ({ rarity: RARITIES[r].name, pct: pool.length ? (pool.filter((b) => b.rarity === r).length / pool.length) * 100 : 0 }))
    .filter((o) => o.pct > 0);
}
function fillPremiumOdds() {
  const el = document.getElementById('premium-odds');
  if (!el) return;
  const sys = state.currentSolarSystem || 'prime';
  const odds = premiumCrateOdds(sys);
  const icon = document.getElementById('ultimate-shop-icon');
  if (icon && !icon.firstElementChild) icon.innerHTML = ART.ultimateCrate();
  el.innerHTML = (sys === 'giants' ? `<b>In the Land of the Giants an Ultimate Crate is an ultimate giant egg, which hatches at Tier 10 to 16. Drop rates per egg:</b> ` : sys === 'comet' ? `<b>On the comet an Ultimate Crate is an ultimate egg, which hatches at Tier 10 to 16. Drop rates per egg:</b> ` : `<b>Drop rates per Ultimate Crate (${sys === 'prime' ? 'Prime' : 'Low Gravity'} system):</b> `) +
    odds.map((o) => `${o.rarity} ${o.pct < 10 ? o.pct.toFixed(1) : Math.round(o.pct)}%`).join(' · ');
}

function showStoreLoadingSpinner() {
  if (document.getElementById('store-loading-overlay')) return;

  const overlay = document.createElement('div');
  overlay.id = 'store-loading-overlay';
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: rgba(0, 0, 0, 0.65);
    z-index: 10005;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    color: white;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    opacity: 0;
    transition: opacity 0.25s ease;
  `;

  overlay.innerHTML = `
    <div style="
      width: 50px;
      height: 50px;
      border: 4px solid rgba(255,255,255,0.15);
      border-top-color: #007aff;
      border-radius: 50%;
      animation: storeSpin 1s linear infinite;
      margin-bottom: 20px;
    "></div>
    <div style="font-size: 16px; font-weight: 600; letter-spacing: -0.2px;">Connecting to App Store...</div>
    <style>
      @keyframes storeSpin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
    </style>
  `;

  document.body.appendChild(overlay);
  void overlay.offsetWidth; // Force layout calculation for transition
  overlay.style.opacity = '1';
}

function hideStoreLoadingSpinner() {
  const overlay = document.getElementById('store-loading-overlay');
  if (overlay) {
    overlay.style.opacity = '0';
    setTimeout(() => {
      overlay.remove();
    }, 250);
  }
}

function triggerIosPurchase(productId) {
  if (!isNativeApp() || typeof CdvPurchase === 'undefined') {
    showWarning('App Store purchase', 'Premium items are bought through the App Store in the Merge Beasts app on iPhone and iPad.');
    return;
  }
  const { store, Platform, ErrorCode } = CdvPurchase;
  const product = isStoreInitialized ? store.get(productId, Platform.APPLE_APPSTORE) : null;
  const offer = product && product.canPurchase !== false ? product.getOffer() : null;
  if (!offer) {
    showWarning('Store unavailable', 'The App Store could not be reached. Check your connection and try again in a moment.');
    return;
  }
  showStoreLoadingSpinner();
  clearTimeout(storeSpinnerTimer);
  // (Ask to Buy and other deferred payments approve later: the spinner does not wait for them.)
  storeSpinnerTimer = setTimeout(hideStoreLoadingSpinner, 90000);
  offer.order().then((err) => {
    if (!err) return;
    hideStoreLoadingSpinner();
    if (err.code !== ErrorCode.PAYMENT_CANCELLED) {
      showWarning('Purchase not completed', err.message || 'The App Store could not complete the purchase.');
    }
  });
}

function buyDoubleEssenceBoost() {
  state.doubleEssenceEndTime = Date.now() + 3600 * 1000;
  saveGame();
  updateHUD();
  if (audio) audio.playUnlock('LEGENDARY');
  
  const doubleIcon = `
    <div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:rgba(255,168,0,0.15);box-shadow:0 0 10px rgba(255,168,0,0.3);border-radius:12px;font-weight:900;color:#ffa800;font-size:16px;">2X</div>
  `;
  spawnToastNotification(
    "x2 ESSENCE BOOST ACTIVATED!", 
    "All essence generated and clicked is doubled for the next 1 hour!", 
    doubleIcon
  );
}

/**
 * The shop's three crates. 1.5.2 (Sam, 29 Nov): the bought ones are Ultimate Crates, told apart from the
 * premium crates won in battle by their name, their holographic look and their own slot in the bar.
 * (The save still calls them premiumCratesCount; crates won in battle wait in state.battle.crates.)
 */
function buyPremiumCrates() {
  state.premiumCratesCount += 3;
  saveGame();
  updatePremiumCratesDisplay();
  if (audio) audio.playUnlock('LEGENDARY');
  // 1.3: the celebration (fx.js) says it; the toast only where there is no celebration.
  if (typeof FX !== 'undefined') { FX.premiumPurchase(3, true); return; }
  
  const boxIcon = `
    <svg viewBox="0 0 24 24" style="width:100%;height:100%;fill:#ff00c8">
      <path d="M4 4h16v16H4V4zm2 2v12h12V6H6zm1 1h2v10H7V7zm8 0h2v10h-2V7z" />
    </svg>
  `;
  spawnToastNotification(
    "3x ULTIMATE CRATES RECEIVED!", 
    "Your Ultimate Crates are in their own slot in the bar at the bottom.", 
    boxIcon
  );
}

/** 1.4: premium crates won in battle, waiting to be opened (each the highest tier it can hold). */
function battleCrates() {
  return (state.battle && Array.isArray(state.battle.crates)) ? state.battle.crates : [];
}
/** Premium crates (won in battle) waiting to be opened. */
function premiumCratesTotal() {
  return battleCrates().length;
}
/** 1.5.2: Ultimate Crates (bought) waiting to be opened. */
function ultimateCratesCount() {
  return state.premiumCratesCount || 0;
}

function updatePremiumCratesDisplay() {
  const btn = document.getElementById('spawn-premium-crate-btn');
  const label = document.getElementById('premium-crates-label');
  if (label) {
    label.innerText = `Premium: ${premiumCratesTotal()}`;
  }
  // 1.5.2: the Ultimate Crates' own slot, only while there are some to open.
  const uSlot = document.getElementById('ultimate-spawner-slot');
  const uBtn = document.getElementById('spawn-ultimate-crate-btn');
  if (uSlot) uSlot.style.display = ultimateCratesCount() > 0 && !state.inBeastHub ? '' : 'none';
  if (uBtn && !uBtn.firstElementChild) uBtn.innerHTML = ART.ultimateCrate();
  const uLabel = document.getElementById('ultimate-crates-label');
  if (uLabel) uLabel.innerText = `Ultimate: ${ultimateCratesCount()}`;
  if (btn) {
    if (premiumCratesTotal() > 0) {
      btn.style.pointerEvents = 'auto';
      btn.style.opacity = '1.0';
      btn.style.border = '1.5px solid #ff00c8';
    } else {
      btn.style.pointerEvents = 'none';
      btn.style.opacity = '0.6';
      btn.style.border = '1.5px dashed rgba(255,0,200,0.3)';
    }
  }
}

// Spawns a physical Premium Crate on the field
/**
 * A premium crate falls. `bought`: an Ultimate Crate from the shop (1.5.2: those hold Tier 10 or more).
 * `cometMin` (1.6.2, World 7's chest): opened on the comet, it hatches at that tier or higher.
 */
function spawnPremiumCrateOnField(maxTier = 20, bought = false, cometMin = 0) {
  const playground = document.getElementById('beast-playground');
  
  const instanceId = 'premium-crate-' + Math.random().toString(36).substr(2, 9);
  const premiumAt = WORLD.viewPct(10 + Math.random() * 70, 30 + Math.random() * 35);
  const landX = premiumAt.x;
  const landY = premiumAt.y;

  const container = document.createElement('div');
  container.className = 'crate-container';
  container.id = instanceId;
  container.style.left = `${landX}%`;
  container.style.top = `${landY}%`;
  container.style.transform = 'translateY(-100vh) scaleY(1.3)';
  container.style.opacity = '0';
  
  container.setAttribute('data-spawned-at', Date.now());
  container.setAttribute('data-land-x', landX);
  container.setAttribute('data-land-y', landY);
  container.setAttribute('data-max-tier', maxTier);
  if (bought) { container.setAttribute('data-bought', '1'); container.classList.add('ultimate'); }
  if (cometMin) container.setAttribute('data-comet-min', cometMin);

  // (1.5: on the comet it falls as a golden premium egg.)
  if (eggHere()) { container.classList.add('comet-egg', 'premium-egg'); if (state.currentSolarSystem === 'giants') container.classList.add('giant-egg'); container.innerHTML = eggHere().eggSvg(true, bought); }
  else container.innerHTML = (bought ? ART.ultimateCrate() : ART.crate(true)).replace('class="crate-sprite crate-v2"', 'class="crate-sprite crate-v2" style="transform: scale(1.25);"'); // 1.3

  playground.appendChild(container);

  if (audio) audio.playCrateDrop();

  // Force reflow
  void container.offsetWidth;

  // Apply smooth drop transition
  container.style.transition = 'transform 0.65s cubic-bezier(0.25, 1, 0.5, 1), opacity 0.3s ease-out';
  container.style.transform = 'translateY(0) scaleY(1)';
  container.style.opacity = '1';

  container.addEventListener('transitionend', function onFallEnd(e) {
    if (e.propertyName === 'transform') {
      container.removeEventListener('transitionend', onFallEnd);
      container.style.transition = ''; // reset transition
      container.classList.add('shake');
      if (particles) {
        const absolutePos = getAbsolutePosition(landX, landY);
        particles.spawnClick(absolutePos.x, absolutePos.y);
      }
    }
  });
  
  container.addEventListener('click', (e) => {
    e.stopPropagation();
    openPremiumCrate(instanceId, landX, landY);
  });
}

function openPremiumCrate(crateId, x, y) {
  const maxCap = state.inBeastHub ? 25 : UPGRADE_CONFIGS.meadowCapacity.getValue(state.upgrades.meadowCapacity);
  if (state.beastsOnField.length >= maxCap) {
    showWarning("Meadow Full", "Meadow is full! Clear some space first.");
    return;
  }

  const dom = document.getElementById(crateId);
  if (!dom) return;
  const maxTier = Number(dom.getAttribute('data-max-tier')) || 20;
  const bought = dom.getAttribute('data-bought') === '1';
  const cometMin = Number(dom.getAttribute('data-comet-min')) || 0;
  const r = dom.getBoundingClientRect();
  const sx = r.left + r.width / 2, sy = r.top + r.height / 2;
  dom.remove();

  const currentSys = state.currentSolarSystem || 'prime';
  // 1.5: on the comet a premium crate hatches as a premium egg (Ultra Rare or better).
  if (eggHere()) {
    const em = eggHere(), gl = em.SYS === 'giants' ? '⛰' : '☄';
    const id = em.hatch(true, bought ? 10 : cometMin, bought ? 16 : 0);
    noteCometGrown(id);
    const land = () => {
      spawnBeastOnField(id, x, y, false, false);
      checkDiscovery(id);
      spawnToastNotification(bought ? `${gl} Ultimate egg hatched!` : `${gl} Premium egg hatched!`, `A <b>${BEAST_TEMPLATES[id].name}</b> (Tier ${BEAST_TEMPLATES[id].tier}, ${RARITIES[BEAST_TEMPLATES[id].rarity].name}).`, getBeastSVG(id));
      saveGame();
    };
    if (typeof FX !== 'undefined' && FX.premiumOpen) FX.premiumOpen(sx, sy, id, bought).then(land, land); else land();
    return;
  }
  const targetRarities = ['RARE', 'SUPER_RARE', 'ULTRA_RARE', 'LEGENDARY', 'GODLY', 'DARK_MATTER'];
  const possibilities = Object.values(BEAST_TEMPLATES).filter(b => {
    const bSys = b.system || 'prime';
    return b.tier >= 5 && b.tier <= maxTier && targetRarities.includes(b.rarity) && bSys === currentSys && !isBossBeast(b.id);
  });

  const defaultBeast = currentSys === 'prime' ? 'torrent' : 'tempest_eagle';
  let chosenBeastId = possibilities.length > 0 ? possibilities[Math.floor(Math.random() * possibilities.length)].id : defaultBeast;
  // 1.5.2 (Sam, 29 Nov): a bought crate holds Tier 10 or more. The rarity is drawn just as before (from
  // the whole Tier 5 pool, so the rarest stay exactly as rare), then a beast of that rarity at Tier 10+.
  if (bought && possibilities.length) {
    const rar = BEAST_TEMPLATES[chosenBeastId].rarity;
    const high = possibilities.filter(b => b.tier >= 10 && b.rarity === rar);
    if (high.length) chosenBeastId = high[Math.floor(Math.random() * high.length)].id;
  }
  const chosenTemplate = BEAST_TEMPLATES[chosenBeastId];

  // 1.3: the opening scene (fx.js), then the beast lands where the crate was.
  const land = () => {
    spawnBeastOnField(chosenBeastId, x, y, false, false);
    spawnToastNotification(
      bought ? '🌈 ULTIMATE HATCH!' : '🎁 PREMIUM HATCH!',
      `Hatched a guaranteed Rare+${bought ? ', Tier 10+' : ''} <b>${chosenTemplate.name}</b> (Tier ${chosenTemplate.tier}) from ${bought ? 'an Ultimate' : 'a Premium'} Crate!`,
      getBeastSVG(chosenBeastId, false, false)
    );
    checkDiscovery(chosenBeastId);
    saveGame();
  };
  if (typeof FX !== 'undefined') {
    FX.premiumOpen(sx, sy, chosenBeastId, bought).then(land, land);
  } else {
    land();
  }
}

function setupSpawnerListeners() {
  const spawnBtn = document.getElementById('spawn-crate-btn');
  spawnBtn.addEventListener('click', () => {
    if (!state.isTutorialCompleted) {
      return;
    }

    if (!fieldHasRoom()) {
      showWarning("Meadow Full", "Meadow is full! Clear some space first.");
      return;
    }
    if (cratesOnField() >= MAX_FIELD_CRATES) {
      showWarning("Crates Waiting", `Open the ${MAX_FIELD_CRATES} crates on the field first!`);
      return;
    }

    if (crateQueue > 0) {
      crateQueue--;
      spawnCrateOnField();
      updateCrateQueueBadge();
    } else {
      const left = crateTimer;
      showWarning("Delivery Pending", `Waiting for crate delivery! Next free crate arrives in ${left}s.`);
    }
  });

  const spawnPremiumBtn = document.getElementById('spawn-premium-crate-btn');
  if (spawnPremiumBtn) {
    spawnPremiumBtn.addEventListener('click', () => {
      const maxCap = UPGRADE_CONFIGS.meadowCapacity.getValue(state.upgrades.meadowCapacity);
      if (state.beastsOnField.length >= maxCap) {
        showWarning("Meadow Full", "Meadow is full! Clear some space first.");
        return;
      }

      if (premiumCratesTotal() <= 0) {
        showWarning("No Premium Crates", "Premium Crates are won by beating bosses in battle. Ultimate Crates, which hold Tier 10 or more, are in the shop.");
        return;
      }

      // (1.5.2: this button opens the crates won in battle; the Ultimate Crates have their own.)
      const drop = () => {
        const won = battleCrates();
        if (won.length) { const c = won.shift(); if (c && typeof c === 'object') spawnPremiumCrateOnField(c.cap || 20, false, c.cometMin || 0); else spawnPremiumCrateOnField(c); }
        updatePremiumCratesDisplay();
        saveGame();
      };
      // Ready to ascend: a word first, in the game's own popup (1.5, Sam 24 Nov: the browser's confirm
      // box never showed in the Windows app, so no egg fell). Not at the top prestige, where there is
      // no ascending. (1.6: the comet too, now that its prestige clears its meadow.)
      if (state.essence >= getPrestigeTarget() && !(typeof atPrestigeMax === 'function' && atPrestigeMax())) {
        askConfirm('Ready to ascend', 'Your biome is at 100%. Ascending resets your meadow, so a beast from this crate would be lost when you ascend. Open it anyway?', 'Open it', drop);
        return;
      }
      drop();
    });
  }

  // 1.5.2: the Ultimate Crates' button.
  const spawnUltimateBtn = document.getElementById('spawn-ultimate-crate-btn');
  if (spawnUltimateBtn) {
    spawnUltimateBtn.addEventListener('click', () => {
      const maxCap = UPGRADE_CONFIGS.meadowCapacity.getValue(state.upgrades.meadowCapacity);
      if (state.beastsOnField.length >= maxCap) {
        showWarning("Meadow Full", "Meadow is full! Clear some space first.");
        return;
      }
      if (ultimateCratesCount() <= 0) { updatePremiumCratesDisplay(); return; }
      const drop = () => {
        if (ultimateCratesCount() <= 0) return;
        state.premiumCratesCount--;
        spawnPremiumCrateOnField(20, true);
        updatePremiumCratesDisplay();
        saveGame();
      };
      if (state.essence >= getPrestigeTarget() && !(typeof atPrestigeMax === 'function' && atPrestigeMax())) {
        askConfirm('Ready to ascend', 'Your biome is at 100%. Ascending resets your meadow, so a beast from this crate would be lost when you ascend. Open it anyway?', 'Open it', drop);
        return;
      }
      drop();
    });
  }

  const trashBin = document.getElementById('trash-bin');
  if (trashBin) {
    trashBin.addEventListener('mousedown', retrieveBeastFromTrash);
    trashBin.addEventListener('touchstart', retrieveBeastFromTrash, { passive: false });
  }
}

function updateCrateQueueBadge() {
  const badge = document.getElementById('crate-badge');
  if (crateQueue > 0) {
    badge.innerText = crateQueue;
    badge.style.display = 'flex';
  } else {
    badge.style.display = 'none';
  }
}

// --- SIDEBAR TAB NAVIGATORS ---

function switchTab(tabId) {
  const tabs = document.querySelectorAll('.tab-btn');
  const contents = document.querySelectorAll('.tab-content');
  
  tabs.forEach(t => {
    if (t.getAttribute('data-tab') === tabId) {
      t.classList.add('active');
    } else {
      t.classList.remove('active');
    }
  });

  contents.forEach(c => {
    if (c.id === `content-${tabId}`) {
      c.classList.add('active');
    } else {
      c.classList.remove('active');
    }
  });
}

function setupSidebarTabs() {
  const tabs = document.querySelectorAll('.tab-btn');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-tab');
      switchTab(target);
      if (audio) audio.playClick();
    });
  });
}

function setupModals() {
  document.getElementById('discovery-close-btn').addEventListener('click', () => {
    document.getElementById('discovery-modal').classList.remove('active');
    if (audio) audio.playClick();
  });

  document.getElementById('details-close-btn').addEventListener('click', () => {
    document.getElementById('details-modal').classList.remove('active');
    if (audio) audio.playClick();
  });

  document.getElementById('prestige-cancel-btn').addEventListener('click', () => {
    document.getElementById('prestige-modal').classList.remove('active');
    if (audio) audio.playClick();
  });

  document.getElementById('prestige-confirm-btn').addEventListener('click', () => {
    executePrestigeAscent();
  });

  document.getElementById('details-toggle-base').addEventListener('click', () => {
    detailsStateEvolved = false;
    document.getElementById('details-toggle-base').classList.add('active');
    document.getElementById('details-toggle-evolved').classList.remove('active');
    updateDetailsModalContent();
    if (audio) audio.playClick();
  });

  document.getElementById('details-toggle-evolved').addEventListener('click', () => {
    detailsStateEvolved = true;
    document.getElementById('details-toggle-evolved').classList.add('active');
    document.getElementById('details-toggle-base').classList.remove('active');
    updateDetailsModalContent();
    if (audio) audio.playClick();
  });
}

// Click-to-harvest essence from beast directly
function harvestBeastDirectClick(beast, pageX, pageY) {
  const template = BEAST_TEMPLATES[beast.type];
  if (!template || beast.infected) return;

  if (state.inBeastHub) {
    if (audio) audio.playClick();
    if (particles) {
      particles.spawnClick(pageX, pageY);
    }
    return;
  }

  const evolvedMult = beast.evolved ? 3.0 : 1.0;
  const clickBaseVal = getClickMultiplier();
  // Click yield scales with click multiplier and beast's tier value
  let clickPower = Math.round(clickBaseVal * evolvedMult * Math.max(1, template.baseCps * 0.15));

  if (isBoostActive()) {
    clickPower *= 2;
  }

  state.essence += clickPower;
  
  if (audio) audio.playClick();
  if (particles) {
    particles.spawnClick(pageX, pageY);
    // Spawn float text at click location
    spawnFloatingText(`+${formatNumber(clickPower)}`, pageX, pageY);
  }

  updateHUD();
}

// Show a beautiful modal popup summarizing offline earnings
/**
 * 1.5: a question in the game's own style (the browser's confirm box looks out of place and stops
 * everything while it is open). onYes runs if the player agrees.
 */
/** 1.5: the first time on the comet, how it works (once). */
function cometIntro() {
  if (state.currentSolarSystem === 'giants') { giantsIntro(); return; }
  if (state.cometIntroSeen || state.currentSolarSystem !== 'comet') return;
  state.cometIntroSeen = true;
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay active ask-confirm';
  overlay.style.zIndex = '1000';
  overlay.innerHTML = `<div class="modal-content comet-intro" style="max-width: 390px; border-color: #c8a8ff;">
      <div class="modal-title" style="color: #c8a8ff; font-size: 24px;">☄ The Interstellar Comet</div>
      <div class="comet-intro-egg">${COMET.eggSvg()}</div>
      <div class="modal-desc" style="font-size: 14px; line-height: 1.45; text-align: left; margin-bottom: 16px;">
        <p>The rarest beasts in the universe live here. They hatch from comet eggs, which fall slowly; you can also buy them in the shop with comet shards, which buy the comet's upgrades too.</p>
        <p>Two comet beasts of the same tier fuse into one a tier higher, as the rarer of the two, and two of the same kind have an even chance of skipping a tier, so two Tier 3s of one kind may come out as a Tier 5. They wrap themselves in a glowing cocoon for a while first, and only a few cocoons can grow at once.</p>
        <p>The comet has its own essence and prestige. Ascending clears its meadow, but every comet beast you have found stays yours for battles, and after each prestige eggs hatch at higher tiers and more cocoons can grow.</p>
        <p>At prestige 15, Prime and Low Gravity each have a Shard Incubator that turns spare beasts into shards. Comet beasts battle in Worlds 7 and 8.</p>
      </div>
      <button class="modal-btn" style="width: 100%;">Let's go</button>
    </div>`;
  overlay.querySelector('button').addEventListener('click', () => { if (audio) audio.playClick(); overlay.remove(); });
  document.body.appendChild(overlay);
  saveGame();
}

/** 1.7: the first time in the Land of the Giants, how it works (once). */
function giantsIntro() {
  if (state.giantIntroSeen || state.currentSolarSystem !== 'giants' || typeof GIANT_LAND === 'undefined') return;
  state.giantIntroSeen = true;
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay active ask-confirm';
  overlay.style.zIndex = '1000';
  overlay.innerHTML = `<div class="modal-content comet-intro giants-intro" style="max-width: 390px; border-color: #ffb45a;">
      <div class="modal-title" style="color: #ffb45a; font-size: 24px;">⛰ The Land of the Giants</div>
      <div class="comet-intro-egg">${GIANT_LAND.eggSvg()}</div>
      <div class="modal-desc" style="font-size: 14px; line-height: 1.45; text-align: left; margin-bottom: 16px;">
        <p>Giants live here, the biggest beasts there are. They hatch from giant eggs, which fall slowly; you can also buy them in the shop with comet shards, which buy this land's upgrades too.</p>
        <p>Two giants of the same tier fuse into one a tier higher, as the rarer of the two, and two of the same kind have an even chance of skipping a tier, so two Tier 3s of one kind may come out as a Tier 5. They wall themselves up in a cocoon of stone for a while first, and only a few cocoons can grow at once. Two Tier 20 Dark Matter giants make a Cosmic one.</p>
        <p>The land has its own essence and prestige. Ascending clears its meadow, but every giant you have found stays yours for battles, and after each prestige eggs hatch at higher tiers and more cocoons can grow.</p>
        <p>Giants battle in World 7 and beyond, slow and huge, each with a light move and a heavy one.</p>
      </div>
      <button class="modal-btn" style="width: 100%;">Let's go</button>
    </div>`;
  overlay.querySelector('button').addEventListener('click', () => { if (audio) audio.playClick(); overlay.remove(); });
  document.body.appendChild(overlay);
  saveGame();
}

function askConfirm(title, text, yesLabel, onYes, colour = '#c8a8ff') {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay active ask-confirm';
  overlay.style.zIndex = '1000';
  overlay.innerHTML = `<div class="modal-content" style="max-width: 380px; border-color: ${colour};">
      <div class="modal-title" style="color: ${colour}; font-size: 24px;"></div>
      <div class="modal-desc" style="font-size: 15px; margin-bottom: 18px;"></div>
      <div style="display: flex; gap: 10px;"><button class="modal-btn ask-no" style="flex: 1; background: linear-gradient(180deg, #4a5068, #2a2e40); color: #fff;">Not now</button><button class="modal-btn ask-yes" style="flex: 1;"></button></div>
    </div>`;
  overlay.querySelector('.modal-title').textContent = title;
  overlay.querySelector('.modal-desc').textContent = text;
  overlay.querySelector('.ask-yes').textContent = yesLabel;
  const close = () => overlay.remove();
  overlay.querySelector('.ask-no').addEventListener('click', () => { if (audio) audio.playClick(); close(); });
  overlay.querySelector('.ask-yes').addEventListener('click', () => { close(); onYes(); });
  document.body.appendChild(overlay);
}

function showOfflineEarningsPopup(earned, offlineSec, others = [], eggs = 0) {
  const elsewhere = (others.length ? `<div class="modal-desc" style="font-size: 13px; margin: -12px 0 20px;">Your meadows in the other solar systems gathered essence too: ${others.map(([sys, got]) => `<b>+${formatNumber(got)}</b> ${SYSTEM_WHERE[sys] || sys}`).join(' and ')}.</div>` : '')
    + (eggs > 0 ? `<div class="modal-desc" style="font-size: 13px; margin: -12px 0 20px;">${state.currentSolarSystem === 'giants' ? 'The giants\' egg countdown' : 'The comet\'s egg countdown'} kept going, and <b>${eggs} ${state.currentSolarSystem === 'giants' ? 'giant' : 'comet'} egg${eggs > 1 ? 's' : ''}</b> fell while you were away. ${eggs > 1 ? 'They land' : 'It lands'} on the meadow as there is room.</div>` : '');
  const hours = Math.floor(offlineSec / 3600);
  const minutes = Math.floor((offlineSec % 3600) / 60);
  const timeStr = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

  // Create overlay modal dynamically
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay active';
  overlay.style.zIndex = '999';
  
  overlay.innerHTML = `
    <div class="modal-content" style="max-width: 400px; border-color: #ffd700;">
      <div class="modal-title" style="color: #ffd700; font-size: 26px;">Welcome Back!</div>
      <div class="unlock-beast-showcase" style="width: 100px; height: 100px; margin-bottom: 5px;">
        <svg viewBox="0 0 24 24" style="width: 70px; height: 70px; fill: #ffd700; filter: drop-shadow(0 0 8px rgba(255,215,0,0.6));">
          <polygon points="12,2 22,8.5 22,15.5 12,22 2,15.5 2,8.5"/>
        </svg>
      </div>
      <div class="modal-desc" style="font-size: 15px; margin-bottom: 15px;">
        While you were away for <b>${timeStr}</b>,<br>your mystical beasts gathered:
      </div>
      <div style="font-family: var(--font-stats); font-size: 28px; font-weight: 800; color: #ffd43b; margin-bottom: 25px; text-shadow: 0 0 8px rgba(255, 212, 59, 0.4);">
        +${formatNumber(earned)} Essence
      </div>
      ${elsewhere}
      <button class="modal-btn" style="width: 100%;" id="offline-close-btn">Collect Earnings</button>
    </div>
  `;

  document.body.appendChild(overlay);

  if (audio) audio.playUnlock('RARE');

  overlay.querySelector('#offline-close-btn').addEventListener('click', () => {
    overlay.remove();
    if (audio) audio.playClick();
  });
}

// Safely removes a beast from the active field array and DOM
// ---------------------------------------------------------------- 1.5: the comet's eggs and cocoons
/** An egg cracks open: a comet beast by the egg's odds (comet.js). */
/** 1.5: a comet beast won elsewhere (World 7's chest): on the comet's meadow now, or waiting there. */
/**
 * A comet beast or giant won in battle or by an achievement. It joins your collection, to battle with
 * and in the Beastopedia, and (1.7, Sam 7 Dec: "a giant rewarded will be waiting for u on that meadow")
 * lands on its own meadow, the comet's or the Land of the Giants', whichever system you are in. You are
 * there: on the field now. You have been there before: on its saved field, where it earns like the
 * rest. Not yet been there (the comet also starts fresh until its first visit, see loadGame), or there
 * but in the Beast Hub or a battle: in state.meadowGifts, and on the field as soon as you are
 * (landMeadowGifts, from the game loop). 1.6 had sent them to the collection only. Says where it is.
 */
function deliverCometBeast(id) {
  checkDiscovery(id);
  const sys = eggSysOf(id);
  let at = '';
  if (sys) {
    const here = state.currentSolarSystem === sys && !state.inBeastHub && !document.body.classList.contains('bt-in-battle');
    const br = branchOf(sys), seen = !!state[eggKey(sys, 'intro')];
    const place = sys === 'comet' ? "on the comet's meadow" : 'on the meadow in the Land of the Giants';
    if (here) { const p = WORLD.viewPct(40 + Math.random() * 20, 45 + Math.random() * 10); spawnBeastOnField(id, p.x, p.y, false, false); at = 'is on your meadow now'; }
    else if (state.currentSolarSystem !== sys && br && seen && Array.isArray(br.beastsOnField)) {
      br.beastsOnField.push({ type: id, x: 40 + Math.random() * 20, y: 45 + Math.random() * 10, evolved: false, infected: false, deathTimer: 45 });
      at = `is waiting for you ${place}`;
    } else {
      const g = state.meadowGifts || (state.meadowGifts = {});
      (g[sys] || (g[sys] = [])).push(id);
      at = state.currentSolarSystem === sys ? 'will be on your meadow when you are back on it' : `is waiting for you ${place}`;
    }
  }
  saveGame();
  return at;
}
/** Reward beasts waiting for this meadow (deliverCometBeast) come onto it. */
function landMeadowGifts() {
  const list = (state.meadowGifts || {})[state.currentSolarSystem];
  if (!list || !list.length || state.inBeastHub || playgroundRect.width === 0) return;
  delete state.meadowGifts[state.currentSolarSystem];
  for (const id of list) {
    if (!BEAST_TEMPLATES[id]) continue;
    const p = WORLD.viewPct(40 + Math.random() * 20, 45 + Math.random() * 10);
    spawnBeastOnField(id, p.x, p.y, false, false);
  }
  saveGame();
}
/** 1.5: the highest tier you have grown a comet beast to yourself (hatched or fused, not won). */
function noteCometGrown(id) {
  const sk = eggKey(eggSysOf(id) || 'comet', 'stats') || 'cometStats';
  const cs = state[sk] || (state[sk] = {});
  cs.bestGrown = Math.max(cs.bestGrown || 0, (BEAST_TEMPLATES[id] || { tier: 0 }).tier);
}
/** 1.5: a rarity's name for a label; Cosmic and Limited shine (Sam, 24 Nov: the rarity text, not the beast's name). */
function rarityHtml(rarity) {
  const n = (RARITIES[rarity] || {}).name || rarity;
  // (1.7, Sam 8 Dec: Transcendent, the Unparalleled Beast's, shines blue and green with comets shooting across it.)
  if (rarity === 'TRANSCENDENT' && typeof UNPARALLELED !== 'undefined') return UNPARALLELED.tagHtml(n);
  return rarity === 'COSMIC' ? `<span class="rarity-shine cosmic-shine">${n}</span>` : rarity === 'LIMITED' ? `<span class="rarity-shine limited-shine">${n}</span>` : n;
}
/**
 * 1.7 (Sam, 5 Dec: "1.5x or 2x boost in essence isn't worth too much in the giant and comet world"):
 * hatch boosts, won in place of an essence boost while you play an egg world (battle.js grant), an hour
 * each, the three in turn. A tier leap gives each pair fused in a cocoon a 5% chance to come out two
 * tiers up; higher hatching hatches every egg a tier higher; rarer hatching makes an egg twice as likely
 * to hold a Dark Matter or Cosmic beast. Ordinary eggs only: a bought premium egg keeps the odds the shop
 * shows. state.hatchLift holds when each runs out, and whose turn is next.
 */
const HATCH_LIFTS = {
  leap: { icon: '🦋', name: 'Tier leap', text: 'every pair fused in a cocoon has a 5% chance to come out two tiers up instead of one' },
  up: { icon: '🥚', name: 'Higher hatching', text: 'every egg hatches its beast one tier higher' },
  rare: { icon: '🌌', name: 'Rarer hatching', text: 'eggs are twice as likely to hatch a Dark Matter or Cosmic beast' },
};
const liftOn = (k) => ((state.hatchLift || {})[k] || 0) > Date.now();
/** Starts a hatch boost, or lengthens one already running; with no kind, the next of the three. Gives its kind. */
function grantHatchLift(kind, minutes = 60) {
  const L = state.hatchLift || (state.hatchLift = {});
  if (!kind) { kind = ['leap', 'up', 'rare'][(L.turn || 0) % 3]; L.turn = (L.turn || 0) + 1; }
  L[kind] = Math.max(Date.now(), L[kind] || 0) + minutes * 60000;
  return kind;
}

function hatchCometEgg(x, y, tier = 0) {
  const em = eggHere() || COMET, giant = em.SYS === 'giants';
  let id = tier ? em.hatchAt(tier) : em.hatch();
  // (Rarer hatching: an egg's odds give Dark Matter 0.8 and Cosmic 0.2 in 100; doubled, they are 1.6 and
  // 0.4 in 101, the rest as before. The tier stays the one the egg hatched at.)
  if (liftOn('rare')) {
    const SP = em.SPECIES || GIANTS.SPECIES, roll = Math.random() * 101, want = roll < 0.4 ? 'COSMIC' : roll < 2 ? 'DARK_MATTER' : null;
    if (want) { const pool = SP.filter((s) => s.rarity === want); if (pool.length) id = em.idOf(pool[Math.floor(Math.random() * pool.length)].id, BEAST_TEMPLATES[id].tier); }
    else for (let k = 0; k < 30 && ['DARK_MATTER', 'COSMIC'].includes(BEAST_TEMPLATES[id].rarity); k++) id = tier ? em.hatchAt(tier) : em.hatch();
  }
  // (Higher hatching: a tier up.)
  if (liftOn('up')) { const up = em.idOf(em.speciesOf(id), Math.min(20, BEAST_TEMPLATES[id].tier + 1)); if (BEAST_TEMPLATES[up]) id = up; }
  const t = BEAST_TEMPLATES[id];
  noteCometGrown(id);
  spawnBeastOnField(id, x, y, false, false);
  const abs = getAbsolutePosition(x, y);
  if (particles) particles.spawnMerge(abs.x, abs.y, (RARITIES[t.rarity] || {}).color || '#c8a8ff');
  if (t.rarity === 'COSMIC' && typeof FX !== 'undefined' && FX.cosmicBurst) FX.cosmicBurst(abs.x, abs.y);
  if (audio) audio.playUnlock(t.rarity === 'COSMIC' ? 'DARK_MATTER' : t.rarity);
  checkDiscovery(id);
  if (['LEGENDARY', 'GODLY', 'DARK_MATTER', 'COSMIC'].includes(t.rarity)) spawnToastNotification(giant ? `⛰ ${RARITIES[t.rarity].name} giant!` : `☄ ${RARITIES[t.rarity].name} hatchling!`, `A <b>${t.name}</b> (Tier ${t.tier}) hatched from a ${giant ? 'giant' : 'comet'} egg.`, getBeastSVG(id));
  saveGame();
}
/**
 * Two comet beasts of one tier go into a cocoon and come out a tier up, as the rarer of the two; two of
 * one species have an even chance of coming out two tiers up (1.7). Giants fuse the same way.
 */
function startCometFusion(a, b) {
  // (1.7: a giant fuses in the Land of the Giants' way, giant_land.js.)
  const em = eggMod(eggSysOf(a.type) || eggSysOf(b.type)) || COMET;
  const f = em.fusionOf(a.type, b.type);
  if (!f.to) { showWarning('They will not fuse', f.why); if (audio) audio.playClick(); return; }
  const ck = em.KEYS.cocoons;
  const cocoons = state[ck] || (state[ck] = []);
  if (cocoons.length >= em.cocoonSlots()) { showWarning('Every cocoon is growing', `Only ${em.cocoonSlots()} cocoons can grow at once (more with ${em.SYS === 'giants' ? 'this land\'s' : 'the comet\'s'} prestige). Wait for one to hatch.`); return; }
  // (1.7, Sam, 6 Dec: two of one species and one tier have an even chance of skipping a tier, so two
  // Tier 3s of a kind may hatch a Tier 5. Never past Tier 20; the Dark Matter pair that makes a Cosmic is
  // left alone, as its result is already Tier 20.)
  const fromTier = BEAST_TEMPLATES[a.type].tier;
  if (em.speciesOf(a.type) && em.speciesOf(a.type) === em.speciesOf(b.type) && BEAST_TEMPLATES[f.to].tier === fromTier + 1 && fromTier + 2 <= 20 && Math.random() < 0.5) {
    const up = em.idOf(em.speciesOf(f.to), fromTier + 2);
    if (BEAST_TEMPLATES[up]) { f.to = up; f.skip = true; }
  }
  // (1.7: a tier leap, from a hatch boost: one fusion in twenty comes out two tiers up. It does not add
  // to a skip, so a cocoon never jumps three tiers.)
  if (!f.skip && liftOn('leap') && BEAST_TEMPLATES[f.to].tier < 20 && Math.random() < 0.05) {
    const up = em.idOf(em.speciesOf(f.to), BEAST_TEMPLATES[f.to].tier + 1);
    if (BEAST_TEMPLATES[up]) { f.to = up; f.leap = true; }
  }
  const tier = BEAST_TEMPLATES[f.to].tier;
  const c = { id: 'cocoon-' + Math.random().toString(36).slice(2, 9), to: f.to, x: b.x, y: b.y, start: Date.now(), until: Date.now() + em.fusionTime(tier) * 1000 };
  removeBeastFromField(a.id); removeBeastFromField(b.id);
  cocoons.push(c);
  // (Counted for the comet's achievements, or the giants'; a Cosmic made from two Dark Matter ones too.)
  const sk = em.KEYS.stats;
  const cs = state[sk] || (state[sk] = {});
  cs.fusions = (cs.fusions || 0) + 1;
  if (BEAST_TEMPLATES[f.to].rarity === 'COSMIC' && BEAST_TEMPLATES[a.type].rarity !== 'COSMIC') cs.cosmicFused = (cs.cosmicFused || 0) + 1;
  drawCocoons();
  const abs = getAbsolutePosition(c.x, c.y);
  if (particles) particles.spawnMerge(abs.x, abs.y, em.SYS === 'giants' ? '#ffb45a' : '#c8a8ff');
  if (audio) audio.playMerge ? audio.playMerge() : audio.playClick();
  if (f.skip) spawnToastNotification('✨ Two of a kind!', `They skip a tier: this cocoon will hatch a Tier ${tier} ${BEAST_TEMPLATES[f.to].name}.`, getBeastSVG(f.to));
  if (f.leap) spawnToastNotification('🦋 Tier leap!', `This cocoon skips a tier and will hatch a Tier ${tier} ${BEAST_TEMPLATES[f.to].name}.`, getBeastSVG(f.to));
  mergeStats().merges++;
  saveGame();
}
// ------------------------------------------------------------------ 1.5: the Shard Incubators
// At prestige 15, Prime and Low Gravity each have one: a beast dropped in is broken down into comet
// shards over a minute or more (the bigger, the longer, and the more shards). Shards buy comet eggs.
const shardJobs = () => (state.shardIncubator && typeof state.shardIncubator === 'object' ? state.shardIncubator : (state.shardIncubator = {}));
const shardIncubatorHere = () => !state.inBeastHub && !isEggSys(state.currentSolarSystem) && (state.prestigeLevel || 0) >= PRESTIGE_MAX;
const shardable = (id) => { const t = BEAST_TEMPLATES[id]; return !!t && !t.comet && !t.giant && !isBossBeast(id) && !isRelic(id); };
/** Puts a beast in this world's Shard Incubator; false (and why) if it cannot go in. */
function startShardJob(beast, auto = false) {
  const t = BEAST_TEMPLATES[beast.type];
  if (!t) return false;
  if (!shardable(beast.type)) { showWarning('Not this one', `${t.name} cannot be broken down into shards.`); return false; }
  if (beast.infected) { showWarning('Infected', 'Cure it first: an infected beast gives no shards.'); return false; }
  const jobs = shardJobs(), sys = state.currentSolarSystem;
  if (jobs[sys]) { showWarning('Shard Incubator busy', 'It is still breaking down the last beast.'); return false; }
  const shards = COMET.shardsFor(beast.type, beast.evolved);
  if (!auto && !beast._agreed && (['LEGENDARY', 'GODLY', 'DARK_MATTER'].includes(t.rarity) || beast.evolved)) {
    askConfirm('Break it down?', `${t.name} (Tier ${t.tier}) will become ${shards} comet shards, and be gone for good.`, 'Break down', () => { beast._agreed = true; if (state.beastsOnField.includes(beast)) startShardJob(beast); });
    return false;
  }
  jobs[sys] = { type: beast.type, evolved: !!beast.evolved, shards, auto, start: Date.now(), until: Date.now() + COMET.shardTime(beast.type) * 1000 };
  removeBeastFromField(beast.id);
  if (audio) audio.playClick();
  drawShardIncubator();
  saveGame();
  return true;
}
/** The pedestal: shown in this world at prestige 15, the beast inside, its ring and time, and the shards you hold. */
function drawShardIncubator() {
  const ped = document.getElementById('shard-pedestal');
  if (!ped) return;
  const here = shardIncubatorHere();
  ped.style.display = here ? 'flex' : 'none';
  if (!here) return;
  const cnt = document.getElementById('shard-count');
  if (cnt) cnt.innerHTML = `${COMET.shardSvg()} ${formatNumber(state.cometShards || 0)} shards`;
  const job = shardJobs()[state.currentSolarSystem];
  const slot = document.getElementById('shard-slot-render'), ov = document.getElementById('shard-progress-overlay');
  if (!job) { if (slot.dataset.t) { slot.innerHTML = ''; slot.dataset.t = ''; } ov.style.display = 'none'; return; }
  if (slot.dataset.t !== job.type) { slot.innerHTML = getBeastSVG(job.type, job.evolved, false); slot.dataset.t = job.type; }
  const left = Math.max(0, (job.until - Date.now()) / 1000), k = 1 - left / Math.max(1, (job.until - job.start) / 1000);
  ov.style.display = 'flex';
  document.getElementById('shard-progress-ring').style.strokeDashoffset = String(263.89 * (1 - k));
  document.getElementById('shard-countdown').textContent = left > 60 ? `${Math.floor(left / 60)}m ${Math.round(left % 60)}s` : `${Math.ceil(left)}s`;
}
/** The Shard Feeder upgrade: now and then, the lowest small beast goes in by itself. */
function autoFeedShards() {
  const lvl = (state.upgrades && state.upgrades.shardFeeder) || 0;
  if (!lvl || !shardIncubatorHere() || draggedBeast || shardJobs()[state.currentSolarSystem]) return;
  if (Date.now() - (state.shardFeedAt || 0) < (30 - 5 * lvl) * 60000) return;
  const maxTier = 4 + 2 * lvl;
  const pick = state.beastsOnField
    .filter((b) => { const t = BEAST_TEMPLATES[b.type]; return t && shardable(b.type) && !b.infected && !b.evolved && ['COMMON', 'RARE', 'SUPER_RARE'].includes(t.rarity) && t.tier <= maxTier; })
    .sort((a, b) => BEAST_TEMPLATES[a.type].tier - BEAST_TEMPLATES[b.type].tier)[0];
  if (!pick) return;
  state.shardFeedAt = Date.now();
  startShardJob(pick, true);
}
/** Every second, in any world: finished jobs pay their shards (also those that finished while you were away). */
function tickShardIncubators() {
  const jobs = shardJobs();
  let paid = 0, told = false;
  for (const sys of Object.keys(jobs)) {
    const j = jobs[sys];
    if (j && j.until <= Date.now()) { paid += j.shards; told = told || !j.auto; state.cometShards = (state.cometShards || 0) + j.shards; jobs[sys] = null; const cs = state.cometStats || (state.cometStats = {}); cs.shardsMade = (cs.shardsMade || 0) + j.shards; }
  }
  autoFeedShards();
  drawShardIncubator();
  if (!paid) return;
  if (told) spawnToastNotification('Comet shards', `+${formatNumber(paid)} comet shards (you have ${formatNumber(state.cometShards)}). They buy comet eggs and upgrades in the comet's shop.`, COMET.shardSvg(40));
  saveGame();
}

/** The cocoons on the comet's meadow, each with a ring filling as it grows and the time left. */
function drawCocoons() {
  const playground = document.getElementById('beast-playground');
  const em = eggHere();
  if (!playground || !em) return;
  for (const c of state[em.KEYS.cocoons] || []) {
    let el = document.getElementById(c.id);
    if (!el) {
      el = document.createElement('div');
      el.className = em.SYS === 'giants' ? 'comet-cocoon giant-cocoon' : 'comet-cocoon';
      el.id = c.id;
      el.style.left = `${c.x}%`; el.style.top = `${c.y}%`;
      el.innerHTML = em.cocoonSvg(BEAST_TEMPLATES[c.to].rarity) + '<div class="cocoon-ring"></div><span class="cocoon-time"></span>';
      playground.appendChild(el);
    }
    const left = Math.max(0, (c.until - Date.now()) / 1000), k = 1 - left / Math.max(1, (c.until - c.start) / 1000);
    el.querySelector('.cocoon-ring').style.setProperty('--k', `${Math.round(k * 360)}deg`);
    el.querySelector('.cocoon-time').textContent = left > 60 ? `${Math.floor(left / 60)}m ${Math.round(left % 60)}s` : `${Math.ceil(left)}s`;
  }
}
/** Every second on the comet: cocoons that are ready hatch (also those that grew while you were away). */
function tickCocoons() {
  const em = eggHere();
  if (!em) return;
  const ck = em.KEYS.cocoons;
  if (!(state[ck] || []).length) return;
  const now = Date.now();
  const ready = state[ck].filter((c) => c.until <= now);
  for (const c of ready) {
    const el = document.getElementById(c.id); if (el) el.remove();
    state[ck] = state[ck].filter((x) => x !== c);
    spawnBeastOnField(c.to, c.x, c.y, false, false);
    noteCometGrown(c.to);
    const t = BEAST_TEMPLATES[c.to], abs = getAbsolutePosition(c.x, c.y);
    if (particles) particles.spawnMerge(abs.x, abs.y, (RARITIES[t.rarity] || {}).color || '#c8a8ff');
    if (t.rarity === 'COSMIC' && typeof FX !== 'undefined' && FX.cosmicBurst) FX.cosmicBurst(abs.x, abs.y, 1.3);
    if (audio) audio.playUnlock(t.rarity === 'COSMIC' ? 'DARK_MATTER' : t.rarity);
    checkDiscovery(c.to);
    const st = em.stageOfId(c.to), before = em.stageOfId(em.idOf(em.speciesOf(c.to), Math.max(1, t.tier - 1)));
    spawnToastNotification(em.SYS === 'giants' ? '⛰ A stone cocoon cracked' : '☄ A cocoon hatched', `<b>${t.name}</b> grew to Tier ${t.tier}${st > before ? `, now ${em.STAGE_WORD[st].toLowerCase()}` : ''}.`, getBeastSVG(c.to));
  }
  drawCocoons();
  if (ready.length) saveGame();
}

function removeBeastFromField(beastId) {
  const idx = state.beastsOnField.findIndex(b => b.id === beastId);
  if (idx !== -1) {
    const beast = state.beastsOnField[idx];
    if (beast.dom) {
      beast.dom.remove();
    }
    state.beastsOnField.splice(idx, 1);
  }
}

// Shows a clean inline warning toast instead of standard browser alert popup
function showWarning(title, desc) {
  const warningIcon = `
    <svg viewBox="0 0 24 24" style="width:100%;height:100%;fill:#ff6b6b;">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
    </svg>
  `;
  
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast-alert warn';
  toast.style.borderColor = '#ff6b6b'; // Red alert border
  
  toast.innerHTML = `
    <div class="toast-icon">
      ${warningIcon}
    </div>
    <div>
      <div class="toast-title" style="color: #ff6b6b">${title}</div>
      <div style="margin-top:2px">${desc}</div>
    </div>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

// Returns description of a beast's sanctuary passive perk
function getBeastPerkDescription(template) {
  if (!template) return "";
  const scale = getBeastPerkScale(template);
  const fmt = val => (val * scale).toFixed(1).replace(/\.0$/, '') + '%';
  
  if (template.element === 'FIRE') return `+${fmt(25)} Click Power`;
  if (template.element === 'WATER') return `+${fmt(25)} Crate speed`;
  if (template.element === 'EARTH') return `+${fmt(25)} Passive Essence`;
  if (template.element === 'WIND') return `+${fmt(25)} Beast walk speed`;
  if (['COSMIC', 'VOID', 'DEITY'].includes(template.element)) {
    return `+${fmt(10)} Rare Mutation Luck & +${fmt(15)} Passive Essence`;
  }
  if (template.element === 'LIGHT') {
    return `+${fmt(15)} Passive Essence & +${fmt(10)} Click Power`;
  }
  return `+${fmt(25)} Element Buff`;
}

// Trashes a beast, saving it for potential undo
function trashBeast(beast) {
  const template = BEAST_TEMPLATES[beast.type];
  if (!template) return;
  // (1.5: a limited beast can never be won again, so it cannot go in the trash.)
  if (template.limited) { showWarning(template.starborn ? 'A Starborn beast' : 'A limited beast', `${template.name} can never be won again, so it cannot go in the trash.`); return; }

  state.lastTrashedBeast = {
    type: beast.type,
    evolved: beast.evolved,
    infected: beast.infected,
    deathTimer: beast.deathTimer
  };
  // (Towards a limited beast's challenge; taken back off if it is brought out of the bin.)
  if (typeof LIMITED !== 'undefined' && template.tier >= 15) state.lastTrashedBeast.lim = LIMITED.note('trash15');

  if (audio) audio.playClick();

  removeBeastFromField(beast.id);
  updateTrashBinUI();
  saveGame();

  showWarning("Beast Released", `Released ${template.name} into the wild! Click or drag from the bin to undo.`);
}

// Updates the trash bin UI badge and title
function updateTrashBinUI() {
  const badge = document.getElementById('trash-badge');
  const bin = document.getElementById('trash-bin');
  if (!badge || !bin) return;

  if (state.lastTrashedBeast) {
    const template = BEAST_TEMPLATES[state.lastTrashedBeast.type];
    badge.innerText = "1";
    badge.style.display = 'flex';
    bin.setAttribute('title', `Click/drag to retrieve your last trashed beast: ${template ? template.name : 'Beast'}.`);
    bin.style.borderColor = "#ff6b6b";
  } else {
    badge.style.display = 'none';
    bin.setAttribute('title', "Drag a beast here to trash it! (Bin empty)");
    bin.style.borderColor = "";
  }
}

// Retrieve a beast from the trash
function retrieveBeastFromTrash(e) {
  if (!state.lastTrashedBeast) return;

  // Verify meadow capacity
  const maxCap = UPGRADE_CONFIGS.meadowCapacity.getValue(state.upgrades.meadowCapacity);
  if (state.beastsOnField.length >= maxCap) {
    showWarning("Meadow Full", "Clear space before retrieving your beast!");
    return;
  }

  e.preventDefault();

  const restored = state.lastTrashedBeast;
  state.lastTrashedBeast = null;
  if (restored && restored.lim && typeof LIMITED !== 'undefined') LIMITED.unnote('trash15');
  updateTrashBinUI();

  // Spawn the beast back on field. We spawn it near the bottom-center of the playground
  const back = WORLD.viewPct(50, 60); // 1.3: back where the camera is looking
  const beast = spawnBeastOnField(restored.type, back.x, back.y, restored.evolved, restored.infected, restored.deathTimer);
  if (!beast) return;

  if (audio) audio.playUnlock('COMMON');
  
  spawnToastNotification(
    "Undo Success", 
    `Retrieved your <b>${BEAST_TEMPLATES[beast.type].name}</b> from the trash!`, 
    getBeastSVG(beast.type, beast.evolved, beast.infected)
  );

  // Set as dragged beast immediately so player can drag it out
  draggedBeast = beast;
  dragElement = beast.dom;
  dragElement.classList.add('dragging');

  const rect = dragElement.getBoundingClientRect();
  dragStartX = rect.width / 2;
  dragStartY = rect.height / 2;

  // Move the beast immediately to follow pointer
  dragFromBin = true;
  dragMove(e);
  saveGame();
}

function getMaxAllowedTier() {
  if (state.prestigeLevel >= 8) return 20; // Biome 9+ unlocks up to Tier 20
  return 6 + state.prestigeLevel;
}

function updateBeastopediaProgressBar() {
  const container = document.getElementById('dark-matter-progress-container');
  const valLabel = document.getElementById('dark-matter-progress-val');
  const bar = document.getElementById('dark-matter-progress-bar');
  
  if (!container) return;
  
  if (state.prestigeLevel >= 8) {
    container.style.display = 'flex';
    const count = state.t20MergesCount || 0;
    valLabel.innerText = `${count} / 1000 Merges`;
    const pct = Math.min((count / 1000) * 100, 100);
    bar.style.width = `${pct}%`;
  } else {
    container.style.display = 'none';
  }
}

// --- BEAST HUB FUNCTIONALITY ---

function spawnBeastInHub(beastId, evolved = false) {
  if (!state.unlockedBeasts.includes(beastId)) {
    showWarning("Locked Beast", "You must discover this beast in the main game before you can spawn it in the Beast Hub!");
    return;
  }
  const maxCap = 25;
  if (state.beastsOnField.length >= maxCap) {
    showWarning("Showcase Full", "Showcase is full! Release some beasts in the Trash Can first.");
    return;
  }
  const hubAt = WORLD.viewPct(25 + Math.random() * 40, 30 + Math.random() * 30);
  const spawnX = hubAt.x;
  const spawnY = hubAt.y;
  
  spawnBeastOnField(beastId, spawnX, spawnY, evolved, false);
  saveGame();
  
  const template = BEAST_TEMPLATES[beastId];
  spawnToastNotification(
    "Beast Spawned", 
    `Spawned <b>${template.name}</b> ${evolved ? '(Evolved)' : ''} in the Showcase Hub!`,
    getBeastSVG(beastId, evolved, false)
  );
}

function spawnBeastInHubAtCoord(beastId, evolved, pctX, pctY) {
  if (!state.unlockedBeasts.includes(beastId)) {
    showWarning("Locked Beast", "You must discover this beast in the main game before you can spawn it in the Beast Hub!");
    return;
  }
  const maxCap = 25;
  if (state.beastsOnField.length >= maxCap) {
    showWarning("Showcase Full", "Showcase is full! Release some beasts in the Trash Can first.");
    return;
  }
  const x = Math.max(1, Math.min(pctX, 96));
  const y = Math.max(10, Math.min(pctY, 80));
  
  spawnBeastOnField(beastId, x, y, evolved, false);
  saveGame();
  
  const template = BEAST_TEMPLATES[beastId];
  spawnToastNotification(
    "Beast Spawned", 
    `Spawned <b>${template.name}</b> ${evolved ? '(Evolved)' : ''} in the Showcase Hub!`,
    getBeastSVG(beastId, evolved, false)
  );
}

function showSpawnChoiceDialog(beastId) {
  const template = BEAST_TEMPLATES[beastId];
  if (!template) return;
  
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay active';
  overlay.style.zIndex = '1000';
  overlay.id = 'spawn-choice-modal';
  
  overlay.innerHTML = `
    <div class="modal-content" style="max-width: 320px; border-color: #7928ca; padding: 20px;">
      <div class="modal-title" style="font-size: 20px; margin-bottom: 15px;">Spawn Beast</div>
      <div class="modal-desc" style="font-size: 13px; margin-bottom: 20px;">
        Choose which form of <b>${template.name}</b> to spawn:
      </div>
      <div style="display: flex; flex-direction: column; gap: 10px; width: 100%;">
        <button id="spawn-choice-base-btn" class="settings-btn" style="background: rgba(255,255,255,0.08); color: white; border: 1px solid rgba(255,255,255,0.15); width: 100%;">
          Base Form
        </button>
        <button id="spawn-choice-evolved-btn" class="settings-btn" style="background: linear-gradient(135deg, #7928ca, #ff007f); color: white; border: none; font-weight: bold; width: 100%;">
          Evolved Form
        </button>
        <button id="spawn-choice-cancel-btn" class="settings-btn reset" style="margin-top: 5px; width: 100%;">
          Cancel
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  
  document.getElementById('spawn-choice-base-btn').addEventListener('click', () => {
    spawnBeastInHub(beastId, false);
    overlay.remove();
  });
  document.getElementById('spawn-choice-evolved-btn').addEventListener('click', () => {
    spawnBeastInHub(beastId, true);
    overlay.remove();
  });
  document.getElementById('spawn-choice-cancel-btn').addEventListener('click', () => {
    overlay.remove();
  });
}

function showSpawnChoiceDialogAtCoord(beastId, pctX, pctY) {
  const template = BEAST_TEMPLATES[beastId];
  if (!template) return;
  
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay active';
  overlay.style.zIndex = '1000';
  overlay.id = 'spawn-choice-modal';
  
  overlay.innerHTML = `
    <div class="modal-content" style="max-width: 320px; border-color: #7928ca; padding: 20px;">
      <div class="modal-title" style="font-size: 20px; margin-bottom: 15px;">Spawn Beast</div>
      <div class="modal-desc" style="font-size: 13px; margin-bottom: 20px;">
        Choose which form of <b>${template.name}</b> to spawn:
      </div>
      <div style="display: flex; flex-direction: column; gap: 10px; width: 100%;">
        <button id="spawn-choice-base-btn" class="settings-btn" style="background: rgba(255,255,255,0.08); color: white; border: 1px solid rgba(255,255,255,0.15); width: 100%;">
          Base Form
        </button>
        <button id="spawn-choice-evolved-btn" class="settings-btn" style="background: linear-gradient(135deg, #7928ca, #ff007f); color: white; border: none; font-weight: bold; width: 100%;">
          Evolved Form
        </button>
        <button id="spawn-choice-cancel-btn" class="settings-btn reset" style="margin-top: 5px; width: 100%;">
          Cancel
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  
  document.getElementById('spawn-choice-base-btn').addEventListener('click', () => {
    spawnBeastInHubAtCoord(beastId, false, pctX, pctY);
    overlay.remove();
  });
  document.getElementById('spawn-choice-evolved-btn').addEventListener('click', () => {
    spawnBeastInHubAtCoord(beastId, true, pctX, pctY);
    overlay.remove();
  });
  document.getElementById('spawn-choice-cancel-btn').addEventListener('click', () => {
    overlay.remove();
  });
}

function toggleBeastHub(enter) {
  if (enter === state.inBeastHub) return;
  
  if (audio) audio.playClick();
  
  // (1.7: unopened eggs and crates on the meadow go back to their bank or queue, not lost.)
  if (enter) putBackUnopened(unopenedOnField());

  // Save current state first
  saveGame();
  
  // Clear playground elements
  document.querySelectorAll('.beast-container, .crate-container, .essence-crystal').forEach(el => el.remove());
  
  state.inBeastHub = enter;
  state.lastTrashedBeast = null; // Clear undo trash on boundary crossing
  updateTrashBinUI();
  
  const spawnBtn = document.getElementById('spawn-crate-btn');
  const crateTimerEl = document.getElementById('crate-timer');
  const premiumSlot = document.getElementById('premium-spawner-slot');
  const capIndicator = document.getElementById('meadow-capacity');

  if (enter) {
    // Entering Beast Hub
    // Clear state.beastsOnField array
    state.beastsOnField = [];
    
    // Load beast hub beasts
    if (state.beastHubBeasts && state.beastHubBeasts.length > 0) {
      state.beastHubBeasts.forEach(b => {
        spawnBeastOnField(b.type, b.x, b.y, b.evolved || false, b.infected || false);
      });
    } else {
      spawnBeastOnField(startBeastFor(state.currentSolarSystem), 50, 50, false, false);
    }
    
    // Change background style
    document.getElementById('game-container').className = 'game-container biome-hub';
    
    // Show leave button
    const hubControls = document.getElementById('hub-controls');
    if (hubControls) hubControls.style.display = 'flex';
    
    // Hide bottom bar elements except trash bin
    if (spawnBtn) spawnBtn.style.display = 'none';
    if (crateTimerEl) crateTimerEl.style.display = 'none';
    if (premiumSlot) premiumSlot.style.display = 'none';
    const ultSlot = document.getElementById('ultimate-spawner-slot'); if (ultSlot) ultSlot.style.display = 'none';
    if (capIndicator) capIndicator.style.display = 'none';

    // Switch to catalog/beastopedia tab
    activeTab = 'beastopedia';
    switchTab('beastopedia');
    
  } else {
    // Leaving Beast Hub
    // Save hub beasts
    state.beastHubBeasts = state.beastsOnField.map(b => ({
      type: b.type,
      x: b.x,
      y: b.y,
      evolved: b.evolved || false,
      infected: b.infected || false
    }));
    
    // Clear playground
    state.beastsOnField = [];
    
    // Reload active solar system branch
    const activeSys = branchOf(state.currentSolarSystem);
    state.essence = activeSys.essence;
    state.prestigeLevel = activeSys.prestigeLevel;
    
    applyBiomeBg(state.prestigeLevel);
    
    // Restore beasts
    if (activeSys.beastsOnField && activeSys.beastsOnField.length > 0) {
      activeSys.beastsOnField.forEach(b => {
        spawnBeastOnField(b.type, b.x, b.y, b.evolved, b.infected, b.deathTimer);
      });
    } else {
      spawnBeastOnField(startBeastFor(state.currentSolarSystem), 30, 50, false, false);
    }
    
    // Hide leave button
    const hubControls = document.getElementById('hub-controls');
    if (hubControls) hubControls.style.display = 'none';

    // Restore bottom bar elements
    if (spawnBtn) spawnBtn.style.display = 'flex';
    if (crateTimerEl) crateTimerEl.style.display = 'block';
    if (premiumSlot) premiumSlot.style.display = 'flex';
    setTimeout(updatePremiumCratesDisplay, 0); // (the Ultimate slot back, once the hub is left)
    if (capIndicator) capIndicator.style.display = 'block';

    document.getElementById('game-container').className = 'game-container';
  }
  
  applyBiomeBg(state.prestigeLevel);
  updateIncubatorsVisibility();
  renderShop();
  renderBeastopedia();
  saveGame();
  updateHUD();
}

function setupBeastHub() {
  const hubBtn = document.getElementById('hub-btn');
  if (hubBtn) {
    hubBtn.addEventListener('click', () => {
      // Toggle sidebar drawer close first
      const sidebar = document.getElementById('sidebar-panel');
      const backdrop = document.getElementById('sidebar-backdrop');
      if (sidebar) sidebar.classList.remove('active');
      if (backdrop) backdrop.classList.remove('active');
      
      toggleBeastHub(!state.inBeastHub);
    });
  }
  
  const leaveBtn = document.getElementById('leave-hub-btn');
  if (leaveBtn) {
    leaveBtn.addEventListener('click', () => {
      toggleBeastHub(false);
    });
  }
}

// --- DAILY SPIN WHEEL FUNCTIONALITY ---

let dailySpinWinningBeast = null;
let dailySpinWinningRarity = null;
let dailySpinWinningTier = null;

function checkDailySpinAvailable() {
  if (Date.now() < (state.maxTimeSeen || 0)) {
    return false; // CHEATER! Date rollback detected.
  }
  const today = new Date().getFullYear() + '-' + (new Date().getMonth() + 1) + '-' + new Date().getDate();
  // 1.4: or a free spin earned in battle (every five stars).
  return state.lastDailySpinDate !== today || ((state.battle && state.battle.freeSpins) || 0) > 0;
}

function updateDailySpinHUD() {
  const badge = document.getElementById('daily-spin-badge');
  if (badge) {
    badge.style.display = checkDailySpinAvailable() ? 'block' : 'none';
  }
}

function showDailySpinModal() {
  if (!checkDailySpinAvailable()) {
    showWarning("Spin Claimed", "You have already claimed your free daily spin today! Come back tomorrow. Earn free spins in battle: one for every five stars.");
    return;
  }
  const modal = document.getElementById('daily-spin-modal');
  if (!modal) return;
  
  document.getElementById('spin-result-container').style.display = 'none';
  const todayKey = new Date().getFullYear() + '-' + (new Date().getMonth() + 1) + '-' + new Date().getDate();
  const battleSpin = state.lastDailySpinDate === todayKey;
  const titleEl = document.getElementById('daily-spin-title');
  const subEl = document.getElementById('daily-spin-subtitle');
  if (titleEl) titleEl.innerText = battleSpin ? 'BATTLE FREE SPIN' : 'DAILY FREE SPIN';
  const spinWhat = state.currentSolarSystem === 'giants' ? 'giant' : 'comet beast';
  if (subEl) subEl.innerText = spinOnComet()
    ? (battleSpin ? `A spin you won in battle (${state.battle.freeSpins} left), for a ${spinWhat}: Super Rare to, very rarely, Cosmic!` : `Spin for a free ${spinWhat}: Super Rare to, very rarely, Cosmic!`)
    : battleSpin ? `A spin you won in battle (${state.battle.freeSpins} left). Tier 5+, up to Dark Matter!` : 'Spin for a free beast of Tier 5+ (up to Dark Matter!)';
  const wheelModal = document.getElementById('daily-spin-modal');
  if (wheelModal) wheelModal.classList.toggle('comet-wheel', spinOnComet());
  // (The odds under the wheel: the comet's own there.)
  const legend = document.getElementById('wheel-legend');
  if (legend) {
    if (!legend.dataset.prime) legend.dataset.prime = legend.innerHTML;
    legend.innerHTML = spinOnComet()
      ? cometSpinSegments.map((s) => `<div style="display:flex; align-items:center; gap:4px;"><span style="width:10px; height:10px; background:${(RARITIES[s.rarity] || {}).color || '#ffffff'}; border-radius:3px; border:0.5px solid rgba(255,255,255,0.2);"></span> ${RARITIES[s.rarity] ? RARITIES[s.rarity].name : s.name} (${s.chance}%)</div>`).join('')
      : legend.dataset.prime;
  }
  
  const spinBtn = document.getElementById('wheel-spin-btn');
  spinBtn.classList.remove('disabled');
  spinBtn.disabled = false;
  
  const canvasContainer = document.getElementById('wheel-canvas-container');
  canvasContainer.style.transition = 'none';
  canvasContainer.style.transform = 'rotate(0deg)';
  
  drawDailySpinWheel();
  
  modal.classList.add('active');
  if (audio) audio.playClick();
}

const dailySpinSegments = [
  { name: 'COMMON', rarity: 'COMMON', startDeg: 270, endDeg: 450, color: '#b0c4de', text: '#111', chance: 50 },
  { name: 'RARE', rarity: 'RARE', startDeg: 450, endDeg: 540, color: '#1eff00', text: '#111', chance: 25 },
  { name: 'SUPER RARE', rarity: 'SUPER_RARE', startDeg: 540, endDeg: 594, color: '#0070dd', text: '#fff', chance: 15 },
  { name: 'ULTRA RARE', rarity: 'ULTRA_RARE', startDeg: 594, endDeg: 612, color: '#af40ff', text: '#fff', chance: 5 },
  { name: 'LEGENDARY', rarity: 'LEGENDARY', startDeg: 612, endDeg: 621, color: '#ff8000', text: '#fff', chance: 2.5 },
  { name: 'GODLY', rarity: 'GODLY', startDeg: 621, endDeg: 629.64, color: '#00ffff', text: '#111', chance: 2.4 },
  { name: 'DARK MATTER', rarity: 'DARK_MATTER', startDeg: 629.64, endDeg: 630, color: '#ff00ff', text: '#fff', chance: 0.1 }
];

// 1.5 (Sam, 24 Nov): on the comet the wheel is the comet's own, Super Rare to Cosmic, its odds
// shifted up two rarities and a little meaner at the top (the comet is the slow road). The prize
// is a comet beast of that rarity at a third of the tier (comet.js spinPrize).
const cometSpinSegments = [
  { name: 'SUPER RARE', rarity: 'SUPER_RARE', startDeg: 270, endDeg: 468, chance: 55 },
  { name: 'ULTRA RARE', rarity: 'ULTRA_RARE', startDeg: 468, endDeg: 568.8, chance: 28 },
  { name: 'LEGENDARY', rarity: 'LEGENDARY', startDeg: 568.8, endDeg: 612, chance: 12 },
  { name: 'GODLY', rarity: 'GODLY', startDeg: 612, endDeg: 626.4, chance: 4 },
  { name: 'DARK MATTER', rarity: 'DARK_MATTER', startDeg: 626.4, endDeg: 629.64, chance: 0.9 },
  { name: 'COSMIC', rarity: 'COSMIC', startDeg: 629.64, endDeg: 630, chance: 0.1 },
];
// (1.7: an egg world's wheel; the Land of the Giants spins the comet's odds for a giant.)
const spinOnComet = () => !!eggHere();
const spinSegments = () => (spinOnComet() ? cometSpinSegments : dailySpinSegments);

function drawDailySpinWheel() {
  const canvas = document.getElementById('wheel-canvas');
  if (!canvas) return;
  FX.drawWheel(canvas, spinSegments(), spinOnComet() ? 'comet' : null); // 1.3: a jewelled gold wheel (fx.js); 1.5 a starry one on the comet
}

const TIER_WEIGHTS = {
  5: 23.0,
  6: 18.0,
  7: 14.0,
  8: 10.0,
  9: 6.0,
  10: 4.0,
  11: 5.0,
  12: 4.5,
  13: 4.0,
  14: 3.5,
  15: 2.8,
  16: 2.0,
  17: 1.2,
  18: 0.9,
  19: 0.7,
  20: 0.4
};

function rollRarity() {
  if (spinOnComet()) {
    let r = Math.random() * 100;
    for (const s of cometSpinSegments) { if (r < s.chance) return s.rarity; r -= s.chance; }
    return 'SUPER_RARE';
  }
  const roll = Math.random() * 100;
  if (roll < 50) return 'COMMON';
  if (roll < 75) return 'RARE';
  if (roll < 90) return 'SUPER_RARE';
  if (roll < 95) return 'ULTRA_RARE';
  if (roll < 97.5) return 'LEGENDARY';
  if (roll < 99.9) return 'GODLY';
  return 'DARK_MATTER';
}

function rollTier() {
  const weights = TIER_WEIGHTS;
  const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0);
  let roll = Math.random() * totalWeight;
  for (const [tier, weight] of Object.entries(weights)) {
    if (roll < weight) {
      return parseInt(tier);
    }
    roll -= weight;
  }
  return 5;
}

function getRandomBeastForDailySpin(targetTier, targetRarity) {
  const currentSys = state.currentSolarSystem || 'prime';
  // 1.5: on the comet the prize is a comet beast at a third of the tier (merging them is the long road).
  if (eggHere()) return eggHere().spinPrize(targetTier, targetRarity);
  const allBeasts = Object.values(BEAST_TEMPLATES).filter(b => {
    const bSys = b.system || 'prime';
    return bSys === currentSys && b.tier >= 5 && b.id !== 'shadow_fiend' && b.id !== 'shadow_fiend_evolved' && b.id !== 'void_parasite' && b.id !== 'void_parasite_evolved';
  });
  
  let matches = allBeasts.filter(b => b.tier === targetTier && b.rarity === targetRarity);
  if (matches.length > 0) {
    return matches[Math.floor(Math.random() * matches.length)].id;
  }
  
  matches = allBeasts.filter(b => b.rarity === targetRarity);
  if (matches.length > 0) {
    matches.sort((a, b) => Math.abs(a.tier - targetTier) - Math.abs(b.tier - targetTier));
    const closestTier = matches[0].tier;
    const candidates = matches.filter(b => b.tier === closestTier);
    return candidates[Math.floor(Math.random() * candidates.length)].id;
  }
  
  matches = allBeasts.filter(b => b.tier === targetTier);
  if (matches.length > 0) {
    return matches[Math.floor(Math.random() * matches.length)].id;
  }
  
  return allBeasts[Math.floor(Math.random() * allBeasts.length)].id;
}

function triggerDailySpin() {
  if (!checkDailySpinAvailable()) {
    showWarning("Spin Claimed", "You have already claimed your free daily spin today!");
    return;
  }
  const spinBtn = document.getElementById('wheel-spin-btn');
  spinBtn.classList.add('disabled');
  spinBtn.disabled = true;
  // 1.4: once today's spin is used, this one is a battle free spin.
  const todayKey = new Date().getFullYear() + '-' + (new Date().getMonth() + 1) + '-' + new Date().getDate();
  const usingFreeSpin = state.lastDailySpinDate === todayKey && state.battle && state.battle.freeSpins > 0;
  
  dailySpinWinningRarity = rollRarity();
  dailySpinWinningTier = rollTier();
  dailySpinWinningBeast = getRandomBeastForDailySpin(dailySpinWinningTier, dailySpinWinningRarity);
  
  const winningSegment = spinSegments().find(s => s.rarity === dailySpinWinningRarity) || spinSegments()[0];
  const startDeg = winningSegment.startDeg;
  const endDeg = winningSegment.endDeg;
  const buffer = Math.min(1.5, (endDeg - startDeg) / 3);
  const alpha = startDeg + buffer + Math.random() * (endDeg - startDeg - 2 * buffer);
  
  const targetAngle = 1800 + (270 - alpha);
  
  const canvasContainer = document.getElementById('wheel-canvas-container');
  canvasContainer.style.transition = 'transform 4s cubic-bezier(0.15, 0.85, 0.15, 1)';
  canvasContainer.style.transform = `rotate(${targetAngle}deg)`;
  
  playSpinTicks(0);
  if (typeof FX !== 'undefined') FX.spinLights(true);
  
  setTimeout(() => {
    if (audio) {
      if (['LEGENDARY', 'GODLY', 'DARK_MATTER'].includes(dailySpinWinningRarity)) {
        audio.playUnlock(dailySpinWinningRarity);
      } else {
        audio.playCrateOpen();
      }
    }
    
    document.getElementById('spin-result-container').style.display = 'flex';
    document.getElementById('spin-result-card').innerHTML = getBeastSVG(dailySpinWinningBeast, false, false);
    
    const template = BEAST_TEMPLATES[dailySpinWinningBeast];
    document.getElementById('spin-result-name').innerText = template.name;
    
    const rarityInfo = RARITIES[template.rarity];
    const rarityColor = rarityInfo ? rarityInfo.color : '#fff';
    const metaText = `Tier ${template.tier} | ${rarityInfo ? rarityInfo.name : template.rarity}`;
    
    const metaEl = document.getElementById('spin-result-meta');
    metaEl.innerText = metaText;
    metaEl.style.color = rarityColor;
    if (typeof FX !== 'undefined') { FX.spinLights(false); FX.spinReveal(template.rarity); }
    
    const today = new Date().getFullYear() + '-' + (new Date().getMonth() + 1) + '-' + new Date().getDate();
    if (usingFreeSpin) state.battle.freeSpins--;
    else state.lastDailySpinDate = today;
    saveGame();
    updateDailySpinHUD();
    if (typeof BATTLE !== 'undefined') BATTLE.renderTab();
    
  }, 4000);
}

const totalTicks = 32;
function playSpinTicks(tickNum) {
  if (tickNum >= totalTicks) return;
  if (audio) audio.playClick();
  
  const progress = tickNum / totalTicks;
  const delay = 40 + Math.pow(progress, 2.5) * 450;
  
  setTimeout(() => {
    playSpinTicks(tickNum + 1);
  }, delay);
}

function setupDailySpin() {
  const hudBtn = document.getElementById('daily-spin-hud');
  if (hudBtn) {
    hudBtn.addEventListener('click', showDailySpinModal);
  }
  
  const closeBtn = document.getElementById('daily-spin-close-btn');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      document.getElementById('daily-spin-modal').classList.remove('active');
      if (audio) audio.playClick();
    });
  }
  
  const spinBtn = document.getElementById('wheel-spin-btn');
  if (spinBtn) {
    // (1.5, Sam 25 Nov: it sometimes took two taps on the phone, the first taken as a hover: now the tap counts as the finger lifts.)
    onTap(spinBtn, () => { if (!spinBtn.disabled) triggerDailySpin(); });
  }
  
  const claimBtn = document.getElementById('daily-spin-claim-btn');
  if (claimBtn) {
    claimBtn.addEventListener('click', () => {
      if (!dailySpinWinningBeast) return;
      
      const at = WORLD.viewPct(30 + Math.random() * 40, 35 + Math.random() * 20); // 1.3: in view
      spawnBeastOnField(dailySpinWinningBeast, at.x, at.y, false, false);
      
      if (!state.unlockedBeasts.includes(dailySpinWinningBeast)) {
        state.unlockedBeasts.push(dailySpinWinningBeast);
      }
      
      saveGame();
      updateHUD();
      
      document.getElementById('daily-spin-modal').classList.remove('active');
      
      spawnToastNotification(
        "BEAST CLAIMED!",
        `Your new <b>${BEAST_TEMPLATES[dailySpinWinningBeast].name}</b> has been placed in the meadow!`,
        getBeastSVG(dailySpinWinningBeast, false, false)
      );
    });
  }
  
  updateDailySpinHUD();
}

// --- INTERACTIVE ONBOARDING TUTORIAL SYSTEM ---
function startInteractiveTutorial() {
  // Clear field
  state.beastsOnField.forEach(b => b.dom.remove());
  state.beastsOnField = [];
  document.querySelectorAll('.crate-container').forEach(c => c.remove());
  document.querySelectorAll('.essence-crystal').forEach(c => c.remove());

  // Reset progress and system variables to start fresh
  state.essence = 0;
  state.prestigeLevel = 0;
  state.shopPurchases = {};
  state.unlockedIncubators = [false, false, false];
  state.upgrades = { meadowCapacity: 0, crateSpeed: 0, crateQuality: 0, luckCharms: 0, autoCollector: 0, activeClicks: 0, crateAutoOpener: 0, essenceMagnet: 0, doubleMergeChance: 0 };
  state.unlockedBeasts = ['sparky', 'floaty_ray'];
  state.unlockedEvolved = [];
  state.sanctuaryBeasts = [];
  state.trophyCounts = { sparky: 1, floaty_ray: 1 };
  state.t20MergesCount = 0;
  state.premiumCratesCount = 0;
  state.doubleEssenceEndTime = 0;
  state.battle = null;

  state.primeSystem = {
    essence: 0,
    prestigeLevel: 0,
    shopPurchases: {},
    unlockedIncubators: [false, false, false],
    upgrades: { meadowCapacity: 0, crateSpeed: 0, crateQuality: 0, luckCharms: 0, autoCollector: 0, activeClicks: 0, crateAutoOpener: 0, essenceMagnet: 0, doubleMergeChance: 0 },
    incubators: [
      { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
      { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
      { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false }
    ],
    beastsOnField: []
  };
  state.lowGravitySystem = {
    essence: 0,
    prestigeLevel: 0,
    shopPurchases: {},
    unlockedIncubators: [false, false, false],
    upgrades: { meadowCapacity: 0, crateSpeed: 0, crateQuality: 0, luckCharms: 0, autoCollector: 0, activeClicks: 0, crateAutoOpener: 0, essenceMagnet: 0, doubleMergeChance: 0 },
    incubators: [
      { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
      { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
      { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false }
    ],
    beastsOnField: []
  };

  updateHUD();
  renderShop();
  renderBeastopedia();
  renderSanctuary();

  state.tutorialStage = 1;
  document.body.classList.add('interactive-tutorial-active');
  const overlay = document.getElementById('tutorial-overlay');
  if (overlay) overlay.style.display = 'none';
  
  // Spawn 3 crates instantly
  spawnCrateOnField();
  spawnCrateOnField();
  spawnCrateOnField();

  updateTutorialStage();
}

function updateTutorialStage() {
  // Clear any existing tutorial glows
  document.querySelectorAll('.tutorial-glow').forEach(el => {
    el.classList.remove('tutorial-glow');
  });

  // Remove stage classes from body
  document.body.classList.remove('stage-1', 'stage-2', 'stage-3');

  const banner = document.getElementById('tutorial-banner');
  if (!banner) return;

  if (state.tutorialStage >= 1 && state.tutorialStage <= 2) {
    banner.style.display = 'block';
  } else {
    banner.style.display = 'none';
  }

  const bannerText = banner.querySelector('.tutorial-banner-text');

  switch (state.tutorialStage) {
    case 1:
      document.body.classList.add('stage-1');
      if (bannerText) bannerText.innerText = "Tap the crates to open them.";
      const crates = document.querySelectorAll('.crate-container');
      crates.forEach(c => c.classList.add('tutorial-glow'));
      break;
    case 2:
      document.body.classList.add('stage-2');
      if (bannerText) bannerText.innerText = "Drag a Sparky onto another to merge them.";
      const beasts = document.querySelectorAll('.beast-container');
      beasts.forEach(b => b.classList.add('tutorial-glow'));
      break;
    case 3:
      document.body.classList.remove('interactive-tutorial-active');
      showTutorialStep(1); // Show completion slide
      break;
  }
}

function showTutorialStep(step) {
  const overlay = document.getElementById('tutorial-overlay');
  if (!overlay) return;

  overlay.style.display = 'flex';

  const titleEl = document.getElementById('tutorial-step-title');
  const descEl = document.getElementById('tutorial-step-desc');
  const nextBtn = document.getElementById('tutorial-next-btn');
  const skipBtn = document.getElementById('tutorial-skip-btn');

  if (step === 0) {
    titleEl.innerText = "Welcome!";
    descEl.innerText = "Want a quick look at the basics?";
    if (skipBtn) skipBtn.style.display = 'inline-block';
    nextBtn.innerText = "Show me";
    nextBtn.dataset.step = 'start';
  } else if (step === 1) {
    titleEl.innerText = "Nice!";
    descEl.innerText = "That is your first merge. Keep merging to find new beasts.";
    if (skipBtn) skipBtn.style.display = 'none';
    nextBtn.innerText = "Finish";
    nextBtn.dataset.step = 'finish';
  }
}

function setupTutorialListeners() {
  const skipBtn = document.getElementById('tutorial-skip-btn');
  const nextBtn = document.getElementById('tutorial-next-btn');
  const overlay = document.getElementById('tutorial-overlay');

  if (skipBtn) {
    skipBtn.addEventListener('click', () => {
      // Clear active field DOM and arrays
      state.beastsOnField.forEach(b => b.dom.remove());
      state.beastsOnField = [];
      document.querySelectorAll('.essence-crystal').forEach(c => c.remove());
      document.querySelectorAll('.crate-container').forEach(c => c.remove());
      if (particles) particles.clear();

      state.isTutorialCompleted = true;
      document.body.classList.remove('interactive-tutorial-active');
      overlay.style.display = 'none';
      const banner = document.getElementById('tutorial-banner');
      if (banner) banner.style.display = 'none';
      
      // Reset all progress to 0 on skip as well since it's a fresh start!
      state.essence = 0;
      state.prestigeLevel = 0;
      state.shopPurchases = {};
      state.unlockedIncubators = [false, false, false];
      state.upgrades = { meadowCapacity: 0, crateSpeed: 0, crateQuality: 0, luckCharms: 0, autoCollector: 0, activeClicks: 0, crateAutoOpener: 0, essenceMagnet: 0, doubleMergeChance: 0 };
      state.unlockedBeasts = ['sparky', 'floaty_ray'];
      state.unlockedEvolved = [];
      state.sanctuaryBeasts = [];
      state.trophyCounts = { sparky: 1, floaty_ray: 1 };
      state.t20MergesCount = 0;
      state.mergeStats = null;
      state.evolveProgress = {};
      state.premiumCratesCount = 0;
      state.doubleEssenceEndTime = 0;
      state.battle = null;

      state.primeSystem = {
        essence: 0,
        prestigeLevel: 0,
        shopPurchases: {},
        unlockedIncubators: [false, false, false],
        upgrades: { meadowCapacity: 0, crateSpeed: 0, crateQuality: 0, luckCharms: 0, autoCollector: 0, activeClicks: 0, crateAutoOpener: 0, essenceMagnet: 0, doubleMergeChance: 0 },
        incubators: [
          { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
          { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
          { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false }
        ],
        beastsOnField: []
      };
      state.lowGravitySystem = {
        essence: 0,
        prestigeLevel: 0,
        shopPurchases: {},
        unlockedIncubators: [false, false, false],
        upgrades: { meadowCapacity: 0, crateSpeed: 0, crateQuality: 0, luckCharms: 0, autoCollector: 0, activeClicks: 0, crateAutoOpener: 0, essenceMagnet: 0, doubleMergeChance: 0 },
        incubators: [
          { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
          { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false },
          { active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false }
        ],
        beastsOnField: []
      };

      updateHUD();
      renderShop();
      renderBeastopedia();
      renderSanctuary();

      // Spawn default Sparkys so the field is populated
      if (state.beastsOnField.length === 0) {
        spawnBeastOnField('sparky', 30, 50, false, false);
        spawnBeastOnField('sparky', 60, 50, false, false);
      }
      
      saveGame();
      if (audio) audio.playClick();
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      // (1.5.2, Sam 29 Nov: "Show me" did nothing and a new player had no beasts: this checked for the
      // button's old words, "Start Tutorial", so it finished the tutorial at once. It goes by the step now.)
      if (nextBtn.dataset.step !== 'finish') {
        startInteractiveTutorial();
      } else {
        // Finish
        state.isTutorialCompleted = true;
        document.body.classList.remove('interactive-tutorial-active');
        overlay.style.display = 'none';
        const banner = document.getElementById('tutorial-banner');
        if (banner) banner.style.display = 'none';
        // (Never an empty meadow to start from.)
        if (state.beastsOnField.length === 0) {
          spawnBeastOnField('sparky', 30, 50, false, false);
          spawnBeastOnField('sparky', 60, 50, false, false);
        }
        
        saveGame();
      }
      if (audio) audio.playClick();
    });
  }
}

// 1.3: the premium crate's drop rates and the App Store prices, whenever the shop is drawn.
const renderShop13 = renderShop;
// eslint-disable-next-line no-global-assign
renderShop = function (...args) { const r = renderShop13.apply(this, args); fillPremiumOdds(); updateIapPrices(); return r; };
