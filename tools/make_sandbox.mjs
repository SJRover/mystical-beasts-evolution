// Makes play-1.6.html: the game with everything unlocked and maxed, for Sam to play with (not shipped:
// build.js skips play-*.html). It is index.html with one script added first in <head> that
//   - keeps the sandbox's own save (every localStorage key gets a "sbx16:" prefix), so a real save in
//     the same browser is never read or touched;
//   - on the first open (or with ?reset on the address) builds a maxed save and reloads into it:
//     every beast unlocked, prestige 15 in both solar systems and the comet at its top prestige,
//     every upgrade and incubator, a huge pile of essence and shards, Ultimate Crates, the comet
//     open, every world and level of battle won with stars, every enemy met, every achievement,
//     perk and Folded Legend, the Snowman and the three Starborn owned, beasts at prestige 15;
//     (1.7) the Land of the Giants open at its top prestige with Colossal giants on its meadow, and
//     every titan owned;
//   - (1.7) tops up an older sandbox save on every open with anything new the maxed save would own;
//   - shows a small "Sandbox" tag with a button to start again from the maxed save.
// Run again (node tools/make_sandbox.mjs) after index.html changes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const sandbox = `<script>
// ===== SANDBOX 1.6 (tools/make_sandbox.mjs): its own save, everything unlocked and maxed. Not shipped. =====
(() => {
  const P = 'sbx16:', SAVE = 'mystic_beasts_evolution_save';
  const S = Storage.prototype, get = S.getItem, set = S.setItem, del = S.removeItem;
  S.getItem = function (k) { return get.call(this, P + k); };
  S.setItem = function (k, v) { return set.call(this, P + k, v); };
  S.removeItem = function (k) { return del.call(this, P + k); };
  if (/[?&]reset\\b/.test(location.search)) {
    for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.startsWith(P)) del.call(localStorage, k); }
    history.replaceState(null, '', location.pathname);
  }
  const needsMax = !localStorage.getItem(SAVE);

  /** The maxed save, built from the game's own tables once they have loaded. */
  function build() {
    const now = Date.now();
    // (Never the Wild Huntsman's hounds: they are only called up in battle.)
    const ids = Object.keys(BEAST_TEMPLATES).filter((id) => !BEAST_TEMPLATES[id].hound);
    const T = (id) => BEAST_TEMPLATES[id];
    const ups = {};
    for (const [k, c] of Object.entries(UPGRADE_CONFIGS)) ups[k] = c.maxLevel;
    const incubators = () => [0, 1, 2].map(() => ({ active: false, beastType: null, timer: 0, maxTime: 15, complete: false, isInfected: false, evolvedState: false }));
    // A meadow of the best: Tier 20s of the system, the Snowman and the Starborn in the Prime one.
    const spots = (n) => Array.from({ length: n }, (_, i) => ({ x: 14 + (i % 5) * 18, y: 30 + Math.floor(i / 5) * 22 }));
    const field = (list) => { const at = spots(list.length); return list.map((type, i) => ({ type, x: at[i].x, y: at[i].y, evolved: !!(T(type).evolutions && T(type).evolutions.length), infected: false, deathTimer: 45 })); };
    const top = (sys) => ids.filter((id) => { const t = T(id); return (t.system || 'prime') === sys && t.tier >= 18 && !t.comet && !t.giant && !t.limited && !t.relic && !t.boss && !/shadow_fiend|void_parasite/.test(id); }).sort((a, c) => T(c).tier - T(a).tier).slice(0, 10);
    const prime = top('prime'), lg = top('low_gravity');
    // (Elyrion, the Unparalleled Beast, never goes on a meadow.)
    const extras = [...ids.filter((id) => T(id).limited && !T(id).unparalleled && !T(id).tale), ...['cairn_colossus_20', 'starweaver_20', 'dusk_courser_20'].filter((id) => T(id))];
    const comets = ids.filter((id) => T(id).comet && T(id).tier === 20).slice(0, 12);
    const giants = ids.filter((id) => T(id).giant && !T(id).giant.titan && T(id).tier === 20).slice(0, 12);
    const branch = (prestige, list, sys) => ({ essence: 1e48, prestigeLevel: prestige, shopPurchases: {}, unlockedIncubators: [true, true, true], upgrades: { ...ups }, incubators: incubators(), beastsOnField: field(list) });
    // Battle: every world and level won with a star, every enemy met (and beaten plenty), every
    // achievement, perk and legend, every chest opened, beasts at prestige 15.
    const D = BATTLE_DATA;
    const bt = { v: 1, best: {}, stars: {}, seen: {}, bosses: {}, flawless: 30, fastest: 20, underdog: true, freeSpins: 20, starGifts: 999, chests: {}, ach: {}, decks: { prime: [], low_gravity: [] }, bestPrestige: {}, kills: {}, legends: {}, played: {}, crates: [], perkWon: {}, noComet: {}, howSeen: true, tipSeen: true, blitz: true, lowTierWin: true, xenoFlawless: true, cach: {} };
    for (const w of D.WORLDS) {
      bt.chests[w.id] = true;
      for (let n = 1; n <= w.levels; n++) {
        const id = w.id + '-' + n;
        bt.best[id] = 60; bt.stars[id] = true; bt.played[id] = true;
        if (w.id >= 7) bt.noComet[id] = true;
        try { if (D.level(w.id, n).boss) bt.bosses[id] = true; } catch (e) { /* skip */ }
      }
    }
    for (const e of D.ENEMY_LIST) { bt.seen[e.id] = true; bt.kills[e.id] = 999; }
    for (const a of D.ACHIEVEMENTS) bt.ach[a.id] = true;
    for (const p of D.PERKS) bt.perkWon[p.id] = true;
    for (const l of D.LEGEND_LIST) bt.legends[l.id] = true;
    if (typeof COMET !== 'undefined' && COMET.ACH) for (const a of COMET.ACH) bt.cach[a.id] = true;
    if (typeof GIANT_LAND !== 'undefined' && GIANT_LAND.ACH) for (const a of GIANT_LAND.ACH) bt.cach[a.id] = true;
    for (const id of ids) bt.bestPrestige[id] = 15;
    const limited = {};
    if (typeof LIMITED !== 'undefined') for (const e of LIMITED.EVENTS) limited[e.id] = { merge6: 1000, stars: [], trash15: 100, evolve6: 1, won: now, since: now };
    const starborn = {};
    if (typeof STARBORN !== 'undefined') for (const id of STARBORN.ORDER) starborn[id] = now;
    const titans = {};
    if (typeof GIANTS !== 'undefined') for (const id of GIANTS.TITAN_ORDER) titans[id] = now;
    // (1.7, Sam 8 Dec: the Unparalleled Beast, Elyrion, yours as well.)
    const unparalleled = typeof UNPARALLELED !== 'undefined' ? { [UNPARALLELED.ID]: now } : {};
    // (1.7: the seven beasts of the old tales, Challenge Dojo 1's rewards.)
    const tales = {};
    if (typeof TALES !== 'undefined') for (const id of TALES.ORDER) tales[id] = now;
    return {
      currentSolarSystem: 'prime', autoOpenCrates: true, autoCrateDrops: true, doubleEssenceEndTime: 0, rewardBoostUntil: 0, rewardBoostMult: 1.5,
      premiumCratesCount: 50, unlockedBeasts: ids, unlockedEvolved: ids.filter((id) => T(id).evolutions && T(id).evolutions.length),
      sanctuaryBeasts: [], trophyCounts: {}, t20MergesCount: 0, mergeStats: null, evolveProgress: {}, lastTrashedBeast: null, lastSaved: now,
      primeSystem: branch(PRESTIGE_MAX, [...prime.slice(0, 15 - extras.length), ...extras], 'prime'),
      lowGravitySystem: branch(PRESTIGE_MAX, lg, 'low_gravity'),
      cometSystem: branch(typeof COMET !== 'undefined' ? COMET.PRESTIGE_MAX : 10, comets, 'comet'),
      cometCocoons: [], cometShards: 1e7, cometStats: {}, limited, starborn, titans, unparalleled, tales, cometIntroSeen: true, cometEggBank: 0, cometUnlocked: true,
      giantsSystem: branch(typeof GIANT_LAND !== 'undefined' ? GIANT_LAND.PRESTIGE_MAX : 10, giants, 'giants'), giantsUnlocked: true, giantIntroSeen: true, giantCocoons: [], giantEggBank: 0, giantEggBank10: 0, giantStats: {},
      shardIncubator: null, shardFeedAt: 0, inBeastHub: false, beastHubBeasts: [], lastDailySpinDate: null, maxTimeSeen: now, isTutorialCompleted: true,
      battle: bt,
    };
  }

  // (1.7, Sam 8 Dec: "make sure I have it".) A sandbox save made before something new was added (Elyrion,
  // say) is topped up on every open: whatever the maxed save would own and this one does not is added,
  // and nothing it already has is changed. This runs before the game's own start (it was registered
  // first), when every script has loaded but the save has not been read yet.
  document.addEventListener('DOMContentLoaded', () => {
    if (needsMax) return;
    try {
      const cur = JSON.parse(localStorage.getItem(SAVE));
      if (!cur || typeof cur !== 'object') return;
      const m = build();
      let added = 0;
      const addList = (k) => { const have = new Set(cur[k] || []); for (const id of m[k] || []) if (!have.has(id)) { (cur[k] = cur[k] || []).push(id); added++; } };
      const addKeys = (to, from) => { for (const [k, v] of Object.entries(from || {})) if (!(k in to)) { to[k] = v; added++; } };
      addList('unlockedBeasts'); addList('unlockedEvolved');
      for (const k of ['starborn', 'titans', 'unparalleled', 'tales', 'limited']) addKeys(cur[k] = cur[k] || {}, m[k]);
      if (m.battle) {
        cur.battle = cur.battle || m.battle;
        for (const k of ['ach', 'cach', 'legends', 'perkWon', 'seen', 'kills', 'stars', 'best', 'played', 'chests', 'bosses', 'noComet', 'bestPrestige']) addKeys(cur.battle[k] = cur.battle[k] || {}, m.battle[k]);
      }
      if (added) { localStorage.setItem(SAVE, JSON.stringify(cur)); console.log('sandbox: topped up ' + added + ' new things'); }
    } catch (e) { console.warn('sandbox top-up skipped', e); }
  });

  window.addEventListener('load', () => {
    if (needsMax) {
      const wait = setInterval(() => {
        if (typeof state === 'undefined' || typeof BATTLE_DATA === 'undefined' || typeof UPGRADE_CONFIGS === 'undefined') return;
        clearInterval(wait);
        state.isResetting = true; // (so the game's own save cannot write over this one)
        localStorage.setItem(SAVE, JSON.stringify(build()));
        location.reload();
      }, 150);
      return;
    }
    // The tag: what this is, and a way back to the maxed save.
    const tag = document.createElement('div');
    tag.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:2147483000;display:flex;gap:6px;align-items:center;padding:4px 6px 4px 10px;border-radius:12px;background:rgba(20,16,40,0.85);border:1px solid rgba(190,160,255,0.6);color:#e8dcff;font:700 11px sans-serif;pointer-events:auto';
    tag.innerHTML = 'Sandbox 1.6 <button style="font:700 10px sans-serif;padding:3px 7px;border-radius:8px;border:1px solid #c8a0ff;background:#3a2a6a;color:#fff;cursor:pointer">Max again</button>';
    let armed = false;
    tag.querySelector('button').addEventListener('click', (ev) => {
      ev.stopPropagation();
      const b = ev.currentTarget;
      if (!armed) { armed = true; b.textContent = 'Tap to confirm'; setTimeout(() => { armed = false; b.textContent = 'Max again'; }, 3000); return; }
      if (typeof state !== 'undefined') state.isResetting = true;
      location.href = location.pathname + '?reset';
    });
    document.body.appendChild(tag);
  });
})();
</script>`;

const out = html.replace(/<head>/i, `<head>\n  <!-- Merge Beasts 1.6 SANDBOX: made by tools/make_sandbox.mjs from index.html. Everything unlocked and maxed, its own save. Not shipped. -->\n  ${sandbox}`).replace(/<title>([^<]*)<\/title>/i, '<title>Merge Beasts 1.6 Sandbox</title>');
if (out === html) throw new Error('no <head> in index.html');
fs.writeFileSync(path.join(root, 'play-1.6.html'), out);
console.log('wrote play-1.6.html');
