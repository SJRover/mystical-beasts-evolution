/**
 * 1.7 (Sam, 8 Dec): the Unparalleled Beast, the rarest beast in the game and the only one of its rarity,
 * Transcendent. Elyrion, the Unbound, is a griffin made of the night sky: a crystal eagle's head with
 * three eyes and a crown of red comets circling it, a lion's body you can see the stars through with a
 * prism for a heart, four wings of aurora, floating crystal legs, a comet's tail and two star-rings
 * turning round it.
 *
 * It is won by one achievement, the hardest in the game (battle.js COLLECT_ACH): every other beast
 * there is, with all four stages of every comet species and every giant species. It battles like a
 * giant, with its moves on clocks of their own (battle_engine.js: volley, cross and nova are its own),
 * but it is fast, battles in every world and has the best stats in the game by far. Like the titans
 * it never merges and never goes on a meadow: it is yours to battle with and to look at in the
 * Beastopedia, in a section of its own at the very bottom.
 */
const UNPARALLELED = (() => {
  const ID = 'elyrion';
  if (typeof RARITIES !== 'undefined') RARITIES.TRANSCENDENT = { name: 'Transcendent', color: '#6af5d2', multiplier: 20000, glow: 'rgba(80,200,255,0.95)', transcendent: true };

  /** Its battle data, read by giants.js (dataOf, core, moves, stats, cost, rest, size). hp and atk in points. */
  const DATA = {
    id: ID, name: 'Elyrion', title: 'Elyrion, the Unbound', rarity: 'TRANSCENDENT', element: 'DEITY', role: 'Unparalleled',
    // (The best of any other beast at prestige 15 is about 175 health, 80 attack, 17 speed and 64 range;
    // Elyrion has far more of each. speed is units a second in battle, a touch above the fastest beasts.)
    hp: 300, atk: 95, spd: 24, speed: 270, radius: 118, cost: 30, cooldown: 36,
    moves: [
      // (Sam: four attacks from every second to every twenty, reaching to the sides as well as ahead,
      // every one an area attack.)
      { key: 'light', name: 'Aurora lash', kind: 'sweep', every: 1, wind: 0.22, reach: 170, k: 1, arc: 3.8 },
      { key: 'third', name: 'Comet crown', kind: 'volley', every: 5, wind: 0.6, reach: 1600, k: 1.6, r: 95, n: 6 },
      { key: 'heavy', name: 'Aurora cross', kind: 'cross', every: 10, wind: 0.9, reach: 640, k: 3, w: 60, fx: { stun: 0.6 } },
      { key: 'ultimate', name: 'Transcendence', kind: 'nova', every: 20, wind: 1.4, r: 430, k: 5.5, fx: { stun: 1.5, knock: 120, heal: 0.25 } },
    ],
    how: 'Won by Beyond Every Page, the hardest achievement in the game: collect every other beast there is.',
    lore: 'Elyrion was the first thing the night sky ever dreamed, and it has never once been caught. Its body is a piece of the sky itself, so you can see the stars move inside it, and its heart is a prism that turns starlight into every colour at once. Four wings of aurora carry it faster than anything its size should move, a comet streams behind it wherever it goes, and the red comets circling its head are said to be the ones it has already tamed. It only comes to a keeper who has found every other beast there is.',
  };

  if (typeof BEAST_TEMPLATES !== 'undefined') {
    // (Like a titan: one form, never merges, never on a meadow; relic and limited keep it out of the
    // Relics section and its count, and relic lets it battle in every world.)
    BEAST_TEMPLATES[ID] = {
      id: ID, name: DATA.name, tier: 20, rarity: 'TRANSCENDENT', element: 'DEITY', baseCps: 1e24, lore: DATA.lore, how: DATA.how,
      cost: 0, evolutions: [], system: 'relic', relic: true, limited: true, unparalleled: true, giant: { titan: true, unique: true }, motion: 'walk',
      svgParams: { body: 'relic', eyes: 'normal', color: '#ffffff', glow: true },
    };
  }
  if (typeof GIANTS !== 'undefined' && GIANTS.addUnique) GIANTS.addUnique(DATA);

  // ------------------------------------------------------------------ owning it
  const has = () => typeof state !== 'undefined' && (state.unlockedBeasts || []).includes(ID);
  /** It joins you (once): to battle with in every world, and in the Beastopedia. */
  function grant() {
    if (typeof state === 'undefined') return false;
    const U = state.unparalleled || (state.unparalleled = {});
    if (U[ID] && has()) return false;
    U[ID] = U[ID] || Date.now();
    if (typeof checkDiscovery === 'function') checkDiscovery(ID);
    if (typeof saveGame === 'function') saveGame();
    return true;
  }
  const count = () => ({ found: has() ? 1 : 0, total: 1 });
  /**
   * How far you are towards it: every beast in both solar systems, every relic, every Starborn and every
   * Folded Legend, as the Beastopedia counts them; then each of the four stages of every comet species
   * and every giant species (a stage counts once you have had any tier of it); then every titan. The
   * limited beasts are left out, as they came from events that cannot be won again.
   */
  function progress() {
    if (typeof state === 'undefined' || typeof beastCollection !== 'function') return { found: 0, total: 1 };
    const own = new Set(state.unlockedBeasts || []);
    const p = beastCollection().parts;
    let found = 0, total = 0;
    for (const k of ['prime', 'lowGravity', 'relics', 'starborn', 'legends']) if (p[k]) { found += p[k].found; total += p[k].total; }
    const stages = (list, idOf) => {
      for (const s of list) for (let st = 1; st <= 4; st++) {
        total++;
        for (let tier = (st - 1) * 5 + 1; tier <= st * 5; tier++) if (own.has(idOf(s.id, tier))) { found++; break; }
      }
    };
    if (typeof COMET !== 'undefined') stages(COMET.SPECIES, COMET.idOf);
    if (typeof GIANTS !== 'undefined') {
      stages(GIANTS.SPECIES, GIANTS.idOf);
      for (const id of GIANTS.TITAN_ORDER) { total++; if (own.has(id)) found++; }
    }
    return { found, total: Math.max(1, total) };
  }

  // ------------------------------------------------------------------ the Beastopedia
  function beastopedia(grid) {
    if (typeof document === 'undefined' || !BEAST_TEMPLATES[ID]) return;
    const got = has();
    const head = document.createElement('div');
    head.className = 'beastopedia-section-head unparalleled-section-head';
    head.dataset.comet = '1'; head.dataset.pediaTail = 'unparalleled';
    head.innerHTML = `<div><span class="unparalleled-dot"></span><span>Unparalleled Beast</span></div><span class="comet-count">${got ? 1 : 0} / 1</span>`;
    grid.appendChild(head);
    const note = document.createElement('div');
    note.className = 'comet-section-note';
    note.dataset.comet = '1'; note.dataset.pediaTail = 'unparalleled';
    const pr = progress();
    note.textContent = got
      ? 'The only Transcendent beast there is. Elyrion battles in every world, with the best stats in the game by far and four attacks of its own.'
      : `The rarest beast in the game. It comes to whoever collects every other beast there is, including all four stages of every comet beast and every giant. You have ${pr.found} of the ${pr.total}.`;
    grid.appendChild(note);
    const sub = document.createElement('div');
    sub.dataset.comet = '1'; sub.dataset.pediaTail = 'unparalleled';
    sub.className = 'beastopedia-grid unparalleled-grid';
    const r = RARITIES.TRANSCENDENT;
    const el = document.createElement('div');
    el.className = `beastopedia-card giant-card unparalleled-card ${got ? '' : 'locked'}`;
    el.setAttribute('data-id', ID);
    const pic = typeof GIANTS !== 'undefined' ? GIANTS.svg(ID) : '';
    el.innerHTML = `${got && typeof ELEMENT_ICON !== 'undefined' ? `<span class="pedia-elem">${ELEMENT_ICON.DEITY}</span>` : ''}<div class="beastopedia-card-num"><span>#01</span><span class="beastopedia-card-rarity rarity-transcendent" style="color:${r.color}; font-weight:bold; font-size:8px; text-transform:uppercase;">${typeof rarityHtml === 'function' ? rarityHtml('TRANSCENDENT') : r.name}</span></div>
      <div class="beastopedia-card-icon ${got ? '' : 'comet-shadow'}">${pic}</div>
      <div class="beastopedia-card-name" style="font-size:9px; margin-top:4px; text-align:center;">${got ? DATA.title : 'Unknown'}</div>${got ? '<div class="comet-card-tier unparalleled-word">Unparalleled</div>' : `<div class="limited-how">${DATA.how}</div>`}`;
    sub.appendChild(el);
    grid.appendChild(sub);
  }
  /** The Transcendent rarity tag: shining blue and green, stars twinkling, comets shooting across it. */
  function tagHtml(name) {
    return `<span class="tsc-tag"><span class="tsc-stars"></span><span class="tsc-comets"><i></i><i></i><i></i><i></i><i></i></span><span class="rarity-shine transcendent-shine">${name}</span></span>`;
  }

  // ------------------------------------------------------------------ its picture, drawn every frame
  const GA = typeof GIANT_ART !== 'undefined' ? GIANT_ART : null;
  if (GA && GA.K) {
    const { blob, stroke, ell, dot, glow, sparkle, crystal, rgrad, capsule, P, mixP, norm, lerp, clamp, ease, hsl, TAU, LW } = GA.K;
    const INK = '#0a0a24';
    // (Seeded, so its stars and shards sit in the same places every frame.)
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const STARS = Array.from({ length: 30 }, () => ({ u: rnd() * 2 - 1, v: rnd() * 2 - 1, s: 0.5 + rnd() * 1.1, ph: rnd() * TAU, c: ['#ffffff', '#bfe8ff', '#ffe9a8', '#ffc0e0', '#b8ffd8'][Math.floor(rnd() * 5)] }));
    const LINES = [[0, 4], [4, 9], [9, 13], [13, 17], [9, 21]];
    const SPARKS = Array.from({ length: 12 }, () => ({ a: rnd() * TAU, r: 40 + rnd() * 30, h: rnd() * 80, sp: 0.4 + rnd() * 0.8, ph: rnd() * TAU }));
    const act = (A, key) => GA.act(A, key);

    /** A lion's body: round haunch at the back, deep chest in front, the belly tucked up between. */
    function bodyPath(ctx, bx, by) {
      ctx.moveTo(bx - 34, by - 2);
      ctx.bezierCurveTo(bx - 36, by - 16, bx - 22, by - 17, bx - 8, by - 14);
      ctx.bezierCurveTo(bx + 4, by - 12, bx + 14, by - 19, bx + 22, by - 13);
      ctx.bezierCurveTo(bx + 31, by - 6, bx + 31, by + 10, bx + 20, by + 13);
      ctx.bezierCurveTo(bx + 10, by + 16, bx + 2, by + 9, bx - 8, by + 10);
      ctx.bezierCurveTo(bx - 20, by + 12, bx - 33, by + 12, bx - 34, by - 2);
      ctx.closePath();
    }
    /** The body (the neck is drawn after it, feathered, as an eagle's). */
    function skyPath(ctx, bx, by) { bodyPath(ctx, bx, by); }

    /** The aurora's colours, green to violet, for its feathers from the body out to the wing tips. */
    const AUR = ['#6affb0', '#4af0d0', '#3ad8ff', '#4ab0ff', '#6a8aff', '#9a7aff'];
    const AURL = ['#c8ffe0', '#b8fff0', '#b8f0ff', '#c0dcff', '#c8d0ff', '#dcc8ff'];
    const aur = (k) => AUR[clamp(Math.round(k * (AUR.length - 1)), 0, AUR.length - 1)];
    const aurL = (k) => AURL[clamp(Math.round(k * (AURL.length - 1)), 0, AURL.length - 1)];
    /** One feather from `b`, `l` long, at angle `th`, `w` wide: coloured base to tip, with its shaft and barbs drawn on it. */
    function feather(ctx, b, l, th, w, c0, c1, a, ink = 0.9) {
      const ca = Math.cos(th), sa = Math.sin(th), nx = -sa, ny = ca;
      const tip = P(b.x + ca * l, b.y + sa * l), m = P(b.x + ca * l * 0.5, b.y + sa * l * 0.5);
      const path = () => { ctx.moveTo(b.x, b.y); ctx.quadraticCurveTo(m.x + nx * w * 1.2, m.y + ny * w * 1.2, tip.x, tip.y); ctx.quadraticCurveTo(m.x - nx * w, m.y - ny * w, b.x, b.y); ctx.closePath(); };
      const g = ctx.createLinearGradient(b.x, b.y, tip.x, tip.y); g.addColorStop(0, c0); g.addColorStop(1, c1);
      ctx.globalAlpha = a;
      ctx.beginPath(); path(); ctx.lineWidth = ink; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fillStyle = g; ctx.fill();
      ctx.globalAlpha = a * 0.75; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(0.35, w * 0.16); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.quadraticCurveTo(m.x + nx * w * 0.2, m.y + ny * w * 0.2, b.x + ca * l * 0.9, b.y + sa * l * 0.9); ctx.stroke();
      if (l > 7) {
        ctx.globalAlpha = a * 0.35; ctx.lineWidth = 0.45;
        for (let j = 1; j <= 3; j++) {
          const q = 0.22 + j * 0.18, px = b.x + ca * l * q, py = b.y + sa * l * q;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (nx * 0.8 + ca * 0.6) * w, py + (ny * 0.8 + sa * 0.6) * w);
          ctx.moveTo(px, py); ctx.lineTo(px + (-nx * 0.7 + ca * 0.6) * w, py + (-ny * 0.7 + sa * 0.6) * w); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      return tip;
    }

    /**
     * One wing of aurora from `root`, `len` long, pointing at angle `ang`: a bright arm along its leading
     * edge, ten flight feathers fanned out behind it (green at the body through blue to violet at the
     * tip, each rippling on its own) and two rows of small covert feathers over their roots.
     */
    function wing(ctx, root, len, ang, a, t, ph, spread = 0.38) {
      if (a < 0.03) return;
      ctx.save(); ctx.translate(root.x, root.y); ctx.rotate(ang);
      const LE = (u) => { const i = 1 - u; return P(2 * i * u * len * 0.45 + u * u * len, 2 * i * u * len * 0.18); };
      glow(ctx, len * 0.65, -len * 0.18, len * 0.6, '#3ad8ff', a * 0.22);
      const N = 10;
      for (let i = 0; i < N; i++) {
        const k = i / (N - 1), b = LE(0.12 + 0.88 * k);
        const th = lerp(-1.78, -0.22, Math.pow(k, 1.3)) + Math.sin(t * 4 + i * 0.8 + ph) * 0.05;
        const l = len * spread * (1.05 + 0.5 * Math.sin(Math.PI * (0.25 + 0.6 * k)));
        const tip = feather(ctx, b, l, th, l * 0.15, aurL(k), aur(k), a * 0.92);
        if (i % 2) sparkle(ctx, tip.x, tip.y, 1 + 0.5 * Math.sin(t * 6 + i + ph), '#ffffff', a * (0.35 + 0.35 * Math.sin(t * 4 + i * 2 + ph)));
      }
      for (let r = 1; r >= 0; r--) for (let i = 0; i < 7 - r; i++) {
        const u = 0.05 + (i / 7) * (0.78 - r * 0.1), b = LE(u);
        feather(ctx, P(b.x, b.y - r * len * 0.02), len * (0.13 + r * 0.06), -1.45 + u * 0.7, len * 0.05, '#ffffff', r ? aur(u * 0.6) : aurL(u * 0.6), a, 0.7);
      }
      ctx.globalAlpha = a; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.45, len * 0.18, len, 0);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke(); const bg = ctx.createLinearGradient(0, 0, len, 0); bg.addColorStop(0, '#8affd0'); bg.addColorStop(1, '#ffffff'); ctx.strokeStyle = bg; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.globalAlpha = 1;
      sparkle(ctx, len, 0, 2, '#ffffff', a * (0.6 + 0.4 * Math.sin(t * 3 + ph)));
      ctx.restore();
    }

    /** Night sky as a material: the path filled deep violet to teal, outlined, with a few stars in it. */
    function skyFill(ctx, path, cx, cy, r, shade, t, n = 4, s0 = 0) {
      const g = ctx.createLinearGradient(0, cy - r, 0, cy + r);
      g.addColorStop(0, shade ? '#1c1248' : '#2a1a6a'); g.addColorStop(0.5, shade ? '#0e1c4c' : '#14286a'); g.addColorStop(1, shade ? '#0a3444' : '#0e5a6a');
      ctx.beginPath(); path(); ctx.lineWidth = LW * 2; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.fillStyle = g; ctx.fill();
      ctx.save(); ctx.beginPath(); path(); ctx.clip();
      for (let i = 0; i < n; i++) { const s = STARS[(s0 + i * 7) % STARS.length]; dot(ctx, cx + s.u * r * 0.8, cy + s.v * r * 0.8, s.s * 0.7, s.c, (shade ? 0.5 : 0.85) * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.8 + s.ph)))); }
      ctx.restore();
    }
    /**
     * A leg from the hip, its joints covered. In front an eagle's: a feathered top over the elbow, a gold
     * shin in rings of scales, three talons forward and one back. Behind a lion's: a big haunch of night
     * sky over the hock, fur at its back, a slim shin and a paw with crystal claws.
     */
    function leg(ctx, hip, a1, a2, front, shade, t, ph) {
      const L1 = 17, L2 = 17;
      const knee = P(hip.x + Math.cos(a1) * L1, hip.y + Math.sin(a1) * L1);
      const foot = P(knee.x + Math.cos(a2) * L2, knee.y + Math.sin(a2) * L2);
      const u1 = norm(hip, knee), u2 = norm(knee, foot);
      const low = P(knee.x + u1.x * 3, knee.y + u1.y * 3);
      glow(ctx, foot.x, foot.y + 3, 7, '#5ad8ff', shade ? 0.2 : 0.35);
      if (front) {
        const scale = shade ? '#c8b888' : '#f6ecc8', scaleD = shade ? '#8a7448' : '#c8a868', ring = shade ? '#6a5a30' : '#a8884a';
        const claw = (p, dx, dy, s) => {
          const tip = P(p.x + dx, p.y + dy), d = Math.sign(dx) || 1;
          blob(ctx, () => capsule(ctx, p, tip, 1.3 * s, 1 * s), scale, scaleD, 0.4, LW * 0.8);
          blob(ctx, () => { ctx.moveTo(tip.x, tip.y - 1); ctx.quadraticCurveTo(tip.x + d * 2.8 * s, tip.y - 0.8, tip.x + d * 2.4 * s, tip.y + 2.4 * s); ctx.quadraticCurveTo(tip.x + d * 1.1, tip.y + 0.6, tip.x - d * 0.3, tip.y + 0.9); ctx.closePath(); }, shade ? '#c8a040' : '#ffd86a', shade ? '#7a5a18' : '#b8801a', 0.4, LW * 0.7);
        };
        claw(foot, -3.6, 1.2, 0.85);
        blob(ctx, () => capsule(ctx, knee, foot, 3, 2.4), scale, scaleD, 0.8, LW);
        for (let j = 1; j <= 5; j++) { const q = mixP(knee, foot, 0.12 + j * 0.15); stroke(ctx, () => { ctx.moveTo(q.x - u2.y * 2.6, q.y + u2.x * 2.6); ctx.quadraticCurveTo(q.x + u2.x * 1.3, q.y + u2.y * 1.3, q.x + u2.y * 2.6, q.y - u2.x * 2.6); }, ring, 0.55, 0.85); }
        claw(foot, 3.4, 2.6, 0.9); claw(foot, 4.6, 1.2, 1); claw(foot, 4.2, -0.2, 0.85);
        // (Feathers over the top of the leg, their fringe hanging over the elbow.)
        const fg = ctx.createLinearGradient(hip.x, hip.y - 6, low.x, low.y);
        fg.addColorStop(0, shade ? '#a8c8e8' : '#ffffff'); fg.addColorStop(0.6, shade ? '#6a9ac8' : '#c8f0ff'); fg.addColorStop(1, shade ? '#4a7ab0' : '#7ad8ff');
        blob(ctx, () => capsule(ctx, hip, low, 6.4, 3.4), fg, null, 0, LW);
        const ang = Math.atan2(u1.y, u1.x);
        for (let r = 0; r < 4; r++) { const q = mixP(hip, low, 0.05 + r * 0.24), wd = 6 - r * 0.9; for (let i = -1; i <= 1; i++) feather(ctx, P(q.x + u1.y * i * wd * 0.55, q.y - u1.x * i * wd * 0.55), 6.5 - r * 0.4, ang + i * 0.22, 1.7, shade ? '#a8c8e8' : '#f4fcff', shade ? '#5a8ac0' : ['#a8e8ff', '#8affd8', '#9ad8ff', '#7af0ff'][r], 1, 0.6); }
      } else {
        // (The shin and paw first, then the haunch over the hock.)
        skyFill(ctx, () => capsule(ctx, knee, foot, 3.6, 2.8), (knee.x + foot.x) / 2, (knee.y + foot.y) / 2, 9, shade, t, 2, 3);
        const px = foot.x + 1.6, py = foot.y + 1.2;
        skyFill(ctx, () => ctx.ellipse(px, py, 5.2, 3, 0, 0, TAU), px, py, 5, shade, t, 1, 11);
        for (let j = 0; j < 3; j++) { stroke(ctx, () => { ctx.moveTo(px + 0.6 + j * 1.5, py - 2); ctx.lineTo(px + 0.2 + j * 1.5, py + 1); }, '#7ad8ff', 0.5, shade ? 0.4 : 0.7); dot(ctx, px + 4.8, py - 1.4 + j * 1.3, 0.75, '#eafff6', shade ? 0.5 : 0.95); }
        skyFill(ctx, () => capsule(ctx, hip, low, 10, 4.2), hip.x, hip.y + 7, 12, shade, t, 4, 17);
        stroke(ctx, () => { ctx.moveTo(hip.x + 5, hip.y - 3); ctx.quadraticCurveTo(hip.x + 3, hip.y + 9, low.x + 2, low.y - 1); }, '#7af0ff', 0.8, shade ? 0.25 : 0.5);
        for (let i = 0; i < 3; i++) { const q = mixP(hip, low, 0.55 + i * 0.15); stroke(ctx, () => { ctx.moveTo(q.x - u1.y * 4, q.y + u1.x * 4); ctx.quadraticCurveTo(q.x - u1.y * 6, q.y + u1.x * 6 + 1, q.x - u1.y * 7.2, q.y + u1.x * 7 + 2.4); }, '#8ae8ff', 0.6, shade ? 0.3 : 0.55); }
      }
    }

    /** The crown of red comets circling its head: behind it (front false) or in front of it. */
    function crown(ctx, cx, cy, t, boost, spent, front) {
      const N = 5, rx = 20 * (1 + 0.45 * boost), ry = 6.5 * (1 + 0.3 * boost), spin = t * (1.3 + boost * 5);
      for (let i = 0; i < N; i++) {
        const a = spin + (i / N) * TAU;
        if ((Math.sin(a) > 0) !== front) continue;
        const al = (1 - spent) * (Math.sin(a) > 0 ? 1 : 0.6);
        if (al < 0.05) continue;
        for (let j = 7; j >= 1; j--) {
          const b = a - j * 0.09;
          dot(ctx, cx + Math.cos(b) * rx, cy + Math.sin(b) * ry, 2.4 * (1 - j / 8) + 0.3, j < 3 ? '#ff7a3a' : '#ff2a4a', al * (1 - j / 8) * 0.8);
        }
        const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
        glow(ctx, x, y, 7 + boost * 5, '#ff3a3a', al * (0.7 + boost * 0.3));
        dot(ctx, x, y, 2.6 + boost, '#ff4a4a', al);
        dot(ctx, x - 0.5, y - 0.5, 1.3 + boost * 0.5, '#fff6e0', al);
      }
    }

    /** One half of a star-ring round it (the far half first, the near half after the body), beads of light on it. */
    function ringHalf(ctx, x, y, rx, ry, rot, col, t, sp, front, a = 1) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.globalAlpha = 0.75 * a; ctx.strokeStyle = col; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, front ? 0 : Math.PI, front ? Math.PI : TAU); ctx.stroke();
      ctx.globalAlpha = 0.35 * a; ctx.lineWidth = 3.2; ctx.stroke();
      ctx.globalAlpha = 1;
      for (let i = 0; i < 3; i++) {
        const b = t * sp + i * (TAU / 3), on = Math.sin(b) > 0;
        if (on !== front) continue;
        sparkle(ctx, Math.cos(b) * rx, Math.sin(b) * ry, 2.6, '#ffffff', a * 0.95);
        glow(ctx, Math.cos(b) * rx, Math.sin(b) * ry, 5, col, a * 0.6);
      }
      ctx.restore();
    }

    /** Crystal shards drifting round it, behind (front false) or in front. */
    function shards(ctx, x, y, t, front, boost) {
      for (let i = 0; i < 7; i++) {
        const a = t * (0.5 + boost * 2) + (i / 7) * TAU;
        if ((Math.sin(a) > 0) !== front) continue;
        const rx = 60 * (1 + boost * 0.25), sx = x + Math.cos(a) * rx, sy = y + Math.sin(a) * 15 + Math.sin(t * 2 + i) * 3;
        crystal(ctx, sx, sy, 1.5, 6, Math.sin(t + i) * 0.5, hsl(170 + i * 25 + t * 20, 85, 78), '#ffffff', hsl(200 + i * 25, 70, 45));
      }
    }

    /**
     * Its head, an eagle's in profile: white going to ice blue, ruffled hackles at the nape, a deep gold
     * beak hooked at the tip over a lower jaw that opens as it strikes, a heavy brow over one fierce
     * glowing eye with the gape running back under it, a red third eye like a gem on its crown, and an
     * aurora crest streaming back.
     */
    function head(ctx, hx, hy, t, eye3, beak, glare) {
      ctx.save(); ctx.translate(hx, hy);
      // (The crest: ribbons of aurora streaming back from its crown.)
      for (let i = 0; i < 5; i++) {
        const w = Math.sin(t * 3 + i * 0.9) * 3, ex = -26 - i * 3, ey = -16 + i * 4.5 + w;
        const g = ctx.createLinearGradient(-4, -10, ex, ey); g.addColorStop(0, '#eafff6'); g.addColorStop(0.4, i % 2 ? '#6affb0' : '#5ad8ff'); g.addColorStop(1, 'rgba(140,110,255,0)');
        ctx.strokeStyle = g; ctx.lineCap = 'round'; ctx.lineWidth = 3.4 - i * 0.4;
        ctx.beginPath(); ctx.moveTo(-3, -10 + i * 1.6); ctx.quadraticCurveTo(-12 - i * 2, -18 + i * 2 - w, ex, ey); ctx.stroke();
      }
      // (Hackles: pointed feathers ruffled up at the back of its crown and its nape.)
      for (let row = 1; row >= 0; row--) for (let i = 0; i < 6; i++) {
        const u = i / 5, b = P(lerp(-3, -9.5, u) + row * 1.5, lerp(-10.5, 5, u) + row * 0.5);
        feather(ctx, b, 6.5 - row * 1.2 + Math.sin(u * Math.PI) * 1.5, lerp(3.4, 2.5, u) + Math.sin(t * 2.4 + i + row) * 0.05, 1.6, '#ffffff', row ? '#8ad8ff' : '#c8f0ff', 1, 0.7);
      }
      const shape = () => {
        ctx.moveTo(-10, 6);
        ctx.bezierCurveTo(-12, 0, -11, -8, -4, -10.5);
        ctx.bezierCurveTo(1, -12, 7, -11, 10.5, -8.6);
        ctx.lineTo(12.5, -7.6); ctx.lineTo(12, 1.8); ctx.lineTo(9, 3.5);
        ctx.bezierCurveTo(6, 7, 0, 9, -5, 8.5);
        ctx.closePath();
      };
      const g = ctx.createLinearGradient(0, -12, 0, 9); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#dcf2ff'); g.addColorStop(1, '#8ac8f0');
      blob(ctx, shape, g, null, 0, LW * 1.2);
      // (Fine feathers over the head, all lying back, and a soft blue shadow under the eye.)
      ctx.save(); ctx.beginPath(); shape(); ctx.clip();
      glow(ctx, 5, 0.5, 6, '#6ab8f0', 0.35);
      ctx.strokeStyle = '#7ab8e8'; ctx.lineWidth = 0.45; ctx.lineCap = 'round';
      for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
        const x = -9 + c * 3.4 + (r % 2) * 1.7 + Math.sin(r * 3 + c) * 0.6, y = -8.5 + r * 3.6 + Math.cos(r + c * 2) * 0.5;
        if (x > 3 && y < -2) continue;
        ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(x + 1.2, y - 0.8); ctx.quadraticCurveTo(x, y, x - 1.6, y + 0.9); ctx.stroke();
      }
      ctx.restore(); ctx.globalAlpha = 1;
      // (The lower jaw, behind the upper beak, opening as it strikes.)
      ctx.save(); ctx.translate(10, 2.6); ctx.rotate(beak * 0.35);
      blob(ctx, () => { ctx.moveTo(0, 0); ctx.lineTo(9.5, -0.4); ctx.quadraticCurveTo(8.6, 1.8, 6, 2.4); ctx.quadraticCurveTo(2, 2.6, 0, 1.8); ctx.closePath(); }, '#f0c860', '#b88020', 0.4, LW * 0.9);
      ctx.restore();
      // (The upper beak: deep at the base, arching down to a sharp dark hook.)
      const bg = ctx.createLinearGradient(12, -8, 22, 4); bg.addColorStop(0, '#fff0a8'); bg.addColorStop(0.5, '#ffc83a'); bg.addColorStop(1, '#c8801a');
      const upper = () => {
        ctx.moveTo(11.5, -7.8);
        ctx.bezierCurveTo(16, -8.6, 21, -7, 23.2, -2.4);
        ctx.bezierCurveTo(24.4, 0.2, 23.8, 3, 22, 4.4);
        ctx.bezierCurveTo(21.6, 2.6, 20.6, 1.6, 19, 1.6);
        ctx.lineTo(10, 2.4);
        ctx.closePath();
      };
      blob(ctx, upper, bg, null, 0, LW);
      ctx.save(); ctx.beginPath(); upper(); ctx.clip();
      ctx.globalAlpha = 0.55; ctx.fillStyle = '#7a4a0a'; ctx.beginPath(); ctx.arc(23.5, 3, 3.2, 0, TAU); ctx.fill();
      ctx.restore(); ctx.globalAlpha = 1;
      stroke(ctx, () => { ctx.moveTo(13.5, -7.2); ctx.bezierCurveTo(17, -7.6, 20.6, -6, 22.2, -2.6); }, '#ffffff', 0.8, 0.75);
      // (The cere at its base, with the nostril, and the gape running back under the eye.)
      blob(ctx, () => { ctx.moveTo(11.2, -8); ctx.quadraticCurveTo(14.4, -8.9, 15.6, -7.4); ctx.quadraticCurveTo(15.9, -4.4, 15, -1.6); ctx.quadraticCurveTo(12.8, -1.2, 11.2, -1.6); ctx.closePath(); }, '#ffe890', '#d8a840', 0.4, LW * 0.7);
      ell(ctx, 14.1, -5.4, 0.9, 0.55, '#5a3a10', 0, -0.3);
      stroke(ctx, () => { ctx.moveTo(10.6, 2.2); ctx.quadraticCurveTo(7.2, 1.8, 4.4, -0.8); }, INK, 0.8, 0.85);
      // (One fierce eye, ice blue and glowing, half under its brow.)
      const ex = 6.4, ey = -4.4, blink = (t * 0.6 + 0.7) % 5.3 < 0.12 ? 0.12 : 1;
      glow(ctx, ex, ey, 5 + glare * 7, '#5ae0ff', 0.55 + glare * 0.45);
      ell(ctx, ex, ey, 2.5, 2.5 * blink, rgrad(ctx, ex - 0.4, ey - 0.4, 2.6, [[0, '#ffffff'], [0.35, '#bff8ff'], [0.75, '#3ad8ff'], [1, '#1a6ab8']]), LW * 0.8);
      if (blink > 0.5) { dot(ctx, ex + 0.5, ey + 0.1, 1.15, '#08142a', 1); dot(ctx, ex - 0.3, ey - 0.8, 0.55, '#ffffff', 0.95); }
      blob(ctx, () => { ctx.moveTo(1.2, -6.4); ctx.quadraticCurveTo(6, -9.6, 11.6, -7.6); ctx.quadraticCurveTo(10, -6.2, 8.6, -6.1); ctx.quadraticCurveTo(5, -6.9, 1.2, -6.4); ctx.closePath(); }, '#ffffff', '#b8dcf8', 0.4, LW * 0.8);
      // (The third eye, a red gem on its crown, opening wide for its greatest attacks.)
      const o = 0.3 + 0.7 * eye3, tx = 1.2, ty = -10.4;
      glow(ctx, tx, ty, 4 + eye3 * 9, '#ff4a3a', 0.45 + eye3 * 0.55);
      blob(ctx, () => { ctx.moveTo(tx, ty - 2.4); ctx.quadraticCurveTo(tx + 2 * o, ty, tx, ty + 2.4); ctx.quadraticCurveTo(tx - 2 * o, ty, tx, ty - 2.4); ctx.closePath(); }, rgrad(ctx, tx, ty, 2.6, [[0, '#fff6c0'], [0.45, '#ffb43a'], [1, '#e0202a']]), null, 0, LW * 0.6);
      dot(ctx, tx, ty, 0.6 * o, '#3a0808', 0.9);
      ctx.restore();
    }

    /** The comet streaming from its back: a red and orange dust tail and a thin blue one beside it. */
    function tail(ctx, x, y, t, stream) {
      const n = 14, L = 30 + stream * 8, up = 20 - stream * 12;
      const pt = (u, off) => P(x - u * L, y - u * up + Math.sin(t * 3 - u * 4) * 4 * u + off * u);
      const ribbon = (off, w0, w1, stops, a) => {
        const top = [], bot = [];
        for (let i = 0; i <= n; i++) {
          const u = i / n, c = pt(u, off), d = pt(Math.min(1, u + 0.05), off), dx = d.x - c.x, dy = d.y - c.y, dl = Math.hypot(dx, dy) || 1, w = lerp(w0, w1, u);
          top.push(P(c.x - (dy / dl) * w, c.y + (dx / dl) * w)); bot.push(P(c.x + (dy / dl) * w, c.y - (dx / dl) * w));
        }
        const g = ctx.createLinearGradient(x, y, x - L, y - up); stops.forEach(([k, c]) => g.addColorStop(k, c));
        ctx.globalAlpha = a; ctx.fillStyle = g; ctx.beginPath();
        top.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
        for (let i = bot.length - 1; i >= 0; i--) ctx.lineTo(bot[i].x, bot[i].y);
        ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      };
      ribbon(-7, 1.5, 4, [[0, 'rgba(160,200,255,0.9)'], [0.5, 'rgba(90,130,255,0.5)'], [1, 'rgba(90,110,255,0)']], 0.8);
      ribbon(0, 3, 10, [[0, '#fff4d8'], [0.2, '#ffb44a'], [0.55, 'rgba(255,60,70,0.8)'], [1, 'rgba(200,20,80,0)']], 0.95);
      ribbon(0, 1.2, 4, [[0, '#ffffff'], [0.5, 'rgba(255,230,180,0.6)'], [1, 'rgba(255,200,160,0)']], 0.9);
      for (let i = 0; i < 6; i++) { const u = ((t * 0.7 + i / 6) % 1); const q = pt(u, Math.sin(i * 3.1) * 6); dot(ctx, q.x, q.y, 1.4 * (1 - u) + 0.3, i % 2 ? '#ffd86a' : '#ff6a4a', 0.9 * (1 - u)); }
    }

    GA.SPEC[ID] = {
      scale: 1, seed: 21.7, aura: '#5ad8ff',
      /** Elyrion, feet at (0, 0), about 100 high: drawn by hand rather than on the giants' skeleton. */
      draw(ctx, A, st) {
        const t = A.t || 0, g = (A.walk || 0) * TAU;
        const L = act(A, 'light'), C = act(A, 'third'), X = act(A, 'heavy'), U = act(A, 'ultimate');
        const moving = A.moving ? 1 : 0;
        // (Transcendence lifts it into the air as it winds up, and brings it down hard as it lands.)
        const rise = U.on ? (U.wind ? ease(U.k) * 22 : 22 * (1 - ease(Math.min(1, U.k * 3)))) : 0;
        const bob = Math.sin(t * 2.1) * 2 + (moving ? Math.abs(Math.sin(g)) * -3 : 0);
        const bx = -4, by = -46 + bob - rise - (A.lift || 0);
        const pitch = moving ? Math.sin(g * 2) * 0.04 : 0;
        const glare = Math.max(X.w, U.w, X.s, U.s);
        const shine = U.on ? (U.wind ? ease(U.k) : 1 - ease(Math.min(1, U.k * 2))) : 0;
        ctx.save();
        if (A.aim && A.aim.x < -3) ctx.scale(-1, 1);
        // ---- on the ground: its shadow, and a sigil ring turning under it
        ctx.globalAlpha = 0.35 * (1 - rise / 60); ctx.fillStyle = '#0a1430';
        ctx.beginPath(); ctx.ellipse(0, 0, 46 * (1 - rise / 80), 8, 0, 0, TAU); ctx.fill();
        ctx.save(); ctx.globalAlpha = 0.3 + 0.55 * shine + 0.15 * Math.sin(t * 2); ctx.strokeStyle = shine > 0.1 ? '#eafff6' : '#5ad8ff'; ctx.lineWidth = 1.4;
        ctx.setLineDash([6, 4, 1.5, 4]); ctx.lineDashOffset = -t * 14;
        ctx.beginPath(); ctx.ellipse(0, 0, 56 * (1 + shine * 0.3), 11 * (1 + shine * 0.3), 0, 0, TAU); ctx.stroke();
        ctx.setLineDash([]); ctx.globalAlpha *= 0.6; ctx.strokeStyle = '#6affb0';
        ctx.beginPath(); ctx.ellipse(0, 0, 44 * (1 + shine * 0.3), 8 * (1 + shine * 0.3), 0, 0, TAU); ctx.stroke();
        ctx.restore(); ctx.globalAlpha = 1;
        // (Its aura, blue and green, brighter as it gathers itself.)
        glow(ctx, bx, by - 16, 78 + shine * 30, '#3ac8ff', 0.28 + 0.3 * shine + 0.15 * glare);
        glow(ctx, bx - 6, by - 4, 56, '#5affb0', 0.2 + 0.2 * shine);
        ctx.save(); ctx.translate(bx, by); ctx.rotate(pitch); ctx.translate(-bx, -by);
        // ---- wing poses: at rest a slow ripple; galloping they beat; the lash swings them; the cross
        // spreads them into a cross; Transcendence throws them wide
        const flap = moving ? Math.sin(g * 2) * 0.28 : Math.sin(t * 2.4) * 0.1;
        const lash = -0.45 * L.w + 1.15 * L.s;
        const cross = Math.max(X.w, X.s), wide = Math.max(U.w, U.s);
        const wa = (rest, crossTo, wideTo, k = 1) => lerp(lerp(rest + flap * k + lash * k, crossTo, cross), wideTo, wide);
        const len = (l) => l * (1 + 0.12 * wide + 0.08 * cross);
        const sh = P(bx + 6, by - 14);
        // ---- behind the body: the far wings, the far halves of the rings, shards and comets
        ringHalf(ctx, bx, by - 2, 50 * (1 + shine * 0.35), 11, -0.12 + Math.sin(t * 0.5) * 0.05, '#ffd86a', t, 1.4 + shine * 6, false);
        ringHalf(ctx, bx, by - 4, 44 * (1 + shine * 0.35), 15, 0.5 + Math.sin(t * 0.4) * 0.1, '#7af0ff', t + 1, -1.1 - shine * 6, false);
        shards(ctx, bx, by + 2, t, false, shine);
        wing(ctx, P(sh.x + 5, sh.y - 2), len(54), wa(-1.85, -1.3, -1.25), 0.55, t, 1.7);
        wing(ctx, P(sh.x + 2, sh.y + 2), len(40), wa(-2.55, -2.9, -2.15, 0.7), 0.5, t, 2.6, 0.34);
        // (The far legs, darker.)
        const lg = (base, amp, off) => base + (moving ? Math.sin(g + off) * amp : 0);
        leg(ctx, P(bx + 18, by + 6), lg(Math.PI / 2 - 0.05, 0.55, Math.PI), lg(Math.PI / 2 + 0.08, 0.7, Math.PI + 0.6), true, true, t, 1);
        leg(ctx, P(bx - 19, by + 4), lg(Math.PI / 2 + 0.28, 0.5, 0), lg(Math.PI / 2 - 0.22, 0.6, -0.6), false, true, t, 2);
        // ---- the comet's tail
        tail(ctx, bx - 31, by - 4, t, moving);
        // ---- the body: the night sky, stars moving inside it, a prism for a heart
        const hd = P(bx + 34 + (C.on ? -2 * C.w : 0), by - 27 - 4 * C.w - 3 * U.w + Math.sin(t * 2.1 + 0.6) * 0.8);
        ctx.beginPath(); skyPath(ctx, bx, by); ctx.lineWidth = LW * 2.4; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
        const sky = ctx.createLinearGradient(0, by - 20, 0, by + 14); sky.addColorStop(0, '#2a1a6a'); sky.addColorStop(0.45, '#14286a'); sky.addColorStop(1, '#0e5a6a');
        ctx.fillStyle = sky; ctx.fill();
        ctx.save(); ctx.beginPath(); skyPath(ctx, bx, by); ctx.clip();
        glow(ctx, bx - 14 + Math.sin(t * 0.4) * 5, by - 3, 22, '#c86aff', 0.45);
        glow(ctx, bx + 6 + Math.cos(t * 0.3) * 4, by + 5, 20, '#3affc8', 0.35);
        const drift = (t * 1.5) % 60;
        const star = (s) => P(bx + ((s.u * 34 + 34 + drift) % 68) - 34, by + s.v * 14);
        for (const [a, b] of LINES) { const p = star(STARS[a]), q = star(STARS[b]); if (Math.abs(p.x - q.x) < 26) stroke(ctx, () => { ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); }, '#bfe8ff', 0.45, 0.35); }
        for (const s of STARS) { const p = star(s); (s.s > 1.2 ? sparkle : dot)(ctx, p.x, p.y, s.s, s.c, 0.35 + 0.65 * Math.abs(Math.sin(t * 1.8 + s.ph))); }
        // (Its back half is a lion's, with fur along its belly, on its rump and over the haunch.)
        ctx.strokeStyle = '#8ae8ff'; ctx.lineWidth = 0.6; ctx.lineCap = 'round';
        for (let i = 0; i < 10; i++) { const x = bx - 30 + i * 3.3, y = by + 9.5 + Math.sin(i * 1.7) * 1.2; ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.moveTo(x, y - 2.2); ctx.quadraticCurveTo(x - 1, y, x - 2, y + 2); ctx.stroke(); }
        for (let i = 0; i < 5; i++) { const y = by - 10 + i * 4; ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.moveTo(bx - 31, y); ctx.quadraticCurveTo(bx - 33.5, y + 1, bx - 34.5, y + 2.8); ctx.stroke(); }
        for (let i = 0; i < 6; i++) { const x = bx - 22 + i * 3, y = by - 12 + Math.abs(i - 2.5) * 0.8; ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 1.4, y + 1.2, x - 2.6, y + 1.4); ctx.stroke(); }
        ctx.globalAlpha = 0.45; ctx.strokeStyle = '#6ad0ff'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(bx - 12, by - 11); ctx.quadraticCurveTo(bx - 24, by - 6, bx - 25, by + 7); ctx.stroke();
        // (Its front half is an eagle's, in rows of feathers like scales, fading into the sky behind.)
        for (let r = 5; r >= 0; r--) for (let c = 0; c < 7; c++) {
          const x = bx + 3 + c * 4.4 + (r % 2) * 2.2, y = by - 15 + r * 4.6, f = clamp((x - (bx + 3)) / 16, 0, 1);
          if (f < 0.06) continue;
          ctx.globalAlpha = 0.92 * f; ctx.fillStyle = r < 2 ? '#eef9ff' : r < 4 ? '#d2efff' : '#b8e4ff';
          ctx.beginPath(); ctx.arc(x, y, 3.1, 0, Math.PI); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#5a9ad8'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.arc(x, y, 3.1, 0.15, Math.PI - 0.15); ctx.stroke();
        }
        // (Light along its back, and its whole body flaring white as Transcendence gathers.)
        ctx.globalAlpha = 0.55; ctx.strokeStyle = '#9af4ff'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(bx - 34, by - 2); ctx.bezierCurveTo(bx - 36, by - 16, bx - 22, by - 17, bx - 8, by - 14); ctx.bezierCurveTo(bx + 4, by - 12, bx + 14, by - 19, bx + 22, by - 13); ctx.stroke();
        if (shine > 0.02 || glare > 0.02) { ctx.globalAlpha = 0.5 * shine + 0.15 * glare; ctx.fillStyle = '#eafff6'; ctx.fillRect(bx - 50, by - 60, 110, 90); }
        ctx.restore(); ctx.globalAlpha = 1;
        // ---- its neck, an eagle's, feathered like its chest
        const nk = () => capsule(ctx, P(bx + 15, by - 3), P(hd.x - 4, hd.y + 4), 12.5, 7.2);
        const ng = ctx.createLinearGradient(hd.x, hd.y, bx + 14, by); ng.addColorStop(0, '#f4fcff'); ng.addColorStop(0.5, '#b8e4ff'); ng.addColorStop(1, '#6ab8f0');
        blob(ctx, nk, ng, null, 0, LW * 1.2);
        ctx.save(); ctx.beginPath(); nk(); ctx.clip();
        const nu = norm(P(bx + 15, by - 3), P(hd.x - 4, hd.y + 4));
        for (let j = 5; j >= 0; j--) for (let k = -2; k <= 2; k++) {
          const q = mixP(P(bx + 15, by - 3), P(hd.x - 4, hd.y + 4), j / 5), x = q.x - nu.y * k * 3.6 + (j % 2) * 1.6, y = q.y + nu.x * k * 3.6;
          ctx.globalAlpha = 0.8; ctx.strokeStyle = '#6aa8e0'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.arc(x, y, 2.4, 0.2, Math.PI - 0.2); ctx.stroke();
        }
        ctx.restore(); ctx.globalAlpha = 1;
        // ---- its ruff: three rows of long feathers round the base of the neck, flowing back and down
        for (let row = 2; row >= 0; row--) for (let i = 0; i < 7; i++) {
          const u = i / 6, base = P(lerp(hd.x - 8 + row * 2, bx + 20 - row * 1.5, u), lerp(hd.y + 4 + row * 2.5, by - 3 + row * 2, u) - Math.sin(u * Math.PI) * 3);
          feather(ctx, base, 11 - row * 1.8 + Math.sin(u * Math.PI) * 3, lerp(2.8, 1.85, u) + Math.sin(t * 2.2 + i + row) * 0.06, 2.8, '#ffffff', ['#6ad8ff', '#5affc0', '#b8f0ff'][row], 1, 0.8);
        }
        // (The prism heart: every colour in turn, beating.)
        const hx = bx + 17, hy = by + 1, beat = 0.5 + 0.5 * Math.pow(Math.abs(Math.sin(t * 2.6)), 6), hr = 4.6 + beat * 0.8 + glare * 1.5;
        glow(ctx, hx, hy, 12 + beat * 6 + glare * 10, hsl(t * 90, 90, 65), 0.55 + beat * 0.3 + glare * 0.3);
        blob(ctx, () => { ctx.moveTo(hx, hy - hr * 1.3); ctx.lineTo(hx + hr, hy); ctx.lineTo(hx, hy + hr * 1.3); ctx.lineTo(hx - hr, hy); ctx.closePath(); }, hsl(t * 90, 90, 72), null, 0, LW * 0.8);
        ctx.globalAlpha = 0.8; ctx.fillStyle = hsl(t * 90 + 120, 90, 70); ctx.beginPath(); ctx.moveTo(hx, hy - hr * 1.3); ctx.lineTo(hx + hr, hy); ctx.lineTo(hx, hy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = hsl(t * 90 + 240, 90, 70); ctx.beginPath(); ctx.moveTo(hx, hy + hr * 1.3); ctx.lineTo(hx - hr, hy); ctx.lineTo(hx, hy); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
        sparkle(ctx, hx - hr * 0.3, hy - hr * 0.5, 1.6 + beat, '#ffffff', 0.95);
        // (A setting of gold round the prism.)
        stroke(ctx, () => { ctx.moveTo(hx, hy - hr * 1.3 - 1.2); ctx.lineTo(hx + hr + 1.2, hy); ctx.lineTo(hx, hy + hr * 1.3 + 1.2); ctx.lineTo(hx - hr - 1.2, hy); ctx.closePath(); }, '#ffd86a', 0.9, 0.9);
        // ---- the near legs
        leg(ctx, P(bx + 14, by + 8), lg(Math.PI / 2 - 0.08, 0.55, 0), lg(Math.PI / 2 + 0.1, 0.7, 0.6), true, false, t, 3);
        leg(ctx, P(bx - 23, by + 6), lg(Math.PI / 2 + 0.3, 0.5, Math.PI), lg(Math.PI / 2 - 0.2, 0.6, Math.PI - 0.6), false, false, t, 4);
        // ---- its head, with the crown of comets round it
        const cc = P(hd.x - 2, hd.y - 16);
        const spent = C.rec ? (C.k < 0.5 ? 1 : 1 - (C.k - 0.5) * 2) : 0;
        crown(ctx, cc.x, cc.y, t, C.w, spent, false);
        head(ctx, hd.x, hd.y, t, Math.max(X.w, U.w, X.s, U.s, C.w * 0.6), Math.max(X.s, U.s, L.s * 0.5), glare);
        crown(ctx, cc.x, cc.y, t, C.w, spent, true);
        if (C.w > 0.05) glow(ctx, cc.x, cc.y, 16 + C.w * 16, '#ff3a3a', C.w * 0.6);
        // ---- in front: the near wings, the near halves of the rings, shards and sparks
        wing(ctx, P(sh.x, sh.y + 3), len(44), wa(-2.95, -3.05, -2.4, 0.7), 0.85, t, 0.4, 0.34);
        wing(ctx, P(sh.x - 1, sh.y - 1), len(58), wa(-2.05, -1.62, -1.75), 0.95, t, 0);
        ctx.restore();
        ringHalf(ctx, bx, by - 2, 50 * (1 + shine * 0.35), 11, -0.12 + Math.sin(t * 0.5) * 0.05, '#ffd86a', t, 1.4 + shine * 6, true);
        ringHalf(ctx, bx, by - 4, 44 * (1 + shine * 0.35), 15, 0.5 + Math.sin(t * 0.4) * 0.1, '#7af0ff', t + 1, -1.1 - shine * 6, true);
        shards(ctx, bx, by + 2, t, true, shine);
        for (const s of SPARKS) {
          const k = (t * s.sp + s.ph) % 1;
          sparkle(ctx, bx + Math.cos(s.a + t * 0.2) * s.r, by + 10 - s.h - k * 30, 1.2 + (1 - k) * 0.8, s.a > 3 ? '#b8ffd8' : '#bfe8ff', Math.sin(k * Math.PI) * 0.8);
        }
        // (The cross gathering: four rays of light growing out of its heart.)
        if (cross > 0.05) {
          for (let i = 0; i < 4; i++) {
            const a = i * (Math.PI / 2) + t * 0.6, r0 = 6, r1 = 20 + 40 * X.w;
            const gr = ctx.createLinearGradient(hx + Math.cos(a) * r0, hy + Math.sin(a) * r0, hx + Math.cos(a) * r1, hy + Math.sin(a) * r1);
            gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(90,255,190,0)');
            ctx.globalAlpha = cross * 0.85; ctx.strokeStyle = gr; ctx.lineWidth = 3; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(hx + Math.cos(a) * r0, hy + Math.sin(a) * r0); ctx.lineTo(hx + Math.cos(a) * r1, hy + Math.sin(a) * r1); ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      },
    };
  }

  return { ID, DATA, grant, has, count, progress, beastopedia, tagHtml };
})();
if (typeof window !== 'undefined') window.UNPARALLELED = UNPARALLELED;
