/**
 * Merge Beasts 1.7: World 10's warriors and its towers, drawn (shogunate.js has their numbers and
 * ways; shogunate_bosses_art.js draws the lords of the Shogunate).
 *
 * Drawn the same way as Worlds 7 to 9 (mutants_art.js, whose drawing tools these use): from shapes,
 * facing down the field towards your coin pile, feet at (0, 0), the warriors about 40 units tall,
 * every limb one joined shape. Each warrior's rhythm shows in how it moves: the ronin crouches and
 * grips its hilt as its draw comes near, the oni's club glows hotter with every blow, the drummer's
 * drum rings on each beat, the shinobi's arms blur through a flurry. The towers carry their
 * defenders on top, crack and smoke as they are worn down, open their gates as warriors march out,
 * and sink into a cloud of dust when they fall.
 */
const SHOGUN_ART = (() => {
  if (typeof MUTANT_ART === 'undefined') return null;
  const H = MUTANT_ART.H;
  const { shape, ell, stroke, vgrad, rgrad, chain, glow, gait, blow, shade, rgba, lerp, ease, clamp } = H;
  const TAU = Math.PI * 2;
  const lw = () => H.LW;
  const GOLD = '#ffd76a', VERM = '#c8282a', INK = '#1c1426', PAPER = '#f4f0e8', STEEL = '#dfe6f0';
  /** A move of a boss's under way: { on, wind (0 to 1), act, k }. */
  const mv = (A, kind) => { const m = A.m || {}; if (m.move !== kind) return { on: false, wind: 0, act: 0, k: 0 }; return { on: true, wind: m.stage === 'wind' ? ease(m.k) : 1, act: m.stage === 'act' ? m.k : 0, k: m.k }; };
  const surge = (x) => (x.on ? (x.act ? 1 - Math.min(1, x.act * 2.5) : x.wind) : 0);
  /** Draw something turned: fn() at (x, y), rotated by a. */
  const at = (ctx, x, y, a, fn) => { ctx.save(); ctx.translate(x, y); if (a) ctx.rotate(a); fn(); ctx.restore(); };
  /** A little hash for the stones, cracks and straws that must stay put from frame to frame. */
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  // ------------------------------------------------------------------ shared pieces
  /** A glowing alien eye with no outline (for the small ones, where an outline would swamp it). */
  function geye(ctx, x, y, rx, ry, col, slit = false) {
    glow(ctx, x, y, rx * 3.4, col, 0.5);
    ell(ctx, x, y, rx, ry, col, null);
    if (slit) ell(ctx, x, y, rx * 0.22, ry * 0.75, '#120a10', null);
    else ell(ctx, x + rx * 0.12, y + ry * 0.05, rx * 0.42, ry * 0.55, '#120a10', null);
    ell(ctx, x - rx * 0.35, y - ry * 0.35, rx * 0.26, ry * 0.24, '#ffffff', null);
  }
  /** The crest of the Celestial Shogunate: an eight-rayed star in a ring. */
  function mon(ctx, x, y, r, col = GOLD, back = null) {
    if (back) ell(ctx, x, y, r, r, back, null);
    stroke(ctx, col, Math.max(lw() * 0.6, r * 0.16), () => { ctx.arc(x, y, r * 0.84, 0, TAU); });
    shape(ctx, col, () => { for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 8, rr = i % 2 ? r * 0.2 : r * 0.6; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } }, null);
  }
  /** Lacquered plates laced in rows (a cuirass, a shoulder guard, a skirt panel): cx, the top y, half widths at top and bottom, height, rows. */
  function lamellar(ctx, cx, y0, wTop, wBot, h, rows, col, lace) {
    const lt = shade(col, 0.3), dk = shade(col, -0.38);
    shape(ctx, vgrad(ctx, y0, y0 + h, lt, col), () => { ctx.moveTo(cx - wTop, y0); ctx.lineTo(cx + wTop, y0); ctx.lineTo(cx + wBot, y0 + h); ctx.quadraticCurveTo(cx, y0 + h + h * 0.07, cx - wBot, y0 + h); });
    for (let i = 1; i < rows; i++) { const k = i / rows, y = y0 + h * k, w = lerp(wTop, wBot, k); stroke(ctx, dk, lw() * 0.7, () => { ctx.moveTo(cx - w, y); ctx.quadraticCurveTo(cx, y + h * 0.035, cx + w, y); }); }
    const n = Math.max(2, Math.round((wTop * 2) / 2.4));
    stroke(ctx, lace, lw() * 0.75, () => {
      for (let i = 0; i < rows; i++) { const k = (i + 0.5) / rows, y = y0 + h * k, w = lerp(wTop, wBot, k), dy = (h / rows) * 0.26; for (let j = 0; j < n; j++) { const x = cx - w + ((j + 0.5) * 2 * w) / n; ctx.moveTo(x, y - dy); ctx.lineTo(x, y + dy); } }
    });
  }
  /** A pole (a spear's shaft, a banner's staff): one capsule from (x1, y1) to (x2, y2). */
  const pole = (ctx, x1, y1, x2, y2, r, col) => chain(ctx, [{ x: x1, y: y1 }, { x: x2, y: y2 }], [r, r], col);
  /** A katana from the end of its hilt at (x, y) along angle a: a wrapped hilt, a gold guard, a curved blade and its temper line. */
  function katana(ctx, x, y, a, len, o = {}) {
    const w = o.w || len * 0.05, hl = len * 0.27, c = len * 0.045;
    at(ctx, x, y, a, () => {
      if (o.glow) glow(ctx, len * 0.62, -c, len * 0.55, o.glow, 0.4 * (o.glowK == null ? 1 : o.glowK));
      shape(ctx, vgrad(ctx, -w - c, w, '#ffffff', o.steel || STEEL), () => { ctx.moveTo(hl, -w * 0.55); ctx.quadraticCurveTo(hl + (len - hl) * 0.6, -w * 0.6 - c * 0.5, len, -c); ctx.quadraticCurveTo(hl + (len - hl) * 0.62, w * 0.62 - c * 0.45, hl, w * 0.55); });
      stroke(ctx, 'rgba(150,165,190,0.9)', lw() * 0.45, () => { for (let i = 0; i <= 10; i++) { const k = i / 10, px = lerp(hl + 0.6, len - 1.2, k), py = w * 0.22 - c * k * k * 0.9 + Math.sin(i * 1.9) * w * 0.12; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } });
      shape(ctx, '#20182a', () => { ctx.rect(0, -w * 0.72, hl, w * 1.44); });
      stroke(ctx, o.wrap || '#e8e0c8', lw() * 0.55, () => { for (let i = 0; i < 4; i++) { const x0 = hl * 0.04 + (i / 4) * hl * 0.9, x1 = x0 + hl * 0.11; ctx.moveTo(x0, -w * 0.62); ctx.lineTo(x1, w * 0.62); ctx.moveTo(x1, -w * 0.62); ctx.lineTo(x0, w * 0.62); } });
      ell(ctx, hl, 0, w * 0.42, w * 1.75, o.guard || GOLD);
      ell(ctx, 0, 0, w * 0.34, w * 0.78, o.guard || GOLD);
    });
  }
  /** A spear from its butt at (x, y) along angle a: a lacquered shaft, a gold collar, a leaf blade, a red tassel. */
  function yari(ctx, x, y, a, len, o = {}) {
    at(ctx, x, y, a, () => {
      pole(ctx, 0, 0, len - 5, 0, o.r || 0.75, o.shaft || '#3a2418');
      if (o.tassel !== false) shape(ctx, o.tassel || VERM, () => { ctx.moveTo(len - 6, -0.8); ctx.quadraticCurveTo(len - 8.5, -2.6, len - 10.5, -1.4 + Math.sin((o.t || 0) * 6) * 0.6); ctx.quadraticCurveTo(len - 8.4, 0.2, len - 6, 0.8); });
      ell(ctx, len - 5.4, 0, 0.9, 1.1, GOLD);
      shape(ctx, vgrad(ctx, -1.5, 1.5, '#ffffff', STEEL), () => { ctx.moveTo(len - 5, -1.1); ctx.quadraticCurveTo(len - 2.4, -1.6, len, 0); ctx.quadraticCurveTo(len - 2.4, 1.6, len - 5, 1.1); });
      stroke(ctx, 'rgba(140,155,180,0.9)', lw() * 0.45, () => { ctx.moveTo(len - 4.6, 0); ctx.lineTo(len - 0.8, 0); });
      ell(ctx, 0, 0, 0.85, 0.85, GOLD);
    });
  }
  /** A paper talisman: a slip with a red seal and black brushwork. */
  function ofuda(ctx, x, y, a, s, glowCol) {
    at(ctx, x, y, a, () => {
      if (glowCol) glow(ctx, 0, 0, s * 3, glowCol, 0.5);
      shape(ctx, PAPER, () => { ctx.rect(-s * 0.5, -s * 1.3, s, s * 2.6); }, INK, lw() * 0.5);
      ell(ctx, 0, -s * 0.72, s * 0.26, s * 0.26, VERM, null);
      stroke(ctx, INK, lw() * 0.55, () => { ctx.moveTo(-s * 0.22, -s * 0.25); ctx.lineTo(s * 0.22, -s * 0.05); ctx.lineTo(-s * 0.18, s * 0.3); ctx.lineTo(s * 0.2, s * 0.55); ctx.moveTo(0, s * 0.62); ctx.lineTo(0, s * 1.05); });
    });
  }
  /** Feet: split-toed socks (tabi), tall wooden clogs (geta), or an alien's bare claws. */
  function footwear(ctx, x, y, kind, skin) {
    if (kind === 'bare') { ell(ctx, x, y - 0.9, 2.2, 1.2, skin); for (let k = -1; k <= 1; k++) shape(ctx, '#efe6cc', () => { ctx.moveTo(x + k * 1.3 - 0.4, y - 0.3); ctx.lineTo(x + k * 1.5, y + 1); ctx.lineTo(x + k * 1.3 + 0.4, y - 0.3); }, INK, lw() * 0.4); return; }
    const sock = kind === 'dark' ? '#2a2432' : '#f0ece4';
    if (kind === 'geta') { shape(ctx, '#8a5a32', () => { ctx.rect(x - 2.3, y - 1.1, 4.6, 1.1); }); shape(ctx, '#6a4224', () => { ctx.rect(x - 1.9, y, 1, 1.2); ctx.rect(x + 0.9, y, 1, 1.2); }); y -= 1.1; }
    ell(ctx, x, y - 1, 2.1, 1.25, sock);
    stroke(ctx, shade(sock, -0.35), lw() * 0.5, () => { ctx.moveTo(x - 0.5, y - 1.9); ctx.lineTo(x - 0.5, y - 0.2); });
    if (kind !== 'geta' && kind !== 'dark') stroke(ctx, '#8a6a3a', lw() * 0.6, () => { ctx.moveTo(x - 1.9, y - 0.2); ctx.lineTo(x + 1.9, y - 0.2); });
  }
  /**
   * Wide pleated trousers (hakama), each leg one shape swinging with its stride; the feet beneath.
   * y0: the waist; w: half the width there.
   */
  function hakama(ctx, g, y0, w, col, o = {}) {
    const dk = shade(col, -0.32), lt = shade(col, 0.18), lift = o.lift == null ? 2.6 : o.lift, flare = o.flare || 1.35, stride = o.stride == null ? 1.6 : o.stride;
    const legs = [-1, 1].map((sd) => { const s = sd * g.s, up = Math.max(0, s) * lift; return { sd, up, fx: sd * w * 0.52 + s * stride }; });
    for (const L of legs) footwear(ctx, L.fx, -L.up, o.foot || 'tabi', o.skin);
    for (const { sd, up, fx } of legs) {
      const hem = -2.3 - up - (o.foot === 'geta' ? 1.1 : 0), hw = w * 0.56 * flare;
      shape(ctx, vgrad(ctx, y0, hem, sd < 0 ? lt : col, sd < 0 ? col : dk), () => {
        ctx.moveTo(sd * 0.2, y0); ctx.lineTo(sd * w, y0);
        ctx.quadraticCurveTo(sd * w * 1.12, lerp(y0, hem, 0.6), fx + sd * hw, hem);
        ctx.quadraticCurveTo(fx, hem + 0.9, fx - sd * hw * 0.85, hem + 0.2);
        ctx.quadraticCurveTo(sd * 0.6, lerp(y0, hem, 0.45), sd * 0.2, y0 + (hem - y0) * 0.22);
      });
      stroke(ctx, dk, lw() * 0.6, () => { for (const k of [0.35, 0.7]) { ctx.moveTo(sd * w * k, y0 + 0.6); ctx.lineTo(fx + sd * hw * (k * 1.4 - 0.45), hem - 0.4); } });
    }
  }
  /** Tight shinobi trousers or bare legs: one jointed shape each, knees bent. */
  function legsBent(ctx, g, hipY, w, col, o = {}) {
    for (const sd of [-1, 1]) {
      const s = sd * g.s, up = Math.max(0, s) * (o.lift || 3);
      const hip = { x: sd * w, y: hipY }, ft = { x: sd * (w + 1.2) + s * (o.stride || 2), y: -1.2 - up }, knee = { x: (hip.x + ft.x) / 2 + sd * (o.knee || 2.2), y: lerp(hipY, ft.y, 0.5) - up * 0.3 };
      chain(ctx, [hip, knee, ft], [o.r || 2.2, (o.r || 2.2) * 0.85, (o.r || 2.2) * 0.62], sd < 0 ? shade(col, 0.1) : col);
      if (o.wrap) stroke(ctx, o.wrap, lw() * 0.6, () => { for (let k = 0; k < 3; k++) { const p = 0.35 + k * 0.18, x = lerp(knee.x, ft.x, p), y = lerp(knee.y, ft.y, p); ctx.moveTo(x - 1.6, y - 0.4); ctx.lineTo(x + 1.6, y + 0.4); } });
      footwear(ctx, ft.x, ft.y + 1.2, o.foot || 'dark', o.skin);
    }
  }
  /** An arm: one shape from shoulder to wrist in its sleeve, a wide hanging sleeve behind if asked, the hand. */
  function arm(ctx, sh, el, hd, r, sleeve, skin, o = {}) {
    if (o.hang) {
      const d = o.hang;
      shape(ctx, vgrad(ctx, sh.y, el.y + d, shade(sleeve, 0.15), shade(sleeve, -0.25)), () => { ctx.moveTo(sh.x, sh.y + r * 0.4); ctx.lineTo(el.x, el.y + r * 0.4); ctx.quadraticCurveTo(el.x + (el.x - sh.x) * 0.2, el.y + d, lerp(sh.x, el.x, 0.4), el.y + d * 0.9); ctx.quadraticCurveTo(sh.x - (el.x - sh.x) * 0.1, sh.y + d * 0.6, sh.x, sh.y + r * 0.4); });
    }
    const bare = o.bare;
    chain(ctx, [sh, el, hd], [r, r * 0.86, r * 0.66], bare ? skin : sleeve);
    if (o.cuff) ell(ctx, lerp(el.x, hd.x, 0.78), lerp(el.y, hd.y, 0.78), r * 0.78, r * 0.62, o.cuff);
    if (o.hand !== false) ell(ctx, hd.x, hd.y, r * 0.82, r * 0.76, skin);
  }
  /** A flat lacquered war hat (jingasa) whose rim sits at y, half r wide, the crest at its front. */
  function jingasa(ctx, x, y, r, col, trim, h = 0.55) {
    const lt = shade(col, 0.35), dk = shade(col, -0.4);
    ell(ctx, x, y + r * 0.04, r * 0.98, r * 0.2, dk);
    shape(ctx, vgrad(ctx, y - r * h, y, lt, col), () => { ctx.moveTo(x - r, y); ctx.quadraticCurveTo(x - r * 0.42, y - r * h * 0.55, x, y - r * h); ctx.quadraticCurveTo(x + r * 0.42, y - r * h * 0.55, x + r, y); ctx.quadraticCurveTo(x, y + r * 0.2, x - r, y); });
    stroke(ctx, trim, lw() * 0.7, () => { ctx.moveTo(x - r * 0.97, y + 0.1); ctx.quadraticCurveTo(x, y + r * 0.19, x + r * 0.97, y + 0.1); });
    mon(ctx, x, y - r * h * 0.42, r * 0.19, trim);
  }
  /** A deep straw hat (kasa): woven, its brim hiding the eyes in shadow. */
  function kasa(ctx, x, y, r, h = 0.85, tilt = 0) {
    at(ctx, x, y, tilt, () => {
      const st = '#d8b870', dk = '#8a6a3a';
      ell(ctx, 0, r * 0.05, r * 0.98, r * 0.24, '#5a4424');
      shape(ctx, vgrad(ctx, -r * h, 0, '#f0d898', st), () => { ctx.moveTo(-r, 0); ctx.quadraticCurveTo(-r * 0.35, -r * h * 0.45, 0, -r * h); ctx.quadraticCurveTo(r * 0.35, -r * h * 0.45, r, 0); ctx.quadraticCurveTo(0, r * 0.26, -r, 0); });
      stroke(ctx, dk, lw() * 0.5, () => { for (let i = -4; i <= 4; i++) { ctx.moveTo(0, -r * h); ctx.lineTo(i * r * 0.23, r * 0.1 - Math.abs(i) * r * 0.012); } });
      stroke(ctx, rgba('#8a6a3a', 0.7), lw() * 0.45, () => { for (const k of [0.35, 0.65]) { ctx.moveTo(-r * k * 1.05, -r * h * (1 - k) * 0.95); ctx.quadraticCurveTo(0, -r * h * (1 - k) * 0.95 + r * 0.06, r * k * 1.05, -r * h * (1 - k) * 0.95); } });
      // (A torn notch in the brim.)
      shape(ctx, '#5a4424', () => { ctx.moveTo(r * 0.55, r * 0.1); ctx.lineTo(r * 0.62, -r * 0.08); ctx.lineTo(r * 0.7, r * 0.12); }, null);
    });
  }
  /** A rising mote of red-gold: a warrior quickened by a drum or a war fan. */
  function hasteFx(ctx, A, R) {
    const t = A.t;
    for (let i = 0; i < 5; i++) {
      const k = (t * 0.9 + i / 5) % 1, a = i * 2.4 + t * 0.6;
      const was = ctx.globalAlpha; ctx.globalAlpha = was * 0.8 * (1 - k);
      shape(ctx, i % 2 ? '#ffd76a' : '#ff5a3a', () => { const x = Math.cos(a) * R * 0.75, y = -2 - k * R * 1.6; ctx.moveTo(x, y - 1.6); ctx.lineTo(x + 0.6, y); ctx.lineTo(x, y + 1.6); ctx.lineTo(x - 0.6, y); }, null);
      ctx.globalAlpha = was;
    }
    const was = ctx.globalAlpha; ctx.globalAlpha = was * (0.45 + 0.2 * Math.sin(t * 9));
    stroke(ctx, '#ff7a3a', lw() * 1.2, () => { ctx.ellipse(0, 0, R * 0.8, R * 0.22, 0, 0, TAU); });
    ctx.globalAlpha = was;
  }
  /** A great warrior's banner (sashimono) on a staff from its back: the Shogunate's crest, waving. */
  function sashimono(ctx, P, A, x = 4, y0 = -27, top = -58) {
    const t = A.t, wv = Math.sin(t * 3.4) * 0.9;
    pole(ctx, x, y0, x, top, 0.55, '#2a1a14');
    shape(ctx, vgrad(ctx, top + 1, top + 21, shade(P.cloth, 0.2), shade(P.cloth, -0.2)), () => { ctx.moveTo(x + 0.4, top + 1.5); ctx.lineTo(x + 7, top + 1.5 + wv * 0.3); ctx.quadraticCurveTo(x + 7.4 + wv, top + 11, x + 7 + wv * 1.4, top + 21); ctx.lineTo(x + 0.4, top + 20); });
    mon(ctx, x + 3.8 + wv * 0.4, top + 7.5, 2.4, GOLD);
    stroke(ctx, GOLD, lw() * 0.6, () => { ctx.moveTo(x + 0.4, top + 1.5); ctx.lineTo(x + 7, top + 1.5 + wv * 0.3); });
  }
  /** Around any warrior: its banner if a great one, the red-gold of a haste. */
  const wrap = (fn, R = 12) => (ctx, P, look, A) => {
    const m = A.m || {};
    if (m.big) sashimono(ctx, P, A);
    if (m.haste) glow(ctx, 0, -18, R * 1.8, '#ff6a3a', 0.25);
    fn(ctx, P, look, A);
    if (m.haste) hasteFx(ctx, A, R);
  };

  // ------------------------------------------------------------------ Star Ashigaru
  /** A foot soldier: four eyes under a lacquered hat, a red cuirass laced in gold, a spear taller than itself. */
  function ashigaru(ctx, P, look, A) {
    const t = A.t, g = gait(A, 1.0), b = blow(A.atk);
    const skin = P.skin, red = P.cloth, gold = P.trim, lt = shade(skin, 0.3), navy = '#2a2438';
    ctx.save(); ctx.translate(0, -g.bob * 1.1);
    const aim = ease(Math.max(b.wind, b.hit));
    const ang = lerp(-1.45, 0.42, aim), dx = Math.cos(ang), dy = Math.sin(ang);
    const push = b.hit * 6 - b.wind * 4;
    const grip = { x: 8.5 + dx * push, y: -19 + dy * push };
    hakama(ctx, g, -12, 5.2, navy, { lift: 2.4 });
    for (const x of [-4, 0, 4]) lamellar(ctx, x, -17.2, 2.1, 2.4, 6, 3, shade(red, -0.12), gold);
    lamellar(ctx, 0, -29.5, 6.4, 5.6, 12.6, 5, red, gold);
    ell(ctx, 0, -16.6, 5.8, 1.1, '#2a1a14');
    // Shoulder guards.
    for (const sd of [-1, 1]) at(ctx, sd * 7.3, -29, sd * 0.25, () => lamellar(ctx, 0, 0, 2.4, 2.8, 5.2, 3, red, gold));
    // The left arm: on the hip, or forward on the shaft for the thrust.
    const two = { x: grip.x - dx * 7, y: grip.y - dy * 7 };
    const lh = { x: lerp(-8, two.x, aim), y: lerp(-16.4, two.y, aim) };
    arm(ctx, { x: -6.6, y: -26.6 }, { x: lerp(-9.6, -3, aim), y: lerp(-21.6, -20, aim) }, lh, 1.9, '#3a3048', skin, { cuff: '#2a2232' });
    yari(ctx, grip.x - dx * 15, grip.y - dy * 15, ang, 48, { t });
    if (b.hit > 0.5) glow(ctx, grip.x + dx * 32, grip.y + dy * 32, 5, '#ffffff', b.hit * 0.8);
    if (aim > 0.3) ell(ctx, lh.x, lh.y, 1.55, 1.45, skin);
    arm(ctx, { x: 6.6, y: -26.6 }, { x: lerp(10, 9, aim), y: lerp(-22, -21, aim) + push * 0.2 }, grip, 1.9, '#3a3048', skin, { cuff: '#2a2232' });
    // The head: teal, four eyes, two feelers out from under the hat.
    ell(ctx, 0, -30.4, 2.2, 1.6, shade(skin, -0.2));
    ell(ctx, 0, -33, 4.4, 4, vgrad(ctx, -37, -29, lt, skin));
    for (const sd of [-1, 1]) {
      chain(ctx, [{ x: sd * 3, y: -36 }, { x: sd * 6, y: -38.4 + Math.sin(t * 4 + sd) * 0.6 }, { x: sd * 8.2, y: -41 + Math.sin(t * 4 + sd) }], [0.45, 0.35, 0.25], shade(skin, -0.25));
      glow(ctx, sd * 8.2, -41 + Math.sin(t * 4 + sd), 2.2, P.eye, 0.6); ell(ctx, sd * 8.2, -41 + Math.sin(t * 4 + sd), 0.6, 0.6, P.eye, null);
      geye(ctx, sd * 1.75, -33.6, 0.95, 0.85, P.eye);
      geye(ctx, sd * 1.25, -31.7, 0.55, 0.5, P.eye);
    }
    stroke(ctx, INK, lw() * 0.6, () => { ctx.moveTo(-1.4, -30); ctx.quadraticCurveTo(0, -29.4, 1.4, -30); });
    stroke(ctx, '#2a1a14', lw() * 0.5, () => { ctx.moveTo(-3.6, -35.6); ctx.lineTo(-2.4, -30.2); ctx.moveTo(3.6, -35.6); ctx.lineTo(2.4, -30.2); });
    jingasa(ctx, 0, -36.2, 8.6, '#1e1620', gold);
    ctx.restore();
  }

  // ------------------------------------------------------------------ Spirit Wisp
  /** A ghost-flame with teeth: a teardrop of cold fire, a curling tail, a jagged grin that lunges. */
  function wisp(ctx, P, look, A) {
    const t = A.t, b = blow(A.atk);
    const core = P.skin, deep = P.cloth;
    const fl = Math.sin(t * 7), bob = Math.sin(t * 3.1) * 1.6, lunge = b.hit;
    ctx.save(); ctx.translate(0, -15 + bob + lunge * 3); ctx.scale(1 + lunge * 0.18, 1 + lunge * 0.18);
    glow(ctx, 0, -2, 17, core, 0.45);
    chain(ctx, [{ x: 0, y: -3 }, { x: fl * 1.4 - 2, y: -9 }, { x: fl * 2.4 + 1, y: -13.5 }, { x: fl * 3.2 + 3.4, y: -17 }], [5.2, 3.4, 1.9, 0.5], rgba(core, 0.92), { lineCol: deep });
    shape(ctx, rgrad(ctx, 0, -1, 7.5, '#ffffff', core), () => { ctx.moveTo(0, -9); ctx.bezierCurveTo(5, -7, 7.2, -2, 6.4, 1.6); ctx.quadraticCurveTo(5, 6, 0, 6.4); ctx.quadraticCurveTo(-5, 6, -6.4, 1.6); ctx.bezierCurveTo(-7.2, -2, -5, -7, 0, -9); }, deep);
    for (const sd of [-1, 1]) shape(ctx, rgba('#ffffff', 0.85), () => { const k = Math.sin(t * 9 + sd * 2) * 0.8; ctx.moveTo(sd * 3.4, -5.6); ctx.quadraticCurveTo(sd * (5.4 + k), -9, sd * (4.2 + k), -11); ctx.quadraticCurveTo(sd * 4, -8, sd * 2.2, -6.4); }, null);
    // Hollow eyes, a jagged grin opening wide as it bites.
    for (const sd of [-1, 1]) { shape(ctx, '#0a1424', () => { ctx.moveTo(sd * 1, -2.6); ctx.quadraticCurveTo(sd * 3.6, -4.4, sd * 4, -1.4); ctx.quadraticCurveTo(sd * 2.6, -0.6, sd * 1, -2.6); }, null); ell(ctx, sd * 2.8, -2, 0.55, 0.55, '#ffffff', null); }
    const open = 1.2 + lunge * 2.6;
    shape(ctx, '#0a1424', () => { ctx.moveTo(-3.6, 1.4); ctx.quadraticCurveTo(0, 1.4 + open * 1.6, 3.6, 1.4); ctx.quadraticCurveTo(0, 2.2, -3.6, 1.4); }, null);
    shape(ctx, '#ffffff', () => { for (let i = 0; i < 5; i++) { const x = -2.8 + i * 1.4; ctx.moveTo(x - 0.5, 1.7); ctx.lineTo(x, 1.7 + open * 0.7); ctx.lineTo(x + 0.5, 1.7); } }, null);
    for (let i = 0; i < 3; i++) { const a = t * 2.4 + (i * TAU) / 3; ell(ctx, Math.cos(a) * 9, -1 + Math.sin(a) * 3, 0.7, 0.7, '#ffffff', null); }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Void Shinobi
  /** A three-eyed alien in black: a hood, a red scarf streaming behind, a sword on its back, a kunai in each hand. */
  function shinobi(ctx, P, look, A) {
    const t = A.t, g = gait(A, 1.6), b = blow(A.atk);
    const garb = P.cloth, skin = P.skin, red = P.trim, lt = shade(garb, 0.35);
    ctx.save(); ctx.translate(0, -g.bob * 1.6 + 1.2);
    // The scarf: two long tails streaming out to one side as it runs.
    for (const k of [1, 0]) { const pts = []; for (let i = 0; i < 7; i++) pts.push({ x: -2 - i * 2.5 - k * 0.6, y: -28.6 + k * 1.6 - i * 0.6 + Math.sin(t * 9 + i * 0.9 + k * 1.3) * i * 0.42 }); chain(ctx, pts, [1.3, 1.3, 1.2, 1.1, 0.95, 0.75, 0.4], k ? shade(red, -0.25) : red); }
    // The sword on its back, its hilt over the left shoulder.
    pole(ctx, -3, -22, -8.5, -36.5, 0.7, '#14101a'); ell(ctx, -6.8, -32, 1.4, 0.5, GOLD, INK, -1.2);
    legsBent(ctx, g, -14, 2.6, garb, { r: 2.1, wrap: '#4a4058', stride: 2.6, lift: 3.4 });
    // A slim body, the kimono's overlap, a dark red sash.
    shape(ctx, vgrad(ctx, -29, -13, lt, garb), () => { ctx.moveTo(-5.4, -27.6); ctx.quadraticCurveTo(0, -30, 5.4, -27.6); ctx.lineTo(4.4, -13.4); ctx.quadraticCurveTo(0, -12, -4.4, -13.4); });
    stroke(ctx, shade(garb, 0.5), lw() * 0.6, () => { ctx.moveTo(-3, -28.6); ctx.lineTo(1.6, -18); ctx.moveTo(3, -28.6); ctx.lineTo(0.4, -23.6); });
    shape(ctx, shade(red, -0.3), () => { ctx.rect(-4.8, -18.4, 9.6, 2.6); });
    shape(ctx, red, () => { ctx.moveTo(-3.6, -29.4); ctx.quadraticCurveTo(0, -27.6, 3.6, -29.4); ctx.lineTo(3.4, -27.6); ctx.quadraticCurveTo(0, -26, -3.4, -27.6); });
    // Arms: the right one stabbing forward on a blow, the left ready; ghost arms blur behind them in a flurry.
    const kunai = (hd, a) => at(ctx, hd.x, hd.y, a, () => { ell(ctx, -1.7, 0, 0.8, 0.8, null, GOLD, 0, lw() * 0.7); shape(ctx, '#2a2432', () => { ctx.rect(-1, -0.45, 2, 0.9); }); shape(ctx, vgrad(ctx, -1.2, 1.2, '#ffffff', STEEL), () => { ctx.moveTo(1, 0); ctx.lineTo(2.6, -1.1); ctx.lineTo(5.6, 0); ctx.lineTo(2.6, 1.1); }); });
    const arms = (k, alpha) => {
      const was = ctx.globalAlpha; ctx.globalAlpha = was * alpha;
      const rh = { x: lerp(7.6, 4.6, k), y: lerp(-18.6, -9.6, k) }, lk = b.p < 0 ? 0 : 1 - k, lh = { x: lerp(-7.4, -4, lk), y: lerp(-19.6, -11.6, lk) };
      arm(ctx, { x: 5, y: -26.6 }, { x: lerp(8.6, 7.4, k), y: lerp(-22.4, -18.4, k) }, rh, 1.5, garb, skin);
      kunai(rh, lerp(-0.6, 1.25, k));
      arm(ctx, { x: -5, y: -26.6 }, { x: -8.4, y: -22.6 }, lh, 1.5, garb, skin);
      kunai(lh, Math.PI + lerp(0.6, -0.9, lk));
      ctx.globalAlpha = was;
    };
    if (b.p >= 0) { arms(clamp(b.hit + 0.5, 0, 1), 0.25); arms(clamp(b.hit - 0.4, 0, 1), 0.3); }
    arms(Math.max(b.hit, b.wind * 0.2), 1);
    // The head: hood, a band of lavender skin and three red eyes in a row.
    shape(ctx, vgrad(ctx, -38, -28, lt, garb), () => { ctx.moveTo(0, -38.4); ctx.bezierCurveTo(5.4, -38.4, 5.6, -31.6, 4.4, -29); ctx.quadraticCurveTo(0, -27.4, -4.4, -29); ctx.bezierCurveTo(-5.6, -31.6, -5.4, -38.4, 0, -38.4); });
    shape(ctx, skin, () => { ctx.moveTo(-4.2, -34.6); ctx.quadraticCurveTo(0, -35.4, 4.2, -34.6); ctx.lineTo(4, -32.2); ctx.quadraticCurveTo(0, -31.6, -4, -32.2); });
    geye(ctx, -2.3, -33.4, 0.8, 0.6, P.eye, true); geye(ctx, 0, -33.6, 1, 0.75, P.eye, true); geye(ctx, 2.3, -33.4, 0.8, 0.6, P.eye, true);
    const knot = Math.sin(t * 10) * 0.8;
    shape(ctx, garb, () => { ctx.moveTo(3.6, -37); ctx.quadraticCurveTo(7, -39 + knot, 8.6, -37.6 + knot); ctx.quadraticCurveTo(6.6, -37.2, 4.2, -35.6); });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Yumi Archer
  /** An archer with a bow taller than itself: the string drawn back to its cheek, a quiver at its hip. */
  function yumi(ctx, P, look, A) {
    const t = A.t, g = gait(A, 0.9), b = blow(A.atk);
    const skin = P.skin, navy = P.cloth, gold = P.trim, lt = shade(skin, 0.3);
    ctx.save(); ctx.translate(0, -g.bob);
    hakama(ctx, g, -13, 5, navy, { lift: 2.2 });
    // A quiver on the right hip, its feathered arrows over the right shoulder.
    at(ctx, 7.4, -18, 0.35, () => { shape(ctx, vgrad(ctx, -14, 4, '#3a2a1a', '#1e140c'), () => { ctx.rect(-1.8, -14, 3.6, 17); }); for (let i = 0; i < 3; i++) { const x = -1 + i; pole(ctx, x, -14, x + 0.4, -18.4, 0.3, '#c8b088'); shape(ctx, i === 1 ? VERM : PAPER, () => { ctx.moveTo(x + 0.4, -18.4); ctx.lineTo(x - 0.5, -21.6); ctx.lineTo(x + 1.2, -21.4); }, INK, lw() * 0.4); } });
    shape(ctx, vgrad(ctx, -29, -13, shade(navy, 0.3), navy), () => { ctx.moveTo(-5.6, -28); ctx.quadraticCurveTo(0, -30.4, 5.6, -28); ctx.lineTo(4.8, -13); ctx.quadraticCurveTo(0, -12, -4.8, -13); });
    stroke(ctx, shade(navy, 0.55), lw() * 0.6, () => { ctx.moveTo(-3, -29); ctx.lineTo(1.4, -19); ctx.moveTo(3, -29); ctx.lineTo(0.6, -24.6); });
    shape(ctx, shade(navy, -0.45), () => { ctx.moveTo(-4.8, -26.2); ctx.quadraticCurveTo(-2.4, -26.8, -1.4, -25.6); ctx.lineTo(-1.8, -22); ctx.quadraticCurveTo(-3.4, -21.4, -4.6, -22.2); });
    shape(ctx, gold, () => { ctx.rect(-4.9, -17.6, 9.8, 2.2); });
    // The bow: grip in the left hand out in front, longer above than below; the string drawn as it winds.
    const draw = b.p < 0 ? b.wind : 0, snap = b.p >= 0 ? 1 - Math.min(1, b.p * 3) : 0;
    const gx = -9.4, gy = -22.6, flex = 1 + draw * 0.9;
    const top = { x: gx + 2.4 + draw * 1.2, y: gy - 28 + draw * 1.4 }, bot = { x: gx + 2 + draw * 0.8, y: gy + 15 - draw * 0.8 };
    const nock = { x: lerp(gx + 1.4, 3.6, draw), y: lerp(gy - 1, -29, draw) };
    arm(ctx, { x: -5.4, y: -26.8 }, { x: -8.4, y: -24.6 }, { x: gx, y: gy }, 1.75, navy, skin);
    stroke(ctx, INK, lw() * 2.6 + 1.2, () => { ctx.moveTo(top.x, top.y); ctx.quadraticCurveTo(gx - 5.6 * flex, gy - 13, gx - 0.6, gy); ctx.quadraticCurveTo(gx - 4 * flex, gy + 8, bot.x, bot.y); });
    stroke(ctx, '#4a2a1a', 1.5, () => { ctx.moveTo(top.x, top.y); ctx.quadraticCurveTo(gx - 5.6 * flex, gy - 13, gx - 0.6, gy); ctx.quadraticCurveTo(gx - 4 * flex, gy + 8, bot.x, bot.y); });
    ell(ctx, gx - 0.6, gy, 1.2, 1.7, '#e8e0c8');
    stroke(ctx, '#f4f0e8', lw() * 0.55, () => { ctx.moveTo(top.x, top.y); ctx.lineTo(nock.x, nock.y); ctx.lineTo(bot.x, bot.y); });
    if (draw > 0.05) { const ax = gx - nock.x, ay = gy - nock.y, d = Math.hypot(ax, ay) || 1; pole(ctx, nock.x, nock.y, gx + (ax / d) * 5, gy + (ay / d) * 5, 0.32, '#c8b088'); shape(ctx, STEEL, () => { const tx = gx + (ax / d) * 7.4, ty = gy + (ay / d) * 7.4; ctx.moveTo(tx, ty); ctx.lineTo(gx + (ax / d) * 5 - (ay / d) * 0.8, gy + (ay / d) * 5 + (ax / d) * 0.8); ctx.lineTo(gx + (ax / d) * 5 + (ay / d) * 0.8, gy + (ay / d) * 5 - (ax / d) * 0.8); }); }
    if (snap > 0) { const was = ctx.globalAlpha; ctx.globalAlpha = was * snap; stroke(ctx, '#ffffff', lw() * 0.9, () => { ctx.moveTo(gx - 3, gy + 2); ctx.lineTo(gx - 14, gy + 12); }); ctx.globalAlpha = was; }
    arm(ctx, { x: 5.4, y: -26.8 }, { x: lerp(8.6, 7.4, draw), y: lerp(-21.6, -26.6, draw) }, { x: lerp(5.6, nock.x, Math.max(draw, 0.15)), y: lerp(-18.6, nock.y, Math.max(draw, 0.15)) }, 1.75, navy, skin);
    // The head: mint, two great amber eyes, a fin for a crest, a headband with the Shogunate's star.
    ell(ctx, 0, -30.4, 2, 1.5, shade(skin, -0.2));
    shape(ctx, gold, () => { ctx.moveTo(-1, -36.6); ctx.quadraticCurveTo(-0.4, -42.6 + Math.sin(t * 3) * 0.4, 2.4, -43.4); ctx.quadraticCurveTo(1.6, -40, 1.4, -36.6); });
    ell(ctx, 0, -33.2, 4.2, 4.1, vgrad(ctx, -37.4, -29, lt, skin));
    for (const sd of [-1, 1]) { shape(ctx, shade(skin, -0.15), () => { ctx.moveTo(sd * 3.8, -33.6); ctx.lineTo(sd * 6.6, -35.8); ctx.lineTo(sd * 4, -31.6); }); geye(ctx, sd * 1.7, -32.8, 1.15, 1.05, P.eye); }
    shape(ctx, PAPER, () => { ctx.moveTo(-4.2, -35.6); ctx.quadraticCurveTo(0, -36.8, 4.2, -35.6); ctx.lineTo(4.1, -34.4); ctx.quadraticCurveTo(0, -35.6, -4.1, -34.4); });
    mon(ctx, 0, -35.5, 0.8, VERM);
    stroke(ctx, PAPER, lw() * 0.8, () => { const k = Math.sin(t * 6) * 0.6; ctx.moveTo(4, -35); ctx.quadraticCurveTo(6.4, -34.6 + k, 7.4, -32.4 + k); });
    stroke(ctx, INK, lw() * 0.5, () => { ctx.moveTo(-1, -30.3); ctx.lineTo(1, -30.3); });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Taiko Drummer
  /** A big-bellied alien with a war drum on a frame on its back, beating it over its head; the drum rings on every beat. */
  function taiko(ctx, P, look, A) {
    const t = A.t, g = gait(A, 0.75), b = blow(A.atk), m = A.m || {};
    const skin = P.skin, red = P.cloth, gold = P.trim, lt = shade(skin, 0.3), dk = shade(skin, -0.3);
    const beat = Math.max(m.beat || 0, b.hit);
    ctx.save(); ctx.translate(0, -g.bob * 1.2);
    // The drum: up behind its head, its face a three-comma swirl, gold tacks round the rim; it shivers on a beat.
    const dy = -44, R = 9.6 * (1 + beat * 0.05);
    pole(ctx, -7, -26, -7.6, dy + 4, 0.8, '#3a2418'); pole(ctx, 7, -26, 7.6, dy + 4, 0.8, '#3a2418');
    ell(ctx, 0, dy - 3, R, R * 0.97, vgrad(ctx, dy - R - 3, dy, '#b8682e', '#6a3010'));
    stroke(ctx, GOLD, lw() * 1.2, () => { ctx.ellipse(0, dy - 1.5, R * 0.99, R * 0.96, 0, Math.PI * 1.1, Math.PI * 1.9); });
    ell(ctx, 0, dy, R, R * 0.97, rgrad(ctx, 0, dy, R, '#fff2d8', '#e8cfa0'));
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; ell(ctx, Math.cos(a) * R * 0.9, dy + Math.sin(a) * R * 0.87, 0.45, 0.45, GOLD, null); }
    for (let i = 0; i < 3; i++) {
      const a = (i * TAU) / 3 + t * 0.3, r0 = R * 0.32, rh = R * 0.24, cx = Math.cos(a) * r0, cy = dy + Math.sin(a) * r0;
      shape(ctx, [VERM, '#1a1418', '#c8902a'][i], () => {
        ctx.moveTo(cx + Math.cos(a - Math.PI / 2) * rh, cy + Math.sin(a - Math.PI / 2) * rh);
        ctx.arc(cx, cy, rh, a - Math.PI / 2, a + Math.PI / 2, true);
        ctx.quadraticCurveTo(Math.cos(a - 0.7) * R * 0.86, dy + Math.sin(a - 0.7) * R * 0.86, Math.cos(a - 1.7) * R * 0.8, dy + Math.sin(a - 1.7) * R * 0.8);
        ctx.quadraticCurveTo(Math.cos(a - 0.8) * R * 0.5, dy + Math.sin(a - 0.8) * R * 0.5, cx + Math.cos(a - Math.PI / 2) * rh, cy + Math.sin(a - Math.PI / 2) * rh);
      }, null);
    }
    if (beat > 0) { const was = ctx.globalAlpha; for (let i = 0; i < 2; i++) { const k = 1 - beat + i * 0.3; ctx.globalAlpha = was * Math.max(0, 0.8 * (1 - k)); stroke(ctx, '#ffd76a', lw() * 1.4, () => { ctx.arc(0, dy, R * (1.1 + k * 0.9), 0, TAU); }); } ctx.globalAlpha = was; }
    hakama(ctx, g, -10, 6.2, red, { lift: 2, flare: 1.15 });
    // The great belly, a gold rope round it, an open red vest.
    shape(ctx, vgrad(ctx, -28, -8, lt, skin), () => { ctx.moveTo(-6.6, -27); ctx.quadraticCurveTo(-10.6, -20, -8.6, -12); ctx.quadraticCurveTo(0, -6.4, 8.6, -12); ctx.quadraticCurveTo(10.6, -20, 6.6, -27); ctx.quadraticCurveTo(0, -29, -6.6, -27); });
    ell(ctx, 0, -16.6, 0.7, 0.9, dk, null);
    for (const sd of [-1, 1]) shape(ctx, vgrad(ctx, -28, -12, shade(red, 0.2), red), () => { ctx.moveTo(sd * 6.8, -27.4); ctx.quadraticCurveTo(sd * 3.6, -24, sd * 4.6, -14); ctx.quadraticCurveTo(sd * 8.4, -12.6, sd * 9.4, -15.6); ctx.quadraticCurveTo(sd * 10.4, -22, sd * 6.8, -27.4); });
    stroke(ctx, GOLD, lw() * 1.6, () => { ctx.moveTo(-8.8, -12.6); ctx.quadraticCurveTo(0, -9.2, 8.8, -12.6); });
    // Both sticks raised over its head, coming down on the drum on a blow.
    const up = b.wind, hit = beat;
    for (const sd of [-1, 1]) {
      const hd = { x: sd * lerp(lerp(9, 11.6, up), 4.6, hit), y: lerp(lerp(-38, -50, up), -42, hit) };
      arm(ctx, { x: sd * 6.6, y: -26 }, { x: sd * lerp(11, 12, up), y: lerp(-31, -36, up) }, hd, 2.1, skin, skin, { bare: true });
      const sa = sd > 0 ? lerp(lerp(-2.2, -1.6, up), -2.9, hit) : Math.PI - lerp(lerp(-2.2, -1.6, up), -2.9, hit);
      at(ctx, hd.x, hd.y, sa, () => { pole(ctx, 0, 0, 9, 0, 0.6, '#c8a878'); ell(ctx, 9, 0, 1.1, 1.1, '#e8d0a0'); });
      ell(ctx, hd.x, hd.y, 1.8, 1.7, skin);
    }
    // The head: round, a wide toothy grin, feelers with gold beads, a headband knotted at the side.
    ell(ctx, 0, -31.6, 5, 4.6, vgrad(ctx, -36, -27, lt, skin));
    for (const sd of [-1, 1]) { chain(ctx, [{ x: sd * 2, y: -35.4 }, { x: sd * 3.4, y: -39 }, { x: sd * 2.6 + Math.sin(t * 5 + sd) * 0.6, y: -41.6 }], [0.5, 0.4, 0.3], dk); ell(ctx, sd * 2.6 + Math.sin(t * 5 + sd) * 0.6, -41.8, 0.9, 0.9, GOLD); }
    shape(ctx, PAPER, () => { ctx.moveTo(-5, -33.8); ctx.quadraticCurveTo(0, -35.6, 5, -33.8); ctx.lineTo(4.9, -32.6); ctx.quadraticCurveTo(0, -34.2, -4.9, -32.6); });
    stroke(ctx, PAPER, lw() * 1, () => { const k = Math.sin(t * 7) * 0.8; ctx.moveTo(4.8, -33.4); ctx.lineTo(7.4, -35.4 + k); ctx.moveTo(4.8, -33.2); ctx.lineTo(7.6, -32 + k); });
    for (const sd of [-1, 1]) { stroke(ctx, INK, lw() * 0.9, () => { ctx.moveTo(sd * 3.2, -32.8); ctx.quadraticCurveTo(sd * 2, -31.4 - beat, sd * 0.8, -32.4); }); glow(ctx, sd * 2, -31.8, 2.2, P.eye, 0.4 + beat * 0.4); }
    shape(ctx, '#3a1010', () => { ctx.moveTo(-3, -29.6); ctx.quadraticCurveTo(0, -26.4 - beat * 1.2, 3, -29.6); ctx.quadraticCurveTo(0, -28.8, -3, -29.6); });
    shape(ctx, '#ffffff', () => { ctx.rect(-2.4, -29.6, 4.8, 0.8); }, null);
    ctx.restore();
  }

  // ------------------------------------------------------------------ Star Ronin
  /** A masterless swordsman: a deep straw hat, a torn kimono, one arm bare, the blade sheathed until it draws. */
  function ronin(ctx, P, look, A) {
    const t = A.t, g = gait(A, 0.7), b = blow(A.atk), m = A.m || {};
    const skin = P.skin, robe = P.cloth, steel = P.trim, lt = shade(skin, 0.3);
    const ready = clamp(m.draw || 0, 0, 1), crouch = ease(ready) * 2.4, cut = b.p >= 0 ? b.p : -1;
    ctx.save(); ctx.translate(0, -g.bob + crouch);
    hakama(ctx, g, -12.6, 5.6, shade(robe, -0.15), { lift: 2.2, flare: 1.25 + crouch * 0.05 });
    // A torn hem.
    shape(ctx, shade(robe, -0.15), () => { for (let i = 0; i <= 8; i++) { const x = -6.6 + i * 1.65, y = -12 + (i % 2 ? 1.6 : 0); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y - 0.5); } ctx.lineTo(6.6, -13.5); ctx.lineTo(-6.6, -13.5); }, null);
    // The body: the robe off the right shoulder, the chest bandaged.
    shape(ctx, vgrad(ctx, -29, -12, lt, skin), () => { ctx.moveTo(-1, -29); ctx.quadraticCurveTo(4, -30, 6.2, -27.4); ctx.lineTo(5.2, -14); ctx.lineTo(-1, -14); });
    stroke(ctx, PAPER, lw() * 1.4, () => { for (const y of [-22, -19.4, -16.8]) { ctx.moveTo(-0.4, y); ctx.lineTo(5.4, y - 0.4); } });
    shape(ctx, vgrad(ctx, -29, -12, shade(robe, 0.3), robe), () => { ctx.moveTo(-6.2, -27.6); ctx.quadraticCurveTo(-2, -29.6, 1.4, -28.6); ctx.lineTo(3.4, -14); ctx.lineTo(-5.6, -13); });
    shape(ctx, shade(robe, -0.3), () => { ctx.moveTo(2.4, -26); ctx.lineTo(6, -24.2); ctx.lineTo(4.6, -15); ctx.lineTo(2.6, -15.6); });
    shape(ctx, '#2a2032', () => { ctx.rect(-5.8, -16.4, 11.2, 2.4); });
    // The sheath at the left hip, the hilt across the belly; a light at its mouth as the draw comes near.
    const sheathA = -0.55, mouth = { x: -1.2, y: -16.6 };
    at(ctx, mouth.x, mouth.y, sheathA + Math.PI, () => { shape(ctx, vgrad(ctx, -1.2, 1.2, '#3a3040', '#14101a'), () => { ctx.moveTo(0, -1); ctx.quadraticCurveTo(9, -1.4, 15, -0.2); ctx.lineTo(15, 1); ctx.quadraticCurveTo(9, 1.2, 0, 1); }); ell(ctx, 15, 0.4, 0.9, 1, steel); });
    if (ready > 0.2 && cut < 0) { glow(ctx, mouth.x, mouth.y, 4 + ready * 8, steel, 0.3 + ready * 0.5); stroke(ctx, '#ffffff', lw() * 0.8 * ready, () => { ctx.moveTo(mouth.x - 1.4, mouth.y + 0.6); ctx.lineTo(mouth.x + 1.6, mouth.y - 1); }); }
    // The left hand on the sheath, its thumb at the guard.
    arm(ctx, { x: -5.6, y: -26.6 }, { x: -8, y: -21.4 }, { x: lerp(-3.4, -2.2, ready), y: -16.6 }, 1.8, robe, skin, { hang: 4 });
    if (cut >= 0) {
      // The cut: the blade out in one sweep, a crescent of light across its front.
      const k = Math.min(1, cut / 0.3), a = lerp(-2.4, 0.5, ease(k)) + (cut > 0.3 ? -(cut - 0.3) * 0.6 : 0);
      const hd = { x: 6 + Math.cos(a) * 6, y: -21 + Math.sin(a) * 4 };
      const was = ctx.globalAlpha; ctx.globalAlpha = was * Math.max(0, 1 - cut) * 0.9;
      shape(ctx, rgba('#ffffff', 0.85), () => { ctx.arc(2, -18, 22, -2.5, lerp(-2.5, 0.6, ease(k))); ctx.arc(2, -16, 17, lerp(-2.5, 0.6, ease(k)), -2.5, true); }, null);
      glow(ctx, 2 + Math.cos(lerp(-2.5, 0.6, k)) * 20, -18 + Math.sin(lerp(-2.5, 0.6, k)) * 20, 8, '#c8a0ff', 0.6);
      ctx.globalAlpha = was;
      arm(ctx, { x: 5.4, y: -26.6 }, { x: 8.6, y: -22 }, hd, 1.85, skin, skin, { bare: true });
      katana(ctx, hd.x, hd.y, a, 22, { glow: '#c8a0ff', glowK: 1 - cut });
      ell(ctx, hd.x, hd.y, 1.6, 1.5, skin);
    } else {
      // Sheathed: the hilt across its belly, the bare right hand over it, gripping as the draw comes.
      at(ctx, mouth.x, mouth.y, sheathA, () => { shape(ctx, '#20182a', () => { ctx.rect(0.4, -0.75, 6.2, 1.5); }); stroke(ctx, '#e8e0c8', lw() * 0.55, () => { for (let i = 0; i < 4; i++) { const x0 = 0.7 + i * 1.4; ctx.moveTo(x0, -0.65); ctx.lineTo(x0 + 0.7, 0.65); ctx.moveTo(x0 + 0.7, -0.65); ctx.lineTo(x0, 0.65); } }); ell(ctx, 0.4, 0, 0.45, 1.6, steel); ell(ctx, 6.6, 0, 0.4, 0.8, steel); });
      const hd = { x: lerp(7.6, 3.4, ease(ready)), y: lerp(-17, -18.6, ready) };
      arm(ctx, { x: 5.4, y: -26.6 }, { x: lerp(8.8, 7.8, ready), y: lerp(-22, -21, ready) }, hd, 1.85, skin, skin, { bare: true });
      stroke(ctx, rgba('#ffffff', 0.5), lw() * 0.5, () => { ctx.moveTo(6.4, -24.4); ctx.lineTo(7.6, -22.6); ctx.moveTo(7.4, -24.8); ctx.lineTo(8.2, -23.6); });
    }
    // The head under the hat: only two violet eyes in the shadow, flaring as the draw comes.
    ell(ctx, 0, -31, 3.8, 3.4, shade(skin, -0.45));
    for (const sd of [-1, 1]) { glow(ctx, sd * 1.5, -31.4, 2 + ready * 3, P.eye, 0.5 + ready * 0.4); shape(ctx, P.eye, () => { ctx.moveTo(sd * 0.5, -31.6); ctx.lineTo(sd * 2.5, -32); ctx.lineTo(sd * 2.2, -31); }, null); }
    stroke(ctx, '#6a5a7a', lw() * 0.6, () => { ctx.moveTo(-1.2, -28.8); ctx.lineTo(1.2, -28.8); });
    kasa(ctx, 0, -33.2, 9.4, 0.85, -0.06);
    ctx.restore();
  }

  // ------------------------------------------------------------------ Kitsune Trickster
  /** A fox-masked alien in plum robes: tails of foxfire behind, a fan, never where you think it is. */
  function kitsune(ctx, P, look, A) {
    const t = A.t, g = gait(A, 1.3), b = blow(A.atk);
    const robe = P.cloth, white = P.skin, fire = P.trim;
    const flick = Math.sin(t * 2.3) * Math.sin(t * 5.7 + 1);
    const jump = flick > 0.55 ? (flick - 0.55) * 8 : 0;
    // An afterimage where it just was.
    if (jump > 0) { const was = ctx.globalAlpha; ctx.globalAlpha = was * 0.25; ctx.save(); ctx.translate(-jump * 2, 0); body(); ctx.restore(); ctx.globalAlpha = was; }
    ctx.save(); ctx.translate(jump * 1.2, 0); body(); ctx.restore();
    function body() {
      ctx.save(); ctx.translate(0, -g.bob * 1.3);
      // Three tails of foxfire fanned out behind.
      for (let i = 0; i < 4; i++) {
        const a = -Math.PI / 2 + (i - 1.5) * 0.95 + Math.sin(t * 3 + i) * 0.12, pts = [];
        for (let k = 0; k < 6; k++) { const bend = k * k * 0.05 * (i < 2 ? 1 : -1); pts.push({ x: Math.cos(a + bend) * k * 4.4, y: -13 + Math.sin(a + bend) * k * 4.4 }); }
        chain(ctx, pts, [1.3, 2, 2.4, 2.3, 1.8, 1], white, { lineCol: shade(fire, -0.35) });
        chain(ctx, pts.slice(4), [1.5, 0.9], rgba(fire, 0.7), { line: false, light: false });
        const tip = pts[5]; glow(ctx, tip.x, tip.y, 4, fire, 0.6);
        shape(ctx, rgrad(ctx, tip.x, tip.y, 3, '#ffffff', fire), () => { ctx.moveTo(tip.x - 2, tip.y + 1); ctx.quadraticCurveTo(tip.x - 1, tip.y - 4, tip.x + Math.sin(t * 8 + i), tip.y - 6.4); ctx.quadraticCurveTo(tip.x + 1.4, tip.y - 3, tip.x + 2, tip.y + 1); }, null);
      }
      hakama(ctx, g, -11, 4.6, shade(robe, -0.2), { foot: 'geta', lift: 3, flare: 1.1 });
      shape(ctx, vgrad(ctx, -28, -10, shade(robe, 0.3), robe), () => { ctx.moveTo(-5.2, -27.6); ctx.quadraticCurveTo(0, -29.6, 5.2, -27.6); ctx.lineTo(5.6, -11.4); ctx.quadraticCurveTo(0, -10, -5.6, -11.4); });
      stroke(ctx, white, lw() * 0.8, () => { ctx.moveTo(-2.6, -28.6); ctx.lineTo(1.2, -18); ctx.moveTo(2.6, -28.6); ctx.lineTo(0.2, -23.6); });
      shape(ctx, fire, () => { ctx.rect(-5.3, -18.6, 10.6, 2.6); });
      stroke(ctx, shade(fire, -0.3), lw() * 0.6, () => { ctx.moveTo(3, -18.6); ctx.lineTo(5, -14.6); ctx.moveTo(3.6, -18.6); ctx.lineTo(6.4, -15.2); });
      // A foxfire orb over the left hand; a folded iron fan in the right, snapping open on a blow.
      const orbY = -21 - Math.sin(t * 3) * 1;
      arm(ctx, { x: -5, y: -26.6 }, { x: -8.4, y: -22 }, { x: -8.6, y: -18.4 }, 1.6, robe, white, { hang: 4.6 });
      glow(ctx, -9, orbY - 3.6, 6, fire, 0.7); ell(ctx, -9, orbY - 3.6, 1.6, 1.6, rgrad(ctx, -9, orbY - 3.6, 1.6, '#ffffff', fire), null);
      const hd = { x: lerp(8, 6, b.hit), y: lerp(-19, -13, b.hit) - b.wind * 5 };
      arm(ctx, { x: 5, y: -26.6 }, { x: 8.6, y: -22.6 - b.wind * 2 }, hd, 1.6, robe, white, { hang: 4.6 });
      at(ctx, hd.x, hd.y, lerp(-1.2, 0.5, b.hit), () => { const open = b.hit; if (open > 0.15) shape(ctx, VERM, () => { ctx.moveTo(0, 0); ctx.arc(0, 0, 7, -0.6 - open * 0.9, 0.2 + open * 0.3); }, INK, lw() * 0.6); else pole(ctx, 0, 0, 7, 0, 0.7, '#2a2032'); });
      // The mask: white, pointed ears, red markings, narrow glowing eyes.
      const mk = (fn) => shape(ctx, vgrad(ctx, -38, -28, '#ffffff', white), fn);
      for (const sd of [-1, 1]) mk(() => { ctx.moveTo(sd * 1.6, -36.4); ctx.lineTo(sd * 4.4, -41.4); ctx.lineTo(sd * 4.8, -34.4); });
      for (const sd of [-1, 1]) shape(ctx, VERM, () => { ctx.moveTo(sd * 3, -37); ctx.lineTo(sd * 4.2, -39.6); ctx.lineTo(sd * 4.3, -35.6); }, null);
      mk(() => { ctx.moveTo(-4.8, -35); ctx.quadraticCurveTo(0, -38.6, 4.8, -35); ctx.quadraticCurveTo(4.4, -31, 1.4, -29.4); ctx.lineTo(0, -27.6); ctx.lineTo(-1.4, -29.4); ctx.quadraticCurveTo(-4.4, -31, -4.8, -35); });
      for (const sd of [-1, 1]) { shape(ctx, VERM, () => { ctx.moveTo(sd * 0.8, -33.4); ctx.quadraticCurveTo(sd * 3, -35.4, sd * 4.4, -34.4); ctx.quadraticCurveTo(sd * 3.2, -34, sd * 0.8, -33.4); }, null); glow(ctx, sd * 2.2, -33.2, 2.4, P.eye, 0.7); shape(ctx, P.eye, () => { ctx.moveTo(sd * 1, -33.2); ctx.lineTo(sd * 3.4, -33.8); ctx.lineTo(sd * 3, -32.8); }, null); }
      shape(ctx, VERM, () => { ctx.moveTo(-0.6, -36.2); ctx.lineTo(0, -37.6); ctx.lineTo(0.6, -36.2); ctx.lineTo(0, -35); }, null);
      ell(ctx, 0, -28.2, 0.7, 0.5, INK, null);
      ctx.restore();
    }
  }

  // ------------------------------------------------------------------ Kanabō Oni
  /** A horned red oni with three eyes and an iron club; the club glows hotter with every blow of its crescendo. */
  function oni(ctx, P, look, A) {
    const t = A.t, g = gait(A, 0.6), b = blow(A.atk), m = A.m || {};
    const skin = P.skin, bone = P.trim, lt = shade(skin, 0.3), dk = shade(skin, -0.35);
    const heat = clamp((m.cres || 0) / 6, 0, 1);
    ctx.save(); ctx.translate(0, -g.bob * 1.6);
    if (heat > 0.1) glow(ctx, 0, -22, 24, '#ff3a1a', 0.18 + heat * 0.3);
    // Legs: thick, bare, clawed.
    for (const sd of [-1, 1]) { const lift = Math.max(0, sd * g.s) * 2.4; chain(ctx, [{ x: sd * 4.4, y: -13 }, { x: sd * 6.4, y: -7 - lift * 0.4 }, { x: sd * 5.6 + sd * g.s * 0.8, y: -1.6 - lift }], [3.2, 2.6, 2.2], sd < 0 ? lt : skin); footwear(ctx, sd * 5.6 + sd * g.s * 0.8, -lift, 'bare', skin); }
    // A tiger-striped loincloth.
    shape(ctx, vgrad(ctx, -17, -8, '#ffd04a', '#d8901a'), () => { ctx.moveTo(-7.6, -17); ctx.lineTo(7.6, -17); ctx.lineTo(6.4, -9.6); ctx.quadraticCurveTo(0, -7.4, -6.4, -9.6); });
    stroke(ctx, '#1a1410', lw() * 1.1, () => { for (let i = 0; i < 5; i++) { const x = -6 + i * 3; ctx.moveTo(x, -16.6); ctx.quadraticCurveTo(x + 1.4, -13.6, x + 0.2, -10.4); } });
    // A barrel chest.
    shape(ctx, vgrad(ctx, -33, -15, lt, skin), () => { ctx.moveTo(-9.4, -30.6); ctx.quadraticCurveTo(-11.4, -22, -7.6, -16.4); ctx.quadraticCurveTo(0, -14.6, 7.6, -16.4); ctx.quadraticCurveTo(11.4, -22, 9.4, -30.6); ctx.quadraticCurveTo(0, -34, -9.4, -30.6); });
    stroke(ctx, dk, lw() * 0.8, () => { ctx.moveTo(0, -29.4); ctx.lineTo(0, -21); ctx.moveTo(-6, -27); ctx.quadraticCurveTo(-3, -24.4, 0, -26.4); ctx.quadraticCurveTo(3, -24.4, 6, -27); for (let i = 0; i < 3; i++) { ctx.moveTo(-3, -20.4 + i * 1.6); ctx.lineTo(3, -20.4 + i * 1.6); } });
    // The club: on the right shoulder, raised high on the wind, brought down on the blow, hotter with each.
    const hot = heat > 0.15 ? (heat > 0.7 ? '#fff2c0' : heat > 0.4 ? '#ffb040' : '#ff6a2a') : null;
    const ca = lerp(lerp(-1.25, -1.62, b.wind), 0.3, b.hit), hd = { x: lerp(lerp(9.4, 7, b.wind), 10.6, b.hit), y: lerp(lerp(-26, -36, b.wind), -16, b.hit) };
    arm(ctx, { x: -8.8, y: -29 }, { x: -12.4, y: -23 }, { x: -11.4, y: -16.6 }, 2.7, skin, skin, { bare: true, cuff: GOLD });
    arm(ctx, { x: 8.8, y: -29 }, { x: lerp(13, 12.6, b.wind), y: lerp(-23, -33, b.wind) + b.hit * 6 }, hd, 2.7, skin, skin, { bare: true, cuff: GOLD, hand: false });
    at(ctx, hd.x, hd.y, ca, () => {
      if (hot) glow(ctx, 14, 0, 16, hot, 0.3 + heat * 0.4);
      shape(ctx, vgrad(ctx, -4, 4, hot ? shade(hot, 0.1) : '#6a6a7a', hot ? shade(hot, -0.45) : '#2a2a34'), () => { ctx.moveTo(-1.4, -1); ctx.lineTo(6, -2.2); ctx.lineTo(22, -3.6); ctx.quadraticCurveTo(24, 0, 22, 3.6); ctx.lineTo(6, 2.2); ctx.lineTo(-1.4, 1); });
      for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) shape(ctx, hot || '#c8ccd6', () => { const x = 8.5 + i * 3.6, w = lerp(2.4, 3.4, i / 3); ctx.moveTo(x - 0.7, sd * w); ctx.lineTo(x, sd * (w + 1.8)); ctx.lineTo(x + 0.7, sd * w); }, INK, lw() * 0.5);
      stroke(ctx, VERM, lw() * 1.2, () => { ctx.moveTo(0.6, -1); ctx.lineTo(0.6, 1); ctx.moveTo(2.4, -1.2); ctx.lineTo(2.4, 1.2); });
    });
    ell(ctx, hd.x, hd.y, 2.5, 2.3, skin);
    if (b.hit > 0.6) { const was = ctx.globalAlpha; ctx.globalAlpha = was * (b.hit - 0.6) * 2; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5; stroke(ctx, '#ffffff', lw() * 1.1, () => { ctx.moveTo(hd.x + 14 + Math.cos(a) * 4, -6 + Math.sin(a) * 4); ctx.lineTo(hd.x + 14 + Math.cos(a) * 8, -6 + Math.sin(a) * 8); }); } ctx.globalAlpha = was; }
    // The head: wild hair, two horns, three yellow eyes, tusks; steaming as it heats.
    shape(ctx, '#1a1214', () => { for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI, r = i % 2 ? 6.6 : 8.4 + Math.sin(t * 3 + i) * 0.4; const x = Math.cos(a) * r, y = -36 + Math.sin(a) * r * 0.9; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.lineTo(6, -30); ctx.lineTo(-6, -30); });
    ell(ctx, 0, -35, 5.6, 5.2, vgrad(ctx, -40, -30, lt, skin));
    for (const sd of [-1, 1]) shape(ctx, vgrad(ctx, -46, -38, '#ffffff', bone), () => { ctx.moveTo(sd * 2.6, -39); ctx.quadraticCurveTo(sd * 4.4, -44.4, sd * 6.6, -47.4); ctx.quadraticCurveTo(sd * 6, -42, sd * 5, -38.4); });
    stroke(ctx, INK, lw() * 1.3, () => { for (const sd of [-1, 1]) { ctx.moveTo(sd * 4.4, -38.6); ctx.lineTo(sd * 1, -36.8); } });
    for (const sd of [-1, 1]) geye(ctx, sd * 2.5, -35.6, 1.15, 0.9, P.eye, true);
    geye(ctx, 0, -38.8, 0.7, 1, P.eye, true);
    shape(ctx, '#3a0a0a', () => { ctx.moveTo(-3.8, -32); ctx.quadraticCurveTo(0, -29 + b.hit, 3.8, -32); ctx.quadraticCurveTo(0, -31, -3.8, -32); });
    for (const sd of [-1, 1]) shape(ctx, bone, () => { ctx.moveTo(sd * 2.4, -31.6); ctx.lineTo(sd * 3, -34.4); ctx.lineTo(sd * 3.6, -31.4); }, INK, lw() * 0.5);
    if (heat > 0.3) H.steam(ctx, 0, -44, t * 1.6, '#ffd0b0', 2);
    ctx.restore();
  }

  // ------------------------------------------------------------------ Tengu Diver
  /** A crow-winged warrior in a long-nosed red mask, a mountain monk's cap and pompoms, a straight sword; wings flared as it dives. */
  function tengu(ctx, P, look, A) {
    const t = A.t, g = gait(A, 1.1), b = blow(A.atk), m = A.m || {};
    const robe = P.cloth, feather = P.skin, mask = P.trim, dive = m.dive || 0;
    const flap = Math.sin(t * (dive > 0 ? 14 : 5)) * (dive > 0 ? 0.35 : 0.14);
    ctx.save(); ctx.translate(0, -g.bob - dive * 6);
    // Wings: crow feathers fanned behind, flaring wide in a dive.
    for (const sd of [-1, 1]) at(ctx, sd * 3, -27, sd * (flap - 0.15 - dive * 0.3), () => {
      for (let i = 5; i >= 0; i--) { const a = -Math.PI / 2 + sd * (0.45 + i * 0.25), L = 10.5 + i * 1.5, dx = Math.cos(a), dy = Math.sin(a), px = -dy * 2.6, py = dx * 2.6; shape(ctx, i % 2 ? shade(feather, -0.15) : feather, () => { ctx.moveTo(0, 0); ctx.quadraticCurveTo(dx * L * 0.55 + px, dy * L * 0.55 + py, dx * L, dy * L); ctx.quadraticCurveTo(dx * L * 0.55 - px, dy * L * 0.55 - py, 0, 0); }); stroke(ctx, shade(feather, 0.35), lw() * 0.45, () => { ctx.moveTo(dx * 2, dy * 2); ctx.lineTo(dx * L * 0.85, dy * L * 0.85); }); }
      ell(ctx, sd * 2.6, -2.6, 4.2, 3.2, shade(feather, 0.1));
    });
    legsBent(ctx, g, -13, 2.6, robe, { r: 2, wrap: '#c8c0b0', foot: 'geta', lift: 2.6 });
    shape(ctx, vgrad(ctx, -28, -11, shade(robe, 0.35), robe), () => { ctx.moveTo(-5.2, -27.4); ctx.quadraticCurveTo(0, -29.4, 5.2, -27.4); ctx.lineTo(5.6, -12); ctx.quadraticCurveTo(0, -10.6, -5.6, -12); });
    // A monk's sash with white pompoms.
    stroke(ctx, '#d8d0c0', lw() * 0.8, () => { ctx.moveTo(-5, -26); ctx.lineTo(4.4, -15); });
    for (let i = 0; i < 4; i++) ell(ctx, -4 + i * 2.6, -24.8 + i * 3, 1.3, 1.3, PAPER);
    shape(ctx, '#3a2a40', () => { ctx.rect(-5.4, -16.6, 10.8, 2); });
    const hd = { x: lerp(8, 7, b.hit), y: lerp(-18, -12, b.hit) - b.wind * 8 };
    arm(ctx, { x: -5, y: -26.4 }, { x: -8.2, y: -21.4 }, { x: -7.6, y: -16.8 }, 1.6, robe, '#e8c8a0', { hang: 4 });
    arm(ctx, { x: 5, y: -26.4 }, { x: 8.6, y: -22 - b.wind * 3 }, hd, 1.6, robe, '#e8c8a0', { hang: 4, hand: false });
    at(ctx, hd.x, hd.y, lerp(-1.7, 0.55, b.hit), () => { shape(ctx, vgrad(ctx, -1, 1, '#ffffff', STEEL), () => { ctx.moveTo(2, -0.8); ctx.lineTo(15, -0.8); ctx.lineTo(16.6, 0); ctx.lineTo(15, 0.8); ctx.lineTo(2, 0.8); }); ell(ctx, 2, 0, 0.5, 1.6, GOLD); pole(ctx, -1.6, 0, 1.8, 0, 0.6, '#2a1a14'); });
    ell(ctx, hd.x, hd.y, 1.35, 1.25, '#e8c8a0');
    // The mask: red, fierce brows, a long nose; a small black cap on its brow.
    ell(ctx, 0, -33, 4.4, 4.4, vgrad(ctx, -37.4, -28.6, shade(mask, 0.3), mask));
    shape(ctx, PAPER, () => { ctx.moveTo(-3.6, -30.4); ctx.quadraticCurveTo(-3, -27, 0, -26.6); ctx.quadraticCurveTo(3, -27, 3.6, -30.4); ctx.quadraticCurveTo(0, -29.2, -3.6, -30.4); });
    shape(ctx, vgrad(ctx, -34, -22, shade(mask, 0.4), shade(mask, -0.25)), () => { ctx.moveTo(-1.6, -33.8); ctx.quadraticCurveTo(-0.4, -28, 4.4, -22.6); ctx.quadraticCurveTo(4.8, -21.8, 4, -22.2); ctx.quadraticCurveTo(1.4, -27, 1.6, -33.8); });
    stroke(ctx, rgba('#ffffff', 0.45), lw() * 0.6, () => { ctx.moveTo(-0.4, -32.6); ctx.quadraticCurveTo(0.4, -28.4, 3.2, -24); });
    for (const sd of [-1, 1]) { shape(ctx, PAPER, () => { ctx.moveTo(sd * 0.8, -35.4); ctx.lineTo(sd * 4.6, -37); ctx.lineTo(sd * 3.6, -35); }); geye(ctx, sd * 2.2, -34, 0.8, 0.6, P.eye); }
    shape(ctx, '#14101a', () => { ctx.moveTo(-1.8, -37); ctx.lineTo(0, -40.6); ctx.lineTo(1.8, -37); ctx.quadraticCurveTo(0, -36.4, -1.8, -37); });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Onmyōji Sealer
  /** A star-priest in a tall black hat and white robes, a fan of talismans, a ring of light with a five-pointed star as it casts. */
  function onmyoji(ctx, P, look, A) {
    const t = A.t, g = gait(A, 0.6), b = blow(A.atk);
    const skin = P.skin, robe = P.cloth, red = P.trim, lt = shade(skin, 0.25);
    const cast = Math.max(b.wind, b.hit);
    ctx.save(); ctx.translate(0, -g.bob * 0.8);
    // A long white robe, flaring; black shoes peeping out as it walks.
    for (const sd of [-1, 1]) ell(ctx, sd * 2.6 + sd * g.s * 1.2, -0.9, 2.2, 1.1, '#14101a');
    shape(ctx, vgrad(ctx, -28, -1, '#ffffff', shade(robe, -0.12)), () => { ctx.moveTo(-5, -27.4); ctx.quadraticCurveTo(0, -29.4, 5, -27.4); ctx.quadraticCurveTo(7.6, -12, 8.4 + g.s * 0.6, -1.6); ctx.quadraticCurveTo(0, -0.2, -8.4 + g.s * 0.6, -1.6); ctx.quadraticCurveTo(-7.6, -12, -5, -27.4); });
    stroke(ctx, shade(robe, -0.3), lw() * 0.6, () => { ctx.moveTo(0, -26); ctx.lineTo(0, -1.4); ctx.moveTo(-3, -18); ctx.lineTo(-5.2, -2); ctx.moveTo(3, -18); ctx.lineTo(5.2, -2); });
    shape(ctx, '#7a5aa8', () => { ctx.moveTo(-2.6, -28.4); ctx.lineTo(0, -22.6); ctx.lineTo(2.6, -28.4); ctx.quadraticCurveTo(0, -27.4, -2.6, -28.4); });
    shape(ctx, red, () => { ctx.rect(-5.4, -18.6, 10.8, 1.6); });
    // The star circle in front of its left hand while it casts.
    const lh = { x: lerp(-8, -6, cast), y: lerp(-17, -24, cast) };
    if (cast > 0.05) { const was = ctx.globalAlpha; ctx.globalAlpha = was * cast; const cx = -6, cy = -26, R = 5 + cast * 2; glow(ctx, cx, cy, R * 2, P.eye, 0.5); stroke(ctx, P.eye, lw() * 0.9, () => { ctx.arc(cx, cy, R, 0, TAU); for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + t * 0.8 + (i * 2 * TAU) / 5; const x = cx + Math.cos(a) * R * 0.92, y = cy + Math.sin(a) * R * 0.92; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } }); ctx.globalAlpha = was; }
    arm(ctx, { x: -4.8, y: -26.4 }, { x: -8, y: -21.6 }, lh, 1.7, robe, skin, { hang: 7, cuff: red });
    if (cast > 0.05) { stroke(ctx, skin, 0.9, () => { ctx.moveTo(lh.x, lh.y - 1); ctx.lineTo(lh.x - 0.2, lh.y - 3.4); ctx.moveTo(lh.x + 0.8, lh.y - 1); ctx.lineTo(lh.x + 0.8, lh.y - 3.4); }); }
    // A fan of talismans in the right hand, thrown out on the blow.
    const rh = { x: lerp(8, 9.6, b.hit), y: lerp(-18, -22, b.hit) };
    arm(ctx, { x: 4.8, y: -26.4 }, { x: 8.4, y: -21.6 }, rh, 1.7, robe, skin, { hang: 7, cuff: red, hand: false });
    for (let i = 0; i < 5; i++) { const a = -2.2 + i * 0.28 + b.hit * 0.4, d = b.hit * (4 + i * 1.6); ofuda(ctx, rh.x + Math.cos(a) * (3 + d), rh.y + Math.sin(a) * (3 + d) + (b.hit ? 0 : 0), a + Math.PI / 2, 1.3, b.hit > 0.2 ? P.eye : null); }
    ell(ctx, rh.x, rh.y, 1.4, 1.3, skin);
    // The head: long and pale, a star mark on the brow, whiskers of light; the tall black hat.
    ell(ctx, 0, -31.4, 3.6, 4.6, vgrad(ctx, -36, -27, lt, skin));
    for (const sd of [-1, 1]) { geye(ctx, sd * 1.5, -32, 0.85, 0.6, P.eye, true); const k = Math.sin(t * 2 + sd) * 0.8; stroke(ctx, rgba(P.eye, 0.8), lw() * 0.5, () => { ctx.moveTo(sd * 0.8, -29.4); ctx.quadraticCurveTo(sd * 3.6, -28.6 + k, sd * 5.6, -26 + k); }); }
    mon(ctx, 0, -34.4, 0.75, P.eye);
    shape(ctx, vgrad(ctx, -46, -34, '#3a3040', '#0e0a12'), () => { ctx.moveTo(-3.2, -35.2); ctx.quadraticCurveTo(-3.6, -42, -1.6, -46.4); ctx.quadraticCurveTo(1.6, -47.6, 3, -44); ctx.quadraticCurveTo(3.6, -39, 3.2, -35.2); ctx.quadraticCurveTo(0, -34.4, -3.2, -35.2); });
    stroke(ctx, INK, lw() * 0.5, () => { ctx.moveTo(-3.2, -35.2); ctx.lineTo(-2.4, -29.4); ctx.moveTo(3.2, -35.2); ctx.lineTo(2.4, -29.4); });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Kusarigama Reaper
  /** A masked reaper: a sickle in its right hand, a chain with an iron weight whirling from its left, flung out to hook. */
  function kusari(ctx, P, look, A) {
    const t = A.t, g = gait(A, 1.0), b = blow(A.atk), m = A.m || {};
    const skin = P.skin, garb = P.cloth, steel = P.trim, hook = m.hook || 0;
    ctx.save(); ctx.translate(0, -g.bob * 1.2);
    legsBent(ctx, g, -13.6, 2.9, garb, { r: 2.2, wrap: '#5a5a6a', lift: 2.8 });
    shape(ctx, vgrad(ctx, -29, -12, shade(garb, 0.35), garb), () => { ctx.moveTo(-6, -27.8); ctx.quadraticCurveTo(0, -30, 6, -27.8); ctx.lineTo(5.2, -13); ctx.quadraticCurveTo(0, -11.6, -5.2, -13); });
    lamellar(ctx, 0, -27, 4.6, 4.2, 7.4, 3, '#4a4a5a', steel);
    shape(ctx, '#6a3a2a', () => { ctx.rect(-5.4, -17.4, 10.8, 2.2); });
    // The chain: from the sickle's butt round to the left hand, the weight whirling there (flung out on a hook).
    const lh = { x: -8.4, y: -19 + Math.sin(t * 10) * 0.6 };
    const fling = hook;
    const wa = t * 11, wr = lerp(6, 3, fling);
    const wt = { x: lh.x + Math.cos(wa) * wr * (1 - fling) - fling * 6, y: lh.y - 3 + Math.sin(wa) * wr * 0.45 * (1 - fling) + fling * 22 };
    const rh = { x: lerp(8.4, 6.6, b.hit), y: lerp(-19, -13, b.hit) - b.wind * 6 };
    const ca = lerp(lerp(-1.3, -2.2, b.wind), 0.2, b.hit);
    const butt = { x: rh.x - Math.cos(ca) * 1.6, y: rh.y - Math.sin(ca) * 1.6 };
    const links = (p, q, sag) => { const n = 9; for (let i = 0; i <= n; i++) { const k = i / n, x = lerp(p.x, q.x, k), y = lerp(p.y, q.y, k) + Math.sin(k * Math.PI) * sag; ell(ctx, x, y, 0.55, 0.42, '#9aa0b0', INK, i % 2 ? 0.6 : -0.6, lw() * 0.4); } };
    links(butt, lh, 6);
    arm(ctx, { x: -5.6, y: -26.6 }, { x: -9, y: -22.6 }, lh, 1.7, garb, skin, { cuff: '#4a4a5a' });
    links(lh, wt, 0);
    glow(ctx, wt.x, wt.y, 3, '#ff7a3a', 0.3); ell(ctx, wt.x, wt.y, 1.5, 1.5, vgrad(ctx, wt.y - 1.5, wt.y + 1.5, '#c8ccd6', '#4a4a5a'));
    arm(ctx, { x: 5.6, y: -26.6 }, { x: 9.2, y: -22.6 - b.wind * 2 }, rh, 1.7, garb, skin, { cuff: '#4a4a5a', hand: false });
    at(ctx, rh.x, rh.y, ca, () => { pole(ctx, -1.6, 0, 9, 0, 0.75, '#6a4a2a'); shape(ctx, vgrad(ctx, -1, 6, '#ffffff', STEEL), () => { ctx.moveTo(8.4, -0.8); ctx.quadraticCurveTo(10, 4, 6.6, 8.6); ctx.quadraticCurveTo(8.4, 4, 9.4, 0.8); }); });
    ell(ctx, rh.x, rh.y, 1.4, 1.3, skin);
    // A hood, an iron half-mask with a snarl, orange eyes.
    shape(ctx, vgrad(ctx, -39, -28, shade(garb, 0.35), garb), () => { ctx.moveTo(0, -38.6); ctx.bezierCurveTo(5.6, -38.6, 5.8, -31, 4.6, -28.6); ctx.quadraticCurveTo(0, -27, -4.6, -28.6); ctx.bezierCurveTo(-5.8, -31, -5.6, -38.6, 0, -38.6); });
    ell(ctx, 0, -33.6, 3.6, 2.2, skin);
    for (const sd of [-1, 1]) geye(ctx, sd * 1.6, -34, 0.85, 0.6, P.eye, true);
    shape(ctx, vgrad(ctx, -33, -28, '#8a8e9a', '#3a3a46'), () => { ctx.moveTo(-3.8, -32.4); ctx.quadraticCurveTo(0, -33, 3.8, -32.4); ctx.lineTo(3, -29.2); ctx.quadraticCurveTo(0, -27.6, -3, -29.2); });
    stroke(ctx, '#1a1418', lw() * 0.7, () => { ctx.moveTo(-2.2, -30.6); ctx.lineTo(-1.1, -29.6); ctx.lineTo(0, -30.6); ctx.lineTo(1.1, -29.6); ctx.lineTo(2.2, -30.6); });
    stroke(ctx, PAPER, lw() * 0.5, () => { for (const sd of [-1, 1]) { ctx.moveTo(sd * 3.6, -31.4); ctx.lineTo(sd * 5.6, -31); ctx.moveTo(sd * 3.6, -30.6); ctx.lineTo(sd * 5.4, -29.6); } });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Sōhei Monk
  /** A warrior monk: a white hood showing only its eyes, a dark robe, great prayer beads, tall clogs, a naginata swept wide. */
  function sohei(ctx, P, look, A) {
    const t = A.t, g = gait(A, 0.65), b = blow(A.atk);
    const skin = P.skin, white = P.cloth, dark = P.trim;
    ctx.save(); ctx.translate(0, -g.bob * 1.1);
    hakama(ctx, g, -12, 6, dark, { foot: 'geta', lift: 2.2, flare: 1.2 });
    shape(ctx, vgrad(ctx, -30, -11, shade(dark, 0.3), dark), () => { ctx.moveTo(-7.4, -28.6); ctx.quadraticCurveTo(0, -31, 7.4, -28.6); ctx.lineTo(7.4, -11.6); ctx.quadraticCurveTo(0, -10, -7.4, -11.6); });
    shape(ctx, vgrad(ctx, -30, -12, '#ffffff', white), () => { ctx.moveTo(-7.2, -28); ctx.lineTo(-4.6, -28.8); ctx.lineTo(5.6, -12.2); ctx.lineTo(2, -12); });
    stroke(ctx, shade(white, -0.3), lw() * 0.5, () => { for (let i = 1; i < 4; i++) { ctx.moveTo(-6.6 + i * 2.6, -27.6 + i * 4); ctx.lineTo(-3.4 + i * 2.6, -27.6 + i * 4); } });
    // The prayer beads, one great bead at the front.
    for (let i = 0; i <= 12; i++) { const a = Math.PI * 0.1 + (i / 12) * Math.PI * 0.8; ell(ctx, Math.cos(a) * 6.2, -28.6 + Math.sin(a) * 5.4, 0.9, 0.9, '#5a3a2a'); }
    ell(ctx, 0, -23, 1.4, 1.4, '#7a2a1a');
    // The naginata: held across the body, swept in a wide arc on the blow, a white trail behind its blade.
    const sw = b.p >= 0 ? b.hit : -b.wind * 0.6;
    const ang = lerp(-2.2, 0.35, clamp(sw, -1, 1) * 0.5 + 0.5 * Math.max(0, sw)), mid = { x: lerp(0, 2, sw), y: -20 };
    const L = 50, back = 18, dx = Math.cos(ang), dy = Math.sin(ang);
    if (b.hit > 0.3) { const was = ctx.globalAlpha; ctx.globalAlpha = was * (b.hit - 0.3); stroke(ctx, '#ffffff', lw() * 3, () => { ctx.arc(mid.x, mid.y, L - back - 4, -2.2, ang); }); ctx.globalAlpha = was; }
    const lh = { x: mid.x - dx * 5, y: mid.y - dy * 5 }, rh = { x: mid.x + dx * 5, y: mid.y + dy * 5 };
    arm(ctx, { x: -6.6, y: -27 }, { x: -9.4, y: -21.6 }, lh, 2.1, dark, skin, { hang: 5, hand: false });
    at(ctx, mid.x - dx * back, mid.y - dy * back, ang, () => {
      pole(ctx, 0, 0, L - 9, 0, 0.85, '#2a1a14');
      ell(ctx, L - 9.4, 0, 1.2, 1.5, GOLD);
      shape(ctx, vgrad(ctx, -4.4, 1.6, '#ffffff', STEEL), () => { ctx.moveTo(L - 9, -1.1); ctx.lineTo(L - 5, -1.6); ctx.quadraticCurveTo(L - 1.4, -2.2, L, -4.4); ctx.quadraticCurveTo(L - 1.6, -0.2, L - 5, 1.3); ctx.lineTo(L - 9, 1.1); });
      ell(ctx, 0, 0, 0.9, 0.9, GOLD);
    });
    ell(ctx, lh.x, lh.y, 1.7, 1.6, skin);
    arm(ctx, { x: 6.6, y: -27 }, { x: 9.6, y: -21.6 }, rh, 2.1, dark, skin, { hang: 5 });
    // The hood: white, wrapped, only a band of the face and two orange eyes showing.
    shape(ctx, vgrad(ctx, -41, -27, '#ffffff', white), () => { ctx.moveTo(0, -40.8); ctx.bezierCurveTo(6.4, -40.8, 6.8, -32, 5.8, -28.4); ctx.quadraticCurveTo(0, -25.6, -5.8, -28.4); ctx.bezierCurveTo(-6.8, -32, -6.4, -40.8, 0, -40.8); });
    shape(ctx, shade(skin, -0.3), () => { ctx.moveTo(-3.8, -35.6); ctx.quadraticCurveTo(0, -36.4, 3.8, -35.6); ctx.lineTo(3.6, -33); ctx.quadraticCurveTo(0, -32.4, -3.6, -33); });
    for (const sd of [-1, 1]) geye(ctx, sd * 1.7, -34.3, 0.9, 0.65, P.eye, true);
    stroke(ctx, shade(white, -0.25), lw() * 0.55, () => { ctx.moveTo(-5.4, -31); ctx.quadraticCurveTo(0, -29.4, 5.4, -31); ctx.moveTo(-5, -37.6); ctx.quadraticCurveTo(0, -39.4, 5, -37.6); });
    shape(ctx, white, () => { const k = Math.sin(t * 4) * 0.6; ctx.moveTo(4.6, -30); ctx.quadraticCurveTo(8, -27 + k, 7.6, -22.6 + k); ctx.quadraticCurveTo(6, -26, 4.2, -28.4); });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Shrine Mender
  /** A shrine maiden of the stars: white robe over red trousers, hair of glowing tendrils, a staff of bells and five ribbons. */
  function miko(ctx, P, look, A) {
    const t = A.t, g = gait(A, 0.8), b = blow(A.atk);
    const skin = P.skin, red = P.cloth, gold = P.trim, pink = P.eye;
    const shake = Math.max(b.wind, b.hit);
    ctx.save(); ctx.translate(0, -g.bob);
    // Hair: long tendrils down its back, glowing at the tips.
    for (let i = 0; i < 5; i++) { const x0 = -3 + i * 1.5, pts = []; for (let k = 0; k < 5; k++) pts.push({ x: x0 * (1 + k * 0.12) + Math.sin(t * 2 + i + k * 0.7) * k * 0.3, y: -36 + k * 4.2 }); chain(ctx, pts, [1.1, 1, 0.9, 0.7, 0.4], '#2a1a3a'); glow(ctx, pts[4].x, pts[4].y, 2.4, pink, 0.6); }
    hakama(ctx, g, -14, 5.6, red, { lift: 2, flare: 1.3 });
    shape(ctx, vgrad(ctx, -29, -13, '#ffffff', '#e8e4ec'), () => { ctx.moveTo(-5.2, -27.8); ctx.quadraticCurveTo(0, -29.8, 5.2, -27.8); ctx.lineTo(5.6, -14); ctx.quadraticCurveTo(0, -13, -5.6, -14); });
    stroke(ctx, red, lw() * 0.7, () => { ctx.moveTo(-2.8, -28.8); ctx.lineTo(1.2, -19); ctx.moveTo(2.8, -28.8); ctx.lineTo(0.4, -24); });
    stroke(ctx, rgba(gold, 0.8), lw() * 0.5, () => { for (const [x, y] of [[-3, -22], [3, -20], [-1, -17]]) { ctx.moveTo(x - 1, y); ctx.lineTo(x + 1, y); ctx.moveTo(x, y - 1); ctx.lineTo(x, y + 1); } });
    arm(ctx, { x: -5, y: -26.6 }, { x: -8.2, y: -21.6 }, { x: -6.4, y: -17.4 }, 1.55, '#f4f0f8', skin, { hang: 6.4 });
    // The bell staff: raised and shaken as it works, the bells ringing in tiers, its ribbons streaming.
    const hd = { x: lerp(8, 7, shake), y: lerp(-19, -25, shake) + Math.sin(t * 40) * shake * 0.8 };
    arm(ctx, { x: 5, y: -26.6 }, { x: 8.6, y: -22.4 - shake * 2 }, hd, 1.55, '#f4f0f8', skin, { hang: 6.4, hand: false });
    const top = { x: hd.x + 0.6, y: hd.y - 10 };
    for (let i = 0; i < 5; i++) { const col = ['#ff5a5a', '#ffd76a', '#5ac8ff', '#7aff8a', '#c8a0ff'][i], pts = []; const ai = 0.15 + i * 0.36; for (let k = 0; k < 5; k++) pts.push({ x: hd.x + 0.6 + Math.cos(ai) * k * 2.4 + Math.sin(t * 6 + i + k) * k * 0.3, y: hd.y + 1 + Math.sin(ai) * k * 2.4 + Math.cos(t * 5 + i + k) * k * 0.2 }); chain(ctx, pts, [0.42, 0.42, 0.4, 0.35, 0.25], col, { light: false }); }
    pole(ctx, hd.x, hd.y + 1.4, top.x, top.y, 0.45, '#c8282a');
    for (let tier = 0; tier < 3; tier++) for (let k = -tier; k <= tier; k++) { const bx = top.x + k * 1.3, by = top.y + tier * 1.9 - 0.6; ell(ctx, bx, by, 0.75, 0.75, rgrad(ctx, bx, by, 0.75, '#fff8d0', gold), INK, 0, lw() * 0.35); }
    if (shake > 0.2) glow(ctx, top.x, top.y + 1.4, 6, gold, shake * 0.7);
    ell(ctx, hd.x, hd.y, 1.35, 1.25, skin);
    // The head: pale, two great pink eyes, rosy marks, a gold crown of blossoms.
    ell(ctx, 0, -32.6, 4, 4.2, vgrad(ctx, -37, -28.4, '#ffffff', skin));
    shape(ctx, '#2a1a3a', () => { ctx.moveTo(-4.2, -32); ctx.quadraticCurveTo(-4.6, -37.6, 0, -37.4); ctx.quadraticCurveTo(4.6, -37.6, 4.2, -32); ctx.quadraticCurveTo(2, -35, 0, -34.6); ctx.quadraticCurveTo(-2, -35, -4.2, -32); });
    for (const sd of [-1, 1]) { geye(ctx, sd * 1.6, -32.4, 1.05, 1.1, pink); ell(ctx, sd * 2.8, -30.6, 0.8, 0.45, rgba('#ff7aa8', 0.6), null); }
    stroke(ctx, '#a05a6a', lw() * 0.5, () => { ctx.moveTo(-0.8, -29.8); ctx.quadraticCurveTo(0, -29.4, 0.8, -29.8); });
    for (let i = -2; i <= 2; i++) { const x = i * 1.7, y = -37 - (2 - Math.abs(i)) * 0.5; for (let p = 0; p < 5; p++) { const a = (p / 5) * TAU + t * 0.5; ell(ctx, x + Math.cos(a) * 0.6, y + Math.sin(a) * 0.6, 0.45, 0.45, gold, null); } ell(ctx, x, y, 0.35, 0.35, VERM, null); }
    shape(ctx, PAPER, () => { ctx.moveTo(-1, -35.6); ctx.lineTo(-3.4, -33.4 + Math.sin(t * 3)); ctx.lineTo(-1.6, -34.6); }, null);
    ctx.restore();
  }

  // ------------------------------------------------------------------ Teppō Gunner
  /** A gunner kneeling behind a long matchlock that fires starlight: a slow cord smoking at its lock, a blinding shot. */
  function teppo(ctx, P, look, A) {
    const t = A.t, b = blow(A.atk), g = gait(A, 0.8);
    const skin = P.skin, brown = P.cloth, gold = P.trim, lt = shade(skin, 0.3);
    const kick = b.p >= 0 ? Math.max(0, 1 - b.p * 2.5) : 0, aim = b.wind;
    ctx.save(); ctx.translate(0, -Math.abs(g.s) * 0.5);
    // Kneeling: the left knee up, the right down.
    chain(ctx, [{ x: -3, y: -11 }, { x: -6.4, y: -9.4 }, { x: -6, y: -1.8 }], [2.4, 2.1, 1.6], shade(brown, 0.1)); footwear(ctx, -6, 0, 'tabi');
    chain(ctx, [{ x: 3, y: -11 }, { x: 4.6, y: -3 }, { x: 10, y: -1.6 }], [2.4, 2.1, 1.6], brown); ell(ctx, 10.8, -1.4, 1.8, 1, '#f0ece4');
    for (const x of [-3.4, 0, 3.4]) lamellar(ctx, x, -14.4, 1.8, 2.1, 4.4, 2, '#3a3040', gold);
    shape(ctx, vgrad(ctx, -25, -11, shade(brown, 0.3), brown), () => { ctx.moveTo(-5.6, -24.4); ctx.quadraticCurveTo(0, -26.4, 5.6, -24.4); ctx.lineTo(5, -12); ctx.quadraticCurveTo(0, -11, -5, -12); });
    lamellar(ctx, 0, -24, 4.8, 4.6, 8.6, 3, '#3a3040', gold);
    // The gun: across the body, its muzzle down the field; it rocks back on the shot.
    const ga = 0.32, gx = -3.4 - kick * 2.4, gy = -21 - kick * 1.4;
    const mz = { x: gx + Math.cos(ga) * 28, y: gy + Math.sin(ga) * 28 };
    arm(ctx, { x: -5, y: -23 }, { x: -6.6, y: -18.6 }, { x: gx + Math.cos(ga) * 4, y: gy + Math.sin(ga) * 4 + 1 }, 1.7, brown, skin, { hand: false });
    at(ctx, gx, gy, ga, () => {
      shape(ctx, vgrad(ctx, -2, 2.6, '#8a5a32', '#4a2a14'), () => { ctx.moveTo(-2, -1.4); ctx.lineTo(10, -1.2); ctx.lineTo(10, 1.4); ctx.lineTo(4, 1.6); ctx.quadraticCurveTo(0, 2.8, -2.4, 2.2); });
      shape(ctx, vgrad(ctx, -1, 1, '#9aa0ae', '#3a3a46'), () => { ctx.rect(8, -1, 20, 1.6); });
      for (const x of [12, 18, 24]) shape(ctx, gold, () => { ctx.rect(x, -1.3, 0.9, 2.2); }, null);
      shape(ctx, gold, () => { ctx.rect(26.6, -1.4, 1.6, 2.4); }, INK, lw() * 0.5);
      shape(ctx, '#2a2a34', () => { ctx.rect(6, -2.6, 2.2, 1.6); });
    });
    // The match cord's ember, smoking.
    const ex = gx + Math.cos(ga) * 7, ey = gy + Math.sin(ga) * 7 - 2.6;
    glow(ctx, ex, ey, 2.4 + aim * 2, '#ff7a3a', 0.6 + aim * 0.3); ell(ctx, ex, ey, 0.6, 0.6, '#ffd0a0', null);
    for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1, was = ctx.globalAlpha; ctx.globalAlpha = was * 0.5 * (1 - k); ell(ctx, ex + Math.sin(t * 2 + i) * 1.2, ey - 1 - k * 7, 0.6 + k * 1.3, 0.5 + k, '#d8d0c8', null); ctx.globalAlpha = was; }
    // Aiming: a light gathering at the muzzle; firing: a star-white flash and a puff of smoke.
    if (aim > 0.1) glow(ctx, mz.x, mz.y, 3 + aim * 5, '#9af0ff', aim * 0.7);
    if (b.p >= 0 && b.p < 0.6) {
      const k = 1 - b.p / 0.6, was = ctx.globalAlpha;
      glow(ctx, mz.x + 3, mz.y + 1, 14 * k, '#ffffff', 0.9 * k);
      ctx.globalAlpha = was * k;
      shape(ctx, '#e8fbff', () => { for (let i = 0; i < 10; i++) { const a = ga + (i / 10) * TAU, r = i % 2 ? 2.2 : 7 * k + 2; const x = mz.x + 3 + Math.cos(a) * r, y = mz.y + 1 + Math.sin(a) * r * 0.7; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } }, null);
      ctx.globalAlpha = was * (1 - k) * 0.7;
      ell(ctx, mz.x + 6 + b.p * 8, mz.y - b.p * 8, 3 + b.p * 6, 2.4 + b.p * 4, '#c8c4d0', null);
      ctx.globalAlpha = was;
    }
    const rh = { x: gx + Math.cos(ga) * 14, y: gy + Math.sin(ga) * 14 + 1 };
    arm(ctx, { x: 5, y: -23 }, { x: 7.4, y: -17.4 }, rh, 1.7, brown, skin);
    ell(ctx, gx + Math.cos(ga) * 4, gy + Math.sin(ga) * 4 + 1, 1.4, 1.3, skin);
    // The head: an eye squinted down the barrel, the other wide; a wide war hat.
    ell(ctx, -0.6, -28.4, 4, 3.8, vgrad(ctx, -32, -24.6, lt, skin));
    geye(ctx, -2.2, -28.6, 0.9, 0.85 * (1 - aim * 0.6), P.eye);
    geye(ctx, 1.2, -28.8, 1.1, 1, P.eye);
    stroke(ctx, INK, lw() * 0.5, () => { ctx.moveTo(-1.6, -26.2); ctx.lineTo(0.6, -26.4); });
    jingasa(ctx, -0.6, -31.4, 7.6, '#2a2018', gold, 0.5);
    ctx.restore();
  }

  // ------------------------------------------------------------------ the towers
  /** A small defender on a tower: archer, priest, gunner, guard; its shot as it fires (d.shot), its aim (d.aim). */
  function defender(ctx, P, d, x, y, s, t, dim) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (dim) ctx.globalAlpha *= 0.55;
    const dx = Math.cos(d.dir), dyr = Math.sin(d.dir), face = dx >= 0 ? 1 : -1, shot = d.shot || 0;
    const skin = d.k === 'priest' ? '#e8e0f8' : d.k === 'gunner' ? '#7ab8c8' : '#8ad8b8';
    const robe = d.k === 'priest' ? PAPER : d.k === 'guard' ? VERM : '#1e3a5a';
    // Body, head, hat.
    shape(ctx, vgrad(ctx, -9, 0, shade(robe, 0.3), robe), () => { ctx.moveTo(-2.4, -8.6); ctx.quadraticCurveTo(0, -9.6, 2.4, -8.6); ctx.lineTo(2.8, 0); ctx.lineTo(-2.8, 0); });
    if (d.k === 'guard') lamellar(ctx, 0, -8.6, 2.6, 2.4, 5, 3, VERM, GOLD);
    ell(ctx, 0, -11, 2.1, 2, skin);
    ell(ctx, -0.7, -11.1, 0.42, 0.42, '#ffe14a', null); ell(ctx, 0.7, -11.1, 0.42, 0.42, '#ffe14a', null);
    if (d.k === 'priest') shape(ctx, '#14101a', () => { ctx.moveTo(-1.6, -12.4); ctx.quadraticCurveTo(-1.6, -15.6, 0.4, -16.4); ctx.quadraticCurveTo(1.8, -15, 1.6, -12.4); });
    else if (d.k === 'guard') { ell(ctx, 0, -12.4, 2.4, 1.5, '#1e1620'); stroke(ctx, GOLD, 0.6, () => { ctx.moveTo(-0.4, -13.2); ctx.lineTo(-2, -16); ctx.moveTo(0.4, -13.2); ctx.lineTo(2, -16); }); }
    else jingasa(ctx, 0, -12.4, 3.2, '#1e1620', GOLD, 0.45);
    const hx = face * 2.6 + dx * 1.4, hy = -6.6 + dyr * 1.4;
    if (d.k === 'archer') {
      // The bow toward its mark, the string drawn again as it recovers from a shot.
      const a = Math.atan2(dyr * 0.6, dx), draw = 1 - shot;
      at(ctx, hx, hy, a, () => { stroke(ctx, '#4a2a1a', 0.9, () => { ctx.moveTo(-1.6, -7); ctx.quadraticCurveTo(2.2, 0, -1.6, 7); }); stroke(ctx, PAPER, 0.35, () => { ctx.moveTo(-1.6, -7); ctx.lineTo(-1.6 - draw * 3, 0); ctx.lineTo(-1.6, 7); }); if (draw > 0.4) pole(ctx, -1.6 - draw * 3, 0, 3, 0, 0.25, '#c8b088'); });
    } else if (d.k === 'priest') {
      ofuda(ctx, hx, hy - 1, Math.atan2(dyr, dx) + Math.PI / 2, 0.9, shot > 0.2 ? '#ff5a7a' : null);
      if (shot > 0.1) glow(ctx, hx, hy, 6 * shot, '#ff5a7a', 0.7 * shot);
    } else if (d.k === 'gunner') {
      const a = Math.atan2(dyr * 0.7, dx);
      at(ctx, -face * 0.6, -7, a, () => { shape(ctx, '#3a3a46', () => { ctx.rect(0, -0.5, 10, 1); }); shape(ctx, '#6a4a2a', () => { ctx.rect(-2, -0.8, 3.4, 1.6); }); });
      const mx = -face * 0.6 + Math.cos(a) * 10, my = -7 + Math.sin(a) * 10;
      if (d.aim > 0) glow(ctx, mx, my, 2 + d.aim * 5, '#9af0ff', d.aim * 0.8);
      if (shot > 0.3) { glow(ctx, mx, my, 9 * shot, '#ffffff', 0.9 * shot); }
    } else if (d.k === 'guard') {
      const a = shot > 0 ? lerp(-2.2, 0.8, 1 - shot) * face : -1.2 * face;
      katana(ctx, hx, hy, face > 0 ? a : Math.PI - a, 9);
      if (shot > 0.2) { const was = ctx.globalAlpha; ctx.globalAlpha = was * shot; stroke(ctx, '#ffffff', 0.8, () => { ctx.arc(0, -6, 9, face > 0 ? -1.2 : Math.PI + 1.2, face > 0 ? 0.6 : Math.PI - 0.6, face < 0); }); ctx.globalAlpha = was; }
    }
    ell(ctx, hx, hy, 0.9, 0.85, skin);
    ctx.restore();
  }
  /** A tiled roof with upturned eaves: its eaves at y, half w wide, h tall, a gold ridge; carp at its ends if asked. */
  function roof(ctx, y, w, h, tile, gold, o = {}) {
    const lt = shade(tile, 0.3), dk = shade(tile, -0.35), up = o.up || h * 0.45;
    shape(ctx, vgrad(ctx, y - h, y, lt, tile), () => { ctx.moveTo(-w - up * 0.4, y - up); ctx.quadraticCurveTo(-w * 0.8, y + h * 0.05, -w * 0.4, y); ctx.lineTo(w * 0.4, y); ctx.quadraticCurveTo(w * 0.8, y + h * 0.05, w + up * 0.4, y - up); ctx.quadraticCurveTo(w * 0.75, y - h * 0.38, w * 0.58, y - h); ctx.lineTo(-w * 0.58, y - h); ctx.quadraticCurveTo(-w * 0.75, y - h * 0.38, -w - up * 0.4, y - up); });
    // Rows of tiles running down it.
    stroke(ctx, dk, lw() * 0.5, () => { const n = Math.round(w * 0.9); for (let i = 1; i < n; i++) { const k = i / n, x = lerp(-w * 0.58, w * 0.58, k); ctx.moveTo(x, y - h + 0.3); ctx.lineTo(lerp(-w * 0.95, w * 0.95, k), y - 0.4); } });
    stroke(ctx, gold, lw() * 1.1, () => { ctx.moveTo(-w - up * 0.4, y - up); ctx.quadraticCurveTo(-w * 0.8, y + h * 0.05, -w * 0.4, y); ctx.lineTo(w * 0.4, y); ctx.quadraticCurveTo(w * 0.8, y + h * 0.05, w + up * 0.4, y - up); });
    shape(ctx, gold, () => { ctx.rect(-w * 0.6, y - h - 0.9, w * 1.2, 1.1); }, null);
    if (o.carp) for (const sd of [-1, 1]) shape(ctx, gold, () => { const x = sd * w * 0.6; ctx.moveTo(x, y - h - 0.4); ctx.quadraticCurveTo(x + sd * 0.6, y - h - 3.6, x - sd * 0.6, y - h - 4.6); ctx.quadraticCurveTo(x + sd * 1.4, y - h - 3, x + sd * 1.6, y - h - 0.4); }, INK, lw() * 0.5);
    if (o.gable) { shape(ctx, vgrad(ctx, y - h * 1.2, y - h * 0.2, lt, tile), () => { ctx.moveTo(-w * 0.28, y - h * 0.15); ctx.lineTo(0, y - h * 1.1); ctx.lineTo(w * 0.28, y - h * 0.15); }); stroke(ctx, gold, lw() * 0.9, () => { ctx.moveTo(-w * 0.28, y - h * 0.15); ctx.lineTo(0, y - h * 1.1); ctx.lineTo(w * 0.28, y - h * 0.15); }); mon(ctx, 0, y - h * 0.48, h * 0.2, gold); }
  }
  /** A stone base: curved sloping walls of fitted blocks, from (0, 0) up to y, half w0 wide at the foot and w1 at the top. */
  function ishigaki(ctx, y, w0, w1, stone, seed) {
    const lt = shade(stone, 0.25), dk = shade(stone, -0.35);
    shape(ctx, vgrad(ctx, y, 0, lt, stone), () => { ctx.moveTo(-w0, 0); ctx.quadraticCurveTo(-w1 * 1.02, y * 0.4, -w1, y); ctx.lineTo(w1, y); ctx.quadraticCurveTo(w1 * 1.02, y * 0.4, w0, 0); });
    stroke(ctx, dk, lw() * 0.55, () => {
      const rows = Math.round(-y / 2.4);
      for (let r = 1; r < rows; r++) { const k = r / rows, yy = y * k, w = lerp(w0, w1, Math.pow(k, 0.6)); ctx.moveTo(-w, yy); ctx.lineTo(w, yy); for (let x = -w + 1.6 + hash(seed + r) * 2.4; x < w - 1; x += 2.6 + hash(seed + r * 7 + x) * 2.2) { ctx.moveTo(x, yy); ctx.lineTo(x + 0.2, yy - y / rows); } }
    });
  }
  /** Cracks across a worn tower, more of them the more it is worn (each one stays where it first appeared). */
  function cracks(ctx, wear, seed, x0, x1, y0, y1) {
    const n = Math.floor(wear * 9);
    const path = (dx) => () => { for (let i = 0; i < n; i++) { let x = lerp(x0, x1, hash(seed + i * 3.1)) + dx, y = lerp(y0, y1, hash(seed + i * 5.7)); ctx.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (hash(seed + i * 11 + k) - 0.5) * 3.4; y += 1.2 + hash(seed + i * 13 + k) * 1.4; ctx.lineTo(x, y); } } };
    stroke(ctx, 'rgba(255,240,220,0.22)', lw() * 0.6, path(0.35));
    stroke(ctx, 'rgba(10,6,10,0.85)', lw() * 0.6, path(0));
  }
  /** Smoke and fire on a badly worn tower. */
  function damage(ctx, A, wear, pts) {
    if (wear < 0.4) return;
    for (const [x, y, i] of pts) {
      H.steam(ctx, x, y, A.t * 0.6 + i * 0.37, wear > 0.7 ? '#3a3038' : '#8a8090', wear > 0.7 ? 3 : 2);
      if (wear > 0.65) { const f = Math.sin(A.t * 13 + i * 2) * 0.6; glow(ctx, x, y, 5, '#ff7a2a', 0.5); shape(ctx, rgrad(ctx, x, y - 1, 3, '#fff2a0', '#ff6a1a'), () => { ctx.moveTo(x - 1.6, y + 0.6); ctx.quadraticCurveTo(x - 1.2, y - 2.6, x + f, y - 4.4); ctx.quadraticCurveTo(x + 1.2, y - 2, x + 1.6, y + 0.6); }, null); }
    }
  }
  /** Spinning stars over a stunned tower; golden motes rising over one being mended. */
  function towerState(ctx, A, top, w) {
    const m = A.m || {}, t = A.t;
    if (m.stunned) for (let i = 0; i < 4; i++) { const a = t * 4 + (i * TAU) / 4; shape(ctx, '#ffe14a', () => { const x = Math.cos(a) * w * 0.6, y = top - 3 + Math.sin(a) * 1.6; for (let k = 0; k < 10; k++) { const b = (k / 10) * TAU, r = k % 2 ? 0.5 : 1.3; if (k) ctx.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); else ctx.moveTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } }, INK, lw() * 0.4); }
    if (m.mended) for (let i = 0; i < 6; i++) { const k = (t * 0.7 + i / 6) % 1, x = (hash(i * 3.3) - 0.5) * w * 1.6, y = -k * -top; const was = ctx.globalAlpha; ctx.globalAlpha = was * (1 - k); glow(ctx, x, y, 3, GOLD, 0.8); ell(ctx, x, y, 0.6, 0.6, '#fff8d0', null); ctx.globalAlpha = was; }
  }
  /** A tower falling: it sinks into its own base in a cloud of dust. */
  function falling(ctx, A, h, w, fn) {
    const d = A.dying || 0;
    if (d <= 0) { fn(); return; }
    ctx.save(); ctx.beginPath(); ctx.rect(-w * 3, -h * 2, w * 6, h * 2 + 0.5); ctx.clip();
    ctx.translate(0, ease(d) * h * 0.7); ctx.rotate(Math.sin(d * 9) * 0.03 * d);
    fn(); ctx.restore();
    const was = ctx.globalAlpha;
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI, r = w * (0.6 + d * 0.8); ctx.globalAlpha = was * 0.55 * (1 - d * 0.6); ell(ctx, Math.cos(a) * r * 1.1, -2 - Math.sin(a) * r * 0.35 - d * 4, w * 0.35 + d * 4, w * 0.22 + d * 3, '#9a90a0', null); }
    ctx.globalAlpha = was;
  }

  // ------------------------------------------------------------------ Gate Tower (yagura)
  /** A watchtower of black timber and vermilion lacquer on a stone base, its gate below, its defender on top. */
  function yagura(ctx, P, look, A) {
    const m = A.m || {}, t = A.t, wear = m.wear || 0, timber = P.skin, red = P.cloth, gold = P.trim, lamp = P.eye;
    const defs = m.defs || [{ k: 'archer', shot: 0, dir: Math.PI / 2, aim: 0 }];
    if (m.haste) glow(ctx, 0, -30, 40, '#ff6a3a', 0.25);
    falling(ctx, A, 60, 20, () => {
      ishigaki(ctx, -14, 20.5, 16.4, '#5a5468', 3);
      // The gate: its doors swinging open as warriors march out, a warm light behind.
      const open = m.gate ? 1 : 0;
      shape(ctx, '#0e0a10', () => { ctx.rect(-5.4, -12, 10.8, 12); });
      if (open) { glow(ctx, 0, -5, 12, lamp, 0.55); shape(ctx, rgba(lamp, 0.35), () => { ctx.moveTo(-5, 0); ctx.lineTo(-8, 3); ctx.lineTo(8, 3); ctx.lineTo(5, 0); }, null); }
      for (const sd of [-1, 1]) { const w = open ? 1.6 : 5.2, x0 = sd * 5.2; shape(ctx, vgrad(ctx, -12, 0, shade(red, 0.15), shade(red, -0.25)), () => { ctx.moveTo(x0, -11.8); ctx.lineTo(x0 - sd * w, -11.6 + (open ? 0.6 : 0)); ctx.lineTo(x0 - sd * w, -0.2 - (open ? 0.6 : 0)); ctx.lineTo(x0, 0); }); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) ell(ctx, x0 - sd * w * (0.3 + j * 0.4), -9.6 + i * 3.6, 0.38, 0.38, gold, null); }
      shape(ctx, timber, () => { ctx.rect(-7, -13.4, 14, 1.6); });
      // The first storey: black timber, vermilion pillars, lattice windows lit from within.
      shape(ctx, vgrad(ctx, -30, -14, shade(timber, 0.3), timber), () => { ctx.rect(-15, -29, 30, 15); });
      for (const x of [-15, -7.6, 7.6, 15]) shape(ctx, vgrad(ctx, -29, -14, shade(red, 0.25), red), () => { ctx.rect(x - 1, -29, 2, 15); });
      for (const x of [-11.3, 11.3]) { shape(ctx, rgba(lamp, 0.85), () => { ctx.rect(x - 2.4, -25, 4.8, 5); }); glow(ctx, x, -22.5, 5, lamp, 0.35); stroke(ctx, timber, lw() * 0.6, () => { for (let i = 1; i < 3; i++) { ctx.moveTo(x - 2.4 + i * 1.6, -25); ctx.lineTo(x - 2.4 + i * 1.6, -20); } ctx.moveTo(x - 2.4, -22.5); ctx.lineTo(x + 2.4, -22.5); }); }
      // Arrow slits and the crest over the gate.
      for (const x of [-4, 0, 4]) shape(ctx, '#0a0608', () => { ctx.moveTo(x - 0.8, -17); ctx.lineTo(x, -18.6); ctx.lineTo(x + 0.8, -17); }, null);
      mon(ctx, 0, -24.4, 3.2, gold, '#1a1218');
      roof(ctx, -29, 19, 6, '#2a2836', gold);
      // The lookout: an open floor on pillars, a railing, the defender, a small roof over all.
      shape(ctx, vgrad(ctx, -38, -34, shade(timber, 0.3), timber), () => { ctx.rect(-11, -36.4, 22, 2); });
      for (const x of [-10, 10]) shape(ctx, red, () => { ctx.rect(x - 0.8, -48, 1.6, 12); });
      shape(ctx, rgba(lamp, 0.12), () => { ctx.rect(-9.2, -48, 18.4, 11.6); }, null);
      const dim = m.stunned;
      defs.forEach((d, i) => defender(ctx, P, d, defs.length > 1 ? (i - 0.5) * 9 : 0, -36.4, 0.95, t, dim));
      shape(ctx, red, () => { ctx.rect(-11, -40.4, 22, 1.1); });
      stroke(ctx, timber, lw() * 0.8, () => { for (let x = -9; x <= 9; x += 3) { ctx.moveTo(x, -39.3); ctx.lineTo(x, -36.4); } });
      roof(ctx, -48, 13.6, 7.4, '#2a2836', gold, { carp: true });
      cracks(ctx, wear, 17, -15, 15, -30, -16);
      if (wear > 0.3) cracks(ctx, wear - 0.3, 41, -18, 18, -13, -2);
      damage(ctx, A, wear, [[-9, -31, 1], [8, -50, 2], [12, -30, 3]]);
      towerState(ctx, A, -58, 18);
    });
  }

  // ------------------------------------------------------------------ The Keep (tenshu)
  /** The Shogunate's keep: a great stone base, five roofs with gold at every ridge, its gate barred by a seal while both gate towers stand; its great drum and great bow on the terrace. */
  function tenshu(ctx, P, look, A) {
    const m = A.m || {}, t = A.t, wear = m.wear || 0, timber = P.skin, red = P.cloth, gold = P.trim, lamp = P.eye;
    const defs = m.defs || [{ k: 'drum', shot: 0, dir: Math.PI / 2, aim: 0 }, { k: 'bow', shot: 0, dir: Math.PI / 2, aim: 0 }];
    if (m.haste) glow(ctx, 0, -34, 46, '#ff6a3a', 0.25);
    falling(ctx, A, 66, 20, () => {
      ishigaki(ctx, -13, 20.5, 17.4, '#4a4458', 9);
      // The great gate.
      shape(ctx, '#0e0a10', () => { ctx.rect(-5, -11, 10, 11); });
      for (const sd of [-1, 1]) { shape(ctx, vgrad(ctx, -11, 0, shade(red, 0.1), shade(red, -0.3)), () => { ctx.rect(sd > 0 ? 0.1 : -4.9, -10.8, 4.8, 10.8); }); for (let i = 0; i < 4; i++) ell(ctx, sd * 2.5, -9 + i * 2.6, 0.4, 0.4, gold, null); }
      shape(ctx, timber, () => { ctx.rect(-6.6, -12.4, 13.2, 1.6); });
      // Tier one, with a triangular gable.
      const tier = (y0, y1, w, wins) => {
        shape(ctx, vgrad(ctx, y1, y0, shade(timber, 0.35), timber), () => { ctx.rect(-w, y1, w * 2, y0 - y1); });
        for (const x of [-w, w]) shape(ctx, red, () => { ctx.rect(x - 0.8, y1, 1.6, y0 - y1); });
        for (let i = 0; i < wins; i++) { const x = -w + ((i + 0.5) * 2 * w) / wins; shape(ctx, rgba(lamp, 0.85), () => { ctx.rect(x - 1.4, lerp(y1, y0, 0.25), 2.8, (y0 - y1) * 0.45); }); glow(ctx, x, lerp(y1, y0, 0.45), 3.4, lamp, 0.3); stroke(ctx, timber, lw() * 0.5, () => { ctx.moveTo(x, lerp(y1, y0, 0.25)); ctx.lineTo(x, lerp(y1, y0, 0.7)); }); }
      };
      tier(-13, -24, 13.6, 4); roof(ctx, -24, 17.4, 4.6, '#2a2836', gold, { gable: true });
      tier(-28, -36, 11, 3); roof(ctx, -36, 14, 4.2, '#2a2836', gold);
      tier(-39.6, -46, 8.4, 3); roof(ctx, -46, 11.2, 3.8, '#2a2836', gold, { gable: true });
      tier(-49.4, -54.6, 6, 2); roof(ctx, -54.6, 8.6, 4.6, '#2a2836', gold, { carp: true });
      // The terrace defenders: the great drum on the left, the great bow on the right.
      const dim = m.stunned;
      const drum = defs.find((d) => d.k === 'drum'), bow = defs.find((d) => d.k === 'bow');
      if (drum) {
        const s = drum.shot || 0, x = -12.6, y = -13;
        if (dim) ctx.globalAlpha *= 0.6;
        pole(ctx, x - 3.4, y, x - 3.4, y - 6.6, 0.45, '#3a2418'); pole(ctx, x + 3.4, y, x + 3.4, y - 6.6, 0.45, '#3a2418');
        ell(ctx, x, y - 5.6, 3.4 * (1 + s * 0.06), 3.3 * (1 + s * 0.06), rgrad(ctx, x, y - 5.6, 3.4, '#fff2d8', '#d8b888'));
        shape(ctx, VERM, () => { ctx.arc(x, y - 5.6, 1.4, 0, Math.PI * 1.3); }, null);
        if (s > 0) { const was = ctx.globalAlpha; ctx.globalAlpha = was * s; stroke(ctx, GOLD, lw() * 1.4, () => { ctx.arc(x, y - 5.6, 4 + (1 - s) * 10, 0, TAU); }); ctx.globalAlpha = was; }
        defender(ctx, P, { k: 'guard', shot: 0, dir: Math.PI / 2 }, x + 3.4, y, 0.62, t, false);
        stroke(ctx, '#c8a878', 0.5, () => { ctx.moveTo(x + 4, y - 4.6); ctx.lineTo(x + 1.6 - s * 1.2, y - 6.6 + s * 1.2); });
        if (dim) ctx.globalAlpha /= 0.6;
      }
      if (bow) {
        const x = 12.4, y = -13, dx = Math.cos(bow.dir), a = Math.atan2(Math.sin(bow.dir) * 0.6, dx), draw = 1 - (bow.shot || 0);
        defender(ctx, P, { k: 'archer', shot: 1, dir: bow.dir }, x, y, 0.72, t, dim);
        at(ctx, x + Math.sign(dx || 1) * 1.6, y - 5, a, () => { stroke(ctx, '#4a2a1a', 1.1, () => { ctx.moveTo(-1.6, -8.6); ctx.quadraticCurveTo(3.4, 0, -1.6, 8.6); }); stroke(ctx, GOLD, 0.4, () => { ctx.moveTo(-1.6, -8.6); ctx.quadraticCurveTo(3.4, 0, -1.6, 8.6); }); stroke(ctx, PAPER, 0.35, () => { ctx.moveTo(-1.6, -8.6); ctx.lineTo(-1.6 - draw * 3.6, 0); ctx.lineTo(-1.6, 8.6); }); if (draw > 0.4) { pole(ctx, -1.6 - draw * 3.6, 0, 4, 0, 0.3, '#c8b088'); if (draw > 0.8) glow(ctx, 4, 0, 3, GOLD, 0.6); } });
      }
      cracks(ctx, wear, 23, -13.6, 13.6, -46, -14);
      if (wear > 0.3) cracks(ctx, wear - 0.3, 57, -19, 19, -12, -2);
      damage(ctx, A, wear, [[-10, -26, 1], [9, -38, 2], [-6, -48, 3], [4, -57, 4]]);
      // Barred: a sacred rope across the gate hung with paper, a seal of light over it, a shimmering dome round the keep.
      if (m.barred) {
        const p = 0.75 + 0.25 * Math.sin(t * 2.4), was = ctx.globalAlpha;
        ctx.globalAlpha = was * 0.16 * p;
        ell(ctx, 0, -28, 27, 38, '#ff5a3a', null);
        ctx.globalAlpha = was * 0.55 * p;
        stroke(ctx, '#ffb43a', lw() * 1.2, () => { ctx.ellipse(0, -28, 27, 38, 0, Math.PI, TAU); });
        ctx.globalAlpha = was;
        stroke(ctx, '#d8b870', lw() * 2.2, () => { ctx.moveTo(-6.4, -10); ctx.quadraticCurveTo(0, -6.6, 6.4, -10); });
        for (const x of [-3.4, 0, 3.4]) shape(ctx, PAPER, () => { const y = -8.4 + (x === 0 ? 0.6 : 0); ctx.moveTo(x - 0.6, y); ctx.lineTo(x + 0.6, y + 1.2); ctx.lineTo(x - 0.6, y + 2.4); ctx.lineTo(x + 0.6, y + 3.6); }, INK, lw() * 0.4);
        glow(ctx, 0, -6, 12 * p, '#ff5a3a', 0.5);
        stroke(ctx, '#ffd76a', lw() * 1.1, () => { ctx.arc(0, -6, 5.4, 0, TAU); ctx.moveTo(4.6, -6); ctx.arc(0, -6, 4.6, 0, TAU); for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + t * 0.6 + (i * 2 * TAU) / 5, x = Math.cos(a) * 4.4, y = -6 + Math.sin(a) * 4.4; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } });
        for (let i = 0; i < 6; i++) { const a = t * 0.5 + (i * TAU) / 6; ofuda(ctx, Math.cos(a) * 24, -28 + Math.sin(a) * 6, Math.sin(a + t) * 0.2, 1.4, '#ff7a3a'); }
      }
      towerState(ctx, A, -62, 18);
    });
  }

  /** What is left of a fallen tower (drawn by the battle at its place, in the same units): stumps of the stone base, charred beams, a broken roof, smoke. */
  function ruin(ctx, keep, t) {
    const w = keep ? 20 : 19;
    ishigaki(ctx, -5.5, w + 0.5, w - 2, '#4a4458', keep ? 9 : 3);
    shape(ctx, '#3a3440', () => { for (let i = 0; i <= 12; i++) { const x = -w + (i / 12) * 2 * w, y = -5.5 - hash(i + (keep ? 5 : 1)) * 4; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.lineTo(w, -5.3); ctx.lineTo(-w, -5.3); });
    for (let i = 0; i < 4; i++) { const x = -w * 0.7 + i * w * 0.45, a = -1.2 + hash(i * 3 + 1) * 1.4; at(ctx, x, -6, a, () => { shape(ctx, vgrad(ctx, -1, 1, '#3a2a24', '#140c0a'), () => { ctx.rect(0, -0.9, 10 + hash(i) * 6, 1.8); }); glow(ctx, 9, 0, 2.6, '#ff6a1a', 0.4 + 0.2 * Math.sin(t * 5 + i)); }); }
    at(ctx, w * 0.2, -9, 0.18, () => { shape(ctx, '#2a2836', () => { ctx.moveTo(-9, 0); ctx.lineTo(9, -1); ctx.lineTo(7, -4.4); ctx.lineTo(-6.6, -3.6); }); stroke(ctx, GOLD, lw() * 1.1, () => { ctx.moveTo(-9, 0); ctx.lineTo(9, -1); }); });
    for (let i = 0; i < 3; i++) H.steam(ctx, -w * 0.5 + i * w * 0.5, -10, t * 0.5 + i * 0.3, '#5a5060', 2);
  }

  // ------------------------------------------------------------------ register
  const ARTS = { ashigaru, wisp, shinobi, yumi, taiko, ronin, kitsune, oni, tengu, onmyoji, kusari, sohei, miko, teppo };
  for (const [k, fn] of Object.entries(ARTS)) MUTANT_ART.ARTS[k] = wrap(fn);
  MUTANT_ART.ARTS.yagura = yagura;
  MUTANT_ART.ARTS.tenshu = tenshu;
  Object.assign(MUTANT_ART.SHADOW, { wisp: 6, shinobi: 9, kitsune: 9, oni: 12, tengu: 10, teppo: 12, taiko: 11, sohei: 11, yagura: 22, tenshu: 23 });
  // (1.7: cracks, damage, towerState, falling, pole and wrap shared with World 11's art, asgard_art.js.)
  return { mon, katana, yari, ofuda, lamellar, jingasa, kasa, hakama, arm, geye, sashimono, hasteFx, roof, ishigaki, mv, surge, at, hash, ruin, cracks, damage, towerState, falling, pole, GOLD, VERM, PAPER, STEEL, INK };
})();
if (typeof window !== 'undefined') window.SHOGUN_ART = SHOGUN_ART;
