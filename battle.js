/**
 * Merge Beasts battle mode (1.4): the Battle tab, the world and level screens, the deck, the
 * battle itself on a canvas, the results and rewards, the foe wiki and the battle achievements.
 * The rules are battle_engine.js, the numbers battle_data.js, the enemies' look enemies.js and the
 * sounds battle_audio.js. Saved under state.battle (one new key; nothing else in the save changes).
 */
const BATTLE = (() => {
  const D = BATTLE_DATA, BE = BattleEngine;
  const W = BE.ARENA.w, H = BE.ARENA.h;
  const RANK = ['COMMON', 'RARE', 'SUPER_RARE', 'ULTRA_RARE', 'LEGENDARY', 'GODLY', 'DARK_MATTER'];
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const sfx = (k) => { if (typeof BATTLE_SFX !== 'undefined') BATTLE_SFX.play(k); };
  const click = () => { if (typeof audio !== 'undefined' && audio) audio.playClick(); };

  // ================================================================== saved progress
  function B() {
    if (!state.battle) state.battle = { v: 1, best: {}, stars: {}, seen: {}, bosses: {}, flawless: 0, fastest: 0, underdog: false, freeSpins: 0, starGifts: 0, chests: {}, ach: {}, decks: { prime: [], low_gravity: [] }, bestPrestige: {}, fury: false };
    const b = state.battle;
    for (const k of ['best', 'stars', 'seen', 'bosses', 'chests', 'ach', 'bestPrestige', 'kills', 'legends', 'played']) b[k] = b[k] || {};
    b.decks = b.decks || { prime: [], low_gravity: [] };
    // Premium crates won in battle and not opened yet: the highest tier each can hold (1.6.2: or
    // { cap, cometMin }, World 7's chest crate, which hatches at cometMin or higher on the comet).
    b.crates = b.crates || [];
    return b;
  }
  function sysPrestige(sys) {
    if (sys === state.currentSolarSystem) return state.prestigeLevel || 0;
    const branch = sys === 'prime' ? state.primeSystem : sys === 'comet' ? state.cometSystem : sys === 'giants' ? state.giantsSystem : state.lowGravitySystem;
    return (branch && branch.prestigeLevel) || 0;
  }
  /** A beast has been on your field at this prestige: its battle version is at least that. */
  function noteOwned(id) {
    if (!id || state.inBeastHub || !D.canBattle(id) || D.LEGENDS[id]) return;
    const p = Math.min(15, sysPrestige(D.systemOf(id)));
    const b = B();
    if ((b.bestPrestige[id] || 0) < p) b.bestPrestige[id] = p;
  }
  // (1.6, Sam 30 Nov: a Starborn has no prestige; it is won by its own achievement.)
  // (1.6, Sam 1 Dec: the comet's prestige now clears its meadow, and comet beasts won as rewards never
  // live there, so a comet beast battles at your comet prestige, as all of them did when the meadow
  // kept them, or at the prestige it lived on the meadow at, if that was higher.)
  const prestigeOf = (id) => {
    const t = D.T(id) || {};
    if (t.starborn || t.titan || t.unparalleled || t.tale) return 0;
    const own = B().bestPrestige[id] || 0;
    return Math.min(15, t.comet ? Math.max(own, sysPrestige('comet')) : t.giant ? Math.max(own, sysPrestige('giants')) : own);
  };
  /** Folded Legends you have won: they battle in every world, Prime and Low Gravity. */
  const legendsOwned = () => D.LEGEND_LIST.map((l) => l.id).filter((id) => B().legends[id]);
  // Beasts of the world's system, the Relics (merge rewards, every world) and the Folded Legends.
  // (World 7: every system's beasts.)
  // (1.6, Sam 30 Nov: the Starborn, World 9's rewards, battle only in the Mutant Worlds, like comet beasts.)
  // (1.7, Sam 8 Dec: Elyrion, the Unparalleled Beast, battles in every world, the first six too.)
  const owned = (sys) => stageTops([...state.unlockedBeasts.filter((id) => D.canBattle(id) && !(D.T(id) || {}).hound && (sys === 'any' || D.systemOf(id) === sys || D.systemOf(id) === 'any') && !D.LEGENDS[id] && !(sys !== 'any' && ((D.T(id) || {}).starborn || ((D.T(id) || {}).giant && !(D.T(id) || {}).unparalleled)))), ...legendsOwned()]);
  /**
   * 1.6 (Sam, 29 Nov): of each comet species only four battle, the highest tier you have reached of
   * each of its life stages (Hatchling, Young, Adult and Ascended), instead of all twenty tiers.
   */
  // (1.7: a giant species the same way, by its four stages.)
  const stageKey = (id) => { const c = (D.T(id) || {}).comet || (D.T(id) || {}).giant; return c && c.species ? `${c.species}|${c.stage}` : null; };
  function stageTops(ids) {
    const top = {};
    for (const id of ids) { const k = stageKey(id); if (k && (!top[k] || D.T(top[k]).tier < D.T(id).tier)) top[k] = id; }
    return ids.filter((id) => { const k = stageKey(id); return !k || top[k] === id; });
  }
  /** A comet beast in a saved six moves up to the highest tier of its stage you have now. */
  const toStageTop = (id, pool) => { const k = stageKey(id); return (k && pool.find((x) => stageKey(x) === k)) || id; };
  const STAGE_NAME = ['', 'Hatchling', 'Young', 'Adult', 'Ascended'];
  const cleared = (id) => !!B().best[id];
  // 1.7 (Sam, 8 Dec): the Challenge Dojos (dojo.js) are kept as worlds, open from the start, but never
  // counted as worlds: their wins and stars stay out of the totals and the star gates.
  const dojoKey = (k) => typeof DOJO !== 'undefined' && !!DOJO && DOJO.isDojoId(k);
  const notDojo = (keys) => keys.filter((k) => !dojoKey(k));
  /** Whether you have reached the Low Gravity solar system (its warp portal opens at Prime prestige 9). */
  const reachedLowGravity = () => state.currentSolarSystem === 'low_gravity' || ((state.primeSystem && state.primeSystem.prestigeLevel) || 0) >= 9 || (state.currentSolarSystem === 'prime' && state.prestigeLevel >= 9);
  /**
   * World 1 is open from the start, and each world after the one before it. World 4 (the first
   * Low Gravity world) opens once you have reached that system and won World 1: waiting for the
   * end of World 3 would keep most players out of it.
   */
  /** 1.7 (Sam, 3 Dec): World 10, the Celestial Shogunate, opens at 250 stars (there are 300 in Worlds 1 to 9). */
  const W10_STARS = 250;
  const starCount = () => notDojo(Object.keys(B().stars)).length;
  const worldOpen = (w) => {
    if (w.id === 1 || w.dojo) return true;
    if (w.id >= 10) return starCount() >= W10_STARS; // (World 11 too: Sam, 4 Dec)
    // 1.5 (Sam, 24 Nov): World 7 opens once Worlds 1 and 4 are won in full, early, so players see
    // the fights to come; World 8 once World 7 is won (1.5.2: the comet no longer needed).
    if (w.id === 7) return [1, 4].every((k) => cleared(`${k}-${D.WORLDS[k - 1].levels}`));
    if (w.id === 8) return cleared('7-20'); // (1.5.2, Sam: no need to reach the comet first)
    if (w.id === 9) return cleared('7-20'); // (1.6, Sam: World 9, the Xeno Dominion, once World 7 is won)
    if (w.id === 4) return reachedLowGravity() && cleared(`1-${D.WORLDS[0].levels}`);
    return cleared(`${w.id - 1}-${D.WORLDS[w.id - 2].levels}`);
  };
  const cometReached = () => !!(state.cometUnlocked || (typeof COMET !== 'undefined' && COMET.unlocked && COMET.unlocked()));
  const lockText = (w) => (w.id >= 10 ? `Earn ${W10_STARS} stars to open (you have ${starCount()})` : w.id === 7 ? 'Defeat Worlds 1 and 4 to open' : w.id === 9 ? 'Defeat World 7 to open' : w.id === 8 ? 'Defeat World 7 to open' : w.id === 4 ? 'Reach the Low Gravity system and defeat World 1 to open' : `Defeat World ${w.id - 1} to open`);
  /** Any level you have won stays open to play again; the next one opens when you win the one before. */
  const levelOpen = (w, n) => worldOpen(w) && (n === 1 || cleared(`${w.id}-${n}`) || cleared(`${w.id}-${n - 1}`));
  function totals() {
    const b = B();
    let worlds = 0, lgWorlds = 0;
    for (const w of D.WORLDS) if (cleared(`${w.id}-${w.levels}`)) { if (w.system === 'prime') worlds++; else if (w.system === 'low_gravity') lgWorlds++; }
    // Kills, by kind of enemy, by world and by the enemy itself (for the legends' challenges).
    const killsByRole = {}, killsByWorld = {};
    let kills = 0;
    for (const [id, c] of Object.entries(b.kills)) {
      const e = D.ENEMIES[id];
      if (!e) continue;
      kills += c;
      killsByRole[e.role] = (killsByRole[e.role] || 0) + c;
      killsByWorld[e.world] = (killsByWorld[e.world] || 0) + c;
    }
    const achTotal = D.ACHIEVEMENTS.filter((a) => a.id !== 'all_ach').length;
    const achDone = D.ACHIEVEMENTS.filter((a) => a.id !== 'all_ach' && b.ach[a.id]).length;
    return {
      clears: notDojo(Object.keys(b.best)).length, stars: notDojo(Object.keys(b.stars)).length, bosses: notDojo(Object.keys(b.bosses)).length,
      dojoClears: Object.keys(b.best).filter(dojoKey).length, dojoStars: Object.keys(b.stars).filter(dojoKey).length,
      worlds, lgWorlds, seen: Object.keys(b.seen).length, flawless: b.flawless || 0, fastest: b.fastest || 0, underdog: !!b.underdog,
      kills, killsOf: b.kills, killsByRole, killsByWorld, lowTierWin: !!b.lowTierWin, achDone, achTotal, blitz: !!b.blitz, perkWon: b.perkWon || {},
      // 1.5: World 7 won, and how many of its ten bosses beaten (the twins count as one).
      w7: cleared('7-20') ? 1 : 0,
      mutantBosses: new Set(Object.keys(b.kills).filter((id) => D.ENEMIES[id] && D.ENEMIES[id].role === 'mutant' && D.ENEMIES[id].world === 7).map((id) => (id === 'twin_luna' ? 'twin_sol' : id))).size,
      // (World 8: won, and its eleven giants beaten: the three Wardens count as one, the lesser abominations not at all.)
      w8: cleared('8-20') ? 1 : 0,
      // (1.6, World 9: won; its nine bosses (Zorvax counts once); its stars; its levels won without a comet beast; its wave battles.)
      w9: cleared('9-20') ? 1 : 0,
      w9clears: Object.keys(b.best).filter((k) => k.startsWith('9-')).length,
      w9stars: Object.keys(b.stars).filter((k) => k.startsWith('9-')).length,
      w9pure: Object.keys(b.noComet || {}).filter((k) => k.startsWith('9-')).length,
      xenoBosses: new Set(Object.keys(b.kills).filter((id) => D.ENEMIES[id] && D.ENEMIES[id].role === 'mutant' && D.ENEMIES[id].world === 9).map((id) => (id === 'zorvax_pilot' ? 'zorvax' : id))).size,
      xenoWaves: D.WORLDS[8] ? Array.from({ length: D.WORLDS[8].levels }, (_, i) => i + 1).filter((n) => cleared(`9-${n}`) && D.level(9, n).waves).length : 0,
      xenoFlawless: !!b.xenoFlawless,
      apexBosses: new Set(Object.keys(b.kills).filter((id) => D.ENEMIES[id] && D.ENEMIES[id].role === 'mutant' && D.ENEMIES[id].world === 8 && id !== 'lesser_abomination').map((id) => (id.startsWith('warden_') ? 'wardens' : id))).size,
    };
  }

  // ================================================================== pictures
  const pics = new Map();
  /** A beast's picture (a data URL), made once; a Folded Legend's from legends_art.js. */
  function beastPic(id, px = 160, evolved = false) {
    const key = id + '|' + px + (evolved ? '|e' : '');
    // Battle sprites (256) first: the battle waits for them.
    if (!pics.has(key)) pics.set(key, D.LEGENDS[id] ? LEGEND_ART.picture(id, px, false) : ART.picture('beast', id, !!evolved, false, px, true, true, px >= 256));
    return pics.get(key);
  }
  const picReady = new Map();
  /** Set an img to a beast's picture: at once if it is made, else when made. */
  function fillPic(img, px) {
    const id = img.dataset.pic, evo = !!img.dataset.evo, key = id + '|' + px + (evo ? '|e' : '');
    if (picReady.has(key)) { img.src = picReady.get(key); return; }
    beastPic(id, px, evo).then((u) => { picReady.set(key, u); img.src = u; });
  }
  /**
   * An enemy's picture as an img: at once if it is made, else a blank one that fillStills() fills
   * when it scrolls into view, a few between frames (the Foe Wiki holds 192).
   */
  const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  function stillImg(id, size, sil = false, cls = '') {
    const ready = ENEMY_ART.stillReady(id, size, !!sil);
    return ready ? `<img${cls ? ` class="${cls}"` : ''} src="${ready}" alt="">` : `<img${cls ? ` class="${cls}"` : ''} data-still="${id}|${size}|${sil ? 1 : 0}" src="${BLANK}" alt="">`;
  }
  function fillStills(root) {
    const imgs = root.querySelectorAll('img[data-still]');
    if (!imgs.length) return;
    const paint = (img) => ART.queuePaint(() => { if (!img.isConnected) return; const [id, size, sil] = img.dataset.still.split('|'); img.src = ENEMY_ART.still(id, Number(size), sil === '1'); img.removeAttribute('data-still'); });
    if (typeof IntersectionObserver !== 'function') { imgs.forEach(paint); return; }
    const io = new IntersectionObserver((ents) => { for (const en of ents) if (en.isIntersecting) { io.unobserve(en.target); paint(en.target); } }, { rootMargin: '300px 0px' });
    imgs.forEach((img) => io.observe(img));
  }
  /** A deck entry: a beast's id, with a star on the end for its evolved form. */
  const baseOf = (x) => String(x).replace(/\*$/, '');
  const isEvo = (x) => String(x).endsWith('*');
  const evolvedOwned = (id) => !D.LEGENDS[id] && ((state.unlockedEvolved || []).includes(id));
  // (1.5: a comet beast has a special from Tier 10 without evolving.)
  // (A comet or limited beast has a special only where the game gives it one: Tier 10 and up, or the
  // Snowman's; marked evolved or not. A low comet beast in a special slot broke the deck screen.)
  const specialOwned = (id) => { const t = BEAST_TEMPLATES[id] || {}; return t.comet || t.limited ? !!D.abilityOf(id) : evolvedOwned(id); };
  /** How a beast or enemy fights, as a little label. */
  const KIND = { single: ['⚔️', 'Single'], area: ['💥', 'Area'], ranged: ['🎯', 'Ranged'], giant: ['🗿', 'Giant'] };
  const kindChip = (k) => `<span class="bt-kindchip ${k}">${KIND[k][0]} ${KIND[k][1]}</span>`;
  function rarityColour(id) { const t = D.T(id); return (RARITIES[t.rarity] || {}).color || '#fff'; }
  function statChips(s) {
    return `<span class="bt-stat atk">ATK ${s.atk}</span><span class="bt-stat hp">HP ${s.hp}</span><span class="bt-stat spd">SPD ${s.spd}</span><span class="bt-stat rng">RNG ${s.rng}</span>`;
  }
  const miniStats = (s) => `<i class="atk">A${s.atk}</i><i class="hp">H${s.hp}</i><i class="spd">S${s.spd}</i><i class="rng">R${s.rng}</i>`;
  const heartsHtml = (d) => { let s = ''; for (let i = 1; i <= 5; i++) s += `<span class="bt-dstar ${d >= i ? 'full' : d >= i - 0.5 ? 'half' : ''}">★</span>`; return s; };
  const RULE_ICON = { quick: '⏱', range: '🎯', speed: '💨', rarity: '◇', three: '3', slow: '🐢', few: '5', tough: '❤', spring: '💧' };
  /** The four patterns unlike the rest get a badge on their level's tile. */
  const PATTERN_ICON = { champion: '👑', horde: '👥', fortress: '🏰', tide: '🌊' };
  function ruleText(rule) {
    const v = rule.value;
    return {
      quick: `Only beasts that recharge in ${v} seconds or less (Tier ${v} and below).`,
      range: `Only beasts with Range ${v} or more.`,
      speed: `Only beasts with Speed ${v} or more.`,
      rarity: 'Only Common and Rare beasts.',
      three: 'Three beasts at most.',
      slow: 'Every card takes twice as long to recharge, so choose each one with care.',
      few: 'At most five of your beasts on the field at once.',
      tough: `Only beasts with Health ${v} or more.`,
    }[rule.kind];
  }
  const PERK_SVG = {
    fury: '<path d="M24 4C28 12 36 16 36 28C36 38 30 44 24 44C18 44 12 38 12 29C12 22 16 18 19 14C19 20 21 23 24 24C22 16 22 10 24 4Z" fill="#ff7a2a" stroke="#4a1a00" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 22C27 27 30 30 30 35C30 39 27 42 24 42C21 42 18 39 18 35C18 31 21 29 24 22Z" fill="#ffd43b"/><path d="M16 30C16 26 18 23 20 21" stroke="#ffe8a0" stroke-width="2" fill="none" stroke-linecap="round"/>',
    rally: '<path d="M14 10H32C32 18 26 21 26 24C26 27 32 30 32 38H14C14 30 20 27 20 24C20 21 14 18 14 10Z" fill="#cfefff" stroke="#2a1a0a" stroke-width="2.2" stroke-linejoin="round"/><path d="M17 13H29C28 18 24 20 23 23C22 20 18 18 17 13Z" fill="#ffd43b"/><path d="M16 37C17 32 21 30 23 29C25 30 29 32 30 37Z" fill="#ffd43b"/><rect x="10" y="5" width="26" height="5" rx="2" fill="#8a5a2a" stroke="#2a1a0a" stroke-width="2"/><rect x="10" y="38" width="26" height="5" rx="2" fill="#8a5a2a" stroke="#2a1a0a" stroke-width="2"/><path d="M36 17l5 7l-5 7M31 17l5 7l-5 7" stroke="#5cc8ff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    fortify: '<path d="M24 4L40 10V22C40 33 33 40 24 44C15 40 8 33 8 22V10Z" fill="#3a8aff" stroke="#10204a" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 8L36 12.5V22C36 31 31 36.5 24 40Z" fill="#2a6ad8"/><circle cx="24" cy="23" r="8" fill="#ffd43b" stroke="#8a5a00" stroke-width="2"/><circle cx="24" cy="23" r="4.2" fill="none" stroke="#c8901a" stroke-width="1.8"/>',
    wellspring: '<path d="M24 32V15" stroke="#5cc8ff" stroke-width="4" stroke-linecap="round"/><path d="M24 15C18 13 14 18 13 27M24 15C30 13 34 18 35 27" stroke="#9ae6ff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M24 3C27 7 28 9 28 11A4 4 0 0 1 20 11C20 9 21 7 24 3Z" fill="#5cc8ff" stroke="#10304a" stroke-width="1.8"/><path d="M9 33H39L36 43H12Z" fill="#9a9ab8" stroke="#2a2a3a" stroke-width="2.2" stroke-linejoin="round"/><ellipse cx="24" cy="33" rx="15" ry="3.6" fill="#5cc8ff" stroke="#2a2a3a" stroke-width="2"/>',
    deep_pool: '<path d="M24 4C31 14 38 21 38 30A14 14 0 0 1 10 30C10 21 17 14 24 4Z" fill="#2a6ad8" stroke="#0a1a4a" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 28q3-3 6 0t6 0t6 0t6 0" stroke="#9ae6ff" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M13 34q3-3 6 0t6 0t6 0t5 0" stroke="#5cc8ff" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M19 15C17 18 16 20 15.5 22" stroke="#cfefff" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  };
  const perkIcon = (id) => `<svg class="bt-perk-svg" viewBox="0 0 48 48" aria-hidden="true">${PERK_SVG[id] || ''}</svg>`;
  const PERK_LOOK = {
    fury: { icon: '🔥', short: 'Heavy hit every 3rd swing' },
    rally: { icon: '⏩', short: 'Cards rest 25% less' },
    fortify: { icon: '🛡', short: 'Your pile lasts 20 s' },
    wellspring: { icon: '💧', short: 'Mana fills 25% faster' },
    deep_pool: { icon: '🌊', short: 'Hold 65 mana' },
  };

  /**
   * A little painting of a world for its card on the Battle tab: its sky and ground, something of
   * its place (a castle, a crashed ship, Earth over the moon...) and three of its people, the boss
   * behind. Made once.
   */
  const worldArts = new Map();
  function worldArt(w) {
    if (worldArts.has(w.id)) return worldArts.get(w.id);
    const c = document.createElement('canvas');
    c.width = 240; c.height = 180;
    const g = c.getContext('2d');
    const r = D.seeded(D.hash('worldart|' + w.id));
    const LOOK = {
      shadow: { sky: ['#140f26', '#3b2a5e'], ground: ['#2f4a44', '#16231f'] },
      kingdom: { sky: ['#5aa0e0', '#cfe8ff'], ground: ['#7cab55', '#466e2e'] },
      invasion: { sky: ['#1e0a14', '#b0482a'], ground: ['#8a5a34', '#3e2414'] },
      moon: { sky: ['#03040a', '#1c2038'], ground: ['#a4a8b8', '#5a5e70'] },
      rings: { sky: ['#06071a', '#2e2458'], ground: ['#6a5644', '#2a2018'] },
      eclipse: { sky: ['#040208', '#30143e'], ground: ['#3c2654', '#160c24'] },
      mutants: { sky: ['#07020f', '#3a1450'], ground: ['#3a2a3a', '#120a14'] },
      abyss: { sky: ['#020008', '#2a0a3a'], ground: ['#241a2e', '#08040c'] },
      xeno: { sky: ['#01121a', '#0e4a5a'], ground: ['#1a4a48', '#062024'] },
      shogunate: { sky: ['#0a0414', '#5a1424'], ground: ['#2a1a22', '#0c0608'] },
      asgard: { sky: ['#030a18', '#123a4a'], ground: ['#8a9aac', '#3a4a5a'] },
      islands: { sky: ['#ff8a5a', '#ffd89a'], ground: ['#d8c080', '#9a8050'] },
    }[w.theme];
    const sky = g.createLinearGradient(0, 0, 0, 120);
    sky.addColorStop(0, LOOK.sky[0]); sky.addColorStop(1, LOOK.sky[1]);
    g.fillStyle = sky; g.fillRect(0, 0, 240, 180);
    // Stars over the dark worlds.
    if (['shadow', 'moon', 'rings', 'eclipse', 'invasion', 'mutants', 'abyss', 'xeno', 'shogunate', 'asgard'].includes(w.theme)) for (let i = 0; i < 40; i++) { g.globalAlpha = 0.3 + r() * 0.6; g.fillStyle = '#fff'; g.fillRect(r() * 240, r() * 100, 1.5, 1.5); }
    g.globalAlpha = 1;
    const disc = (x, y, rad, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill(); };
    const glowAt = (x, y, rad, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
    if (w.theme === 'shadow') {
      glowAt(190, 34, 40, 'rgba(220,210,255,0.5)'); disc(190, 34, 15, '#e8e0ff');
      g.strokeStyle = '#0b0912'; g.lineCap = 'round';
      for (const [x, h] of [[22, 70], [52, 52], [212, 64]]) { g.lineWidth = 6; g.beginPath(); g.moveTo(x, 130); g.lineTo(x, 130 - h); g.stroke(); g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x, 130 - h * (0.5 + i * 0.15)); g.lineTo(x + (i % 2 ? 18 : -18), 130 - h * (0.75 + i * 0.1)); g.stroke(); } }
    } else if (w.theme === 'kingdom') {
      disc(40, 30, 14, '#fff6c0');
      g.fillStyle = '#8a8a98';
      g.fillRect(120, 56, 90, 64); for (let x = 120; x < 210; x += 15) g.fillRect(x, 50, 9, 8);
      g.fillRect(108, 36, 26, 84); g.fillRect(196, 36, 26, 84);
      g.fillStyle = '#6a6a78'; g.fillRect(152, 84, 26, 36);
      g.fillStyle = '#c83a4a'; g.beginPath(); g.moveTo(121, 36); g.lineTo(121, 16); g.lineTo(140, 22); g.lineTo(121, 28); g.fill();
      g.beginPath(); g.moveTo(209, 36); g.lineTo(209, 16); g.lineTo(228, 22); g.lineTo(209, 28); g.fill();
    } else if (w.theme === 'invasion') {
      glowAt(80, 110, 70, 'rgba(255,140,60,0.5)');
      g.fillStyle = '#5a6270'; g.beginPath(); g.ellipse(170, 40, 46, 13, -0.2, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#9ad8ff'; g.beginPath(); g.ellipse(166, 32, 18, 10, -0.2, Math.PI, 0); g.fill();
      for (let i = 0; i < 5; i++) disc(134 + i * 18, 44 + i * -3, 3, i % 2 ? '#7aff5a' : '#ffd84a');
      g.fillStyle = 'rgba(120,255,90,0.25)'; g.beginPath(); g.moveTo(150, 48); g.lineTo(190, 48); g.lineTo(206, 130); g.lineTo(134, 130); g.fill();
    } else if (w.theme === 'moon') {
      disc(186, 40, 22, '#3a7ad8'); g.fillStyle = '#5ac85a'; g.beginPath(); g.ellipse(180, 36, 10, 7, 0.6, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(194, 48, 6, 4, 0.2, 0, Math.PI * 2); g.fill();
      glowAt(186, 40, 32, 'rgba(120,180,255,0.3)');
      g.fillStyle = 'rgba(200,232,255,0.3)'; g.strokeStyle = '#e8f4ff'; g.lineWidth = 2; g.beginPath(); g.ellipse(50, 122, 44, 30, 0, Math.PI, 0); g.fill(); g.stroke();
    } else if (w.theme === 'rings') {
      disc(170, 52, 30, '#d8a060'); g.fillStyle = 'rgba(160,100,50,0.5)'; g.fillRect(140, 46, 60, 6);
      g.strokeStyle = 'rgba(240,220,180,0.8)'; g.lineWidth = 4; g.beginPath(); g.ellipse(170, 52, 56, 13, -0.3, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#3a2a1a'; g.fillRect(28, 68, 6, 52); g.fillStyle = '#e8e0d0'; g.beginPath(); g.moveTo(34, 70); g.lineTo(70, 84); g.lineTo(34, 100); g.fill();
      g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(46, 84, 5, 0, Math.PI * 2); g.fill();
    } else if (w.theme === 'abyss') {
      // World 8: a violet rift torn across the sky, moons drifting by it.
      glowAt(120, 44, 130, 'rgba(176,106,255,0.35)');
      g.strokeStyle = '#e0c0ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 20); g.lineTo(84, 44); g.lineTo(112, 30); g.lineTo(150, 58); g.lineTo(204, 40); g.stroke();
      g.strokeStyle = 'rgba(176,106,255,0.6)'; g.lineWidth = 9; g.stroke();
      disc(206, 22, 9, '#c8c0d8'); disc(30, 52, 6, '#a8a0c0');
    } else if (w.theme === 'xeno') {
      // World 9: a ringed alien world and two moons, a landing ship's lights against the dusk.
      glowAt(66, 38, 90, 'rgba(122,240,255,0.3)');
      disc(66, 38, 22, '#2a8a8a'); g.fillStyle = 'rgba(200,255,240,0.35)'; g.beginPath(); g.ellipse(60, 32, 10, 6, 0.4, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(180,255,240,0.7)'; g.lineWidth = 3; g.beginPath(); g.ellipse(66, 38, 40, 9, -0.3, 0, Math.PI * 2); g.stroke();
      disc(200, 20, 6, '#e0c8ff'); disc(222, 38, 4, '#c8e8ff');
      g.fillStyle = '#3a4250'; g.beginPath(); g.ellipse(170, 64, 54, 12, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#5a6470'; g.beginPath(); g.ellipse(170, 58, 26, 9, 0, Math.PI, 0); g.fill();
      for (let i = 0; i < 7; i++) disc(125 + i * 15, 66, 2.5, i % 2 ? '#7af0ff' : '#e07aff');
      g.fillStyle = 'rgba(122,240,255,0.18)'; g.beginPath(); g.moveTo(156, 72); g.lineTo(184, 72); g.lineTo(206, 130); g.lineTo(134, 130); g.fill();
    } else if (w.theme === 'shogunate') {
      // World 10: a great pale moon with the floating citadel black against it, a vermilion torii, petals on the wind.
      glowAt(184, 44, 110, 'rgba(255,110,70,0.38)');
      glowAt(184, 44, 48, 'rgba(255,232,206,0.55)'); disc(184, 44, 32, '#ffe6c8');
      g.fillStyle = '#140a12';
      g.beginPath(); g.moveTo(134, 96); g.lineTo(234, 96); g.lineTo(216, 108); g.lineTo(192, 116); g.lineTo(164, 112); g.lineTo(144, 104); g.closePath(); g.fill();
      const tiers = [[96, 30], [84, 25], [74, 20], [65, 14]];
      for (const [y, w2] of tiers) { g.fillStyle = '#140a12'; g.fillRect(184 - w2 * 0.55, y - 10, w2 * 1.1, 10); g.beginPath(); g.moveTo(184 - w2, y - 8); g.quadraticCurveTo(184, y - 15, 184 + w2, y - 8); g.lineTo(184 + w2 * 0.66, y - 13); g.lineTo(184 - w2 * 0.66, y - 13); g.closePath(); g.fill(); }
      g.strokeStyle = '#ffd76a'; g.lineWidth = 1.2; for (const [y, w2] of tiers) { g.beginPath(); g.moveTo(184 - w2, y - 8); g.quadraticCurveTo(184, y - 15, 184 + w2, y - 8); g.stroke(); }
      for (const x of [146, 222]) { g.fillStyle = '#140a12'; g.fillRect(x - 6, 82, 12, 14); g.beginPath(); g.moveTo(x - 11, 83); g.quadraticCurveTo(x, 77, x + 11, 83); g.lineTo(x + 7, 79); g.lineTo(x - 7, 79); g.closePath(); g.fill(); }
      g.fillStyle = '#d0282a'; g.fillRect(22, 74, 5, 52); g.fillRect(52, 74, 5, 52); g.fillRect(21, 82, 37, 3.5);
      g.fillStyle = '#1a0c10'; g.beginPath(); g.moveTo(14, 72); g.quadraticCurveTo(40, 76, 66, 72); g.lineTo(64, 66); g.quadraticCurveTo(40, 70, 16, 66); g.closePath(); g.fill();
      for (let i = 0; i < 18; i++) { g.fillStyle = i % 3 ? '#ffb8c8' : '#ffe0e8'; g.beginPath(); g.ellipse(r() * 240, 14 + r() * 150, 2.4, 1.4, r() * 3, 0, Math.PI * 2); g.fill(); }
    } else if (w.theme === 'asgard') {
      // World 11: the aurora over snowy peaks, Valhalla's golden roof on the heights, the rainbow bridge arcing up to it.
      for (let k = 0; k < 3; k++) {
        const gr = g.createLinearGradient(0, 10 + k * 12, 0, 74 + k * 10); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, k === 1 ? 'rgba(170,110,255,0.34)' : 'rgba(90,255,170,0.36)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.beginPath(); for (let x = 0; x <= 240; x += 20) g.lineTo(x, 18 + k * 12 + Math.sin(x * 0.03 + k * 2) * 12); for (let x = 240; x >= 0; x -= 20) g.lineTo(x, 62 + k * 10 + Math.sin(x * 0.025 + k) * 10); g.closePath(); g.fill();
      }
      g.fillStyle = '#1a2a3c'; g.beginPath(); g.moveTo(0, 112); g.lineTo(34, 70); g.lineTo(58, 92); g.lineTo(96, 52); g.lineTo(130, 88); g.lineTo(168, 60); g.lineTo(204, 94); g.lineTo(240, 74); g.lineTo(240, 124); g.lineTo(0, 124); g.closePath(); g.fill();
      g.fillStyle = '#e8f2ff'; for (const [px, py] of [[34, 70], [96, 52], [168, 60], [240, 74]]) { g.beginPath(); g.moveTo(px - 10, py + 12); g.lineTo(px, py); g.lineTo(px + 10, py + 12); g.lineTo(px + 4, py + 9); g.lineTo(px, py + 13); g.lineTo(px - 4, py + 9); g.closePath(); g.fill(); }
      RAINBOW.forEach((c2, i) => { g.strokeStyle = c2; g.globalAlpha = 0.75; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-10, 150 + i * 2.6); g.quadraticCurveTo(80, 30 + i * 2.6, 168, 84 + i * 2.6); g.stroke(); });
      g.globalAlpha = 1;
      g.fillStyle = '#2a1a12'; g.fillRect(150, 70, 56, 18);
      g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(144, 72); g.lineTo(178, 50); g.lineTo(212, 72); g.closePath(); g.fill();
      g.strokeStyle = '#8a5a10'; g.lineWidth = 0.8; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(150 + i * 5.4, 70 - i * 3.6); g.lineTo(206 - i * 5.4, 70 - i * 3.6); g.stroke(); }
      g.fillStyle = '#ffb43a'; g.fillRect(174, 78, 8, 10);
      for (let i = 0; i < 24; i++) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(r() * 240, r() * 170, 0.8 + r() * 1.4, 0, Math.PI * 2); g.fill(); }
    } else if (w.theme === 'islands') {
      // Challenge Dojo 1: a low sun over the sea, an island of black rock and palms on the horizon.
      glowAt(176, 70, 90, 'rgba(255,220,140,0.7)'); disc(176, 74, 20, '#fff0c0');
      const sea = g.createLinearGradient(0, 80, 0, 126); sea.addColorStop(0, '#2a7a9a'); sea.addColorStop(1, '#1a4a6a');
      g.fillStyle = sea; g.fillRect(0, 84, 240, 44);
      g.strokeStyle = 'rgba(255,230,170,0.55)'; g.lineWidth = 1.2; for (let i = 0; i < 9; i++) { const y = 88 + i * 4; g.beginPath(); g.moveTo(160 - i * 3, y); g.lineTo(192 + i * 3, y); g.stroke(); }
      g.fillStyle = '#1a2a2a'; g.beginPath(); g.moveTo(14, 86); g.quadraticCurveTo(40, 58, 70, 66); g.quadraticCurveTo(90, 70, 104, 86); g.closePath(); g.fill();
      for (const [px, py, h] of [[46, 64, 22], [62, 66, 18]]) { g.strokeStyle = '#1a2a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + 3, py - h * 0.5, px + 1, py - h); g.stroke(); g.fillStyle = '#1a2a2a'; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.7; g.beginPath(); g.ellipse(px + 1 + Math.cos(a) * 6, py - h + Math.sin(a) * 3 + 2, 7, 1.6, a, 0, Math.PI * 2); g.fill(); } }
    } else if (w.theme === 'mutants') {
      // A sick green glow, a cracked moon.
      glowAt(120, 50, 120, 'rgba(160,255,90,0.3)');
      disc(196, 30, 18, '#c8ff9a'); glowAt(196, 30, 30, 'rgba(200,255,150,0.4)');
      g.strokeStyle = '#4a7a2a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(186, 22); g.lineTo(196, 31); g.lineTo(190, 42); g.moveTo(196, 31); g.lineTo(209, 33); g.stroke();
    } else {
      glowAt(120, 46, 70, 'rgba(255,200,90,0.65)'); disc(120, 46, 26, '#05030a');
      g.strokeStyle = '#ffd27a'; g.lineWidth = 2; g.beginPath(); g.arc(120, 46, 27, 0, Math.PI * 2); g.stroke();
      for (const x of [26, 214]) { g.fillStyle = '#2a1a3a'; g.fillRect(x - 9, 40, 18, 90); g.fillStyle = '#4a2a5a'; g.fillRect(x - 12, 36, 24, 8); }
    }
    // The ground: a rise across the bottom.
    const gr = g.createLinearGradient(0, 110, 0, 180);
    gr.addColorStop(0, LOOK.ground[0]); gr.addColorStop(1, LOOK.ground[1]);
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(0, 124); g.quadraticCurveTo(60, 110, 120, 118); g.quadraticCurveTo(180, 126, 240, 112); g.lineTo(240, 180); g.lineTo(0, 180); g.fill();
    // Three of the world's people: the boss behind, two in front.
    const list = D.ENEMY_LIST.filter((e) => e.world === w.id);
    const boss = list.find((e) => e.role === 'boss');
    const front = list.filter((e) => e.role !== 'boss').slice(0, 6);
    const pose = { t: 0.3, walk: 0.15, atk: -1, heavy: false, hurt: 0, dying: 0, seed: 1 };
    const put = (id, x, y, px) => { g.save(); g.translate(x, y); ENEMY_ART.draw(g, id, pose, px); g.restore(); };
    if (w.theme === 'islands') {
      // Tide pools, then three of the Island Sea's: Pouākai behind, Hotupuku and a Tipua in front.
      for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(90,200,230,0.4)'; g.beginPath(); g.ellipse(26 + i * 62, 152 + (i % 2) * 14, 18, 5, 0, 0, Math.PI * 2); g.fill(); }
      const giant = (id, x, y, h, mut) => { const e = D.ENEMIES[id]; g.save(); g.translate(x, y); ENEMY_ART.draw(g, id, { ...pose, mut: mut || {} }, ((h / 80) * 60) / e.look.size); g.restore(); };
      giant('pouakai', 128, 136, 90, { facing: Math.PI / 2 });
      giant('hotupuku', 62, 180, 84, { facing: 0.2 });
      giant('tipua', 196, 178, 44, { facing: Math.PI - 0.3 });
    } else if (w.theme === 'mutants') {
      // Pools of glowing slime, then three of its giants: Pyraxis behind, Gorrak and Trisskar in front.
      for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(140,255,90,0.35)'; g.beginPath(); g.ellipse(26 + i * 62, 150 + (i % 2) * 14, 18, 5, 0, 0, Math.PI * 2); g.fill(); }
      const giant = (id, x, y, h, mut) => { const e = D.ENEMIES[id]; g.save(); g.translate(x, y); ENEMY_ART.draw(g, id, { ...pose, mut: mut || {} }, ((h / 80) * 60) / e.look.size); g.restore(); };
      giant('dragon', 120, 128, 96, { phase: 1 });
      giant('hulk_goblin', 54, 178, 86, { riders: 3 });
      giant('three_headed_serpent', 190, 178, 84, {});
    } else if (w.theme === 'abyss') {
      // Rifts glowing on the ground, then three of World 8's giants: the World-Eater behind, Vex and Thunderhoof in front.
      for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(176,106,255,0.35)'; g.beginPath(); g.ellipse(26 + i * 62, 150 + (i % 2) * 14, 18, 5, 0, 0, Math.PI * 2); g.fill(); }
      const giant = (id, x, y, h, mut) => { const e = D.ENEMIES[id]; g.save(); g.translate(x, y); ENEMY_ART.draw(g, id, { ...pose, mut: mut || {} }, ((h / 80) * 60) / e.look.size); g.restore(); };
      giant('world_eater', 120, 124, 92, { phase: 2 });
      giant('brood_queen', 52, 178, 70, {});
      giant('storm_bull', 190, 178, 76, {});
    } else if (w.theme === 'xeno') {
      // Glowing crystal on the ground, then three of World 9's: the Overmind behind, Zorvax and Krag-Ul in front.
      for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(122,240,255,0.32)'; g.beginPath(); g.ellipse(26 + i * 62, 150 + (i % 2) * 14, 18, 5, 0, 0, Math.PI * 2); g.fill(); }
      const giant = (id, x, y, h, mut) => { const e = D.ENEMIES[id]; g.save(); g.translate(x, y); ENEMY_ART.draw(g, id, { ...pose, mut: mut || {} }, ((h / 80) * 60) / e.look.size); g.restore(); };
      giant('overmind', 120, 118, 92, { phase: 1 });
      giant('zorvax', 54, 178, 78, {});
      giant('kragul', 190, 178, 80, {});
    } else if (w.theme === 'shogunate') {
      // Lantern light on the ground, then three of World 10's: the Shogun behind, Akagane and Lady Kokonoe in front.
      for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,150,70,0.3)'; g.beginPath(); g.ellipse(26 + i * 62, 150 + (i % 2) * 14, 18, 5, 0, 0, Math.PI * 2); g.fill(); }
      const giant = (id, x, y, h, mut) => { const e = D.ENEMIES[id]; g.save(); g.translate(x, y); ENEMY_ART.draw(g, id, { ...pose, mut: mut || {} }, ((h / 80) * 60) / e.look.size); g.restore(); };
      giant('hoshikage', 112, 132, 84, {});
      giant('akagane', 52, 180, 72, {});
      giant('kokonoe', 192, 180, 72, {});
    } else if (w.theme === 'asgard') {
      // Snow underfoot, then three of World 11's gods: Odin behind, Thor and Freyja in front.
      g.fillStyle = 'rgba(232,242,255,0.22)'; g.beginPath(); g.ellipse(120, 168, 130, 26, 0, 0, Math.PI * 2); g.fill();
      const giant = (id, x, y, h, mut) => { const e = D.ENEMIES[id]; g.save(); g.translate(x, y); ENEMY_ART.draw(g, id, { ...pose, mut: mut || {} }, ((h / 80) * 60) / e.look.size); g.restore(); };
      giant('odin', 112, 132, 84, {});
      giant('thor', 52, 180, 72, {});
      giant('freyja', 192, 180, 72, {});
    } else {
      if (boss) put(boss.id, 124, 150, 78 / Math.max(1, boss.look.size || 1) * 1.15);
      if (front[1]) put(front[3] ? front[3].id : front[1].id, 62, 170, 62);
      if (front[0]) put(front[0].id, 186, 172, 62);
    }
    // A soft dark edge.
    const vg = g.createRadialGradient(120, 90, 60, 120, 90, 150);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)');
    g.fillStyle = vg; g.fillRect(0, 0, 240, 180);
    const url = c.toDataURL();
    worldArts.set(w.id, url);
    return url;
  }

  // ================================================================== the Battle tab
  function renderTab() {
    const host = document.getElementById('content-sanctuary');
    if (!host) return;
    let sec = document.getElementById('battle-section');
    if (!sec) {
      sec = el('<div id="battle-section"></div>');
      host.insertBefore(sec, host.firstChild);
    }
    const t = totals();
    const b = B();
    const worldCard = (w) => {
      const open = worldOpen(w);
      let done = 0, stars = 0;
      for (let n = 1; n <= w.levels; n++) { if (cleared(`${w.id}-${n}`)) done++; if (b.stars[`${w.id}-${n}`]) stars++; }
      return `<button class="bt-world bt-theme-${w.theme} ${open ? '' : 'locked'}" data-world="${w.id}">
        <div class="bt-world-art" style="background-image:url(${worldArt(w)})"></div>
        <div class="bt-world-body">
          <div class="bt-world-name">${w.dojo ? `${w.title}: ${w.name}` : `World ${w.id}: ${w.name}`}</div>
          <div class="bt-world-meta">${open ? `${done >= w.levels ? 'All won' : `Level ${Math.min(w.levels, done + 1)} of ${w.levels}`} · <span class="${w.dojo ? 'bt-dojostar' : w.system === 'low_gravity' ? 'bt-lgstar' : w.id === 11 ? 'bt-asgardstar' : w.id === 10 ? 'bt-shogunstar' : w.system === 'any' ? 'bt-bluestar' : 'bt-gold'}">★ ${stars}/${w.levels}</span>` : lockText(w)}</div>
          <div class="bt-bar"><i style="width:${(done / w.levels) * 100}%"></i></div>
        </div>
        <div class="bt-world-go">${open ? '▶' : '🔒'}</div>
      </button>`;
    };
    const primeWorlds = D.WORLDS.filter((w) => w.system === 'prime').map(worldCard).join('');
    const lgWorlds = D.WORLDS.filter((w) => w.system === 'low_gravity').map(worldCard).join('');
    const mutantWorlds = D.WORLDS.filter((w) => w.system === 'any' && !w.dojo).map(worldCard).join('');
    const dojos = D.WORLDS.filter((w) => w.dojo).map(worldCard).join('');
    const spins = b.freeSpins || 0;
    sec.innerHTML = `
      <div class="shop-section-title">Battle</div>
      <div class="bt-summary">
        <div><b class="bt-gold">★ ${t.stars}</b><span>stars</span></div>
        <div><b>${t.clears}</b><span>levels won</span></div>
        <div><b>${t.bosses}</b><span>bosses</span></div>
        <button id="bt-use-spin" class="${spins ? 'on' : ''}"><b>${spins}</b><span>${spins ? 'spin now ›' : 'free spins'}</span></button>
      </div>
      <div class="bt-system">Prime Solar System</div>
      ${primeWorlds}
      <div class="bt-system">Low Gravity Solar System</div>
      ${lgWorlds}
      ${mutantWorlds ? `<div class="bt-system mutants">The Mutant Worlds</div>${mutantWorlds}` : ''}
      ${dojos ? `<div class="bt-system dojo">Challenge Dojos <small>open from the start</small></div>${dojos}` : ''}
      <div class="bt-row">
        <button class="bt-btn" id="bt-open-legends">Folded Legends <small>${legendsOwned().length}/${D.LEGEND_LIST.length}</small></button>
        <button class="bt-btn" id="bt-open-ach">Achievements <small>${Object.keys(b.ach).length + Object.keys(b.mach || {}).length + Object.keys(b.cach || {}).length}/${D.ACHIEVEMENTS.length + MERGE_ACH.length + (typeof COMET !== 'undefined' ? extraAch().length : 0)}</small></button>
      </div>
      <div class="bt-row">
        <button class="bt-btn" id="bt-open-wiki">Foe Wiki <small>${t.seen}/${D.ENEMY_LIST.length}</small></button>
        <button class="bt-btn" id="bt-open-how">Rules</button>
      </div>`;
    sec.querySelectorAll('.bt-world[data-world]').forEach((btn) => btn.addEventListener('click', () => {
      const w = D.WORLDS[Number(btn.dataset.world) - 1];
      if (!worldOpen(w)) { showWarning('World locked', w.id === 11 ? `Earn ${W10_STARS} stars in Worlds 1 to 9 first (you have ${starCount()}). World 11 is a siege of Asgard: bring down a stave hall to open Valhalla, then bring Valhalla down, while the gods of the north and their warriors march on your coins. It is harder than World 10, so bring your strongest comet beasts.` : w.id === 10 ? `Earn ${W10_STARS} stars in Worlds 1 to 9 first (you have ${starCount()}). World 10 is a siege: bring down a gate tower to open the keep, then bring down the keep, while its warriors march on your coins. Every warrior strikes to a rhythm of its own, so watch how fast each one hits.` : w.id === 9 ? 'Defeat World 7 in full first. World 9 is a war of wits: snipers, shields, mirrors, and minds that turn your own beasts against you. Bring a mix of elements, heavy hitters and shooters.' : w.id === 8 ? 'Defeat World 7 in full first. World 8 is harder still: bring comet beasts, and ascended ones (Tier 16 and up) for its last levels.' : w.id === 7 ? 'Defeat Worlds 1 and 4 in full first. World 7 shows the fights to come: its giants are the hardest yet, so expect to need your strongest beasts from both solar systems, and later the comet.' : w.id === 4 ? 'Defeat World 1 and reach the Low Gravity system first.' : `Defeat World ${w.id - 1} first.`); return; }
      click();
      openWorld(w);
    }));
    sec.querySelector('#bt-use-spin').addEventListener('click', () => {
      if (!(B().freeSpins > 0)) { showWarning('No free spins yet', 'You get one for every five stars.'); return; }
      click();
      if (typeof showDailySpinModal === 'function') showDailySpinModal();
    });
    sec.querySelector('#bt-open-wiki').addEventListener('click', () => { click(); openWiki(); });
    sec.querySelector('#bt-open-how').addEventListener('click', () => { click(); showRules(); });
    sec.querySelector('#bt-open-ach').addEventListener('click', () => { click(); openAchievements(); });
    checkMergeAch();
    sec.querySelector('#bt-open-legends').addEventListener('click', () => { click(); openLegends(); });
  }

  // ================================================================== full-screen sheets
  const sheets = [];
  function sheet(title, sub = '') {
    const s = el(`<div class="bt-sheet"><div class="bt-sheet-head"><button class="bt-back" aria-label="Back">‹</button><div class="bt-sheet-title">${title}<small>${sub}</small></div></div><div class="bt-sheet-body"></div></div>`);
    document.body.appendChild(s);
    document.body.classList.add('bt-sheets-open');
    requestAnimationFrame(() => s.classList.add('on'));
    const close = () => { s.classList.remove('on'); setTimeout(() => s.remove(), 220); const i = sheets.indexOf(api); if (i >= 0) sheets.splice(i, 1); if (!sheets.length) document.body.classList.remove('bt-sheets-open'); };
    s.querySelector('.bt-back').addEventListener('click', () => { click(); close(); });
    const api = { el: s, body: s.querySelector('.bt-sheet-body'), close };
    sheets.push(api);
    return api;
  }
  const closeSheets = () => { while (sheets.length) sheets[sheets.length - 1].close(); };

  // ------------------------------------------------------------------ a world's levels
  function openWorld(w) {
    const sh = sheet(w.dojo ? `${w.title}: ${w.name}` : `World ${w.id}: ${w.name}`, w.dojo ? 'Every level a challenge of its own' : '');
    if (w.dojo) sh.el.classList.add('dojo');
    if (w.system === 'low_gravity') sh.el.classList.add('lg');
    if (w.id >= 7) sh.el.classList.add('mutants');
    if (w.id === 10) sh.el.classList.add('shogunate');
    if (w.id === 11) sh.el.classList.add('asgard');
    const draw = () => {
      const b = B();
      let stars = 0;
      for (let n = 1; n <= w.levels; n++) if (b.stars[`${w.id}-${n}`]) stars++;
      const chest = b.chests[w.id] ? 'Opened' : `${stars}/${w.levels} stars`;
      let tiles = '';
      for (let n = 1; n <= w.levels; n++) {
        const id = `${w.id}-${n}`;
        const lv = D.level(w.id, n);
        const open = levelOpen(w, n);
        const won = cleared(id);
        // The level's face: its boss, or the enemy that first appears in it, hidden until played.
        // (1.6, World 9's wave levels: the biggest of the new enemies in it, or the biggest of all.)
        const bySize = (ids) => [...ids].sort((a, c) => (D.ENEMIES[c].look.size || 1) - (D.ENEMIES[a].look.size || 1))[0];
        const feat = lv.bossFoe || (lv.waves ? bySize(lv.spawns.map((s) => s.foe).filter((f) => D.ENEMIES[f].debut === n)) || bySize(lv.spawns.map((s) => s.foe)) : null) || lv.fresh || lv.spawns[0].foe;
        const known = (b.played[id] || won) && b.seen[feat];
        tiles += `<button class="bt-level ${open ? '' : 'locked'} ${won ? 'won' : ''} ${lv.boss ? 'boss' : ''}" data-n="${n}">
          ${stillImg(feat, 96, !known, 'bt-level-art')}
          <span class="bt-level-n">${n}</span>
          ${lv.boss ? (lv.waves ? '<span class="bt-level-boss waves">WAVES</span>' : '<span class="bt-level-boss">BOSS</span>') : ''}
          ${lv.rule ? `<span class="bt-level-rule" title="${D.RULES[lv.rule.kind].name}">${RULE_ICON[lv.rule.kind]}</span>` : ''}
          ${PATTERN_ICON[lv.pattern] ? `<span class="bt-level-pat" title="${D.PATTERNS[lv.pattern].name}">${PATTERN_ICON[lv.pattern]}</span>` : ''}
          ${won ? `<span class="bt-level-done ${b.stars[id] ? 'star' : ''}"><i>✓</i>${b.stars[id] ? '<em>★</em>' : ''}</span>` : ''}
          ${open ? '' : '<span class="bt-level-lock">🔒</span>'}
        </button>`;
      }
      sh.body.innerHTML = w.dojo ? `<div class="bt-dojo-head"><b>${stars}/${w.levels} stars · ${Array.from({ length: w.levels }, (_, i) => i + 1).filter((n) => cleared(`${w.id}-${n}`)).length}/${w.levels} won</b><span>Each level is its own challenge, with its own star. What a level pays grows with you: the further you are in the game, the more it gives.</span></div>
        <div class="bt-levels">${tiles}</div>` : `
        <div class="bt-chest ${b.chests[w.id] ? 'done' : ''}"><svg class="bt-chest-icon" viewBox="0 0 48 42"><path d="M4 18 Q4 4 24 4 Q44 4 44 18 Z" fill="#b8762a" stroke="#4a2a0a" stroke-width="2"/><rect x="4" y="18" width="40" height="20" rx="2" fill="#8a5420" stroke="#4a2a0a" stroke-width="2"/><rect x="4" y="16" width="40" height="5" fill="#ffd43b" stroke="#8a5a00" stroke-width="1.5"/><rect x="11" y="4.5" width="5" height="33" fill="#ffd43b" opacity="0.9"/><rect x="32" y="4.5" width="5" height="33" fill="#ffd43b" opacity="0.9"/><rect x="19" y="17" width="10" height="11" rx="2" fill="#ffe680" stroke="#8a5a00" stroke-width="1.5"/><circle cx="24" cy="21.5" r="1.8" fill="#3a2400"/><path d="M14 4 Q24 -3 34 4" fill="none" stroke="#fff6c8" stroke-width="1.5" opacity="0.6"/></svg><div><b>World chest</b><span>${w.chest.premium ? `Earn every star in this world for a premium crate. Opened on the comet, it hatches a comet beast of Tier ${w.chest.premium.cometMin} or higher.` : w.chest.comet ? `Earn every star in this world for ${BEAST_TEMPLATES[w.chest.comet].name}, a Tier ${BEAST_TEMPLATES[w.chest.comet].tier} ${RARITIES[BEAST_TEMPLATES[w.chest.comet].rarity].name} comet beast.` : `Earn every star in this world for a ${RARITIES[w.chest.rarity].name} or better, Tier ${w.chest.tier} or higher.`}</span></div><em>${chest}</em></div>
        <div class="bt-levels">${tiles}</div>`;
      fillStills(sh.body);
      sh.body.querySelectorAll('.bt-level').forEach((btn) => btn.addEventListener('click', () => {
        const n = Number(btn.dataset.n);
        if (!levelOpen(w, n)) { showWarning('Level locked', `Win level ${n - 1} first.`); return; }
        click();
        openLevel(w, n, draw);
      }));
    };
    draw();
  }

  // ------------------------------------------------------------------ a level: foes, rule, deck
  /** A rough strength, for the Best six button. */
  const powerOf = (id) => { const s = D.beastStats(id, prestigeOf(id)); return s.atk * s.hp * (1 + 0.12 * (s.spd + s.rng)); };
  // (1.7, Sam 8 Dec: Elyrion stays out of the Challenge Dojos.)
  const allowedIn = (level, id) => !level || (!(level.dojo && (D.T(id) || {}).unparalleled) && D.ruleAllows(level.rule, id, D.beastStats(id, prestigeOf(id))));
  const deckMax = (level) => (level && level.rule && level.rule.kind === 'three' ? 3 : 6);
  /** A level with a rule keeps its own six, so your usual six is not lost. */
  const limits = (level) => !!(level && level.rule && D.DECK_RULES.includes(level.rule.kind));
  const deckKey = (sys, level) => (limits(level) ? `${sys}|${level.rule.kind}|${level.rule.value}` : sys);
  function bestDeck(sys, level, fits = (id) => allowedIn(level, id), cap = null) {
    const statsOf = (id) => (cap && !D.LEGENDS[id] ? D.syncStats(id, cap) : D.beastStats(id, prestigeOf(id)));
    const pw = (id) => { const s = statsOf(id); return s.atk * s.hp * (1 + 0.12 * (s.spd + s.rng)); };
    const pool = owned(sys).filter(fits).sort((a, c) => pw(c) - pw(a));
    const max = deckMax(level);
    const body = (id) => (((D.T(id) || {}).svgParams || {}).body) || id;
    const picked = [];
    const take = (id) => { if (picked.length < max && !picked.includes(id) && picked.filter((x) => body(x) === body(id)).length < 2) picked.push(id); };
    if (max >= 6) {
      const top = pool.slice(0, 14);
      const tough = (id) => { const s = statsOf(id); return s.hp * Math.sqrt(s.atk); };
      for (const id of [...top].sort((a, c) => tough(c) - tough(a))) { if (picked.length >= 2) break; take(id); }
      for (const id of top.filter((x) => statsOf(x).rng >= 3)) { if (picked.length >= 4) break; take(id); }
    }
    for (const id of pool) take(id);
    for (const id of pool) if (picked.length < max && !picked.includes(id)) picked.push(id);
    const six = picked;
    // Evolved beasts first, into the ability slots.
    return [...six.filter(specialOwned), ...six.filter((id) => !specialOwned(id))];
  }
  /** The ability slots: the left three of the six (Sam, 19 Nov). */
  const ABILITY_SLOTS = 3;
  const hasSpecial = (id, i) => i < ABILITY_SLOTS && specialOwned(id);
  /**
   * Sync down (Sam, 19 Nov): when a level's rule leaves you fewer beasts than it allows, your
   * beasts can battle as the rule's own level (no higher than its tier, no rarer than it lets in),
   * so they all count. Only for rules a weaker version can meet: quick cards and plain stock.
   */
  function syncCap(level) {
    const r = level && level.rule;
    if (!r) return null;
    if (r.kind === 'quick') return { tier: r.value, rarity: 'RARE' };
    if (r.kind === 'rarity') return { tier: null, rarity: 'RARE' };
    return null;
  }
  function foesOf(level) {
    const ids = [...new Set([...level.spawns.map((s) => s.foe), ...(level.rally || []), ...(level.garrison || []).map((s) => s.foe)])];
    return ids.sort((a, c) => (D.ENEMIES[a].role === 'boss') - (D.ENEMIES[c].role === 'boss') || D.ENEMIES[a].debut - D.ENEMIES[c].debut);
  }
  const SORTS = [['tier', 'Tier'], ['rarity', 'Rarity'], ['atk', 'ATK'], ['hp', 'HP'], ['spd', 'SPD'], ['rng', 'RNG']];
  /** 1.6 (Sam, 29 Nov): the picker's rarity order, with Limited after Dark Matter and Cosmic the rarest of all. */
  const PICK_RANK = [...RANK, 'LIMITED', 'COSMIC', 'TRANSCENDENT'];
  function sortValue(id, key) {
    const t = D.T(id);
    if (key === 'tier') return t.tier * 10 + PICK_RANK.indexOf(t.rarity);
    if (key === 'rarity') return PICK_RANK.indexOf(t.rarity) * 100 + t.tier;
    return D.beastStats(id, prestigeOf(id))[key] * 1000 + t.tier;
  }
  function openLevel(w, n, onChange) {
    const level = D.level(w.id, n);
    const sys = w.system;
    const b = B();
    const key = deckKey(sys, level);
    const max = deckMax(level);
    const mine = owned(sys);
    const cap = syncCap(level);
    if (!b.sync) b.sync = {};
    const synced = () => !!(cap && b.sync[level.id]);
    // Allowed here: by the rule, or by anything once synced down.
    const ok = (id) => allowedIn(level, id) || (synced() && !D.LEGENDS[id]);
    let deck = (b.decks[key] || (limits(level) ? [] : b.decks[sys]) || []).map(baseOf).map((id) => toStageTop(id, mine)).filter((id, i, a) => a.indexOf(id) === i && mine.includes(id) && ok(id)).slice(0, max);
    if (!deck.length) deck = bestDeck(sys, level, ok, synced() ? cap : null);
    if (!b.pickSort) b.pickSort = { key: 'tier', dir: -1, rarity: 'all' };
    const sort = b.pickSort;
    // (1.5, Sam 24 Nov: pick by how they attack too: up close, from range, or on an area.)
    if (!sort.kind) sort.kind = 'all';
    if (!sort.elem) sort.elem = 'all';
    // (1.7, Sam 3 Dec: the giants have filters of their own, by rarity and by attack; where you have
    // none, as in Worlds 1 to 6, those filters go back to all.)
    const giantsHere = mine.some((id) => (D.T(id) || {}).giant);
    if (!giantsHere && sort.rarity === 'giants') sort.rarity = 'all';
    if (!giantsHere && sort.kind === 'giant') sort.kind = 'all';
    // (The elements this level's giants are weak to, for the filter: Sam, 25 Nov.)
    const weakHere = new Set(typeof MUTANTS !== 'undefined' ? (level.bossIds || []).flatMap((bid) => Object.keys((MUTANTS.BOSSES[bid] || {}).weak || {})) : []);
    const kindOf = (id) => { const k = D.attackKind(id, prestigeOf(id)); return k === 'single' ? 'melee' : k; };
    const known = !!b.played[level.id] || cleared(level.id);
    const kindWord = level.waves ? 'Wave battle' : 'Boss level';
    const sh = level.dojo ? sheet(`${n}. ${level.name}`, `${w.title}${level.boss ? ' · Boss challenge' : ' · Challenge'}`) : sheet(level.boss ? `${n}. ${known || level.waves ? level.name : kindWord}` : `${w.name} ${n}`, level.boss ? (known || level.waves ? kindWord : 'Who is it? Play to find out') : D.PATTERNS[level.pattern].name);
    if (level.dojo) sh.el.classList.add('dojo');
    if (sys === 'low_gravity') sh.el.classList.add('lg');
    if (w.id >= 7) sh.el.classList.add('mutants');
    if (w.id === 10) sh.el.classList.add('shogunate');
    if (w.id === 11) sh.el.classList.add('asgard');
    let io = null;
    const draw = () => {
      const played = !!b.played[level.id] || cleared(level.id);
      const foes = foesOf(level).map((id) => {
        const known = played && !!b.seen[id];
        const e = D.ENEMIES[id];
        const tr = known && D.traitOf(id) ? D.TRAITS[D.traitOf(id)] : null;
        return `<div class="bt-foe ${known ? '' : 'unseen'} ${e.role === 'boss' || e.role === 'mutant' ? 'boss' : ''}" data-id="${id}">${stillImg(id, 112, !known)}${tr ? `<i class="bt-foe-trait" title="${tr.name}">${tr.icon}</i>` : ''}<span>${known ? e.name : '???'}</span></div>`;
      }).join('');
      const slots = [0, 1, 2, 3, 4, 5].map((i) => {
        if (i >= max) return '<div class="bt-slot barred"><span>✕</span></div>';
        const id = deck[i];
        const abil = i < ABILITY_SLOTS ? ' ability' : '';
        if (!id) return `<div class="bt-slot empty${abil}" data-slot="${i}"><span>+</span></div>`;
        const t = D.T(id);
        const sp = hasSpecial(id, i);
        return `<button class="bt-slot${abil} ${t.legend ? 'legend' : ''} ${sp ? 'evo' : ''}" data-id="${id}" data-slot="${i}" style="--rc:${rarityColour(id)}"><img data-pic="${id}" ${evolvedOwned(id) ? 'data-evo="1"' : ''} alt=""><b>T${synced() && cap.tier ? Math.min(t.tier, cap.tier) : t.tier}</b>${sp ? `<em>${(D.ABILITIES[D.abilityOf(id)] || {}).icon || '✦'}</em>` : ''}${prestigeOf(id) && !synced() ? `<i>P${prestigeOf(id)}</i>` : ''}</button>`;
      }).join('');
      let pool = mine.filter((id) => (sort.rarity === 'all' || (sort.rarity === 'comet' ? !!D.T(id).comet : sort.rarity === 'giants' ? !!D.T(id).giant : D.T(id).rarity === sort.rarity)) && (sort.kind === 'all' || kindOf(id) === sort.kind) && (sort.elem === 'all' || (sort.elem === 'weak' ? weakHere.has(D.T(id).element) : D.T(id).element === sort.elem)));
      pool.sort((a, c) => (sortValue(a, sort.key) - sortValue(c, sort.key)) * sort.dir);
      pool = [...pool.filter((id) => ok(id)), ...pool.filter((id) => !ok(id))];
      const list = pool.map((id) => {
        const t = D.T(id);
        const sy = synced() && !D.LEGENDS[id];
        const s = sy ? D.syncStats(id, cap) : D.beastStats(id, prestigeOf(id));
        const tierNow = sy && cap.tier ? Math.min(t.tier, cap.tier) : t.tier;
        const inDeck = deck.includes(id);
        const allowed = ok(id);
        const ab = specialOwned(id) ? D.ABILITIES[D.abilityOf(id)] : null;
        return `<button class="bt-pick ${inDeck ? 'in' : ''} ${allowed ? '' : 'barred'} ${t.legend ? 'legend' : ''}" data-id="${id}">
          <img data-pic="${id}" alt="">
          <div class="bt-pick-body"><div class="bt-pick-name">${typeof ELEMENT_ICON !== 'undefined' && ELEMENT_ICON[t.element] ? `<span class="bt-elem ${weakHere.has(t.element) ? 'weak' : ''}" title="${ELEMENTS[t.element].name}${weakHere.has(t.element) ? ': a weak spot here' : ''}">${ELEMENT_ICON[t.element]}</span> ` : ''}${t.name}${prestigeOf(id) ? ` <i class="bt-prest">Prestige ${prestigeOf(id)}</i>` : ''}${t.legend ? ' <i class="bt-prest legend">Legend</i>' : ''}${t.comet && t.comet.stage ? ` <i class="bt-prest stage">${STAGE_NAME[t.comet.stage]}</i>` : t.giant && typeof GIANTS !== 'undefined' ? ` <i class="bt-prest stage">${t.giant.unique ? 'Unparalleled' : t.giant.titan ? 'Titan' : GIANTS.STAGE_WORD[t.giant.stage]}</i>` : ''}</div>
          <div class="bt-pick-meta"><span style="color:${rarityColour(id)}">Tier ${t.tier} ${RARITIES[t.rarity].name}</span>${sy ? ` <b class="bt-synced">⇩ T${tierNow}</b>` : ''} · 💧${sy ? D.costOfTier(tierNow) : D.costOf(id)} · ${sy ? tierNow : D.cooldownOf(id)}s${allowed ? '' : ' · <b class="bt-no">not allowed here</b>'}</div>
          <div class="bt-stats">${statChips(s)}${kindChip(t.giant ? 'giant' : sy ? (34 + 20 * Math.max(0, s.rng - 1) >= 74 ? 'ranged' : D.attackKind(id, prestigeOf(id)) === 'area' ? 'area' : 'single') : D.attackKind(id, prestigeOf(id)))}</div>
          ${ab ? `<span class="bt-evo-chip">✦ Evolved: ${ab.icon} ${ab.name} <small>in a left slot</small></span>` : ''}</div>
          <div class="bt-pick-tick">${allowed ? (inDeck ? '✓' : '+') : '✕'}</div>
        </button>`;
      }).join('');
      const best = b.best[level.id];
      // (1.6, Sam 29 Nov: a tick if this level's star has counted towards the event's star challenge.)
      const ev = typeof LIMITED !== 'undefined' && LIMITED.starState ? LIMITED.starState(level.id) : null;
      const evStar = ev ? `<br><span class="bt-event-star ${ev.got ? 'got' : ''}" title="${ev.name} challenge: ${ev.n} of ${ev.need} stars">${ev.icon} Challenge star ${ev.got ? '✓' : '○'}</span>` : '';
      const pat = level.waves ? { name: 'Waves', tip: `${level.waves} waves, each coming once the field is clear, or when the one before has been out a while` } : D.PATTERNS[level.pattern];
      const theme = level.theme ? D.THEMES[level.theme] : null;
      const rule = level.rule ? `<div class="bt-rule"><span class="bt-rule-icon">${RULE_ICON[level.rule.kind]}</span><div><b>${D.RULES[level.rule.kind].name}</b><span>${D.RULES[level.rule.kind].short(level.rule.value)}</span></div></div>` : '';
      sh.body.innerHTML = `
        <div class="bt-card">
          <div class="bt-card-row"><div><b>Enemies</b></div><div class="bt-goal">${level.dojo ? `<span class="bt-dojostar">★</span> ${level.starText}` : `<span class="bt-gold">★</span> win in under ${fmt(level.starTime)}`}${best ? `<br><span class="bt-dim">best ${fmt(best)}${b.stars[level.id] ? ' ★' : ''}</span>` : ''}${evStar}</div></div>
          <div class="bt-foes">${foes}</div>
          ${w.id >= 7 ? mutantCard(level, played) : ''}
          <div class="bt-tags"><span class="bt-tag" data-tip="${pat.tip}">${pat.name} ⓘ</span>${theme ? `<span class="bt-tag" data-tip="${theme.tip}">${theme.name} ⓘ</span>` : ''}</div>
          ${level.dojo ? `<div class="bt-dim bt-reward">${dojoRewardText(level)}</div>` : cleared(level.id) ? '' : `<div class="bt-dim bt-reward">First win: essence${level.boss ? ' and a premium crate' : ''}</div>`}
        </div>
        ${rule}
        <div class="bt-card">
          <div class="bt-card-row"><div><b>Your ${max === 6 ? 'six' : 'three'}</b></div><button class="bt-btn small" id="bt-auto">Best ${max === 6 ? 'six' : 'three'}</button></div>
          <div class="bt-slot-key"><span>✦ special slots</span><span>drag to swap</span></div>
          <div class="bt-slots">${slots}</div>
          ${cap && (synced() || mine.filter((id) => allowedIn(level, id)).length < max) ? `<button class="bt-sync ${synced() ? 'on' : ''}" id="bt-sync">${synced() ? '✓ Synced down' : '⇩ Sync down'}<small>${synced() ? 'Your beasts battle as ' + (cap.tier ? 'Tier ' + cap.tier + ' at most.' : 'Commons and Rares.') : 'Too few of yours meet the rule. Synced, they battle as ' + (cap.tier ? 'Tier ' + cap.tier : 'Rare') + ' versions.'}</small></button>` : ''}
        </div>
        <div class="bt-card bt-perk-card">
          <div class="bt-card-row"><b>Perk</b></div>
          <div class="bt-perks">${D.PERKS.map((p) => { const open = p.unlock(totals()); const L = PERK_LOOK[p.id]; return `<button class="bt-perk ${b.perk === p.id && open ? 'on' : ''} ${open ? '' : 'locked'}" data-perk="${p.id}"><span class="bt-perk-icon">${perkIcon(p.id)}${open ? '' : '<i class="bt-perk-lock">🔒</i>'}</span><b>${p.name}</b><span>${open ? L.short : p.how}</span></button>`; }).join('')}</div>
        </div>
        <div class="bt-sortbar">
          <div class="bt-sorts">${SORTS.map(([k, name]) => `<button class="bt-sort ${sort.key === k ? 'on' : ''}" data-k="${k}">${name}</button>`).join('')}<button class="bt-sort dir" data-dir="1">${sort.dir < 0 ? '↓ High' : '↑ Low'}</button></div>
          <select class="bt-rarity-filter" aria-label="Rarity">${['all', ...PICK_RANK.filter((r) => RARITIES[r] && (RANK.includes(r) || mine.some((id) => D.T(id).rarity === r)))].map((r) => `<option value="${r}" ${sort.rarity === r ? 'selected' : ''}>${r === 'all' ? 'All rarities' : RARITIES[r].name}</option>`).join('')}${mine.some((id) => D.T(id).comet) ? `<option value="comet" ${sort.rarity === 'comet' ? 'selected' : ''}>☄ Comet beasts</option>` : ''}${giantsHere ? `<option value="giants" ${sort.rarity === 'giants' ? 'selected' : ''}>🗿 Giants</option>` : ''}</select>
          <select class="bt-rarity-filter bt-elem-filter" aria-label="Element">${[['all', 'All elements'], ...(weakHere.size ? [['weak', '★ Weak spots here']] : []), ...Object.keys(ELEMENTS).map((k) => [k, `${ELEMENT_ICON[k] || ''} ${ELEMENTS[k].name}${weakHere.has(k) ? ' ★ weak spot' : ''}`])].map(([k, name]) => `<option value="${k}" ${sort.elem === k ? 'selected' : ''}>${name}</option>`).join('')}</select>
          <select class="bt-rarity-filter bt-kind-filter" aria-label="Attack">${[['all', 'All attacks'], ['melee', 'Melee'], ['ranged', 'Ranged'], ['area', 'Area'], ...(giantsHere ? [['giant', '🗿 Giant moves']] : [])].map(([k, name]) => `<option value="${k}" ${sort.kind === k ? 'selected' : ''}>${name}</option>`).join('')}</select>
        </div>
        <div class="bt-picks">${list || '<div class="bt-dim">No beasts match.</div>'}</div>
        <div class="bt-go-bar"><button class="bt-go" ${deck.length ? '' : 'disabled'}>Battle!</button></div>`;
      // Pictures only for what is on screen (or nearly): the list can hold a hundred beasts.
      if (io) io.disconnect();
      io = typeof IntersectionObserver === 'function' ? new IntersectionObserver((ents) => { for (const en of ents) if (en.isIntersecting) { io.unobserve(en.target); fillPic(en.target, 128); } }, { rootMargin: '300px 0px' }) : null;
      sh.body.querySelectorAll('img[data-pic]').forEach((img) => { if (io && img.closest('.bt-picks')) io.observe(img); else fillPic(img, 128); });
      fillStills(sh.body);
      sh.body.querySelectorAll('.bt-foe').forEach((f) => f.addEventListener('click', () => { if (played && b.seen[f.dataset.id]) { click(); openFoe(f.dataset.id); } }));
      const toggle = (id) => {
        if (!ok(id)) { showWarning('Not allowed here', level.dojo && (D.T(id) || {}).unparalleled ? `${D.T(id).name} stays out of the Challenge Dojos: they are won by strategy, not by the strongest beast in the game.` : ruleText(level.rule)); return; }
        if (deck.includes(id)) deck = deck.filter((x) => x !== id);
        else if (deck.length < max) deck.push(id);
        else { showWarning(`${max === 6 ? 'Six' : 'Three'} at most`, 'Take a beast out first.'); return; }
        b.decks[key] = deck.slice();
        click();
        draw();
      };
      sh.body.querySelectorAll('.bt-tag[data-tip]').forEach((tg) => tg.addEventListener('click', () => { click(); showWarning(tg.textContent.replace(' ⓘ', ''), tg.dataset.tip + '.'); }));
      sh.body.querySelectorAll('.bt-pick').forEach((p) => p.addEventListener('click', () => toggle(p.dataset.id)));
      // Slots: a tap takes the beast out; a drag onto another slot swaps the two (Sam, 19 Nov),
      // so you choose which three have their specials.
      sh.body.querySelectorAll('.bt-slot[data-id]').forEach((slot) => {
        let down = null;
        slot.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, moved: false }; try { slot.setPointerCapture(e.pointerId); } catch (err) { /* not ours */ } });
        slot.addEventListener('pointermove', (e) => {
          if (!down) return;
          const dx = e.clientX - down.x, dy = e.clientY - down.y;
          if (!down.moved && Math.hypot(dx, dy) < 8) return;
          down.moved = true;
          slot.classList.add('dragging');
          slot.style.transform = `translate(${dx}px, ${dy}px) scale(1.08)`;
        });
        const end = (e) => {
          if (!down) return;
          const moved = down.moved;
          down = null;
          slot.classList.remove('dragging');
          slot.style.transform = '';
          if (!moved) { toggle(slot.dataset.id); return; }
          slot.style.visibility = 'hidden';
          const under = document.elementFromPoint(e.clientX, e.clientY);
          slot.style.visibility = '';
          const to = under && under.closest('.bt-slot[data-slot]');
          const a = Number(slot.dataset.slot), c = to ? Number(to.dataset.slot) : -1;
          if (c < 0 || c === a || c >= max) return;
          const next = deck.slice();
          const moving = next[a];
          if (c >= next.length) { next.splice(a, 1); next.push(moving); }
          else { next[a] = next[c]; next[c] = moving; }
          deck = next.filter(Boolean);
          b.decks[key] = deck.slice();
          click();
          draw();
        };
        slot.addEventListener('pointerup', end);
        slot.addEventListener('pointercancel', () => { down = null; slot.classList.remove('dragging'); slot.style.transform = ''; });
      });
      const syncBtn = sh.body.querySelector('#bt-sync');
      if (syncBtn) syncBtn.addEventListener('click', () => {
        b.sync[level.id] = !b.sync[level.id];
        if (!b.sync[level.id]) deck = deck.filter((id) => allowedIn(level, id));
        else if (deck.length < max) deck = bestDeck(sys, level, ok, cap);
        b.decks[key] = deck.slice();
        click();
        draw();
      });
      sh.body.querySelector('#bt-auto').addEventListener('click', () => { deck = bestDeck(sys, level, ok, synced() ? cap : null); b.decks[key] = deck.slice(); click(); draw(); });
      sh.body.querySelectorAll('.bt-sort').forEach((btn) => btn.addEventListener('click', () => {
        click();
        if (btn.dataset.dir) sort.dir = -sort.dir; else sort.key = btn.dataset.k;
        draw();
      }));
      sh.body.querySelector('.bt-rarity-filter:not(.bt-kind-filter):not(.bt-elem-filter)').addEventListener('change', (e) => { sort.rarity = e.target.value; draw(); });
      sh.body.querySelector('.bt-elem-filter').addEventListener('change', (e) => { sort.elem = e.target.value; draw(); });
      sh.body.querySelector('.bt-kind-filter').addEventListener('change', (e) => { sort.kind = e.target.value; draw(); });
      sh.body.querySelectorAll('.bt-perk').forEach((btn) => btn.addEventListener('click', () => {
        const p = D.PERKS.find((x) => x.id === btn.dataset.perk);
        if (!p.unlock(totals())) { showWarning(`${p.name} is locked`, `${p.how} to earn it.`); return; }
        b.perk = b.perk === p.id ? null : p.id;
        click();
        draw();
      }));
      sh.body.querySelector('.bt-go').addEventListener('click', () => {
        if (!deck.length) return;
        click();
        saveGame();
        const go = () => start(level, deck, () => { draw(); if (onChange) onChange(); renderTab(); }, synced() ? cap : null);
        if (!b.howSeen) openHow(go); else go();
      });
    };
    draw();
  }

  // ================================================================== the battle
  let run = null;

  /** How much stronger a world's enemies are than calibrated (Sam, 24 Nov: World 7 a tenth harder). */
  const FOE_MUL = { 7: 1.1, 9: 1.4 };
  /**
   * 1.6 (Sam, 29 Nov): in World 9 a six without a single comet beast faces the enemies at three
   * quarters of their strength, so the Singularity Seraph can be won. The game does not say so.
   */
  const PURE_MUL = { 9: 0.75 };
  function start(level, deck, onDone, sync = null) {
    if (run) return;
    // (Each World 7 and 8 level's own strength, from tools/harden.mjs, else the world's.)
    const pure = PURE_MUL[level.world] && deck.length && !deck.map(baseOf).some((id) => (D.T(id) || {}).comet);
    const fm = ((D.LEVEL_MUL && D.LEVEL_MUL[level.id]) || FOE_MUL[level.world] || 0) * (pure ? PURE_MUL[level.world] : 1);
    // (Sam, 24 Nov: Worlds 1 to 6 a bit harder, from level 6: five per cent, beside their new traits.)
    const fm6 = level.world <= 6 && level.n >= 6 ? 1.05 : 0;
    if (fm || fm6) level = { ...level, foeMul: fm || fm6 };
    // (Sam, 24 Nov: Worlds 1 to 6's bosses and champions bigger, so they stand out, and stronger. 1.5.2,
    // 29 Nov: still far too easy, so tougher again: bosses x2.2 health and x1.5 attack, champions x2 and x1.4.)
    if (level.world <= 6) level = { ...level, bigFoes: { boss: { hp: 2.2, atk: 1.5, r: 1.25, draw: 1.4 }, champ: { hp: 2.0, atk: 1.4, r: 1.15, draw: 1.25 } } };
    const cards = deck.map(baseOf).map((id, i) => ({ id, prestige: sync ? 0 : prestigeOf(id), evolved: hasSpecial(id, i), sync }));
    const perk = D.PERKS.find((p) => p.id === B().perk && p.unlock(totals()));
    const battle = new BE.Battle(level, cards, perk ? { ...perk.opts, perk: perk.id } : {});
    // Played once (won, lost or left), a level shows who is in it.
    B().played[level.id] = true;
    const rule = level.rule ? ` · ${D.RULES[level.rule.kind].name}` : '';
    const screen = el(`<div id="battle-screen" class="${D.WORLDS[level.world - 1].system === 'low_gravity' ? 'lg' : level.dojo ? 'mutants dojo' : level.world >= 7 ? `mutants${level.world >= 11 ? ' asgard' : level.world >= 10 ? ' shogunate' : level.world >= 9 ? ' xeno' : level.world >= 8 ? ' abyss' : ''}` : ''}">
      <canvas id="bt-canvas"></canvas>
      <div class="bt-hud">
        <button class="bt-hud-btn" id="bt-pause" aria-label="Pause">❚❚</button>
        <div class="bt-hud-title"><b>${level.dojo ? `${level.n}. ${level.name}` : level.boss ? level.name : `${D.WORLDS[level.world - 1].name} ${level.n}`}${perk ? ` · ${perk.name}` : ''}${rule}</b><span id="bt-clock">0:00</span></div>
        <button class="bt-hud-btn" id="bt-view" aria-label="Zoom">⤢</button>
        <button class="bt-hud-btn" id="bt-speed">1×</button>
      </div>
      <div class="bt-bossbars" id="bt-bossbars"></div>
      <div class="bt-tip" id="bt-tip">Tap your blue zone, then a card.</div>
      <div class="bt-deck">
        <div class="bt-deck-info"><span id="bt-count">0/10 on the field</span><span id="bt-star"></span></div>
        <div class="bt-mana"><div class="bt-mana-fill" id="bt-mana-fill"></div><span id="bt-mana-n">💧 0</span></div>
        <div class="bt-cards">${battle.cards.map((c, i) => `<div class="bt-cardcell ${c.evolved ? 'evo' : ''}"><button class="bt-cardbtn ${(D.T(c.id) || {}).giant ? 'giant' : ''}" data-i="${i}" style="--rc:${rarityColour(c.id)}"><img alt=""><b>T${c.sync && c.sync.tier ? Math.min(D.T(c.id).tier, c.sync.tier) : D.T(c.id).tier}</b><i class="bt-cost">${c.cost}</i><i class="bt-kind">${KIND[D.attackKind(c.id, c.prestige)][0]}</i>${c.evolved ? `<span class="bt-special" title="${D.ABILITIES[c.ability].name}">✦ ${D.ABILITIES[c.ability].icon}</span>` : ''}<div class="bt-cd"></div><span class="bt-cd-n"></span></button><div class="bt-cs">${miniStats(c.stats)}</div></div>`).join('')}</div>
      </div>
    </div>`);
    document.body.appendChild(screen);
    document.body.classList.add('bt-in-battle');
    const canvas = screen.querySelector('#bt-canvas');
    run = {
      level, battle, screen, canvas, ctx: canvas.getContext('2d'), onDone,
      sprites: {}, whites: {}, cam: { zoom: 1, x: W / 2, y: H / 2 }, fit: 1, max: 2,
      marker: 0.5, markY: 1720, speed: 1, paused: false, over: false, last: performance.now(), acc: 0,
      fx: [], shots: [], shake: 0, flash: 0, bg: null, dpr: Math.min(2, window.devicePixelRatio || 1),
      cardEls: [...screen.querySelectorAll('.bt-cardbtn')], walk: new Map(), coinsAt: 0, tipUntil: B().tipSeen ? 0 : performance.now() + 9000,
      toastUntil: 0, alarmAt: 0, ended: false,
      // Three, two, one, then the battle starts.
      countdown: 3, goT: 0, banner: null, markPulse: 0,
    };
    resize();
    run.bg = paintArena(level);
    // An evolved beast looks evolved in either kind of slot (only the left three have the special).
    cards.forEach((c, i) => beastPic(c.id, 128, evolvedOwned(c.id)).then((u) => { run && (run.cardEls[i].querySelector('img').src = u); }));
    Promise.all(cards.map((c) => beastPic(c.id, 256, evolvedOwned(c.id)).then((u) => loadSprite(evolvedOwned(c.id) ? c.id + '*' : c.id, u)))).then(() => { if (run) { run.ready = true; sfx('count'); } });
    bindBattleInput();
    // (1.7, Sam 8 Dec, World 11's music: every siege level counts as a boss level, so World 10 only
    // ever played its boss track. In Worlds 10 and 11 a level with a named boss plays the boss track,
    // and the others the casual tracks in turn.)
    const bossMusic = level.world >= 10 ? !!(level.bossIds && level.bossIds.length) : level.boss || !!(level.bossIds && level.bossIds.length);
    if (typeof BATTLE_SFX !== 'undefined') BATTLE_SFX.music(bossMusic, level.n, D.WORLDS[level.world - 1].system, level.world);
    window.addEventListener('resize', resize);
    requestAnimationFrame(frame);
  }

  function loadSprite(id, url) {
    return new Promise((res) => {
      const img = new Image();
      img.onload = () => {
        run.sprites[id] = img;
        // A white copy for the flash when it is hit.
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        const g = c.getContext('2d');
        g.drawImage(img, 0, 0);
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, c.width, c.height);
        run.whites[id] = c;
        res();
      };
      img.onerror = () => res();
      img.src = url;
    });
  }

  /** Camera: arena units to screen (CSS) pixels. */
  function resize() {
    if (!run) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    run.vw = vw; run.vh = vh;
    run.canvas.width = Math.round(vw * run.dpr);
    run.canvas.height = Math.round(vh * run.dpr);
    run.canvas.style.width = vw + 'px';
    run.canvas.style.height = vh + 'px';
    // Between the bars (measured: they include the phone's notch and home bar).
    const hudEl = run.screen.querySelector('.bt-hud'), deckEl = run.screen.querySelector('.bt-deck');
    run.top = hudEl ? hudEl.getBoundingClientRect().bottom : 58;
    run.bottom = deckEl ? vh - deckEl.getBoundingClientRect().top : 128;
    const avail = vh - run.top - run.bottom;
    run.fit = Math.min(vw / W, avail / H) * 0.98;
    // As big as the meadow's world at most (its width spread over the arena), and no less than twice the fit.
    const worldW = (typeof WORLD !== 'undefined' && WORLD.worldSize) ? WORLD.worldSize().w : vw * 1.8;
    run.max = Math.max(run.fit * 2.4, (worldW / W) * 1.15);
    // The battle opens on the whole field (Sam, 18 Nov: it opened too far in; reviewer 2: their pile
    // was under the top bar). The ⤢ button goes in close on your half and back out.
    run.start = run.fit;
    run.close = Math.min(run.max, Math.max(run.fit * 1.9, (vw / W) * 1.3));
    if (!run.cam.set) run.cam = { zoom: run.start, x: W / 2, y: H / 2, set: true };
    clampCam();
  }
  function clampCam() {
    const c = run.cam;
    c.zoom = Math.max(run.fit, Math.min(run.max, c.zoom));
    const halfW = run.vw / 2 / c.zoom, halfH = (run.vh - run.top - run.bottom) / 2 / c.zoom;
    c.x = halfW * 2 >= W ? W / 2 : Math.max(halfW, Math.min(W - halfW, c.x));
    c.y = halfH * 2 >= H ? H / 2 : Math.max(halfH - 80, Math.min(H - halfH + 30, c.y));
  }
  const sx = (x) => (x - run.cam.x) * run.cam.zoom + run.vw / 2;
  const sy = (y) => (y - run.cam.y) * run.cam.zoom + run.top + (run.vh - run.top - run.bottom) / 2;
  const ax = (px) => (px - run.vw / 2) / run.cam.zoom + run.cam.x;
  const ay = (py) => (py - run.top - (run.vh - run.top - run.bottom) / 2) / run.cam.zoom + run.cam.y;
  /** Your zone: beasts can be placed anywhere below this line. Taps a little above it still count. */
  const SAFE_Y = BE.ZONE_Y;
  const inZone = (y) => y > SAFE_Y - 120;

  // ------------------------------------------------------------------ input
  function setMarker(x, y) {
    run.marker = Math.max(0.02, Math.min(0.98, x / W));
    run.markY = Math.max(SAFE_Y + 20, Math.min(H - 30, y));
    run.markPulse = 1;
  }
  function bindBattleInput() {
    const sc = run.screen, cv = run.canvas;
    sc.querySelector('#bt-pause').addEventListener('click', () => { click(); pause(true); });
    sc.querySelector('#bt-speed').addEventListener('click', (e) => { click(); run.speed = run.speed === 1 ? 2 : 1; e.currentTarget.textContent = `${run.speed}×`; e.currentTarget.classList.toggle('fast', run.speed > 1); });
    // In close on your half, or out to the whole field.
    sc.querySelector('#bt-view').addEventListener('click', () => {
      click();
      const zoomedIn = run.cam.zoom > run.fit * 1.05;
      run.cam.zoom = zoomedIn ? run.fit : run.close;
      run.cam.x = run.marker * W;
      run.cam.y = zoomedIn ? H / 2 : H;
      clampCam();
    });
    // Cards: a tap plays at the marker; a drag plays where it is let go (in your zone).
    run.cardEls.forEach((btn) => {
      let down = null;
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); down = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }; try { btn.setPointerCapture(e.pointerId); } catch (err) { /* a pointer the page did not see start */ } });
      btn.addEventListener('pointermove', (e) => {
        if (!down || e.pointerId !== down.id) return;
        if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 14) down.moved = true;
        if (down.moved) { run.drag = { i: Number(btn.dataset.i), x: e.clientX, y: e.clientY }; }
      });
      const up = (e) => {
        if (!down || e.pointerId !== down.id) return;
        const i = Number(btn.dataset.i);
        if (down.moved && run.drag) {
          const x = ax(e.clientX), y = ay(e.clientY);
          if (inZone(y) && x > 0 && x < W && e.clientY < run.vh - run.bottom) { setMarker(x, y); play(i); }
          else if (e.clientY < run.vh - run.bottom) toast('Drop it in your blue zone');
        } else play(i);
        run.drag = null;
        down = null;
      };
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', () => { run.drag = null; down = null; });
    });
    // The arena: tap your zone to choose where beasts come out; drag to look around; pinch or wheel to zoom.
    const ptrs = new Map();
    let pinch = null, tapAt = null;
    cv.addEventListener('pointerdown', (e) => {
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* as above */ }
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 1) tapAt = { x: e.clientX, y: e.clientY, t: performance.now() };
      if (ptrs.size === 2) { const [a, c] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - c.x, a.y - c.y), zoom: run.cam.zoom, mx: (a.x + c.x) / 2, my: (a.y + c.y) / 2 }; tapAt = null; }
    });
    cv.addEventListener('pointermove', (e) => {
      const p = ptrs.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (ptrs.size === 2 && pinch) {
        const [a, c] = [...ptrs.values()];
        const d = Math.hypot(a.x - c.x, a.y - c.y);
        zoomAt(pinch.mx, pinch.my, (pinch.zoom * d) / pinch.d);
      } else if (ptrs.size === 1) {
        if (tapAt && Math.hypot(e.clientX - tapAt.x, e.clientY - tapAt.y) > 10) tapAt = null;
        if (!tapAt) { run.cam.x -= dx / run.cam.zoom; run.cam.y -= dy / run.cam.zoom; clampCam(); }
      }
    });
    const end = (e) => {
      if (tapAt && ptrs.size === 1 && performance.now() - tapAt.t < 400) {
        const x = ax(e.clientX), y = ay(e.clientY);
        // One of your evolved beasts tapped on the field: its special, there (Sam, 18 Nov).
        const hero = specialAt(x, y);
        if (hero) run.battle.special(hero.card, hero);
        else if (inZone(y) && x > 10 && x < W - 10) { setMarker(x, y); sfx('tap'); }
        else if (y > 0 && x > 10 && x < W - 10) { run.marker = Math.max(0.02, Math.min(0.98, x / W)); run.markPulse = 1; run.laneT = 1.2; sfx('tap'); }
      }
      ptrs.delete(e.pointerId);
      if (ptrs.size < 2) pinch = null;
      tapAt = null;
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(e.clientX, e.clientY, run.cam.zoom * (e.deltaY < 0 ? 1.12 : 0.89)); }, { passive: false });
  }
  /** Your evolved beast at a tapped point (arena units) whose special is ready, if any. */
  function specialAt(x, y) {
    const b = run.battle;
    let best = null, bd = Infinity;
    for (const u of b.units) {
      if (u.side !== 'you' || !u.evolved || u.state === 'dying' || !b.canSpecial(u.card)) continue;
      const d = Math.hypot(u.x - x, u.y - u.r - y);
      if (d < u.r * 1.5 + 26 / run.cam.zoom && d < bd) { bd = d; best = u; }
    }
    return best;
  }
  function zoomAt(px, py, z) {
    const bx = ax(px), by = ay(py);
    run.cam.zoom = Math.max(run.fit, Math.min(run.max, z));
    run.cam.x = bx - (px - run.vw / 2) / run.cam.zoom;
    run.cam.y = by - (py - run.top - (run.vh - run.top - run.bottom) / 2) / run.cam.zoom;
    clampCam();
  }

  function play(i) {
    if (!run || run.paused || run.over || !run.ready) return;
    if (run.countdown > 0) { toast('Get ready…'); return; }
    const b = run.battle;
    const c = b.cards[i];
    if (!b.canDeploy(i)) {
      if (b.result) return;
      if (b.yours.length >= b.cap) toast(`${b.cap} on the field at most`);
      else if (b.time < c.ready) toast(`${D.T(c.id).name} is still recharging`);
      else toast(`Needs ${c.cost} mana`);
      sfx('nope');
      return;
    }
    b.deploy(i, run.marker, run.markY);
    if (run.tipUntil) { run.tipUntil = 0; B().tipSeen = true; }
  }
  function toast(text) {
    if (!run) return;
    const t = run.screen.querySelector('#bt-tip');
    t.textContent = text;
    t.classList.add('low');
    t.style.bottom = `${Math.round(run.bottom + 10)}px`;
    run.toastUntil = performance.now() + 1700;
    run.tipUntil = 0;
  }

  // ------------------------------------------------------------------ the loop
  function frame(now) {
    if (!run) return;
    const dt = Math.min(0.1, (now - run.last) / 1000);
    run.last = now;
    // (1.7, Sam 7 Dec: lag in Worlds 10 and 11 on a phone. Under about 40 frames a second for two
    // seconds running, the canvas drops a quarter of its sharpness, never below 1.25, never back up.)
    if (!run.paused && run.ready && dt > 0) {
      run.fpsT = (run.fpsT || 0) + dt; run.fpsN = (run.fpsN || 0) + 1;
      if (run.fpsT >= 2) {
        if (run.fpsN / run.fpsT < 40 && run.dpr > 1.25 && !document.hidden) { run.dpr = Math.max(1.25, run.dpr - 0.25); resize(); }
        run.fpsT = 0; run.fpsN = 0;
      }
    }
    if (!run.paused && run.ready) {
      if (run.countdown > 0) {
        const before = Math.ceil(run.countdown);
        run.countdown -= dt;
        const after = Math.ceil(Math.max(0, run.countdown));
        if (after !== before) { sfx(after > 0 ? 'count' : 'go'); if (after <= 0) run.goT = 0.9; }
      } else {
        run.acc += dt * run.speed;
        const STEP = 1 / 30;
        while (run.acc >= STEP) {
          run.battle.step(STEP);
          run.acc -= STEP;
          // (Sam, 8 Dec: beasts with nothing left to fight, and hurlers standing to throw, ran on the spot.
          // The walk goes on only as far as each one really moves, and one that has not moved for a fifth of
          // a second is drawn standing: u._still.)
          for (const u of run.battle.units) {
            const d = Math.hypot(u.x - (u._lx != null ? u._lx : u.x), u.y - (u._ly != null ? u._ly : u.y));
            u._lx = u.x; u._ly = u.y;
            u._still = d > 0.05 ? 0 : (u._still || 0) + STEP;
            if (u.state === 'walk' && d > 0.05) run.walk.set(u.uid, (run.walk.get(u.uid) || 0) + Math.min(d, u.speed * STEP * 1.5) / (u.side === 'you' ? 60 : 50));
          }
          events(run.battle.drain());
        }
      }
      tickFx(dt * run.speed, dt);
    }
    draw(now / 1000, dt);
    hud();
    if (run.battle.result && !run.ended) { run.ended = true; if (typeof BATTLE_SFX !== 'undefined') BATTLE_SFX.endMusic(run.battle.result === 'won'); setTimeout(finish, 1700); }
    requestAnimationFrame(frame);
  }

  /** Whether a unit's blows are drawn as shots (battle_engine.js: Range 3 and up, or a shooter). */
  const shoots = (u) => u.reach >= BE.SHOT_REACH || !!u.shooter;
  function colourOf(u) {
    if (u.side === 'you') return (ELEMENTS[(D.T(u.kind) || {}).element] || { color: '#ffd43b' }).color;
    const e = D.ENEMIES[u.kind];
    return e.look.shadow ? e.look.trim : e.look.eye === '#2a1a10' ? e.look.trim : e.look.eye;
  }

  /**
   * What a ranged unit shoots: a beast by its element (a fireball, a bubble, a gust, a rock, a beam
   * of light, a void orb, a spinning star, a holy orb), an enemy by its weapon (arrows, bolts,
   * bullets, a laser, a cannonball, a stone, a thrown potion, notes, or magic).
   */
  function shotStyle(u) {
    if (u.side === 'you') return { FIRE: 'fireball', WATER: 'bubble', WIND: 'gust', EARTH: 'rock', LIGHT: 'beam', VOID: 'void', COSMIC: 'star', DEITY: 'holy' }[(D.T(u.kind) || {}).element] || 'magic';
    const wpn = D.ENEMIES[u.kind].look.weapon || 'none';
    return { bow: 'arrow', longbow: 'arrow', crossbow: 'bolt', rifle: 'bullet', long_rifle: 'bullet', raygun: 'laser', cannon: 'cannonball', sling: 'stone', potion: 'potion', flute: 'note', lute: 'note', drum: 'note' }[wpn] || 'magic';
  }
  /** The burst at a beast's mouth as its shot leaves: colour, particle, how many, how fast. */
  const LAUNCH = {
    fireball: ['#ff8a3a', 'spark', 9, 150], bubble: ['#bfe8ff', 'spark', 7, 110], gust: ['#eaffff', 'smoke', 6, 130],
    rock: ['#a88a68', 'smoke', 7, 120], beam: ['#fff2b0', 'star', 7, 160], void: ['#b080ff', 'wisp', 7, 90],
    star: ['#ffe066', 'star', 8, 170], holy: ['#ffe8a0', 'star', 8, 140], magic: ['#d8b0ff', 'spark', 7, 130],
  };
  /** How fast a shot flies and how high it arcs (a fraction of the distance). */
  const SHOT = {
    arrow: { v: 2600, arc: 0.12 }, bolt: { v: 3000, arc: 0.06 }, bullet: { v: 5200, arc: 0 }, laser: { beam: 0.2 }, beam: { beam: 0.22 },
    cannonball: { v: 1500, arc: 0.3 }, stone: { v: 1700, arc: 0.28 }, potion: { v: 1400, arc: 0.35 }, note: { v: 1300, arc: 0.08, wobble: 1 },
    fireball: { v: 1900, arc: 0.1 }, bubble: { v: 1200, arc: 0.06, wobble: 1 }, gust: { v: 2200, arc: 0.02 }, rock: { v: 1600, arc: 0.26 },
    void: { v: 1600, arc: 0.05, wobble: 1 }, star: { v: 2000, arc: 0.1 }, holy: { v: 1800, arc: 0.06 }, magic: { v: 1800, arc: 0.1, wobble: 1 },
  };

  /** How a beast attacks up close, from how it moves and its best stat. */
  const beastStyles = new Map();
  /**
   * How a beast walks and fights (Sam, 18 Nov: "improved walking or running animation and unique
   * and varied attack animation depending on their stats or who they are ... same with beasts"),
   * from how it gets about, its best stat and a fixed pick of its own so two alike still differ.
   * Walkers: quick ones trot, tough ones waddle with a thud each step, strong ones stride. Hoppers
   * bound, fliers flap, floaters drift, swimmers undulate. Up close: sluggers slam down or chomp
   * twice, quick ones pounce or strike three times in a flurry, tough ones ram or stomp a ring
   * into the ground, fliers swoop, floaters swoop or twirl, swimmers roll. Ranged beasts with
   * Range as their best stat rise over a glowing ring to channel their shot; others spit and kick.
   */
  function beastStyle(id) {
    if (!beastStyles.has(id)) {
      const s = D.beastStats(id, 0);
      const mo = motionOf(id);
      const top = ['atk', 'hp', 'spd'].sort((a, c) => s[c] - s[a])[0];
      const own = D.hash(id + '|moves') % 2;
      let atk;
      if (mo === 'fly') atk = 'swoop';
      else if (mo === 'float') atk = own ? 'twirl' : 'swoop';
      else if (mo === 'swim') atk = 'roll';
      else if (mo === 'hop') atk = top === 'atk' ? 'slam' : 'pounce';
      else if (top === 'spd') atk = own ? 'flurry' : 'pounce';
      else if (top === 'hp') atk = own ? 'stomp' : 'ram';
      else atk = own ? 'chomp' : 'slam';
      const walk = mo === 'walk' ? (top === 'spd' ? 'trot' : top === 'hp' ? 'waddle' : 'stride') : mo;
      const ranged = s.rng >= Math.max(s.atk, s.hp, s.spd) ? 'channel' : 'spit';
      beastStyles.set(id, { atk, walk, ranged, pace: 1 + Math.min(0.6, (s.spd - 1) * 0.05) });
    }
    return beastStyles.get(id);
  }

  /** An evolved form's special: its name over it, and its own burst. */
  function specialFx(ev) {
    const u = ev.unit, a = ev.ability, A = D.ABILITIES[a];
    bigText(u.x, u.y - u.r * 2.4, `${A.icon} ${A.name}!`, '#ffe066', 1.6);
    sfx('sp_' + a);
    const R = { blast: 190, freeze: 210, gust: 230, quake: 210, heal: 240, gravity: 280, rally: 280 }[a];
    const col = { blast: '#ff7a2a', freeze: '#9ae8ff', gust: '#eaffff', quake: '#c8a070', heal: '#7af0a0', gravity: '#b080ff', rally: '#ff6a5a', starfall: '#ffe066', dash: '#ffffff', shield: '#9ad8ff', volley: '#ffe8a0', leap: '#d8c8a8' }[a];
    if (R) { ring(u.x, u.y, R, col); ring(u.x, u.y, R * 0.6, col); burst(u.x, u.y - u.r * 0.5, col, 26, 260, a === 'gravity' ? 'wisp' : a === 'gust' || a === 'quake' ? 'smoke' : 'spark'); }
    if (a === 'quake' || a === 'blast') run.shake = Math.max(run.shake, 10);
    if (a === 'heal' || a === 'rally') for (const o of ev.targets) burst(o.x, o.y - o.r, col, 6, 90, 'star');
    if (a === 'freeze') for (const o of ev.targets) burst(o.x, o.y - o.r, '#e8fbff', 6, 80, 'star');
    if (a === 'starfall' || a === 'volley') {
      const style = a === 'starfall' ? 'star' : shotStyle(u);
      const sp = SHOT[style] || SHOT.magic;
      for (const o of ev.targets) {
        const fx = a === 'starfall' ? o.x - 120 : u.x, fy = a === 'starfall' ? o.y - 700 : u.y - u.r;
        const d = Math.hypot(o.x - fx, o.y - fy);
        run.shots.push({ x: fx, y: fy, tx: o.x, ty: o.y - o.r * 0.7, t: 0, dur: sp.beam || 0.06 + d / (sp.v || 1800), arc: 0, wobble: 0, style, col, heavy: true, side: u.side, seed: Math.random() * 6 });
      }
    }
    // 1.6: the Starborn's.
    if (a === 'solarflare') { ring(u.x, u.y, 300, '#ffd23a'); ring(u.x, u.y, 180, '#ffffff'); burst(u.x, u.y - u.r, '#ffd23a', 40, 340, 'spark'); for (const o of ev.targets) burst(o.x, o.y - o.r, '#ff9a3a', 6, 120, 'spark'); run.shake = Math.max(run.shake, 12); }
    if (a === 'constellation' && ev.targets.length) { (run.chains = run.chains || []).push({ pts: [{ x: u.x, y: u.y - u.r }, ...ev.targets.map((o) => ({ x: o.x, y: o.y - o.r }))], until: run.battle.time + 0.9 }); for (const o of ev.targets) burst(o.x, o.y - o.r, '#ffffff', 10, 140, 'star'); }
    if (a === 'eventhorizon' && ev.from) { const c = ev.from; ring(c.x, c.y, 260, '#b06aff'); ring(c.x, c.y, 140, '#2a0a4a'); ring(c.x, c.y, 60, '#ffd8a0'); burst(c.x, c.y, '#b06aff', 40, 360, 'wisp'); burst(c.x, c.y, '#ffffff', 20, 200, 'star'); run.shake = Math.max(run.shake, 16); }
    if (a === 'leap' && ev.from) { burst(ev.from.x, ev.from.y, '#d8c8a8', 10, 120, 'smoke'); ring(u.x, u.y, 140, col); burst(u.x, u.y, '#d8c8a8', 16, 200, 'smoke'); }
    if (a === 'dash') burst(u.x, u.y, '#ffffff', 14, 160, 'smoke');
    if (a === 'anchor') for (const o of ev.targets) { (run.chains = run.chains || []).push({ pts: [{ x: u.x, y: u.y - u.r }, { x: o.x, y: o.y - o.r }], until: run.battle.time + 1.2, col: '200,168,255' }); burst(o.x, o.y - o.r, '#c8a8ff', 14, 160, 'spark'); }
  }
  /** A big call-out over the field; one near another still showing goes above it. */
  function bigText(x, y, s, col, life = 1.6) {
    let yy = y;
    for (let k = 0; k < 4; k++) {
      if (!run.fx.some((p) => p.kind === 'text' && p.big && p.life > 0.3 && Math.abs(p.x - x) < 120 && Math.abs(p.y - yy) < 34)) break;
      yy -= 36;
    }
    run.fx.push({ kind: 'text', x, y: yy, s, col, life, max: life, big: true });
  }
  /** An enemy's ability as it happens: a leap's dust, coming up from underground, a heal, a summons. */
  function traitFx(ev) {
    const u = ev.unit, T = D.TRAITS[ev.kind === 'surface' ? 'burrow' : ev.kind];
    if (ev.kind === 'leap') { burst(ev.from.x, ev.from.y, '#c8b8a0', 10, 120, 'smoke'); ring(u.x, u.y, u.r * 2, '#ffd08a'); }
    if (ev.kind === 'surface') { burst(u.x, u.y, '#8a6a48', 18, 180, 'smoke'); ring(u.x, u.y, u.r * 2.2, '#a88a68'); run.shake = Math.max(run.shake, 4); }
    if (ev.kind === 'heal') { ring(u.x, u.y, 220, '#7af0a0'); for (const o of ev.targets) burst(o.x, o.y - o.r, '#7af0a0', 4, 70, 'star'); }
    if (ev.kind === 'summon') { ring(u.x, u.y, u.r * 2.6, '#c070ff'); burst(u.x, u.y, '#c070ff', 12, 140, 'wisp'); }
    if (ev.kind === 'cloak') burst(u.x, u.y - u.r, '#d8e0ff', 8, 90, 'wisp');
    // 1.5: the Worlds 1 to 6 traits.
    if (ev.kind === 'blink') { burst(ev.from.x, ev.from.y - u.r, '#c8b0ff', 12, 140, 'wisp'); ring(ev.from.x, ev.from.y, u.r * 1.8, '#c8b0ff'); burst(u.x, u.y - u.r, '#ffffff', 10, 160, 'star'); }
    if (ev.kind === 'split') { burst(u.x, u.y - u.r * 0.6, '#b8ff8a', 16, 180, 'drop'); ring(u.x, u.y, u.r * 2.2, '#b8ff8a'); }
    if (ev.kind === 'enrage') { ring(u.x, u.y, u.r * 2.4, '#ff3030'); burst(u.x, u.y - u.r, '#ff5030', 16, 200, 'spark'); run.shake = Math.max(run.shake, 4); }
    if (ev.kind === 'regen') burst(u.x, u.y - u.r, '#7af0a0', 8, 80, 'star');
    if (ev.kind === 'bomb') {
      burst(u.x, u.y - u.r * 0.4, '#ffb43a', 34, 360, 'spark'); burst(u.x, u.y, '#3a2a20', 18, 220, 'smoke'); ring(u.x, u.y, 170, '#ffb43a'); ring(u.x, u.y, 110, '#ffffff');
      run.shake = Math.max(run.shake, 9); if (typeof BATTLE_SFX !== 'undefined') BATTLE_SFX.play('explosion');
    }
    if (T && ev.kind !== 'cloak' && ev.kind !== 'bomb') bigText(u.x, u.y - u.r * 2.6, `${T.icon} ${T.name}!`, '#ffb0b0', 1.2);
    if (ev.kind === 'bomb') bigText(u.x, u.y - u.r * 2.6, '🧨 Boom!', '#ffd08a', 1.2);
  }
  /** Over a unit: frozen (an icy sheen), stunned (stars going round), shielded (a bubble), roused by
   * a war cry (a red glow), dashing (streaks behind). */
  function statusFx(ctx, u, t, z) {
    const now = run.battle.time;
    const x = sx(u.x), y = sy(u.y), R = u.r * z;
    if (u.side === 'you' && u.evolved && run.battle.canSpecial(u.card)) {
      const k = (t * 1.4) % 1;
      ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = Math.max(2, 3.5 * z);
      ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.ellipse(x, y, R * 1.2, R * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(x, y, R * (1.2 + k), R * (0.42 + k * 0.35), 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.95; ctx.fillStyle = '#ffe680'; ctx.font = `800 ${Math.max(11, 18 * z)}px sans-serif`; ctx.textAlign = 'center';
      ctx.fillText('✦', x + R * 1.1, y - R * 2.2 + Math.sin(t * 5) * 3);
      ctx.globalAlpha = 1;
    }
    if (u.stunUntil > now) {
      if (u.frozen) { ctx.globalAlpha = 0.45; ctx.drawImage(ENEMY_ART.glowSprite('#bfefff'), x - R * 1.6, y - R * 3, R * 3.2, R * 3.2); ctx.globalAlpha = 1; }
      else for (let i = 0; i < 3; i++) { const a = t * 6 + (i * Math.PI * 2) / 3; ctx.fillStyle = '#ffe066'; ctx.font = `${Math.max(9, 14 * z)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('★', x + Math.cos(a) * R * 0.9, y - R * 2.6 + Math.sin(a) * R * 0.3); }
    }
    if (u.shieldUntil > now) { ctx.globalAlpha = 0.28 + 0.08 * Math.sin(t * 6); ctx.fillStyle = '#9ad8ff'; ctx.beginPath(); ctx.ellipse(x, y - R * 1.2, R * 1.5, R * 1.7, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 0.8; ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = Math.max(1.5, 2.5 * z); ctx.stroke(); ctx.globalAlpha = 1; }
    if (u.buffUntil > now) { ctx.globalAlpha = 0.35; ctx.drawImage(ENEMY_ART.glowSprite('#ff6a5a'), x - R * 1.5, y - R * 2.6, R * 3, R * 3); ctx.globalAlpha = 1; }
    if (u.anchorUntil > now) { ctx.globalAlpha = 0.5; ctx.drawImage(ENEMY_ART.glowSprite('#c8a8ff'), x - R * 1.3, y - R * 2.4, R * 2.6, R * 2.6); ctx.globalAlpha = 0.95; ctx.fillStyle = '#e8d8ff'; ctx.font = `800 ${Math.max(12, 18 * z)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('⚓', x - R * 0.9, y - R * 2.3 + Math.sin(t * 3) * 2); ctx.globalAlpha = 1; }
    else if (u.slowUntil > now) { ctx.globalAlpha = 0.6; ctx.drawImage(ENEMY_ART.glowSprite('#7ab8ff'), x - R * 1.3, y - R * 2.4, R * 2.6, R * 2.6); ctx.globalAlpha = 0.95; ctx.fillStyle = '#bfe8ff'; ctx.font = `800 ${Math.max(10, 15 * z)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('❄', x - R * 0.9, y - R * 2.3); ctx.globalAlpha = 1; }
    if (u.trait === 'aura') { ctx.globalAlpha = 0.22 + 0.08 * Math.sin(t * 3); ctx.strokeStyle = '#8ad8ff'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); ctx.ellipse(x, y, 180 * z, 180 * z * 0.35, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
    // World 7: burning (flames licking up) and poisoned (green bubbles).
    if (u.burnUntil > now) { for (let i = 0; i < 3; i++) { const fx = x + (i - 1) * R * 0.5, k = (t * 3 + i * 0.37) % 1; ctx.globalAlpha = 0.85 * (1 - k); ctx.fillStyle = i % 2 ? '#ffb43a' : '#ff6a1a'; ctx.beginPath(); ctx.ellipse(fx, y - R * (0.6 + k * 1.4), R * 0.16 * (1 - k * 0.5), R * 0.3 * (1 - k * 0.4), 0, 0, Math.PI * 2); ctx.fill(); } ctx.globalAlpha = 1; }
    if (u.poisonUntil > now) { for (let i = 0; i < 3; i++) { const k = (t * 1.2 + i / 3) % 1; ctx.globalAlpha = 0.8 * (1 - k); ctx.strokeStyle = '#9dff4a'; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); ctx.arc(x + Math.sin(t * 3 + i * 2) * R * 0.6, y - R * (1 + k * 1.6), Math.max(2, R * 0.12), 0, Math.PI * 2); ctx.stroke(); } ctx.globalAlpha = 1; }
    // 1.7, World 10: bleeding from a steel cut (red drops), and sealed by a talisman (striking at half speed).
    if (u.bleedUntil > now) { for (let i = 0; i < 2; i++) { const k = (t * 1.6 + i * 0.5) % 1; ctx.globalAlpha = 0.9 * (1 - k); ctx.fillStyle = '#d0102a'; ctx.beginPath(); ctx.ellipse(x + (i ? 0.4 : -0.3) * R, y - R * (1.4 - k * 1.2), Math.max(1.5, R * 0.08), Math.max(2.2, R * 0.13), 0, 0, Math.PI * 2); ctx.fill(); } ctx.globalAlpha = 1; }
    if (u.sealUntil > now) { ctx.save(); ctx.translate(x + R * 0.7, y - R * 2.1 + Math.sin(t * 4) * 2); ctx.rotate(0.2 + Math.sin(t * 3) * 0.1); const w = Math.max(6, R * 0.32), h = w * 2; ctx.fillStyle = '#f4ecd8'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.fillStyle = '#d0203a'; ctx.fillRect(-w * 0.3, -h * 0.3, w * 0.6, h * 0.45); ctx.strokeStyle = 'rgba(40,10,20,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(-w / 2, -h / 2, w, h); ctx.restore(); }
    // 1.7, World 11: doomed by seiðr (a violet glow and an orb), marked by the ravens (an eye), and a fate
    // woven by a Norn (a gold thread back to her, and a ring closing in on the moment it falls).
    if (u.doomUntil > now) { ctx.globalAlpha = 0.4 + 0.1 * Math.sin(t * 5); ctx.drawImage(ENEMY_ART.glowSprite('#c07aff'), x - R * 1.5, y - R * 2.7, R * 3, R * 3); ctx.globalAlpha = 0.95; ctx.font = `${Math.max(10, 15 * z)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🔮', x - R * 0.9, y - R * 2.2 + Math.sin(t * 4) * 2); ctx.globalAlpha = 1; }
    if (u.omenUntil > now) { ctx.globalAlpha = 0.9; ctx.font = `${Math.max(10, 15 * z)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('👁', x + R * 0.9, y - R * 2.4 + Math.sin(t * 3) * 2); ctx.globalAlpha = 1; }
    if (u.fateBy && u.fateAt > now) {
      const by = run.battle.units.find((o) => o.uid === u.fateBy), left = Math.max(0, Math.min(1, (u.fateAt - now) / 6));
      if (by && by.state !== 'dying' && by.hp > 0) { const bx = sx(by.x), byy = sy(by.y - by.r * 1.6); ctx.strokeStyle = `rgba(255,210,74,${0.35 + 0.25 * Math.sin(t * 6)})`; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); ctx.moveTo(bx, byy); ctx.quadraticCurveTo((bx + x) / 2, Math.min(byy, y) - 60 * z, x, y - R * 1.6); ctx.stroke(); }
      ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = Math.max(1.5, 3 * z); ctx.beginPath(); ctx.ellipse(x, y, R * (0.9 + left * 1.2), R * (0.32 + left * 0.42), 0, 0, Math.PI * 2); ctx.stroke();
    }
    // 1.6, World 9: a beast under mind control (violet swirls), and one frozen in time.
    if (u.charmedUntil > now) {
      ctx.globalAlpha = 0.35; ctx.drawImage(ENEMY_ART.glowSprite('#e07aff'), x - R * 1.6, y - R * 2.8, R * 3.2, R * 3.2);
      ctx.globalAlpha = 0.9; ctx.font = `${Math.max(10, 16 * z)}px sans-serif`; ctx.textAlign = 'center';
      for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; ctx.fillText('🌀', x + Math.cos(a) * R * 0.9, y - R * 2.3 + Math.sin(a) * R * 0.3); }
      ctx.globalAlpha = 1;
    }
    if (u.cocoonUntil > now) {
      ctx.fillStyle = 'rgba(216,240,160,0.88)'; ctx.strokeStyle = '#5a6020'; ctx.lineWidth = Math.max(1, 2 * z);
      ctx.beginPath(); ctx.ellipse(x, y - R * 1.1, R * 1.05, R * 1.45, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(90,96,32,0.6)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x - R * 0.85, y - R * (0.3 + i * 0.5)); ctx.quadraticCurveTo(x, y - R * (0.1 + i * 0.5), x + R * 0.85, y - R * (0.4 + i * 0.5)); ctx.stroke(); }
    }
    if (u.prisonUntil > now) {
      ctx.fillStyle = 'rgba(224,200,255,0.42)'; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(1, 2 * z);
      ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; ctx.lineTo(x + Math.cos(a) * R * 1.3, y - R * 1.1 + Math.sin(a) * R * 1.6); } ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.moveTo(x - R * 0.6, y - R * 2); ctx.lineTo(x - R * 0.2, y - R * 0.6); ctx.stroke();
    }
    if (u.pinnedUntil > now) { ctx.strokeStyle = '#d8d0c0'; ctx.lineWidth = Math.max(2, 4 * z); ctx.beginPath(); ctx.moveTo(x - R * 1.2, y - R * 2.2); ctx.lineTo(x + R * 0.4, y + R * 0.2); ctx.stroke(); ctx.fillStyle = '#8a8a7a'; ctx.beginPath(); ctx.moveTo(x - R * 1.2, y - R * 2.2); ctx.lineTo(x - R * 1.45, y - R * 2.1); ctx.lineTo(x - R * 1.1, y - R * 1.85); ctx.fill(); }
    if (u.agedUntil > now) { ctx.globalAlpha = 0.85; ctx.font = `${Math.max(10, 15 * z)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('⌛', x - R * 1.1, y - R * 2.1); ctx.globalAlpha = 1; }
    if (u.blindUntil > now) { ctx.fillStyle = 'rgba(8,2,18,0.75)'; ctx.beginPath(); ctx.ellipse(x, y - R * 1.6, R * 1.1, R * 0.35, 0, 0, Math.PI * 2); ctx.fill(); }
    if (u.stasisUntil > now) { ctx.globalAlpha = 0.5; ctx.drawImage(ENEMY_ART.glowSprite('#e07aff'), x - R * 1.3, y - R * 2.4, R * 2.6, R * 2.6); ctx.globalAlpha = 1; }
    if (u.dashUntil > now || u.charging) { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = Math.max(1.5, 3 * z); for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * R * 0.5, y + R * 0.4); ctx.lineTo(x + i * R * 0.5, y + R * 2.4); ctx.stroke(); } }
  }

  // ------------------------------------------------------------------ World 7 (1.5): the giants on screen
  const MOVE_WORD = { drop: 'Drop pods', command: 'Orders', mindcontrol: 'Mind control', rewind: 'Rewind', stasis: 'Time stop', build: 'Build', grid: 'Laser grid', dome: 'Barrier dome', overload: 'Overload', vanish: 'Vanish', shockwave: 'Shockwave', meteor: 'Meteors', pull: 'Gravity well', sweep: 'Laser sweep', spikes: 'Spikes', burrow: 'Burrow', drain: 'Drain', grab: 'Grab', scream: 'Scream', harden: 'Harden', eggs: 'Eggs', rift: 'Rift', chain: 'Chain lightning', orbit: 'Orbs', raise: 'Raise the fallen', mark: 'Mark of doom', stampede: 'Stampede', throw: 'Goblin throw', leap: 'Leap', slam: 'Slam', swarm: 'Swarm', sting: 'Stings', lane: 'Frost lane', boulder: 'Ice boulder', tail: 'Tail swipe', brood: 'Hatchlings', charge: 'Lunge', mirror: 'Mirror', clones: 'Glass doubles', beam: 'Beam', gas: 'Poison clouds', breath: 'Fire breath', gust: 'Wing gust', roar: 'Roar', steps: 'Footsteps', blink: 'Blink' };
  const MOVE_SFX = { drop: 'm_warn', command: 'm_roar', mindcontrol: 'm_mirror', rewind: 'm_mirror', stasis: 'm_charge', build: 'm_clang', grid: 'm_charge', dome: 'm_clang', overload: 'm_charge', vanish: 'm_blink', shockwave: 'm_warn', meteor: 'm_warn', pull: 'm_charge', sweep: 'm_charge', spikes: 'm_hiss', burrow: 'm_roar', drain: 'm_mirror', grab: 'm_hiss', scream: 'm_roar', harden: 'm_clang', eggs: 'm_hiss', rift: 'm_blink', chain: 'm_charge', orbit: 'm_mirror', raise: 'm_revive', mark: 'm_warn', stampede: 'm_roar', throw: 'm_throw', leap: 'm_roar', slam: 'm_warn', breath: 'm_inhale', tail: 'm_hiss', swarm: 'm_buzz', sting: 'm_buzz', lane: 'm_freeze', boulder: 'm_warn', brood: 'm_hiss', charge: 'm_roar', mirror: 'm_mirror', clones: 'm_mirror', blink: 'm_blink', beam: 'm_charge', gas: 'm_gas', gust: 'm_warn', roar: 'm_roar' };
  /** 1.7, World 11: the Bifröst's bands. */
  const RAINBOW = ['#ff4a4a', '#ffa83a', '#ffe85a', '#5aff7a', '#5ab8ff', '#a86aff'];
  const TYPE_RGB = { plasma: '122,240,255', psychic: '224,122,255', fire: '255,122,42', frost: '154,232,255', poison: '157,255,74', crush: '255,176,90', shock: '255,242,122', acid: '200,255,42', void: '176,106,255', sonic: '255,138,216', gravity: '138,154,255', steel: '232,238,248', spirit: '255,90,122', seidr: '192,122,255' };
  /** A boss's move as it starts and lands, its phases, rage, a stun that stops it. */
  function mutantFx(ev) {
    const u = ev.unit;
    const TY = typeof MUTANTS !== 'undefined' ? MUTANTS.TYPES : {};
    switch (ev.kind) {
      case 'cast':
        if (ev.move !== 'steps' && ev.move !== 'blink') bigText(u.x, u.y - u.r * 3.1, `${ev.name || MOVE_WORD[ev.move] || ''}!`, '#ffb8a8', 1.2);
        if (MOVE_SFX[ev.move]) sfx(MOVE_SFX[ev.move]);
        break;
      case 'land': {
        const col = (TY[ev.mtype] || {}).col || '#e0b070';
        if (ev.move === 'slam' || ev.move === 'leap' || ev.move === 'steps') {
          const big = ev.move !== 'steps';
          ring(ev.x, ev.y, ev.r || 150, col); if (big) ring(ev.x, ev.y, (ev.r || 150) * 0.6, col);
          burst(ev.x, ev.y, '#a89880', big ? 24 : 6, big ? 300 : 140, 'smoke');
          run.shake = Math.max(run.shake, big ? 16 : 3); sfx(big ? 'm_slam' : 'm_step');
        } else if (ev.move === 'roar') { ring(u.x, u.y, 250, '#ffe8a0'); ring(u.x, u.y, 160, '#ffe8a0'); run.shake = Math.max(run.shake, 8); }
        else if (ev.move === 'tail') { ring(u.x, u.y - u.r * 0.3, 240, '#ffd08a'); run.shake = Math.max(run.shake, 8); sfx('m_whip'); }
        else if (ev.move === 'gust') { burst(u.x, u.y + u.r, '#eaffff', 26, 380, 'smoke'); sfx('sp_gust'); }
        else if (ev.move === 'breath') sfx('m_breath');
        else if (ev.move === 'mirror') { ring(u.x, u.y, 220, '#e0d0ff'); burst(u.x, u.y - u.r, '#ffffff', 20, 260, 'star'); }
        else if (ev.move === 'swarm' || ev.move === 'clones' || ev.move === 'brood') burst(u.x, u.y - u.r * 1.2, ev.move === 'clones' ? '#e8f0ff' : ev.move === 'brood' ? '#c8ff8a' : '#ffe27a', 18, 220, 'spark');
        else if (ev.move === 'charge') run.shake = Math.max(run.shake, 10);
        else if (ev.move === 'burrow') { burst(u.x, u.y, '#8a6a48', 26, 300, 'smoke'); run.shake = Math.max(run.shake, 8); }
        else if (ev.move === 'eggs') burst(u.x, u.y + u.r, '#e8dcc0', 14, 200, 'spark');
        else if (ev.move === 'harden') { ring(u.x, u.y, u.r * 1.8, '#c8c8e8'); burst(u.x, u.y - u.r, '#e0e0ff', 16, 200, 'star'); }
        else if (ev.move === 'orbit') ring(u.x, u.y, 200, '#b06aff');
        else if (ev.move === 'rift' || ev.move === 'raise') burst(u.x, u.y - u.r, '#b06aff', 20, 240, 'wisp');
        break;
      }
      case 'emerge': ring(u.x, u.y, ev.r || 200, (TY[ev.mtype] || {}).col || '#c8ff2a'); ring(u.x, u.y, (ev.r || 200) * 0.6, '#a89880'); burst(u.x, u.y, '#8a6a48', 34, 380, 'smoke'); run.shake = Math.max(run.shake, 18); sfx('m_slam'); bigText(u.x, u.y - u.r * 3, 'It bursts up!', '#ffb8a8', 1.2); break;
      case 'scream': for (let k = 0; k < 3; k++) ring(u.x + Math.cos(ev.a) * ev.r * (0.3 + k * 0.3), u.y + Math.sin(ev.a) * ev.r * (0.3 + k * 0.3), 80 + k * 50, ev.col || '#ff8ad8'); run.shake = Math.max(run.shake, 10); sfx('m_roar'); break;
      case 'pull': ring(ev.x, ev.y, ev.r, '#8a9aff'); ring(ev.x, ev.y, ev.r * 0.5, '#8a9aff'); burst(ev.x, ev.y, '#c8d0ff', 20, 240, 'wisp'); run.shake = Math.max(run.shake, 8); sfx('m_slam'); break;
      case 'hurl': for (let k = 0; k <= 6; k++) { const f = k / 6; burst(ev.from.x + (u.x - ev.from.x) * f, ev.from.y + (u.y - ev.from.y) * f - Math.sin(f * Math.PI) * 220, '#e0b070', 3, 60, 'smoke'); } ring(u.x, u.y, 130, '#ffb05a'); run.shake = Math.max(run.shake, 10); sfx('m_slam'); bigText(u.x, u.y - u.r * 2.6, '💥 Hurled!', '#ffd0a0', 1.2); break;
      case 'chain': (run.chains = run.chains || []).push({ pts: ev.pts, until: run.battle.time + 0.5, col: ev.col }); for (const p of ev.pts.slice(1)) burst(p.x, p.y, '#fff27a', 6, 160, 'spark'); sfx('m_beam'); run.shake = Math.max(run.shake, 6); break;
      case 'hatch': burst(u.x, u.y - 20, '#e8dcc0', 18, 220, 'spark'); bigText(u.x, u.y - 60, 'Hatched!', '#ffb8a8', 1.1); sfx('m_splat'); break;
      case 'rift-spawn': burst(u.x, u.y, '#b06aff', 10, 160, 'wisp'); break;
      case 'doom': ring(u.x, u.y, u.r * 3, '#b06aff'); burst(u.x, u.y - u.r, '#e0c0ff', 30, 320, 'star'); bigText(u.x, u.y - u.r * 2.6, '☠ Doom!', '#e0c0ff', 1.4); run.shake = Math.max(run.shake, 14); sfx('m_slam'); break;
      case 'zone-land': {
        const z = ev.zone, col = (TY[z.type] || {}).col || '#ffffff';
        if (z.bolt) (run.chains = run.chains || []).push({ pts: [{ x: z.x - 30, y: z.y - 620 }, { x: z.x + 25, y: z.y - 300 }, { x: z.x - 10, y: z.y - 120 }, { x: z.x, y: z.y }], until: run.battle.time + 0.35, col: '224,122,255' });
        if (z.burst) burst(z.x, z.y, '#8a6a48', 18, 240, 'smoke');
        if (z.shape === 'lane') { for (let y = z.y; y < BE.ARENA.h; y += 150) burst(z.x, y, '#e8fbff', 5, 160, 'star'); run.shake = Math.max(run.shake, 8); sfx('sp_freeze'); }
        else { ring(z.x, z.y, z.r, col); burst(z.x, z.y, col, z.small ? 10 : 16, 220, z.type === 'poison' ? 'wisp' : 'smoke'); sfx(z.small ? 'm_splat' : z.type === 'poison' ? 'm_gas' : 'm_slam'); if (!z.small) run.shake = Math.max(run.shake, 6); }
        break;
      }
      case 'throw': (run.throws = run.throws || []).push({ from: ev.from, to: ev.to, start: run.battle.time, dur: ev.dur, peon: ev.peon, spin: Math.random() * 6 }); break;
      case 'beam': (run.beams = run.beams || []).push({ x: u.x, y: u.y - u.r * 1.4, a: ev.a, len: ev.len, w: ev.w, until: run.battle.time + 0.45, col: ev.mtype === 'gungnir' ? '#ffd24a' : (TY[ev.mtype] || {}).col || '#fff27a', rainbow: ev.mtype === 'bifrost' }); sfx('m_beam'); run.shake = Math.max(run.shake, 8); break;
      case 'phase':
        run.banner = { text: ev.text, t: 2.4, max: 2.4, champ: true }; sfx('m_phase'); run.shake = Math.max(run.shake, 12); ring(u.x, u.y, u.r * 3, '#ff6a3c');
        if (ev.burst) { ring(u.x, u.y, ev.burst.r, '#9dff4a'); burst(u.x, u.y - u.r, '#9dff4a', 30, 300, 'wisp'); }
        break;
      case 'enrage': run.banner = { text: ev.text, t: 2.4, max: 2.4, champ: true }; sfx('m_enrage'); break;
      case 'stagger': bigText(u.x, u.y - u.r * 3.4, '💥 Staggered!', '#ffe066', 1.6); burst(u.x, u.y, '#c8b8a0', 30, 360, 'smoke'); ring(u.x, u.y, u.r * 2.4, '#ffe066'); run.shake = Math.max(run.shake, 18); sfx('m_slam'); break;
      case 'interrupt': bigText(u.x, u.y - u.r * 3.1, '💫 Interrupted!', '#9ae6ff', 1.6); sfx('m_clang'); ring(u.x, u.y, u.r * 2, '#9ae6ff'); break;
      case 'blink': burst(ev.from.x, ev.from.y - 60, '#e8e0ff', 16, 200, 'star'); burst(u.x, u.y - 60, '#e8e0ff', 16, 200, 'star'); sfx('m_blink'); break;
      case 'revive': run.banner = { text: ev.text, t: 2.2, max: 2.2, champ: true }; ring(u.x, u.y, u.r * 3, '#ffe066'); burst(u.x, u.y - u.r, '#ffe066', 30, 260, 'star'); sfx('m_revive'); break;
      case 'text': bigText(u.x, u.y - u.r * 3.1, ev.text, ev.col || '#ffd0a0', 1.5); break;
      case 'pile': {
        // A giant's blow lands on your coins.
        const p = BE.PILES.you;
        burst(p.x + (Math.random() - 0.5) * 60, p.y - 20, '#ffd84a', Math.min(30, 6 + ev.sec * 6), 260, 'coin');
        text(p.x + 100, p.y - 130, `-${ev.sec.toFixed(1)}s`, '#ff6a6a');
        run.shake = Math.max(run.shake, 3 + ev.sec * 2);
        if (ev.sec >= 1) sfx('alarm');
        if (!(run.pileToastAt > performance.now())) { run.pileToastAt = performance.now() + 6000; toast('A giant is smashing your coins!'); }
        break;
      }
      // 1.6, World 9.
      case 'warp': burst(ev.from.x, ev.from.y - u.r, '#ff8ad8', 14, 200, 'wisp'); ring(ev.from.x, ev.from.y, u.r * 2, '#ff8ad8'); burst(u.x, u.y - u.r, '#ffe0ff', 14, 200, 'star'); ring(u.x, u.y, u.r * 2, '#ff8ad8'); bigText(u.x, u.y - u.r * 2.6, '🌀 Warped back!', '#ffb8f0', 1.2); sfx('m_blink'); break;
      case 'dodge': burst(ev.from.x, ev.from.y - u.r, '#c8c0ff', 10, 140, 'wisp'); sfx('m_blink'); break;
      case 'repulse': ring(u.x, u.y, ev.r, '#ff8a8a'); ring(u.x, u.y, ev.r * 0.6, '#ffd0d0'); burst(u.x, u.y - u.r, '#ffb0b0', 16, 260, 'spark'); run.shake = Math.max(run.shake, 6); sfx('m_slam'); break;
      case 'charm': ring(u.x, u.y, u.r * 2.4, '#e07aff'); burst(u.x, u.y - u.r, '#e07aff', 20, 220, 'wisp'); bigText(u.x, u.y - u.r * 2.6, '🌀 Mind controlled!', '#f0b0ff', 1.4); sfx('m_mirror'); break;
      case 'rewound': ring(u.x, u.y, u.r * 2.6, '#ffe08a'); burst(u.x, u.y - u.r, '#ffe08a', 26, 260, 'star'); bigText(u.x, u.y - u.r * 3, '⏪ Time rewound!', '#ffe08a', 1.5); sfx('m_revive'); break;
      case 'command': ring(u.x, u.y, 300, '#9ae8ff'); ring(u.x, u.y, 180, '#9ae8ff'); sfx('m_roar'); break;
      case 'shards': for (const o of ev.targets) run.shots.push({ x: u.x, y: u.y - u.r * 1.4, tx: o.x, ty: o.y - o.r * 0.7, t: 0, dur: 0.28, arc: 40, wobble: 0, style: 'star', col: '#e8e0ff', heavy: true, side: 'foe', seed: Math.random() * 6 }); break;
      // 1.7, World 10: the towers' defenders, the great drum, gates and falls; the warriors' beats, chains and mending.
      case 'w10shot': {
        const o = ev.to;
        if (ev.style === 'slash') { run.fx.push({ kind: 'slash', x: o.x, y: o.y - o.r * 0.6, r: o.r * 1.4, a: -0.8 + Math.random() * 0.5, life: 0.28, max: 0.28, col: '#e8eef8' }); sfx('m_clang'); break; }
        // (World 11: spears, sorcery, frost arrows, thrown axes and ravens: arc, wobble, colour.)
        const NORSE = { spear: [40, 0, '#e8eef8'], sorcery: [20, 0.8, '#c07aff'], icearrow: [60, 0, '#9ae8ff'], axe: [50, 0, '#e8eef8'], raven: [30, 0.5, '#1a1a24'] };
        const st = NORSE[ev.style] ? ev.style : ev.style === 'talisman' ? 'talisman' : ev.style === 'bullet' ? 'bullet' : 'arrow', nz = NORSE[st];
        run.shots.push({ x: ev.from.x, y: ev.from.y, tx: o.x, ty: o.y - o.r * 0.7, t: 0, dur: ev.dur, arc: nz ? nz[0] : st === 'arrow' ? 70 : st === 'talisman' ? 24 : 0, wobble: nz ? nz[1] : st === 'talisman' ? 0.7 : 0, style: st, col: nz ? nz[2] : st === 'talisman' ? '#ff5a7a' : '#fff6c8', heavy: ev.heavy, side: 'foe', seed: Math.random() * 6 });
        if (st === 'raven') sfx('m_whip');
        if (st === 'bullet') { burst(ev.from.x, ev.from.y, '#d8d0c0', 10, 140, 'smoke'); run.shake = Math.max(run.shake, 4); sfx('m_beam'); }
        break;
      }
      // 1.7, World 11: Heimdall's horn, Thor's hammer, Odin's spear, Fenrir's bite, a Norn's fate falling.
      case 'w11horn': run.banner = { text: ev.text, t: 2.6, max: 2.6, champ: true }; burst(u.x, u.y - u.r * 1.6, '#bfefff', 24, 300, 'star'); run.shake = Math.max(run.shake, 14); break;
      case 'w11hammer': { const tx = ev.x + Math.cos(ev.a) * ev.len, ty = ev.y + Math.sin(ev.a) * ev.len; run.shots.push({ x: ev.x, y: ev.y - 40, tx, ty: ty - 40, t: 0, dur: ev.dur, arc: 0, wobble: 0, style: 'hammer', col: '#fff27a', heavy: true, side: 'foe', seed: Math.random() * 6 }); for (let k = 1; k <= 6; k++) burst(ev.x + ((tx - ev.x) * k) / 6, ev.y + ((ty - ev.y) * k) / 6, '#fff27a', 3, 160, 'spark'); run.shake = Math.max(run.shake, 14); sfx('m_beam'); break; }
      case 'w11spear': { const tx = u.x + Math.cos(ev.a) * ev.len, ty = u.y + Math.sin(ev.a) * ev.len; run.shots.push({ x: u.x, y: u.y - u.r * 1.4, tx, ty, t: 0, dur: 0.35, arc: 0, wobble: 0, style: 'spear', col: '#ffd24a', heavy: true, size: 2.2, side: 'foe', seed: 0 }); run.shake = Math.max(run.shake, 16); sfx('m_clang'); break; }
      case 'w11bite': { const o = ev.to; if (o) { run.fx.push({ kind: 'slash', x: o.x, y: o.y - o.r * 0.9, r: o.r * 2, a: -0.4, life: 0.35, max: 0.35, col: '#ff5a3a' }); run.fx.push({ kind: 'slash', x: o.x, y: o.y - o.r * 0.3, r: o.r * 2, a: 2.7, life: 0.35, max: 0.35, col: '#ff5a3a' }); burst(o.x, o.y - o.r, '#d0102a', 14, 220, 'spark'); } run.shake = Math.max(run.shake, 18); sfx('m_roar'); break; }
      case 'w11fate': bigText(u.x, u.y - u.r * 2.8, ev.text, '#ffd24a', 1.3); burst(u.x, u.y - u.r, '#ffd24a', 18, 240, 'star'); ring(u.x, u.y, u.r * 2.2, '#ffd24a'); sfx('m_phase'); break;
      case 'w10aim': (run.aims = run.aims || []).push({ u, to: ev.to, until: run.battle.time + ev.dur, dur: ev.dur }); break;
      case 'w10drum': { const n11 = run.battle.level.world === 11, c1 = n11 ? '#bfefff' : '#ffd76a', c2 = n11 ? '#7ab8ff' : '#ff8a4a'; ring(u.x, u.y, ev.r, c1); ring(u.x, u.y, ev.r * 0.7, c2); ring(u.x, u.y, ev.r * 0.4, c1); run.shake = Math.max(run.shake, 10); sfx(n11 ? 'm_enrage' : 'm_slam'); bigText(u.x, u.y - u.r * 2.8, n11 ? '📯 Gjallarhorn!' : '🥁 DON!', c1, 1.1); break; }
      case 'w10beat': ring(u.x, u.y, 120, '#ffd76a'); burst(u.x, u.y - u.r * 1.2, '#ffd76a', 4, 90, 'spark'); break;
      case 'w10chain': (run.kchains = run.kchains || []).push({ u, to: ev.to, start: run.battle.time, until: run.battle.time + 0.6 }); burst(ev.from.x, ev.from.y, '#c8ccd8', 6, 120, 'smoke'); sfx('m_whip'); break;
      case 'w10mend': for (let k = 0; k <= 5; k++) burst(u.x + ((ev.to.x - u.x) * k) / 5, u.y - u.r + ((ev.to.y - ev.to.r - u.y + u.r) * k) / 5, '#9dffb0', 2, 50, 'star'); break;
      case 'w10gate': ring(u.x, u.y + u.r, u.r * 1.6, '#ff5a3a'); burst(u.x, u.y + u.r, '#ffb43a', 16, 200, 'spark'); run.shake = Math.max(run.shake, 8); sfx('m_roar'); break;
      case 'w10horns': run.banner = { text: `📯 ${ev.text}`, t: 2.6, max: 2.6, champ: true }; sfx('m_enrage'); run.shake = Math.max(run.shake, 8); break;
      case 'w10order': {
        if (u) { ring(u.x, u.y + u.r, u.r * 1.5, '#ff5a3a'); burst(u.x, u.y + u.r, '#ffb43a', 12, 180, 'spark'); }
        if (ev.loud) { run.banner = { text: ev.text, t: 2.4, max: 2.4 }; sfx('m_roar'); run.shake = Math.max(run.shake, 5); }
        else if (u) bigText(u.x, u.y + u.r * 1.9, ev.text, '#ffd76a', 1.4);
        if (ev.order === 'guard' && u) ring(u.x, u.y, u.r * 2.2, '#ffd76a');
        if (ev.order === 'flank') (run.lanes = run.lanes || []).push({ x: ev.side === 'L' ? 105 : 895, start: run.battle.time, until: run.battle.time + 3 });
        if (ev.order === 'assault') (run.lanes = run.lanes || []).push({ x: 500, start: run.battle.time, until: run.battle.time + 3 });
        break;
      }
      case 'w10open': run.banner = { text: `⛩ ${ev.text}`, t: 2.6, max: 2.6, champ: true }; if (u) { ring(u.x, u.y + u.r, u.r * 2, '#ffd76a'); burst(u.x, u.y + u.r, '#ffd76a', 24, 240, 'star'); } sfx('m_phase'); break;
      case 'w10fall': run.banner = { text: ev.text, t: 2.4, max: 2.4, champ: true }; burst(u.x, u.y, '#a89880', 40, 420, 'smoke'); burst(u.x, u.y - u.r, '#ff8a3a', 24, 320, 'spark'); ring(u.x, u.y, u.r * 2.6, '#ffd76a'); run.shake = Math.max(run.shake, ev.key === 'K' ? 26 : 18); sfx('m_slam'); break;
      case 'w10gale': for (let k = 0; k < 14; k++) { const a = ev.a + (Math.random() - 0.5) * 2 * ev.spread, d = Math.random() * ev.r; burst(u.x + Math.cos(a) * d, u.y + Math.sin(a) * d, ev.col, 2, 160, 'smoke'); } run.shake = Math.max(run.shake, 6); sfx('sp_gust'); break;
      case 'w10iai': burst(u.x + Math.cos(ev.a) * ev.len, u.y + Math.sin(ev.a) * ev.len, '#ffffff', 16, 260, 'star'); bigText(u.x, u.y - u.r * 3.2, '⚔ Iai!', '#e8eef8', 1.2); sfx('m_clang'); break;
      case 'w10sweep': ring(u.x, u.y, ev.r, ev.col); ring(u.x, u.y, ev.r * 0.65, ev.col); run.shake = Math.max(run.shake, 8); sfx('m_whip'); break;
      case 'w10flood': { const g0 = ev.gap - ev.gapW / 2, g1 = ev.gap + ev.gapW / 2; for (let x = 30; x < BE.ARENA.w; x += 70) if (x < g0 || x > g1) burst(x, ev.y + Math.random() * ev.h, '#9ae8ff', 3, 160, 'drop'); run.shake = Math.max(run.shake, 12); sfx('m_slam'); break; }
      default: break;
    }
  }
  /** What a blow on a boss did (weak spot, resisted, armour, flanked, core), now and then. */
  const TAG = { weak: ['Weak spot!', '#8aff8a'], resist: ['Resisted', '#c8c8d8'], armour: ['Armour', '#c8c8d8'], flank: ['Flanked!', '#ffe066'], core: ['Core hit!', '#ffd86a'], linked: ['Linked', '#c8a0ff'], reflect: ['Reflected!', '#e0f0ff'], dodge: ['Dodged!', '#c8c0ff'], barrier: ['Barrier', '#9af0ff'] };
  function tagFx(u, tag) {
    if (!TAG[tag] || (u._tagAt || 0) > run.battle.time) return;
    u._tagAt = run.battle.time + 1.4;
    run.fx.push({ kind: 'text', x: u.x + (Math.random() - 0.5) * u.r, y: u.y - u.r * 2.2, s: TAG[tag][0], col: TAG[tag][1], life: 1, max: 1, vy: -60 });
  }
  /**
   * The ground where a big attack will land, drawn true to where it hits (no squashing): faint at
   * first, filling towards its edge as the moment comes, its rim blinking faster; frost left on a
   * lane, clouds of poison.
   */
  function drawZones(ctx, t, z) {
    const now = run.battle.time;
    for (const q of run.battle.zones) {
      const rgb = TYPE_RGB[q.type] || '255,90,90';
      const k = q.linger ? 1 : Math.max(0, Math.min(1, (now - q.start) / Math.max(0.05, q.at - q.start)));
      const blink = 0.5 + 0.5 * Math.sin(t * (10 + k * 14));
      const path = (s = 1) => {
        ctx.beginPath();
        if (q.shape === 'ring') ctx.arc(sx(q.x), sy(q.y), Math.max(1, q.r * z * s), 0, Math.PI * 2);
        else if (q.shape === 'cone') { const cx = sx(q.x), cy = sy(q.y); ctx.moveTo(cx, cy); ctx.arc(cx, cy, Math.max(1, q.r * z * s), q.a - q.spread, q.a + q.spread); ctx.closePath(); }
        else if (q.shape === 'line') { const L = q.len * s, hw = q.w / 2, ca = Math.cos(q.a), sa = Math.sin(q.a); [[q.x - sa * hw, q.y + ca * hw], [q.x + ca * L - sa * hw, q.y + sa * L + ca * hw], [q.x + ca * L + sa * hw, q.y + sa * L - ca * hw], [q.x + sa * hw, q.y - ca * hw]].forEach(([x, y], i) => (i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y)))); ctx.closePath(); }
        else if (q.shape === 'lane') ctx.rect(sx(q.x - q.w / 2), sy(q.y), q.w * z, (q.y2 - q.y) * z * s);
        // (1.6: a band across the whole field, with one gap in it to stand in.)
        else if (q.shape === 'band') { const g0 = q.gap - q.gapW / 2, g1 = q.gap + q.gapW / 2; ctx.rect(sx(0), sy(q.y), g0 * z, q.h * z); ctx.rect(sx(g1), sy(q.y), (BE.ARENA.w - g1) * z, q.h * z); }
        else if (q.shape === 'wave') ctx.arc(sx(q.x), sy(q.y), Math.max(1, q.r * z * s), 0, Math.PI * 2);
      };
      ctx.save();
      if (q.shape === 'wave') {
        // A shockwave racing out: a bright front, a fading wake, the edge of where it will stop.
        const rgbW = TYPE_RGB[q.type] || '255,176,90', f = (q.front || 0) * z;
        ctx.strokeStyle = `rgba(${rgbW},0.35)`; ctx.lineWidth = Math.max(1, 2 * z); ctx.setLineDash([Math.max(4, 12 * z), Math.max(3, 8 * z)]); ctx.beginPath(); ctx.arc(sx(q.x), sy(q.y), q.r * z, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = `rgba(${rgbW},0.25)`; ctx.lineWidth = Math.max(4, 50 * z); ctx.beginPath(); ctx.arc(sx(q.x), sy(q.y), Math.max(1, f - 20 * z), 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = `rgba(${rgbW},0.9)`; ctx.lineWidth = Math.max(2, 10 * z); ctx.beginPath(); ctx.arc(sx(q.x), sy(q.y), Math.max(1, f), 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(1, 3 * z); ctx.stroke();
        ctx.restore();
        continue;
      }
      // 1.7, World 11: the Bifröst left burning on the ground, a band of rainbow light along its line.
      if (q.linger && q.kind === 'w11line') {
        const left = Math.max(0, Math.min(1, (q.until - now) / 1.2)), n = RAINBOW.length, ca = Math.cos(q.a), sa = Math.sin(q.a);
        ctx.lineCap = 'butt';
        RAINBOW.forEach((c2, i) => { const off = (i - (n - 1) / 2) * (q.w / n); ctx.globalAlpha = left * (0.32 + 0.1 * Math.sin(t * 4 + i)); ctx.strokeStyle = c2; ctx.lineWidth = (q.w / n) * z * 1.05; ctx.beginPath(); ctx.moveTo(sx(q.x - sa * off), sy(q.y + ca * off)); ctx.lineTo(sx(q.x + ca * q.len - sa * off), sy(q.y + sa * q.len + ca * off)); ctx.stroke(); });
        ctx.globalAlpha = left * 0.5; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, 3 * z); ctx.beginPath(); ctx.moveTo(sx(q.x), sy(q.y)); ctx.lineTo(sx(q.x + ca * q.len), sy(q.y + sa * q.len)); ctx.stroke();
        ctx.globalAlpha = 1;
        if (Math.random() < 0.3) { const f = Math.random(); burst(q.x + ca * q.len * f, q.y + sa * q.len * f, RAINBOW[Math.floor(Math.random() * n)], 1, 60, 'star'); }
        ctx.restore();
        continue;
      }
      if (q.linger && q.kind !== 'ice' && q.kind !== 'gas') {
        const left = Math.max(0, Math.min(1, (q.until - now) / 1.2)), cx = sx(q.x), cy = sy(q.y), R = (q.r || 60) * z;
        if (q.kind === 'fissure') {
          // A crack of burning plasma: a glowing line, flickering, embers on it.
          const ca = Math.cos(q.a), sa = Math.sin(q.a), x0 = sx(q.x), y0 = sy(q.y), x1 = sx(q.x + ca * q.len), y1 = sy(q.y + sa * q.len);
          ctx.lineCap = 'round'; ctx.globalAlpha = 0.5 * left; ctx.strokeStyle = '#7af0ff'; ctx.lineWidth = Math.max(3, q.w * z * 0.8); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
          ctx.globalAlpha = left * (0.7 + 0.3 * Math.sin(t * 14)); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.5, 5 * z);
          ctx.beginPath(); for (let i = 0; i <= 14; i++) { const f = i / 14, j = (i % 2 ? 1 : -1) * 8 * z; ctx.lineTo(x0 + (x1 - x0) * f - sa * j, y0 + (y1 - y0) * f + ca * j); } ctx.stroke();
          ctx.globalAlpha = 1;
          if (Math.random() < 0.2) burst(q.x + ca * q.len * Math.random(), q.y + sa * q.len * Math.random(), '#7af0ff', 1, 60, 'spark');
        } else if (q.kind === 'mine' || q.kind === 'trap') {
          // A mine (a disc with a blinking light) or a bear trap (open jaws), hard to see.
          const armed = now >= (q.armAt || 0), b2 = 0.5 + 0.5 * Math.sin(t * (armed ? 9 : 3));
          ctx.globalAlpha = 0.75 * left;
          if (q.kind === 'mine') { ctx.fillStyle = '#2a3038'; ctx.beginPath(); ctx.ellipse(cx, cy, 14 * z, 7 * z, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = armed ? `rgba(255,70,70,${b2})` : '#7af0ff'; ctx.beginPath(); ctx.arc(cx, cy - 2 * z, 3.5 * z, 0, Math.PI * 2); ctx.fill(); }
          else { ctx.strokeStyle = '#8a8070'; ctx.lineWidth = Math.max(1.5, 3 * z); ctx.beginPath(); ctx.ellipse(cx, cy, 16 * z, 7 * z, 0, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = '#c8c0b0'; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 16 * z, cy + Math.sin(a) * 7 * z); ctx.lineTo(cx + Math.cos(a) * 10 * z, cy + Math.sin(a) * 4 * z - 4 * z); ctx.lineTo(cx + Math.cos(a + 0.3) * 16 * z, cy + Math.sin(a + 0.3) * 7 * z); ctx.fill(); } }
          ctx.globalAlpha = 1;
        } else if (q.kind === 'rod') {
          // A lightning rod: an iron spike, a ring of crackling light round it.
          ctx.globalAlpha = 0.35 * left; ctx.strokeStyle = '#fff27a'; ctx.lineWidth = Math.max(1, 2 * z); ctx.setLineDash([Math.max(3, 10 * z), Math.max(2, 8 * z)]); ctx.beginPath(); ctx.ellipse(cx, cy, R, R * 0.62, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
          ctx.globalAlpha = left; ctx.fillStyle = '#4a4e58'; ctx.beginPath(); ctx.moveTo(cx - 5 * z, cy); ctx.lineTo(cx, cy - 90 * z); ctx.lineTo(cx + 5 * z, cy); ctx.fill();
          ctx.fillStyle = `rgba(255,242,122,${0.6 + 0.4 * Math.sin(t * 20)})`; ctx.beginPath(); ctx.arc(cx, cy - 90 * z, 7 * z, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1;
        } else if (q.kind === 'dark') {
          // An eclipse on the ground: a pool of darkness, a ring of corona light at its edge.
          const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, R); gr.addColorStop(0, `rgba(4,0,10,${0.85 * left})`); gr.addColorStop(0.85, `rgba(10,4,24,${0.7 * left})`); gr.addColorStop(1, 'rgba(10,4,24,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(cx, cy, R, R * 0.7, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = `rgba(255,224,138,${0.5 * left})`; ctx.lineWidth = Math.max(1.5, 3 * z); ctx.beginPath(); ctx.ellipse(cx, cy, R * 0.96, R * 0.67, 0, 0, Math.PI * 2); ctx.stroke();
        } else if (q.kind === 'stasis') {
          // Frozen time: a violet clock face on the ground, its hands barely turning.
          ctx.globalAlpha = 0.85 * left;
          const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, R); gr.addColorStop(0, 'rgba(224,122,255,0.3)'); gr.addColorStop(1, 'rgba(224,122,255,0.06)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(cx, cy, R, R * 0.62, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(240,200,255,0.8)'; ctx.lineWidth = Math.max(1.5, 3 * z); ctx.stroke();
          ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ctx.moveTo(cx + Math.cos(a) * R * 0.82, cy + Math.sin(a) * R * 0.51); ctx.lineTo(cx + Math.cos(a) * R * 0.95, cy + Math.sin(a) * R * 0.59); } ctx.stroke();
          const ha = t * 0.15, ma = t * 0.6; ctx.lineWidth = Math.max(2, 4 * z); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ha) * R * 0.45, cy + Math.sin(ha) * R * 0.28); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ma) * R * 0.7, cy + Math.sin(ma) * R * 0.43); ctx.stroke();
          ctx.globalAlpha = 1;
        } else if (q.kind === 'rift') {
          // A tear in the world: a jagged violet slit, glowing, turning slowly.
          ctx.translate(cx, cy); ctx.rotate(Math.sin(t * 0.7) * 0.2);
          const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.6); gr.addColorStop(0, `rgba(176,106,255,${0.6 * left})`); gr.addColorStop(1, 'rgba(176,106,255,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, R * 1.6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(8,2,16,${0.95 * left})`; ctx.strokeStyle = `rgba(224,192,255,${left})`; ctx.lineWidth = Math.max(1.5, 4 * z);
          ctx.beginPath(); for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 2, rr = (i % 2 ? 0.35 : 1) * R * (0.9 + 0.1 * Math.sin(t * 6 + i)); ctx.lineTo(Math.cos(a) * rr * 0.45, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke();
        } else {
          const col = { burn: '255,122,42', acid: '200,255,42', voiddust: '176,106,255', web: '235,235,245' }[q.kind] || '255,255,255';
          if (q.kind === 'web') {
            ctx.strokeStyle = `rgba(${col},${0.55 * left})`; ctx.lineWidth = Math.max(1, 1.6 * z);
            ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.6); } ctx.stroke();
            for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.ellipse(cx, cy, R * k / 3, R * 0.6 * k / 3, 0, 0, Math.PI * 2); ctx.stroke(); }
          } else {
            for (let i = 0; i < 5; i++) { const a = i * 1.26 + t * (q.kind === 'burn' ? 1.4 : 0.4), px = cx + Math.cos(a) * R * 0.45, py = cy + Math.sin(a) * R * 0.35, RR = R * 0.7; const g2 = ctx.createRadialGradient(px, py, 0, px, py, RR); g2.addColorStop(0, `rgba(${col},${0.36 * left})`); g2.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(px, py, RR, 0, Math.PI * 2); ctx.fill(); }
            if (q.kind === 'burn') for (let i = 0; i < 6; i++) { const k2 = (t * 1.5 + i / 6) % 1, px = cx + Math.sin(i * 2.4) * R * 0.6; ctx.globalAlpha = left * (1 - k2); ctx.fillStyle = i % 2 ? '#ffb43a' : '#ff6a1a'; ctx.beginPath(); ctx.ellipse(px, cy + Math.cos(i * 1.7) * R * 0.3 - k2 * 26 * z, 5 * z, 9 * z * (1 - k2 * 0.5), 0, 0, Math.PI * 2); ctx.fill(); }
            if (q.kind === 'acid') for (let i = 0; i < 5; i++) { const k2 = (t * 0.9 + i / 5) % 1; ctx.globalAlpha = left * (1 - k2); ctx.strokeStyle = '#e8ff8a'; ctx.lineWidth = Math.max(1, 1.5 * z); ctx.beginPath(); ctx.arc(cx + Math.sin(i * 3) * R * 0.5, cy + Math.cos(i * 2) * R * 0.3, (2 + k2 * 6) * z, 0, Math.PI * 2); ctx.stroke(); }
            ctx.globalAlpha = 1;
          }
        }
        ctx.restore();
        continue;
      }
      if (q.linger) {
        if (q.kind === 'ice') {
          path(); ctx.fillStyle = `rgba(200,240,255,${0.22 + 0.05 * Math.sin(t * 3)})`; ctx.fill(); ctx.strokeStyle = 'rgba(230,250,255,0.6)'; ctx.lineWidth = Math.max(1, 2 * z); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          for (let i = 0; i < 8; i++) { const yy = q.y + ((i * 211 + t * 30) % Math.max(1, q.y2 - q.y)); ctx.beginPath(); ctx.arc(sx(q.x + Math.sin(i * 7) * q.w * 0.35), sy(yy), Math.max(1.2, 3 * z), 0, Math.PI * 2); ctx.fill(); }
        } else if (q.kind === 'gas') {
          const left = Math.max(0, Math.min(1, (q.until - now) / 1.5));
          for (let i = 0; i < 5; i++) { const a = i * 1.26 + t * 0.4, cx = sx(q.x + Math.cos(a) * q.r * 0.45), cy = sy(q.y + Math.sin(a) * q.r * 0.35), R = q.r * z * 0.7; const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, R); gr.addColorStop(0, `rgba(157,255,74,${0.34 * left})`); gr.addColorStop(1, 'rgba(157,255,74,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); }
        }
        ctx.restore();
        continue;
      }
      path(); ctx.fillStyle = `rgba(${rgb},${0.1 + 0.1 * k})`; ctx.fill();
      ctx.strokeStyle = `rgba(${rgb},${0.5 + 0.45 * blink})`; ctx.lineWidth = Math.max(1.5, 4 * z);
      if (!q.small) ctx.setLineDash([Math.max(4, 14 * z), Math.max(3, 8 * z)]);
      ctx.stroke(); ctx.setLineDash([]);
      path(k); ctx.fillStyle = `rgba(${rgb},${0.18 + 0.22 * k})`; ctx.fill();
      // (World 8: something falling onto the mark, getting bigger as it comes; a skull on a Mark of doom.)
      if (q.fall && k > 0.1) { const cx = sx(q.x), cy = sy(q.y), h = (1 - k) * 600 * z, R2 = Math.max(2, q.r * z * 0.3 * (0.5 + k * 0.5)); const fc = { fire: '#ff7a1a', burn: '#ff7a1a', acid: '#c8ff2a', frost: '#e8fbff', gravity: '#c8d0ff', crush: '#c8b8a0', void: '#b06aff', voiddust: '#b06aff', web: '#ffffff' }[q.fall] || '#e8e0ff'; ctx.globalAlpha = 0.9; ctx.fillStyle = fc; ctx.beginPath(); ctx.arc(cx, cy - h, R2, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.moveTo(cx - R2, cy - h); ctx.lineTo(cx, cy - h - R2 * 5); ctx.lineTo(cx + R2, cy - h); ctx.fill(); ctx.globalAlpha = 1; }
      // (1.6: a lock-on reticle turning over its target; the move's own sign in its middle.)
      if (q.lock) {
        const cx = sx(q.x), cy = sy(q.y), R = q.r * z * (1.25 - 0.3 * k), spin = t * 3;
        ctx.strokeStyle = `rgba(255,80,80,${0.6 + 0.4 * blink})`; ctx.lineWidth = Math.max(1.5, 3 * z);
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
        for (let i = 0; i < 4; i++) { const a = spin + (i * Math.PI) / 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R * 0.55, cy + Math.sin(a) * R * 0.55); ctx.lineTo(cx + Math.cos(a) * R * 1.3, cy + Math.sin(a) * R * 1.3); ctx.stroke(); }
      }
      if (q.icon) {
        const mid = q.shape === 'line' ? Math.min(q.len, 300) * 0.5 : 0;
        const ix = sx(q.x + (q.shape === 'line' ? Math.cos(q.a) * mid : 0)), iy = q.shape === 'lane' ? sy(q.y + 220) : sy(q.y + (q.shape === 'line' ? Math.sin(q.a) * mid : 0));
        ctx.font = `${Math.max(14, 30 * z)}px sans-serif`; ctx.textAlign = 'center'; ctx.globalAlpha = 0.6 + 0.4 * blink; ctx.fillText(q.icon, ix, iy + 10 * z); ctx.globalAlpha = 1;
      }
      // (World 9: a drop pod falling onto its mark, flames under it.)
      if (q.pod && k > 0.05) {
        const cx = sx(q.x), cy = sy(q.y) - (1 - k) * 900 * z, w = Math.max(6, 26 * z), h = Math.max(10, 44 * z);
        ctx.fillStyle = 'rgba(122,240,255,0.5)'; ctx.beginPath(); ctx.moveTo(cx - w * 0.5, cy); ctx.lineTo(cx + w * 0.5, cy); ctx.lineTo(cx, cy - h * 2.6); ctx.fill();
        ctx.fillStyle = '#4a5664'; ctx.strokeStyle = '#141a22'; ctx.lineWidth = Math.max(1, 2 * z);
        ctx.beginPath(); ctx.moveTo(cx - w * 0.5, cy - h * 0.15); ctx.quadraticCurveTo(cx - w * 0.6, cy - h, cx, cy - h * 1.15); ctx.quadraticCurveTo(cx + w * 0.6, cy - h, cx + w * 0.5, cy - h * 0.15); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#7af0ff'; ctx.beginPath(); ctx.ellipse(cx, cy - h * 0.6, w * 0.18, h * 0.16, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffb43a'; ctx.beginPath(); ctx.ellipse(cx, cy + h * 0.05, w * 0.35, h * 0.18 * (0.8 + 0.4 * Math.sin(t * 40)), 0, 0, Math.PI * 2); ctx.fill();
      }
      if (q.mark) { ctx.font = `${Math.max(14, 34 * z)}px sans-serif`; ctx.textAlign = 'center'; ctx.globalAlpha = 0.6 + 0.4 * blink; ctx.fillText('☠', sx(q.x), sy(q.y) - q.r * z * 1.6); ctx.globalAlpha = 1; }
      if (q.small) { const cx = sx(q.x), cy = sy(q.y), R = q.r * z; ctx.strokeStyle = `rgba(${rgb},0.9)`; ctx.lineWidth = Math.max(1, 2 * z); ctx.beginPath(); ctx.moveTo(cx - R * 0.5, cy); ctx.lineTo(cx + R * 0.5, cy); ctx.moveTo(cx, cy - R * 0.5); ctx.lineTo(cx, cy + R * 0.5); ctx.stroke(); }
      ctx.restore();
    }
  }
  const lerpN = (a, b2, k) => a + (b2 - a) * k;
  /** Fire from a dragon's jaws, goblins in the air, beams, and the twins' tether. */
  function drawMutantFx(ctx, t, z) {
    const b = run.battle, now = b.time;
    for (const u of b.units) {
      const c = u.cast;
      if (!c || c.move.kind !== 'breath' || c.stage !== 'act' || u.state === 'dying') continue;
      // From the jaws (high on the body) down onto the ground it burns: the cone from its feet.
      const a = c.angle != null ? c.angle : c.a0, R = c.move.range;
      const mx = u.x + Math.cos(a) * u.r * 0.3, my = u.y - u.r * 2.7;
      const x0 = sx(mx), y0 = sy(my), fx = sx(u.x + Math.cos(a) * R), fy = sy(u.y + Math.sin(a) * R);
      const gr = ctx.createLinearGradient(x0, y0, fx, fy);
      gr.addColorStop(0, 'rgba(255,250,200,0.95)'); gr.addColorStop(0.25, 'rgba(255,190,60,0.85)'); gr.addColorStop(0.7, 'rgba(255,90,20,0.55)'); gr.addColorStop(1, 'rgba(200,30,0,0)');
      const sp = 0.2 + 0.03 * Math.sin(t * 30);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x0, y0);
      for (let k = 0; k <= 8; k++) { const aa = a - sp + (2 * sp * k) / 8; ctx.lineTo(sx(u.x + Math.cos(aa) * R), sy(u.y + Math.sin(aa) * R)); }
      ctx.closePath(); ctx.fill();
      if (Math.random() < 0.7) { const d = 0.2 + Math.random() * 0.8; burst(lerpN(mx, u.x + Math.cos(a) * R, d), lerpN(my, u.y + Math.sin(a) * R, d), Math.random() < 0.5 ? '#ffb43a' : '#ff6a1a', 2, 120, 'spark'); }
    }
    if (run.throws) {
      run.throws = run.throws.filter((th) => now - th.start < th.dur);
      for (const th of run.throws) {
        const k = (now - th.start) / th.dur;
        const gx = th.from.x + (th.to.x - th.from.x) * k, gy = th.from.y + (th.to.y - th.from.y) * k;
        const lift = Math.sin(k * Math.PI) * 520;
        ctx.globalAlpha = 0.35; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(sx(th.to.x + (gx - th.to.x) * 0.3), sy(th.to.y + (gy - th.to.y) * 0.3), 22 * z * (0.4 + k * 0.6), 7 * z * (0.4 + k * 0.6), 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
        const e = D.ENEMIES[th.peon];
        ctx.save(); ctx.translate(sx(gx), sy(gy - lift) + 20 * z); ctx.rotate(th.spin + k * 9); ctx.translate(0, -20 * z);
        ENEMY_ART.draw(ctx, th.peon, { t: now * 3, walk: 0, walkRaw: now * 4, atk: -1, heavy: false, hurt: 0, dying: 0, seed: 7, mut: {} }, (90 * z * D.enemySize(th.peon)) / (e.look.size || 1));
        ctx.restore();
      }
    }
    if (run.beams) {
      run.beams = run.beams.filter((bm) => bm.until > now);
      for (const bm of run.beams) {
        const k = (bm.until - now) / 0.45;
        const x0 = sx(bm.x), y0 = sy(bm.y), x1 = sx(bm.x + Math.cos(bm.a) * bm.len), y1 = sy(bm.y + Math.sin(bm.a) * bm.len);
        ctx.lineCap = 'round';
        if (bm.rainbow) { // (World 11: the Bifröst, in bands.)
          const n = RAINBOW.length, nx = -Math.sin(bm.a), ny = Math.cos(bm.a);
          RAINBOW.forEach((c2, i) => { const off = (i - (n - 1) / 2) * (bm.w / n) * z; ctx.globalAlpha = 0.75 * k; ctx.strokeStyle = c2; ctx.lineWidth = (bm.w / n) * z * 1.1; ctx.beginPath(); ctx.moveTo(x0 + nx * off, y0 + ny * off); ctx.lineTo(x1 + nx * off, y1 + ny * off); ctx.stroke(); });
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
        } else { ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = bm.col; ctx.lineWidth = bm.w * z; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
        ctx.globalAlpha = 0.95 * k; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = bm.w * z * 0.3; ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    // World 8 (1.5): a sweeping laser, draining tethers, orbs circling, the Wardens' link, held beasts, lightning.
    for (const u of b.units) {
      if (u.state === 'dying') continue;
      const c = u.cast;
      if (c && c.move.kind === 'sweep' && c.stage === 'act' && c.angle != null) {
        const col = TYPE_RGB[c.move.type] || '255,242,122', x0 = sx(u.x), y0 = sy(u.y - u.r * 1.6), x1 = sx(u.x + Math.cos(c.angle) * c.move.len), y1 = sy(u.y + Math.sin(c.angle) * c.move.len);
        ctx.lineCap = 'round';
        ctx.strokeStyle = `rgba(${col},0.45)`; ctx.lineWidth = c.move.w * z; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = c.move.w * z * 0.28; ctx.stroke();
        if (Math.random() < 0.6) burst(u.x + Math.cos(c.angle) * c.move.len * Math.random(), u.y + Math.sin(c.angle) * c.move.len * Math.random(), `rgb(${col})`, 2, 120, 'spark');
      }
      if (c && (c.move.kind === 'drain' || c.move.kind === 'strings') && c.stage === 'act') for (const o of c.targets || []) {
        const x0 = sx(u.x), y0 = sy(u.y - u.r * 1.8), x1 = sx(o.x), y1 = sy(o.y - o.r);
        ctx.strokeStyle = c.move.kind === 'strings' ? 'rgba(255,170,240,0.85)' : 'rgba(176,106,255,0.75)'; ctx.lineWidth = Math.max(2, 5 * z); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x0, y0); for (let i = 1; i <= 10; i++) { const k = i / 10; ctx.lineTo(x0 + (x1 - x0) * k + Math.sin(k * 12 + t * 10) * 6 * z * Math.sin(k * Math.PI), y0 + (y1 - y0) * k); } ctx.stroke();
        const k = (t * 1.5) % 1; ctx.fillStyle = '#e0c0ff'; ctx.beginPath(); ctx.arc(x1 + (x0 - x1) * k, y1 + (y0 - y1) * k, Math.max(2, 5 * z), 0, Math.PI * 2); ctx.fill();
      }
      if (u.orbitUntil > now) {
        const n = u.orbitN || 6, R = u.orbitR, col = TYPE_RGB[u.orbitType] || '176,106,255';
        for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + (now - (u.orbitStart || 0)) * 2.4, x = sx(u.x + Math.cos(a) * R), y = sy(u.y + Math.sin(a) * R * 0.5) - 30 * z; const gr = ctx.createRadialGradient(x, y, 0, x, y, 26 * z); gr.addColorStop(0, `rgba(${col},0.95)`); gr.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 26 * z, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 6 * z, 0, Math.PI * 2); ctx.fill(); }
      }
      if (u.side === 'you' && u.heldUntil > now) {
        // Held: tentacles, pincers or arms wrapped round it.
        const x = sx(u.x), y = sy(u.y), R = u.r * z, col = u.heldLook === 'pincer' ? '#c89a4a' : u.heldLook === 'arm' ? '#b88a7a' : '#4a2a5a';
        ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(3, R * 0.22);
        for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 0.9; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * R * 1.3, y + R * 0.2); ctx.quadraticCurveTo(x + Math.cos(a + 0.8) * R * 1.1, y - R * (0.6 + i * 0.3), x - Math.cos(a) * R * 0.6, y - R * (0.9 + 0.1 * Math.sin(t * 6 + i))); ctx.stroke(); }
      }
    }
    for (const w of b.units.filter((u) => u.mutant && u.mutant.link && u.state !== 'dying')) {
      for (const o of b.units) if (o !== w && o.uid > w.uid && o.mutant && o.mutant.link === w.mutant.link && o.state !== 'dying' && Math.hypot(o.x - w.x, o.y - w.y) < 380) {
        const x0 = sx(w.x), y0 = sy(w.y - w.r * 1.8), x1 = sx(o.x), y1 = sy(o.y - o.r * 1.8);
        ctx.strokeStyle = `rgba(200,208,255,${0.5 + 0.3 * Math.sin(t * 6)})`; ctx.lineWidth = Math.max(2, 5 * z); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }
    }
    // 1.6, World 9: a Puppeteer's links to its drones, and a mind's hold on one of your beasts.
    if (typeof MUTANTS !== 'undefined' && MUTANTS.links) for (const L of MUTANTS.links(b)) {
      ctx.strokeStyle = L.col; ctx.globalAlpha = 0.45 + 0.3 * Math.sin(t * 8); ctx.lineWidth = Math.max(1.5, (L.wide ? 5 : 3) * z); ctx.lineCap = 'round';
      ctx.setLineDash([Math.max(3, 10 * z), Math.max(2, 6 * z)]); ctx.lineDashOffset = -t * 40;
      ctx.beginPath(); ctx.moveTo(sx(L.x1), sy(L.y1)); ctx.lineTo(sx(L.x2), sy(L.y2)); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0; ctx.globalAlpha = 1;
    }
    if (run.chains) {
      run.chains = run.chains.filter((ch) => ch.until > now);
      for (const ch of run.chains) {
        const k = (ch.until - now) / 0.5;
        ctx.strokeStyle = `rgba(${ch.col || '255,242,122'},${k})`; ctx.lineWidth = Math.max(2, 5 * z); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        ch.pts.forEach((p, i) => { if (!i) { ctx.moveTo(sx(p.x), sy(p.y)); return; } const q = ch.pts[i - 1]; for (let s = 1; s <= 5; s++) { const f = s / 5; ctx.lineTo(sx(q.x + (p.x - q.x) * f + (s < 5 ? (Math.random() - 0.5) * 40 : 0)), sy(q.y + (p.y - q.y) * f + (s < 5 ? (Math.random() - 0.5) * 30 : 0))); } });
        ctx.stroke(); ctx.strokeStyle = `rgba(255,255,255,${k})`; ctx.lineWidth = Math.max(1, 2 * z); ctx.stroke();
      }
    }
    // 1.7, World 10: a gunner taking aim (a red line and sights, tightening), a kusarigama's chain pulling a beast in.
    if (run.aims) {
      run.aims = run.aims.filter((a) => a.until > now && a.to.state !== 'dying');
      for (const a of run.aims) {
        const k = 1 - (a.until - now) / a.dur, X = sx(a.to.x), Y = sy(a.to.y - a.to.r * 0.7), Rr = Math.max(6, a.to.r * z * (1.4 - k * 0.6));
        ctx.globalAlpha = 0.3 + 0.6 * k; ctx.strokeStyle = '#ff3c3c'; ctx.lineWidth = Math.max(1.2, (1 + 2.5 * k) * z);
        ctx.setLineDash([Math.max(4, 12 * z * (1 - k) + 2), Math.max(3, 6 * z)]);
        ctx.beginPath(); ctx.moveTo(sx(a.u.x), sy(a.u.y - a.u.r * 2.2)); ctx.lineTo(X, Y); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(X, Y, Rr, 0, Math.PI * 2); ctx.moveTo(X - Rr * 1.3, Y); ctx.lineTo(X + Rr * 1.3, Y); ctx.moveTo(X, Y - Rr * 1.3); ctx.lineTo(X, Y + Rr * 1.3); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    // The war council's raid or charge: a column of vermilion chevrons down the lane it takes.
    if (run.lanes) {
      run.lanes = run.lanes.filter((l) => l.until > now);
      for (const l of run.lanes) {
        const age = now - l.start, a = Math.min(1, age / 0.3) * Math.min(1, (l.until - now) / 0.8), X = sx(l.x), w = Math.max(10, 34 * z);
        ctx.strokeStyle = '#ff5a3a'; ctx.lineWidth = Math.max(3, 9 * z); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (let y = 760; y < 1760; y += 120) {
          const k = ((y - 760) / 1000 + age * 0.9) % 1;
          ctx.globalAlpha = a * (0.45 + 0.5 * Math.sin(k * Math.PI));
          const Y = sy(y + ((age * 260) % 120));
          ctx.beginPath(); ctx.moveTo(X - w, Y - w * 0.6); ctx.lineTo(X, Y); ctx.lineTo(X + w, Y - w * 0.6); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
    if (run.kchains) {
      run.kchains = run.kchains.filter((c) => c.until > now);
      for (const c of run.kchains) {
        const k = (now - c.start) / 0.6, x0 = sx(c.u.x), y0 = sy(c.u.y - c.u.r * 1.2), x1 = sx(c.to.x), y1 = sy(c.to.y - c.to.r * 0.8);
        ctx.globalAlpha = 1 - k * 0.6; ctx.strokeStyle = '#c8ccd8'; ctx.lineWidth = Math.max(1.5, 3 * z); ctx.setLineDash([Math.max(3, 7 * z), Math.max(2, 4 * z)]);
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 - 30 * z * (1 - k), x1, y1); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#e8eef8'; ctx.beginPath(); ctx.arc(x1, y1, Math.max(2.5, 5 * z), 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      }
    }
    const sol = b.units.find((u) => u.kind === 'twin_sol' && u.state !== 'dying'), luna = b.units.find((u) => u.kind === 'twin_luna' && u.state !== 'dying');
    if (sol && luna && sol.linked) {
      const x0 = sx(sol.x), y0 = sy(sol.y - sol.r * 1.6), x1 = sx(luna.x), y1 = sy(luna.y - luna.r * 1.6);
      const gr = ctx.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(255,207,58,0.7)'); gr.addColorStop(1, 'rgba(154,216,255,0.7)');
      ctx.strokeStyle = gr; ctx.lineWidth = Math.max(2, 6 * z); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x0, y0);
      for (let i = 1; i <= 12; i++) { const k = i / 12; ctx.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI * 4 + t * 8) * 8 * z * Math.sin(k * Math.PI)); }
      ctx.stroke();
    }
  }
  /** Each boss's health along the top: its name, phase marks, rage coming. */
  function bossBars(b) {
    const host = run.screen.querySelector('#bt-bossbars');
    if (!host) return;
    const bosses = b.units.filter((u) => u.mutant && u.side === 'foe');
    const key = bosses.map((u) => u.uid).join(',');
    if (host.dataset.key !== key) {
      host.dataset.key = key;
      host.innerHTML = bosses.map((u) => `<div class="bt-bossbar" data-uid="${u.uid}"><span class="bt-bb-name">${D.ENEMIES[u.kind].name}</span><span class="bt-bb-tag"></span><div class="bt-bb-track"><div class="bt-bb-fill"></div>${(u.mutant.phases || []).map((p) => `<i style="left:${p.at * 100}%"></i>`).join('')}</div></div>`).join('');
    }
    for (const u of bosses) {
      const row = host.querySelector(`[data-uid="${u.uid}"]`);
      if (!row) continue;
      row.querySelector('.bt-bb-fill').style.width = `${Math.max(0, (u.hp / u.maxHp) * 100).toFixed(1)}%`;
      row.classList.toggle('dead', u.state === 'dying');
      row.classList.toggle('enraged', !!u.enraged);
      const left = (u.mutant.enrage || 180) - (b.time - u.spawnT);
      const tag = u.enraged ? 'Enraged!' : left < 45 ? `Rage in ${Math.ceil(left)}s` : u.phase ? `Phase ${u.phase + 1}` : '';
      const tg = row.querySelector('.bt-bb-tag');
      if (tg.textContent !== tag) tg.textContent = tag;
    }
  }
  /** A World 7 level's card: how it is won, the hint, and each boss's weaknesses once met. */
  /** What a Challenge Dojo level pays, in words (dojo.js rewards(): it grows with the player). */
  function dojoRewardText(level) {
    const b = B(), [f, st] = [DOJO.rewards(level, true, false)[0], DOJO.rewards(level, false, true)[0]];
    const part = (r) => [`${r.income} minutes of your income`, r.crates ? `${r.crates} crate${r.crates > 1 ? 's' : ''}` : '', r.premium ? 'a premium crate' : '', r.shards && cometReached() ? `${r.shards} comet shards` : ''].filter(Boolean).join(', ');
    return `${cleared(level.id) ? '' : `First win: ${part(f)}. `}${b.stars[level.id] ? 'Star earned.' : `Its star: ${part(st)}.`}`;
  }
  function mutantCard(level, played) {
    const b = B();
    const rows = (level.bossIds || []).map((id) => {
      const e = D.ENEMIES[id], n = MUTANTS.bossNotes(id);
      if (!(played && b.seen[id])) return '<div class="bt-mut-row"><b>???</b><span class="bt-dim">Play the level to learn about this boss.</span></div>';
      return `<div class="bt-mut-row"><b>${e.name}</b><div class="bt-mut-chips">${n.weak ? `<span class="bt-mchip weak">Weak to ${n.weak}</span>` : ''}${n.resist ? `<span class="bt-mchip resist">Resists ${n.resist}</span>` : ''}${n.type ? `<span class="bt-mchip">${n.type.icon} ${n.type.name}: ${n.type.text}</span>` : ''}</div>${n.armour ? `<span class="bt-dim">${n.armour}</span>` : ''}${n.twin ? `<span class="bt-dim">${n.twin}</span>` : ''}${n.extra ? `<span class="bt-dim">${n.extra}</span>` : ''}</div>`;
    }).join('');
    // (1.6, World 9's wave levels: every enemy must fall; what each of them does, once met.)
    const waveRows = level.win === 'all' ? [...new Set(level.spawns.filter((s) => !s.boss).map((s) => s.foe))].map((id) => {
      const e = D.ENEMIES[id], tr = D.TRAITS[D.traitOf(id)];
      if (!(played && b.seen[id])) return '<div class="bt-mut-row"><b>???</b><span class="bt-dim">Play the level to learn about this enemy.</span></div>';
      return `<div class="bt-mut-row"><b>${e.name}</b>${tr ? `<div class="bt-mut-chips"><span class="bt-mchip">${tr.icon} ${tr.name}</span></div><span class="bt-dim">${tr.text}</span>` : ''}</div>`;
    }).join('') : '';
    // (1.7, World 10's sieges: the towers' defenders, then each warrior's rhythm, once met.)
    const SG = typeof MUTANTS !== 'undefined' && MUTANTS.SIEGE;
    // (World 11: its stave halls, Valhalla's defenders and Asgard's own council.)
    const siegeHead = (lv) => {
      const n11 = lv.world === 11, gd = n11 ? 'spear' : 'archer', gate = n11 ? 'stave hall' : 'gate tower';
      const keep = n11 ? 'Valhalla: the Gjallarhorn and the raven-keeper.' : 'The keep: the great drum and the great bow.';
      const council = n11 ? 'Asgard watches the field as it fights. A hall under attack calls its shield wall to fight off its attackers, wolf-coats run down whichever side has fewest of your beasts, valkyries go after your shooters, huntresses answer your brawlers and frost giants march out to break your giants, and when your end of the field is left bare the whole host charges straight at your coins.' : 'The Shogunate watches the field as it fights. A tower under attack calls out guards to fight off its attackers, quick raiders run down whichever side has fewest of your beasts, it sends hunters after shooters, archers against brawlers and breakers against giants, and when your end of the field is left bare it charges straight at your coins.';
      return `<div class="bt-mut-row"><b>The towers</b><span class="bt-dim">Left ${gate}: ${SG.DEF[(lv.siege.towers.L || {}).def || gd].name}. Right ${gate}: ${SG.DEF[(lv.siege.towers.R || {}).def || gd].name}. ${keep}</span></div><div class="bt-mut-row"><b>The war council</b><span class="bt-dim">${council}</span></div>`;
    };
    const siegeRows = level.win === 'keep' && SG ? siegeHead(level) + level.foes.filter((id) => D.ENEMIES[id] && D.ENEMIES[id].role !== 'tower' && !(level.bossIds || []).includes(id)).map((id) => {
      const e = D.ENEMIES[id], tr = D.TRAITS[D.traitOf(id)];
      if (!(played && b.seen[id])) return '<div class="bt-mut-row"><b>???</b><span class="bt-dim">Play the level to learn about this warrior.</span></div>';
      return `<div class="bt-mut-row"><b>${e.name}</b><div class="bt-mut-chips">${SG.RHYTHM_WORD[id] ? `<span class="bt-mchip rhythm">⏱ ${SG.RHYTHM_WORD[id]}</span>` : ''}${tr ? `<span class="bt-mchip">${tr.icon} ${tr.name}</span>` : ''}</div>${tr ? `<span class="bt-dim">${tr.text}</span>` : ''}</div>`;
    }).join('') : '';
    const rule = level.dojo ? (level.win === 'all' ? 'Defeat every enemy to win. Their camp has no coin pile, so guard yours.' : 'Beat the boss to win. Their camp has no coin pile, so guard yours.') : level.win === 'keep' ? (level.world === 11 ? 'A siege of Asgard. Bring down either stave hall to open Valhalla, then bring Valhalla down to win.' : 'A siege. Bring down either gate tower to unbar the keep, then bring down the keep to win.') + ' Each tower has a defender who strikes the beasts near it, and sends out its own warriors on its own clock. Guard your coins.' : level.win === 'all' ? `${level.waves} waves: defeat every enemy to win. The next wave comes once the field is clear, or when the one before has been out a while. Their camp has no coin pile, so guard yours.` : 'Beat the boss to win. Their camp has no coin pile, so guard yours.';
    return `<div class="bt-mutcard"><div class="bt-mut-rule">${rule}</div>${level.tip ? `<div class="bt-mut-tip">💡 ${level.tip}</div>` : ''}${rows}${waveRows}${siegeRows}</div>`;
  }
  /** One to five bleeding, dripping red stars: how dangerous a World 7 foe is, against World 7 only (Sam, 23 Nov). */
  const BLOOD_STAR = '<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 1.5l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.6l-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z" fill="#c8102e" stroke="#4a0008" stroke-width="1.4" stroke-linejoin="round"/><path d="M7.6 18.4c-.2 2.4.4 4 .9 5.6.5-1.4.9-2.8.9-4.6zM15.4 18.8c.1 2.2.6 3.4 1.1 4.6.4-1.2.6-2.3.4-3.7z" fill="#c8102e" stroke="#4a0008" stroke-width=".9"/><circle class="drip" cx="8.5" cy="26" r="1.4" fill="#c8102e"/><circle class="drip d2" cx="16.5" cy="25" r="1.2" fill="#c8102e"/><path d="M8.6 7.4l2.2-1" stroke="#ff8a9a" stroke-width="1.3" stroke-linecap="round"/></svg>';
  /** 1.6: the sixth, a demon star (horned, black and crimson), for the deadliest only. */
  const DEMON_STAR = '<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M6.2 6.4 4.4 1.2 8.8 4.6M17.8 6.4l1.8-5.2-4.4 3.4" fill="#3a0a14" stroke="#ff3a5a" stroke-width="1.1" stroke-linejoin="round"/><path d="M12 3.5l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 19.6l-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z" fill="#1a0408" stroke="#ff3a5a" stroke-width="1.4" stroke-linejoin="round"/><path d="M9.2 12.6l1.6.9M14.8 12.6l-1.6.9" stroke="#ff5a3a" stroke-width="1.6" stroke-linecap="round"/><path class="drip" d="M12 21.5c-.9 2.4-1.6 3.4-1.6 4.6a1.6 1.6 0 0 0 3.2 0c0-1.2-.7-2.2-1.6-4.6z" fill="#c8102e"/></svg>';
  const bloodHtml = (d) => { let s = ''; for (let i = 1; i <= 5; i++) s += `<span class="bt-blood ${d >= i ? 'full' : d >= i - 0.5 ? 'half' : ''}">${BLOOD_STAR}</span>`; return s; };
  const demonHtml = (d) => (d > 5 ? `<span class="bt-blood demon ${d >= 6 ? 'full' : 'half'}" title="${d >= 6 ? 'Six' : 'Five and a half'} stars: as deadly as they come">${DEMON_STAR}</span>` : '');
  /** 1.7, World 10: a samurai war mask (a black helmet with a gold horned crest over a snarling vermilion face) in place of a star, one to five. */
  const ONI_MASK = '<svg viewBox="0 0 32 34" aria-hidden="true"><path d="M15 10.4C11.4 7.4 7.6 4.2 5.2.6c1.4 4 4 7.4 7.4 10.6zM17 10.4c3.6-3 7.4-6.2 9.8-9.8-1.4 4-4 7.4-7.4 10.6z" fill="#ffd76a" stroke="#4a2a00" stroke-width=".8" stroke-linejoin="round"/><path d="M5.4 14.2 1.2 11.6l1.4 5.4zM26.6 14.2l4.2-2.6-1.4 5.4z" fill="#c8202a" stroke="#2a0608" stroke-width=".8" stroke-linejoin="round"/><path d="M5.2 14.6C5.4 7.2 26.6 7.2 26.8 14.6z" fill="#1c141e" stroke="#0a060a" stroke-width=".9"/><path d="M7.4 10.4C12 8.6 20 8.6 24.6 10.4" stroke="#3a2c40" stroke-width=".9" fill="none"/><circle cx="16" cy="10.6" r="1.6" fill="#ffd76a" stroke="#4a2a00" stroke-width=".6"/><path d="M5 14.4h22" stroke="#ffd76a" stroke-width="1.2"/><path d="M7 15.2h18c.4 6.8-2.2 12.4-9 17.2-6.8-4.8-9.4-10.4-9-17.2z" fill="#b8141e" stroke="#2a0608" stroke-width="1"/><path d="M7.8 16.4 14.6 19M24.2 16.4 17.4 19" stroke="#140206" stroke-width="2.2" stroke-linecap="round"/><path d="M9.2 18.6l4.6 1.4-4.2 1.4zM22.8 18.6l-4.6 1.4 4.2 1.4z" fill="#ffd76a" stroke="#140206" stroke-width=".6" stroke-linejoin="round"/><path d="M15 20.4l-1 2.6M17 20.4l1 2.6" stroke="#5a0610" stroke-width=".8" stroke-linecap="round"/><path d="M10 23.6c4-1.8 8-1.8 12 0-1.6 4.6-3.6 6.4-6 6.4s-4.4-1.8-6-6.4z" fill="#140206"/><path d="M11.2 23.4l1.1 3 .9-3.3M20.8 23.4l-1.1 3-.9-3.3M13.6 29.2l.6-2.2.8 2.6M18.4 29.2l-.6-2.2-.8 2.6" fill="#f4ecd8"/><path d="M9.6 23.2l-2.6 1.6M22.4 23.2l2.6 1.6M9.8 24.6 7.6 26.6M22.2 24.6l2.2 2" stroke="#f4ecd8" stroke-width=".8" stroke-linecap="round"/></svg>';

  // (1.7, World 11: an iron spectacle helm with a gold brow and a mail curtain.)
  const HELM = '<svg viewBox="0 0 32 34" aria-hidden="true"><path d="M6 25c1.6 6.4 18.4 6.4 20 0v5.4c-3 3.2-17 3.2-20 0z" fill="#4a5262" stroke="#141a24" stroke-width=".7"/><path d="M5 21C5 9 10 3 16 3s11 6 11 18v4H5z" fill="#8a96a8" stroke="#141a24" stroke-width=".9"/><path d="M16 3.4v12" stroke="#ffd24a" stroke-width="2" stroke-linecap="round"/><path d="M5 15.4h22v3.4H5z" fill="#ffd24a" stroke="#5a3a00" stroke-width=".8"/><path d="M6.6 19.2c0 4.4 3 6.4 6.4 6.4l3-2 3 2c3.4 0 6.4-2 6.4-6.4z" fill="#5a6474" stroke="#141a24" stroke-width=".8"/><ellipse cx="11.6" cy="21.2" rx="2.7" ry="1.9" fill="#06080e"/><ellipse cx="20.4" cy="21.2" rx="2.7" ry="1.9" fill="#06080e"/><circle cx="11.6" cy="21.2" r=".9" fill="#9ae8ff"/><circle cx="20.4" cy="21.2" r=".9" fill="#9ae8ff"/><path d="M15 18.8h2v8.4h-2z" fill="#ffd24a" stroke="#5a3a00" stroke-width=".5"/></svg>';
  // (1.7, Sam 7 Dec: halves, and a sixth for the deadliest bosses, the world's own mask or helm burning,
  // as World 8's and 9's demon star. World 10: its first four lords five, the rest past five, Hoshikage
  // six. World 11, the harder: every god past five, Surtr and Odin six.)
  const ONI_PAST_FIVE = {
    shirasaya: 5.5, hone_no_o: 5.5, amatsu: 5.5, agyo: 5.5, ungyo: 5.5, hoshikage: 6,
    heimdall: 5.5, skadi: 5.5, tyr: 5.5, loki: 5.5, freyja: 5.5, hel: 5.5, jormungandr: 5.5, thor: 5.5, fenrir: 5.5, surtr: 6, odin: 6,
  };
  const oniHtml = (d, pic = ONI_MASK) => {
    const helm = pic === HELM ? 'helm' : '', word = helm ? 'helms' : 'masks';
    let s = '';
    for (let i = 1; i <= 5; i++) s += `<span class="bt-oni ${helm} ${d >= i ? 'full' : d >= i - 0.5 ? 'half' : ''}">${pic}</span>`;
    if (d > 5) s += `<span class="bt-oni ${helm} demon ${d >= 6 ? 'full' : 'half'}">${pic}</span>`;
    return `<span class="bt-onis" title="${d > 5 ? `${d >= 6 ? 'Six' : 'Five and a half'} ${word}: as deadly as they come` : `${d} of 5`}">${s}</span>`;
  };
  /** 1.7 (Sam, 8 Dec): the Challenge Dojos' foes are rated in nunchucks, one to six. */
  const NUNCHUCK = '<svg viewBox="0 0 32 34" aria-hidden="true"><path d="M9 4.5c2 3.6 5 4.8 7 4.6s5-1 7-4.6" fill="none" stroke="#c8ccd6" stroke-width="1.6" stroke-dasharray="1.6 1.2" stroke-linecap="round"/><rect x="5.6" y="2.2" width="5.4" height="26" rx="2.4" transform="rotate(-14 8.3 15.2)" fill="#b86a2a" stroke="#3a1a08" stroke-width="1.2"/><rect x="21" y="2.2" width="5.4" height="26" rx="2.4" transform="rotate(14 23.7 15.2)" fill="#b86a2a" stroke="#3a1a08" stroke-width="1.2"/><path d="M4.6 9.4l5.6-1.4M7.4 21.8l5.6-1.4M21.8 8l5.6 1.4M19 20.4l5.6 1.4" stroke="#1a1a1a" stroke-width="1.6"/><circle cx="8.6" cy="3.8" r="1.4" fill="#e8e8f0" stroke="#3a1a08" stroke-width=".7"/><circle cx="23.4" cy="3.8" r="1.4" fill="#e8e8f0" stroke="#3a1a08" stroke-width=".7"/></svg>';
  const nunHtml = (d) => { let s = ''; for (let i = 1; i <= 6; i++) s += `<span class="bt-nun ${d >= i ? 'full' : d >= i - 0.5 ? 'half' : ''}">${NUNCHUCK}</span>`; return `<span class="bt-nuns" title="${d} of 6 nunchucks">${s}</span>`; };
  const dangerHtml = (id) => (D.ENEMIES[id].look.nun ? nunHtml(D.ENEMIES[id].look.nun) : D.ENEMIES[id].world >= 10 ? oniHtml(ONI_PAST_FIVE[id] || D.ENEMIES[id].look.oni || 3, D.ENEMIES[id].world === 11 ? HELM : ONI_MASK) : D.ENEMIES[id].world >= 7 && typeof MUTANTS !== 'undefined' ? `<span class="bt-bloods">${bloodHtml(MUTANTS.bloodStars(id))}${demonHtml(MUTANTS.bloodStars(id))}</span>` : heartsHtml(D.difficulty(id)));

  function events(list) {
    for (const ev of list) {
      const u = ev.unit;
      switch (ev.type) {
        case 'deploy': sfx('deploy'); burst(u.x, u.y, colourOf(u), 14, 160, 'spark'); ring(u.x, u.y, u.r * 1.8, colourOf(u)); if (u.giant) { run.shake = Math.max(run.shake, 10); ring(u.x, u.y, u.r * 2.8, '#ffe9a0'); burst(u.x, u.y, '#c8b8a0', 16, 200, 'smoke'); } break;
        case 'giant': giantFx(ev); break;
        case 'spawn':
          sfx('spawn');
          if (D.ENEMIES[u.kind].look.shadow) burst(u.x, u.y - 10, '#6a5a8a', 8, 90, 'smoke'); else burst(u.x, u.y, '#c8b8a0', 8, 80, 'smoke');
          if (u.elite) { burst(u.x, u.y - u.r, '#ffd84a', 16, 200, 'star'); ring(u.x, u.y, u.r * 2.2, '#ffd84a'); }
          if (u.champ) { burst(u.x, u.y - u.r, '#ff6a3c', 26, 260, 'spark'); ring(u.x, u.y, u.r * 2.6, '#ff6a3c'); run.shake = Math.max(run.shake || 0, 7); }
          if (!B().seen[u.kind]) seenNow(u.kind);
          if (u.variant === 'giant') bigText(u.x, u.y - u.r * 2.8, 'Giant!', '#ffd08a', 1.1);
          break;
        case 'wave': run.banner = { text: ev.text, t: 2.2, max: 2.2, champ: !!ev.champ }; sfx('rally'); break;
        case 'special': specialFx(ev); break;
        case 'special-miss': bigText(u.x, u.y - u.r * 2.4, 'Nothing in reach', '#c8d0e8', 1.1); sfx('nope'); break;
        case 'portal': for (const [rr, life] of [[2.8, 1.3], [2, 1.1], [1.3, 0.9]]) run.fx.push({ kind: 'ring', x: u.x, y: u.y, r: u.r * rr, life, max: life, col: '#b080ff' }); burst(u.x, u.y - u.r, '#b080ff', 22, 170, 'wisp'); bigText(u.x, u.y - u.r * 2.6, '🌀 Portal!', '#d8b0ff', 1.1); break;
        case 'trait': traitFx(ev); break;
        case 'lob': {
          const sh = ev.shell;
          run.shots.push({ x: u.x, y: u.y - u.r * 1.2, tx: sh.x, ty: sh.y, t: 0, dur: ev.dur, arc: 300, wobble: 0, style: 'cannonball', col: '#3a2a20', heavy: false, side: 'foe', seed: 0 });
          run.fx.push({ kind: 'marker', x: sh.x, y: sh.y, r: sh.r, life: ev.dur, max: ev.dur });
          burst(u.x, u.y - u.r * 1.2, '#c8b8a0', 5, 90, 'smoke');
          break;
        }
        case 'boom':
          // (1.7: one of Elyrion's red comets landing.)
          // (Its embers bursting again, and the stars that fall after Transcendence.)
          if (ev.giant === 'ember') { ring(ev.x, ev.y, ev.r * 1.1, '#ffb44a'); burst(ev.x, ev.y, '#ff6a2a', 12, 220, 'spark'); burst(ev.x, ev.y, '#ffe08a', 6, 160, 'star'); break; }
          if (ev.giant === 'starfall') { ring(ev.x, ev.y, ev.r * 1.3, '#ffffff'); ring(ev.x, ev.y, ev.r * 0.8, '#8affd0'); burst(ev.x, ev.y, '#ffffff', 10, 240, 'star'); burst(ev.x, ev.y, '#c8a8ff', 8, 200, 'spark'); run.shake = Math.max(run.shake, 3); break; }
          if (ev.giant === 'volley') { ring(ev.x, ev.y, ev.r * 1.3, '#ff4a4a'); ring(ev.x, ev.y, ev.r * 0.7, '#ffd08a'); burst(ev.x, ev.y, '#ff3a3a', 14, 240, 'spark'); burst(ev.x, ev.y, '#ffe08a', 8, 200, 'star'); run.shake = Math.max(run.shake, 4); if (typeof BATTLE_SFX !== 'undefined') BATTLE_SFX.play('explosion'); break; }
          burst(ev.x, ev.y, '#ffb43a', 22, 280, 'spark'); burst(ev.x, ev.y, '#4a3a30', 12, 160, 'smoke'); ring(ev.x, ev.y, ev.r * 1.4, '#ffd08a');
          run.shake = Math.max(run.shake, 5); if (typeof BATTLE_SFX !== 'undefined') BATTLE_SFX.play('explosion');
          break;
        case 'mutant': mutantFx(ev); break;
        case 'swing':
          if (ev.ranged) {
            const style = shotStyle(u);
            const sp = SHOT[style] || SHOT.magic;
            for (const t of ev.targets) {
              const d = Math.hypot(t.x - u.x, t.y - u.y);
              run.shots.push({ x: u.x, y: u.y - u.r * 1.1, tx: t.x, ty: t.y - t.r * 0.7, t: 0, dur: sp.beam || 0.06 + d / sp.v, arc: (sp.arc || 0) * d, wobble: sp.wobble || 0, style, col: colourOf(u), heavy: ev.heavy, side: u.side, seed: Math.random() * 6 });
            }
            if (ev.heavy) ring(u.x, u.y - u.r, u.r * 2, colourOf(u));
            if (u.side === 'you') {
              const L = LAUNCH[style] || LAUNCH.magic;
              burst(u.x, u.y - u.r * 1.1, L[0], ev.heavy ? L[2] * 2 : L[2], L[3], L[1]);
              // A heavy shot is a volley: two more follow the first, fanned a little (drawn only).
              if (ev.heavy && !sp.beam) for (const t of ev.targets.slice(0, 1)) for (const k of [1, 2]) {
                const d = Math.hypot(t.x - u.x, t.y - u.y);
                const side = k === 1 ? -1 : 1;
                run.shots.push({ x: u.x + side * u.r * 0.6, y: u.y - u.r * 1.1, tx: t.x + side * t.r * 0.5, ty: t.y - t.r * 0.7, t: -0.07 * k, dur: 0.06 + d / sp.v, arc: (sp.arc || 0) * d + 30 * k, wobble: sp.wobble || 0, style, col: colourOf(u), heavy: false, side: u.side, seed: Math.random() * 6 });
              }
            }
          }
          if (ev.splash && ev.splash.length && ev.targets[0]) ring(ev.targets[0].x, ev.targets[0].y, 80, '#ffd08a');
          if (ev.heavy) run.shake = Math.max(run.shake, u.boss ? 9 : 4);
          if (ev.heavy && typeof BATTLE_SFX !== 'undefined') BATTLE_SFX.hit(u, true);
          break;
        case 'hit':
          // A burn's or poison's tick: a small number now and then, no blow.
          if (ev.dot) { if (Math.random() < 0.3) text(u.x + u.r * 0.8, u.y - u.r * 1.4, `${Math.round(ev.dmg)}`, u.burnUntil > run.battle.time ? '#ffb43a' : '#b8ff6a'); break; }
          if (!ev.heavy && ev.by && typeof BATTLE_SFX !== 'undefined') BATTLE_SFX.hit(ev.by, false);
          hitFx(u, ev.by, ev.heavy);
          if (ev.heavy) text(u.x + u.r * 1.1, u.y - u.r * 1.6, `${Math.round(ev.dmg)}`, '#ffe066');
          u._hurt = 1;
          if (ev.tag && (u.mutant || u.xeno)) tagFx(u, ev.tag);
          break;
        case 'death':
          if (typeof BATTLE_SFX !== 'undefined') BATTLE_SFX.death(u);
          if (u.side === 'foe' && ev.by && ev.by.side === 'you') { const k = B().kills; k[u.kind] = (k[u.kind] || 0) + 1; }
          if (u.side === 'you') { burst(u.x, u.y - u.r * 0.5, colourOf(u), 18, 200, 'star'); burst(u.x, u.y, '#ffffff', 8, 90, 'smoke'); }
          else if (D.ENEMIES[u.kind].look.shadow) burst(u.x, u.y - u.r, D.ENEMIES[u.kind].look.trim, 18, 120, 'wisp');
          else { burst(u.x, u.y - u.r * 0.6, '#d8cfc0', 12, 140, 'smoke'); burst(u.x, u.y - u.r * 0.6, colourOf(u), 10, 200, 'spark'); }
          if (u.elite) burst(u.x, u.y - u.r, '#ffd84a', 20, 240, 'coin');
          if (u.boss) { run.shake = 14; ring(u.x, u.y, 260, '#ffffff'); }
          break;
        case 'capture': sfx(u.side === 'foe' ? 'alarm' : 'coins'); if (u.side === 'foe') toast('An enemy is taking your coins!'); break;
        case 'rally': sfx('rally'); run.banner = { text: 'Their defenders come out!', t: 1.8, max: 1.8 }; break;
        case 'end': {
          const pile = ev.side === 'foe' ? BE.PILES.foe : BE.PILES.you;
          if (typeof BATTLE_SFX !== 'undefined') BATTLE_SFX.play('explosion');
          run.shake = 22; run.flash = 1;
          burst(pile.x, pile.y, '#ffb347', 60, 520, 'spark');
          burst(pile.x, pile.y, '#3a2a20', 30, 300, 'smoke');
          burst(pile.x, pile.y, '#ffd84a', 40, 420, 'coin');
          ring(pile.x, pile.y, 520, '#ffe9a0');
          break;
        }
        default: break;
      }
    }
  }

  /** What a blow looks like where it lands: by the beast's element, or by the enemy's weapon. */
  function hitFx(u, by, heavy) {
    const x = u.x, y = u.y - u.r * 0.7;
    const n = heavy ? 2.4 : 1;
    if (!by) return;
    if (by.side === 'you') {
      switch ((D.T(by.kind) || {}).element) {
        case 'FIRE': burst(x, y, '#ff7a2a', 7 * n, 200, 'spark'); burst(x, y, '#ffd84a', 3 * n, 150, 'spark'); burst(x, y - 10, '#5a4a40', 2 * n, 60, 'smoke'); break;
        case 'WATER': burst(x, y, '#6ac8ff', 8 * n, 230, 'drop'); ring(x, y + u.r * 0.6, u.r * 1.3, '#bfe8ff'); break;
        case 'WIND': ring(x, y, u.r * 1.5, '#e8fbff'); burst(x, y, '#ffffff', 4 * n, 220, 'spark'); break;
        case 'EARTH': burst(x, y, '#a87a48', 6 * n, 220, 'chip'); burst(x, y + u.r * 0.6, '#8a7a60', 2 * n, 70, 'smoke'); break;
        case 'LIGHT': burst(x, y, '#fff6c0', 6 * n, 210, 'star'); break;
        case 'VOID': burst(x, y, '#b04aff', 6 * n, 120, 'wisp'); burst(x, y, '#ff6be0', 2 * n, 160, 'spark'); break;
        case 'COSMIC': burst(x, y, '#7ae8ff', 6 * n, 220, 'star'); break;
        case 'DEITY': ring(x, y, u.r * 1.6, '#ffe9a0'); burst(x, y, '#ffd84a', 6 * n, 200, 'spark'); break;
        default: burst(x, y, colourOf(by), 6 * n, 200, 'spark');
      }
      if (!shoots(by) && ['slam', 'stomp'].includes(beastStyle(by.kind).atk)) burst(u.x, u.y, '#a89880', 3 * n, 90, 'smoke');
    } else {
      const st = ENEMY_ART.styleOf(D.ENEMIES[by.kind].look.weapon);
      const col = colourOf(by);
      if (st === 'slash') run.fx.push({ kind: 'slash', x, y, r: u.r * (heavy ? 1.6 : 1.2), a: -0.8 + Math.random() * 0.5, life: 0.28, max: 0.28, col: by.elite ? '#ffd84a' : '#ffffff' });
      else if (st === 'claw') run.fx.push({ kind: 'claw', x, y, r: u.r * (heavy ? 1.4 : 1.1), life: 0.32, max: 0.32, col: '#ffd0d0' });
      else if (st === 'smash') { ring(u.x, u.y, u.r * (heavy ? 2.6 : 1.8), '#d8c8a8'); burst(u.x, u.y, '#a89880', 5 * n, 120, 'smoke'); if (heavy) run.shake = Math.max(run.shake, 6); }
      else if (st === 'thrust' || st === 'stab' || st === 'punch') burst(x, y, '#ffffff', 5 * n, 240, 'spark');
      else if (st === 'gun') burst(x, y, '#ffe9a0', 5 * n, 260, 'spark');
      else if (st === 'throw') burst(x, y, col, 8 * n, 180, 'drop');
      else burst(x, y, col, 6 * n, 200, 'star');
    }
  }

  // ------------------------------------------------------------------ effects
  function burst(x, y, col, n, speed, kind) {
    n = Math.round(n);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.65);
      const life = kind === 'smoke' || kind === 'wisp' ? 0.7 + Math.random() * 0.5 : 0.35 + Math.random() * 0.4;
      run.fx.push({ kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (kind === 'wisp' ? 60 : kind === 'coin' ? 180 : kind === 'drop' || kind === 'chip' ? 120 : 0), life, max: life, col, size: kind === 'smoke' ? 10 + Math.random() * 12 : kind === 'wisp' ? 6 + Math.random() * 8 : 3 + Math.random() * 4, rot: Math.random() * 6 });
    }
    if (run.fx.length > 500) run.fx.splice(0, run.fx.length - 500);
  }
  function ring(x, y, r, col) { run.fx.push({ kind: 'ring', x, y, r, life: 0.45, max: 0.45, col }); }
  function text(x, y, s, col) { run.fx.push({ kind: 'text', x, y, s, life: 1.1, max: 1.1, col, vy: -50 }); }
  function tickFx(dt, real) {
    for (const p of run.fx) {
      p.life -= dt;
      if (p.kind === 'ring' || p.kind === 'text' || p.kind === 'slash' || p.kind === 'claw' || p.kind === 'garc') { if (p.vy) p.y += p.vy * dt; continue; }
      p.vx = p.vx || 0; p.vy = p.vy || 0;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const drag = p.kind === 'smoke' || p.kind === 'wisp' ? 2.2 : 3.2;
      p.vx -= p.vx * drag * dt; p.vy -= p.vy * drag * dt;
      if (p.kind === 'coin') p.vy += 500 * dt;
      if (p.kind === 'drop' || p.kind === 'chip') p.vy += 700 * dt;
      if (p.kind === 'wisp') p.vy -= 40 * dt;
    }
    run.fx = run.fx.filter((p) => p.life > 0);
    for (const s of run.shots) s.t += dt;
    run.shots = run.shots.filter((s) => s.t < s.dur);
    run.shake = Math.max(0, run.shake - dt * 30);
    run.flash = Math.max(0, run.flash - dt * 1.6);
    run.goT = Math.max(0, run.goT - real);
    run.markPulse = Math.max(0, run.markPulse - real * 2.5);
    run.laneT = Math.max(0, (run.laneT || 0) - real);
    if (run.banner) { run.banner.t -= real; if (run.banner.t <= 0) run.banner = null; }
    for (const u of run.battle.units) if (u._hurt) u._hurt = Math.max(0, u._hurt - dt * 6);
    // Coins fly off a pile being taken, to whoever is taking it.
    run.coinsAt -= dt;
    if (run.coinsAt <= 0) {
      run.coinsAt = 0.12;
      for (const u of run.battle.units) if (u.state === 'capture') {
        const pile = u.side === 'you' ? BE.PILES.foe : BE.PILES.you;
        run.fx.push({ kind: 'fly', x: pile.x + (Math.random() - 0.5) * 60, y: pile.y - 20, tx: u.x, ty: u.y - u.r, life: 0.5, max: 0.5, col: '#ffd84a' });
      }
    }
  }

  // ------------------------------------------------------------------ the arena's look
  /** The battlefield, painted once for the level: the world's theme, varied by the level. */
  const SIDE = 500;
  function paintArena(level) {
    const k = 1;
    const c = document.createElement('canvas');
    c.width = (W + SIDE * 2) * k; c.height = H * k;
    const g = c.getContext('2d');
    g.scale(k, k);
    g.translate(SIDE, 0);
    const r = D.seeded(D.hash('arena|' + level.id));
    const theme = D.WORLDS[level.world - 1].theme;
    const T = {
      shadow: { top: '#2c2448', mid: '#30484e', low: '#3f6448', path: 'rgba(190,180,230,0.16)', blob: ['#355048', '#3a3058', '#2c4046', '#456650'], edge: '#16131f' },
      kingdom: { top: '#5f7d4a', mid: '#6f9a4e', low: '#7cab55', path: 'rgba(214,190,140,0.75)', blob: ['#86b85c', '#6a944a', '#93b860', '#5f8a44'], edge: '#3f5a2c' },
      invasion: { top: '#4a2a22', mid: '#7a4a2e', low: '#8a6a3a', path: 'rgba(40,30,30,0.35)', blob: ['#8a5634', '#6a3a26', '#9a6a3c', '#5a3424'], edge: '#2a1810' },
      moon: { top: '#3a3e52', mid: '#6a6e82', low: '#8a8e9e', path: 'rgba(220,225,240,0.22)', blob: ['#7a7e90', '#5a5e70', '#9a9eae', '#6a6e80'], edge: '#1a1c28' },
      rings: { top: '#141830', mid: '#2a2a48', low: '#3a3a5a', path: 'rgba(240,210,160,0.2)', blob: ['#4a4060', '#3a3050', '#5a5070', '#2a2a44'], edge: '#0a0a18' },
      mutants: { top: '#2c1f38', mid: '#2a2236', low: '#34304a', path: 'rgba(160,255,90,0.14)', blob: ['#3a2a4a', '#2a3a2a', '#4a3a5a', '#2a4a34'], edge: '#0a0610' },
      abyss: { top: '#221634', mid: '#1c1228', low: '#2a1e3a', path: 'rgba(176,106,255,0.14)', blob: ['#2a1a3a', '#1a1028', '#3a2a4e', '#2a1a2e'], edge: '#050208' },
      xeno: { top: '#0c2630', mid: '#10363a', low: '#164644', path: 'rgba(122,240,255,0.13)', blob: ['#14404a', '#1a3450', '#205058', '#163040'], edge: '#03101a' },
      shogunate: { top: '#160a16', mid: '#24121e', low: '#2e1a26', path: 'rgba(255,215,106,0.1)', blob: ['#2a1622', '#3a1a24', '#22141e', '#3a2230'], edge: '#060206' },
      asgard: { top: '#1c2a3a', mid: '#2a3a4c', low: '#3a4a5e', path: 'rgba(232,242,255,0.16)', blob: ['#3a4c60', '#4a5c70', '#2a3a4e', '#5a6a80'], edge: '#0a121c' },
      // (1.7, Challenge Dojo 1: a shore, the sea at their end, warm sand at yours, black lava rock about.)
      islands: { top: '#2a7480', mid: '#a89a6a', low: '#cdb680', path: 'rgba(255,248,225,0.22)', blob: ['#d8c48c', '#b09a64', '#6aa8a0', '#c2aa74'], edge: '#163a42' },
      eclipse: { top: '#0e0818', mid: '#1e1230', low: '#2e1c44', path: 'rgba(255,200,100,0.14)', blob: ['#2a1a40', '#3a2050', '#1a1030', '#4a2a5a'], edge: '#05030a' },
    }[theme];
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, T.top); grd.addColorStop(0.5, T.mid); grd.addColorStop(1, T.low);
    g.fillStyle = grd; g.fillRect(-SIDE, 0, W + SIDE * 2, H);
    // (Beyond the field's sides: the same ground, darker, with rocks and patches of its own.)
    {
      const rs = D.seeded(D.hash('arena-side|' + level.id));
      for (const [x0] of [[-SIDE], [W]]) {
        for (let i = 0; i < 90; i++) { g.globalAlpha = 0.18 + rs() * 0.22; g.fillStyle = T.blob[Math.floor(rs() * T.blob.length)]; g.beginPath(); g.ellipse(x0 + rs() * SIDE, rs() * H, 20 + rs() * 70, 12 + rs() * 40, rs() * 3, 0, Math.PI * 2); g.fill(); }
        g.globalAlpha = 0.42; g.fillStyle = T.edge; g.fillRect(x0, 0, SIDE, H);
        for (let i = 0; i < 26; i++) { const x = x0 + 30 + rs() * (SIDE - 60), y = rs() * H, s = 14 + rs() * 30; g.globalAlpha = 0.55; g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(x + 4, y + s * 0.5, s, s * 0.35, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 0.8; g.fillStyle = T.blob[i % T.blob.length]; g.beginPath(); g.moveTo(x - s, y + s * 0.4); g.lineTo(x - s * 0.5, y - s * 0.6); g.lineTo(x + s * 0.4, y - s * 0.8); g.lineTo(x + s, y + s * 0.4); g.closePath(); g.fill(); }
        g.globalAlpha = 1;
      }
    }
    // Patches of colour over the ground.
    for (let i = 0; i < 260; i++) {
      g.globalAlpha = 0.18 + r() * 0.22;
      g.fillStyle = T.blob[Math.floor(r() * T.blob.length)];
      g.beginPath(); g.ellipse(r() * W, r() * H, 20 + r() * 70, 12 + r() * 40, r() * 3, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    // A path winding from pile to pile.
    g.strokeStyle = T.path; g.lineCap = 'round';
    g.lineWidth = theme === 'kingdom' ? 120 : 150;
    g.beginPath();
    let px = 500;
    g.moveTo(500, 60);
    for (let y = 200; y <= 1960; y += 180) { px = Math.max(320, Math.min(680, px + (r() - 0.5) * 260)); g.quadraticCurveTo(px + (r() - 0.5) * 200, y - 90, px, y); }
    g.stroke();
    if (theme === 'kingdom') {
      // Cobbles on the road.
      g.fillStyle = 'rgba(120,100,80,0.35)';
      for (let i = 0; i < 500; i++) { const y = r() * H; g.beginPath(); g.ellipse(500 + (r() - 0.5) * 140 + Math.sin(y / 300) * 60, y, 7, 5, 0, 0, Math.PI * 2); g.fill(); }
    }
    // Props down both sides (never in the middle, where the fighting is).
    const prop = (x, y, s) => {
      if (theme === 'shadow') {
        if (r() < 0.55) { // a bare tree
          g.strokeStyle = '#0d0b14'; g.lineWidth = 9 * s; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 90 * s); g.stroke();
          g.lineWidth = 4 * s;
          for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.2; g.beginPath(); g.moveTo(x, y - (40 + r() * 40) * s); g.lineTo(x + Math.cos(a) * 50 * s, y - 70 * s + Math.sin(a) * 40 * s); g.stroke(); }
        } else { // glowing mushrooms
          for (let i = 0; i < 3; i++) {
            const mx = x + (r() - 0.5) * 50 * s, my = y + (r() - 0.5) * 20 * s;
            const gl = g.createRadialGradient(mx, my - 8 * s, 0, mx, my - 8 * s, 30 * s); gl.addColorStop(0, 'rgba(160,140,255,0.4)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = gl; g.beginPath(); g.arc(mx, my - 8 * s, 30 * s, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#d8d0ff'; g.fillRect(mx - 2 * s, my - 10 * s, 4 * s, 10 * s);
            g.fillStyle = '#8a7aff'; g.beginPath(); g.ellipse(mx, my - 10 * s, 10 * s, 6 * s, 0, Math.PI, 0); g.fill();
          }
        }
      } else if (theme === 'kingdom') {
        if (r() < 0.5) { // a round tree
          g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(x + 10 * s, y + 4 * s, 40 * s, 14 * s, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#6a4a2a'; g.fillRect(x - 5 * s, y - 40 * s, 10 * s, 40 * s);
          for (const [dx, dy, rr, col] of [[0, -70, 38, '#3f7a34'], [-20, -58, 26, '#4a8a3a'], [18, -60, 28, '#4a8a3a'], [-6, -82, 22, '#5a9a44']]) { g.fillStyle = col; g.beginPath(); g.arc(x + dx * s, y + dy * s, rr * s, 0, Math.PI * 2); g.fill(); }
        } else if (r() < 0.5) { // a haystack
          g.fillStyle = '#d8b450'; g.beginPath(); g.ellipse(x, y - 18 * s, 30 * s, 24 * s, 0, Math.PI, 0); g.lineTo(x + 30 * s, y); g.lineTo(x - 30 * s, y); g.fill();
          g.strokeStyle = '#b8902a'; g.lineWidth = 2; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * 10 * s, y); g.lineTo(x + i * 8 * s, y - 34 * s); g.stroke(); }
        } else { // a fence
          g.strokeStyle = '#7a5a34'; g.lineWidth = 5 * s;
          for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x + i * 22 * s, y); g.lineTo(x + i * 22 * s, y - 30 * s); g.stroke(); }
          g.lineWidth = 4 * s; for (const yy of [-10, -22]) { g.beginPath(); g.moveTo(x - 4 * s, y + yy * s); g.lineTo(x + 70 * s, y + yy * s); g.stroke(); }
        }
      } else if (theme === 'moon') {
        if (r() < 0.6) { // a crater
          g.fillStyle = 'rgba(30,32,44,0.45)'; g.beginPath(); g.ellipse(x, y, 50 * s, 24 * s, 0, 0, Math.PI * 2); g.fill();
          g.strokeStyle = 'rgba(220,224,240,0.45)'; g.lineWidth = 5 * s; g.beginPath(); g.ellipse(x, y - 3 * s, 50 * s, 24 * s, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
        } else if (r() < 0.5) { // a flag
          g.strokeStyle = '#d8d8e0'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 60 * s); g.stroke();
          g.fillStyle = ['#ff5a3a', '#3a8aff', '#ffd23a'][Math.floor(r() * 3)]; g.fillRect(x, y - 60 * s, 30 * s, 18 * s);
        } else { // a boulder
          g.fillStyle = '#9a9eae'; g.strokeStyle = '#4a4e5e'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y - 14 * s, 26 * s, 18 * s, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        }
      } else if (theme === 'rings') {
        if (r() < 0.55) { // an asteroid
          g.fillStyle = '#6a5a4a'; g.strokeStyle = '#2a2018'; g.lineWidth = 3;
          g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const rr = (22 + r() * 12) * s; g.lineTo(x + Math.cos(a) * rr, y - 20 * s + Math.sin(a) * rr * 0.8); } g.closePath(); g.fill(); g.stroke();
        } else { // a crate of loot
          g.fillStyle = '#8a5a2a'; g.strokeStyle = '#3a2410'; g.lineWidth = 3; g.fillRect(x - 18 * s, y - 30 * s, 36 * s, 30 * s); g.strokeRect(x - 18 * s, y - 30 * s, 36 * s, 30 * s);
          g.fillStyle = '#ffd23a'; g.beginPath(); g.ellipse(x, y - 32 * s, 12 * s, 5 * s, 0, 0, Math.PI * 2); g.fill();
        }
      } else if (theme === 'islands') {
        if (r() < 0.5) { // a leaning palm
          const lean = (x < 500 ? 1 : -1) * (14 + r() * 16) * s, h = (90 + r() * 50) * s;
          g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(x + lean, y + 2 * s, 40 * s, 9 * s, 0, 0, Math.PI * 2); g.fill();
          g.strokeStyle = '#3a2614'; g.lineWidth = 11 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.2, y - h * 0.6, x + lean, y - h); g.stroke();
          g.strokeStyle = '#8a6a40'; g.lineWidth = 7 * s; g.stroke();
          g.strokeStyle = 'rgba(58,38,20,0.6)'; g.lineWidth = 1.5 * s; for (let k = 1; k < 8; k++) { const t2 = k / 8, px = x + lean * t2 * t2, py = y - h * t2; g.beginPath(); g.moveTo(px - 4 * s, py); g.lineTo(px + 4 * s, py - 2 * s); g.stroke(); }
          for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.55 + (r() - 0.5) * 0.2, L = (44 + r() * 14) * s, tx = x + lean, ty = y - h;
            g.strokeStyle = '#1e4a24'; g.lineWidth = 4 * s; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * L * 0.6, ty + Math.sin(a) * L * 0.6 - 10 * s, tx + Math.cos(a) * L, ty + Math.sin(a) * L * 0.6 + 14 * s); g.stroke();
            g.strokeStyle = '#3a8a3a'; g.lineWidth = 2.4 * s; g.stroke(); }
          g.fillStyle = '#5a3a1a'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + lean + (k - 1) * 5 * s, y - h + 6 * s, 4 * s, 0, Math.PI * 2); g.fill(); }
        } else { // black lava rock with a tide pool and a starfish
          g.fillStyle = 'rgba(90,200,220,0.45)'; g.beginPath(); g.ellipse(x + 12 * s, y + 4 * s, 40 * s, 12 * s, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#2a2624'; g.strokeStyle = '#0e0c0c'; g.lineWidth = 3; g.beginPath(); for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2, rr = (22 + r() * 10) * s; g.lineTo(x + Math.cos(a) * rr, y - 14 * s + Math.sin(a) * rr * 0.7); } g.closePath(); g.fill(); g.stroke();
          g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.ellipse(x - 6 * s, y - 24 * s, 10 * s, 4 * s, -0.3, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#ff8a4a'; const sx2 = x + 24 * s, sy2 = y + 4 * s; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, rr = (k % 2 ? 2.5 : 7) * s; g.lineTo(sx2 + Math.cos(a) * rr, sy2 + Math.sin(a) * rr * 0.6); } g.closePath(); g.fill();
        }
      } else if (theme === 'eclipse') {
        if (r() < 0.5) { // a broken pillar
          g.fillStyle = '#3a2a4a'; g.strokeStyle = '#1a0a2a'; g.lineWidth = 3; g.fillRect(x - 12 * s, y - (40 + r() * 50) * s, 24 * s, 90 * s); g.strokeRect(x - 12 * s, y - 90 * s, 24 * s, 90 * s);
          g.fillStyle = '#ffd23a'; g.globalAlpha = 0.5; g.fillRect(x - 12 * s, y - 52 * s, 24 * s, 4 * s); g.globalAlpha = 1;
        } else { // a glyph ring
          g.strokeStyle = 'rgba(208,128,255,0.45)'; g.lineWidth = 3 * s; g.beginPath(); g.ellipse(x, y, 40 * s, 18 * s, 0, 0, Math.PI * 2); g.stroke();
          g.beginPath(); g.ellipse(x, y, 26 * s, 11 * s, 0, 0, Math.PI * 2); g.stroke();
        }
      } else if (theme === 'xeno') {
        if (r() < 0.45) { // a cluster of glowing crystal spires
          for (let i = 0; i < 3; i++) {
            const cx = x + (i - 1) * 18 * s, h = (40 + r() * 50) * s, w2 = (8 + r() * 6) * s, col = r() < 0.5 ? '122,240,255' : '224,122,255';
            const gl = g.createRadialGradient(cx, y - h * 0.5, 0, cx, y - h * 0.5, h); gl.addColorStop(0, `rgba(${col},0.35)`); gl.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = gl; g.beginPath(); g.arc(cx, y - h * 0.5, h, 0, Math.PI * 2); g.fill();
            g.fillStyle = `rgba(${col},0.85)`; g.strokeStyle = 'rgba(10,30,40,0.8)'; g.lineWidth = 3;
            g.beginPath(); g.moveTo(cx - w2, y); g.lineTo(cx - w2 * 0.8, y - h * 0.8); g.lineTo(cx, y - h); g.lineTo(cx + w2 * 0.8, y - h * 0.8); g.lineTo(cx + w2, y); g.closePath(); g.fill(); g.stroke();
            g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.moveTo(cx - w2 * 0.5, y - 2 * s); g.lineTo(cx - w2 * 0.4, y - h * 0.78); g.lineTo(cx, y - h * 0.96); g.lineTo(cx, y - 2 * s); g.fill();
          }
        } else if (r() < 0.5) { // a tech pylon, its lights blinking
          g.fillStyle = '#2a3a44'; g.strokeStyle = '#0a141a'; g.lineWidth = 3;
          g.beginPath(); g.moveTo(x - 14 * s, y); g.lineTo(x - 6 * s, y - 80 * s); g.lineTo(x + 6 * s, y - 80 * s); g.lineTo(x + 14 * s, y); g.closePath(); g.fill(); g.stroke();
          for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? '#e07aff' : '#7af0ff'; g.beginPath(); g.arc(x, y - (20 + i * 22) * s, 4 * s, 0, Math.PI * 2); g.fill(); }
          const gl = g.createRadialGradient(x, y - 84 * s, 0, x, y - 84 * s, 30 * s); gl.addColorStop(0, 'rgba(122,240,255,0.6)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gl; g.beginPath(); g.arc(x, y - 84 * s, 30 * s, 0, Math.PI * 2); g.fill();
        } else { // alien plants: tall stalks with glowing bulbs
          for (let i = 0; i < 4; i++) {
            const bx = x + (r() - 0.5) * 50 * s, h = (30 + r() * 50) * s, tip = bx + (r() - 0.5) * 16 * s;
            g.strokeStyle = '#1e5a4a'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(bx, y); g.quadraticCurveTo(bx + 10 * s, y - h * 0.6, tip, y - h); g.stroke();
            const gl = g.createRadialGradient(tip, y - h, 0, tip, y - h, 16 * s); gl.addColorStop(0, 'rgba(200,255,140,0.7)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = gl; g.beginPath(); g.arc(tip, y - h, 16 * s, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#c8ff8a'; g.beginPath(); g.arc(tip, y - h, 5 * s, 0, Math.PI * 2); g.fill();
          }
        }
      } else if (theme === 'shogunate') {
        if (r() < 0.4) { // a stone lantern, lit
          const gl = g.createRadialGradient(x, y - 46 * s, 0, x, y - 46 * s, 44 * s); gl.addColorStop(0, 'rgba(255,170,80,0.55)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gl; g.beginPath(); g.arc(x, y - 46 * s, 44 * s, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#6a6470'; g.strokeStyle = '#1a141c'; g.lineWidth = 3;
          g.fillRect(x - 14 * s, y - 8 * s, 28 * s, 8 * s); g.strokeRect(x - 14 * s, y - 8 * s, 28 * s, 8 * s);
          g.fillRect(x - 5 * s, y - 34 * s, 10 * s, 26 * s); g.strokeRect(x - 5 * s, y - 34 * s, 10 * s, 26 * s);
          g.fillRect(x - 11 * s, y - 39 * s, 22 * s, 5 * s); g.strokeRect(x - 11 * s, y - 39 * s, 22 * s, 5 * s);
          g.fillStyle = '#ffc870'; g.fillRect(x - 8 * s, y - 54 * s, 16 * s, 15 * s); g.strokeRect(x - 8 * s, y - 54 * s, 16 * s, 15 * s);
          g.fillStyle = '#5a5460'; g.beginPath(); g.moveTo(x - 19 * s, y - 53 * s); g.quadraticCurveTo(x, y - 72 * s, x + 19 * s, y - 53 * s); g.closePath(); g.fill(); g.stroke();
          g.beginPath(); g.arc(x, y - 67 * s, 3.5 * s, 0, Math.PI * 2); g.fill();
        } else if (r() < 0.6) { // a cherry tree in blossom, petals fallen round it
          g.strokeStyle = '#2a1418'; g.lineCap = 'round'; g.lineWidth = 8 * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 8 * s, y - 40 * s, x + 4 * s, y - 70 * s); g.stroke();
          g.lineWidth = 4 * s; for (const [dx, dy] of [[-30, -80], [28, -86], [6, -104]]) { g.beginPath(); g.moveTo(x + 2 * s, y - 60 * s); g.lineTo(x + dx * s, y + dy * s); g.stroke(); }
          for (let i = 0; i < 16; i++) { const a = r() * Math.PI * 2, d = r() * 34 * s; g.fillStyle = i % 3 ? 'rgba(255,170,200,0.85)' : 'rgba(255,222,234,0.9)'; g.beginPath(); g.arc(x + Math.cos(a) * d * 1.3, y - 86 * s + Math.sin(a) * d * 0.7, (10 + r() * 8) * s, 0, Math.PI * 2); g.fill(); }
          for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(255,190,210,0.7)'; g.beginPath(); g.ellipse(x + (r() - 0.5) * 70 * s, y + (r() - 0.3) * 16 * s, 3 * s, 1.8 * s, r() * 3, 0, Math.PI * 2); g.fill(); }
        } else { // a vermilion torii
          g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x, y + 2 * s, 40 * s, 8 * s, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#c8282a'; g.strokeStyle = '#2a0a0c'; g.lineWidth = 3;
          g.fillRect(x - 26 * s, y - 70 * s, 7 * s, 70 * s); g.strokeRect(x - 26 * s, y - 70 * s, 7 * s, 70 * s);
          g.fillRect(x + 19 * s, y - 70 * s, 7 * s, 70 * s); g.strokeRect(x + 19 * s, y - 70 * s, 7 * s, 70 * s);
          g.fillRect(x - 31 * s, y - 59 * s, 62 * s, 6 * s); g.strokeRect(x - 31 * s, y - 59 * s, 62 * s, 6 * s);
          g.fillStyle = '#1a0c10'; g.beginPath(); g.moveTo(x - 42 * s, y - 71 * s); g.quadraticCurveTo(x, y - 65 * s, x + 42 * s, y - 71 * s); g.lineTo(x + 38 * s, y - 80 * s); g.quadraticCurveTo(x, y - 74 * s, x - 38 * s, y - 80 * s); g.closePath(); g.fill();
        }
      } else if (theme === 'asgard') {
        if (r() < 0.55) { // a snow-laden pine
          g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x, y + 2 * s, 34 * s, 8 * s, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#3a2618'; g.fillRect(x - 4 * s, y - 16 * s, 8 * s, 16 * s);
          for (let k = 0; k < 4; k++) {
            const w2 = (34 - k * 7) * s, yy = y - (12 + k * 22) * s;
            g.fillStyle = k % 2 ? '#1e3a2e' : '#24443a'; g.beginPath(); g.moveTo(x - w2, yy); g.lineTo(x, yy - 34 * s); g.lineTo(x + w2, yy); g.closePath(); g.fill();
            g.fillStyle = 'rgba(240,248,255,0.9)'; g.beginPath(); g.moveTo(x - w2 * 0.8, yy - 4 * s); g.quadraticCurveTo(x, yy - 14 * s, x + w2 * 0.8, yy - 4 * s); g.lineTo(x + w2 * 0.4, yy - 12 * s); g.lineTo(x, yy - 30 * s); g.lineTo(x - w2 * 0.4, yy - 12 * s); g.closePath(); g.fill();
          }
        } else if (r() < 0.6) { // a standing stone, knotwork carved down its face
          g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x, y + 2 * s, 24 * s, 6 * s, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#6a7080'; g.strokeStyle = '#1a1e28'; g.lineWidth = 3;
          g.beginPath(); g.moveTo(x - 14 * s, y); g.lineTo(x - 16 * s, y - 50 * s); g.quadraticCurveTo(x, y - 74 * s, x + 16 * s, y - 50 * s); g.lineTo(x + 14 * s, y); g.closePath(); g.fill(); g.stroke();
          g.strokeStyle = '#c8a040'; g.lineWidth = 2.2 * s;
          for (const sgn of [1, -1]) { g.beginPath(); for (let k = 0; k <= 24; k++) { const f = k / 24, yy = y - 8 * s - f * 48 * s, xx = x + sgn * Math.sin(f * Math.PI * 4) * 8 * s; if (k) g.lineTo(xx, yy); else g.moveTo(xx, yy); } g.stroke(); }
          g.fillStyle = 'rgba(240,248,255,0.85)'; g.beginPath(); g.ellipse(x, y - 60 * s, 12 * s, 4 * s, 0, Math.PI, 0); g.fill();
        } else { // a snowdrift with a lit brazier
          const gl = g.createRadialGradient(x, y - 30 * s, 0, x, y - 30 * s, 46 * s); gl.addColorStop(0, 'rgba(255,170,80,0.5)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gl; g.beginPath(); g.arc(x, y - 30 * s, 46 * s, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(232,242,255,0.8)'; g.beginPath(); g.ellipse(x, y, 40 * s, 10 * s, 0, Math.PI, 0); g.fill();
          g.strokeStyle = '#2a2018'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(x - 10 * s, y - 4 * s); g.lineTo(x + 8 * s, y - 26 * s); g.moveTo(x + 10 * s, y - 4 * s); g.lineTo(x - 8 * s, y - 26 * s); g.moveTo(x, y - 4 * s); g.lineTo(x, y - 26 * s); g.stroke();
          g.fillStyle = '#4a4a52'; g.beginPath(); g.ellipse(x, y - 27 * s, 13 * s, 5 * s, 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#ffb43a'; g.beginPath(); g.moveTo(x - 9 * s, y - 29 * s); g.quadraticCurveTo(x - 4 * s, y - 52 * s, x, y - 40 * s); g.quadraticCurveTo(x + 4 * s, y - 56 * s, x + 9 * s, y - 29 * s); g.closePath(); g.fill();
        }
      } else {
        if (r() < 0.45) { // a crater, some glowing
          g.fillStyle = 'rgba(30,15,10,0.5)'; g.beginPath(); g.ellipse(x, y, 46 * s, 22 * s, 0, 0, Math.PI * 2); g.fill();
          g.strokeStyle = 'rgba(160,110,70,0.6)'; g.lineWidth = 5 * s; g.beginPath(); g.ellipse(x, y - 3 * s, 46 * s, 22 * s, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
          if (r() < 0.5) { const gl = g.createRadialGradient(x, y, 0, x, y, 40 * s); gl.addColorStop(0, 'rgba(140,255,90,0.55)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y, 40 * s, 0, Math.PI * 2); g.fill(); }
        } else { // metal wreckage
          g.fillStyle = '#5a6068'; g.strokeStyle = '#2a2e34'; g.lineWidth = 3;
          g.beginPath(); g.moveTo(x - 30 * s, y); g.lineTo(x - 10 * s, y - 40 * s); g.lineTo(x + 26 * s, y - 24 * s); g.lineTo(x + 34 * s, y); g.closePath(); g.fill(); g.stroke();
          g.fillStyle = '#ff7a3a'; g.beginPath(); g.arc(x + 4 * s, y - 20 * s, 4 * s, 0, Math.PI * 2); g.fill();
        }
      }
    };
    for (let i = 0; i < 46; i++) {
      const side = i % 2 ? 1 : -1;
      const x = 500 + side * (330 + r() * 160);
      prop(x, 160 + r() * 1700, 0.8 + r() * 0.6);
    }
    // The ends: their camp at the top, your meadow at the bottom.
    const topGrad = g.createLinearGradient(0, 0, 0, 380);
    // (Sam, 24 Nov: on Worlds 7 and 8, already dark, the full shade read as a black border above the lair: half as much there.)
    topGrad.addColorStop(0, theme === 'mutants' || theme === 'abyss' || theme === 'xeno' || theme === 'shogunate' || theme === 'asgard' ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.5)'); topGrad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = topGrad; g.fillRect(0, 0, W, 380);
    // Your zone (where beasts can be placed): plainly blue, edged, and named (reviewer 2: it was not).
    const lowGrad = g.createLinearGradient(0, SAFE_Y, 0, H);
    lowGrad.addColorStop(0, 'rgba(80,170,255,0.2)'); lowGrad.addColorStop(1, 'rgba(80,170,255,0.34)');
    g.fillStyle = lowGrad; g.fillRect(0, SAFE_Y, W, H - SAFE_Y);
    g.strokeStyle = 'rgba(170,225,255,0.8)'; g.setLineDash([22, 12]); g.lineWidth = 5;
    g.beginPath(); g.moveTo(0, SAFE_Y); g.lineTo(W, SAFE_Y); g.stroke(); g.setLineDash([]);
    g.font = '800 30px Fredoka, sans-serif'; g.textAlign = 'left';
    g.fillStyle = 'rgba(200,235,255,0.75)'; g.fillText('YOUR ZONE', 26, SAFE_Y + 40);
    if (theme === 'kingdom') { // castle wall along the top
      g.fillStyle = '#8a8a96'; g.fillRect(0, 0, W, 40);
      for (let x = 0; x < W; x += 50) g.fillRect(x, 40, 30, 16);
      g.fillStyle = '#aa2a3a'; for (const x of [140, 860]) { g.fillRect(x, 0, 30, 90); }
    }
    if (theme === 'rings' || theme === 'eclipse' || theme === 'shogunate' || theme === 'asgard') { // stars over the dark
      for (let i = 0; i < 260; i++) { g.globalAlpha = 0.25 + r() * 0.6; g.fillStyle = '#ffffff'; g.fillRect(r() * W, r() * H, 2 + r() * 2, 2 + r() * 2); }
      g.globalAlpha = 1;
    }
    if (theme === 'rings') { // the planet's rings sweeping across
      for (let i = 0; i < 5; i++) { g.strokeStyle = `rgba(${210 - i * 15},${180 - i * 10},${140 - i * 10},0.18)`; g.lineWidth = 40 + i * 12; g.beginPath(); g.ellipse(500, 1000, 1400 + i * 90, 360 + i * 30, -0.35, 0, Math.PI * 2); g.stroke(); }
    }
    if (theme === 'mutants' || theme === 'abyss') { // Worlds 7 and 8: no coin pile at their end, but the lair the giants come out of (violet for World 8)
      const lc = theme === 'abyss' ? '176,106,255' : '150,255,90', lc2 = theme === 'abyss' ? '200,150,255' : '160,255,90';
      const gl = g.createRadialGradient(500, 110, 20, 500, 110, 300); gl.addColorStop(0, `rgba(${lc},0.5)`); gl.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(500, 110, 300, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2a2230'; g.beginPath(); g.moveTo(250, 200); for (let i = 0; i <= 12; i++) { const a = Math.PI + (i / 12) * Math.PI; g.lineTo(500 + Math.cos(a) * 270 + (r() - 0.5) * 30, 200 + Math.sin(a) * 200 + (r() - 0.5) * 24); } g.lineTo(750, 200); g.closePath(); g.fill();
      g.fillStyle = '#07040c'; g.beginPath(); g.moveTo(320, 205); for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; g.lineTo(500 + Math.cos(a) * 180 + (r() - 0.5) * 20, 205 + Math.sin(a) * 140 + (r() - 0.5) * 16); } g.lineTo(680, 205); g.closePath(); g.fill();
      const inner = g.createRadialGradient(500, 170, 10, 500, 170, 150); inner.addColorStop(0, `rgba(${lc2},0.35)`); inner.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = inner; g.beginPath(); g.arc(500, 170, 150, 0, Math.PI * 2); g.fill();
      for (const [x, y] of [[452, 150], [476, 148], [532, 158], [556, 156]]) { g.fillStyle = '#ff4a3a'; g.beginPath(); g.ellipse(x, y, 5, 3, 0, 0, Math.PI * 2); g.fill(); }
      g.strokeStyle = '#efe6d2'; g.lineWidth = 6; g.lineCap = 'round';
      for (let i = 0; i < 9; i++) { const x = 300 + r() * 400, y = 230 + r() * 70, a = r() * Math.PI; g.beginPath(); g.moveTo(x - Math.cos(a) * 18, y - Math.sin(a) * 8); g.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 8); g.stroke(); }
    }
    if (theme === 'xeno') { // World 9: the Dominion's landing ship over their end, a landing pad and its beam
      const gl = g.createRadialGradient(500, 120, 20, 500, 120, 320); gl.addColorStop(0, 'rgba(122,240,255,0.45)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(500, 120, 320, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(122,240,255,0.55)'; g.lineWidth = 5; g.fillStyle = 'rgba(20,50,60,0.6)';
      g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.lineTo(500 + Math.cos(a) * 230, 200 + Math.sin(a) * 90); } g.closePath(); g.fill(); g.stroke();
      g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.lineTo(500 + Math.cos(a) * 140, 200 + Math.sin(a) * 55); } g.closePath(); g.stroke();
      g.fillStyle = '#2a3440'; g.beginPath(); g.ellipse(500, 40, 360, 80, 0, 0, Math.PI); g.fill();
      g.fillStyle = '#3e4a58'; g.beginPath(); g.ellipse(500, 30, 230, 46, 0, 0, Math.PI); g.fill();
      for (let i = 0; i < 13; i++) { const a = Math.PI * (0.08 + (0.84 * i) / 12); g.fillStyle = i % 2 ? '#e07aff' : '#7af0ff'; g.beginPath(); g.arc(500 + Math.cos(a) * 330, 40 + Math.sin(a) * 72, 7, 0, Math.PI * 2); g.fill(); }
      const beam = g.createLinearGradient(0, 100, 0, 270); beam.addColorStop(0, 'rgba(122,240,255,0.35)'); beam.addColorStop(1, 'rgba(122,240,255,0)');
      g.fillStyle = beam; g.beginPath(); g.moveTo(440, 100); g.lineTo(560, 100); g.lineTo(640, 270); g.lineTo(360, 270); g.fill();
    }
    if (theme === 'shogunate') {
      // World 10: a red moon over the citadel, its courtyard paved from the keep down past the gate
      // towers, a rope of gold lanterns along its edge, clouds drifting round the rock it floats on.
      const gl = g.createRadialGradient(820, 80, 20, 820, 80, 320); gl.addColorStop(0, 'rgba(255,110,70,0.4)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(820, 80, 320, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffdcc0'; g.beginPath(); g.arc(820, 80, 56, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(200,120,110,0.25)'; g.beginPath(); g.arc(804, 70, 14, 0, Math.PI * 2); g.arc(838, 96, 9, 0, Math.PI * 2); g.fill();
      g.save();
      g.beginPath(); g.moveTo(110, 790); g.lineTo(110, 440); g.quadraticCurveTo(500, 40, 890, 440); g.lineTo(890, 790); g.closePath();
      g.fillStyle = 'rgba(84,66,84,0.5)'; g.fill(); g.clip();
      g.strokeStyle = 'rgba(16,8,16,0.35)'; g.lineWidth = 3;
      for (let y = 120, row = 0; y < 800; y += 48, row++) { g.beginPath(); g.moveTo(100, y); g.lineTo(900, y); g.stroke(); for (let x = 100 + (row % 2) * 40; x < 900; x += 80) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 48); g.stroke(); } }
      g.restore();
      g.strokeStyle = '#c8a040'; g.lineWidth = 5; g.beginPath(); g.moveTo(110, 790); g.quadraticCurveTo(500, 830, 890, 790); g.stroke();
      for (let i = 0; i <= 10; i++) { const x = 110 + i * 78, y = 790 + Math.sin((i / 10) * Math.PI) * 20; const lg = g.createRadialGradient(x, y + 12, 0, x, y + 12, 34); lg.addColorStop(0, 'rgba(255,170,80,0.6)'); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.beginPath(); g.arc(x, y + 12, 34, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ff7a3a'; g.beginPath(); g.ellipse(x, y + 12, 8, 11, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#2a1010'; g.fillRect(x - 6, y - 1, 12, 3); g.fillRect(x - 6, y + 22, 12, 3); }
      for (const side of [0, 1]) for (let i = 0; i < 9; i++) { const x = side ? 905 + r() * 80 : 15 + r() * 80, y = 140 + i * 80 + r() * 40; g.fillStyle = 'rgba(214,190,214,' + (0.12 + r() * 0.14).toFixed(2) + ')'; g.beginPath(); g.ellipse(x, y, 70 + r() * 50, 22 + r() * 14, 0, 0, Math.PI * 2); g.fill(); }
    }
    if (theme === 'asgard') {
      // World 11: the aurora over Asgard, a snowy courtyard of flagstones from Valhalla down past the stave
      // halls, braziers along its edge, and the Bifröst's light falling faintly across it.
      for (let k = 0; k < 4; k++) {
        const y0 = 10 + k * 34, col = k % 2 ? '170,110,255' : '90,255,170', gr = g.createLinearGradient(0, y0, 0, y0 + 160);
        gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(0.5, `rgba(${col},0.22)`); gr.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = gr; g.beginPath(); for (let x = 0; x <= W; x += 50) g.lineTo(x, y0 + Math.sin(x * 0.006 + k * 1.9) * 40); for (let x = W; x >= 0; x -= 50) g.lineTo(x, y0 + 160 + Math.sin(x * 0.005 + k) * 40); g.closePath(); g.fill();
      }
      g.save();
      g.beginPath(); g.moveTo(110, 790); g.lineTo(110, 440); g.quadraticCurveTo(500, 40, 890, 440); g.lineTo(890, 790); g.closePath();
      g.fillStyle = 'rgba(150,166,186,0.4)'; g.fill(); g.clip();
      g.strokeStyle = 'rgba(20,28,40,0.35)'; g.lineWidth = 3;
      for (let y = 120, row = 0; y < 800; y += 56, row++) { g.beginPath(); g.moveTo(100, y); g.lineTo(900, y); g.stroke(); for (let x = 100 + (row % 2) * 50 + r() * 20; x < 900; x += 90 + r() * 30) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 56); g.stroke(); } }
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(240,248,255,' + (0.25 + r() * 0.35).toFixed(2) + ')'; g.beginPath(); g.ellipse(110 + r() * 780, 120 + r() * 670, 30 + r() * 60, 8 + r() * 14, 0, 0, Math.PI * 2); g.fill(); }
      g.restore();
      g.strokeStyle = '#c8a040'; g.lineWidth = 5; g.beginPath(); g.moveTo(110, 790); g.quadraticCurveTo(500, 830, 890, 790); g.stroke();
      for (let i = 0; i <= 10; i += 2) {
        const x = 110 + i * 78, y = 790 + Math.sin((i / 10) * Math.PI) * 20, lg = g.createRadialGradient(x, y - 10, 0, x, y - 10, 46); lg.addColorStop(0, 'rgba(255,170,80,0.6)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = lg; g.beginPath(); g.arc(x, y - 10, 46, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#3a3a42'; g.beginPath(); g.ellipse(x, y, 12, 5, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffb43a'; g.beginPath(); g.moveTo(x - 8, y - 2); g.quadraticCurveTo(x, y - 30, x + 8, y - 2); g.closePath(); g.fill();
      }
      RAINBOW.forEach((c2, i) => { g.globalAlpha = 0.07; g.fillStyle = c2; g.beginPath(); g.moveTo(420 + i * 26, 0); g.lineTo(446 + i * 26, 0); g.lineTo(380 + i * 44, 520); g.lineTo(336 + i * 44, 520); g.closePath(); g.fill(); });
      g.globalAlpha = 1;
    }
    if (theme === 'eclipse') { // the eclipse itself above their pile
      const gl = g.createRadialGradient(500, 60, 60, 500, 60, 260); gl.addColorStop(0, 'rgba(255,200,90,0.55)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(500, 60, 260, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#05030a'; g.beginPath(); g.arc(500, 60, 70, 0, Math.PI * 2); g.fill();
    }
    if (theme === 'moon') { // the moon base's dome at the top, and Earth in the dark
      g.fillStyle = 'rgba(200,232,255,0.35)'; g.strokeStyle = '#e8f4ff'; g.lineWidth = 4; g.beginPath(); g.ellipse(500, 30, 320, 90, 0, 0, Math.PI); g.fill(); g.stroke();
    }
    if (theme === 'invasion') { // a crashed ship's hull at the top
      g.fillStyle = '#4a5058'; g.beginPath(); g.ellipse(500, -40, 520, 120, 0, 0, Math.PI); g.fill();
      for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#7aff5a' : '#ff5a3a'; g.beginPath(); g.arc(80 + i * 105, 40, 7, 0, Math.PI * 2); g.fill(); }
    }
    // A soft edge so the field's sides read, and a low ridge along each.
    const ed = g.createLinearGradient(0, 0, 90, 0);
    ed.addColorStop(0, T.edge); ed.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = 0.55; g.fillStyle = ed; g.fillRect(0, 0, 90, H);
    const ed2 = g.createLinearGradient(W, 0, W - 90, 0);
    ed2.addColorStop(0, T.edge); ed2.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = ed2; g.fillRect(W - 90, 0, 90, H);
    g.globalAlpha = 0.5; g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 4;
    for (const x of [0, W]) { g.beginPath(); for (let y = 0; y <= H; y += 40) g.lineTo(x + Math.sin(y * 0.03) * 6, y); g.stroke(); }
    g.globalAlpha = 1;
    return c;
  }

  // ------------------------------------------------------------------ drawing a frame
  function heartPath(ctx, x, y, h) {
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.35);
    ctx.bezierCurveTo(x - h * 0.05, y + h * 0.28, x - h * 0.55, y + h * 0.05, x - h * 0.5, y - h * 0.18);
    ctx.bezierCurveTo(x - h * 0.45, y - h * 0.45, x - h * 0.1, y - h * 0.48, x, y - h * 0.22);
    ctx.bezierCurveTo(x + h * 0.1, y - h * 0.48, x + h * 0.45, y - h * 0.45, x + h * 0.5, y - h * 0.18);
    ctx.bezierCurveTo(x + h * 0.55, y + h * 0.05, x + h * 0.05, y + h * 0.28, x, y + h * 0.35);
    ctx.closePath();
  }
  /**
   * Health over a unit. Yours: a red heart with a white rim, emptying from the top. An enemy's
   * (Sam, 17 Nov: the black one was hard to see): a white heart with a dark rim and an angry face,
   * the white draining from the top as it is hurt; the face shows on both the full and the empty part.
   */
  /** A small gold crown (champions, and their call-out). */
  function crown(ctx, x, y, w) {
    const h = w * 0.62;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y + h / 2);
    ctx.lineTo(x - w / 2, y - h * 0.15); ctx.lineTo(x - w * 0.25, y + h * 0.12); ctx.lineTo(x, y - h / 2);
    ctx.lineTo(x + w * 0.25, y + h * 0.12); ctx.lineTo(x + w / 2, y - h * 0.15); ctx.lineTo(x + w / 2, y + h / 2);
    ctx.closePath();
    ctx.fillStyle = '#ffd43b'; ctx.fill();
    ctx.lineWidth = Math.max(1, w * 0.07); ctx.strokeStyle = '#7a4a00'; ctx.stroke();
    ctx.fillStyle = '#ff3c3c';
    ctx.beginPath(); ctx.arc(x, y + h * 0.2, w * 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function heart(ctx, x, y, size, frac, mine, elite, champ) {
    const h = size;
    const top = y + h * 0.35 - frac * h * 0.84;
    heartPath(ctx, x, y, h);
    ctx.fillStyle = mine ? 'rgba(60,10,16,0.78)' : 'rgba(26,24,38,0.88)';
    ctx.fill();
    ctx.save();
    heartPath(ctx, x, y, h);
    ctx.clip();
    ctx.fillStyle = mine ? '#ff3a4a' : '#ffffff';
    ctx.fillRect(x - h, top, h * 2, h);
    if (mine) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(x - h * 0.22, y - h * 0.18, h * 0.12, h * 0.08, -0.5, 0, Math.PI * 2); ctx.fill(); }
    if (!mine) {
      // The face: slanted brows over slit eyes and a frown, dark on white and pale on the empty part.
      const face = (col) => {
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = Math.max(1.2, h * 0.08); ctx.lineCap = 'round';
        for (const sd of [-1, 1]) {
          ctx.beginPath(); ctx.moveTo(x + sd * h * 0.3, y - h * 0.16); ctx.lineTo(x + sd * h * 0.08, y - h * 0.05); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(x + sd * h * 0.19, y + h * 0.02, h * 0.07, h * 0.045, sd * 0.35, 0, Math.PI * 2); ctx.fill();
        }
        ctx.beginPath(); ctx.arc(x, y + h * 0.26, h * 0.13, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      };
      ctx.save(); ctx.beginPath(); ctx.rect(x - h, top, h * 2, h * 2); ctx.clip(); face('#2a0a14'); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(x - h, top - h * 2, h * 2, h * 2); ctx.clip(); face('rgba(255,210,210,0.75)'); ctx.restore();
    }
    ctx.restore();
    heartPath(ctx, x, y, h);
    ctx.lineWidth = Math.max(1.6, h * 0.12);
    ctx.strokeStyle = mine ? '#ffffff' : champ ? '#ff6a3c' : elite ? '#ffd43b' : '#1a0a12';
    ctx.stroke();
    if (!mine) { ctx.lineWidth = Math.max(0.8, h * 0.04); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; heartPath(ctx, x, y, h * 1.16); ctx.stroke(); }
  }

  /**
   * The coin pile (Sam, 17 Nov: more detail): an open chest behind a heap of coins, with stacks,
   * gems and, while it is full, a crown on top. Yours a wooden chest lined blue; theirs iron lined
   * red. Painted once for each of eight sizes as it empties, then stamped.
   */
  const pileArt = new Map();
  const PILE_K = 1.6;
  function pileSprite(side, step) {
    const key = side + step;
    if (pileArt.has(key)) return pileArt.get(key);
    const R = BE.PILE_R;
    const Wd = R * 2.8, Ht = R * 2.4;
    const c = document.createElement('canvas');
    c.width = Math.ceil(Wd * PILE_K); c.height = Math.ceil(Ht * PILE_K);
    const g = c.getContext('2d');
    g.scale(PILE_K, PILE_K);
    g.translate(Wd / 2, Ht * 0.64);
    const f = step / 7;
    const r = D.seeded(D.hash('pile|' + side));
    const mine = side === 'you';
    const C = mine ? { wood: '#8a5a2a', woodD: '#5a3a1a', band: '#ffd43b', bandD: '#b8861a', lining: '#2a4ab0' } : { wood: '#3e3e4c', woodD: '#24242e', band: '#d0903a', bandD: '#8a5a1a', lining: '#a02a2a' };
    const line = '#2a1a0a';
    // Shadow on the ground.
    g.fillStyle = 'rgba(0,0,0,0.32)';
    g.beginPath(); g.ellipse(0, R * 0.22, R * 1.25, R * 0.36, 0, 0, Math.PI * 2); g.fill();
    // The chest, behind: an open lid leaning back, its lining, the box with bands and a lock.
    const cw = R * 1.3, ch = R * 0.62, cy = -R * 0.22;
    g.lineJoin = 'round';
    g.fillStyle = C.wood; g.strokeStyle = line; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(-cw / 2, cy - ch); g.lineTo(-cw / 2 + 6, cy - ch - R * 0.62); g.quadraticCurveTo(0, cy - ch - R * 0.82, cw / 2 - 6, cy - ch - R * 0.62); g.lineTo(cw / 2, cy - ch); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = C.lining; g.beginPath(); g.moveTo(-cw / 2 + 7, cy - ch - 2); g.lineTo(-cw / 2 + 11, cy - ch - R * 0.52); g.quadraticCurveTo(0, cy - ch - R * 0.68, cw / 2 - 11, cy - ch - R * 0.52); g.lineTo(cw / 2 - 7, cy - ch - 2); g.closePath(); g.fill();
    g.strokeStyle = C.band; g.lineWidth = 4;
    for (const bx of [-cw * 0.3, cw * 0.3]) { g.beginPath(); g.moveTo(bx, cy - ch); g.lineTo(bx * 0.92, cy - ch - R * 0.66); g.stroke(); }
    g.fillStyle = C.wood; g.strokeStyle = line; g.lineWidth = 2.4;
    g.beginPath(); g.rect(-cw / 2, cy - ch, cw, ch); g.fill(); g.stroke();
    g.fillStyle = C.woodD; g.fillRect(-cw / 2 + 2, cy - ch * 0.42, cw - 4, ch * 0.4);
    for (let i = 1; i < 4; i++) { g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-cw / 2 + 2, cy - ch + (ch * i) / 4); g.lineTo(cw / 2 - 2, cy - ch + (ch * i) / 4); g.stroke(); }
    g.fillStyle = C.band; g.strokeStyle = C.bandD; g.lineWidth = 1.4;
    for (const bx of [-cw * 0.3, cw * 0.3]) { g.fillRect(bx - 4, cy - ch, 8, ch); g.strokeRect(bx - 4, cy - ch, 8, ch); }
    g.fillRect(-cw / 2, cy - ch - 2, cw, 6); g.strokeRect(-cw / 2, cy - ch - 2, cw, 6);
    g.fillStyle = C.band; g.beginPath(); g.roundRect ? g.roundRect(-8, cy - ch * 0.62, 16, 18, 4) : g.rect(-8, cy - ch * 0.62, 16, 18); g.fill(); g.stroke();
    g.fillStyle = '#1a1208'; g.beginPath(); g.arc(0, cy - ch * 0.62 + 7, 2.6, 0, Math.PI * 2); g.fill(); g.fillRect(-1.2, cy - ch * 0.62 + 8, 2.4, 6);
    // Coins brimming over the chest's rim while it is full.
    const coin = (x, y, s, tilt) => {
      g.save(); g.translate(x, y); g.rotate(tilt);
      g.fillStyle = '#a8761a'; g.beginPath(); g.ellipse(0, 2.2 * s, 9 * s, 4.4 * s, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffd84a'; g.strokeStyle = '#a8761a'; g.lineWidth = 1.1;
      g.beginPath(); g.ellipse(0, 0, 9 * s, 4.4 * s, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.strokeStyle = '#e0a82a'; g.lineWidth = 0.9; g.beginPath(); g.ellipse(0, 0, 6 * s, 2.8 * s, 0, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(255,255,240,0.75)'; g.beginPath(); g.ellipse(-3 * s, -1.4 * s, 2.4 * s, 0.9 * s, -0.2, 0, Math.PI * 2); g.fill();
      g.restore();
    };
    if (f > 0.55) for (let i = 0; i < 9; i++) coin(-cw * 0.4 + (i / 8) * cw * 0.8 + (r() - 0.5) * 6, cy - ch - 2 - r() * 6 * f, 0.9, (r() - 0.5) * 0.6);
    // The heap: coins packed into a mound, drawn from the top down so the nearer ones cover the rest.
    const Hm = R * 0.95 * f, Wb = R * (0.7 + 0.38 * f);
    const coins = [];
    const count = Math.round(24 + 110 * f);
    for (let i = 0; i < count; i++) {
      const u = r() * 2 - 1, d = r();
      const lim = Hm * (1 - u * u);
      coins.push({ x: u * Wb, y: (d - 0.3) * R * 0.34 - r() * lim, s: 0.8 + r() * 0.35, tilt: (r() - 0.5) * 0.9 });
    }
    coins.sort((a, b) => a.y - b.y);
    // Gems and a crown sit among the coins (their places fixed, shown when the heap reaches them).
    const gems = [[-0.45, 0.5, '#e8304a'], [0.35, 0.62, '#3a8aff'], [0.05, 0.3, '#3ad87a'], [-0.15, 0.82, '#c84aff'], [0.55, 0.28, '#ffd0f0']];
    const gem = (x, y, col, s) => {
      g.save(); g.translate(x, y); g.scale(s, s);
      g.fillStyle = col; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 1.1;
      g.beginPath(); g.moveTo(0, -8); g.lineTo(7, -2); g.lineTo(0, 8); g.lineTo(-7, -2); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.moveTo(0, -8); g.lineTo(3, -2); g.lineTo(-3, -2); g.closePath(); g.fill();
      g.restore();
    };
    let gi = 0;
    for (let ci = 0; ci < coins.length; ci++) {
      const k = coins[ci];
      coin(k.x, k.y, k.s, k.tilt);
      while (gi < gems.length && ci === Math.floor(((gi + 1) / (gems.length + 1)) * coins.length)) {
        const [gx, gh, col] = gems[gi++];
        if (Hm * gh > 6) gem(gx * Wb, -Hm * gh * (1 - gx * gx), col, 1);
      }
    }
    // Two stacks of coins at the sides, shorter as it empties.
    for (const [sx0, n0] of [[-Wb - 8, 7], [Wb + 6, 5]]) {
      const n = Math.max(1, Math.round(n0 * (0.3 + 0.7 * f)));
      for (let i = 0; i < n; i++) coin(sx0 + (i % 2 ? 0.8 : -0.8), R * 0.12 - i * 3.6, 0.85, 0);
    }
    // A crown on top of a full heap.
    if (f > 0.85) {
      const y0 = -Hm - 4;
      g.fillStyle = '#ffd43b'; g.strokeStyle = '#8a5a00'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(-14, y0); g.lineTo(-16, y0 - 14); g.lineTo(-8, y0 - 7); g.lineTo(0, y0 - 18); g.lineTo(8, y0 - 7); g.lineTo(16, y0 - 14); g.lineTo(14, y0); g.closePath(); g.fill(); g.stroke();
      for (const [gx, col] of [[-8, '#e8304a'], [0, '#3a8aff'], [8, '#3ad87a']]) { g.fillStyle = col; g.beginPath(); g.arc(gx, y0 - 3, 2.4, 0, Math.PI * 2); g.fill(); }
    }
    const spr = { c, w: Wd, h: Ht, oy: Ht * 0.64 };
    pileArt.set(key, spr);
    return spr;
  }

  function pile(ctx, side, left, max, t) {
    const p = BE.PILES[side];
    const x = sx(p.x), y = sy(p.y), z = run.cam.zoom;
    const frac = Math.max(0, left / max);
    const spr = pileSprite(side, Math.ceil(frac * 7));
    ctx.drawImage(spr.c, x - (spr.w / 2) * z, y - spr.oy * z, spr.w * z, spr.h * z);
    const heapR = BE.PILE_R * z * (0.55 + 0.45 * frac);
    for (let i = 0; i < 5; i++) { const a = t * 2 + i * 1.7; const k = 0.5 + 0.5 * Math.sin(a * 2.3); if (k < 0.35) continue; const px = x + Math.cos(a) * heapR * 0.6, py = y - heapR * 0.55 + Math.sin(a * 1.3) * heapR * 0.25; ctx.fillStyle = `rgba(255,255,240,${k})`; const s = Math.max(1.5, z * 4) * k; ctx.beginPath(); ctx.moveTo(px, py - s * 2); ctx.lineTo(px + s * 0.5, py - s * 0.5); ctx.lineTo(px + s * 2, py); ctx.lineTo(px + s * 0.5, py + s * 0.5); ctx.lineTo(px, py + s * 2); ctx.lineTo(px - s * 0.5, py + s * 0.5); ctx.lineTo(px - s * 2, py); ctx.lineTo(px - s * 0.5, py - s * 0.5); ctx.closePath(); ctx.fill(); }
    // A banner: blue for yours, red for theirs.
    const fx = x + BE.PILE_R * z * 1.05, fy = y - BE.PILE_R * z * 0.2;
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = Math.max(1.5, z * 4);
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 90 * z); ctx.stroke();
    ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(fx, fy - 92 * z, Math.max(1.5, 4 * z), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = side === 'you' ? '#3a8aff' : '#d83a3a';
    const wave = Math.sin(t * 4) * 6 * z;
    ctx.beginPath(); ctx.moveTo(fx, fy - 88 * z); ctx.quadraticCurveTo(fx + 25 * z, fy - 82 * z + wave, fx + 50 * z, fy - 76 * z); ctx.lineTo(fx + 40 * z, fy - 68 * z + wave * 0.5); ctx.lineTo(fx + 50 * z, fy - 60 * z); ctx.quadraticCurveTo(fx + 25 * z, fy - 62 * z + wave, fx, fy - 58 * z); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = Math.max(1, z * 2); ctx.stroke();
    // The timer ring and seconds left.
    const R = BE.PILE_R * z * 1.45;
    const cy = y - BE.PILE_R * z * 0.3;
    ctx.lineWidth = Math.max(3, 9 * z);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.arc(x, cy, R, 0, Math.PI * 2); ctx.stroke();
    const taking = run.battle.units.some((u) => u.side !== side && u.state === 'capture');
    ctx.strokeStyle = side === 'you' ? (taking && Math.floor(t * 6) % 2 ? '#ff4a4a' : '#5cc8ff') : '#ffb347';
    ctx.beginPath(); ctx.arc(x, cy, R, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); ctx.stroke();
    const fs = Math.max(12, 22 * z * 1.4);
    ctx.font = `800 ${fs}px Fredoka, sans-serif`;
    ctx.lineWidth = Math.max(3, fs * 0.22);
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    const label = `${left.toFixed(1)}s`;
    // Beside the ring on the left (below it the card bar covered your pile's seconds; above it the
    // title bar covered theirs).
    ctx.textAlign = 'right';
    const lx = x - R - fs * 0.4, ly = cy + fs * 0.35;
    // Drawn after the hearts (pileLabel), so a crowd at the pile does not hide it.
    (run.pileLabels || (run.pileLabels = [])).push({ label, lx, ly, fs });
  }
  function pileLabels(ctx) {
    for (const p of run.pileLabels || []) {
      ctx.font = `800 ${p.fs}px Fredoka, sans-serif`; ctx.textAlign = 'right';
      ctx.lineWidth = Math.max(3, p.fs * 0.22); ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.strokeText(p.label, p.lx, p.ly);
      ctx.fillStyle = '#ffffff'; ctx.fillText(p.label, p.lx, p.ly);
    }
  }

  function draw(t) {
    const { ctx, battle } = run;
    const z = run.cam.zoom;
    ctx.setTransform(run.dpr, 0, 0, run.dpr, 0, 0);
    ctx.fillStyle = '#0c0d14';
    ctx.fillRect(0, 0, run.vw, run.vh);
    ctx.save();
    if (run.shake > 0) ctx.translate((Math.random() - 0.5) * run.shake, (Math.random() - 0.5) * run.shake);
    ctx.drawImage(run.bg, sx(-SIDE), sy(0), (W + SIDE * 2) * z, H * z);
    // Your zone lights up for a moment when you tap it.
    if (run.markPulse > 0 || run.drag) { ctx.fillStyle = `rgba(120,210,255,${0.14 * Math.max(run.markPulse, run.drag ? 1 : 0)})`; ctx.fillRect(sx(0), sy(SAFE_Y), W * z, (H - SAFE_Y) * z); }
    // (World 7: no coin pile at their end; the giants' attacks show on the ground first.)
    if (!battle.bossFight) pile(ctx, 'foe', battle.piles.foe, battle.pileMax.foe, t);
    if (battle.zones && battle.zones.length) drawZones(ctx, t, z);
    pile(ctx, 'you', battle.piles.you, battle.pileMax.you, t);
    run.pileLabels = [];
    // The marker: where the next beast comes out.
    const mx = sx(run.marker * W), my = sy(run.markY == null ? BE.PILES.you.y - 30 : run.markY);
    const mr = Math.max(14, 40 * z);
    ctx.globalAlpha = 0.6 + 0.25 * Math.sin(t * 4);
    ctx.fillStyle = '#7ad8ff';
    ctx.beginPath(); ctx.moveTo(mx, my - mr * 0.95 - 8); ctx.lineTo(mx - 11, my - mr * 0.45); ctx.lineTo(mx + 11, my - mr * 0.45); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(mx, my, mr, mr * 0.36, 0, 0, Math.PI * 2); ctx.strokeStyle = '#7ad8ff'; ctx.lineWidth = 2.5; ctx.stroke();
    if (run.markPulse > 0) { ctx.globalAlpha = run.markPulse; ctx.beginPath(); ctx.ellipse(mx, my, mr * (2 - run.markPulse), mr * 0.36 * (2 - run.markPulse), 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.globalAlpha = 1;
    if (battle.siege && battle.siege.ruins.length) drawRuins(ctx, t, z);
    // Units, back to front.
    const units = [...battle.units].sort((a, c) => a.y - c.y);
    for (const u of units) { (u.side === 'you' ? drawBeast : drawFoe)(ctx, u, t); if (u.state !== 'dying' && !u.burrowed) statusFx(ctx, u, t, z); }
    for (const s of run.shots) if (s.t >= 0) drawShot(ctx, s, z, t);
    if (battle.mut) drawMutantFx(ctx, t, z);
    if (battle.level.world >= 10 && battle.level.ambience) ambience(ctx, t, battle.level.ambience);
    // 1.7, World 10: each tower's health, wide, under it; the keep's lock while it is barred.
    if (battle.siege) for (const u of units) if (u.tower && u.state !== 'dying') towerBar(ctx, u, z);
    // Hearts over everyone still standing, over the top of each one's head.
    for (const u of units) {
      if (u.state === 'dying' || u.burrowed || u.cloakUntil > battle.time || u.mutant || u.tower) continue;
      const hgt = u.side === 'you' ? u.r * 2.85 : u.r * (D.ENEMIES[u.kind].look.plan === 'float' ? 3.0 : 3.5);
      const size = Math.max(15, Math.min(u.boss ? 42 : 30, u.r * z * (u.boss ? 0.9 : 0.85)));
      const size2 = u.champ ? Math.min(40, size * 1.25) : size;
      const hy = Math.max(run.top + size2 * 0.55 + (u.champ ? size2 * 0.5 : 0), sy(u.y - hgt) - size2 * 0.45);
      heart(ctx, sx(u.x), hy, size2, u.hp / u.maxHp, u.side === 'you', u.elite, u.champ);
      if (u.champ) crown(ctx, sx(u.x), hy - size2 * 0.62, size2 * 0.62);
    }
    pileLabels(ctx);
    drawFx(ctx, z);
    // A lane chosen with your zone off the screen: a line down the lane for a moment, and an arrow
    // at the bottom of the view showing where your beasts will come out.
    if (my > run.vh - run.bottom - 10 || run.laneT > 0) {
      const bx = Math.max(16, Math.min(run.vw - 16, mx)), by = run.vh - run.bottom - 14;
      if (run.laneT > 0) {
        ctx.globalAlpha = Math.min(1, run.laneT) * 0.55;
        ctx.strokeStyle = '#7ad8ff'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]);
        ctx.beginPath(); ctx.moveTo(bx, run.top + 10); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
      }
      if (my > run.vh - run.bottom - 10) {
        ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 5);
        ctx.fillStyle = '#7ad8ff'; ctx.strokeStyle = '#0a2a44'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(bx, by + 10); ctx.lineTo(bx - 13, by - 6); ctx.lineTo(bx + 13, by - 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (run.flash > 0) { ctx.fillStyle = `rgba(255,240,200,${run.flash * 0.7})`; ctx.fillRect(0, 0, run.vw, run.vh); }
    const midY = run.top + (run.vh - run.top - run.bottom) * 0.42;
    // Waves and rushes are called out across the top of the field.
    if (run.banner) {
      const k = run.banner.t / run.banner.max;
      const a = Math.min(1, k * 4, (1 - k) * 8);
      let fs = Math.min(34, run.vw * 0.085);
      ctx.font = `800 ${fs}px Fredoka, sans-serif`;
      const room = run.vw - 24 - fs * (run.banner.champ ? 3.2 : 1.2);
      const tw = ctx.measureText(run.banner.text).width;
      if (tw > room) fs *= room / tw;
      ctx.globalAlpha = a;
      ctx.fillStyle = run.banner.champ ? 'rgba(130,30,0,0.85)' : 'rgba(90,10,20,0.78)';
      const bw = Math.min(run.vw - 24, fs * (run.banner.text.length * 0.62 + 2) + (run.banner.champ ? fs * 1.6 : 0));
      const by = run.top + (run.vh - run.top - run.bottom) * 0.3;
      ctx.fillRect(run.vw / 2 - bw / 2, by - fs * 0.85, bw, fs * 1.3);
      ctx.fillStyle = '#ffd43b'; ctx.fillRect(run.vw / 2 - bw / 2, by - fs * 0.85, bw, 3); ctx.fillRect(run.vw / 2 - bw / 2, by + fs * 0.45 - 3, bw, 3);
      if (run.banner.champ) { crown(ctx, run.vw / 2 - bw / 2 + fs * 0.75, by - fs * 0.2, fs * 0.8); crown(ctx, run.vw / 2 + bw / 2 - fs * 0.75, by - fs * 0.2, fs * 0.8); }
      ctx.font = `800 ${fs}px Fredoka, sans-serif`; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff'; ctx.fillText(run.banner.text, run.vw / 2, by + fs * 0.2);
      ctx.globalAlpha = 1;
    }
    // The countdown: three, two, one, Fight!
    if (run.ready && (run.countdown > 0 || run.goT > 0)) {
      const n = Math.ceil(run.countdown);
      const k = run.countdown > 0 ? run.countdown - Math.floor(run.countdown) : run.goT / 0.9;
      const s = run.countdown > 0 ? 1 + (k > 0.75 ? (k - 0.75) * 3 : 0) : 1 + (1 - k) * 0.4;
      const label = run.countdown > 0 ? String(n) : 'Fight!';
      const fs = Math.min(140, run.vw * 0.3) * (run.countdown > 0 ? 1 : 0.6) * s;
      ctx.globalAlpha = run.countdown > 0 ? Math.min(1, k * 3 + 0.25) : Math.min(1, k * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; if (run.countdown > 0) ctx.fillRect(0, run.top, run.vw, run.vh - run.top - run.bottom);
      ctx.font = `900 ${fs}px Fredoka, sans-serif`; ctx.textAlign = 'center';
      ctx.lineWidth = fs * 0.12; ctx.strokeStyle = '#2a1a00'; ctx.strokeText(label, run.vw / 2, midY + fs * 0.35);
      ctx.fillStyle = run.countdown > 0 ? '#ffffff' : '#ffd43b'; ctx.fillText(label, run.vw / 2, midY + fs * 0.35);
      ctx.globalAlpha = 1;
    }
    // A card being dragged.
    if (run.drag) {
      const img = run.cardEls[run.drag.i].querySelector('img');
      ctx.globalAlpha = 0.8;
      if (img.complete && img.naturalWidth) ctx.drawImage(img, run.drag.x - 32, run.drag.y - 32, 64, 64);
      ctx.globalAlpha = 1;
    }
  }

  /** 1.7, World 10: where a tower stood, its stones and burning timbers, at the tower's own scale. */
  function drawRuins(ctx, t, z) {
    const b = run.battle;
    // (World 11: Valhalla's and the stave halls' own ruins, from asgard_art.js.)
    const asg = b.level.world === 11 && typeof ASGARD_ART !== 'undefined';
    if (!asg && typeof SHOGUN_ART === 'undefined') return;
    const ART = asg ? ASGARD_ART : SHOGUN_ART, [keepId, gateId] = asg ? ['valhalla', 'stave_hall'] : ['tenshu_keep', 'gate_tower'];
    for (const r of b.siege.ruins) {
      const keep = r.key === 'K', size = D.ENEMIES[keep ? keepId : gateId].look.size, s = 1.5 * z * size * (r.drawK || 1);
      ctx.save(); ctx.globalAlpha = Math.min(1, Math.max(0, (b.time - r.t) / BE.DYING));
      ctx.translate(sx(r.x), sy(r.y)); ctx.scale(s, s);
      MUTANT_ART.H.setLine(2.4 / size, '#140a10');
      ART.ruin(ctx, keep, t);
      ctx.restore();
    }
  }
  /** 1.7, World 10: a tower's health bar under it, its name, and a lock while the keep is barred. */
  function towerBar(ctx, u, z) {
    const w = Math.max(70, u.r * 1.7 * z), h = Math.max(7, 11 * z), x = sx(u.x) - w / 2, y = sy(u.y) + u.r * z * 0.3, k = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = 'rgba(10,4,8,0.82)'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    const gr = ctx.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#c8202a'); gr.addColorStop(1, '#ff8a3a');
    ctx.fillStyle = u.barred ? '#6a6070' : gr; ctx.fillRect(x, y, w * k, h);
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 1.5; ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
    const n11 = run.battle.level.world === 11, keepName = n11 ? 'Valhalla' : 'The Keep', gateName = n11 ? 'stave hall' : 'gate tower';
    const label = u.tower === 'K' ? (u.barred ? `🔒 ${keepName} (barred)` : keepName) : `${u.tower === 'L' ? 'Left' : 'Right'} ${gateName}`;
    const fs = Math.max(10, 15 * z), ly = y + h + fs * 1.05;
    ctx.font = `800 ${fs}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = fs * 0.22; ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.strokeText(label, sx(u.x), ly); ctx.fillStyle = u.barred ? '#d8d0e0' : '#ffe9a0'; ctx.fillText(label, sx(u.x), ly);
  }
  /**
   * 1.7, World 10: each level's weather over the field (petals, embers, rain, a storm, maple leaves,
   * foxfire, feathers, snow, moonlight, mist, fireflies, an eclipse). Worked out from the time alone.
   */
  function ambience(ctx, t, kind) {
    const vw = run.vw, vh = run.vh, R = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    const n = { rain: 70, storm: 90, snow: 60, petals: 36, maple: 26, embers: 40, foxfire: 14, feathers: 16, fireflies: 22, mist: 6, moon: 18, eclipse: 24, aurora: 5, bifrost: 26, ash: 50 }[kind] || 0;
    ctx.save();
    for (let i = 0; i < n; i++) {
      const a = R(i, 1), b2 = R(i, 2), c = R(i, 3);
      if (kind === 'rain' || kind === 'storm') {
        const sp = 900 + c * 500, y = ((b2 * vh + t * sp) % (vh + 60)) - 30, x = (a * vw + t * sp * 0.18) % vw;
        ctx.strokeStyle = 'rgba(170,200,255,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y - 22); ctx.stroke();
      } else if (kind === 'snow') {
        const y = (b2 * vh + t * (30 + c * 40)) % vh, x = (a * vw + Math.sin(t * 0.8 + i) * 20 + vw) % vw;
        ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.arc(x, y, 1.4 + c * 2.2, 0, Math.PI * 2); ctx.fill();
      } else if (kind === 'petals' || kind === 'maple' || kind === 'feathers') {
        const y = ((b2 * vh + t * (40 + c * 50)) % (vh + 20)) - 10, x = (a * vw + t * (25 + c * 20) + Math.sin(t * 1.3 + i) * 30) % vw;
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * (1 + c * 2) + i);
        if (kind === 'petals') { ctx.fillStyle = c < 0.5 ? 'rgba(255,183,200,0.85)' : 'rgba(255,222,232,0.85)'; ctx.beginPath(); ctx.ellipse(0, 0, 4 + c * 2, 2.4, 0, 0, Math.PI * 2); ctx.fill(); }
        else if (kind === 'maple') { ctx.fillStyle = ['#e8402a', '#ff7a2a', '#c8202a'][i % 3]; ctx.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? 2.4 : 6, an = (k / 10) * Math.PI * 2; ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } ctx.closePath(); ctx.fill(); }
        else { ctx.fillStyle = 'rgba(30,26,40,0.85)'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 2.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(120,110,140,0.7)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.stroke(); }
        ctx.restore();
      } else if (kind === 'embers' || kind === 'eclipse') {
        const y = vh - ((b2 * vh + t * (40 + c * 60)) % (vh + 20)), x = (a * vw + Math.sin(t * 2 + i) * 14 + vw) % vw, col = kind === 'eclipse' ? '#ffd76a' : c < 0.5 ? '#ff8a3a' : '#ffd06a';
        ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 6 + i); ctx.drawImage(ENEMY_ART.glowSprite(col), x - 6, y - 6, 12, 12); ctx.fillStyle = col; ctx.fillRect(x - 1, y - 1, 2, 2); ctx.globalAlpha = 1;
      } else if (kind === 'foxfire' || kind === 'fireflies' || kind === 'moon') {
        const x = a * vw + Math.sin(t * (0.4 + c * 0.5) + i) * 40, y = b2 * vh + Math.cos(t * (0.3 + c * 0.4) + i * 2) * 30;
        const col = kind === 'foxfire' ? '#7af0d8' : kind === 'fireflies' ? '#e8ff7a' : '#fff0d8', s = kind === 'foxfire' ? 26 : kind === 'moon' ? 10 : 14;
        const on = kind === 'fireflies' ? Math.max(0, Math.sin(t * 2 + i * 1.7)) : 0.6 + 0.3 * Math.sin(t * 3 + i);
        ctx.globalAlpha = on * (kind === 'moon' ? 0.5 : 0.85); ctx.drawImage(ENEMY_ART.glowSprite(col), x - s, y - s, s * 2, s * 2); ctx.globalAlpha = 1;
      } else if (kind === 'ash') { // (World 11: grey ash falling, the odd ember in it)
        const y = (b2 * vh + t * (24 + c * 30)) % vh, x = (a * vw + Math.sin(t * 0.6 + i) * 26 + vw) % vw;
        ctx.fillStyle = c < 0.15 ? 'rgba(255,140,60,0.85)' : 'rgba(150,140,140,0.7)'; ctx.fillRect(x, y, 2 + c * 2.5, 2 + c * 2);
      } else if (kind === 'bifrost') { // (sparks of rainbow light drifting)
        const x = (a * vw + t * (10 + c * 14)) % vw, y = b2 * vh + Math.sin(t * (0.5 + c) + i) * 20;
        ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 3 + i); ctx.drawImage(ENEMY_ART.glowSprite(RAINBOW[i % RAINBOW.length]), x - 9, y - 9, 18, 18); ctx.globalAlpha = 1;
      } else if (kind === 'aurora') { // (green and violet curtains across the top)
        const y0 = vh * (0.02 + a * 0.18), hh = vh * (0.08 + c * 0.08), col = i % 2 ? '170,110,255' : '90,255,170';
        const gr = ctx.createLinearGradient(0, y0, 0, y0 + hh); gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(0.5, `rgba(${col},0.13)`); gr.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = gr; ctx.beginPath(); for (let xx = 0; xx <= vw; xx += 30) ctx.lineTo(xx, y0 + Math.sin(xx * 0.006 + t * 0.4 + i * 1.7) * hh * 0.4); for (let xx = vw; xx >= 0; xx -= 30) ctx.lineTo(xx, y0 + hh + Math.sin(xx * 0.005 + t * 0.35 + i) * hh * 0.4); ctx.closePath(); ctx.fill();
      } else if (kind === 'mist') {
        const y = (b2 * 0.9 + 0.05) * vh, x = ((a * vw + t * (12 + c * 10)) % (vw + 600)) - 300;
        const gr = ctx.createRadialGradient(x, y, 0, x, y, 280); gr.addColorStop(0, 'rgba(220,210,230,0.16)'); gr.addColorStop(1, 'rgba(220,210,230,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x, y, 300, 90, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (kind === 'storm' && (Math.sin(t * 0.7) > 0.985 || Math.sin(t * 1.13 + 2) > 0.992)) { ctx.fillStyle = 'rgba(220,230,255,0.22)'; ctx.fillRect(0, 0, vw, vh); }
    if (kind === 'eclipse') { const gr = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.3, vw / 2, vh / 2, Math.max(vw, vh) * 0.75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(10,0,6,0.45)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, vw, vh); }
    if (kind === 'moon') { ctx.fillStyle = 'rgba(180,190,255,0.06)'; ctx.fillRect(0, 0, vw, vh); }
    ctx.restore();
  }

  /** A shot in flight, drawn by its kind. */
  function drawShot(ctx, s, z, t) {
    const k = Math.min(1, s.t / s.dur);
    const at = (q) => {
      let x = s.x + (s.tx - s.x) * q, y = s.y + (s.ty - s.y) * q - Math.sin(q * Math.PI) * s.arc;
      if (s.wobble) { const len = Math.hypot(s.tx - s.x, s.ty - s.y) || 1; const w = Math.sin(q * 12 + s.seed) * 10 * s.wobble; x += (-(s.ty - s.y) / len) * w; y += ((s.tx - s.x) / len) * w; }
      return [sx(x), sy(y)];
    };
    const [x, y] = at(k);
    const [px, py] = at(Math.max(0, k - 0.06));
    const ang = Math.atan2(y - py, x - px);
    const big = s.heavy ? 1.6 : 1;
    const R = Math.max(3, 7 * z * big * (s.size || 1));
    const glowAt = (gx, gy, r, col, a = 1) => { ctx.globalAlpha = a; ctx.drawImage(ENEMY_ART.glowSprite(col), gx - r, gy - r, r * 2, r * 2); ctx.globalAlpha = 1; };
    const trail = (col, n, r0) => { for (let i = 1; i <= n; i++) { const [tx, ty] = at(Math.max(0, k - i * 0.05)); ctx.globalAlpha = 0.5 * (1 - i / (n + 1)); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(tx, ty, r0 * (1 - i / (n + 2)), 0, Math.PI * 2); ctx.fill(); } ctx.globalAlpha = 1; };
    ctx.save();
    switch (s.style) {
      case 'arrow': case 'bolt': {
        const L = (s.style === 'bolt' ? 18 : 26) * z * big;
        ctx.translate(x, y); ctx.rotate(ang);
        ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = Math.max(1.5, 2.4 * z); ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(0, 0); ctx.stroke();
        ctx.fillStyle = '#d8dce4'; ctx.beginPath(); ctx.moveTo(4 * z + 2, 0); ctx.lineTo(-4 * z, -4 * z - 1); ctx.lineTo(-4 * z, 4 * z + 1); ctx.closePath(); ctx.fill();
        ctx.fillStyle = s.style === 'bolt' ? '#3a3a44' : '#f4f0e8'; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(-L - 5 * z, -4 * z - 1); ctx.lineTo(-L + 6 * z, 0); ctx.lineTo(-L - 5 * z, 4 * z + 1); ctx.closePath(); ctx.fill();
        break;
      }
      case 'bullet': {
        const L = 30 * z * big;
        ctx.translate(x, y); ctx.rotate(ang);
        const gr = ctx.createLinearGradient(-L, 0, 0, 0); gr.addColorStop(0, 'rgba(255,240,180,0)'); gr.addColorStop(1, '#fff6c8');
        ctx.strokeStyle = gr; ctx.lineWidth = Math.max(2, 4 * z * big); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(0, 0); ctx.stroke();
        break;
      }
      case 'laser': case 'beam': {
        // A beam all the way, bright then fading.
        const a = 1 - k;
        const [x0, y0] = [sx(s.x), sy(s.y)], [x1, y1] = [sx(s.tx), sy(s.ty)];
        const col = s.style === 'beam' ? '#fff2b0' : s.col;
        ctx.lineCap = 'round';
        ctx.globalAlpha = a * 0.45; ctx.strokeStyle = col; ctx.lineWidth = Math.max(4, 16 * z * big * (s.size || 1)); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.globalAlpha = a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.5, 4 * z * big * (s.size || 1)); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        glowAt(x1, y1, R * 3, col, a);
        break;
      }
      case 'talisman': {
        // 1.7, World 10: an onmyoji's paper charm, fluttering, its red seal glowing.
        ctx.translate(x, y); ctx.rotate(ang + Math.sin(s.t * 18 + s.seed) * 0.5);
        glowAt(0, 0, R * 2.4, '#ff5a7a', 0.5);
        ctx.fillStyle = '#f4ecd8'; ctx.fillRect(-R * 0.55, -R * 1.1, R * 1.1, R * 2.2);
        ctx.fillStyle = '#d0203a'; ctx.fillRect(-R * 0.3, -R * 0.6, R * 0.6, R * 0.9);
        break;
      }
      // 1.7, World 11: a thrown spear (Odin's is gold and huge), a bolt of seiðr, a frost arrow, a spinning
      // axe, a raven flapping at its mark, and Thor's hammer turning end over end in a crackle of lightning.
      case 'spear': {
        const L = 46 * z * big * (s.size || 1);
        ctx.translate(x, y); ctx.rotate(ang);
        if (s.size > 1) glowAt(0, 0, L * 0.8, s.col, 0.5);
        ctx.strokeStyle = s.size > 1 ? '#8a5a10' : '#6a4a2a'; ctx.lineWidth = Math.max(1.5, 3 * z * big); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L * 0.55, 0); ctx.stroke();
        ctx.fillStyle = s.size > 1 ? '#ffd24a' : '#d8dee8'; ctx.strokeStyle = '#1a1e28'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(L * 0.5, -L * 0.1); ctx.lineTo(L, 0); ctx.lineTo(L * 0.5, L * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
      }
      case 'sorcery': glowAt(x, y, R * 3, '#c07aff', 0.85); trail('#a86aff', 6, R * 0.8); ctx.fillStyle = '#f0e0ff'; ctx.beginPath(); ctx.arc(x, y, R * 0.55, 0, Math.PI * 2); ctx.fill(); break;
      case 'icearrow': {
        const L = 26 * z * big;
        trail('rgba(170,230,255,0.7)', 4, R * 0.5);
        ctx.translate(x, y); ctx.rotate(ang);
        ctx.strokeStyle = '#bfefff'; ctx.lineWidth = Math.max(1.2, 2.2 * z); ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L * 0.6, 0); ctx.stroke();
        ctx.fillStyle = '#e8fbff'; ctx.beginPath(); ctx.moveTo(L * 0.5, -L * 0.18); ctx.lineTo(L, 0); ctx.lineTo(L * 0.5, L * 0.18); ctx.closePath(); ctx.fill();
        glowAt(L * 0.8, 0, R * 1.6, '#9ae8ff', 0.6);
        break;
      }
      case 'axe': {
        const S = R * 1.6;
        ctx.translate(x, y); ctx.rotate(s.t * 16);
        ctx.strokeStyle = '#5a3a20'; ctx.lineWidth = Math.max(1.5, 2.6 * z); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-S, 0); ctx.lineTo(S, 0); ctx.stroke();
        ctx.fillStyle = '#d8dee8'; ctx.strokeStyle = '#1a1e28'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(S * 0.6, -S * 0.1); ctx.quadraticCurveTo(S * 1.3, -S * 0.7, S * 1.2, 0); ctx.quadraticCurveTo(S * 1.3, S * 0.7, S * 0.6, S * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
      }
      case 'raven': {
        const S = R * 1.4, flap = Math.sin(s.t * 40 + s.seed);
        ctx.translate(x, y); ctx.rotate(ang);
        ctx.fillStyle = '#14141c';
        ctx.beginPath(); ctx.ellipse(0, 0, S, S * 0.4, 0, 0, Math.PI * 2); ctx.fill();
        for (const sg of [1, -1]) { ctx.beginPath(); ctx.moveTo(-S * 0.2, 0); ctx.quadraticCurveTo(-S * 0.4, sg * S * (0.9 + flap * 0.6), -S * 1.1, sg * S * (1.2 + flap * 0.7)); ctx.lineTo(S * 0.3, sg * S * 0.2); ctx.closePath(); ctx.fill(); }
        ctx.beginPath(); ctx.moveTo(-S, 0); ctx.lineTo(-S * 1.6, -S * 0.3); ctx.lineTo(-S * 1.6, S * 0.3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#3a3a44'; ctx.beginPath(); ctx.moveTo(S, -S * 0.12); ctx.lineTo(S * 1.5, 0); ctx.lineTo(S, S * 0.12); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#e8e8f8'; ctx.beginPath(); ctx.arc(S * 0.75, -S * 0.12, Math.max(1, S * 0.08), 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'hammer': {
        const S = R * 2.4;
        glowAt(x, y, S * 2, '#fff27a', 0.7);
        ctx.strokeStyle = 'rgba(255,250,200,0.9)'; ctx.lineWidth = Math.max(1, 2 * z);
        ctx.beginPath(); ctx.moveTo(x, y); for (let i = 1; i <= 4; i++) ctx.lineTo(x + Math.cos(s.seed + i * 1.7 + s.t * 30) * S * 0.7 * i / 2, y + Math.sin(s.seed + i * 2.3) * S * 0.7 * i / 2); ctx.stroke();
        ctx.translate(x, y); ctx.rotate(s.t * 18);
        ctx.fillStyle = '#5a3a20'; ctx.fillRect(-S * 0.12, 0, S * 0.24, S * 1.1);
        ctx.fillStyle = '#9aa2b0'; ctx.strokeStyle = '#1a1e28'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.rect(-S * 0.75, -S * 0.42, S * 1.5, S * 0.62); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#c8a040'; ctx.beginPath(); ctx.moveTo(-S * 0.75, -S * 0.11); ctx.lineTo(S * 0.75, -S * 0.11); ctx.stroke();
        break;
      }
      case 'cannonball': trail('rgba(90,90,90,0.8)', 5, R * 1.1); ctx.fillStyle = '#1a1a22'; ctx.beginPath(); ctx.arc(x, y, R * 1.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.arc(x - R * 0.4, y - R * 0.4, R * 0.35, 0, Math.PI * 2); ctx.fill(); break;
      case 'stone': case 'rock': {
        if (s.style === 'rock') trail('rgba(140,110,80,0.6)', 3, R * 0.8);
        ctx.translate(x, y); ctx.rotate(s.t * 14);
        ctx.fillStyle = s.style === 'rock' ? '#8a6a48' : '#9a9aa6'; ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 1.2;
        const rr = R * (s.style === 'rock' ? 1.3 : 0.8);
        ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const q = rr * (0.75 + ((i * 37) % 10) / 30); ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath(); ctx.fill(); ctx.stroke();
        break;
      }
      case 'potion': {
        ctx.translate(x, y); ctx.rotate(s.t * 10);
        glowAt(0, 0, R * 2.4, s.col, 0.6);
        ctx.fillStyle = s.col; ctx.strokeStyle = '#1c1426'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(0, R * 0.3, R * 0.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#d8c8a8'; ctx.fillRect(-R * 0.3, -R * 1.1, R * 0.6, R * 0.7);
        break;
      }
      case 'note': {
        ctx.font = `800 ${Math.max(12, 26 * z * big)}px serif`; ctx.textAlign = 'center';
        ctx.fillStyle = s.col; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2;
        const ch = Math.floor(s.seed) % 2 ? '♪' : '♫';
        ctx.strokeText(ch, x, y + R); ctx.fillText(ch, x, y + R);
        break;
      }
      case 'fireball': glowAt(x, y, R * 3.2, '#ff7a2a', 0.85); trail('#ff9a3a', 5, R); ctx.fillStyle = '#fff2a0'; ctx.beginPath(); ctx.arc(x, y, R * 0.65, 0, Math.PI * 2); ctx.fill(); break;
      case 'bubble': ctx.fillStyle = 'rgba(120,200,255,0.35)'; ctx.strokeStyle = '#bfe8ff'; ctx.lineWidth = Math.max(1, 1.6 * z); ctx.beginPath(); ctx.arc(x, y, R * 1.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(x - R * 0.45, y - R * 0.45, R * 0.3, 0, Math.PI * 2); ctx.fill(); break;
      case 'gust': {
        ctx.translate(x, y); ctx.rotate(ang);
        ctx.strokeStyle = 'rgba(235,250,255,0.9)'; ctx.lineCap = 'round';
        for (const [o, w] of [[0, 1], [-R * 1.2, 0.6]]) { ctx.lineWidth = Math.max(1.5, 3 * z * big * w); ctx.beginPath(); ctx.arc(o, 0, R * 1.4, -1.2, 1.2); ctx.stroke(); }
        break;
      }
      case 'void': glowAt(x, y, R * 2.8, '#b04aff', 0.8); ctx.fillStyle = '#12061e'; ctx.beginPath(); ctx.arc(x, y, R * 0.9, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#ff6be0'; ctx.lineWidth = Math.max(1, 1.5 * z); ctx.beginPath(); ctx.arc(x, y, R * (1.1 + 0.2 * Math.sin(s.t * 30)), 0, Math.PI * 2); ctx.stroke(); break;
      case 'star': {
        glowAt(x, y, R * 2.6, '#7ae8ff', 0.7);
        ctx.translate(x, y); ctx.rotate(s.t * 9);
        ctx.fillStyle = '#fff8c0'; ctx.beginPath();
        for (let i = 0; i < 5; i++) { const a = i * 1.2566 - Math.PI / 2; ctx.lineTo(Math.cos(a) * R * 1.4, Math.sin(a) * R * 1.4); ctx.lineTo(Math.cos(a + 0.628) * R * 0.55, Math.sin(a + 0.628) * R * 0.55); }
        ctx.closePath(); ctx.fill();
        break;
      }
      case 'holy': {
        glowAt(x, y, R * 3, '#ffe9a0', 0.85);
        ctx.strokeStyle = 'rgba(255,240,190,0.9)'; ctx.lineWidth = Math.max(1, 1.4 * z);
        for (let i = 0; i < 6; i++) { const a = s.t * 6 + i; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.8); ctx.lineTo(x + Math.cos(a) * R * 1.8, y + Math.sin(a) * R * 1.8); ctx.stroke(); }
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, R * 0.6, 0, Math.PI * 2); ctx.fill();
        break;
      }
      default: glowAt(x, y, R * 2.6, s.col, 0.85); trail(s.col, 4, R * 0.7); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, R * 0.55, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function swingPhase(u) {
    // Wind-up just before a blow (from the engine's countdown to it), then the strike after.
    if (u.state === 'fight' && u.swing < 0.3) return 0.45 * (1 - u.swing / 0.3);
    const since = run.battle.time - u.lastSwing;
    if (since >= 0 && since < 0.32) return 0.45 + 0.55 * (since / 0.32);
    return -1;
  }
  function nextIsHeavy(u) { return (u.swings + 1) % (u.side === 'you' ? run.battle.heavyEvery : 5) === 0; }

  const motions = new Map();
  /** How a beast moves (walk, hop, fly...): a legend says; for a beast, worked out once by drawing it. */
  function motionOf(id) {
    if (!motions.has(id)) motions.set(id, D.LEGENDS[id] ? D.LEGENDS[id].motion : ART.motion(id));
    return motions.get(id);
  }

  /**
   * A beast, from its picture, posed by squashing, stretching, tilting and moving it. Up close it
   * attacks in its own way (Sam, 18 Nov: more kinds of attack): sluggers rise and slam down,
   * quick ones and hoppers pounce at the enemy, tough ones lean back and ram, fliers swoop, and
   * swimmers roll into it. Ranged beasts rise as their shot gathers and kick back as it goes.
   */
  /**
   * 1.7: how each giant's moves look in flight (giants.js says what they do): its colour, and for a
   * shot its style, size and arc.
   */
  const GIANT_LOOK = {
    rumblebelly: { col: '#ff8a5c', light: { style: 'rock', size: 2.6, arc: 0.3 } },
    mournroot: { col: '#b8ff6a' }, bogwader: { col: '#9ae8ff' }, pallid_saint: { col: '#ffd86a' }, lampwight: { col: '#7affd8' },
    cinderhusk: { col: '#ff9a4a', light: { style: 'fireball', size: 1.6, col: '#ffb040' }, heavy: { style: 'fireball', size: 2.6, col: '#ff6a2a' } },
    briarbone: { col: '#ff5a7a' }, stormstilt: { col: '#ffe84a', light: { style: 'holy', size: 1.4, arc: 0.02, col: '#ffe84a' } },
    geode_crawler: { col: '#c8a0ff' }, sunhollow: { col: '#ffd02a', light: { style: 'fireball', size: 1.3, arc: 0.12, col: '#ffe08a' } },
    drumgut: { col: '#d07aff' }, moonmaw: { col: '#8a5aff' }, rimewraith: { col: '#7ae8ff', light: { style: 'star', size: 2.2, arc: 0.18, col: '#e0f8ff' } },
    dusk_courser: { col: '#ff7ab8' },
    cairn_colossus: { col: '#ffc04a' }, starweaver: { col: '#8a7aff', light: { style: 'holy', size: 1.3, arc: 0.04, col: '#ffffff' } }, prismarch: { col: '#ff9ad8' },
    elyrion: { col: '#6af5d2' },
  };
  const giantKey = (u) => { const g = (D.T(u.kind) || {}).giant || {}; return g.titan ? u.kind : g.species; };
  /** The ground under a heavy move as it winds up, in gold: where it will land. */
  function giantWarn(ctx, u, c, z, t) {
    const m = c.m, k = Math.min(1, c.k / c.wind), col = (GIANT_LOOK[giantKey(u)] || {}).col || '#ffe9a0';
    const X = sx(u.x), Y = sy(u.y), dir = Math.atan2(c.y - u.y, c.x - u.x);
    ctx.save();
    const path = (s) => {
      ctx.beginPath();
      if (m.kind === 'ring' || m.kind === 'heal' || m.kind === 'nova') ctx.arc(X, Y, Math.max(1, m.r * z * s), 0, Math.PI * 2);
      else if (m.kind === 'slam' || m.kind === 'lob' || m.kind === 'meteor' || m.kind === 'pounce') ctx.arc(sx(c.x), sy(c.y), Math.max(1, m.r * z * s), 0, Math.PI * 2);
      else if (m.kind === 'sweep' || m.kind === 'cone') { ctx.moveTo(X, Y); ctx.arc(X, Y, Math.max(1, (u.r + m.reach) * z * s), dir - m.arc / 2, dir + m.arc / 2); ctx.closePath(); }
      else if (m.kind === 'beam') { const L = (u.r + m.reach) * z * s, w = (m.w || 40) * z, ca = Math.cos(dir), sa = Math.sin(dir); ctx.moveTo(X - sa * w, Y + ca * w); ctx.lineTo(X + ca * L - sa * w, Y + sa * L + ca * w); ctx.lineTo(X + ca * L + sa * w, Y + sa * L - ca * w); ctx.lineTo(X + sa * w, Y - ca * w); ctx.closePath(); }
      // (1.7, Elyrion's aurora cross: four beams, ahead, behind and to either side.)
      else if (m.kind === 'cross') { const L = Math.max(1, (u.r + m.reach) * z * s), b = Math.asin(Math.min(1, (m.w || 40) / (u.r + m.reach))); for (let i = 0; i < 4; i++) { const a = dir + (i * Math.PI) / 2; ctx.moveTo(X, Y); ctx.arc(X, Y, L, a - b, a + (m.turn || 0) + b); ctx.closePath(); } }
    };
    if (['melee', 'throw', 'barrage', 'gulp', 'volley'].includes(m.kind)) { ctx.restore(); return; }
    ctx.globalAlpha = 0.16 + 0.14 * k; ctx.fillStyle = m.kind === 'heal' ? '#9affb0' : col; path(1); ctx.fill();
    ctx.globalAlpha = 0.3 + 0.25 * k; path(k); ctx.fill();
    ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * (8 + k * 12)); ctx.strokeStyle = m.kind === 'heal' ? '#d8ffe0' : '#fff2c0'; ctx.lineWidth = Math.max(1.5, 3 * z);
    ctx.setLineDash([10 * z, 7 * z]); path(1); ctx.stroke(); ctx.setLineDash([]);
    // (1.7, Transcendence: streaks of starlight spiralling in towards it as it draws its enemies in.)
    if (m.kind === 'nova' && m.fx && m.fx.pull) {
      ctx.lineCap = 'round';
      for (let i = 0; i < 18; i++) {
        const q = (t * 0.9 + i / 18) % 1, a0 = i * 2.4 + q * 2.2, R0 = m.r * 1.2 * z * (1 - q), R1 = R0 * 0.72 + 4 * z;
        ctx.globalAlpha = Math.sin(q * Math.PI) * (0.5 + 0.4 * k); ctx.strokeStyle = ['#8affd0', '#7ad8ff', '#c8a8ff', '#ff6a6a', '#ffe08a'][i % 5]; ctx.lineWidth = Math.max(1.5, 4 * z * (1 - q * 0.5));
        ctx.beginPath(); ctx.moveTo(X + Math.cos(a0) * R0, Y + Math.sin(a0) * R0 * 0.5); ctx.quadraticCurveTo(X + Math.cos(a0 + 0.3) * (R0 + R1) * 0.5, Y + Math.sin(a0 + 0.3) * (R0 + R1) * 0.25, X + Math.cos(a0 + 0.55) * R1, Y + Math.sin(a0 + 0.55) * R1 * 0.5); ctx.stroke();
      }
    }
    ctx.restore();
  }
  /** A giant, drawn every frame (giants_art.js): walking, winding a move up and striking, aimed at its target. */
  function drawGiant(ctx, u, t) {
    const T0 = D.T(u.kind), z = run.cam.zoom, g = T0.giant;
    const sp = g.titan ? u.kind : g.species, st = g.titan ? 4 : g.stage;
    const c = u.giant && u.giant.cast;
    // (moving: on its way, not fighting; the Dusk Courser gallops then.)
    const pose = { t: t + u.uid * 0.37, walk: run.walk.get(u.uid) || 0, moving: !c && u.state === 'walk' && !(u._still > 0.2), mem: u._art || (u._art = {}), headless: !!u.risen, home: u.side === 'you' ? -1 : 1 };
    // (A pounce: how high it is in the air; its body rises, its shadow stays on the ground.)
    const lift = c && c.m.kind === 'pounce' && !c.struck ? c.lift || 0 : 0;
    if (lift) pose.lift = lift * z;
    if (c) {
      const wind = c.k < c.wind;
      pose.move = c.m.key; pose.ph = wind ? 'wind' : 'rec'; pose.k = wind ? c.k / c.wind : Math.min(1, (c.k - c.wind) / c.rec);
      pose.whirl = !!c.whirl; pose.n = c.n || 0;
      pose.aim = { x: (c.x - u.x) * z, y: (c.y - u.y) * z };
      if (wind && c.m.key !== 'light') giantWarn(ctx, u, c, z, t);
    } else if (u.target && u.target.state !== 'dying') pose.aim = { x: (u.target.x - u.x) * z, y: (u.target.y - u.y) * z };
    let alpha = 1, scl = 1;
    if (u.state === 'dying') { const d = Math.min(1, u.dyingT / BE.DYING); alpha = 1 - d; scl = 1 - d * 0.25; }
    const size = (u.r * 2.4 * z * GIANT_ART.battleK(st)) / GIANT_ART.stageK(st);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(sx(u.x), sy(u.y)); ctx.scale(scl, scl);
    // (In the air, two fading copies of it trail behind along its leap.)
    if (lift && c.lx != null && c.span > 20) {
      const dx = (c.lx - c.sx) / c.span, dy = (c.ly - c.sy) / c.span;
      for (const [back, a] of [[110, 0.14], [55, 0.28]]) {
        ctx.save(); ctx.globalAlpha = alpha * a; ctx.translate(-dx * back * z, -dy * back * z);
        GIANT_ART.draw(ctx, sp, st, { ...pose, lift: pose.lift * 0.8, ghost: true }, size);
        ctx.restore();
      }
    }
    GIANT_ART.draw(ctx, sp, st, pose, size);
    if (u._hurt > 0) { const S = u.r * 2.4 * z; ctx.globalAlpha = alpha * u._hurt * 0.4; ctx.drawImage(ENEMY_ART.glowSprite('#ffffff'), -S * 0.45, -S * 0.85, S * 0.9, S * 0.8); }
    // Shell up: a shimmering dome over it.
    if (u.shellUntil > run.battle.time) { const S = u.r * z; ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 8); ctx.strokeStyle = '#bfffe8'; ctx.lineWidth = Math.max(2, 5 * z); ctx.beginPath(); ctx.ellipse(0, -S * 0.9, S * 1.3, S * 1.2, 0, Math.PI, Math.PI * 2); ctx.stroke(); ctx.globalAlpha *= 0.4; ctx.fillStyle = '#bfffe8'; ctx.fill(); }
    ctx.restore();
  }
  /** 1.7 (Sam, 8 Dec): Elyrion's attacks on the screen (unparalleled.js), aurora, red comets and light. */
  const elyEase = (k) => k * k * (3 - 2 * k);
  function elyLash(u, m, ev) {
    // (Its lashes come from one side then the other; every third is a whirl, all the way round.)
    if (ev.whirl) {
      run.fx.push({ kind: 'ely_lash', x: u.x, y: u.y, r: (u.r + m.reach) * 1.2, a: Math.atan2(ev.dir.y, ev.dir.x), spread: Math.PI, life: 0.6, max: 0.6, vx: 0, vy: 0, whirl: true });
      ring(u.x, u.y, (u.r + m.reach) * 1.2, '#8affd0'); burst(u.x, u.y - u.r * 0.6, '#b8fff0', 10, 260, 'star');
    } else run.fx.push({ kind: 'ely_lash', x: u.x, y: u.y, r: u.r + m.reach, a: Math.atan2(ev.dir.y, ev.dir.x), spread: m.arc / 2, life: 0.5, max: 0.5, vx: 0, vy: 0, rev: (ev.n || 0) % 2 === 1 });
    for (const o of ev.targets || []) burst(o.x, o.y - o.r * 0.6, '#8affd0', 3, 120, 'star');
  }
  function elyCross(u, m, ev) {
    run.fx.push({ kind: 'ely_cross', x: u.x, y: u.y, a: Math.atan2(ev.dir.y, ev.dir.x), turn: m.turn || 0, len: u.r + m.reach, w: m.w || 60, life: 0.8, max: 0.8, vx: 0, vy: 0 });
    ring(u.x, u.y, u.r * 1.6, '#eafff6'); burst(u.x, u.y - u.r, '#8affd0', 16, 260, 'star');
    for (const o of ev.targets || []) burst(o.x, o.y - o.r * 0.6, '#5ad8ff', 6, 160, 'spark');
  }
  function elyNova(u, m, ev) {
    run.fx.push({ kind: 'ely_nova', x: u.x, y: u.y, r: m.r, life: 1.1, max: 1.1, vx: 0, vy: 0, seed: Math.random() * 6 });
    ring(u.x, u.y, m.r * 1.1, '#6af5d2'); ring(u.x, u.y, m.r * 0.75, '#5ad8ff'); ring(u.x, u.y, m.r * 0.4, '#ffffff');
    burst(u.x, u.y - u.r, '#ffffff', 24, 340, 'star'); burst(u.x, u.y, '#ff4a4a', 14, 300, 'spark'); burst(u.x, u.y, '#8affd0', 18, 280, 'spark');
    for (const o of ev.targets || []) burst(o.x, o.y - o.r * 0.6, '#ffe9a0', 5, 140, 'star');
  }
  /** A giant's moves on the screen: shots, slams, rings, sweeps and beams. */
  function giantFx(ev) {
    const u = ev.unit, m = ev.move;
    const look = GIANT_LOOK[giantKey(u)] || {}, col = look.col || colourOf(u);
    switch (ev.stage) {
      case 'shot': {
        const L = look[m.key] || {};
        const from = { x: u.x, y: u.y - u.r * 1.7 };
        if (ev.to) {
          const o = ev.to, d = Math.hypot(o.x - from.x, o.y - from.y);
          run.shots.push({ x: from.x, y: from.y, tx: o.x, ty: o.y - o.r * 0.7, t: 0, dur: ev.dur, arc: (L.arc != null ? L.arc : 0.15) * d, wobble: 0, style: L.style || 'rock', col: L.col || col, heavy: m.key !== 'light', side: 'you', seed: Math.random() * 6, size: L.size || 1.6 });
        } else if (ev.star) {
          // (1.7, after Transcendence: a star falling out of the sky onto each mark.)
          const col = ['#ffe08a', '#8affd0', '#7ad8ff', '#c8a8ff', '#ff6a6a'][(ev.i || 0) % 5];
          run.fx.push({ kind: 'ely_star', x: ev.x - 260 + (ev.i % 2) * 520, y: ev.y - 1000, tx: ev.x, ty: ev.y, life: ev.dur, max: ev.dur, vx: 0, vy: 0, col });
          run.fx.push({ kind: 'marker', x: ev.x, y: ev.y, r: m.fx.starfall.r, life: ev.dur, max: ev.dur, vx: 0, vy: 0, col, col2: '#ffffff' });
          break;
        } else if (m.kind === 'volley') {
          // (1.7, Elyrion's comet crown: a red comet from its crown arcing down onto each mark.)
          run.fx.push({ kind: 'ely_comet', x: u.x, y: u.y - u.r * 2.3, tx: ev.x, ty: ev.y, life: ev.dur, max: ev.dur, vx: 0, vy: 0, col: ['#ff3a3a', '#ff6a2a', '#ff2a6a'][(ev.i || 0) % 3] });
          run.fx.push({ kind: 'marker', x: ev.x, y: ev.y, r: m.r, life: ev.dur, max: ev.dur, vx: 0, vy: 0, col: '#ff4a4a', col2: '#ffd0c0' });
        } else if (m.kind === 'meteor') {
          run.shots.push({ x: ev.x + 160, y: ev.y - 1100, tx: ev.x, ty: ev.y, t: 0, dur: ev.dur, arc: 0, wobble: 0, style: 'fireball', col: '#ffe08a', heavy: true, side: 'you', seed: 0, size: 3.4 });
          run.fx.push({ kind: 'marker', x: ev.x, y: ev.y, r: m.r, life: ev.dur, max: ev.dur, col: '#ffe08a', col2: '#fff2c0' });
        } else {
          run.shots.push({ x: from.x, y: from.y, tx: ev.x, ty: ev.y, t: 0, dur: ev.dur, arc: 280, wobble: 0, style: L.style || 'bubble', col: L.col || col, heavy: m.key !== 'light', side: 'you', seed: 0, size: L.size || 1.8 });
          run.fx.push({ kind: 'marker', x: ev.x, y: ev.y, r: m.r, life: ev.dur, max: ev.dur, col, col2: '#fff2c0' });
        }
        burst(from.x, from.y, L.col || col, m.key === 'light' ? 5 : 10, 120, 'spark');
        break;
      }
      case 'strike': {
        const heavy = m.key !== 'light';
        switch (m.kind) {
          case 'ring': ring(u.x, u.y, m.r * 1.15, col); ring(u.x, u.y, m.r * 0.7, '#ffffff'); burst(u.x, u.y, col, 20, 260, 'spark'); burst(u.x, u.y, '#c8b8a0', 10, 140, 'smoke'); break;
          case 'slam': ring(ev.x, ev.y, m.r * 1.2, '#ffe9a0'); ring(ev.x, ev.y, m.r * 0.7, col); burst(ev.x, ev.y, '#a87a48', 18, 260, 'chip'); burst(ev.x, ev.y, '#c8b8a0', 14, 160, 'smoke'); break;
          case 'pounce': ring(ev.x, ev.y, m.r * 1.15, col); ring(ev.x, ev.y, m.r * 0.6, '#ffd8a8'); burst(ev.x, ev.y, '#c8b8a0', 16, 200, 'smoke'); burst(ev.x, ev.y, col, 14, 260, 'spark'); burst(ev.x, ev.y, '#ffb05a', 8, 180, 'star'); break;
          case 'sweep': case 'cone': if (giantKey(u) === 'elyrion') { elyLash(u, m, ev); break; } run.fx.push({ kind: 'garc', x: u.x, y: u.y, r: u.r + m.reach, a: Math.atan2(ev.dir.y, ev.dir.x), spread: m.arc / 2, life: 0.4, max: 0.4, col: m.kind === 'cone' ? '#ffffff' : col, rainbow: giantKey(u) === 'prismarch' }); break;
          case 'beam': run.shots.push({ x: u.x, y: u.y - u.r * 1.8, tx: ev.x, ty: ev.y, t: 0, dur: 0.5, arc: 0, wobble: 0, style: 'beam', col: '#fff2b0', heavy: true, side: 'you', seed: 0, size: 3 }); burst(ev.x, ev.y, '#ffe04a', 16, 240, 'star'); break;
          case 'heal': ring(u.x, u.y, m.r, '#9affb0'); for (const o of ev.targets || []) burst(o.x, o.y - o.r, '#9affb0', 5, 90, 'star'); break;
          case 'cross': elyCross(u, m, ev); break;
          case 'nova': elyNova(u, m, ev); break;
          case 'volley': ring(u.x, u.y - u.r * 1.2, u.r * 1.4, '#ff4a4a'); burst(u.x, u.y - u.r * 2.3, '#ff4a4a', 12, 220, 'spark'); break;
          case 'melee': case 'gulp': if (heavy && ev.targets && ev.targets[0]) ring(ev.targets[0].x, ev.targets[0].y, ev.targets[0].r * 2, col); break;
          default: break;
        }
        if (heavy && m.kind !== 'throw' && m.kind !== 'barrage' && m.kind !== 'lob' && m.kind !== 'meteor') {
          bigText(u.x, u.y - u.r * 2.6, `${m.name}!`, col, 1);
          run.shake = Math.max(run.shake, m.kind === 'nova' ? 18 : m.kind === 'slam' || m.kind === 'ring' || m.kind === 'pounce' ? 12 : 6);
          if (typeof BATTLE_SFX !== 'undefined') { if (m.kind === 'slam' || m.kind === 'ring' || m.kind === 'pounce' || m.kind === 'nova') BATTLE_SFX.play('explosion'); else BATTLE_SFX.hit(u, true); }
        }
        break;
      }
      case 'gulped': bigText(u.x, u.y - u.r * 2.6, 'Gulp!', '#b08aff', 1.2); if (ev.target) burst(ev.target.x, ev.target.y - ev.target.r, '#8a5aff', 14, 160, 'wisp'); break;
      case 'shell': bigText(u.x, u.y - u.r * 2.6, 'Shell up!', '#bfffe8', 1.1); ring(u.x, u.y, u.r * 1.8, '#bfffe8'); break;
      default: break;
    }
  }

  function drawBeast(ctx, u, t) {
    if ((D.T(u.kind) || {}).giant && typeof GIANT_ART !== 'undefined') { drawGiant(ctx, u, t); return; }
    const sk = evolvedOwned(u.kind) ? u.kind + '*' : u.kind;
    const img = run.sprites[sk];
    if (!img) return;
    const z = run.cam.zoom;
    const S = u.r * 3 * z;
    const mo = motionOf(u.kind);
    const st = beastStyle(u.kind);
    const walk = (run.walk.get(u.uid) || 0) * st.pace;
    let ox = 0, oy = 0, scx = 1, scy = 1, rot = 0, alpha = 1, under = 0;
    if (u.state === 'walk' && !(u._still > 0.2)) {
      const ph = walk * Math.PI * 2;
      const foot = Math.abs(Math.sin(ph));
      switch (st.walk) {
        case 'hop': {
          // A bound: crouch, stretch up into the air, squash on landing.
          const air = Math.abs(Math.sin(ph * 0.75));
          oy = -air * S * 0.2;
          scy = air > 0.2 ? 1 + air * 0.08 : 1 - (0.2 - air) * 0.6;
          scx = 2 - scy;
          if (air < 0.08 && !u._landed) { u._landed = true; burst(u.x, u.y, '#c8b8a0', 2, 40, 'smoke'); } else if (air > 0.3) u._landed = false;
          break;
        }
        case 'fly': {
          // Wings beating: quick lifts on each downstroke, a squash and stretch with it.
          const flap = Math.sin(t * 11 + u.uid);
          oy = -S * 0.16 + flap * S * 0.035 + Math.sin(t * 1.7 + u.uid) * S * 0.03;
          scy = 1 + flap * 0.05; scx = 1 - flap * 0.03;
          rot = Math.sin(t * 1.3 + u.uid) * 0.06;
          break;
        }
        case 'float':
          oy = -S * 0.1 + Math.sin(t * 2.2 + u.uid) * S * 0.05;
          rot = Math.sin(t * 1.4 + u.uid) * 0.09;
          if (Math.random() < 0.06) burst(u.x + (Math.random() - 0.5) * u.r, u.y - u.r * 0.6, colourOf(u), 1, 25, 'spark');
          break;
        case 'swim':
          // Undulating through the air as if through water, a bubble now and then.
          ox = Math.sin(ph * 1.2) * S * 0.07;
          oy = -S * 0.07 + Math.sin(t * 2.6 + u.uid) * S * 0.03;
          rot = Math.cos(ph * 1.2) * 0.14;
          if (Math.random() < 0.04) burst(u.x, u.y - u.r * 0.8, '#bfe8ff', 1, 30, 'spark');
          break;
        case 'trot':
          // Quick light steps, up on its toes, a bounce in each.
          oy = -foot * S * 0.07; scy = 1 + foot * 0.04; rot = Math.sin(ph) * 0.05;
          break;
        case 'waddle':
          // Heavy, rocking side to side, squashing down with a thud at each step.
          oy = -foot * S * 0.025; rot = Math.sin(ph) * 0.13; scy = 1 - (1 - foot) * 0.06; scx = 2 - scy;
          if (foot < 0.06 && !u._landed) { u._landed = true; burst(u.x + Math.sin(ph) * u.r * 0.5, u.y, '#b8a890', 2, 35, 'smoke'); } else if (foot > 0.3) u._landed = false;
          break;
        default: // stride: a firm step with a nod
          oy = -foot * S * 0.05; rot = Math.sin(ph) * 0.06; scy = 1 + Math.cos(ph * 2) * 0.025;
      }
    } else {
      oy = Math.sin(t * 2.4 + u.uid) * S * 0.015;
      if (mo === 'fly' || mo === 'float' || mo === 'swim') oy -= S * 0.1;
    }
    const ph = swingPhase(u);
    const heavyNow = ph >= 0 && (ph < 0.45 ? nextIsHeavy(u) : u.lastHeavy);
    const hv = heavyNow ? 1.5 : 1;
    const tgt = u.target;
    let nx = 0, ny = -1;
    if (tgt) { const d = Math.hypot(tgt.x - u.x, tgt.y - u.y) || 1; nx = (tgt.x - u.x) / d; ny = (tgt.y - u.y) / d; }
    const dirx = nx < 0 ? -1 : 1;
    const wind = ph >= 0 && ph < 0.45 ? ph / 0.45 : 0;
    const p = ph >= 0.45 ? (ph - 0.45) / 0.55 : -1;
    const hit = p < 0 ? 0 : Math.sin(Math.min(1, p / 0.7) * Math.PI);
    if (ph >= 0 && !shoots(u)) {
      switch (st.atk) {
        case 'flurry': {
          // Three quick strikes in the time of one.
          if (p < 0) { scx *= 1 + wind * 0.06; scy *= 1 - wind * 0.06; }
          else { const jab = Math.abs(Math.sin(Math.min(1, p / 0.8) * Math.PI * 3)); ox += nx * jab * S * 0.2 * hv; oy += ny * jab * S * 0.2 * hv; rot += dirx * jab * 0.1; scx *= 1 + jab * 0.06; }
          break;
        }
        case 'chomp': {
          // Two bites: squash down onto it, open up, squash again.
          if (p < 0) { scy *= 1 + wind * 0.1; scx *= 1 - wind * 0.05; ox -= nx * wind * S * 0.04; }
          else { const b = Math.abs(Math.sin(Math.min(1, p / 0.8) * Math.PI * 2)); ox += nx * b * S * 0.15 * hv; oy += ny * b * S * 0.15 * hv; scy *= 1 - b * 0.16 * hv; scx *= 1 + b * 0.1 * hv; }
          break;
        }
        case 'stomp': {
          // Up on its back legs, then down hard: a ring of dust.
          if (p < 0) { oy -= wind * S * 0.14 * hv; scy *= 1 + wind * 0.1; rot -= dirx * wind * 0.12; }
          else { const k = p < 0.2 ? 1 - p / 0.2 : 0; oy -= k * S * 0.14 * hv; const sq = p < 0.5 ? Math.sin((p / 0.5) * Math.PI) : 0; scy *= 1 - sq * 0.15; scx *= 1 + sq * 0.12; if (p > 0.15 && !u._stomped) { u._stomped = true; ring(u.x, u.y, u.r * (heavyNow ? 3.2 : 2.2), '#d8c8a8'); } }
          if (p < 0) u._stomped = false;
          break;
        }
        case 'twirl': {
          // A spin into it, trailing sparkles.
          if (p < 0) { oy -= wind * S * 0.08; rot -= dirx * wind * 0.3; }
          else { rot += dirx * Math.min(1, p / 0.7) * Math.PI * 2; ox += nx * hit * S * 0.22 * hv; oy += ny * hit * S * 0.22 * hv; if (Math.random() < 0.5) burst(u.x, u.y - u.r * 0.6, colourOf(u), 1, 60, 'spark'); }
          break;
        }
        case 'slam':
          if (p < 0) { oy -= wind * S * 0.2 * hv; scy *= 1 + wind * 0.08; scx *= 1 - wind * 0.04; }
          else { const k = p < 0.25 ? 1 - p / 0.25 : 0; oy -= k * S * 0.2 * hv; const sq = p < 0.5 ? Math.sin((p / 0.5) * Math.PI) : 0; scy *= 1 - sq * 0.18 * hv; scx *= 1 + sq * 0.16 * hv; ox += nx * sq * S * 0.05; }
          break;
        case 'pounce':
          if (p < 0) { scy *= 1 - wind * 0.1; scx *= 1 + wind * 0.08; oy += wind * S * 0.03; }
          else { ox += nx * hit * S * 0.3 * hv; oy += ny * hit * S * 0.3 * hv - hit * S * 0.18; rot += dirx * hit * 0.25; scy *= 1 + hit * 0.06; }
          break;
        case 'ram':
          if (p < 0) { ox -= nx * wind * S * 0.08; oy -= ny * wind * S * 0.08; rot -= dirx * wind * 0.16; }
          else { ox += nx * hit * S * 0.22 * hv; oy += ny * hit * S * 0.22 * hv; rot += dirx * hit * 0.12; scx *= 1 + hit * 0.1; scy *= 1 - hit * 0.08; }
          break;
        case 'swoop':
          if (p < 0) { oy -= wind * S * 0.18; rot -= dirx * wind * 0.12; }
          else { ox += nx * hit * S * 0.28 * hv; oy += ny * hit * S * 0.28 * hv + hit * S * 0.06; rot += dirx * hit * 0.45; }
          break;
        default: // roll
          if (p < 0) { ox -= nx * wind * S * 0.06; scx *= 1 + wind * 0.06; }
          else { ox += nx * hit * S * 0.24 * hv; oy += ny * hit * S * 0.24 * hv; rot += dirx * (heavyNow ? p * Math.PI * 2 : hit * 0.5); }
      }
    } else if (ph >= 0) {
      if (st.ranged === 'channel') {
        // Up over a glowing ring as the shot gathers, held there as it goes, then down.
        const k = p < 0 ? wind : p < 0.5 ? 1 : 1 - (p - 0.5) / 0.5;
        oy -= k * S * 0.12; under = k; rot += Math.sin(t * 9) * 0.04 * k;
        if (p >= 0 && p < 0.3) { scx *= 1 + (1 - p / 0.3) * 0.08; scy *= 1 - (1 - p / 0.3) * 0.05; }
      } else {
        // Spit: rise as the shot gathers, then a kick back from the target.
        if (p < 0) { oy -= wind * S * 0.06; scx *= 1 + wind * 0.05 * hv; scy *= 1 + wind * 0.05 * hv; }
        else { const k = p < 0.4 ? 1 - p / 0.4 : 0; ox -= nx * k * S * 0.08 * hv; oy -= ny * k * S * 0.08 * hv; scx *= 1 + k * 0.08; scy *= 1 - k * 0.06; }
      }
    }
    if (u.state === 'dying') {
      const d = Math.min(1, u.dyingT / BE.DYING);
      alpha = 1 - d; rot = d * 2.4; scx = scy = 1 - d * 0.6; oy -= d * S * 0.2;
    }
    if (u.state === 'capture') oy -= Math.abs(Math.sin(t * 9)) * S * 0.05;
    const x = sx(u.x), y = sy(u.y);
    // Ground shadow, smaller the higher it is.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    const fl = Math.max(0.45, 1 + oy / S * 1.6) * (mo === 'fly' || mo === 'float' ? 0.85 : 1);
    ctx.beginPath(); ctx.ellipse(x + ox, y, S * 0.3 * fl, S * 0.09 * fl, 0, 0, Math.PI * 2); ctx.fill();
    // The channelling ring under a long-range beast.
    if (under > 0) {
      ctx.save();
      ctx.globalAlpha = 0.75 * under;
      ctx.strokeStyle = colourOf(u); ctx.lineWidth = Math.max(1.5, 3 * z);
      ctx.beginPath(); ctx.ellipse(x, y, S * 0.36, S * 0.11, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = Math.max(1, 1.5 * z);
      ctx.beginPath(); ctx.ellipse(x, y, S * 0.24, S * 0.075, 0, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 5; i++) { const a = t * 3 + (i * Math.PI * 2) / 5; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * S * 0.3, y + Math.sin(a) * S * 0.09, Math.max(1, 2 * z), 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    // A heavy blow, or a shot, gathering: a glow in the beast's colour.
    if (ph >= 0 && ph < 0.6 && (heavyNow || shoots(u))) {
      const k = ph < 0.45 ? ph / 0.45 : 1;
      ctx.globalAlpha = (heavyNow ? 0.55 : 0.35) * k;
      const gs = S * (heavyNow ? 1.7 : 1.2);
      ctx.drawImage(ENEMY_ART.glowSprite(colourOf(u)), x + ox - gs / 2, y + oy - S * 0.45 - gs / 2, gs, gs);
      ctx.globalAlpha = 1;
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x + ox, y + oy);
    ctx.rotate(rot);
    ctx.scale(scx * (tgt && dirx < 0 ? -1 : 1), scy);
    // A legend's picture stands on a line higher up its picture than a beast's does.
    const foot = D.LEGENDS[u.kind] ? 0.81 : 0.92;
    ctx.drawImage(img, -S / 2, -S * foot, S, S);
    if (u._hurt > 0 && run.whites[sk]) { ctx.globalAlpha = alpha * u._hurt * 0.75; ctx.drawImage(run.whites[sk], -S / 2, -S * foot, S, S); }
    ctx.restore();
  }

  function drawFoe(ctx, u, t) {
    const z = run.cam.zoom;
    const e = D.ENEMIES[u.kind];
    if ((u.trait === 'snipe' || u.aimLine) && u.state === 'fight' && u.target && u.target.state !== 'dying') {
      const k = 1 - Math.max(0, Math.min(1, u.swing)), tx = sx(u.target.x), ty = sy(u.target.y - u.target.r * 0.7);
      ctx.globalAlpha = 0.35 + 0.6 * k; ctx.strokeStyle = '#ff3c3c'; ctx.lineWidth = Math.max(1.6, (2 + 2.5 * k) * z);
      ctx.beginPath(); ctx.moveTo(sx(u.x), sy(u.y - u.r * 1.2)); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.fillStyle = '#ff5c5c'; ctx.beginPath(); ctx.arc(tx, ty, Math.max(2.5, 5 * z * (0.6 + k)), 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (u.trait === 'regen' && u.state !== 'dying' && u.hp < u.maxHp && run.battle.time - u.lastHurt > 2 && Math.random() < 0.06) burst(u.x + (Math.random() - 0.5) * u.r, u.y - u.r * 1.4, '#7af0a0', 1, 50, 'star');
    if (u.burrowed) {
      // A mound of earth on the move, with a spray of dirt.
      const x = sx(u.x), y = sy(u.y), R = u.r * z;
      ctx.fillStyle = '#5a4430'; ctx.beginPath(); ctx.ellipse(x, y, R * 1.1, R * 0.5, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7a5e40'; ctx.beginPath(); ctx.ellipse(x, y - R * 0.12, R * 0.8, R * 0.32, 0, Math.PI, Math.PI * 2); ctx.fill();
      if (Math.random() < 0.15) burst(u.x, u.y, '#8a6a48', 1, 50, 'smoke');
      return;
    }
    const ghost = u.cloakUntil > run.battle.time;
    if (ghost) ctx.globalAlpha = 0.22 + 0.08 * Math.sin(t * 9);
    const ph = swingPhase(u);
    const heavyNow = ph >= 0 && (ph < 0.45 ? nextIsHeavy(u) : u.lastHeavy);
    const pose = {
      t: t + u.uid * 0.37, walk: (run.walk.get(u.uid) || 0) % 1, walkRaw: run.walk.get(u.uid) || 0, atk: ph, heavy: heavyNow,
      hurt: u._hurt || 0, dying: u.state === 'dying' ? Math.min(1, u.dyingT / BE.DYING) : 0,
      capture: u.state === 'capture', seed: u.uid, ranged: shoots(u),
      mut: u.mutant || u.hatchAt || u.xeno || u.w10 || u.dojo ? MUTANTS.pose(run.battle, u) : null, mem: u._art || (u._art = {}),
    };
    if (pose.mut) pose.mut.moving = u.state === 'walk' && !(u._still > 0.2);
    ctx.save();
    ctx.translate(sx(u.x), sy(u.y));
    // Drawn to fill its footprint (battle_data.js enemyRadius), an elite a size up.
    const px = (90 * z * D.enemySize(u.kind) * (u.elite ? 1.15 : 1) * (u.champ ? 1.45 : 1) * (u.drawK || 1)) / (e.look.size || 1);
    if (u.champ && u.state !== 'dying') {
      // A champion: a red-gold glow and a pulsing ring on the ground round it.
      ctx.globalAlpha = 0.5 + 0.15 * Math.sin(t * 4 + u.uid); ctx.drawImage(ENEMY_ART.glowSprite('#ff6a3c'), -u.r * z * 1.8, -u.r * z * 2.9, u.r * z * 3.6, u.r * z * 3.6);
      const k = (t * 0.8 + u.uid * 0.13) % 1;
      ctx.globalAlpha = 0.85 * (1 - k); ctx.strokeStyle = '#ffb03c'; ctx.lineWidth = Math.max(1.5, 3 * z);
      ctx.beginPath(); ctx.ellipse(0, 0, u.r * z * (0.9 + k * 0.7), u.r * z * (0.3 + k * 0.22), 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (u.enraged && u.state !== 'dying') { ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 8 + u.uid); ctx.drawImage(ENEMY_ART.glowSprite('#ff2a2a'), -u.r * z * 1.9, -u.r * z * 3.2, u.r * z * 3.8, u.r * z * 3.8); ctx.globalAlpha = 1; }
    if (u.boss && !u.mutant) { ctx.globalAlpha = 0.25; ctx.drawImage(ENEMY_ART.glowSprite('#ff3c3c'), -u.r * z * 2.2, -u.r * z * 3.4, u.r * z * 4.4, u.r * z * 4.4); ctx.globalAlpha = 1; }
    if (u.elite && u.state !== 'dying') {
      ctx.globalAlpha = 0.32 + 0.1 * Math.sin(t * 5 + u.uid); ctx.drawImage(ENEMY_ART.glowSprite('#ffd43b'), -u.r * z * 1.9, -u.r * z * 3.3, u.r * z * 3.8, u.r * z * 3.8); ctx.globalAlpha = 1;
    }
    // Something big shakes the ground a little as it walks.
    if ((u.boss || e.look.build === 'heavy') && u.state === 'walk' && Math.abs(Math.sin((pose.walk) * Math.PI * 2)) > 0.97) burst(u.x + (Math.random() - 0.5) * u.r, u.y, '#a89880', 1, 40, 'smoke');
    ENEMY_ART.draw(ctx, u.kind, pose, px);
    ctx.restore();
    if (ghost) ctx.globalAlpha = 1;
  }

  function drawFx(ctx, z) {
    for (const p of run.fx) {
      const a = Math.max(0, p.life / p.max);
      if (p.kind === 'ring') {
        ctx.globalAlpha = a; ctx.strokeStyle = p.col; ctx.lineWidth = Math.max(1.5, 5 * z * a);
        ctx.beginPath(); ctx.ellipse(sx(p.x), sy(p.y), p.r * z * (1 - a * 0.7), p.r * z * (1 - a * 0.7) * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (p.kind === 'garc') {
        // (1.7: a giant's sweep or cone: an arc of light swept out in front of it, fading.)
        const X = sx(p.x), Y = sy(p.y), R = p.r * z * (1.05 - a * 0.25);
        ctx.globalAlpha = a * 0.5; ctx.fillStyle = p.col;
        if (p.rainbow) { const gr = ctx.createRadialGradient(X, Y, R * 0.2, X, Y, R); ['#ff5a5a', '#ffe04a', '#6ae06a', '#5ab0ff', '#b07aff'].forEach((c, i) => gr.addColorStop(0.2 + i * 0.2, c)); ctx.fillStyle = gr; }
        ctx.beginPath(); ctx.moveTo(X, Y); ctx.arc(X, Y, R, p.a - p.spread, p.a + p.spread); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, 6 * z * a);
        ctx.beginPath(); ctx.arc(X, Y, R, p.a - p.spread, p.a + p.spread); ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'ely_lash') {
        // (1.7, Elyrion's aurora lash: three bands of aurora swept round it, ahead and out to both sides.)
        const X = sx(p.x), Y = sy(p.y), k = 1 - a, sweep = Math.min(1, k / (p.whirl ? 0.6 : 0.4));
        let a0 = p.a - p.spread, a1 = a0 + p.spread * 2 * sweep;
        if (p.rev) { a1 = p.a + p.spread; a0 = a1 - p.spread * 2 * sweep; }
        if (p.whirl) { const turn = elyEase(Math.min(1, k / 0.6)) * Math.PI * 2; a0 = p.a + turn - Math.PI * 1.2 * Math.min(1, k / 0.25); a1 = p.a + turn; }
        ctx.lineCap = 'round';
        [['#6affb0', 0.62], ['#3ad8ff', 0.8], ['#9a7aff', 0.97]].forEach(([c, f], i) => {
          const R = p.r * z * f * (0.92 + 0.08 * k);
          ctx.globalAlpha = a * 0.5; ctx.strokeStyle = c; ctx.lineWidth = Math.max(3, (18 - i * 4) * z);
          ctx.beginPath(); ctx.arc(X, Y, R, a0, a1); ctx.stroke();
          ctx.globalAlpha = a * 0.9; ctx.strokeStyle = '#f4fffc'; ctx.lineWidth = Math.max(1, 3 * z); ctx.stroke();
          const hx = X + Math.cos(p.rev ? a0 : a1) * R, hy = Y + Math.sin(p.rev ? a0 : a1) * R;
          ctx.globalAlpha = a * 0.8; ctx.drawImage(ENEMY_ART.glowSprite(c), hx - 26 * z, hy - 26 * z, 52 * z, 52 * z);
        });
        ctx.globalAlpha = 1;
      } else if (p.kind === 'ely_comet') {
        // (Its comet crown: a red comet arcing down from its crown onto its mark, a tail behind it.)
        const k = 1 - a, mx = (p.x + p.tx) / 2, my = Math.min(p.y, p.ty) - 320;
        const pos = (q) => { const i = 1 - q; return { x: i * i * p.x + 2 * i * q * mx + q * q * p.tx, y: i * i * p.y + 2 * i * q * my + q * q * p.ty }; };
        for (let j = 10; j >= 1; j--) { const c = pos(Math.max(0, k - j * 0.035)); ctx.globalAlpha = (1 - j / 11) * 0.8; ctx.fillStyle = j < 3 ? '#ffd08a' : p.col; ctx.beginPath(); ctx.arc(sx(c.x), sy(c.y), Math.max(1, (10 - j * 0.8) * z), 0, Math.PI * 2); ctx.fill(); }
        const c = pos(k);
        ctx.globalAlpha = 0.85; ctx.drawImage(ENEMY_ART.glowSprite(p.col), sx(c.x) - 34 * z, sy(c.y) - 34 * z, 68 * z, 68 * z);
        ctx.globalAlpha = 1; ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.arc(sx(c.x), sy(c.y), Math.max(1.5, 6 * z), 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'ely_star') {
        // (A star falling out of the sky after Transcendence, its tail streaming behind it.)
        const k = elyEase(1 - a), x = p.x + (p.tx - p.x) * k, y = p.y + (p.ty - p.y) * k, dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy) || 1;
        const tl = 260 * z, X = sx(x), Y = sy(y), tx = X - (dx / d) * tl, ty = Y - (dy / d) * tl;
        const gr = ctx.createLinearGradient(X, Y, tx, ty); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, p.col); gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.lineCap = 'round'; ctx.globalAlpha = 0.9; ctx.strokeStyle = gr; ctx.lineWidth = Math.max(2, 9 * z); ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.globalAlpha = 0.9; ctx.drawImage(ENEMY_ART.glowSprite(p.col), X - 40 * z, Y - 40 * z, 80 * z, 80 * z);
        ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(X, Y, Math.max(2, 7 * z), 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'ely_cross') {
        // (Its aurora cross: four beams at once, white at the heart and aurora along their length.)
        const X = sx(p.x), Y = sy(p.y), k = 1 - a, L = p.len * z * Math.min(1, k / 0.15), W = p.w * z * (0.6 + 0.4 * a);
        const cols = ['#ff5a6a', '#ffd84a', '#6affb0', '#9a7aff'], turn = (p.turn || 0) * elyEase(Math.min(1, k / 0.65));
        ctx.lineCap = 'round';
        // (A fading fan of colour where each beam has already swept.)
        if (p.turn) for (let i = 0; i < 4; i++) { const an = p.a + (i * Math.PI) / 2; ctx.globalAlpha = a * 0.22; ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.moveTo(X, Y); ctx.arc(X, Y, L, an, an + turn); ctx.closePath(); ctx.fill(); }
        for (let i = 0; i < 4; i++) {
          const an = p.a + (i * Math.PI) / 2 + turn, ca = Math.cos(an), sa = Math.sin(an), ex = X + ca * L, ey = Y + sa * L;
          const gr = ctx.createLinearGradient(X, Y, ex, ey); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, cols[i]); gr.addColorStop(1, 'rgba(120,110,255,0.15)');
          ctx.globalAlpha = a * 0.55; ctx.strokeStyle = gr; ctx.lineWidth = W * 2; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(ex, ey); ctx.stroke();
          ctx.globalAlpha = a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, W * 0.35); ctx.stroke();
          for (let j = 0; j < 4; j++) { const q = (j / 4 + k * 1.5) % 1, px = X + ca * L * q, py = Y + sa * L * q; ctx.globalAlpha = a * 0.7; ctx.strokeStyle = j % 2 ? '#ffffff' : cols[i]; ctx.lineWidth = Math.max(1.5, 3 * z); ctx.beginPath(); ctx.moveTo(px - sa * W * 1.1, py + ca * W * 1.1); ctx.lineTo(px + sa * W * 1.1, py - ca * W * 1.1); ctx.stroke(); }
        }
        ctx.globalAlpha = a; ctx.drawImage(ENEMY_ART.glowSprite('#eafff6'), X - 130 * z, Y - 130 * z, 260 * z, 260 * z);
        ctx.globalAlpha = 1;
      } else if (p.kind === 'ely_nova') {
        // (Transcendence: a flash, rings of aurora racing out and shooting stars of every colour, red comets among them.)
        const X = sx(p.x), Y = sy(p.y), k = 1 - a, R = p.r * z;
        if (k < 0.25) { ctx.globalAlpha = (1 - k / 0.25) * 0.75; ctx.fillStyle = '#f4fffc'; ctx.beginPath(); ctx.ellipse(X, Y, R * (0.3 + k * 2.8), R * (0.3 + k * 2.8) * 0.5, 0, 0, Math.PI * 2); ctx.fill(); }
        ['#6affb0', '#3ad8ff', '#9a7aff', '#ff4a6a'].forEach((c, i) => { const q = Math.min(1, k * 1.6 - i * 0.12); if (q <= 0) return; ctx.globalAlpha = a * (1 - q * 0.5); ctx.strokeStyle = c; ctx.lineWidth = Math.max(2, (14 - i * 2) * z * (1 - q * 0.6)); ctx.beginPath(); ctx.ellipse(X, Y, R * q, R * q * 0.5, 0, 0, Math.PI * 2); ctx.stroke(); });
        ctx.lineCap = 'round';
        for (let i = 0; i < 16; i++) {
          const an = p.seed + i * ((Math.PI * 2) / 16), q = Math.min(1, k * 1.4), d0 = R * q * 0.4, d1 = R * q * 1.05, col = i % 4 === 0 ? '#ff3a3a' : ['#ffe08a', '#8affd0', '#7ad8ff', '#c8a8ff'][i % 4];
          const x0 = X + Math.cos(an) * d0, y0 = Y + Math.sin(an) * d0 * 0.5 - R * 0.15 * Math.sin(q * Math.PI), x1 = X + Math.cos(an) * d1, y1 = Y + Math.sin(an) * d1 * 0.5;
          const gr = ctx.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, col);
          ctx.globalAlpha = a; ctx.strokeStyle = gr; ctx.lineWidth = Math.max(1.5, 4 * z); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x1, y1, Math.max(1.5, 4 * z), 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (p.kind === 'marker') {
        const k = 1 - a, X = sx(p.x), Y = sy(p.y), R = p.r * z;
        ctx.globalAlpha = 0.18 + 0.32 * k; ctx.fillStyle = p.col || '#ff3c3c';
        ctx.beginPath(); ctx.ellipse(X, Y, R * k, R * k * 0.45, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.65 + 0.3 * Math.sin(k * 30); ctx.strokeStyle = p.col2 || '#ff5c5c'; ctx.lineWidth = Math.max(1.5, 3 * z);
        ctx.setLineDash([8 * z, 6 * z]); ctx.beginPath(); ctx.ellipse(X, Y, R, R * 0.45, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      } else if (p.kind === 'text') {
        ctx.globalAlpha = Math.min(1, a * 1.5);
        const fs = Math.max(p.big ? 19 : 12, 26 * z * (p.big ? 1.5 : 1.2));
        ctx.font = `800 ${fs}px Fredoka, sans-serif`; ctx.textAlign = 'center';
        ctx.lineWidth = fs * 0.2; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
        ctx.strokeText(p.s, sx(p.x), sy(p.y)); ctx.fillStyle = p.col; ctx.fillText(p.s, sx(p.x), sy(p.y));
      } else if (p.kind === 'slash') {
        // A crescent cut across the target.
        const k = 1 - a;
        ctx.globalAlpha = a; ctx.strokeStyle = p.col; ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(2, 7 * z * a);
        ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), p.r * z, p.a - 1.1 + k * 0.6, p.a + 0.2 + k * 1.2); ctx.stroke();
      } else if (p.kind === 'claw') {
        ctx.globalAlpha = a; ctx.strokeStyle = p.col; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.5, 4 * z * a);
        for (let i = -1; i <= 1; i++) { const x = sx(p.x) + i * p.r * z * 0.35; ctx.beginPath(); ctx.moveTo(x - p.r * z * 0.4, sy(p.y) - p.r * z * 0.6); ctx.lineTo(x + p.r * z * 0.3, sy(p.y) + p.r * z * 0.6); ctx.stroke(); }
      } else if (p.kind === 'fly') {
        const k = 1 - a;
        const x = sx(p.x + (p.tx - p.x) * k), y = sy(p.y + (p.ty - p.y) * k) - Math.sin(k * Math.PI) * 40 * z;
        ctx.globalAlpha = 1; ctx.fillStyle = '#ffd84a'; ctx.strokeStyle = '#a8761a'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(x, y, Math.max(2.5, 7 * z), Math.max(2, 5 * z), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.globalAlpha = p.kind === 'smoke' ? a * 0.5 : p.kind === 'wisp' ? a * 0.7 : a;
        ctx.fillStyle = p.col;
        const r = Math.max(1, p.size * z * (p.kind === 'smoke' ? 1 + (1 - a) : 1));
        ctx.beginPath();
        if (p.kind === 'star') { const x = sx(p.x), y = sy(p.y); for (let i = 0; i < 5; i++) { const ang = i * 1.2566 - Math.PI / 2; ctx.lineTo(x + Math.cos(ang) * r * 1.6, y + Math.sin(ang) * r * 1.6); ctx.lineTo(x + Math.cos(ang + 0.628) * r * 0.6, y + Math.sin(ang + 0.628) * r * 0.6); } ctx.closePath(); }
        else if (p.kind === 'coin') ctx.ellipse(sx(p.x), sy(p.y), r, r * 0.7, 0, 0, Math.PI * 2);
        else if (p.kind === 'drop') ctx.ellipse(sx(p.x), sy(p.y), r * 0.7, r, Math.atan2(p.vy, p.vx) + Math.PI / 2, 0, Math.PI * 2);
        else if (p.kind === 'chip') { const x = sx(p.x), y = sy(p.y); const ang = p.rot + p.life * 8; for (let i = 0; i < 4; i++) ctx.lineTo(x + Math.cos(ang + i * 1.57) * r, y + Math.sin(ang + i * 1.57) * r * 0.8); ctx.closePath(); }
        else ctx.arc(sx(p.x), sy(p.y), r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ the HUD
  // (1.7, Sam 7 Dec: lag. The HUD wrote the clock, the star line and every card's timer each frame,
  // which makes a phone lay the bars out again sixty times a second; now only what has changed.)
  const put = (node, key, v, how = 'textContent') => { if (!node || node['_' + key] === v) return; node['_' + key] = v; if (how === 'html') node.innerHTML = v; else if (how === 'text') node.textContent = v; else node.style.setProperty(how, v); };
  function hud() {
    const b = run.battle;
    const time = b.result ? b.endAt : b.time;
    const H = run.hudEls || (run.hudEls = { clock: run.screen.querySelector('#bt-clock'), star: run.screen.querySelector('#bt-star'), count: run.screen.querySelector('#bt-count'), tip: run.screen.querySelector('#bt-tip'), fill: run.screen.querySelector('#bt-mana-fill'), mana: run.screen.querySelector('#bt-mana-n') });
    const under = time <= b.level.starTime;
    // The clock is battle time: at 2× it runs twice as fast, and says so.
    put(H.clock, 'v', `${fmt(time)}${run.speed > 1 ? ' <small>2×</small>' : ''}`, 'html');
    // (A Challenge Dojo level's star is a rule of its own, not a time: dojo.js.)
    if (b.level.dojo) put(H.star, 'v', `<span class="bt-dojostar">★</span> <span class="bt-dim">${b.level.starText}</span>`, 'html');
    else put(H.star, 'v', `<span class="${under ? 'bt-gold' : 'bt-dim'}">★ under ${fmt(b.level.starTime)}</span>`, 'html');
    put(H.count, 'v', `${b.yours.length}/${b.cap} on the field${b.cap > b.maxYours ? ' · home guard' : ''}`, 'text');
    const now = performance.now();
    H.tip.classList.toggle('on', now < run.tipUntil || now < run.toastUntil);
    // Mana: the bar, with a mark every ten.
    put(H.fill, 'w', `${((b.mana / b.manaMax) * 100).toFixed(1)}%`, 'width');
    put(H.mana, 'v', `💧 ${Math.floor(b.mana)}/${b.manaMax}`, 'text');
    run.cardEls.forEach((btn, i) => {
      const c = b.cards[i];
      const left = Math.max(0, c.ready - b.time);
      const frac = left / c.cooldown;
      put(btn, 'cd', `${(frac * 360).toFixed(0)}deg`, '--cd');
      put(btn._cdn || (btn._cdn = btn.querySelector('.bt-cd-n')), 'v', left > 0 ? String(Math.ceil(left)) : '', 'text');
      btn.classList.toggle('ready', left <= 0 && b.mana >= c.cost && b.yours.length < b.cap && !b.result && run.countdown <= 0);
      btn.classList.toggle('poor', b.mana < c.cost);
      btn.classList.toggle('full', b.yours.length >= b.cap);
      // An evolved card whose beast is out with its special unused: the card names the special.
      btn.classList.toggle('special', b.canSpecial(i) && run.countdown <= 0);
      // (World 8: deafened by a sonic attack, no special for a while.)
      btn.classList.toggle('silenced', c.silencedUntil > b.time);
    });
    if (b.mut) bossBars(b);
  }

  // ------------------------------------------------------------------ pause, finish, results
  function pause(on) {
    if (!run) return;
    run.paused = on;
    if (!on) return;
    const m = el(`<div class="bt-modal"><div class="bt-panel"><h2>Paused</h2>
      <button class="bt-go" data-a="resume">Keep fighting</button>
      <button class="bt-btn" data-a="quit">Retreat (counts as a loss)</button></div></div>`);
    run.screen.appendChild(m);
    m.querySelector('[data-a=resume]').addEventListener('click', () => { click(); m.remove(); run.paused = false; run.last = performance.now(); });
    m.querySelector('[data-a=quit]').addEventListener('click', () => { click(); m.remove(); run.paused = false; run.retreated = true; run.battle.finish('lost'); });
  }

  function seenNow(id) {
    const b = B();
    if (b.seen[id]) return;
    b.seen[id] = Date.now();
    run.newFoes = (run.newFoes || 0) + 1;
    (run.newFoeIds = run.newFoeIds || []).push(id);
    const e = D.ENEMIES[id];
    text(500, 260, `New foe: ${e.name}`, '#9ae6ff');
  }

  function finish() {
    if (!run) return;
    const r = run;
    const b = B();
    const battle = r.battle;
    const level = r.level;
    const won = battle.result === 'won';
    const time = battle.endAt || battle.time;
    const first = won && !cleared(level.id);
    // (A Challenge Dojo level has a star of its own: dojo.js starMet.)
    const starNow = won && (level.dojo ? DOJO.starMet(level, battle) : time <= level.starTime);
    const newStar = starNow && !b.stars[level.id];
    const rewards = [];
    const perksBefore = D.PERKS.filter((p) => p.unlock(totals())).map((p) => p.id);
    if (won) {
      b.best[level.id] = Math.min(b.best[level.id] || Infinity, Math.round(time));
      if (starNow) b.stars[level.id] = true;
      if (starNow && typeof LIMITED !== 'undefined') LIMITED.noteStar(level.id);
      if (level.world >= 7 && !level.dojo && !battle.cards.some((c) => (BEAST_TEMPLATES[c.id] || {}).comet)) (b.noComet || (b.noComet = {}))[level.id] = true;
      // (1.7: for Worlds 10 and 11's achievements: won with no giant in the six, and with three.)
      const giantsIn = battle.cards.filter((c) => (BEAST_TEMPLATES[c.id] || {}).giant).length;
      if (level.world >= 10 && !level.dojo && !giantsIn) (b.noGiant || (b.noGiant = {}))[level.id] = true;
      if (level.world >= 10 && !level.dojo && giantsIn >= 3) (b.threeGiants || (b.threeGiants = {}))[level.world] = true;
      if (level.boss) b.bosses[level.id] = true;
      const full = battle.piles.you >= battle.pileMax.you;
      if (full && level.n >= 5) b.flawless = (b.flawless || 0) + 1;
      if (full && level.world === 9) b.xenoFlawless = true;
      // (1.7, Sam 7 Dec: only from level 11 on, the second half; a new key, so a win kept on an early level does not count.)
      if (full && level.world >= 10 && !level.dojo && level.n >= 11) (b.flawlessLate || (b.flawlessLate = {}))[level.world] = true;
      if (full && level.world >= 10 && !level.dojo && level.n === (D.WORLDS[level.world - 1] || {}).levels) (b.flawlessLast || (b.flawlessLast = {}))[level.world] = true;
      // (1.7: Challenge Dojo 1's feats, for its achievements: level 3 with the coin pile untouched, level 13
      // with no beast lost, and levels 16 to 20 with no comet beast, giant or Starborn.)
      if (level.dojo) {
        const F = b.dojoFeats || (b.dojoFeats = {});
        if (level.n === 3 && full) F.untouched3 = true;
        if (level.n === 13 && !battle.dojoLost) F.noLoss13 = true;
        if (level.n >= 16 && !battle.cards.some((c) => { const t = BEAST_TEMPLATES[c.id] || {}; return t.comet || t.giant || t.starborn; })) (F.old || (F.old = {}))[level.n] = true;
      }
      if (!b.fastest || time < b.fastest) b.fastest = Math.round(time);
      if (level.n >= 10 && time < 40) b.blitz = true;
      // The perks' challenges (battle_data.js PERKS).
      const pw = b.perkWon || (b.perkWon = {});
      const elements = new Set(battle.cards.map((c) => (D.T(c.id) || {}).element));
      if (level.n >= 5 && battle.cards.length >= 3 && elements.size === 1) pw.fury = true;
      if (level.n >= 10 && battle.cards.length <= 3 && deckMax(level) === 6) pw.rally = true;
      if (level.boss && full) pw.fortify = true;
      if (level.n >= 10 && !battle.manaFilled) pw.wellspring = true;
      if (level.n >= 10 && battle.deployed <= 12) pw.deep_pool = true;
      if (level.boss && battle.maxTierUsed <= 8) b.underdog = true;
      if (level.n >= 5 && battle.maxTierUsed <= 3) b.lowTierWin = true;
      if (level.dojo) {
        // (What it pays grows with you: minutes of your income, crates up to the tier your furthest world gives.)
        const far = Math.max(1, ...D.WORLDS.filter((x) => !x.dojo && cleared(`${x.id}-1`)).map((x) => x.id));
        for (const rw of DOJO.rewards(level, first, newStar)) grant({ ...rw, cap: D.BOSS_CRATE_CAP[far] || 15, shards: cometReached() ? rw.shards : 0 }, rewards, '', level);
      } else if (first) {
        const cps = typeof calculateTotalCps === 'function' ? calculateTotalCps() : 0;
        const ess = Math.max(150 * level.n * level.world * level.world, cps * 60 * D.clearMinutes(level.world, level.n));
        grant({ essence: ess, premium: level.boss ? 1 : 0, cap: D.BOSS_CRATE_CAP[level.world], shards: level.world === 7 ? 20 + 5 * level.n : level.world === 8 ? 40 + 8 * level.n : level.world === 9 ? 70 + 12 * level.n : level.world === 10 ? 100 + 15 * level.n : level.world === 11 ? 130 + 18 * level.n : 0 }, rewards, '', level);
      }
      if (newStar && level.world >= 7 && !level.dojo) grant({ shards: level.world >= 11 ? 260 : level.world >= 10 ? 220 : level.world >= 9 ? 160 : level.world === 8 ? 100 : 60 }, rewards, '', level);
      if (newStar && !level.dojo) {
        const s = totals().stars;
        while (Math.floor(s / 5) > (b.starGifts || 0)) { b.starGifts = (b.starGifts || 0) + 1; grant({ spins: 1 }, rewards, '5 stars', level); }
        const w = D.WORLDS[level.world - 1];
        let all = true;
        for (let n = 1; n <= w.levels; n++) if (!b.stars[`${w.id}-${n}`]) { all = false; break; }
        if (all && !b.chests[w.id]) { b.chests[w.id] = true; grant({ chest: w }, rewards, '', level); }
      }
    }
    // Achievements first (the last of them gives a legend), then any legends now earned.
    const ach = checkAchievements(level);
    checkCometAch();
    const legends = checkLegends();
    const newPerks = D.PERKS.filter((p) => p.unlock(totals()) && !perksBefore.includes(p.id));
    if (legends.length && typeof renderBeastopedia === 'function') { try { renderBeastopedia(); } catch (e) { console.error(e); } }
    saveGame();
    if (typeof updateHUD === 'function') updateHUD();
    if (typeof BATTLE_SFX !== 'undefined') BATTLE_SFX.sting(won, D.WORLDS[level.world - 1].system);
    const w = D.WORLDS[level.world - 1];
    const next = level.n < w.levels ? level.n + 1 : null;
    const m = el(`<div class="bt-modal"><div class="bt-panel ${won ? 'won' : 'lost'}">
      <h2>${won ? 'Victory!' : r.retreated ? 'Retreated' : 'Defeat'}</h2>
      ${first && level.dojo && level.n === w.levels ? `<div class="bt-finale">You have won every challenge of ${w.title}, ${w.name}!</div>` : ''}
      ${first && !level.dojo && level.n === w.levels && (level.world === 3 || level.world === 6 || level.world >= 7) ? `<div class="bt-finale">${level.world === 3 ? 'You have beaten every world of the Prime solar system!' : level.world === 6 ? 'You have beaten every world of the Low Gravity solar system!' : level.world === 11 ? 'You have brought down Odin and Valhalla itself. The Nine Realms bow to your beasts.' : level.world === 10 ? 'You have brought down the Shogun and his citadel. The Celestial Shogunate bows to your beasts.' : level.world === 9 ? 'You have beaten the Overmind and the Xeno Dominion. Nothing under any star is stronger than your beasts.' : level.world === 8 ? 'You have beaten the World-Eater and the Apex Mutants!' : 'You have beaten the Universal Mutants! Worlds 8 and 9 are open.'}</div>` : ''}
      <div class="bt-result-star ${starNow ? 'on' : ''}">★</div>
      <div class="bt-dim">${won ? `Won in ${fmt(time)}` : battle.piles.you <= 0 ? 'They took your coin pile.' : 'You retreated.'} · ${level.dojo ? `star: ${level.starText.replace(/\.$/, '').toLowerCase()}` : `star under ${fmt(level.starTime)}`}${starNow ? (newStar ? ': earned!' : '') : ''}</div>
      ${legends.map((id) => `<div class="bt-legend-new"><img data-legend="${id}" alt=""><div><small>New Folded Legend</small><b>${D.LEGENDS[id].name}, ${D.LEGENDS[id].title}</b><span>Tier ${D.LEGENDS[id].tier} ${RARITIES[D.LEGENDS[id].rarity].name}</span></div></div>`).join('')}
      ${rewards.length ? `<div class="bt-rewards"><div class="bt-rw-head">${won ? 'Level rewards' : 'Rewards'}</div>${rewards.map((x) => `<div>${x}</div>`).join('')}</div>` : ''}
      ${ach.length ? `<div class="bt-rewards ach">${ach.map((a) => `<div><b>🏆 ${a.name}</b>${a.notes.length ? `<span>${a.notes.join(' · ')}</span>` : ''}</div>`).join('')}</div>` : ''}
      ${newPerks.length ? `<div class="bt-rewards perk">${newPerks.map((p) => `<div><b>${perkIcon(p.id)} New perk: ${p.name}</b><span>${PERK_LOOK[p.id].short}. Choose it on a level's screen.</span></div>`).join('')}</div>` : ''}
      ${r.newFoeIds && r.newFoeIds.length ? `<div class="bt-dim">New in the Foe Wiki: ${r.newFoeIds.map((id) => D.ENEMIES[id].name).join(', ')}.</div>` : ''}
      <div class="bt-row">
        <button class="bt-btn" data-a="map">Levels</button>
        <button class="bt-btn" data-a="retry">${won ? 'Play again' : 'Try again'}</button>
        ${won && next ? `<button class="bt-go" data-a="next">Next level</button>` : ''}
      </div></div></div>`);
    r.screen.appendChild(m);
    m.querySelectorAll('img[data-legend]').forEach((img) => LEGEND_ART.picture(img.dataset.legend, 160).then((u) => { img.src = u; }));
    if (legends.length && typeof audio !== 'undefined' && audio && audio.playUnlock) setTimeout(() => audio.playUnlock(D.LEGENDS[legends[0]].rarity), 900);
    const leave = () => {
      window.removeEventListener('resize', resize);
      if (typeof BATTLE_SFX !== 'undefined') BATTLE_SFX.leave();
      r.screen.remove();
      document.body.classList.remove('bt-in-battle');
      run = null;
      if (r.onDone) r.onDone();
    };
    // Levels: back to the world's level grid (the level's own screen closes too).
    m.querySelector('[data-a=map]').addEventListener('click', () => { click(); leave(); const top = sheets[sheets.length - 1]; if (top && sheets.length > 1) top.close(); });
    m.querySelector('[data-a=retry]').addEventListener('click', () => { click(); const deck = r.battle.cards.map((c) => c.id); leave(); start(level, deck, r.onDone, r.battle.cards[0] && r.battle.cards[0].sync); });
    const nb = m.querySelector('[data-a=next]');
    if (nb) nb.addEventListener('click', () => { click(); leave(); const top = sheets[sheets.length - 1]; if (top) top.close(); openLevel(w, next, r.onDone); });
  }

  /** Essence for a crate the meadow had no room for (Sam, 18 Nov): a little, scaled to the level. */
  function crateEssence(level) {
    const n = level ? level.n : 1, w = level ? level.world : 1;
    const cps = typeof calculateTotalCps === 'function' ? calculateTotalCps() : 0;
    return Math.round(Math.max(60 * n * w * w, cps * 20 * (1 + w / 3)));
  }
  /** Room for one more crate in the meadow (it holds five at most, and none while you are in the Hub). */
  const crateRoom = () => !state.inBeastHub && typeof cratesOnField === 'function' && typeof MAX_FIELD_CRATES !== 'undefined' && cratesOnField() < MAX_FIELD_CRATES;

  /** Pay out a reward and note it for the results. */
  /** 1.7 (Sam, 5 Dec): whether a boost reward is a hatch boost now (you are playing the comet or the Land of the Giants). */
  const hatchLiftNow = () => typeof grantHatchLift === 'function' && typeof isEggSys === 'function' && isEggSys(state.currentSolarSystem);
  function grant(rw, notes, why = '', level = null) {
    if (rw.essence) { state.essence += rw.essence; notes.push(`+${formatNumber(rw.essence)} essence`); }
    // 1.5: hours of your income at once, and an essence boost for a while.
    if (rw.income) { const cps = typeof calculateTotalCps === 'function' ? calculateTotalCps() : 0; const ess = Math.max(1e6, cps * 60 * rw.income); state.essence += ess; notes.push(`+${formatNumber(ess)} essence (${rw.income >= 60 ? `${rw.income / 60} hours` : `${rw.income} minutes`} of your income)`); }
    if (rw.boost && hatchLiftNow()) {
      const mins = Math.max(60, rw.boost.minutes), L = HATCH_LIFTS[grantHatchLift(null, mins)];
      notes.push(`${L.icon} ${L.name} for ${mins === 60 ? 'an hour' : `${Math.round(mins / 60)} hours`}, so ${L.text}`);
    } else if (rw.boost) {
      const now = Date.now(), live = (state.rewardBoostUntil || 0) > now;
      state.rewardBoostMult = Math.max(live ? state.rewardBoostMult || 1 : 1, rw.boost.mult);
      state.rewardBoostUntil = Math.max(now, state.rewardBoostUntil || 0) + rw.boost.minutes * 60000;
      notes.push(`Essence x${rw.boost.mult} for ${rw.boost.minutes >= 60 ? `${rw.boost.minutes / 60} hour${rw.boost.minutes > 60 ? 's' : ''}` : `${rw.boost.minutes} minutes`}`);
    }
    if (rw.crates) {
      let dropped = 0, paid = 0;
      for (let i = 0; i < rw.crates; i++) { if (crateRoom()) { spawnCrateOnField(); dropped++; } else paid++; }
      if (dropped) notes.push(`${dropped} crate${dropped > 1 ? 's' : ''} dropped in your meadow`);
      if (paid) { const ess = paid * crateEssence(level); state.essence += ess; notes.push(`+${formatNumber(ess)} essence (no room in the meadow for ${paid} crate${paid > 1 ? 's' : ''})`); }
    }
    if (rw.premium) {
      // A premium crate won in battle may hold a beast up to its cap: Tier 15 for the early ones.
      // (1.5.2: every won crate waits in the battle queue, so premiumCratesCount holds bought ones only.)
      const cap = rw.cap || 20;
      for (let i = 0; i < rw.premium; i++) B().crates.push(cap);
      if (typeof updatePremiumCratesDisplay === 'function') updatePremiumCratesDisplay();
      notes.push(`+${rw.premium} premium crate${rw.premium > 1 ? 's' : ''}${cap < 20 ? ` (up to Tier ${cap})` : ''}, in your spawner bar`);
    }
    if (rw.spins) { B().freeSpins = (B().freeSpins || 0) + rw.spins; if (typeof updateDailySpinHUD === 'function') updateDailySpinHUD(); notes.push(`+${rw.spins} free spin${rw.spins > 1 ? 's' : ''}${why ? ` (${why})` : ''}`); }
    if (rw.legend) notes.push(`The ${D.LEGENDS[rw.legend].name.replace(/^The /, '')} joins you`);
    // (1.6: a Starborn beast, won only by World 9's hardest feats: starborn.js.)
    if (rw.starborn && typeof STARBORN !== 'undefined') { STARBORN.grant(rw.starborn); notes.push(`${BEAST_TEMPLATES[rw.starborn].name} joins you to battle with`); }
    if (rw.eggs) { state.cometEggBank = (state.cometEggBank || 0) + rw.eggs; notes.push(`+${rw.eggs} comet egg${rw.eggs > 1 ? 's' : ''} (${typeof COMET !== 'undefined' && COMET.inComet() ? 'falling now' : 'waiting on the comet'})`); }
    if (rw.comet && typeof deliverCometBeast === 'function' && BEAST_TEMPLATES[rw.comet]) { const t = BEAST_TEMPLATES[rw.comet]; const at = deliverCometBeast(rw.comet); notes.push(`${t.name}, Tier ${t.tier} ${typeof COMET !== 'undefined' ? COMET.STAGE_WORD[t.comet.stage].toLowerCase() : ''}, joins you to battle with${at ? ` and ${at}` : ''}`); }
    // 1.7: giant eggs (they wait in the Land of the Giants), a giant from the eggs, a titan.
    if (rw.geggs) { state.giantEggBank = (state.giantEggBank || 0) + rw.geggs; notes.push(`+${rw.geggs} giant egg${rw.geggs > 1 ? 's' : ''} (${state.currentSolarSystem === 'giants' && !state.inBeastHub ? 'falling now' : 'waiting in the Land of the Giants'})`); }
    if (rw.giant && BEAST_TEMPLATES[rw.giant] && typeof deliverCometBeast === 'function') { const t = BEAST_TEMPLATES[rw.giant]; const at = deliverCometBeast(rw.giant); notes.push(`${t.name}, a Tier ${t.tier} ${RARITIES[t.rarity].name} giant, joins you to battle with${at ? ` and ${at}` : ''}`); }
    if (rw.titan && typeof GIANTS !== 'undefined' && GIANTS.TITANS[rw.titan]) { GIANTS.grantTitan(rw.titan); notes.push(`${GIANTS.TITANS[rw.titan].name}, a titan, joins you to battle with`); }
    // (1.7, Sam 8 Dec: the Unparalleled Beast, won by the hardest achievement of all: unparalleled.js.)
    if (rw.unparalleled && typeof UNPARALLELED !== 'undefined') { UNPARALLELED.grant(); notes.push(`${UNPARALLELED.DATA.title}, the Unparalleled Beast, joins you to battle with in every world`); }
    // (1.7: a beast of the old tales, won in Challenge Dojo 1: tales.js.)
    if (rw.tale && typeof TALES !== 'undefined' && TALES.BY_ID[rw.tale]) { TALES.grant(rw.tale); notes.push(`${TALES.BY_ID[rw.tale].name} joins you to battle with in the Mutant Worlds and the Dojos`); }
    // 1.5: comet shards (they buy comet eggs on the comet).
    if (rw.shards) { state.cometShards = (state.cometShards || 0) + rw.shards; notes.push(`+${formatNumber(rw.shards)} comet shards`); }
    if (rw.chest && rw.chest.chest.premium) {
      // (1.6.2: World 7's, a premium crate in the spawner bar that hatches high on the comet.)
      const p = rw.chest.chest.premium;
      B().crates.push({ cap: p.cap, cometMin: p.cometMin });
      if (typeof updatePremiumCratesDisplay === 'function') updatePremiumCratesDisplay();
      notes.push(`World chest: a premium crate, in your spawner bar. Opened on the comet, it hatches a comet beast of Tier ${p.cometMin} or higher`);
    } else if (rw.chest && rw.chest.chest.comet && typeof deliverCometBeast === 'function') {
      const id = rw.chest.chest.comet;
      const at = deliverCometBeast(id);
      notes.push(`World chest: ${BEAST_TEMPLATES[id].name} (Tier ${BEAST_TEMPLATES[id].tier} ${RARITIES[BEAST_TEMPLATES[id].rarity].name}), yours to battle with${at ? `, ${at}` : ''}`);
    } else if (rw.chest) {
      const w = rw.chest;
      const pool = Object.keys(BEAST_TEMPLATES).filter((id) => D.canBattle(id) && D.systemOf(id) === w.system && BEAST_TEMPLATES[id].tier >= w.chest.tier && RANK.indexOf(BEAST_TEMPLATES[id].rarity) >= RANK.indexOf(w.chest.rarity));
      const id = pool[Math.floor(Math.random() * pool.length)];
      if (id) {
        if (state.currentSolarSystem === w.system && !state.inBeastHub) { const p = WORLD.viewPct(45, 50); spawnBeastOnField(id, p.x, p.y, false, false); }
        checkDiscovery(id);
        notes.push(`World chest: ${BEAST_TEMPLATES[id].name} (Tier ${BEAST_TEMPLATES[id].tier} ${RARITIES[BEAST_TEMPLATES[id].rarity].name})`);
      }
    }
  }

  /**
   * 1.7: Worlds 10 and 11's achievements (Sam, 4 Dec: rewards of giants, shards, eggs and premium
   * crates; the hardest in the game are each world's last boss beaten with no giant in your six).
   * Kept with the comet's (b.cach) and shown on the Battle tab under their worlds.
   */
  const SIEGE_ACH = [
    { id: 'w10_first', group: 'w10', name: 'Through the Outer Gate', desc: 'Win a level of World 10.', count: (c) => [c.siege(10).clears, 1], reward: { shards: 2000, geggs: 2 } },
    { id: 'w10_10', group: 'w10', name: 'Ten Gates Fallen', desc: 'Win 10 levels of World 10.', count: (c) => [c.siege(10).clears, 10], reward: { premium: 3, eggs: 3 } },
    { id: 'w10_flawless', group: 'w10', name: 'Not a Coin Taken', desc: 'Win a level of World 10 from level 11 on with every one of your coins still there.', count: (c) => [c.siege(10).flawless, 1], reward: { giant: 'drumgut_10', shards: 3000 } },
    { id: 'w10_bosses', group: 'w10', name: 'Lords of the Shogunate', desc: 'Beat every lord of World 10.', count: (c) => [c.siege(10).bosses, c.siege(10).bossLevels], reward: { titan: 'lotus_colossus' } },
    { id: 'w10_stars', group: 'w10', name: 'Every Star of the Shogunate', desc: 'Earn every star in World 10.', count: (c) => [c.siege(10).stars, 20], reward: { titan: 'rhino_bulwark', premium: 5 } },
    { id: 'w10_clear', group: 'w10', name: 'The Star Shogun Falls', desc: 'Beat Hoshikage, the Star Shogun (World 10, level 20).', count: (c) => [c.siege(10).cleared, 1], reward: { titan: 'daidara' } },
    { id: 'w10_nogiant', group: 'w10', hardest: true, name: 'The Hardest Siege', desc: 'Beat Hoshikage, the Star Shogun (World 10, level 20) with no giant in your six. One of the two hardest feats in the game.', count: (c) => [c.siege(10).noGiant, 1], reward: { giant: 'starweaver_20', premium: 10, shards: 25000 } },
    { id: 'w11_first', group: 'w11', name: 'Over the Rainbow Bridge', desc: 'Win a level of World 11.', count: (c) => [c.siege(11).clears, 1], reward: { shards: 3000, geggs: 3 } },
    { id: 'w11_10', group: 'w11', name: 'Ten Halls Burning', desc: 'Win 10 levels of World 11.', count: (c) => [c.siege(11).clears, 10], reward: { giant: 'rimewraith_18', premium: 3 } },
    { id: 'w11_flawless', group: 'w11', name: 'Unbroken Shieldwall', desc: 'Win a level of World 11 from level 11 on with every one of your coins still there.', count: (c) => [c.siege(11).flawless, 1], reward: { giant: 'dusk_courser_10', premium: 2 } },
    { id: 'w11_three', group: 'w11', name: 'Three Giants Abreast', desc: 'Win a level of World 11 with three giants in your six.', count: (c) => [c.siege(11).threeGiants, 1], reward: { geggs: 6, premium: 4 } },
    { id: 'w11_bosses', group: 'w11', name: 'Twilight of the Gods', desc: 'Beat every god of World 11.', count: (c) => [c.siege(11).bosses, c.siege(11).bossLevels], reward: { titan: 'mantis_reaver' } },
    { id: 'w11_stars', group: 'w11', name: 'Every Star of the Nine Realms', desc: 'Earn every star in World 11.', count: (c) => [c.siege(11).stars, 20], reward: { titan: 'cobra_matriarch', premium: 5 } },
    { id: 'w11_clear', group: 'w11', name: 'The Allfather Falls', desc: 'Beat Odin (World 11, level 20).', count: (c) => [c.siege(11).cleared, 1], reward: { titan: 'harpy_sovereign' } },
    { id: 'w11_odin_flawless', group: 'w11', name: 'Not One Coin for the Allfather', desc: 'Beat Odin (World 11, level 20) with every one of your coins still there.', count: (c) => [c.siege(11).bossFlawless, 1], reward: { titan: 'silverback' } },
    { id: 'w11_nogiant', group: 'w11', hardest: true, name: 'Ragnarök Without Giants', desc: 'Beat Odin (World 11, level 20) with no giant in your six. One of the two hardest feats in the game.', count: (c) => [c.siege(11).noGiant, 1], reward: { giant: 'cairn_colossus_20', premium: 12, shards: 40000 } },
  ];
  // 1.7 (Sam, 5 Dec): collecting beasts. The first five count the Beastopedia's top line (every section);
  // the last counts every beast apart from the giants and the limited beasts, and gives a giant.
  const COLLECT_ACH = [
    { id: 'col_25', group: 'collect', name: 'First Pages', desc: 'Discover 25 beasts in the Beastopedia.', count: (c) => [c.collection.found, 25], reward: { crates: 6, premium: 1 } },
    { id: 'col_50', group: 'collect', name: 'A Growing Menagerie', desc: 'Discover 50 beasts in the Beastopedia.', count: (c) => [c.collection.found, 50], reward: { crates: 10, premium: 2 } },
    { id: 'col_100', group: 'collect', name: 'The Hundred-Beast Bestiary', desc: 'Discover 100 beasts in the Beastopedia.', count: (c) => [c.collection.found, 100], reward: { premium: 3, eggs: 3 } },
    { id: 'col_150', group: 'collect', name: 'Keeper of Many Kinds', desc: 'Discover 150 beasts in the Beastopedia.', count: (c) => [c.collection.found, 150], reward: { premium: 4, eggs: 5, shards: 5000 } },
    { id: 'col_175', group: 'collect', name: 'Nearly Every Page', desc: 'Discover 175 beasts in the Beastopedia.', count: (c) => [c.collection.found, 175], reward: { premium: 5, geggs: 4, shards: 10000 } },
    { id: 'col_core', group: 'collect', hardest: true, name: 'The Whole Beastopedia', desc: 'Discover every beast in the Beastopedia apart from the giants and the limited beasts. That means both solar systems, the relics, the Starborn, all fifteen comet species and every Folded Legend.', count: (c) => [c.collection.core.found, c.collection.core.total], reward: { giant: 'prismarch_20', premium: 8, shards: 25000 } },
    // (1.7, Sam 8 Dec: the hardest achievement in the game, in a colour of its own. Every other beast there
    // is, counting all four stages of every comet species and every giant species, and every titan. The
    // limited beasts are left out, as their events cannot be won again.)
    { id: 'col_transcendent', group: 'collect', transcendent: true, name: 'Beyond Every Page', desc: 'Collect every other beast in the game. That means both solar systems, the relics, the Starborn, every Folded Legend and every titan, and all four stages of every comet species and of every giant species.', count: (c) => [c.unparalleled.found, c.unparalleled.total], reward: { unparalleled: 'elyrion' } },
  ];
  // 1.7 (Sam, 8 Dec): Challenge Dojo 1's achievements, five of which bring a beast of the old tales
  // (tales.js). Counted against all twenty levels, however many are built.
  const DOJO_N = 20;
  const DOJO_ACH = [
    { id: 'dojo_first', group: 'dojo', name: 'Dojo Student', desc: 'Clear level 1 of Challenge Dojo 1.', count: (c) => [c.dojo.cleared(1), 1], reward: { crates: 6, premium: 1 } },
    { id: 'dojo_5', group: 'dojo', name: 'Into the Wild Wood', desc: 'Clear level 5 of Challenge Dojo 1.', count: (c) => [c.dojo.cleared(5), 1], reward: { tale: 'woodwose' } },
    { id: 'dojo_sharp', group: 'dojo', name: 'Sharp Eyes', desc: 'Beat level 3 of Challenge Dojo 1 with your coin pile untouched.', count: (c) => [c.dojo.feats.untouched3 ? 1 : 0, 1], reward: { tale: 'sagittary' } },
    { id: 'dojo_10', group: 'dojo', name: 'Halfway Across', desc: 'Clear level 10 of Challenge Dojo 1.', count: (c) => [c.dojo.cleared(10), 1], reward: { tale: 'black_shuck' } },
    { id: 'dojo_floods', group: 'dojo', name: 'Between the Floods', desc: 'Beat level 13 of Challenge Dojo 1 without losing a beast.', count: (c) => [c.dojo.feats.noLoss13 ? 1 : 0, 1], reward: { tale: 'cockatrice' } },
    { id: 'dojo_15', group: 'dojo', name: 'The Song Across the Water', desc: 'Clear level 15 of Challenge Dojo 1.', count: (c) => [c.dojo.cleared(15), 1], reward: { tale: 'zennor_mermaid' } },
    { id: 'dojo_all', group: 'dojo', name: 'Master of the Island Sea', desc: 'Clear all 20 levels of Challenge Dojo 1.', count: (c) => [c.dojo.clears, DOJO_N], reward: { tale: 'green_knight' } },
    { id: 'dojo_old', group: 'dojo', name: 'The Old Ways in the Dojo', desc: 'Clear each of levels 16 to 20 of Challenge Dojo 1 with no comet beast, giant or Starborn.', count: (c) => [c.dojo.old, 5], reward: { premium: 5, shards: 10000 } },
    { id: 'dojo_stars', group: 'dojo', hardest: true, name: 'Every Star in the Island Sea', desc: 'Earn every star in Challenge Dojo 1.', count: (c) => [c.dojo.stars, DOJO_N], reward: { tale: 'wild_huntsman' } },
  ];
  /** Every achievement kept in b.cach: the comet's, the Land of the Giants', Worlds 10 and 11's, the collection's and the Dojo's. */
  const extraAch = () => [...(typeof COMET !== 'undefined' ? COMET.ACH : []), ...(typeof GIANT_LAND !== 'undefined' ? GIANT_LAND.ACH : []), ...SIEGE_ACH, ...COLLECT_ACH, ...(typeof DOJO !== 'undefined' && DOJO ? DOJO_ACH : [])];
  /** 1.5: the comet's achievements (comet.js COMET.ACH): what they count, from saved totals. */
  function cometTotals() {
    const b = B(), cs = state.cometStats || {};
    const ids = state.unlockedBeasts.filter((id) => (BEAST_TEMPLATES[id] || {}).comet);
    const cp = state.currentSolarSystem === 'comet' ? state.prestigeLevel || 0 : (state.cometSystem || {}).prestigeLevel || 0;
    const stars = (w) => Object.keys(b.stars).filter((k) => k.startsWith(w + '-')).length;
    return {
      reached: state.cometUnlocked || state.currentSolarSystem === 'comet' ? 1 : 0, fusions: cs.fusions || 0, shardsMade: cs.shardsMade || 0, cosmicFused: cs.cosmicFused || 0,
      bestTier: cs.bestGrown || 0, species: new Set(ids.map((id) => BEAST_TEMPLATES[id].comet.species)).size,
      prestige: cp, w7stars: stars(7), w8stars: stars(8), noComet: b.noComet || {},
      collection: typeof beastCollection === 'function' ? beastCollection() : { found: 0, total: 1, core: { found: 0, total: 1 } },
      unparalleled: typeof UNPARALLELED !== 'undefined' ? UNPARALLELED.progress() : { found: 0, total: 1 },
      // 1.7: Challenge Dojo 1 (world 12): levels cleared, stars, and its feats.
      dojo: (() => {
        const key = (n) => `12-${n}`, ns = Array.from({ length: DOJO_N }, (_, i) => i + 1), F = b.dojoFeats || {};
        return { cleared: (n) => (b.best[key(n)] ? 1 : 0), clears: ns.filter((n) => b.best[key(n)]).length, stars: ns.filter((n) => b.stars[key(n)]).length, feats: F, old: ns.filter((n) => n >= 16 && (F.old || {})[n]).length };
      })(),
      // 1.7: the Land of the Giants, counted as the comet is.
      giant: (() => {
        const gs = state.giantStats || {};
        const gids = state.unlockedBeasts.filter((id) => { const t = BEAST_TEMPLATES[id]; return t && t.giant && t.giant.species && t.system === 'giants'; });
        return { reached: state.giantIntroSeen || state.currentSolarSystem === 'giants' ? 1 : 0, fusions: gs.fusions || 0, cosmicFused: gs.cosmicFused || 0, bestTier: gs.bestGrown || 0,
          species: new Set(gids.map((id) => BEAST_TEMPLATES[id].giant.species)).size, prestige: state.currentSolarSystem === 'giants' ? state.prestigeLevel || 0 : (state.giantsSystem || {}).prestigeLevel || 0 };
      })(),
      // 1.7: a siege world's wins, stars, lords, coins kept, and its last level won with no giant.
      siege: (w) => {
        const world = D.WORLDS[w - 1], n = world ? world.levels : 20;
        const bossAt = world ? Array.from({ length: n }, (_, i) => i + 1).filter((k) => { try { const L = D.level(w, k); return !!(L.boss || (L.bossIds && L.bossIds.length)); } catch (e) { return false; } }) : [];
        return { clears: Object.keys(b.best).filter((k) => k.startsWith(w + '-')).length, stars: stars(w), bosses: bossAt.filter((k) => b.best[`${w}-${k}`]).length, bossLevels: Math.max(1, bossAt.length),
          flawless: (b.flawlessLate || {})[w] ? 1 : 0, bossFlawless: (b.flawlessLast || {})[w] ? 1 : 0, cleared: b.best[`${w}-${n}`] ? 1 : 0, noGiant: (b.noGiant || {})[`${w}-${n}`] ? 1 : 0, threeGiants: (b.threeGiants || {})[w] ? 1 : 0 };
      },
    };
  }
  function checkCometAch() {
    if (typeof COMET === 'undefined') return;
    const done = B().cach || (B().cach = {});
    const c = cometTotals();
    let any = false;
    for (const a of extraAch()) {
      if (done[a.id]) continue;
      const [have, need] = a.count(c);
      if (have < need) continue;
      done[a.id] = Date.now(); any = true;
      const notes = [];
      grant(a.reward, notes, a.name);
      const pic = a.reward.comet ? COMET.svg(a.reward.comet) : (a.reward.giant || a.reward.titan || a.reward.unparalleled || a.reward.tale) && typeof GIANTS !== 'undefined' ? GIANTS.svg(a.reward.giant || a.reward.titan || a.reward.unparalleled || a.reward.tale) : '';
      if (typeof spawnToastNotification === 'function') spawnToastNotification('🏅 ' + a.name, notes.join('. '), pic);
    }
    if (any && typeof saveGame === 'function') saveGame();
  }
  function cometAchHtml(groups = [['The Comet', '☄', 'comet']]) {
    const done = B().cach || {};
    const c = cometTotals();
    let html = '';
    for (const [name, icon, group] of groups) {
      const list = extraAch().filter((a) => a.group === group);
      if (!list.length) continue;
      html += `<div class="bt-system">${name} <small>${list.filter((a) => done[a.id]).length}/${list.length}</small></div><div class="bt-achs">`;
      for (const a of list) {
        const got = !!done[a.id];
        const [have, need] = a.count(c);
        html += `<div class="bt-ach ${got ? 'done' : ''} ${a.hardest ? 'grand' : ''} ${a.transcendent ? 'transcendent' : ''}">
          <div class="bt-medal"><span>${icon}</span></div>
          <div class="bt-ach-body"><b>${a.name}</b><span>${a.desc}</span>
            ${got ? '<em class="bt-ach-got">Earned</em>' : `<div class="bt-bar"><i style="width:${Math.min(100, (have / need) * 100)}%"></i></div><em>${Math.min(have, need).toLocaleString()}/${need.toLocaleString()}</em>`}</div>
          <div class="bt-ach-rw">${rewardChips(a.reward, true)}</div>
        </div>`;
      }
      html += '</div>';
    }
    return html;
  }

  /** The merge achievements (relics.js): the counts they test. */
  function mergeTotals() {
    const s = state.mergeStats || {};
    const boss = ['shadow_fiend', 'shadow_fiend_evolved', 'void_parasite', 'void_parasite_evolved'];
    // (1.7: the two solar systems only, as "Every Beast" says; the giants' 320 tiers had crept in.)
    const all = Object.values(BEAST_TEMPLATES).filter((t) => ['prime', 'low_gravity'].includes(t.system || 'prime') && !t.relic && !boss.includes(t.id));
    return [
      { merges: s.merges || 0, mergesOf: s.mergesOf || {}, mutations: s.mutations || 0, cures: s.cures || 0, evolved: s.evolved || 0 },
      { discovered: all.filter((t) => state.unlockedBeasts.includes(t.id)).length, allBeasts: all.length, prestige: Math.max(state.prestigeLevel || 0, (state.primeSystem && state.primeSystem.prestigeLevel) || 0) },
    ];
  }
  /** A Relic for your meadow, evolved or not (and discovered). */
  function giveRelic(id, evolved, notes) {
    const t = BEAST_TEMPLATES[id];
    if (!t) return;
    if (evolved && !state.unlockedEvolved.includes(id)) state.unlockedEvolved.push(id);
    if (!state.inBeastHub && !document.body.classList.contains('bt-in-battle')) { const p = WORLD.viewPct(45, 48); spawnBeastOnField(id, p.x, p.y, !!evolved, false); }
    checkDiscovery(id);
    notes.push(`${t.name}${evolved ? ' (evolved)' : ''} joins your meadow`);
  }
  /** Merge achievements just earned: their rewards, and a toast for each. */
  function checkMergeAch() {
    if (typeof MERGE_ACH === 'undefined') return;
    const done = B().mach || (B().mach = {});
    const [s, x] = mergeTotals();
    for (const a of MERGE_ACH) {
      if (done[a.id]) continue;
      const [have, need] = a.count(s, x);
      if (have < need) continue;
      done[a.id] = true;
      const notes = [];
      if (a.reward.relic) giveRelic(a.reward.relic, a.reward.evolved, notes);
      grant(a.reward, notes, a.name);
      if (typeof spawnToastNotification === 'function') spawnToastNotification('🏅 ' + a.name, notes.join('. '), a.reward.relic ? getBeastSVG(a.reward.relic, !!a.reward.evolved) : '');
    }
    if (typeof saveGame === 'function') saveGame();
  }

  /** Achievements now earned, each with what it paid ({ name, notes }). */
  function checkAchievements(level = null) {
    const b = B();
    const got = [];
    // Twice round, so earning the last of the others earns the one for all of them.
    for (let pass = 0; pass < 2; pass++) {
      const t = totals();
      for (const a of D.ACHIEVEMENTS) {
        if (b.ach[a.id] || !a.test(t)) continue;
        b.ach[a.id] = Date.now();
        const notes = [];
        grant(a.reward, notes, '', level);
        got.push({ name: a.name, notes });
      }
    }
    return got;
  }
  /** Folded Legends whose challenges are now met join you (never from spins or crates). */
  function checkLegends() {
    const b = B();
    const t = totals();
    const got = [];
    for (const l of D.LEGEND_LIST) {
      if (b.legends[l.id] || !D.legendEarned(l.id, t)) continue;
      b.legends[l.id] = Date.now();
      got.push(l.id);
    }
    return got;
  }

  /** The rules, short. Shown once before the first battle, and from the tab. */
  const HOW = [
    'Tap your blue zone, then a card.',
    'Empty their coin pile before they empty yours.',
    'Win fast for a star.',
  ];
  /**
   * The battle rules, in Settings under Rules (Sam, 18 Nov: the rules were too much text on the
   * level screens): the basics, the rules some levels set, the kinds of level, themes and perks.
   */
  function renderRules() {
    const host = document.getElementById('content-settings');
    if (!host) return;
    let sec = document.getElementById('settings-rules');
    if (!sec) {
      sec = el('<div id="settings-rules"></div>');
      const danger = [...host.querySelectorAll('.shop-section-title')].find((e) => /Danger/.test(e.textContent));
      host.insertBefore(sec, danger || null);
    }
    const row = (icon, name, text) => `<div class="bt-rules-row"><span class="bt-rules-icon">${icon}</span><b>${name}</b><span>${text}</span></div>`;
    const R = D.RULES;
    const was = sec.querySelector('details.bt-rules-all');
    const open = was ? was.open : false;
    sec.innerHTML = `
      <details class="bt-rules-all" ${open ? 'open' : ''}><summary class="shop-section-title">Battle Rules <span class="bt-arrow">▸</span></summary>
      <div class="settings-group bt-rules">
        <div class="bt-rules-h">Basics</div>
        <ul>${HOW.map((s) => `<li>${s}</li>`).join('')}<li>Every beast costs mana. A Tier 1 costs 3, a Tier 10 costs 10 and a Tier 20 costs 17. You hold 50 and get 10 back every 5 seconds.</li><li>Cards also recharge one second per tier.</li><li>Ten of your beasts on the field at most, two more while an enemy takes your coins.</li></ul>
        <div class="bt-rules-h">How beasts fight</div>
        ${row(KIND.single[0], KIND.single[1], 'Hits one enemy up close')}
        ${row(KIND.area[0], KIND.area[1], 'Hits everything near its target, at half strength')}
        ${row(KIND.ranged[0], KIND.ranged[1], 'Shoots one enemy from afar (Range 3 and up)')}
        <div class="bt-rules-h">Evolved forms</div>
        <ul><li>An evolved beast in one of the three left slots of your six has its special.</li><li>Tap it on the field (a gold ring shows it is ready) for its special there, once a battle.</li><li>Drag slots to swap them.</li></ul>
        ${Object.values(D.ABILITIES).map((a) => row(a.icon, a.name, a.text)).join('')}
        <div class="bt-rules-h">Level rules</div>
        ${row(RULE_ICON.quick, R.quick.name, 'Low tiers only')}
        ${row(RULE_ICON.range, R.range.name, 'High Range only')}
        ${row(RULE_ICON.speed, R.speed.name, 'High Speed only')}
        ${row(RULE_ICON.tough, R.tough.name, 'High Health only')}
        ${row(RULE_ICON.rarity, R.rarity.name, R.rarity.short())}
        ${row(RULE_ICON.three, R.three.name, R.three.short())}
        ${row(RULE_ICON.few, R.few.name, R.few.short())}
        ${row(RULE_ICON.slow, R.slow.name, R.slow.short())}
        ${row(RULE_ICON.spring, R.spring.name, R.spring.short())}
        <div class="bt-rules-h">Levels</div>
        ${Object.entries(D.PATTERNS).map(([k, p]) => row(PATTERN_ICON[k] || '•', p.name, p.tip)).join('')}
        ${Object.values(D.THEMES).map((p) => row('✦', p.name, p.tip)).join('')}
        <div class="bt-rules-h">Enemy abilities</div>
        ${Object.values(D.TRAITS).map((a) => row(a.icon, a.name, a.text)).join('')}
        <div class="bt-rules-h">Perks</div>
        ${D.PERKS.map((p) => row(perkIcon(p.id), p.name, `${PERK_LOOK[p.id].short}. ${p.how} to unlock.`)).join('')}
        <div class="bt-rules-h">Sync down</div>
        <ul><li>When a quick cards or plain stock level leaves you too few beasts, Sync down lets yours battle as that level's tier and rarity.</li></ul>
      </div></details>`;
    // Each part folds too: its heading opens what is under it.
    const box = sec.querySelector('.bt-rules');
    const parts = [];
    let cur = null;
    for (const node of [...box.childNodes]) {
      if (node.nodeType === 1 && node.classList.contains('bt-rules-h')) { cur = document.createElement('details'); cur.className = 'bt-rules-part'; const s = document.createElement('summary'); s.textContent = node.textContent; cur.appendChild(s); parts.push(cur); node.remove(); continue; }
      if (cur) cur.appendChild(node); else node.remove();
    }
    parts.forEach((p) => box.appendChild(p));
  }
  /** The Rules in Settings, opened and scrolled to. */
  function showRules() {
    renderRules();
    const tab = document.getElementById('tab-settings');
    if (tab) tab.click();
    setTimeout(() => { const s = document.getElementById('settings-rules'); if (s) { const d = s.querySelector('details.bt-rules-all'); if (d) d.open = true; s.scrollIntoView({ block: 'start', behavior: 'smooth' }); } }, 120);
  }
  function openHow(then) {
    const m = el(`<div class="bt-modal"><div class="bt-panel bt-how"><h2>How to play</h2>
      <ul>${HOW.map((s) => `<li>${s}</li>`).join('')}</ul>
      <button class="bt-go" data-a="ok">Got it</button></div></div>`);
    document.body.appendChild(m);
    m.querySelector('[data-a=ok]').addEventListener('click', () => { click(); m.remove(); B().howSeen = true; if (then) then(); });
  }

  // ================================================================== wiki, achievements, legends
  function openWiki() {
    const sh = sheet('Foe Wiki', `${totals().seen} of ${D.ENEMY_LIST.length} met`);
    const b = B();
    let html = '';
    for (const w of D.WORLDS) {
      const list = D.ENEMY_LIST.filter((x) => x.world === w.id);
      html += `<div class="bt-system">${w.dojo ? `${w.title}: ${w.name}` : `World ${w.id}: ${w.name}`} <small>${list.filter((e) => b.seen[e.id]).length}/${list.length}</small></div><div class="bt-wiki">`;
      for (const e of list) {
        const seen = !!b.seen[e.id];
        html += `<button class="bt-wiki-cell ${seen ? '' : 'unseen'} ${e.role === 'boss' || e.role === 'mutant' ? 'boss' : ''}" data-id="${e.id}">${stillImg(e.id, 160, !seen)}<span>${seen ? e.name : '???'}</span></button>`;
      }
      html += '</div>';
    }
    sh.body.innerHTML = html;
    fillStills(sh.body);
    sh.body.querySelectorAll('.bt-wiki-cell').forEach((c) => c.addEventListener('click', () => {
      if (!b.seen[c.dataset.id]) { showWarning('Not met yet', 'Meet it in a battle first.'); return; }
      click();
      openFoe(c.dataset.id);
    }));
  }
  function openFoe(id) {
    const e = D.ENEMIES[id];
    const s = D.enemyStats(id, D.levelPoints(e.world, e.debut));
    const roles = { grunt: 'Foot soldier', tank: 'Tough', runner: 'Fast', ranged: 'Shoots from afar', caster: 'Magic from afar', brute: 'Hits hard', swarm: 'Comes in crowds', boss: 'Boss: hits three at once', mutant: 'Giant: many attacks of its own', tower: 'Tower: its defender strikes the beasts near it' };
    const kills = B().kills[id] || 0;
    const m = el(`<div class="bt-modal"><div class="bt-panel bt-foe-card">
      <img src="${ENEMY_ART.still(id, 240)}" alt="">
      <h2>${e.name}</h2>
      <div class="bt-diff">${dangerHtml(id)}</div>
      <div class="bt-dim">World ${e.world}: ${D.WORLDS[e.world - 1].name} · first seen at level ${e.debut} · ${roles[e.role]}</div>
      <div>${kindChip(D.enemyAttackKind(id))}${D.traitOf(id) ? ` <span class="bt-kindchip trait">${D.TRAITS[D.traitOf(id)].icon} ${D.TRAITS[D.traitOf(id)].name}</span>` : ''}</div>
      ${D.traitOf(id) ? `<div class="bt-dim">${D.TRAITS[D.traitOf(id)].text}</div>` : ''}
      ${typeof MUTANTS !== 'undefined' && MUTANTS.SIEGE && MUTANTS.SIEGE.RHYTHM_WORD[id] ? `<div class="bt-rhythm">⏱ Rhythm: ${MUTANTS.SIEGE.RHYTHM_WORD[id]}</div>` : ''}
      ${e.role === 'mutant' ? (() => { const n = MUTANTS.bossNotes(id), mv = [...new Set(MUTANTS.BOSSES[id].moves.map((x) => x.name || MOVE_WORD[x.kind]).filter(Boolean))]; return `<div class="bt-mut-chips">${n.weak ? `<span class="bt-mchip weak">Weak to ${n.weak}</span>` : ''}${n.resist ? `<span class="bt-mchip resist">Resists ${n.resist}</span>` : ''}${n.type ? `<span class="bt-mchip">${n.type.icon} ${n.type.name}</span>` : ''}</div><div class="bt-dim">Its attacks: ${mv.join(', ')}.</div>${n.armour ? `<div class="bt-dim">${n.armour}</div>` : ''}${n.twin ? `<div class="bt-dim">${n.twin}</div>` : ''}`; })() : ''}
      <p>${e.note}</p>
      <div class="bt-stats">${statChips(s)}</div>
      <div class="bt-dim">Defeated: ${kills}</div>
      <button class="bt-go" data-a="ok">Close</button></div></div>`);
    document.body.appendChild(m);
    m.querySelector('[data-a=ok]').addEventListener('click', () => { click(); m.remove(); });
    m.addEventListener('click', (ev) => { if (ev.target === m) m.remove(); });
  }

  /** What each achievement counts, as [have, want], for its progress bar. */
  function achProgress(a, t) {
    const num = Number((a.id.match(/_(\d+)$/) || [])[1]);
    if (a.id === 'first_win') return [t.clears, 1];
    if (a.id.startsWith('clear_')) return [t.clears, num];
    if (a.id.startsWith('stars_')) return [t.stars, num];
    if (a.id.startsWith('boss_')) return [t.bosses, num];
    if (a.id.startsWith('world_')) return [Object.keys(B().best).filter((k) => k.startsWith(`${num}-`)).length, D.WORLDS[num - 1].levels];
    if (a.id === 'flawless') return [t.flawless, 1];
    if (a.id === 'flawless_10') return [t.flawless, 10];
    if (a.id === 'foes_all') return [t.seen, D.ENEMY_LIST.length];
    if (a.id.startsWith('foes_')) return [t.seen, num];
    if (a.id === 'all_ach') return [t.achDone, t.achTotal];
    // (1.6: World 9's, and the two giants' ones.)
    if (a.id === 'xeno_first') return [t.w9clears || 0, 1];
    if (a.id === 'xeno_10') return [t.w9clears || 0, 10];
    if (a.id === 'xeno_waves') return [t.xenoWaves || 0, 9];
    if (a.id === 'xeno_bosses') return [t.xenoBosses || 0, 9];
    if (a.id === 'xeno_stars') return [t.w9stars || 0, 20];
    if (a.id === 'xeno_pure') return [t.w9pure || 0, 20];
    if (a.id === 'mutant_bosses') return [t.mutantBosses || 0, 10];
    if (a.id === 'apex_bosses') return [t.apexBosses || 0, 11];
    return null;
  }
  const ACH_GROUPS = [
    ['Battles won', '⚔️', (a) => a.id === 'first_win' || a.id.startsWith('clear_')],
    ['Stars', '⭐', (a) => a.id.startsWith('stars_')],
    ['Bosses', '💀', (a) => a.id.startsWith('boss_')],
    ['Worlds', '🏰', (a) => a.id.startsWith('world_')],
    ['Feats', '⚡', (a) => ['blitz', 'underdog', 'flawless', 'flawless_10'].includes(a.id)],
    ['Foes met', '📖', (a) => a.id.startsWith('foes_')],
    ['Perks', '🎖', (a) => a.id.startsWith('perk_')],
    // (1.6: the giants of Worlds 7 and 8 had no group, so their two never showed; and World 9's own. 1.7: was
    // headed Giants, which read as the giant beasts; the stars and Old Ways follow it, from the Comet tab.)
    ['The Mutant Worlds: the bosses', '💀', (a) => a.id === 'mutant_bosses' || a.id === 'apex_bosses'],
    ['The Xeno Dominion', '👽', (a) => a.id.startsWith('xeno_')],
    ['Grand Master', '👑', (a) => a.id === 'all_ach'],
  ];
  /** A reward as small pictures: crates, premium crates, spins, or the legend it gives. */
  function rewardChips(rw, got = true) {
    const out = [];
    if (rw.crates) out.push(`<span class="bt-rw"><i>📦</i>${rw.crates}</span>`);
    if (rw.premium) out.push(`<span class="bt-rw premium"><i>🎁</i>${rw.premium}${rw.cap && rw.cap < 20 ? `<small>≤T${rw.cap}</small>` : ''}</span>`);
    if (rw.spins) out.push(`<span class="bt-rw"><i>🎡</i>${rw.spins}</span>`);
    if (rw.essence) out.push(`<span class="bt-rw"><i>✨</i>${formatNumber(rw.essence)}</span>`);
    if (rw.income) out.push(`<span class="bt-rw"><i>✨</i>${rw.income >= 60 ? `${rw.income / 60}h` : `${rw.income}m`} income</span>`);
    if (rw.boost && hatchLiftNow()) out.push(`<span class="bt-rw premium"><i>🥚</i>Hatch boost ${Math.max(1, Math.round(rw.boost.minutes / 60))}h</span>`);
    else if (rw.boost) out.push(`<span class="bt-rw premium"><i>⚡</i>x${rw.boost.mult} ${rw.boost.minutes >= 60 ? `${rw.boost.minutes / 60}h` : `${rw.boost.minutes}m`}</span>`);
    if (rw.shards) out.push(`<span class="bt-rw premium"><i>${typeof COMET !== 'undefined' ? COMET.shardSvg() : '☄'}</i>${formatNumber(rw.shards)} shards</span>`);
    if (rw.eggs) out.push(`<span class="bt-rw premium"><i>🥚</i>${rw.eggs} comet egg${rw.eggs > 1 ? 's' : ''}</span>`);
    if (rw.geggs) out.push(`<span class="bt-rw premium"><i>🥚</i>${rw.geggs} giant egg${rw.geggs > 1 ? 's' : ''}</span>`);
    for (const gid of [rw.giant, rw.titan]) if (gid && BEAST_TEMPLATES[gid] && typeof GIANTS !== 'undefined') { const t = BEAST_TEMPLATES[gid]; out.push(`<span class="bt-rw legend comet-rw giant-rw ${got ? '' : 'hidden'}">${GIANTS.svg(gid)}<b>${t.name.replace(/^The /, '')}</b><small>${t.titan ? 'Titan' : `T${t.tier} ${GIANTS.STAGE_WORD[t.giant.stage]}`}</small></span>`); }
    if (rw.unparalleled && BEAST_TEMPLATES[rw.unparalleled] && typeof GIANTS !== 'undefined') out.push(`<span class="bt-rw legend comet-rw giant-rw unparalleled-rw ${got ? '' : 'hidden'}">${GIANTS.svg(rw.unparalleled)}<b>${BEAST_TEMPLATES[rw.unparalleled].name}</b><small>Transcendent</small></span>`);
    if (rw.tale && BEAST_TEMPLATES[rw.tale] && typeof GIANTS !== 'undefined') out.push(`<span class="bt-rw legend comet-rw giant-rw ${got ? '' : 'hidden'}">${GIANTS.svg(rw.tale)}<b>${BEAST_TEMPLATES[rw.tale].name}</b><small>${(RARITIES[BEAST_TEMPLATES[rw.tale].rarity] || {}).name || ''}</small></span>`);
    if (rw.comet && BEAST_TEMPLATES[rw.comet] && typeof COMET !== 'undefined') { const t = BEAST_TEMPLATES[rw.comet]; out.push(`<span class="bt-rw legend comet-rw ${got ? '' : 'hidden'}">${COMET.svg(rw.comet)}<b>${t.name.replace(/^The /, '')}</b><small>T${t.tier} ${COMET.STAGE_WORD[t.comet.stage]}</small></span>`); }
    if (rw.starborn && BEAST_TEMPLATES[rw.starborn] && typeof STARBORN !== 'undefined') out.push(`<span class="bt-rw legend comet-rw starborn-rw ${got ? '' : 'hidden'}">${STARBORN.svg(rw.starborn)}<b>${BEAST_TEMPLATES[rw.starborn].name.replace(/^The /, '')}</b></span>`);
    if (rw.legend) out.push(`<span class="bt-rw legend"><img data-legend="${rw.legend}" alt="">${D.LEGENDS[rw.legend].name.replace(/^The /, '')}</span>`);
    if (rw.perk) out.push(`<span class="bt-rw perk">${perkIcon(rw.perk)}${D.PERKS.find((p) => p.id === rw.perk).name}</span>`);
    if (rw.relic) out.push(`<span class="bt-rw legend relic ${got ? '' : 'hidden'}"><img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(RELIC_ART.svg(rw.relic, { evolved: !!rw.evolved, noGround: true }))}" alt="">${BEAST_TEMPLATES[rw.relic].name.replace(/^The /, '')}${rw.evolved ? ' ✦' : ''}</span>`);
    return out.join('');
  }
  /** The merge achievements (relics.js), in groups, like the battle ones. */
  const MERGE_GROUPS = [['Merging', '🔀', (a) => /m_merge|m_sparky/.test(a.id)], ['Discovery', '🔎', (a) => /discover/.test(a.id)], ['Mutations', '🧬', (a) => /mutate/.test(a.id)], ['Cures', '💊', (a) => /cure/.test(a.id)], ['Evolution', '✦', (a) => /evolve/.test(a.id)], ['Prestige', '⛰', (a) => /prestige/.test(a.id)]];
  function mergeAchHtml() {
    const done = B().mach || {};
    const [s, x] = mergeTotals();
    let html = '';
    for (const [name, icon, test] of MERGE_GROUPS) {
      const list = MERGE_ACH.filter(test);
      html += `<div class="bt-system">${name} <small>${list.filter((a) => done[a.id]).length}/${list.length}</small></div><div class="bt-achs">`;
      for (const a of list) {
        const got = !!done[a.id];
        const [have, need] = a.count(s, x);
        html += `<div class="bt-ach ${got ? 'done' : ''}">
          <div class="bt-medal"><span>${(a.reward || {}).perk ? perkIcon(a.reward.perk) : icon}</span></div>
          <div class="bt-ach-body"><b>${a.name}</b><span>${a.desc}</span>
            ${got ? '<em class="bt-ach-got">Earned</em>' : `<div class="bt-bar"><i style="width:${Math.min(100, (have / need) * 100)}%"></i></div><em>${Math.min(have, need).toLocaleString()}/${need.toLocaleString()}</em>`}</div>
          <div class="bt-ach-rw">${rewardChips(a.reward, got)}</div>
        </div>`;
      }
      html += '</div>';
    }
    return html;
  }
  const a0 = (list) => list[0].id;
  function openAchievements(which = 'battle') {
    const b = B();
    const t = totals();
    const mergeDone = Object.keys(b.mach || {}).length;
    const cometN = typeof COMET !== 'undefined' ? extraAch().length : 0, cometDone = Object.keys(b.cach || {}).length;
    const sh = sheet('Achievements', `${Object.keys(b.ach).length + mergeDone + cometDone} of ${D.ACHIEVEMENTS.length + MERGE_ACH.length + cometN} earned`);
    const tabs = `<div class="bt-ach-tabs"><button class="${which === 'battle' ? 'on' : ''}" data-w="battle">Battle</button><button class="${which === 'merge' ? 'on' : ''}" data-w="merge">Merge</button>${cometN ? `<button class="${which === 'comet' ? 'on' : ''}" data-w="comet">Comet</button>` : ''}${typeof GIANT_LAND !== 'undefined' ? `<button class="${which === 'giants' ? 'on' : ''}" data-w="giants">Giants</button>` : ''}${typeof DOJO !== 'undefined' && DOJO ? `<button class="${which === 'dojos' ? 'on' : ''}" data-w="dojos">Dojos</button>` : ''}${typeof LIMITED !== 'undefined' ? `<button class="limited-tab ${which === 'limited' ? 'on' : ''}" data-w="limited">Limited</button>` : ''}</div>`;
    const bindTabs = () => sh.body.querySelectorAll('.bt-ach-tabs button').forEach((btn) => btn.addEventListener('click', () => { click(); sh.close(); openAchievements(btn.dataset.w); }));
    if (which === 'merge') { sh.body.innerHTML = tabs + mergeAchHtml(); bindTabs(); return; }
    if (which === 'comet' && cometN) { checkCometAch(); sh.body.innerHTML = tabs + cometAchHtml(); bindTabs(); return; }
    if (which === 'giants' && typeof GIANT_LAND !== 'undefined') { checkCometAch(); sh.body.innerHTML = tabs + cometAchHtml([['The Land of the Giants', '⛰', 'giants']]); bindTabs(); return; }
    if (which === 'dojos' && typeof DOJO !== 'undefined' && DOJO) { checkCometAch(); sh.body.innerHTML = tabs + cometAchHtml([['Challenge Dojo 1: the Island Sea', '🥋', 'dojo']]); bindTabs(); return; }
    if (which === 'limited' && typeof LIMITED !== 'undefined') { sh.body.innerHTML = tabs + LIMITED.achHtml(rewardChips); bindTabs(); return; }
    let html = tabs;
    const extra = typeof COMET !== 'undefined';
    if (extra) checkCometAch();
    for (const [name, icon, test] of ACH_GROUPS) {
      const list = D.ACHIEVEMENTS.filter(test);
      if (!list.length) continue;
      // (1.7: Worlds 10 and 11 and the Beastopedia, kept with the comet's in b.cach, go before Grand Master.)
      if (a0(list) === 'all_ach' && extra) html += cometAchHtml([['World 10: the Celestial Shogunate', '🏯', 'w10'], ['World 11: the Nine Realms', '⚡', 'w11'], ['The Beastopedia', '📖', 'collect']]);
      html += `<div class="bt-system">${name} <small>${list.filter((a) => b.ach[a.id]).length}/${list.length}</small></div><div class="bt-achs">`;
      for (const a of list) {
        const done = !!b.ach[a.id];
        const pr = achProgress(a, t);
        const pct = pr ? Math.min(100, (pr[0] / pr[1]) * 100) : done ? 100 : 0;
        html += `<div class="bt-ach ${done ? 'done' : ''} ${a.id === 'all_ach' ? 'grand' : ''}">
          <div class="bt-medal"><span>${(a.reward || {}).perk ? perkIcon(a.reward.perk) : icon}</span></div>
          <div class="bt-ach-body"><b>${a.name}</b><span>${a.desc}</span>
            ${done ? '<em class="bt-ach-got">Earned</em>' : pr ? `<div class="bt-bar"><i style="width:${pct}%"></i></div><em>${Math.min(pr[0], pr[1])}/${pr[1]}</em>` : ''}</div>
          <div class="bt-ach-rw">${rewardChips(a.reward)}</div>
        </div>`;
      }
      html += '</div>';
      if (a0(list) === 'mutant_bosses' && extra) html += cometAchHtml([['The Mutant Worlds: stars and the Old Ways', '💀', 'hard']]);
    }
    sh.body.innerHTML = html;
    bindTabs();
    sh.body.querySelectorAll('img[data-legend]').forEach((img) => LEGEND_ART.picture(img.dataset.legend, 96, !b.legends[img.dataset.legend]).then((u) => { img.src = u; }));
  }

  /** The Folded Legends: won by challenges in battle, never from spins or crates. */
  function openLegends() {
    const b = B();
    const t = totals();
    const sh = sheet('Folded Legends', `${legendsOwned().length} of ${D.LEGEND_LIST.length} won`);
    sh.body.innerHTML = `<div class="bt-legends">${D.LEGEND_LIST.map((l) => {
        const got = !!b.legends[l.id];
        return `<button class="bt-legend ${got ? 'got' : ''}" data-id="${l.id}" style="--rc:${RARITIES[l.rarity].color}">
          <img data-legend="${l.id}" alt="">
          <b>${got ? l.name : '???'}</b>
          ${got ? `<i class="bt-legend-title">${l.title}</i>` : ''}
          <span>${got ? `Tier ${l.tier} ${RARITIES[l.rarity].name}` : l.how}</span>
          ${got ? '' : `<em>${D.legendProgress(l.id, t)}</em>`}
        </button>`;
      }).join('')}</div>`;
    sh.body.querySelectorAll('img[data-legend]').forEach((img) => LEGEND_ART.picture(img.dataset.legend, 160, !b.legends[img.dataset.legend]).then((u) => { img.src = u; }));
    sh.body.querySelectorAll('.bt-legend').forEach((c) => c.addEventListener('click', () => { click(); openLegend(c.dataset.id); }));
  }
  function openLegend(id) {
    const l = D.LEGENDS[id];
    const got = !!B().legends[id];
    const m = el(`<div class="bt-modal"><div class="bt-panel bt-legend-card" style="--rc:${RARITIES[l.rarity].color}">
      <img alt="">
      <h2>${got ? l.name : '???'}</h2>
      ${got ? `<div class="bt-legend-title big">${l.title[0].toUpperCase() + l.title.slice(1)}</div>` : ''}
      <div style="color:${RARITIES[l.rarity].color};font-weight:800">Tier ${l.tier} ${RARITIES[l.rarity].name} · Folded Legend</div>
      ${got ? `<p>${l.lore}</p><div class="bt-stats">${statChips(D.beastStats(id))}</div>`
        : `<p><b>To win it:</b> ${l.how}.<br><span class="bt-dim">So far ${D.legendProgress(id, totals())}.</span></p>`}
      <button class="bt-go" data-a="ok">Close</button></div></div>`);
    document.body.appendChild(m);
    LEGEND_ART.picture(id, 240, !got).then((u) => { m.querySelector('img').src = u; });
    m.querySelector('[data-a=ok]').addEventListener('click', () => { click(); m.remove(); });
    m.addEventListener('click', (ev) => { if (ev.target === m) m.remove(); });
  }
  /** The Beastopedia gets a third section, after the two solar systems: the Folded Legends. */
  function beastopediaLegends() {
    const grid = document.getElementById('beastopedia-grid');
    if (!grid) return;
    const b = B();
    const n = legendsOwned().length;
    const head = el(`<div class="bt-bp-head"><div><span class="bt-bp-dot"></span><span>Folded Legends</span></div><span class="bt-bp-count">${n} / ${D.LEGEND_LIST.length}</span></div>`);
    grid.appendChild(head);
    const sub = document.createElement('div');
    sub.className = 'beastopedia-grid';
    D.LEGEND_LIST.forEach((l, i) => {
      const got = !!b.legends[l.id];
      const card = el(`<div class="beastopedia-card bt-bp-legend ${got ? '' : 'locked'}" data-legend-id="${l.id}">
        <div class="beastopedia-card-num" style="justify-content:center"><span class="beastopedia-card-rarity rarity-${l.rarity.toLowerCase()}" style="${l.rarity !== 'DARK_MATTER' ? `color:${RARITIES[l.rarity].color};` : ''}font-weight:bold;font-size:8px;text-transform:uppercase;${got ? '' : 'opacity:0.45;'}">${RARITIES[l.rarity].name}</span></div>
        <div class="beastopedia-card-icon"><img alt="" style="width:86%;height:86%;object-fit:contain"></div>
        <div class="beastopedia-card-name" style="font-size:9px;margin-top:4px;text-align:center;">${got ? l.name : '???'}</div>
      </div>`);
      LEGEND_ART.picture(l.id, 128, !got).then((u) => { card.querySelector('img').src = u; });
      card.addEventListener('click', () => { click(); openLegend(l.id); });
      sub.appendChild(card);
    });
    grid.appendChild(sub);
  }

  // ================================================================== hooks into the game
  function init() {
    // Every beast that comes onto the field (merged, hatched, from a crate or the wheel) counts
    // towards its battle version at this prestige.
    if (typeof spawnBeastOnField === 'function' && !spawnBeastOnField.battleHooked) {
      const orig = spawnBeastOnField;
      spawnBeastOnField = function (beastId, ...rest) { const r = orig.call(this, beastId, ...rest); try { noteOwned(beastId); } catch (e) { /* never stop a spawn */ } return r; };
      spawnBeastOnField.battleHooked = true;
    }
    document.addEventListener('visibilitychange', () => {
      if (!run) return;
      if (document.hidden && !run.paused && !run.battle.result) pause(true);
      run.last = performance.now();
    });
    // The first time 1.4 opens: what is on the field now counts at today's prestige.
    const b = B();
    if (!b.seededOwned) { (state.beastsOnField || []).forEach((x) => noteOwned(x.type)); b.seededOwned = true; }
    checkLegends();
    renderRules();
    setTimeout(checkMergeAch, 1500);
    // The tab is Battle now; the Sanctuary sits underneath.
    const tab = document.querySelector('#tab-sanctuary span');
    if (tab) tab.textContent = 'Battle';
    const icon = document.querySelector('#tab-sanctuary svg');
    if (icon) icon.innerHTML = '<path d="M6.9 3.4 3.4 6.9l4.2 4.2-3.3 3.3 1.4 1.4-1.8 1.8 2.1 2.1 1.8-1.8 1.4 1.4 3.3-3.3 3.3 3.3 1.4-1.4 1.8 1.8 2.1-2.1-1.8-1.8 1.4-1.4-3.3-3.3 4.2-4.2-3.5-3.5-4.2 4.2-3.5-3.5L12 7.1 6.9 3.4zm8.2 7.6 3.5-3.5-.4-.4-3.5 3.5.4.4zM5.4 7.3 7.3 5.4l3.3 3.3-1.9 1.9-3.3-3.3z"/>';
    if (typeof renderSanctuary === 'function' && !renderSanctuary.battleHooked) {
      const orig = renderSanctuary;
      renderSanctuary = function (...a) { const r = orig.apply(this, a); try { renderTab(); } catch (e) { console.error(e); } return r; };
      renderSanctuary.battleHooked = true;
    }
    if (typeof renderBeastopedia === 'function' && !renderBeastopedia.battleHooked) {
      const orig = renderBeastopedia;
      renderBeastopedia = function (...a) {
        const r = orig.apply(this, a);
        try { beastopediaLegends(); } catch (e) { console.error(e); }
        // (1.5: the comet's section last of all, after the Legends.)
        const grid = document.getElementById('beastopedia-grid');
        // (1.7, Sam 7 Dec: the comet's, then the Starborn, then the giants, at the very bottom; Sam 8 Dec:
        // the Unparalleled Beast below them all.)
        const tail = (sel) => grid.querySelectorAll(sel).forEach((x) => grid.appendChild(x));
        if (grid) { tail('[data-comet]:not([data-pedia-tail])'); tail('[data-pedia-tail="starborn"]'); tail('[data-pedia-tail="giants"]'); tail('[data-pedia-tail="tales"]'); tail('[data-pedia-tail="unparalleled"]'); }
        return r;
      };
      renderBeastopedia.battleHooked = true;
      try { renderBeastopedia(); } catch (e) { console.error(e); }
    }
    // The Beastopedia's details show a beast's battle stats too (your best version of it).
    if (typeof updateDetailsModalContent === 'function' && !updateDetailsModalContent.battleHooked) {
      const orig = updateDetailsModalContent;
      updateDetailsModalContent = function (...a) {
        const r = orig.apply(this, a);
        try {
          const id = typeof detailsBeastId !== 'undefined' ? detailsBeastId : null;
          const info = document.getElementById('details-beast-info');
          let box = document.getElementById('details-battle-stats');
          if (!box && info) { box = el('<div id="details-battle-stats" class="bt-details"></div>'); info.after(box); }
          if (box) {
            if (!id || !D.canBattle(id)) { box.innerHTML = ''; }
            else {
              const p = prestigeOf(id);
              box.innerHTML = `<div class="bt-details-title">Battle${p ? ` · Prestige ${p}` : ''} · <b class="bt-mana-cost">💧 ${D.costOf(id)} mana</b> · recharges in ${D.cooldownOf(id)}s</div><div class="bt-stats">${statChips(D.beastStats(id, p))}${kindChip(D.attackKind(id, p))}</div>${(D.T(id) || {}).giant && typeof GIANTS !== 'undefined' ? GIANTS.movesHtml(id, p) : ''}`;
            }
          }
        } catch (e) { console.error(e); }
        return r;
      };
      updateDetailsModalContent.battleHooked = true;
    }
    renderTab();
  }

  return { init, renderTab, start, openWorld, openLevel, openWiki, openAchievements, openHow, openLegends, openLegend, noteOwned, B, totals, legendCount: () => ({ found: legendsOwned().length, total: D.LEGEND_LIST.length }), get run() { return run; }, closeSheets, checkMergeAch, checkCometAch };
})();
