// Battle balance: a bot plays every level with the deck a player would have by then, and with a
// weaker one. `node tools/battle_sim.mjs [world] [--weaker 3] [--json out.json]`.
//
// The deck "a player would have" (refDeck) is our assumption of progress, written down here so
// it can be argued with: World 1 from Tier 1 at level 1 to about Tier 17 at level 40, before any
// prestige, Commons and Rares early, better later; World 2 Tier 14 to 20, up to Legendary, a few
// prestiges; World 3 Tier 18 to 20, up to Godly, several prestiges. Every level must be won with
// it; a deck three tiers weaker should lose a fair share, or the level is not a challenge.
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = vm.createContext({ console, Math });
ctx.window = ctx;
const calibrate = process.argv.includes('--calibrate');
ctx.state = { prestigeLevel: 0, upgrades: {} };
for (const f of ['beasts.js', 'battle_data.js', 'mutants.js', 'mutants8.js', 'xeno.js', 'shogunate.js', 'asgard.js', 'dojo.js', 'battle_engine.js', 'comet.js', ...(calibrate || !fs.existsSync(path.join(root, 'battle_levels.js')) ? [] : ['battle_levels.js'])]) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
const { BATTLE_DATA: D, BattleEngine: BE, BEAST_TEMPLATES: T } = vm.runInContext('({ BATTLE_DATA, BattleEngine, BEAST_TEMPLATES })', ctx);

const args = process.argv.slice(2);
const onlyWorld = Number(args.find((a) => /^\d+$/.test(a))) || 0;
const weaker = args.includes('--weaker') ? Number(args[args.indexOf('--weaker') + 1]) : 3;
const jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1] : null;

// (1.7: COSMIC, the comet beasts' rarity above Dark Matter, which World 10's six brings.)
const RANK = ['COMMON', 'RARE', 'SUPER_RARE', 'ULTRA_RARE', 'LEGENDARY', 'GODLY', 'DARK_MATTER', 'COSMIC'];
/** The collection a player is expected to have by a level (battle_data.js expect). */
export const progress = (world, n) => D.expect(world, n);
/** The game's data, for other tools (scratch checks of difficulty). */
export const DATA = D;
/** The battle engine, for tools that play their own way (scratch checks with specials). */
export const ENGINE = BE;
/** (1.7) The Challenge Dojos' own rules (dojo.js): stars and rewards. */
export const DOJO_API = vm.runInContext('typeof DOJO !== "undefined" ? DOJO : null', ctx);

/** Six different beasts of the world's system, around tier `tier`, no rarer than `rarity`. */
export function refDeck(world, n, tierShift = 0, opts = {}) {
  // (opts.noComet: the best six without comet beasts, as a player without them would bring.)
  const pr = opts.noComet ? { ...progress(world, n), comet: null } : progress(world, n);
  const sys = D.WORLDS[world - 1].system;
  const rule = D.level(world, n).rule;
  const top = Math.max(1, Math.round(pr.tier) + tierShift);
  const maxRank = RANK.indexOf(pr.rarity);
  // Only what the level's rule allows (quick cards, long reach, swift, plain stock, three only).
  // (World 7: beasts of every system.)
  // (Comet beasts only from World 8, where three of the six are theirs: pr.comet.)
  const all = Object.keys(T).filter((id) => D.canBattle(id) && !T[id].comet && (sys === 'any' || D.systemOf(id) === sys) && D.ruleAllows(rule, id, D.beastStats(id, pr.prestige)));
  const power = (id, p = pr.prestige) => { const s = D.beastStats(id, p); return s.atk * s.hp * (1 + 0.12 * (s.spd + s.rng)); };
  if (pr.comet) {
    // (opts.allComet: six comet beasts and no old ones, a player who has grown a full comet six.)
    const cr = pr.comet;
    const comets = Object.keys(T).filter((id) => T[id].comet && T[id].tier === cr.tier && RANK.indexOf(T[id].rarity) >= 0 && RANK.indexOf(T[id].rarity) <= RANK.indexOf(cr.rarity)).sort((a, b) => power(b, cr.prestige) - power(a, cr.prestige)).slice(0, opts.allComet ? 6 : 3);
    const old = all.filter((id) => T[id].tier <= top && RANK.indexOf(T[id].rarity) <= maxRank).sort((a, b) => power(b) - power(a)).slice(0, 6 - comets.length);
    return [...comets.map((id) => ({ id, prestige: cr.prestige })), ...old.map((id) => ({ id, prestige: pr.prestige }))];
  }
  const deck = all.filter((id) => T[id].tier <= top && RANK.indexOf(T[id].rarity) <= maxRank).sort((a, b) => power(b) - power(a) || T[b].tier - T[a].tier);
  return deck.slice(0, rule && rule.kind === 'three' ? 3 : 6).map((id) => ({ id, prestige: pr.prestige }));
}

