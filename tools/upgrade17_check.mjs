// The 1.6.1 -> 1.7 upgrade, the way a player gets it. Plays live 1.6.1 (checked out with
// `git worktree add --detach old161 6bb994b`, served by the dev server at /old161/) into a lived-in
// save: Prime and Low Gravity at prestige 15 with evolved Tier 20s (one sick with the plague), the
// comet reached with comet beasts on it, Worlds 1 to 9 won with every star, a battle six with comet
// beasts in it. The save is put eight hours back, then 1.7 opens on it with the purchase plugin
// present, as on the phone, and reports whether the game came up, what it says about the time away,
// the achievements, the Beastopedia's last sections, Worlds 10 and 11, and a World 10 level 7 battle
// played past the point where it used to freeze.
// `node tools/upgrade17_check.mjs` (dev server on 5410; delete %TEMP%/mta-trailer-edge first).
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const { openTab } = await import(pathToFileURL('C:/Users/Samjo/OneDrive/Desktop/MineToAustralia/scripts/trailer/cdp.mjs').href);
const plugin = readFileSync(new URL('../node_modules/cordova-plugin-purchase/www/store.js', import.meta.url), 'utf8');
const t = await openTab({ width: 390, height: 844, scale: 1, mobile: true });

// 1. Live 1.6.1: a lived-in save made by its own code.
await t.send('Page.navigate', { url: 'http://localhost:5410/old161/index.html' });
await t.sleep(2500);
await t.evaluate(`localStorage.clear(); 1`);
await t.send('Page.navigate', { url: 'http://localhost:5410/old161/index.html?fresh=1' });
await t.sleep(6000);
const old = await t.evaluate(`(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  state.isTutorialCompleted = true;
  document.querySelectorAll('.tutorial-overlay, #tutorial-overlay, .modal-overlay.active').forEach((e) => e.remove());
  const T20 = (sys) => Object.values(BEAST_TEMPLATES).filter((t) => t.tier === 20 && (sys === 'prime' ? !t.system : t.system === sys) && !t.limited && !t.comet && !t.relic);
  const clear = () => { state.beastsOnField.slice().forEach((b) => { if (b.dom) b.dom.remove(); }); state.beastsOnField = []; };
  clear();
  state.prestigeLevel = 15; state.essence = 1e30;
  T20('prime').slice(0, 4).forEach((t, i) => spawnBeastOnField(t.id, 25 + i * 15, 50, true, false));
  spawnBeastOnField('ember', 70, 70, false, true);
  saveGame();
  warpToSolarSystem('low_gravity'); await sleep(800);
  clear();
  state.prestigeLevel = 15; state.essence = 1e28;
  T20('low_gravity').slice(0, 3).forEach((t, i) => spawnBeastOnField(t.id, 30 + i * 15, 55, false, false));
  saveGame();
  let comet = 'not reached';
  try { warpToSolarSystem('comet'); await sleep(1000); comet = state.currentSolarSystem; clear(); ['grey_envoy_12', 'void_stalker_9', 'ouroboros_14'].forEach((id, i) => { spawnBeastOnField(id, 30 + i * 15, 45, false, false); if (!state.unlockedBeasts.includes(id)) state.unlockedBeasts.push(id); }); saveGame(); } catch (e) { comet = 'error ' + e.message; }
  if (!state.battle) state.battle = { v: 1, best: {}, stars: {}, seen: {}, bosses: {}, flawless: 0, fastest: 0, underdog: false, freeSpins: 0, starGifts: 0, chests: {}, ach: {}, decks: {}, bestPrestige: {}, fury: false };
  for (const W of BATTLE_DATA.WORLDS) for (let n = 1; n <= W.levels; n++) { state.battle.best[W.id + '-' + n] = 70; state.battle.stars[W.id + '-' + n] = true; }
  state.battle.decks = Object.assign(state.battle.decks || {}, { any: ['grey_envoy_12', 'void_stalker_9', 'ouroboros_14', ...T20('prime').slice(0, 3).map((t) => t.id)] });
  saveGame();
  const all = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); all[k] = localStorage.getItem(k); }
  const s = JSON.parse(all.mystic_beasts_evolution_save);
  s.lastSaved = Date.now() - 8 * 3600e3;
  all.mystic_beasts_evolution_save = JSON.stringify(s);
  return { all, cur: s.currentSolarSystem, comet, worlds: BATTLE_DATA.WORLDS.length, stars: Object.keys(state.battle.stars).length };
})()`);
console.log('1.6.1 save:', JSON.stringify({ cur: old.cur, comet: old.comet, worlds: old.worlds, stars: old.stars }));
console.log('1.6.1 page errors:', t.errors.length ? t.errors : 'none');
await t.close();
await new Promise((r) => setTimeout(r, 4000));

