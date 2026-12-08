/**
 * Merge Beasts 1.7: the Challenge Dojos (Sam, 8 Dec 2026; the plan is CHALLENGE_DOJOS.md).
 *
 * Sam: challenge levels "seprate to the progressio of worlds 1-11 ... unlocked from the start of the
 * game", twenty to a dojo, "all with unique challenges, some may be towers, coin piles, bosses, or other
 * random challenges", rewards that "scale to the current prestige or world of the player", enemies from
 * Pacific island mythology rated out of six nunchucks, and "take inspo from battle cats".
 *
 * Dojo 1, the Island Sea, is kept as world 12 so it runs on the same giant-fight rules as Worlds 7 to 11
 * (mutants.js), but it is never counted as a world: its stars and wins stay out of the world totals, it
 * has its own screen, and every level is a challenge of its own with its own star. A level is the same
 * for everyone; what it pays grows with the player (battle.js, DOJO.rewards).
 *
 * The enemies are monsters from the old stories of the Pacific islands, never gods people still pray to
 * (Sam agreed, 8 Dec), drawn by dojo_art.js in three dimensions like Elyrion.
 */
const DOJO = (() => {
  if (typeof MUTANTS === 'undefined' || typeof BATTLE_DATA === 'undefined') return null;
  const D = BATTLE_DATA;
  const W = 12;
  const K = MUTANTS.K;
  const { YOUR_PILE, PILE_R, within, beasts, clampX, clampY, zone } = K;
  const live = (o) => o && o.state !== 'dying' && o.hp > 0;
  const M = (skin, cloth, trim, eye, x) => Object.assign({ skin, cloth, trim, eye }, x);

  // ------------------------------------------------------------------ what they do, for the screens
  Object.assign(D.TRAITS, {
    builder: { icon: '🧱', name: 'Wall-raiser', text: 'Every so often it stops, roots itself and raises a stone wall across its path, which your beasts must break down before they can get past.' },
    wall: { icon: '🧱', name: 'Stone wall', text: 'It never moves and never strikes, but it blocks the way and takes a long time to break.' },
    armour: { icon: '🛡️', name: 'Plated', text: 'Its plates let only a little of each hit through, however hard the hit. Many quick hits beat it where one heavy blow does not.' },
    lure: { icon: '🦪', name: 'Pearl lure', text: 'It never moves, but every few seconds its pearl glows and drags in every beast inside the ring, then its shell snaps shut and swallows them whole. Only giants survive the snap. Beasts of range 6 or more can strike it from outside the ring.' },
    hurler: { icon: '🪨', name: 'Boulder hurler', text: 'It stays at the far end of the field and hurls boulders all the way to your coin pile. Reach it fast, or shoot it from afar.' },
    leaper: { icon: '🦎', name: 'Cross-current', text: 'It swims down one side of the field, then leaps right across to the other side to reach your coins.' },
  });

  // ------------------------------------------------------------------ the enemies of Dojo 1
  // Danger is shown in nunchucks, one to six (look.nun; battle.js).
  const ENEMIES = [
    [1, 'hotupuku', 'Hotupuku', 'mutant', M('#3e6e5a', '#1c3a32', '#cfe8a8', '#ffcf3a', { plan: 'mutant', art: 'hotupuku', size: 4.6, boss: true, nun: 3 }),
      'A taniwha from the old stories, a great scaled lizard as long as a war canoe. It is slow and its bite is weak, but it is enormously hard to bring down, and if it reaches your coins it lies on them until they are gone.'],
    [2, 'tipua', 'Tipua', 'grunt', M('#6a645e', '#3a3634', '#5a7a3a', '#ff8a3a', { plan: 'mutant', art: 'tipua', size: 1.0, nun: 1, trait: 'builder' }),
      'A living rock of the Māori stories, a stone with a will of its own. It scuttles on six legs of stone with pebbles circling it, and every so often it roots itself and raises a wall across its path.'],
    [2, 'tipua_wall', 'Tipua Wall', 'tank', M('#6a6460', '#3a3634', '#a8a098', '#000000', { plan: 'mutant', art: 'stonewall', size: 1.7, nun: 1, trait: 'wall' }),
      'A wall of lava stones raised by a Tipua in moments. It does nothing but stand in the way.'],
    [3, 'maeroero', 'Maeroero', 'ranged', M('#8a6a52', '#4a3424', '#d8c0a0', '#ffd86a', { plan: 'mutant', art: 'maeroero', size: 1.7, nun: 2, trait: 'hurler' }),
      'A wild hairy giant of the mountain forests, with long nails and a booming voice. It stays at the far end of the field and hurls boulders all the way to your coin pile.'],
    [4, 'moo', 'Moʻo', 'runner', M('#2e5a4a', '#173028', '#9ae0b0', '#ffe04a', { plan: 'mutant', art: 'moo', size: 1.35, nun: 2, trait: 'leaper' }),
      'A great water lizard of the ponds and streams. It swims down one side of the field, then leaps right across to the other to get at your coins.'],
    [6, 'ngarara', 'Ngārara', 'tank', M('#5e6a3e', '#8a6a3a', '#e0c070', '#5affe0', { plan: 'mutant', art: 'ngarara', size: 1.6, nun: 3, trait: 'armour' }),
      'A reptile monster of the Māori stories, plated from snout to tail like a shell, with three horns, four eyes and a spiked club for a tail. Its plates turn the hardest blows.'],
    [7, 'pahua', 'Pahua-nui', 'tank', M('#d8ccb8', '#2a9ab8', '#ff8ac8', '#bfeaff', { plan: 'mutant', art: 'pahua', size: 3.0, nun: 3, trait: 'lure' }),
      'The giant clam of the old voyaging stories, big enough to swallow a canoe. It lies in the shallows with a glowing pearl in its open mouth, and whatever comes to look is snapped up.'],
    [8, 'matuku', 'Matuku-tangotango', 'mutant', M('#8a6a42', '#3a2a1a', '#d8c890', '#ff5a2a', { plan: 'mutant', art: 'matuku', size: 4.2, boss: true, nun: 5 }),
      'The ogre of the story of Rata, here a monstrous wading bird on legs like stilts, six burning eyes and a beak like a spear. It is very hard to bring down, and every thrust of its beak kills a beast, but it strikes only every few seconds.'],
    [5, 'pouakai', 'Pouākai', 'mutant', M('#4a3a2e', '#2a1e16', '#e8d8b8', '#ffb03a', { plan: 'mutant', art: 'pouakai', size: 3.8, boss: true, nun: 5 }),
      'The giant bird of prey of the old stories, with talons like hooks. It is terribly fast and kills whatever it strikes, your coin pile included, but it has little health. Put beasts in its way to hold it up while others strike.'],
  ];
  // (The Maeroero's boulder, only ever seen in flight: drawn by the thrown-object code, not a foe of its own.)
  D.ENEMIES.dojo_boulder = { id: 'dojo_boulder', name: 'Boulder', world: W, debut: 99, role: 'grunt', look: M('#7a7068', '#4a4440', '#b8aea4', '#000', { plan: 'mutant', art: 'boulder', size: 0.8 }), note: '' };

  // ------------------------------------------------------------------ the bosses
  const BOSSES = {
    // Level 1: Sam, "jsut a huge tanked enemie, that requires a while to defeat adn thats it".
    hotupuku: {
      speed: 24, reach: 80, hp: 3.4, atk: 0.28, multi: 2, area: 0.5, type: 'crush', enrage: 9999, top: 220,
      moves: [{ kind: 'tail', every: 9, first: 7, wind: 0.9, r: 220, dmg: 1.4, knock: 150, name: 'Tail sweep' }],
      phases: [{ at: 0.5, text: 'Hotupuku thrashes!', haste: 0.8 }],
      notes: 'Slow, with a weak bite, but very hard to bring down.',
    },
    // Level 5: Sam, "super fast and one hit everything but has low health, so u somehow need to stall it".
    pouakai: {
      speed: 120, reach: 70, hp: 0.05, atk: 1, multi: 1, area: 0, type: 'crush', enrage: 9999, oneHit: true,
      moves: [{ kind: 'dive', every: 9, first: 8, wind: 1.0, r: 95, range: 900, name: 'Dive' }],
      phases: [{ at: 0.5, text: 'Pouākai screams and climbs!', haste: 0.75 }],
      notes: 'Kills whatever it strikes, your coin pile too, but stops for a moment over each kill. Every few seconds it dives on the front of your line.',
    },
    // Level 8: the plan's "kills a beast with every blow, once every three seconds", and very tough.
    matuku: {
      speed: 46, reach: 120, hp: 0.1, atk: 1, multi: 1, area: 0, type: 'pierce', enrage: 9999, oneHit: true,
      moves: [],
      phases: [{ at: 0.5, text: 'Matuku-tangotango booms across the water!', haste: 0.8, speed: 1.3 }],
      notes: 'Every thrust of its beak kills a beast, but it strikes only every three seconds and stops over each kill.',
    },
  };

  // ------------------------------------------------------------------ the levels
  /**
   * Each level: its name, a tip, its own star (`star`: what has to be true when it is won, with the
   * words for it), its strength (`points`), and its enemies as in World 7 (mutants.js level()), with
   * `spawns` for anything placed by hand ([seconds, id, across 0 to 1 over the whole width, strength,
   * extra]).
   */
  const tipuaNight = [];
  for (let g = 0; g < 7; g++) for (let i = 0; i < 3; i++) tipuaNight.push([1 + g * 9 + i * 0.5, 'tipua', [0.2, 0.5, 0.8][(i + g) % 3] + (g % 2 ? 0.06 : -0.06), 0.55]);
  const plated = [];
  for (let g = 0; g < 6; g++) for (let i = 0; i < 2; i++) plated.push([1 + g * 8 + i * 1.5, 'ngarara', g % 2 ? 0.3 + i * 0.35 : 0.35 + i * 0.35, 0.9]);
  const clamBeds = [[0.5, 'pahua', 0.22, 1.3, { depth: 0.32 }], [0.5, 'pahua', 0.78, 1.3, { depth: 0.32 }], [0.5, 'pahua', 0.5, 1.3, { depth: 0.58 }]];
  for (let k = 0; k < 16; k++) clamBeds.push([4 + k * 4, 'moo', k % 2 ? 0.93 : 0.07, 1.35]);
  const crossCurrent = [];
  for (let g = 0; g < 8; g++) for (let i = 0; i < 4; i++) crossCurrent.push([1 + g * 6.5 + i * 0.9, 'moo', (g + (i === 3 ? 1 : 0)) % 2 ? 0.93 : 0.07, 1.15]);
  const LEVELS = [
    { name: 'Hotupuku', tip: 'It is slow and its bite is weak, but it takes a long time to bring down. Hold it far from your coins while you wear it down.', points: 13,
      bosses: [['hotupuku', 3, 0.5]], star: { kind: 'time', value: 86, text: 'Bring it down in under 86 seconds.' } },
    { name: 'Tipua Night', tip: 'The living rocks raise stone walls as they come. Catch them before the walls go up.', points: 9, win: 'all',
      spawns: tipuaNight, star: { kind: 'walls', value: 3, text: 'Win before the Tipua have raised three walls.' } },
    { name: 'The Rock-Hurlers', tip: 'A line of Maeroero hurls boulders at your coins from the far end. It is a race: send your fastest beasts, or those that shoot from furthest away.', points: 11, win: 'all',
      spawns: [[1, 'maeroero', 0.1, 0.7], [1, 'maeroero', 0.3, 0.7], [1, 'maeroero', 0.5, 0.7], [1, 'maeroero', 0.7, 0.7], [1, 'maeroero', 0.9, 0.7], [30, 'maeroero', 0.2, 0.7], [30, 'maeroero', 0.8, 0.7]],
      star: { kind: 'pile', value: 0.5, text: 'Win with at least half your coin pile left.' } },
    { name: 'Cross-Current', tip: 'Moʻo swim down one side, then leap across to the other side near your coins. Guard both sides.', points: 15, win: 'all',
      spawns: crossCurrent, star: { kind: 'noRob', text: 'Win without a single enemy reaching your coin pile.' } },
    { name: 'Pouākai', tip: 'It is very fast and kills anything it strikes, your coins included, but it has little health. Put beasts in its way to hold it up while others strike it. A second one comes when the first falls.', points: 12,
      bosses: [['pouakai', 3, 0.5], ['pouakai', 0, 0.5, { after: true }]], star: { kind: 'losses', value: 3, text: 'Win losing no more than three beasts.' } },
    { name: 'Plated Ngārara', tip: 'Their plates turn the hardest blows, so a heavy hitter does little more than a light one. Send beasts that strike fast and often.', points: 16, win: 'all',
      spawns: plated, star: { kind: 'maxTier', value: 12, text: 'Win with no beast above Tier 12.' } },
    { name: 'The Clam Beds', tip: 'Three giant clams lie on the field. When a pearl glows, any beast inside its ring is dragged in and swallowed whole. Strike the clams with beasts of range 6 or more from outside the rings, and keep short-range beasts back for the Moʻo coming down the sides.', points: 26, win: 'all',
      spawns: clamBeds, star: { kind: 'swallowed', value: 0, text: 'Win without a clam swallowing a single beast.' } },
    { name: 'Matuku-tangotango', tip: 'Every thrust of its beak kills a beast, but it strikes only every three seconds and stops over each kill. Feed it cheap beasts while your strongest strike it.', points: 17,
      bosses: [['matuku', 3, 0.5]], star: { kind: 'time', value: 50, text: 'Bring it down in under 50 seconds.' } },
  ];
  for (const [i, L] of LEVELS.entries()) D.LEVEL_POINTS[`${W}-${i + 1}`] = L.points;

  // ------------------------------------------------------------------ the dojo as a world
  const WORLD = { id: W, system: 'any', name: 'The Island Sea', theme: 'islands', levels: LEVELS.length, base: 0, gain: 0, dojo: 1, title: 'Challenge Dojo 1', chest: null };
  if (!D.WORLDS.some((w) => w.id === W)) D.WORLDS.push(WORLD);
  const isDojo = (world) => !!((D.WORLDS[(typeof world === 'object' ? world.id : world) - 1] || {}).dojo);
  const isDojoId = (levelId) => isDojo(Number(String(levelId).split('-')[0]));
  /**
   * The collection a level is balanced against (the simulator's and the sync's): levels 1 to 5 a deck
   * from Worlds 1 to 6, as the plan says (CHALLENGE_DOJOS.md: Worlds 3 to 5 by level 5).
   */
  const BAND = [[1, 30], [2, 30], [3, 20], [5, 30], [6, 30], [6, 40], [7, 4], [7, 8]];
  const ex0 = D.expect;
  D.expect = (world, n) => (world === W ? ex0(...(BAND[Math.min(n, BAND.length) - 1] || [7, 1])) : ex0(world, n));

  // ------------------------------------------------------------------ setting units up
  function spawnHook(K2, b, u, s) {
    if (b.level.world !== W) return;
    u.dojo = true;
    const now = b.time;
    if (u.kind === 'tipua') u.buildAt = now + 4 + ((u.uid * 37) % 50) / 10;
    if (u.kind === 'pahua') {
      // (A clam lies where it is put, well down the field: s.depth 0 is their end, 1 is yours.)
      u.fixed = true; u.baseSpeed = u.speed = 0; u.y = 330 + (s.depth || 0.3) * 1000; u.lureAt = now + 3 + ((u.uid * 23) % 30) / 10;
    }
    if (u.kind === 'matuku') u.swingRate = 0.34;
    if (u.kind === 'tipua_wall') { u.fixed = true; u.baseSpeed = u.speed = 0; u.light = 0; u.shooter = false; u.reach = 0; }
    if (u.kind === 'maeroero') {
      // (They hold the far end for good: Sam's "a line of super high range enemies that can attack the coin pile from theirs".)
      u.campY = 230 + ((u.uid * 53) % 60); u.campUntil = Infinity; u.hurlAt = now + 3 + ((u.uid * 29) % 30) / 10; u.shooter = true; u.reach = Math.max(u.reach, 300);
    }
    if (u.kind === 'moo') { u.lane = s.lane || (u.x < 500 ? 'L' : 'R'); u.leapY = 950 + ((u.uid * 41) % 150); }
    // (Each strike kills, but it strikes slowly, so a beast in its way holds it up for a moment.)
    if (u.kind === 'pouakai') u.swingRate = 0.42;
  }

  // ------------------------------------------------------------------ each step
  function stepHook(K2, b, dt) {
    if (b.level.world !== W || b.result) return;
    const now = b.time;
    for (const u of b.units) {
      if (u.side === 'you') continue;
      if (!live(u)) continue;
      if (u.state === 'capture') b.dojoRobbed = true;
      if (holdTick(u, now)) continue;
      if (u.kind === 'tipua') buildTick(b, u, now);
      else if (u.kind === 'pahua') clamTick(b, u, now, dt);
      else if (u.kind === 'maeroero') hurlTick(b, u, now);
      else if (u.kind === 'moo') laneTick(b, u, now, dt);
      else if (u.kind === 'pouakai' && !u.airborne && Math.hypot(YOUR_PILE.x - u.x, YOUR_PILE.y - u.y) <= u.reach + u.r + PILE_R * 0.7) {
        // (It kills whatever it strikes, and that includes your coins.)
        b.events.push({ type: 'mutant', kind: 'text', unit: u, text: 'Your coins are carried off!', col: '#ff6a4a' });
        K.takePile(b, b.piles.you + 1, u);
        return;
      }
    }
  }
  /**
   * Holds a unit where it stands until u.holdUntil (the engine sets its speed afresh from baseSpeed every
   * step, so it is baseSpeed that is held at nought and given back after).
   */
  function holdTick(u, now) {
    if (u.holdUntil > now) { if (u.heldSpeed == null) u.heldSpeed = u.baseSpeed; u.baseSpeed = 0; u.speed = 0; return true; }
    if (u.heldSpeed != null) { u.baseSpeed = u.heldSpeed; u.heldSpeed = null; }
    return false;
  }
  /** A Tipua stops, roots itself, raises a wall across its path in two seconds, and goes on. */
  function buildTick(b, u, now) {
    if (u.buildUntil) {
      u.buildUntil = 0;
      const m = K.spawnAt(b, 'tipua_wall', u.x, u.y + u.r + 42, 1.0);
      b.dojoWalls = (b.dojoWalls || 0) + 1;
      b.events.push({ type: 'mutant', kind: 'text', unit: m, text: 'A wall goes up!', col: '#e8d098' });
      u.buildAt = now + 9 + ((u.uid * 13) % 40) / 10;
      return;
    }
    if (now < u.buildAt || u.state !== 'walk' || u.stunUntil > now || u.y < 330 || u.y > 1420) return;
    u.buildUntil = u.holdUntil = now + 2; u.buildFrom = now;
    b.events.push({ type: 'mutant', kind: 'cast', unit: u, move: 'build', name: 'Building', wind: 2 });
  }
  /**
   * A giant clam: every few seconds its pearl glows and for a second and a half draws in every beast
   * within CLAM_PULL of it that is not a giant (they cannot fight it off while drawn), the ground
   * showing how far; then its shell snaps shut and swallows whatever is inside, giants only bruised.
   * Beasts of range 6 or more strike it from outside the glow (Sam on 8 Dec: "dont really get the
   * point in level 7 it seemded easy").
   */
  const CLAM_PULL = 250;
  function clamTick(b, u, now, dt) {
    if (u.snapAt) {
      if (now < u.snapAt) {
        // (Measured to the beast's middle, so the ring on the ground is exactly the reach of the glow.)
        for (const o of beasts(b).filter((o) => Math.hypot(o.x - u.x, o.y - u.y) <= CLAM_PULL)) {
          if (o.giant || o.fixed) continue;
          const dx = u.x - o.x, dy = u.y - o.y, d = Math.hypot(dx, dy) || 1, gap = d - (u.r + o.r + 14);
          if (gap <= 0) continue;
          const st = Math.min(gap, 240 * dt);
          o.x = clampX(o.x + (dx / d) * st); o.y = clampY(o.y + (dy / d) * st);
          o.stunUntil = Math.max(o.stunUntil, now + 0.12); o.frozen = false;
        }
        return;
      }
      u.snapAt = 0; u.snapFrom = now; u.lureAt = now + 6.5;
      if (u.lureZone) { u.lureZone.dead = true; u.lureZone = null; }
      let ate = 0;
      for (const o of within(beasts(b), u.x, u.y, u.r + 90)) {
        if (o.giant) { b.hurt(o, (o.maxHp + (o.shield || 0)) * 0.2, u, true, 'crush'); continue; }
        b.hurt(o, (o.maxHp + (o.shield || 0)) * 10, u, true, 'crush');
        if (o.hp <= 0 && !o.summoned) { ate++; b.dojoSwallowed = (b.dojoSwallowed || 0) + 1; }
      }
      b.events.push({ type: 'mutant', kind: 'slam', unit: u, r: u.r + 90 });
      if (ate) b.events.push({ type: 'mutant', kind: 'text', unit: u, text: 'Swallowed!', col: '#ff8ac8' });
      return;
    }
    if (now < u.lureAt || u.stunUntil > now) return;
    u.lureFrom = now; u.snapAt = now + 1.5;
    u.lureZone = zone(b, { shape: 'ring', x: u.x, y: u.y, r: CLAM_PULL, at: u.snapAt, owner: u.uid, type: 'crush' });
    b.events.push({ type: 'mutant', kind: 'text', unit: u, text: 'The pearl glows!', col: '#bfeaff' });
  }
  /** A Maeroero at its post hurls a boulder at your coins every few seconds; it lands 1.6 s later. */
  function hurlTick(b, u, now) {
    if (u.y < (u.campY || 0) - 4 || now < u.hurlAt || u.stunUntil > now) return;
    u.hurlAt = now + 5.2;
    u.hurlFrom = now;
    const x = YOUR_PILE.x + (((u.uid * 71 + Math.floor(now * 10)) % 120) - 60), y = YOUR_PILE.y - 20 + (((u.uid * 37 + Math.floor(now * 7)) % 50) - 25);
    const dur = 1.6;
    const z = zone(b, { shape: 'ring', x, y, r: 70, at: now + dur, owner: u.uid, type: 'crush', small: true });
    z.onLand = { dmg: u.light * 1.2, type: 'crush', pileSec: 0.55, move: 'boulder' };
    b.events.push({ type: 'mutant', kind: 'throw', unit: u, from: { x: u.x + 14, y: u.y - u.r * 2 }, to: { x, y }, dur, zone: z.id, peon: 'dojo_boulder' });
  }
  /** A Moʻo keeps to its side of the field, then leaps right across to the other near your coins. */
  function laneTick(b, u, now, dt) {
    if (u.leap) {
      const k = Math.min(1, (now - u.leap.t0) / u.leap.dur);
      u.x = u.leap.x0 + (u.leap.x1 - u.leap.x0) * k; u.y = u.leap.y0 + (u.leap.y1 - u.leap.y0) * k;
      u.air = Math.sin(k * Math.PI);
      if (k >= 1) { u.leap = null; u.airborne = false; u.air = 0; u.leapt = true; u.stunUntil = Math.max(u.stunUntil, now + 0.25); }
      return;
    }
    if (u.leapt) return;
    const laneX = u.lane === 'L' ? 110 : 890;
    if (u.state === 'walk') u.x += (laneX - u.x) * Math.min(1, dt * 2.5);
    // (At its mark, or the first time a beast catches it on the way down, it leaps clear across.)
    if ((u.y >= u.leapY || (u.state === 'fight' && u.y > 600)) && u.state !== 'capture' && !(u.stunUntil > now)) {
      u.leap = { t0: now, dur: 0.95, x0: u.x, y0: u.y, x1: u.lane === 'L' ? 780 : 220, y1: Math.min(YOUR_PILE.y - 190, u.y + 430) };
      u.airborne = true; u.state = 'walk'; u.target = null;
      b.events.push({ type: 'mutant', kind: 'cast', unit: u, move: 'leap', name: 'Leap', wind: 0.75 });
    }
  }

  // ------------------------------------------------------------------ Pouākai's dive
  const MOVES = {
    dive: {
      /** On your front line (the beast furthest from your coins): up into the air, then down on it. */
      begin(K2, b, u, m, i, c) {
        const list = beasts(b).filter((o) => Math.hypot(o.x - u.x, o.y - u.y) <= m.range && o.y < YOUR_PILE.y - 260);
        if (!list.length) return false;
        const to = list.sort((a, o) => a.y - o.y)[0];
        c.from = { x: u.x, y: u.y }; c.to = { x: to.x, y: to.y - 10 };
        c.zone = zone(b, { shape: 'ring', x: to.x, y: to.y, r: m.r, at: c.at, owner: u.uid, type: 'crush' });
        u.airborne = true;
        return true;
      },
      wind(K2, b, u, dt, c) {
        const k = Math.min(1, 1 - (c.at - b.time) / c.move.wind);
        u.x = c.from.x + (c.to.x - c.from.x) * k; u.y = c.from.y + (c.to.y - c.from.y) * k;
        u.air = Math.sin(k * Math.PI) * 1.2;
      },
      land(K2, b, u, c) {
        u.airborne = false; u.air = 0;
        for (const o of within(beasts(b), c.to.x, c.to.y, c.move.r)) b.hurt(o, (o.maxHp + (o.shield || 0)) * 10, u, true, 'crush');
        if (c.zone) { c.zone.dead = true; }
        c.hold = 0.5;
        b.events.push({ type: 'mutant', kind: 'slam', unit: u, r: c.move.r });
      },
    },
  };
  /** Pouākai kills whatever it strikes (Sam: "one hit everything"). */
  function modifyHook(K2, b, o, dmg, by, heavy, type, tag) {
    if (b.level.world !== W) return null;
    // (A Ngārara's plates: no single hit takes more than a sliver of it.)
    if (o.kind === 'ngarara' && o.side !== 'you') return { dmg: Math.min(dmg, o.maxHp * 0.07) };
    if (!by || o.side !== 'you') return null;
    if (by.mutant && by.mutant.oneHit) {
      // (It stops over each kill for a moment: Sam's "u somehow need to stall it".)
      if (!by.airborne) { by.holdUntil = Math.max(by.holdUntil || 0, b.time + 1.1); by.feedFrom = b.time; by.swing = Math.max(by.swing || 0, 1.1); }
      return { dmg: Math.max(dmg, (o.maxHp + (o.shield || 0)) * 10) };
    }
    return null;
  }
  function deathHook(K2, b, o) {
    if (b.level.world !== W) return;
    if (o.side === 'you' && !o.summoned) b.dojoLost = (b.dojoLost || 0) + 1;
    if (o.lureZone) { o.lureZone.dead = true; o.lureZone = null; }
  }
  /** For the drawings: which way each one is heading, and what it is busy doing. */
  function poseHook(b, u, out) {
    if (b.level.world !== W || !u.dojo) return;
    const now = b.time;
    if (u.kind === 'pahua' && u.snapAt && now < u.snapAt) { out.move = 'lure'; out.stage = 'wind'; out.k = (now - u.lureFrom) / (u.snapAt - u.lureFrom); }
    if (u.kind === 'pahua' && u.snapFrom != null && now - u.snapFrom < 0.7) { out.move = 'snap'; out.stage = 'act'; out.k = (now - u.snapFrom) / 0.7; }
    if (u.kind === 'tipua' && u.buildUntil) { out.move = 'build'; out.stage = 'wind'; out.k = Math.min(1, (now - u.buildFrom) / 2); }
    if (u.kind === 'maeroero' && u.hurlFrom != null && now - u.hurlFrom < 0.9) { out.move = 'hurl'; out.stage = 'act'; out.k = (now - u.hurlFrom) / 0.9; }
    if (u.kind === 'maeroero' && u.hurlAt - now < 0.7 && u.hurlAt > now) { out.move = 'hurl'; out.stage = 'wind'; out.k = 1 - (u.hurlAt - now) / 0.7; }
    if (u.kind === 'moo' && u.leap) { out.move = 'leap'; out.stage = 'act'; out.k = Math.min(1, (now - u.leap.t0) / u.leap.dur); out.air = u.air || 0; }
    // (Each faces what it is fighting, or else where it is going; the drawings turn round to it.)
    const p = u._djp || (u._djp = { x: u.x, y: u.y, h: Math.PI / 2 });
    const dx = u.x - p.x, dy = u.y - p.y;
    if (u.target && live(u.target) && u.state === 'fight') p.h = Math.atan2(u.target.y - u.y, u.target.x - u.x);
    else if (Math.hypot(dx, dy) > 0.6) p.h = Math.atan2(dy, dx);
    p.x = u.x; p.y = u.y;
    out.facing = p.h;
    out.moving = u.state === 'walk' && !(u.speed === 0);
  }
  function buildHook(L, out) {
    out.dojo = 1;
    out.star = L.star || null;
    out.starText = L.star ? L.star.text : '';
    out.boss = !!(L.bosses && L.bosses.length);
    // (Placed by hand, across the whole width.)
    for (const [t, id, x, mul = 0.6, extra = {}] of L.spawns || []) out.spawns.push({ t, foe: id, x, mul, wide: true, ...extra });
    out.spawns.sort((a, c) => (a.afterBoss ? 1 : 0) - (c.afterBoss ? 1 : 0) || a.t - c.t);
    out.pattern = out.boss ? 'mutant' : 'dojo';
    out.maxEnemies = 30;
    out.starTime = 9999;
  }
  D.PATTERNS.dojo = { name: 'Challenge', tip: 'A challenge of the dojo: read the tip, and win with the level\'s own star.' };

  MUTANTS.extend(W, { enemies: ENEMIES, bosses: BOSSES, levels: LEVELS, moves: MOVES, step: stepHook, modify: modifyHook, spawn: spawnHook, death: deathHook, pose: poseHook, build: buildHook,
    short: { hotupuku: 'Hotupuku', pouakai: 'Pouākai', matuku: 'Matuku' } });

  // ------------------------------------------------------------------ stars and rewards
  /** Whether a won battle earns the level's star. */
  function starMet(level, b) {
    const s = level.star;
    if (!s) return false;
    switch (s.kind) {
      case 'time': return b.time <= s.value;
      case 'untouched': return b.piles.you >= b.pileMax.you - 1e-6;
      case 'walls': return (b.dojoWalls || 0) < s.value;
      case 'pile': return b.piles.you >= b.pileMax.you * s.value;
      case 'noRob': return !b.dojoRobbed && b.piles.you >= b.pileMax.you - 1e-6;
      case 'losses': return (b.dojoLost || 0) <= s.value;
      case 'maxTier': return (b.maxTierUsed || 0) <= s.value;
      case 'range': return b.cards.every((c) => ((c.stats || {}).rng || 0) >= s.value);
      case 'swallowed': return (b.dojoSwallowed || 0) <= s.value;
      default: return false;
    }
  }
  /**
   * What a level pays (Sam: "the rewards for compeltions scale to the current prestige or world of the
   * player"): minutes of the player's own income, so they grow with the player; crates up to the tier
   * their best world gives; comet shards once the comet is found. Every fifth level pays a premium crate.
   */
  function rewards(level, first, star) {
    const n = level.n, out = [];
    if (first) out.push({ income: 20 + 4 * n, crates: 2 + Math.floor(n / 4), premium: n % 5 === 0 ? 1 : 0, shards: 30 + 10 * n });
    if (star) out.push({ income: 10 + 2 * n, crates: 1, shards: 15 + 5 * n });
    return out;
  }

  return { W, WORLD, LEVELS, isDojo, isDojoId, starMet, rewards, NUN_MAX: 6 };
})();

if (typeof module !== 'undefined') module.exports = DOJO;