/** The bot: plays every ready card, highest tier first, where the most forward enemy is, else across the lanes. */
export function play(level, deck, opts = {}) {
  const b = new BE.Battle(level, deck, opts);
  const lanes = [[0.3, 0.7, 0.5, 0.18, 0.82, 0.42, 0.58], [0.5, 0.25, 0.75, 0.4, 0.6], [0.2, 0.2, 0.8, 0.8, 0.5], [0.15, 0.85, 0.3, 0.7], [0.45, 0.55, 0.35, 0.65, 0.5]][opts.variant || 0];
  let lane = 0;
  const order = deck.map((c, i) => i).sort((a, c) => T[deck[c].id].tier - T[deck[a].id].tier);
  // (1.6: with a seed the bot plays a little differently each game, as a person would: it places
  // a beast up to a tenth of the field off its mark and sometimes waits a moment before the next.
  // Worlds 8 and 9 hardly use the battle's own chance, so without this every "fresh" game with the
  // same lane pattern was the same battle, and tuning to twelve games was tuning to five.)
  const jit = opts.seed != null ? D.seeded((opts.seed * 2654435761) >>> 0) : null;
  let waitTo = 0;
  while (!b.result && b.time < 400) {
    for (const i of order) {
      if (!b.canDeploy(i) || b.time < waitTo) continue;
      const near = b.foes.filter((u) => u.y > 900).sort((a, c) => c.y - a.y)[0];
      let x = near ? near.x / BE.ARENA.w : lanes[lane++ % lanes.length];
      if (jit) { x = Math.min(0.95, Math.max(0.05, x + (jit() - 0.5) * 0.2)); waitTo = b.time + jit() * jit() * 1.5; }
      b.deploy(i, x);
    }
    b.step(0.05);
    b.drain();
  }
  // (1.7: the battle itself rides along unseen, for tools that look inside it; JSON leaves it out.)
  return Object.defineProperty({ result: b.result || 'timeout', time: Math.round(b.time), pileLeft: +b.piles.you.toFixed(1), foePile: +b.piles.foe.toFixed(1) }, 'battle', { value: b });
}

/** Whether the deck beats the level at `p` points: two of three ways of playing win with pile to spare. */
function beats(lv, deck, p, need = 2, of = 3) {
  let wins = 0;
  for (let variant = 0; variant < of; variant++) { const r = play({ ...lv, points: p }, deck, { variant }); if (r.result === 'won' && r.pileLeft >= 3) wins++; }
  return wins >= need;
}
/**
 * The strongest enemies (level points) the deck still beats: up in steps until it fails twice
 * running. It starts from `from` (a little under the level before's), coming down first if needed.
 */
function strongest(lv, deck, from = 2) {
  let p = Math.max(2, from);
  while (p > 2 && !beats(lv, deck, p)) p = Math.max(2, p / 1.07);
  let last = p, fails = 0;
  if (!beats(lv, deck, p)) return p;
  while (p < 600 && fails < 2) {
    p *= 1.07;
    if (beats(lv, deck, p)) { last = p; fails = 0; } else fails++;
  }
  return last;
}
/** How close to the most the reference deck can beat each level sits: kind first, tough at bosses. */
function margin(n, boss, levels) {
  if (boss) return 0.93;
  if (n <= 3) return 0.65;
  if (n <= 8) return 0.82;
  return 0.85 + 0.07 * (n / levels);
}
/** The median of the values at the `k` usable levels nearest to each level. */
function nearMedian(vals, use, k = 5) {
  return vals.map((_, i) => {
    const near = vals.map((v, j) => [Math.abs(j - i), v, j]).filter((x) => use[x[2]]).sort((a, b) => a[0] - b[0]).slice(0, k).map((x) => x[1]).sort((a, b) => a - b);
    return near[Math.floor(near.length / 2)];
  });
}

