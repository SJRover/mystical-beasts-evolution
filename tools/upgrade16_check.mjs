// The 1.5.2 -> 1.6 upgrade, the way a player gets it. Plays live 1.5.2 (checked out with
// `git worktree add --detach old152 530ee15`, served by the dev server at /old152/) into a save like
// Sam's on 30 Nov: Prime at prestige 14 with four evolved Tier 20s, then Low Gravity open, comet
// beasts in the battle six at an old tier, a few World 7 wins, the Snowman challenge under way. The
// save is put eight hours back, then 1.6 opens on it with the purchase plugin present, as on the
// phone, and reports whether the game came up, what the time away paid each system, and how the
// old six looks in the new picker.
// `node tools/upgrade16_check.mjs` (dev server on 5410; delete %TEMP%/mta-trailer-edge first).
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import os from 'node:os';
import path from 'node:path';

const { openTab } = await import(pathToFileURL('C:/Users/Samjo/OneDrive/Desktop/MineToAustralia/scripts/trailer/cdp.mjs').href);
const plugin = readFileSync(new URL('../node_modules/cordova-plugin-purchase/www/store.js', import.meta.url), 'utf8');
const t = await openTab({ width: 390, height: 844, scale: 1, mobile: true });

// 1. Live 1.5.2: a lived-in save made by its own code.
await t.send('Page.navigate', { url: 'http://localhost:5410/old152/index.html' });
await t.sleep(2500);
await t.evaluate(`localStorage.clear(); 1`);
await t.send('Page.navigate', { url: 'http://localhost:5410/old152/index.html?fresh=1' });
await t.sleep(6000);
const old = await t.evaluate(`(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  state.isTutorialCompleted = true;
  document.querySelectorAll('.tutorial-overlay, #tutorial-overlay, .modal-overlay.active').forEach((e) => e.remove());
  const T20 = (sys) => Object.values(BEAST_TEMPLATES).filter((t) => t.tier === 20 && (sys === 'prime' ? !t.system : t.system === sys) && !t.limited && !t.comet);
  state.beastsOnField.slice().forEach((b) => { if (b.dom) b.dom.remove(); });
  state.beastsOnField = [];
  state.prestigeLevel = 14; state.essence = 1e27;
  T20('prime').slice(0, 4).forEach((t, i) => spawnBeastOnField(t.id, 25 + i * 15, 50, true, false));
  for (let k = 1; k <= 18; k++) for (const s of ['grey_envoy', 'void_stalker', 'ouroboros']) if (!state.unlockedBeasts.includes(s + '_' + k)) state.unlockedBeasts.push(s + '_' + k);
  saveGame();
  warpToSolarSystem('low_gravity'); await sleep(800);
  state.prestigeLevel = 9; state.essence = 1e22;
  T20('low_gravity').slice(0, 3).forEach((t, i) => spawnBeastOnField(t.id, 30 + i * 15, 55, false, false));
  if (!state.cometSystem) state.cometSystem = { essence: 5e9, prestigeLevel: 3, shopPurchases: {}, unlockedIncubators: [false, false, false], upgrades: {}, incubators: [null, null, null], beastsOnField: [{ type: 'grey_envoy_12', x: 40, y: 40, evolved: false, infected: false }] };
  if (!state.battle) state.battle = { v: 1, best: {}, stars: {}, seen: {}, bosses: {}, flawless: 0, fastest: 0, underdog: false, freeSpins: 0, starGifts: 0, chests: {}, ach: {}, decks: {}, bestPrestige: {}, fury: false };
  state.battle.decks = Object.assign(state.battle.decks || {}, { any: ['grey_envoy_12', 'void_stalker_17', 'ouroboros_14', ...T20('prime').slice(0, 3).map((t) => t.id)] });
  for (const W of BATTLE_DATA.WORLDS.filter((w) => w.id <= 7)) for (let n = 1; n <= W.levels; n++) { state.battle.best[W.id + '-' + n] = 70; if (W.id === 7 && n % 2) state.battle.stars['7-' + n] = true; }
  state.limited = { snowman_2026: { merge6: 120, stars: ['7-1', '7-3'], trash15: 4, evolve6: 1, won: 0, since: Date.now() - 5 * 86400e3 } };
  saveGame();
  const all = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); all[k] = localStorage.getItem(k); }
  const s = JSON.parse(all.mystic_beasts_evolution_save);
  s.lastSaved = Date.now() - 8 * 3600e3;
  all.mystic_beasts_evolution_save = JSON.stringify(s);
  return { all, cur: s.currentSolarSystem, prime: [s.primeSystem.prestigeLevel, s.primeSystem.essence, s.primeSystem.beastsOnField.length], lg: [s.lowGravitySystem.prestigeLevel, s.lowGravitySystem.essence] };
})()`);
console.log('1.5.2 save:', JSON.stringify({ cur: old.cur, prime: old.prime, lg: old.lg }));
writeFileSync(path.join(os.tmpdir(), 'upgrade16_save.json'), JSON.stringify(old.all));
console.log('1.5.2 page errors:', t.errors.length ? t.errors : 'none');
await t.close();
await new Promise((r) => setTimeout(r, 4000));