// 2. 1.7 on that save, with the plugin, as on the phone.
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
  const out = { plugin: typeof CdvPurchase, here: state.currentSolarSystem, beasts: document.querySelectorAll('.beast-container').length, popup: pop ? pop.innerText.replace(/\\s+/g, ' ').slice(0, 300) : 'none' };
  // (Closed, not removed: the discovery popup is one of them and is used again.)
  document.querySelectorAll('.modal-overlay.active').forEach((o) => o.classList.remove('active'));
  [...document.querySelectorAll('body > *')].filter((e) => e.innerText && e.innerText.includes('LIMITED NOW')).forEach((e) => e.remove());
  out.achButton = (document.querySelector('#bt-open-ach') || {}).textContent || 'not drawn yet';
  BATTLE.openAchievements('battle'); await sleep(400);
  out.achHeads = [...document.querySelectorAll('.bt-sheet .bt-system')].map((h) => h.textContent.trim().replace(/\\s+/g, ' ')).slice(-6);
  out.achTabs = [...document.querySelectorAll('.bt-ach-tabs button')].map((b) => b.textContent).join(' ');
  BATTLE.closeSheets();
  renderBeastopedia(); out.pediaTail = [...document.querySelectorAll('#beastopedia-grid .beastopedia-section-head')].map((h) => h.textContent.trim().replace(/\\s+/g, ' ').slice(0, 30)).slice(-3);
  const w10 = BATTLE_DATA.WORLDS.find((w) => w.id === 10);
  BATTLE.openWorld(w10); await sleep(500);
  out.chest10 = ([...document.querySelectorAll('.bt-chest')].pop() || {}).textContent?.replace(/\\s+/g, ' ').trim().slice(0, 100);
  BATTLE.closeSheets();
  BATTLE.openLevel(w10, 7); await sleep(600);
  out.six = [...document.querySelectorAll('.bt-slot[data-id]')].map((s) => s.dataset.id).join(' ');
  const go = [...document.querySelectorAll('button')].find((b) => /Battle!/.test(b.textContent));
  if (go) go.click();
  await sleep(800);
  // (A first battle shows How to play first.)
  const ok = document.querySelector('.bt-how [data-a=ok]'); if (ok) { ok.click(); await sleep(400); }
  document.querySelectorAll('.modal-overlay.active').forEach((o) => o.classList.remove('active'));
  await sleep(1500);
  const lanes = [0.3, 0.7, 0.5, 0.18, 0.82]; let lane = 0;
  const ap = setInterval(() => { const b = BATTLE.run && BATTLE.run.battle; if (!b || b.result) return; for (let i = 0; i < b.cards.length; i++) if (b.canDeploy(i)) b.deploy(i, lanes[lane++ % lanes.length]); }, 250);
  await sleep(32000);
  clearInterval(ap);
  const b = BATTLE.run && BATTLE.run.battle;
  out.battle = b ? { level: b.level.id, time: +b.time.toFixed(1), result: b.result || 'going', gunnersFired: b.units.filter((u) => u.tower).flatMap((u) => u.defs).filter((d) => d.k === 'gunner' && d.last > 0).length, dpr: BATTLE.run.dpr } : 'no battle';
  out.prime = (() => { const s = state.currentSolarSystem === 'prime' ? state : state.primeSystem; return s ? { prestige: s.prestigeLevel, sick: (s.beastsOnField || []).filter((x) => x.infected).length } : null; })();
  return out;
})()`);
console.log('1.7:', JSON.stringify(r, null, 1));
console.log('1.7 page errors:', t2.errors.length ? t2.errors : 'none');
await t2.close();
process.exit(0);