/** battle_levels.js from every world calibrated so far (tools/calib/world-N.json). */
function merge() {
  const dir = path.join(root, 'tools', 'calib');
  const points = {}, stars = {};
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => /^world-\d+\.json$/.test(x)).sort() : []) {
    const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    Object.assign(points, j.points); Object.assign(stars, j.stars);
  }
  const out = `// Made by tools/battle_sim.mjs --calibrate [world] (then --merge): each level's enemy points
// and its star time. Do not edit by hand; change the progress model or the margins there and run it again.
Object.assign(BATTLE_DATA.LEVEL_POINTS, ${JSON.stringify(points)});
Object.assign(BATTLE_DATA.STAR_TIMES, ${JSON.stringify(stars)});
`;
  fs.writeFileSync(path.join(root, 'battle_levels.js'), out);
  console.log('wrote battle_levels.js:', Object.keys(points).length, 'levels');
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain && calibrate) {
  const points = {}, stars = {};
  const only = Number(process.argv[process.argv.indexOf('--calibrate') + 1]) || 0;
  for (const w of D.WORLDS) {
    if (only && w.id !== only) continue;
    if (w.id >= 7) {
      // World 7 (1.5): twenty boss fights, each made by hand, so no smoothing along the world. Each
      // is set at or beyond the most the reference six (the best of both systems at prestige 15)
      // beats: the bot never uses a special or plays to a boss's weakness, so a player who does has
      // an edge, and needs it.
      for (let n = 1; n <= w.levels; n++) {
        const lv = D.level(w.id, n), deck = refDeck(w.id, n);
        // The most it beats three games in five (in small steps: boss fights vary a lot).
        const wins = (p) => [0, 1, 2, 3, 4].filter((variant) => { const r = play({ ...lv, points: p }, deck, { variant }); return r.result === 'won' && r.pileLeft >= 1; }).length;
        // Up in big steps until it fails twice running, then in small steps from the last win.
        let most = 3, q = 3, misses = 0;
        while (q < 200 && misses < 2) { q *= 1.2; if (wins(q) >= 3) { most = q; misses = 0; } else misses++; }
        for (let f = most * 1.05, top = most * 1.44; f < top; f *= 1.05) { if (wins(f) >= 3) most = f; else break; }
        // (Sam, 23 Nov: really hard. From 95% of the most the bot beats to 110% by the last level;
        // the bot must still win one game in five.)
        // (World 8, Sam 24 Nov: a struggle even with comet beasts: from the most the bot beats to 115%.)
        // (World 9, Sam 29 Nov: as hard as World 8 or harder: from 105%.)
        // (World 10, Sam 3 Dec: harder than World 9: from 110%.)
        const lo = w.id >= 10 ? 1.1 : w.id >= 9 ? 1.05 : w.id >= 8 ? 1.0 : 0.95;
        let p = most * (lo + (0.15 * (n - 1)) / (w.levels - 1)), eased = 0;
        while (!beats(lv, deck, p, 1, 5) && p > 2) { p *= 0.95; eased++; }
        const times = [0, 1, 2, 3, 4].map((variant) => play({ ...lv, points: p }, deck, { variant })).filter((r) => r.result === 'won').map((r) => r.time).sort((x, y) => x - y);
        points[lv.id] = +p.toFixed(2);
        stars[lv.id] = Math.min(w.id >= 10 ? 300 : 240, Math.max(60, Math.ceil(((times[0] || 180) * 0.95) / 5) * 5));
        console.log(`${lv.id.padEnd(5)} ${lv.name.padEnd(34)} most ${most.toFixed(1).padStart(6)} set ${p.toFixed(1).padStart(6)}${eased ? ' eased ' + eased : ''}  wins ${times.length}/5  star ${stars[lv.id]}s`);
      }
      continue;
    }
    // The most each level's reference deck beats, then smoothed along the world (a median of five,
    // then never falling more than a little), so the climb is steady.
    const lvls = [], most = [];
    let from = 2;
    for (let n = 1; n <= w.levels; n++) {
      const lv = D.level(w.id, n);
      lvls.push(lv);
      most.push(strongest(lv, refDeck(w.id, n), from * 0.75));
      if (!lv.rule) from = most[most.length - 1];
    }
    // Each pattern is harder or easier at the same points (a champion has three times the stats, a
    // horde's enemies under half), so the climb is smoothed with each pattern's own lean taken out
    // and put back after. Levels with a rule (a smaller or weaker six) are left out of the
    // smoothing and kept at or under what their own six can beat.
    const use = lvls.map((lv) => !lv.rule);
    const med0 = nearMedian(most, use);
    const lean = {};
    for (const pat of new Set(lvls.map((lv) => lv.pattern))) {
      const r = lvls.map((lv, i) => [lv, i]).filter(([lv, i]) => use[i] && lv.pattern === pat).map(([, i]) => Math.log(most[i] / med0[i]));
      lean[pat] = r.length ? Math.exp(r.reduce((a, b) => a + b, 0) / r.length) : 1;
    }
    const med = nearMedian(most.map((m, i) => m / lean[lvls[i].pattern]), use);
    for (let i = 1; i < med.length; i++) med[i] = Math.max(med[i], med[i - 1] * 0.97);
    console.log('pattern lean', Object.entries(lean).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', '));
    for (let i = 0; i < lvls.length; i++) {
      const lv = lvls[i], n = i + 1, deck = refDeck(w.id, n);
      const aim = med[i] * lean[lv.pattern];
      let p = (lv.rule ? Math.min(most[i], aim) : aim) * margin(n, lv.boss, w.levels);
      // Every level winnable: three of five ways of playing must win, or it is eased.
      let eased = 0;
      while (!beats(lv, deck, p, 3, 5) && p > 2) { p *= 0.92; eased++; }
      const times = [0, 1, 2, 3, 4].map((variant) => play({ ...lv, points: p }, deck, { variant })).filter((r) => r.result === 'won').map((r) => r.time).sort((x, y) => x - y);
      points[lv.id] = +p.toFixed(2);
      // Stars are hard to earn (Sam, 18 Nov: the times were too long): under the bot's fastest win,
      // never more than two and a half minutes.
      stars[lv.id] = Math.min(150, Math.max(40, Math.ceil(((times[0] || 120) * 0.9) / 5) * 5));
      console.log(`${lv.id.padEnd(5)} ${lv.pattern.padEnd(9)}${(lv.rule ? lv.rule.kind : '').padEnd(7)} most ${most[i].toFixed(1).padStart(6)} smooth ${med[i].toFixed(1).padStart(6)} set ${p.toFixed(1).padStart(6)}${eased ? ' eased ' + eased : ''}  wins ${times.length}/5  star ${stars[lv.id]}s`);
    }
  }
  // Each world's numbers to tools/calib/world-N.json; then all of them into battle_levels.js.
  fs.mkdirSync(path.join(root, 'tools', 'calib'), { recursive: true });
  for (const w of D.WORLDS) {
    if (only && w.id !== only) continue;
    const pts = {}, st = {};
    for (const k of Object.keys(points)) if (k.startsWith(w.id + '-')) { pts[k] = points[k]; st[k] = stars[k]; }
    fs.writeFileSync(path.join(root, 'tools', 'calib', `world-${w.id}.json`), JSON.stringify({ points: pts, stars: st }));
  }
  merge();
} else if (isMain && process.argv.includes('--merge')) {
  merge();
} else if (isMain) {
  const rows = [];
  for (const w of D.WORLDS) {
    if (onlyWorld && w.id !== onlyWorld) continue;
    let fails = 0, easy = 0;
    for (let n = 1; n <= w.levels; n++) {
      const lv = D.level(w.id, n);
      const ref = play(lv, refDeck(w.id, n));
      const weak = play(lv, refDeck(w.id, n, -weaker));
      if (ref.result !== 'won') fails++;
      if (weak.result === 'won') easy++;
      const deck = refDeck(w.id, n).map((c) => `${T[c.id].tier}`).join(',');
      rows.push({ level: lv.id, points: +lv.points.toFixed(1), deck, ref, weak });
      console.log(`${lv.id.padEnd(5)} pts ${lv.points.toFixed(1).padStart(5)}${lv.boss ? ' BOSS' : '     '} deck T[${deck}] P${refDeck(w.id, n)[0].prestige}`.padEnd(48),
        `ref ${ref.result} ${String(ref.time).padStart(3)}s pile ${String(ref.pileLeft).padStart(4)}`.padEnd(30),
        `weaker ${weak.result} ${weak.time}s`);
    }
    console.log(`World ${w.id}: ${fails} levels lost with the reference deck, ${easy} of ${w.levels} won by a deck ${weaker} tiers weaker\n`);
  }
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(rows, null, 1));
}