// 2. 1.6 on that save, with the plugin, as on the phone.
const t2 = await openTab({ width: 390, height: 844, scale: 1, mobile: true });
await t2.send('Page.addScriptToEvaluateOnNewDocument', {
  source: `window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: {} };\n${plugin}\n` +
    `try { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); const s = ${JSON.stringify(JSON.stringify(old.all))}; for (const [k, v] of Object.entries(JSON.parse(s))) localStorage.setItem(k, v); sessionStorage.setItem('seeded', '1'); } } catch (e) {}`,
});
await t2.send('Page.navigate', { url: 'http://localhost:5410/?native=1' });
await t2.sleep(7000);
const r = await t2.evaluate(`(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const pop = [...document.querySelectorAll('.modal-overlay.active')].find((o) => o.querySelector('#offline-close-btn'));
  const out = {
    plugin: typeof CdvPurchase, beasts: document.querySelectorAll('.beast-container').length, here: state.currentSolarSystem,
    lgEssence: state.essence, primeEssence: state.primeSystem.essence, primeBar: Math.round(100 * state.primeSystem.essence / (function () { const p = state.prestigeLevel; state.prestigeLevel = state.primeSystem.prestigeLevel; const c = state.currentSolarSystem; state.currentSolarSystem = 'prime'; const v = getPrestigeTarget(); state.prestigeLevel = p; state.currentSolarSystem = c; return v; })()) + '%',
    popup: pop ? pop.innerText.replace(/\\s+/g, ' ') : 'none',
  };
  document.querySelectorAll('.modal-overlay.active').forEach((o) => o.remove());
  [...document.querySelectorAll('body > *')].filter((e) => e.innerText && e.innerText.includes('LIMITED NOW')).forEach((e) => e.remove());
  const m = document.getElementById('menu-toggle-btn'); if (m && getComputedStyle(m).display !== 'none') m.click(); await sleep(400);
  document.getElementById('tab-sanctuary').click(); await sleep(700);
  const w9 = document.querySelector('.bt-world[data-world="9"]'); out.world9 = w9 ? (w9.className + ' ' + w9.innerText.replace(/\\s+/g, ' ')).slice(0, 120) : 'none';
  document.querySelector('.bt-world[data-world="7"]').click(); await sleep(800);
  document.querySelector('.bt-level[data-n="2"]').click(); await sleep(1200);
  out.six = [...document.querySelectorAll('.bt-slot[data-id]')].map((s) => s.dataset.id).join(' ');
  out.eventStar = (document.querySelector('.bt-event-star') || {}).textContent || 'none';
  out.comets = [...document.querySelectorAll('.bt-pick[data-id]')].map((e) => e.dataset.id).filter((id) => (BEAST_TEMPLATES[id] || {}).comet).join(' ');
  return out;
})()`);
console.log('1.6:', JSON.stringify(r, null, 1));
console.log('1.6 page errors:', t2.errors.length ? t2.errors : 'none');
await t2.close();
process.exit(0);
