/**
 * Merge Beasts 1.7: World 11's gods, drawn (asgard.js has their numbers and moves; asgard_art.js the
 * warriors, the halls and the shared Norse pieces these use). The same way as Worlds 7 to 10: from
 * shapes, facing down the field, feet at (0, 0), about 100 units tall before their size, posed every
 * frame by walking, their blows and each move as it winds up and lands (pose.mut: move, stage, k,
 * phase). Every design is the game's own: these are the gods of the old poems, not anyone's films.
 */
(() => {
  if (typeof MUTANT_ART === 'undefined' || typeof SHOGUN_ART === 'undefined' || !SHOGUN_ART || typeof ASGARD_ART === 'undefined' || !ASGARD_ART) return;
  const H = MUTANT_ART.H;
  const { shape, ell, stroke, vgrad, rgrad, chain, tube, glow, gait, blow, shade, rgba, lerp, ease } = H;
  const S = SHOGUN_ART, N = ASGARD_ART;
  const { mv, surge, at, hash, arm, geye } = S;
  const { legs, tunic, mail, band, fur, helm, beard, face, shield, axe, sword, spear, flames, magmaCracks, raven, wolfHood } = N;
  const GOLD = '#ffd24a', INK = '#141820', ICE = '#9ae8ff', EMBER = '#ff7a2a';
  const TAU = Math.PI * 2;
  const lw = () => H.LW;
  const pole = (ctx, x1, y1, x2, y2, r, col) => chain(ctx, [{ x: x1, y: y1 }, { x: x2, y: y2 }], [r, r], col);
  const mir = (sd, a) => (sd > 0 ? a : Math.PI - a);
  const RAINBOW = ['#ff5a5a', '#ffb03a', '#ffe14a', '#6aff8a', '#5ac8ff', '#a87aff'];

  // ------------------------------------------------------------------ shared pieces
  /** A cloak hung from the shoulders, behind: billowing with the stride, wider as it flares. */
  function cloak(ctx, col, t, o = {}) {
    const w = o.w || 24, top = o.top || -78, hem = o.hem || -4, fl = o.flare || 0, sw = Math.sin(t * 1.6) * 3;
    shape(ctx, vgrad(ctx, top, hem, shade(col, 0.15), shade(col, -0.4)), () => { ctx.moveTo(-16, top); ctx.quadraticCurveTo(-w - fl * 10, lerp(top, hem, 0.5), -w - 4 - fl * 14 + sw, hem); for (let i = 0; i <= 8; i++) ctx.lineTo(lerp(-w - 4 - fl * 14 + sw, w + 4 + fl * 14 + sw, i / 8), hem + (i % 2 ? (o.rag || 0) : 0)); ctx.quadraticCurveTo(w + fl * 10, lerp(top, hem, 0.5), 16, top); });
    if (o.lining) stroke(ctx, o.lining, lw() * 1.4, () => { ctx.moveTo(-16, top); ctx.quadraticCurveTo(-w - fl * 10, lerp(top, hem, 0.5), -w - 4 - fl * 14 + sw, hem); ctx.moveTo(16, top); ctx.quadraticCurveTo(w + fl * 10, lerp(top, hem, 0.5), w + 4 + fl * 14 + sw, hem); });
  }
  /** A god's legs, trousers wound to the knee, boots. */
  function godLegs(ctx, g, col, o = {}) { legs(ctx, g, o.hip || -40, o.w || 7.5, col, Object.assign({ r: 6, lift: 6, stride: 4, knee: 2.4, spread: 2 }, o)); }
  /** Scale armour: rows of little gold scales over a breast, in the box x ±w, y0 to y1. */
  function scales(ctx, y0, y1, w0, w1, col) {
    for (let y = y0; y < y1; y += 2.6) { const w = lerp(w0, w1, (y - y0) / (y1 - y0)), off = Math.round((y - y0) / 2.6) % 2 ? 1.3 : 0; for (let x = -w + off; x <= w; x += 2.6) ell(ctx, x, y, 1.45, 1.7, vgrad(ctx, y - 1.7, y + 1.7, '#fff2b0', col), INK, 0, lw() * 0.35); }
  }
  /** An iron glove: a gauntlet cuff up the forearm and a mailed fist. */
  function glove(ctx, el, hd) {
    const a = Math.atan2(hd.y - el.y, hd.x - el.x);
    ell(ctx, lerp(el.x, hd.x, 0.8), lerp(el.y, hd.y, 0.8), 4.8, 3.4, vgrad(ctx, hd.y - 6, hd.y + 2, '#a8b0bc', '#4a4e58'), INK, a + Math.PI / 2, lw() * 0.6);
    ell(ctx, hd.x, hd.y, 4.8, 4.4, vgrad(ctx, hd.y - 5, hd.y + 5, '#c8d0dc', '#4a4e58'), INK, 0, lw() * 0.6);
    stroke(ctx, '#2a2e38', lw() * 0.6, () => { for (let i = -1; i <= 1; i++) { ctx.moveTo(hd.x + i * 1.6, hd.y - 3.4); ctx.lineTo(hd.x + i * 1.6, hd.y + 1); } });
  }
  /** Arm rings of twisted gold on a bare forearm. */
  function rings(ctx, el, hd, n = 2) { for (let i = 0; i < n; i++) { const k = 0.35 + i * 0.22; ell(ctx, lerp(el.x, hd.x, k), lerp(el.y, hd.y, k), 4.4, 1.6, GOLD, INK, Math.atan2(hd.y - el.y, hd.x - el.x) + Math.PI / 2, lw() * 0.5); } }
  /** A haste glow and motes round any god quickened by a war-cry. */
  const wrap = (fn) => (ctx, P, look, A) => {
    const m = A.m || {};
    if (look.illusion) { ctx.save(); ctx.globalAlpha *= 0.62 + 0.18 * Math.sin(A.t * 9 + (A.seed || 0)); glow(ctx, 0, -50, 60, '#7aff7a', 0.25); }
    if (m.haste) glow(ctx, 0, -50, 60, '#ff6a3a', 0.2);
    if (m.foresight) glow(ctx, 0, -60, 70, '#7ad8ff', 0.25 + 0.1 * Math.sin(A.t * 5));
    fn(ctx, P, look, A);
    if (m.haste) S.hasteFx(ctx, A, 30);
    if (look.illusion) ctx.restore();
  };

  // ------------------------------------------------------------------ Heimdall
  /** The watchman: white and gold, a helm crowned with an arc of rainbow, golden teeth, the sword Höfuð, and Gjallarhorn slung at his side. */
  function heimdall(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, g = gait(A, 0.55), b = blow(A.atk);
    const skin = P.skin, white = P.cloth, gold = P.trim, eyeC = P.eye;
    const cut = mv(A, 'fourcut'), horn = mv(A, 'gjallar'), bri = mv(A, 'bifrost');
    const up = Math.max(surge(cut), b.wind), slash = cut.act ? Math.min(1, cut.act * 3) : b.hit, hk = surge(horn), bk = surge(bri);
    const blowing = horn.act ? 1 - Math.min(1, horn.act * 1.5) : 0;
    ctx.save(); ctx.translate(0, -g.bob * 2);
    cloak(ctx, white, t, { w: 26, lining: gold, flare: hk * 0.6 });
    godLegs(ctx, g, '#d8dce8', { wrap: gold, boot: '#8a6a3a' });
    tunic(ctx, -76, -36, 16, 19, '#e8ecf4', { band: gold, belt: -46 });
    scales(ctx, -73, -50, 13, 15, gold);
    // Gjallarhorn: slung across him, or raised to his lips and blown.
    const hornUp = Math.max(hk, blowing);
    if (hornUp < 0.2) at(ctx, -12, -44, 0.5, () => { shape(ctx, vgrad(ctx, -4, 4, '#fff6dc', '#c8a060'), () => { ctx.moveTo(0, -1.4); ctx.quadraticCurveTo(14, -6, 24, -14); ctx.lineTo(27, -9); ctx.quadraticCurveTo(15, -1, 0, 1.6); }, INK, lw() * 0.6); stroke(ctx, gold, lw() * 1, () => { for (const k of [6, 13, 20]) { ctx.moveTo(k, -4 - k * 0.3); ctx.lineTo(k + 1, 0 - k * 0.3); } }); });
    // His left hand (screen right) holds the sword, or the horn.
    const rest = { x: 26, y: -50 }, high = { x: 20, y: -100 }, low = { x: 28, y: -36 };
    if (hornUp >= 0.2) {
      const hd = { x: lerp(20, 6, hornUp), y: lerp(-56, -84, hornUp) };
      arm(ctx, { x: 16, y: -72 }, { x: 22, y: lerp(-60, -76, hornUp) }, hd, 4.6, white, skin, { cuff: gold });
      at(ctx, hd.x - 2, hd.y, -0.15, () => { shape(ctx, vgrad(ctx, -8, 8, '#fff6dc', '#c8a060'), () => { ctx.moveTo(-6, -1.4); ctx.quadraticCurveTo(10, -10, 30, -26); ctx.lineTo(36, -18); ctx.quadraticCurveTo(14, -2, -6, 1.6); }, INK, lw() * 0.7); stroke(ctx, gold, lw() * 1.2, () => { for (const k of [6, 16, 26]) { ctx.moveTo(k, -6 - k * 0.5); ctx.lineTo(k + 2, -k * 0.5); } }); });
      if (blowing > 0) { glow(ctx, hd.x + 34, hd.y - 26, 40 * blowing, GOLD, 0.6 * blowing); for (let i = 0; i < 3; i++) { const was = ctx.globalAlpha; ctx.globalAlpha = was * blowing * (1 - i * 0.25); stroke(ctx, GOLD, lw() * 2, () => { ctx.arc(hd.x + 34, hd.y - 26, 10 + i * 12 + (1 - blowing) * 30, -1.2, 0.6); }); ctx.globalAlpha = was; } }
    } else {
      const hd = { x: lerp(lerp(rest.x, high.x, up), low.x, slash), y: lerp(lerp(rest.y, high.y, up), low.y, slash) };
      const a = lerp(lerp(-1.0, -1.9, up), 0.8, slash);
      arm(ctx, { x: 16, y: -72 }, { x: lerp(24, 26, up), y: lerp(-60, -82, up) }, hd, 4.6, white, skin, { cuff: gold });
      sword(ctx, hd.x, hd.y, a, 44, { w: 2.2, glow: slash > 0.3 ? '#ffffff' : null, glowK: slash });
      if (slash > 0.2) { const was = ctx.globalAlpha; ctx.globalAlpha = was * slash * 0.8; stroke(ctx, '#ffffff', lw() * 4, () => { ctx.arc(14, -62, 46, -1.6, 0.9); }); ctx.globalAlpha = was; }
    }
    // His right hand (screen left) open, the rainbow light gathering in it for Bifröst.
    const lh = { x: lerp(-24, -26, bk), y: lerp(-48, -86, bk) };
    arm(ctx, { x: -16, y: -72 }, { x: -24, y: lerp(-60, -74, bk) }, lh, 4.6, white, skin, { cuff: gold });
    if (bk > 0) { glow(ctx, lh.x, lh.y, 26 * bk, '#ffffff', 0.5 * bk); RAINBOW.forEach((c, i) => stroke(ctx, rgba(c, 0.85 * bk), lw() * 1.6, () => { ctx.arc(lh.x, lh.y, 6 + i * 2.2, Math.PI * 1.1, Math.PI * 1.9); })); }
    // The head: gold eyes that see everything, a short golden beard, golden teeth, the rainbow-crowned helm.
    face(ctx, 0, -88, 8.2, skin, eyeC, { angry: 0.05 });
    for (const sd of [-1, 1]) glow(ctx, sd * 3.1, -88.4, 7, eyeC, 0.55);
    beard(ctx, 0, -84.6, 6.6, 7.6, '#e8c070', { braid: 1, stache: true });
    shape(ctx, '#3a1a0a', () => { ctx.ellipse(0, -82.6, 2.8, 0.9 + hk * 0.8, 0, 0, TAU); }, INK, lw() * 0.4);
    shape(ctx, GOLD, () => { for (let i = 0; i < 4; i++) ctx.rect(-2.2 + i * 1.15, -83.4, 0.85, 1.1); }, null);
    helm(ctx, 0, -90.4, 9.2, '#f4f6fa', { trim: gold, peak: 1.2, nasal: true });
    RAINBOW.forEach((c, i) => stroke(ctx, c, lw() * 1.5, () => { ctx.arc(0, -96, 12 - i * 1.25, Math.PI * 1.08, Math.PI * 1.92); }));
    glow(ctx, 0, -104, 16, '#ffffff', 0.25 + bk * 0.4);
    ctx.restore();
  }

  // ------------------------------------------------------------------ Skaði
  /** The winter huntress on her skis: a white fur parka and hood, a great bow of ice, a quiver of frost; she crouches to run. */
  function skadi(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, g = gait(A, 0.6), b = blow(A.atk);
    const skin = P.skin, white = P.cloth, ice = P.trim, eyeC = P.eye;
    const vol = mv(A, 'arrowrain'), run = mv(A, 'charge'), call = mv(A, 'swarm'), bliz = mv(A, 'featherstorm');
    const vk = Math.max(surge(vol), b.wind), loose = vol.act ? Math.min(1, vol.act * 2) : b.hit, rk = run.on ? (run.act ? 1 : run.wind) : 0, ck = surge(call), zk = surge(bliz);
    if (zk > 0 || bliz.act) { const k = Math.max(zk, bliz.act ? 1 - bliz.act : 0); for (let i = 0; i < 14; i++) { const a = t * 3 + i * 0.45, r = 30 + (i % 4) * 9; ell(ctx, Math.cos(a) * r, -50 + Math.sin(a) * r * 0.5, 1.6, 1.6, rgba('#ffffff', 0.8 * k), null); } }
    // The skis: two long planks under her, tips curled up, sliding.
    const crouch = rk * 10;
    for (const sd of [-1, 1]) at(ctx, sd * 8, 0, 0, () => { shape(ctx, vgrad(ctx, -8, 22, '#d8a070', '#7a4a22'), () => { ctx.moveTo(-3.2, -10); ctx.lineTo(3.2, -10); ctx.lineTo(3.4, 16); ctx.quadraticCurveTo(3.6, 22, 0, 23); ctx.quadraticCurveTo(-3.6, 22, -3.4, 16); }, INK, lw() * 0.6); stroke(ctx, '#3a2414', lw() * 0.8, () => { ctx.moveTo(0, -8); ctx.lineTo(0, 15); }); ell(ctx, 0, 20.4, 2.4, 1.6, '#f0c890', INK, 0, lw() * 0.4); });
    legs(ctx, { s: rk ? 0 : g.s * 0.5 }, -40 + crouch - g.bob * 1.4, 7.4, '#e8eef4', { r: 6, knee: 3 + rk * 4, stride: 2, boot: '#f4f8fc', fur: '#ffffff' });
    ctx.save(); ctx.translate(0, crouch - g.bob * 1.4);
    tunic(ctx, -76, -36, 16, 19.5, white, { band: ice, belt: -47 });
    fur(ctx, -76, 18, '#ffffff', 7);
    stroke(ctx, '#c8d4e0', lw() * 0.6, () => { for (let i = 0; i < 6; i++) { ctx.moveTo(-12 + i * 5, -66); ctx.lineTo(-13 + i * 5, -40); } });
    // The quiver at her back, arrows of ice.
    at(ctx, 14, -70, 0.35, () => { shape(ctx, '#e8eef4', () => { ctx.rect(-3, 0, 6, 20); }, INK, lw() * 0.6); for (let i = 0; i < 4; i++) { glow(ctx, -2 + i * 1.4, -2, 3, ICE, 0.6); ell(ctx, -2 + i * 1.4, -2.5, 0.8, 2, ICE, null); } });
    // The bow of ice in her right hand (screen left), drawn up at the sky for a volley.
    const bowA = lerp(0, -0.8, vk), bx = lerp(-28, -24, vk), by = lerp(-58, -76, vk);
    arm(ctx, { x: -16, y: -72 }, { x: -24, y: lerp(-64, -74, vk) }, { x: bx, y: by }, 4.4, white, skin, { cuff: ice });
    at(ctx, bx, by, bowA, () => { glow(ctx, 0, 0, 26, ICE, 0.25 + vk * 0.3); stroke(ctx, '#3a6a8a', lw() * 4.2, () => { ctx.moveTo(4, -34); ctx.quadraticCurveTo(-12, 0, 4, 34); }); stroke(ctx, '#e8faff', lw() * 2.4, () => { ctx.moveTo(4, -34); ctx.quadraticCurveTo(-12, 0, 4, 34); }); const nock = 4 + vk * 16 * (1 - loose); stroke(ctx, '#ffffff', lw() * 0.6, () => { ctx.moveTo(4, -34); ctx.lineTo(nock, 0); ctx.lineTo(4, 34); }); if (vk > 0.3 && loose < 0.4) { pole(ctx, nock, 0, -14, 0, 0.8, '#e8faff'); glow(ctx, -15, 0, 7, ICE, 0.8); } });
    const rh = ck > 0 ? { x: 22, y: lerp(-56, -98, ck) } : { x: lerp(18, bx + 20, vk), y: lerp(-52, by, vk) };
    arm(ctx, { x: 16, y: -72 }, { x: 22, y: lerp(-62, -72, Math.max(vk, ck)) }, rh, 4.4, white, skin, { cuff: ice });
    if (rk > 0) for (const sd of [-1, 1]) pole(ctx, sd * 24, -50, sd * 34, -6, 0.9, '#5a4a3a');
    // The head under a fur-ringed hood: pale, frost in her braids, eyes like ice.
    face(ctx, 0, -87, 7.8, skin, eyeC, { angry: 0.15 });
    shape(ctx, vgrad(ctx, -100, -82, '#ffffff', '#d8e4ee'), () => { ctx.moveTo(-10, -82); ctx.quadraticCurveTo(-12.6, -101, 0, -101.6); ctx.quadraticCurveTo(12.6, -101, 10, -82); ctx.quadraticCurveTo(9, -94, 0, -95.2); ctx.quadraticCurveTo(-9, -94, -10, -82); });
    stroke(ctx, '#b8c8d8', lw() * 0.8, () => { for (let i = 0; i < 12; i++) { const a = Math.PI * (0.06 + i * 0.08); ctx.moveTo(Math.cos(a) * 9.6, -88 - Math.sin(a) * 9); ctx.lineTo(Math.cos(a) * 12, -88 - Math.sin(a) * 11.4); } });
    for (let i = 0; i < 3; i++) shape(ctx, ICE, () => { const x = -4 + i * 4; ctx.moveTo(x - 1.2, -100.5); ctx.lineTo(x, -106 - (i === 1 ? 3 : 0)); ctx.lineTo(x + 1.2, -100.5); }, '#3a6a8a', lw() * 0.5);
    ctx.restore();
  }

  // ------------------------------------------------------------------ Týr
  /** The one-handed god of law: a gold-capped stump where his right hand was, a round shield strapped to that forearm, a sword in his left, a red cloak, a chain at his belt. */
  function tyr(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, g = gait(A, 0.55), b = blow(A.atk);
    const skin = P.skin, red = P.cloth, gold = P.trim, eyeC = P.eye;
    const bind = mv(A, 'grab'), oath = mv(A, 'stance'), cut = mv(A, 'fourcut'), cry = mv(A, 'warfan');
    const up = Math.max(surge(cut), b.wind, surge(cry)), slash = cut.act ? Math.min(1, cut.act * 3) : b.hit, gk = surge(bind), sk = Math.max(surge(oath), m.stance ? 1 : 0);
    ctx.save(); ctx.translate(0, -g.bob * 2);
    cloak(ctx, red, t, { w: 25, lining: gold });
    godLegs(ctx, g, '#4a3a30', { wrap: '#c8b890', boot: '#3a2418' });
    tunic(ctx, -76, -36, 17, 19, '#5a5a66', { mail: true, mailTo: -40, band: red, belt: -47 });
    // The chain coiled at his belt, flung out to bind a beast.
    if (gk < 0.3 && !bind.act) for (let i = 0; i < 5; i++) ell(ctx, 10 + (i % 3) * 3, -44 + i * 1.6, 2.6, 1.6, null, '#9aa2ae', 0.3, lw() * 1.4);
    // The stump arm (screen left), the shield strapped to it, raised for the oath parry.
    const sh = { x: -17, y: -72 }, el = { x: -25, y: lerp(-58, -70, sk) }, hd = { x: lerp(-18, -10, sk), y: lerp(-48, -64, sk) };
    chain(ctx, [sh, el, hd], [4.8, 4.2, 3.4], '#5a5a66');
    ell(ctx, hd.x, hd.y, 3.6, 3.2, GOLD);
    shield(ctx, lerp(-18, -8, sk), lerp(-50, -62, sk), 17, red, { paint: 'quarters', col2: gold, glow: sk > 0.2 ? GOLD : null, glowK: sk });
    // The sword arm (screen right).
    const a = lerp(lerp(-0.9, -1.85, up), 0.8, slash);
    const sh2 = { x: 17, y: -72 }, hd2 = { x: lerp(lerp(27, 21, up), 29, slash), y: lerp(lerp(-50, -100, up), -36, slash) };
    if (gk > 0 || bind.act) {
      const ch = { x: lerp(24, 34, gk), y: lerp(-52, -60, gk) };
      arm(ctx, sh2, { x: 26, y: -64 }, ch, 4.8, '#5a5a66', skin, { cuff: gold });
      if (bind.act) stroke(ctx, '#9aa2ae', lw() * 1.8, () => { for (let i = 0; i < 8; i++) { const k = i / 8; ctx.moveTo(ch.x + k * 40, ch.y + k * 60); ctx.ellipse(ch.x + k * 40, ch.y + k * 60, 2.4, 1.4, 0.6, 0, TAU); } });
    } else {
      arm(ctx, sh2, { x: lerp(26, 27, up), y: lerp(-60, -82, up) }, hd2, 4.8, '#5a5a66', skin, { cuff: gold });
      sword(ctx, hd2.x, hd2.y, a, 42, { w: 2.2, glow: slash > 0.3 ? '#ffffff' : null, glowK: slash });
      if (slash > 0.2) { const was = ctx.globalAlpha; ctx.globalAlpha = was * slash * 0.8; stroke(ctx, '#ffffff', lw() * 4, () => { ctx.arc(14, -62, 46, -1.6, 0.9); }); ctx.globalAlpha = was; }
    }
    // The head: stern, a short dark beard, a spectacled helm with a gold crest ridge.
    face(ctx, 0, -88, 8.2, skin, eyeC, { angry: 0.2 });
    beard(ctx, 0, -84.4, 7, 9, '#4a2a1a', { braid: 2, ring: gold, stache: true });
    helm(ctx, 0, -90.4, 9.2, '#8a929e', { spect: true, trim: gold, mail: true, peak: 1.3 });
    shape(ctx, gold, () => { ctx.moveTo(-1.4, -90); ctx.lineTo(0, -103.4); ctx.lineTo(1.4, -90); }, INK, lw() * 0.6);
    if (up > 0.5 && cry.on) glow(ctx, 0, -84, 18, '#ff6a3a', 0.4);
    ctx.restore();
  }

  // ------------------------------------------------------------------ Loki
  /** The trickster: lean and tall in green and gold, hair like wildfire, his mouth sewn with stitches he has torn half open in a grin, green fire in his hands. */
  function loki(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, g = gait(A, 0.7), b = blow(A.atk);
    const skin = P.skin, green = P.cloth, gold = P.trim, fire = P.eye;
    const ill = mv(A, 'clones'), wild = mv(A, 'featherstorm'), shift = mv(A, 'vanish'), tongue = mv(A, 'mindcontrol');
    const ik = surge(ill), wk = Math.max(surge(wild), b.wind), throwK = wild.act ? Math.min(1, wild.act * 2) : b.hit, vk = surge(shift), tk = surge(tongue);
    if (vk > 0) { ctx.save(); ctx.globalAlpha *= 1 - vk * 0.7; }
    ctx.save(); ctx.translate(Math.sin(t * 2.2) * 1.5, -g.bob * 2);
    cloak(ctx, '#123a26', t, { w: 22, lining: gold, rag: 3 });
    godLegs(ctx, g, '#1e3a2a', { w: 6.4, r: 5.2, boot: '#2a1a10', wrap: gold });
    // A long green coat, a snake woven down its front, a tall gold collar.
    tunic(ctx, -76, -24, 14, 20, green, { belt: -48, buckle: gold });
    stroke(ctx, gold, lw() * 1.6, () => { ctx.moveTo(0, -72); for (let i = 1; i <= 8; i++) ctx.quadraticCurveTo((i % 2 ? 5 : -5), -72 + i * 5.6 - 2.8, 0, -72 + i * 5.6); });
    ell(ctx, 0, -73, 2.2, 1.8, gold);
    const collar = () => { ctx.moveTo(-13, -75); ctx.quadraticCurveTo(-15, -84, -8, -85.5); ctx.quadraticCurveTo(0, -82.6, 8, -85.5); ctx.quadraticCurveTo(15, -84, 13, -75); };
    shape(ctx, vgrad(ctx, -86, -74, shade(green, -0.15), shade(green, -0.5)), collar, INK, lw() * 0.6);
    stroke(ctx, gold, lw() * 1.4, collar);
    // Both hands wreathed in green wildfire, spread for his illusions, flung forward for wildfire.
    for (const sd of [-1, 1]) {
      const hd = { x: sd * lerp(lerp(24, 34, ik), 18, sd > 0 ? throwK : 0), y: lerp(lerp(-50, -76, Math.max(ik, wk * (sd > 0 ? 1 : 0.4))), -46, sd > 0 ? throwK : 0) };
      arm(ctx, { x: sd * 14, y: -72 }, { x: sd * 22, y: lerp(-60, -70, ik) }, hd, 4, green, skin, { cuff: gold });
      const fk = 0.4 + Math.max(ik, wk, throwK) * 0.6;
      glow(ctx, hd.x, hd.y - 4, 14 * fk, fire, 0.6);
      for (const [k, col] of [[1, '#2aa84a'], [0.65, fire], [0.35, '#eaffd0']]) shape(ctx, col, () => { const w = 5 * fk * k; ctx.moveTo(hd.x - w, hd.y); for (let i = 0; i <= 6; i++) { const u2 = i / 6, h = w * (2 + 0.7 * Math.sin(t * 9 + i * 1.6 + sd)) * Math.sin(u2 * Math.PI); ctx.lineTo(hd.x - w + u2 * 2 * w, hd.y - h * (i % 2 ? 1 : 0.55)); } ctx.lineTo(hd.x + w, hd.y); }, null);
    }
    // The head: sharp, sly, green eyes, the stitched grin; his hair a blaze.
    shape(ctx, vgrad(ctx, -100, -80, '#ff9a3a', '#c83a12'), () => { ctx.moveTo(-8.6, -80); ctx.quadraticCurveTo(-10.6, -94, -4, -97); ctx.quadraticCurveTo(0, -98.4, 4, -97); ctx.quadraticCurveTo(10.6, -94, 8.6, -80); ctx.lineTo(7, -86); ctx.lineTo(-7, -86); }, INK, lw() * 0.6);
    flames(ctx, 0, -95, 10 + tk * 3, t, 1);
    ell(ctx, 0, -87, 7.2, 8.6, vgrad(ctx, -96, -78, shade(skin, 0.2), skin));
    shape(ctx, '#e8602a', () => { ctx.moveTo(-7, -91); ctx.lineTo(-4.6, -96.5); ctx.lineTo(-3, -92); ctx.lineTo(-0.6, -97.5); ctx.lineTo(1.2, -92.4); ctx.lineTo(3.8, -96.8); ctx.lineTo(4.6, -92); ctx.lineTo(7, -91); ctx.quadraticCurveTo(0, -94, -7, -91); }, INK, lw() * 0.5);
    for (const sd of [-1, 1]) { geye(ctx, sd * 2.9, -88.6, 1.9, 1.2, fire, true); stroke(ctx, '#3a1a0a', lw() * 1.1, () => { ctx.moveTo(sd * 1, -91); ctx.lineTo(sd * 5.6, -92.6); }); }
    stroke(ctx, shade(skin, -0.35), lw() * 0.6, () => { ctx.moveTo(0, -88); ctx.lineTo(0.8, -84.6); });
    const grin = 0.6 + tk * 0.6 + Math.max(0, Math.sin(t * 1.3)) * 0.3;
    shape(ctx, '#2a0a0a', () => { ctx.moveTo(-5, -82); ctx.quadraticCurveTo(0, -79 + grin * 2.4, 5, -82); ctx.quadraticCurveTo(0, -81, -5, -82); }, INK, lw() * 0.5);
    stroke(ctx, '#3a1a0a', lw() * 0.6, () => { for (let i = 0; i < 6; i++) { const x = -4 + i * 1.6; ctx.moveTo(x, -83.2); ctx.lineTo(x, -80.4 + (i > 1 && i < 4 ? grin : 0)); } });
    if (tk > 0) { glow(ctx, 0, -81, 12 * tk, '#c8d8ff', 0.6 * tk); stroke(ctx, rgba('#e8f0ff', 0.8 * tk), lw() * 1, () => { for (let i = 0; i < 3; i++) { const r = 6 + i * 6 + (t * 20) % 6; ctx.arc(0, -81, r, -0.6, 0.6); } }); }
    ctx.restore();
    if (vk > 0) ctx.restore();
  }

  // ------------------------------------------------------------------ Freyja
  /** The lady of the Vanir: a cloak of falcon feathers that opens into wings, golden hair, the necklace Brísingamen burning amber, two great grey cats at her feet that draw her chariot. */
  function freyja(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, g = gait(A, 0.55), b = blow(A.atk);
    const skin = P.skin, rose = P.cloth, gold = P.trim, eyeC = P.eye;
    const sei = mv(A, 'seidr'), chg = mv(A, 'charge'), fal = mv(A, 'leap'), tears = mv(A, 'goldtears');
    const sk = Math.max(surge(sei), b.wind), ck = chg.on ? (chg.act ? 1 : chg.wind) : 0, fk = Math.max(surge(fal), fal.act ? 1 - fal.act : 0), tk = Math.max(surge(tears), tears.act ? 1 - tears.act : 0);
    // The falcon cloak: brown and white barred feathers, opening into wings as she leaps.
    const open = 0.25 + fk * 0.75;
    for (const sd of [-1, 1]) for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + sd * (0.3 + i * (0.06 + 0.2 * open)), L = 46 - i * 3.4 + open * 10;
      shape(ctx, vgrad(ctx, -90, -20, i % 2 ? '#c89a6a' : '#e8d8c0', '#6a4a2a'), () => { ctx.moveTo(sd * 10, -74); ctx.quadraticCurveTo(sd * 10 + Math.cos(a - sd * 0.25) * L * 0.6, -74 + Math.sin(a - sd * 0.25) * L * 0.6 + 20 * (1 - open), sd * 10 + Math.cos(a) * L, -74 + Math.sin(a) * L + 40 * (1 - open)); ctx.quadraticCurveTo(sd * 10 + Math.cos(a + sd * 0.2) * L * 0.5, -74 + Math.sin(a + sd * 0.2) * L * 0.5 + 18 * (1 - open), sd * 12, -70); }, INK, lw() * 0.5);
      stroke(ctx, '#3a2414', lw() * 0.7, () => { for (const k of [0.45, 0.7]) { const x = sd * 10 + Math.cos(a) * L * k, y = -74 + Math.sin(a) * L * k + 40 * (1 - open) * k; ctx.moveTo(x - 1.6, y); ctx.lineTo(x + 1.6, y + 0.4); } });
    }
    ctx.save(); ctx.translate(0, -g.bob * 1.6 - fk * 14);
    shape(ctx, vgrad(ctx, -98, -54, '#ffe9a0', '#e8b040'), () => { ctx.moveTo(-9, -92); ctx.quadraticCurveTo(-15, -76, -14 + Math.sin(t * 2) * 1.5, -56); ctx.lineTo(14 + Math.sin(t * 2 + 1) * 1.5, -56); ctx.quadraticCurveTo(15, -76, 9, -92); ctx.quadraticCurveTo(0, -101, -9, -92); });

    // A long rose gown to the ground.
    shape(ctx, vgrad(ctx, -76, -6, shade(rose, 0.2), shade(rose, -0.35)), () => { ctx.moveTo(-14, -74); ctx.quadraticCurveTo(-22, -40, -24 + g.s * 1.5, -8); ctx.quadraticCurveTo(0, -3, 24 + g.s * 1.5, -8); ctx.quadraticCurveTo(22, -40, 14, -74); });
    stroke(ctx, shade(rose, -0.45), lw() * 0.8, () => { for (const x of [-10, -4, 4, 10]) { ctx.moveTo(x * 0.7, -62); ctx.quadraticCurveTo(x, -34, x * 1.6 + g.s, -8); } });
    band(ctx, -15, 15, -50, 3, gold);
    // Brísingamen: amber and gold at her throat, burning brighter as she weaves.
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.15 + i * 0.0875), x = Math.cos(a) * 9, y = -78 + Math.sin(a) * 6; glow(ctx, x, y, 4 + sk * 4, '#ffb03a', 0.4 + sk * 0.4); ell(ctx, x, y, 1.5, 1.8, vgrad(ctx, y - 2, y + 2, '#fff2a0', '#e8801a'), INK, 0, lw() * 0.4); }
    // Her hands: sorcery gathering in one, the other on the reins (or both raised as she weeps).
    const sh1 = { x: -14, y: -72 }, sh2 = { x: 14, y: -72 };
    const h1 = tk > 0 ? { x: -10, y: -82 } : { x: lerp(-22, -26, sk), y: lerp(-50, -84, sk) };
    const h2 = tk > 0 ? { x: 10, y: -82 } : { x: 20 + ck * 4, y: -50 + ck * 4 };
    arm(ctx, sh1, { x: -22, y: lerp(-62, -72, Math.max(sk, tk)) }, h1, 4, rose, skin, { cuff: gold });
    arm(ctx, sh2, { x: 22, y: lerp(-62, -72, tk) }, h2, 4, rose, skin, { cuff: gold });
    if (sk > 0) { glow(ctx, h1.x, h1.y - 4, 22 * sk, '#c07aff', 0.6 * sk); stroke(ctx, rgba('#e0c8ff', 0.8 * sk), lw() * 1.2, () => { for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; ctx.moveTo(h1.x, h1.y); ctx.quadraticCurveTo(h1.x + Math.cos(a) * 10, h1.y - 8 + Math.sin(a) * 5, h1.x + Math.cos(a + 1) * 14, h1.y - 16); } }); }
    if (ck > 0.3) stroke(ctx, GOLD, lw() * 1.2, () => { ctx.moveTo(h2.x, h2.y); ctx.lineTo(16 + ck * 4, -16); ctx.moveTo(h2.x, h2.y); ctx.lineTo(-16 - ck * 4, -16); });
    // The head: golden hair falling long over her shoulders, eyes rose, tears of red gold as she weeps.
    for (const sd of [-1, 1]) chain(ctx, [{ x: sd * 7.6, y: -88 }, { x: sd * 10, y: -76 }, { x: sd * 9.4 + Math.sin(t * 2 + sd) * 0.8, y: -62 }], [2.6, 2.4, 1.6], '#f0c860');
    face(ctx, 0, -87, 7.4, skin, eyeC, { angry: -0.05 });
    shape(ctx, vgrad(ctx, -97, -86, '#fff2b0', '#e8b040'), () => { ctx.moveTo(-8, -86); ctx.quadraticCurveTo(-9, -96.5, 0, -96.5); ctx.quadraticCurveTo(9, -96.5, 8, -86); ctx.quadraticCurveTo(4, -92, 0, -91); ctx.quadraticCurveTo(-4, -92, -8, -86); }, INK, lw() * 0.5);
    stroke(ctx, '#c83a5a', lw() * 0.9, () => { ctx.moveTo(-2, -81.6); ctx.quadraticCurveTo(0, -80.8, 2, -81.6); });
    if (tk > 0) for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) { const y = -86 + ((t * 1.4 + i * 0.5) % 1) * 12; glow(ctx, sd * 3, y, 3, GOLD, 0.8 * tk); ell(ctx, sd * 3, y, 0.9, 1.3, GOLD, null); }
    shape(ctx, vgrad(ctx, -100, -92, '#fff2b0', gold), () => { ctx.moveTo(-8, -93); for (let i = 0; i <= 6; i++) ctx.lineTo(-8 + i * 2.67, i % 2 ? -96 : -100.6); ctx.lineTo(8, -93); ctx.quadraticCurveTo(0, -95, -8, -93); }, INK, lw() * 0.5);
    ctx.restore();
    // Her cats: two great grey cats before her, lunging as the chariot runs.
    for (const sd of [-1, 1]) {
      const cx = sd * (21 + ck * 4), cy = 5 + ck * 4;
      chain(ctx, [{ x: cx + sd * 7, y: cy - 2 }, { x: cx + sd * 13, y: cy - 6 }, { x: cx + sd * 12 + Math.sin(t * 3 + sd) * 1.5, y: cy - 15 }], [2, 1.7, 1.3], '#7a7a86');
      ell(ctx, cx, cy - 6, 9, 7, vgrad(ctx, cy - 13, cy, '#a8a8b4', '#5a5a66'));
      stroke(ctx, '#4a4a56', lw() * 0.9, () => { for (const e of [-1, 1]) for (let k = 0; k < 3; k++) { ctx.moveTo(cx + e * (4 + k * 1.6), cy - 11 + k * 2); ctx.quadraticCurveTo(cx + e * (6.4 + k * 1.4), cy - 8 + k * 2, cx + e * (8 + k * 0.6), cy - 6 + k * 2.4); } });
      for (const e of [-1, 1]) { shape(ctx, '#8a8a96', () => { ctx.moveTo(cx + e * 2.2, cy - 18); ctx.lineTo(cx + e * 6.6, cy - 25); ctx.lineTo(cx + e * 7.4, cy - 14.6); }, INK, lw() * 0.5); shape(ctx, '#e8b8c8', () => { ctx.moveTo(cx + e * 3.6, cy - 18); ctx.lineTo(cx + e * 6.2, cy - 22.4); ctx.lineTo(cx + e * 6.6, cy - 16); }, null); }
      ell(ctx, cx, cy - 14, 7.2, 6, vgrad(ctx, cy - 20, cy - 8, '#c8c8d4', '#7a7a86'));
      stroke(ctx, '#5a5a66', lw() * 0.9, () => { for (const x of [-1.8, 0, 1.8]) { ctx.moveTo(cx + x, cy - 19.6); ctx.lineTo(cx + x * 0.7, cy - 17); } });
      for (const e of [-1, 1]) { geye(ctx, cx + e * 2.7, cy - 14.6, 1.7, 1.15, '#c8ff6a', true); }
      shape(ctx, '#f0d8e0', () => { ctx.moveTo(cx - 1, cy - 11.6); ctx.lineTo(cx + 1, cy - 11.6); ctx.lineTo(cx, cy - 10.6); }, INK, lw() * 0.4);
      stroke(ctx, '#e8e8f0', lw() * 0.4, () => { for (const e of [-1, 1]) for (let k = 0; k < 2; k++) { ctx.moveTo(cx + e * 2, cy - 11 + k); ctx.lineTo(cx + e * 7, cy - 12 + k * 1.6); } });
      stroke(ctx, GOLD, lw() * 1.2, () => { ctx.moveTo(cx, cy - 8); ctx.lineTo(sd * 8, -34); });
    }
  }

  // ------------------------------------------------------------------ Hel
  /** The queen of the dead: one half of her living and pale, the other half bare bone and shadow, an iron crown, a robe of night with a ragged hem; bone hands rise round her when she grasps. */
  function hel(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, g = gait(A, 0.4), b = blow(A.atk);
    const pale = P.skin, night = P.cloth, violet = P.trim, eyeC = P.eye;
    const half = mv(A, 'halfdeath'), grasp = mv(A, 'grab'), rise = mv(A, 'raise'), gate = mv(A, 'swarm');
    const hk = Math.max(surge(half), b.wind), gk = surge(grasp), rk = Math.max(surge(rise), surge(gate));
    glow(ctx, 0, -40, 60, violet, 0.15 + rk * 0.25);
    if (gk > 0 || grasp.act) for (let i = 0; i < 4; i++) { const x = -30 + i * 20, k = grasp.act ? 1 : gk, hh = 18 * k; if (hh < 1) continue; const top = { x: x + Math.sin(t * 3 + i) * 2, y: -hh }; chain(ctx, [{ x, y: 0 }, top], [2, 1.6], '#e8e4d8'); stroke(ctx, '#e8e4d8', lw() * 1.6, () => { for (let f = -1.5; f <= 1.5; f++) { ctx.moveTo(top.x, top.y); ctx.lineTo(top.x + f * 2.6, top.y - 5.5); } }); }
    ctx.save(); ctx.translate(0, -2 - Math.sin(t * 1.4) * 1.5);
    // The robe: floor-length, its hem rags of shadow drifting.
    shape(ctx, vgrad(ctx, -78, 0, shade(night, 0.25), '#06040a'), () => { ctx.moveTo(-15, -76); ctx.quadraticCurveTo(-26, -40, -28 + g.s, -2); for (let i = 0; i <= 12; i++) ctx.lineTo(-28 + g.s + i * (56 / 12), (i % 2 ? -7 : 1) + Math.sin(t * 2 + i) * 1.6); ctx.quadraticCurveTo(26, -40, 15, -76); });
    stroke(ctx, rgba(violet, 0.6), lw() * 0.8, () => { for (const x of [-12, -5, 5, 12]) { ctx.moveTo(x * 0.6, -70); ctx.quadraticCurveTo(x, -36, x * 1.7, -4); } });
    // Down her right side (screen left) a ribcage shows through the robe.
    stroke(ctx, '#d8d4c8', lw() * 1.2, () => { for (let i = 0; i < 5; i++) { ctx.moveTo(-1, -70 + i * 4.4); ctx.quadraticCurveTo(-8, -71 + i * 4.4, -12, -66 + i * 4.4); } ctx.moveTo(-1, -72); ctx.lineTo(-1, -48); });
    // Arms: the living one (screen right) reaching out with her half of death, the bone one (screen left) raised to call the dead.
    const lh = { x: lerp(24, 30, hk), y: lerp(-50, -74, hk) };
    arm(ctx, { x: 14, y: -72 }, { x: 22, y: lerp(-62, -70, hk) }, lh, 4, night, pale, { cuff: violet });
    if (hk > 0) { glow(ctx, lh.x, lh.y, 24 * hk, violet, 0.6 * hk); for (let i = 0; i < 2; i++) stroke(ctx, rgba('#ffffff', 0.5 * hk), lw(), () => { ctx.arc(lh.x, lh.y, 6 + i * 6, 0, Math.PI); }); }
    const bh = { x: -24, y: lerp(-50, -96, rk) };
    const bel = { x: -22, y: lerp(-60, -80, rk) };
    chain(ctx, [{ x: -14, y: -72 }, bel], [4, 3.6], night);
    chain(ctx, [bel, bh], [1.9, 1.5], '#e8e4d8');
    ell(ctx, bh.x, bh.y, 2.4, 2, '#e8e4d8');
    stroke(ctx, '#e8e4d8', lw() * 1.8, () => { for (let f = -2; f <= 2; f++) { ctx.moveTo(bh.x + f * 0.8, bh.y - 1); ctx.lineTo(bh.x + f * 2.2, bh.y - 6.5); } });
    if (rk > 0) glow(ctx, bh.x, bh.y - 4, 20 * rk, violet, 0.6 * rk);
    // The face, split down the middle: living on her left (screen right), a skull on her right.
    shape(ctx, vgrad(ctx, -100, -64, '#2a1e3a', '#0a0610'), () => { ctx.moveTo(-9, -96); ctx.quadraticCurveTo(-14, -84, -12, -72); for (let i = 0; i <= 6; i++) ctx.lineTo(-12 + i * 4, (i % 2 ? -70 : -65) + Math.sin(t * 2 + i) * 1.2); ctx.quadraticCurveTo(14, -84, 9, -96); ctx.quadraticCurveTo(0, -101, -9, -96); });
    stroke(ctx, rgba(violet, 0.5), lw() * 0.8, () => { for (const x of [-10, -6, 6, 10]) { ctx.moveTo(x * 0.8, -94); ctx.quadraticCurveTo(x * 1.15, -82, x, -68); } });
    ctx.save(); ctx.beginPath(); ctx.rect(0, -100, 20, 30); ctx.clip();
    ell(ctx, 0, -87, 7.4, 8.8, vgrad(ctx, -96, -78, '#ffffff', pale));
    geye(ctx, 2.9, -88, 1.8, 1.2, eyeC);
    stroke(ctx, '#3a2a4a', lw() * 1, () => { ctx.moveTo(1, -91); ctx.lineTo(5.6, -92); ctx.moveTo(0.6, -81.4); ctx.quadraticCurveTo(2.4, -81, 3.6, -81.8); });
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(-20, -100, 20, 30); ctx.clip();
    ell(ctx, 0, -87, 7.4, 8.8, vgrad(ctx, -96, -78, '#e8e4d8', '#a8a498'));
    ell(ctx, -3, -88, 2.4, 2.2, '#0a0610', null); glow(ctx, -3, -88, 5, eyeC, 0.7); ell(ctx, -3, -88, 0.7, 0.7, eyeC, null);
    shape(ctx, '#0a0610', () => { ctx.moveTo(-0.4, -85); ctx.lineTo(-1.8, -82.6); ctx.lineTo(-0.2, -83); }, null);
    stroke(ctx, '#3a3440', lw() * 0.6, () => { for (let i = 0; i < 4; i++) { ctx.moveTo(-1 - i * 1.4, -81.8); ctx.lineTo(-1 - i * 1.4, -79.8); } ctx.moveTo(-6, -80.8); ctx.lineTo(0, -80.8); });
    ctx.restore();
    stroke(ctx, '#3a2a4a', lw() * 0.8, () => { ctx.moveTo(0, -96); ctx.lineTo(0, -78.4); });
    // The iron crown, its spikes uneven, a violet stone.
    shape(ctx, vgrad(ctx, -106, -94, '#5a5468', '#1a1622'), () => { ctx.moveTo(-9, -94); for (let i = 0; i <= 8; i++) ctx.lineTo(-9 + i * 2.25, i % 2 ? -97 : -102 - (i === 4 ? 4 : hash(i) * 2)); ctx.lineTo(9, -94); }, INK, lw() * 0.6);
    glow(ctx, 0, -98.6, 6, violet, 0.6); ell(ctx, 0, -98.6, 1.4, 1.6, violet, INK, 0, lw() * 0.4);
    ctx.restore();
  }

  // ------------------------------------------------------------------ Jörmungandr
  /** The World Serpent risen from the sea: coils of teal scale in the water round it, its great head reared over them, horned and fanged, venom dripping; it sinks into the sea to dive. */
  function jormungandr(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, b = blow(A.atk);
    const scale = P.skin, deep = P.cloth, belly = P.trim, eyeC = P.eye;
    const ven = mv(A, 'gas'), dive = mv(A, 'burrow'), coil = mv(A, 'tailsweep'), sea = mv(A, 'flood');
    const vk = Math.max(surge(ven), b.wind), dk = dive.on && !dive.act ? dive.wind : 0, ck = coil.act ? Math.sin(Math.min(1, coil.act * 2) * Math.PI) : surge(coil) * -0.3, sk = Math.max(surge(sea), sea.act ? 1 - sea.act : 0);
    const sink = dk * 70, rear = sk * 14;
    // The sea round it: dark water and foam.
    ell(ctx, 0, -2, 60, 16, rgba('#0e3a4a', 0.75), null);
    stroke(ctx, rgba('#e8faff', 0.6), lw() * 1.4, () => { for (let i = 0; i < 4; i++) { const r = 30 + i * 9 + (t * 8) % 9; ctx.ellipse(0, -2, r, r * 0.26, 0, Math.PI * 0.05, Math.PI * 0.95); } });
    ctx.save(); ctx.beginPath(); ctx.rect(-200, -300, 400, 296); ctx.clip();
    ctx.translate(0, sink);
    // Two coils arching out of the water, swinging round as it lashes.
    for (const sd of [-1, 1]) {
      const sw = sd * ck * 14, pts = [];
      for (let i = 0; i <= 10; i++) { const k = i / 10, x = sd * (18 + k * 38) + sw * Math.sin(k * Math.PI), y = -4 - Math.sin(k * Math.PI) * (28 + sd * 4); pts.push({ x, y }); }
      tube(ctx, pts, pts.map((_, i) => 10.5 - Math.abs(i - 5) * 0.4), vgrad(ctx, -36, 0, shade(scale, 0.25), deep), belly, shade(scale, -0.35));
    }
    // The neck rising from the water, the head reared up over the field.
    const sway = Math.sin(t * 1.2) * 6, hx = sway * 0.6, hy = -74 - rear + vk * 6;
    const neck = [{ x: 0, y: -2 }, { x: sway * 0.4, y: -22 }, { x: -sway * 0.3, y: -42 }, { x: sway * 0.5, y: -58 - rear * 0.6 }, { x: hx, y: hy + 8 }];
    tube(ctx, neck, [18, 16, 14, 13, 12], vgrad(ctx, -90, 0, shade(scale, 0.3), deep), belly, shade(scale, -0.35));
    // The head: broad and wedge-shaped, two swept horns, glowing eyes, the jaws opening to spit.
    at(ctx, hx, hy, 0, () => {
      ctx.scale(1.4, 1.4);
      // A fan of spines behind the head, webbed, tipped with the venom's colour.
      shape(ctx, rgba(deep, 0.9), () => { ctx.arc(0, -2, 18, Math.PI * 1.04, Math.PI * 1.96); ctx.lineTo(0, -2); }, INK, lw() * 0.5);
      for (let i = 0; i < 9; i++) { const a = Math.PI * (1.05 + i * 0.1125), r = 22 + (i % 2) * 3; shape(ctx, vgrad(ctx, -26, 0, shade(belly, -0.1), shade(scale, -0.2)), () => { ctx.moveTo(Math.cos(a - 0.1) * 8, -2 + Math.sin(a - 0.1) * 8); ctx.lineTo(Math.cos(a) * r, -2 + Math.sin(a) * r); ctx.lineTo(Math.cos(a + 0.1) * 8, -2 + Math.sin(a + 0.1) * 8); }, INK, lw() * 0.5); }
      for (const sd of [-1, 1]) shape(ctx, vgrad(ctx, -28, -4, '#f0e8d0', '#8a7a5a'), () => { ctx.moveTo(sd * 5, -9); ctx.quadraticCurveTo(sd * 13, -13, sd * 24, -28); ctx.quadraticCurveTo(sd * 18, -12, sd * 10, -3); }, INK, lw() * 0.6);
      shape(ctx, vgrad(ctx, -14, 14, shade(scale, 0.35), shade(scale, -0.1)), () => { ctx.moveTo(-14, -6); ctx.quadraticCurveTo(-16, -12, 0, -14); ctx.quadraticCurveTo(16, -12, 14, -6); ctx.quadraticCurveTo(11, 6, 0, 10); ctx.quadraticCurveTo(-11, 6, -14, -6); });
      stroke(ctx, shade(scale, -0.4), lw() * 0.7, () => { for (let i = 0; i < 4; i++) { ctx.moveTo(-8 + i * 5.3, -11); ctx.quadraticCurveTo(-6 + i * 5.3, -7, -8 + i * 5.3, -3); } });
      for (const sd of [-1, 1]) { glow(ctx, sd * 7, -5, 8, eyeC, 0.7); geye(ctx, sd * 7, -5, 2.6, 1.6, eyeC, true); }
      const open = Math.max(vk, sk * 0.6, b.hit);
      shape(ctx, '#2a0a10', () => { ctx.moveTo(-9, 4); ctx.quadraticCurveTo(0, 6 + open * 12, 9, 4); ctx.quadraticCurveTo(0, 8, -9, 4); }, INK, lw() * 0.5);
      for (const sd of [-1, 1]) shape(ctx, '#f4f0e0', () => { ctx.moveTo(sd * 6, 4.6); ctx.lineTo(sd * 5, 9 + open * 6); ctx.lineTo(sd * 3.6, 5.4); }, INK, lw() * 0.4);
      if (open > 0.2) for (let i = 0; i < 3; i++) { const y = 8 + ((t * 2 + i * 0.33) % 1) * 14; glow(ctx, -2 + i * 2, y, 3, belly, 0.7); ell(ctx, -2 + i * 2, y, 0.9, 1.4, belly, null); }
    });
    ctx.restore();
    if (sk > 0) { const was = ctx.globalAlpha; ctx.globalAlpha = was * sk * 0.7; shape(ctx, vgrad(ctx, -30, 0, '#9ae8ff', '#1e5a7a'), () => { ctx.moveTo(-70, 0); for (let i = 0; i <= 10; i++) ctx.lineTo(-70 + i * 14, -12 - sk * 14 - Math.sin(i + t * 4) * 5); ctx.lineTo(70, 0); }, null); ctx.globalAlpha = was; }
  }

  // ------------------------------------------------------------------ Thor
  /** The thunderer: a red beard in two braids, wild red hair, bare arms ringed in gold, iron gloves, a broad belt of strength, and Mjölnir, short of handle and heavy of head, crackling. */
  function thor(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, g = gait(A, 0.55), b = blow(A.atk);
    const skin = P.skin, blue = P.cloth, gold = P.trim, eyeC = P.eye;
    const ham = mv(A, 'hammer'), ch = mv(A, 'chain'), slam = mv(A, 'slam'), stormK = surge(mv(A, 'meteor'));
    const thrown = ham.act > 0, hk = surge(ham), ck = surge(ch), sl = surge(slam), down = slam.act ? Math.min(1, slam.act * 3) : b.hit;
    if (stormK > 0) for (let i = 0; i < 3; i++) { const x = -30 + i * 30; stroke(ctx, rgba('#e8f8ff', stormK * 0.8), lw() * 2, () => { ctx.moveTo(x, -140); ctx.lineTo(x + 6, -120); ctx.lineTo(x - 2, -112); ctx.lineTo(x + 4, -96); }); }
    ctx.save(); ctx.translate(0, -g.bob * 2.2);
    cloak(ctx, '#7a1a1a', t, { w: 26, lining: gold });
    godLegs(ctx, g, '#3a3a4a', { w: 8, r: 6.6, wrap: '#c8b890', boot: '#3a2418', fur: '#8a6a4a' });
    tunic(ctx, -76, -38, 18, 20, blue, { band: gold, neck: gold });
    for (let i = 0; i < 6; i++) ell(ctx, -12 + (i % 3) * 12, -68 + Math.floor(i / 3) * 10, 1.6, 1.6, '#c8b890', INK, 0, lw() * 0.4);
    // Megingjörð: a broad belt of gold plates.
    shape(ctx, vgrad(ctx, -52, -42, '#fff2b0', '#c8902a'), () => { ctx.rect(-19, -52, 38, 9); }, INK, lw() * 0.6);
    for (let i = 0; i < 5; i++) ell(ctx, -15 + i * 7.5, -47.5, 2, 2.6, '#c83a2a', INK, 0, lw() * 0.4);
    // The left arm (screen left): an iron glove, lightning leaping from it.
    const lh = { x: lerp(-26, -34, ck), y: lerp(-50, -70, ck) };
    arm(ctx, { x: -18, y: -72 }, { x: -26, y: lerp(-60, -68, ck) }, lh, 5.4, skin, skin, { bare: true, hand: false });
    rings(ctx, { x: -26, y: -60 }, lh);
    glove(ctx, { x: -26, y: lerp(-60, -68, ck) }, lh);
    if (ck > 0) { glow(ctx, lh.x, lh.y, 24 * ck, '#bfe8ff', 0.7 * ck); stroke(ctx, '#ffffff', lw() * 1.4, () => { let x = lh.x, y = lh.y; ctx.moveTo(x, y); for (let i = 0; i < 5; i++) { x += -6 - hash(i + Math.floor(t * 12)) * 6; y += (hash(i * 3 + Math.floor(t * 12)) - 0.5) * 12; ctx.lineTo(x, y); } }); }
    // The hammer arm (screen right): raised behind his head to throw, empty while Mjölnir flies, raised high to slam.
    const raise = Math.max(hk, sl, b.wind);
    const hd = thrown ? { x: 30, y: -66 } : { x: lerp(lerp(28, 22, raise), 24, down), y: lerp(lerp(-52, -104, raise), -40, down) };
    arm(ctx, { x: 18, y: -72 }, { x: lerp(28, 30, raise), y: lerp(-60, -86, raise) }, hd, 5.4, skin, skin, { bare: true, hand: false });
    rings(ctx, { x: 28, y: -62 }, hd);
    glove(ctx, { x: lerp(28, 30, raise), y: lerp(-60, -86, raise) }, hd);
    if (!thrown) {
      const a = lerp(lerp(-1.2, -2.6, raise), 0.6, down);
      at(ctx, hd.x, hd.y, a, () => {
        pole(ctx, -2, 0, 14, 0, 1.6, '#5a3a22');
        stroke(ctx, '#3a2414', lw() * 0.6, () => { for (let i = 0; i < 4; i++) { ctx.moveTo(i * 3.4, -1.6); ctx.lineTo(i * 3.4 + 2, 1.6); } });
        glow(ctx, 18, 0, 14, '#bfe8ff', 0.3 + Math.max(raise, down) * 0.4);
        shape(ctx, vgrad(ctx, -8, 8, '#e8eef4', '#5a606c'), () => { ctx.moveTo(13, -9); ctx.lineTo(25, -9); ctx.lineTo(26.4, -6); ctx.lineTo(26.4, 6); ctx.lineTo(25, 9); ctx.lineTo(13, 9); ctx.lineTo(11.6, 6); ctx.lineTo(11.6, -6); });
        stroke(ctx, '#8a929e', lw() * 0.7, () => { ctx.moveTo(15, -6); ctx.lineTo(15, 6); ctx.moveTo(23, -6); ctx.lineTo(23, 6); for (let i = 0; i < 3; i++) { ctx.moveTo(17 + i * 2, -3); ctx.quadraticCurveTo(18 + i * 2, 0, 17 + i * 2, 3); } });
      });
    }
    // The head: wild red hair, a beard in two braids, blue eyes crackling.
    shape(ctx, vgrad(ctx, -104, -80, '#ff8a4a', '#a83a12'), () => { for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI, r = i % 2 ? 10 : 13 + Math.sin(t * 4 + i) * 0.8; const x = Math.cos(a) * r * 1.1, y = -88 + Math.sin(a) * r; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.lineTo(10, -80); ctx.lineTo(-10, -80); });
    face(ctx, 0, -88, 8.4, skin, eyeC, { angry: 0.25 });
    for (const sd of [-1, 1]) glow(ctx, sd * 3.2, -88.4, 3 + ck * 3, eyeC, 0.35 + ck * 0.4);
    beard(ctx, 0, -84.6, 7.8, 10, '#c84a1a', { braid: 2, ring: gold, stache: true });
    shape(ctx, '#3a0a0a', () => { ctx.ellipse(0, -82.4, 2.6, 0.8 + Math.max(sl, down) * 1.4, 0, 0, TAU); }, INK, lw() * 0.4);
    ctx.restore();
  }

  // ------------------------------------------------------------------ Fenrir
  /** The great wolf: grey and vast, standing on four legs, the silken fetter Gleipnir still round his neck and broken chains trailing from it, more of them broken in every phase. */
  function fenrir(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, g = gait(A, 0.9), b = blow(A.atk), ph = m.phase || 0;
    const fur1 = P.skin, dark = P.cloth, chainC = P.trim, eyeC = P.eye;
    const bite = mv(A, 'devour'), howl = mv(A, 'roar'), pounce = mv(A, 'leap'), pack = mv(A, 'swarm');
    const bk = Math.max(surge(bite), b.wind), snap = bite.act ? Math.min(1, bite.act * 3) : b.hit, hk = Math.max(surge(howl), howl.act ? 1 - howl.act : 0), pk = surge(pounce);
    ctx.save(); ctx.translate(0, -g.bob * 2 + pk * 8);
    // Four legs: hind legs behind and wide, forelegs before, each one shape, pacing.
    for (const [sd, front] of [[-1, false], [1, false], [-1, true], [1, true]]) {
      const s = (front ? -1 : 1) * sd * g.s, up = Math.max(0, s) * 6, x0 = sd * (front ? 16 : 24), y0 = front ? -44 : -50, fx = sd * (front ? 18 : 30) + s * 5, fy = (front ? 0 : -8) - up;
      chain(ctx, [{ x: x0, y: y0 }, { x: (x0 + fx) / 2 + sd * (front ? 2 : 6), y: lerp(y0, fy, 0.5) }, { x: fx, y: fy - 3 }], [front ? 9 : 10, front ? 7 : 7.6, 5], front ? fur1 : shade(fur1, -0.15));
      H.paw(ctx, fx, fy, 6.4, front ? fur1 : shade(fur1, -0.15), '#e8e0d0');
    }
    // The body: a great ruff of fur, the back rising behind the head.
    shape(ctx, vgrad(ctx, -82, -30, shade(fur1, 0.25), dark), () => { ctx.moveTo(-30, -44); ctx.quadraticCurveTo(-36, -70, -18, -82); ctx.quadraticCurveTo(0, -88, 18, -82); ctx.quadraticCurveTo(36, -70, 30, -44); ctx.quadraticCurveTo(0, -30, -30, -44); });
    stroke(ctx, shade(fur1, -0.4), lw() * 0.8, () => { for (let i = 0; i < 12; i++) { const x = -26 + i * 4.8; ctx.moveTo(x, -78 + Math.abs(x) * 0.3); ctx.lineTo(x + 1.4, -52 + Math.abs(x) * 0.2); } });
    // Gleipnir: a silken ribbon round his neck, and the chains he has broken trailing from it (one more lost in each phase).
    stroke(ctx, '#f0e8ff', lw() * 2.6, () => { ctx.ellipse(0, -60, 24, 7, 0, 0.1, Math.PI - 0.1); });
    for (let i = 0; i < 3 - ph; i++) { const sd = i % 2 ? 1 : -1, x = sd * (14 + i * 4); stroke(ctx, chainC, lw() * 1.6, () => { for (let k = 0; k < 5; k++) { const y = -54 + k * 5, xx = x + Math.sin(t * 3 + k + i) * 2 * k * 0.3; ctx.moveTo(xx + 2.4, y); ctx.ellipse(xx, y, 2.4, 1.6, k % 2 ? 0 : Math.PI / 2, 0, TAU); } }); }
    // The head: low and huge, howling up at the sky, or lunging with jaws wide to devour.
    const hy = lerp(-74, -92, hk) + snap * 10, lunge = bk * 4 + snap * 8;
    at(ctx, 0, hy + lunge, -hk * 0.15, () => {
      shape(ctx, vgrad(ctx, -24, 18, shade(fur1, 0.1), dark), () => { for (let i = 0; i <= 16; i++) { const a = Math.PI * 0.9 + (i / 16) * Math.PI * 1.2, r = i % 2 ? 19 : 25; const x = Math.cos(a) * r, y = 2 + Math.sin(a) * r * 0.9; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.lineTo(0, 14); }, INK, lw() * 0.6);
      for (const sd of [-1, 1]) shape(ctx, vgrad(ctx, -24, -4, shade(fur1, 0.2), dark), () => { ctx.moveTo(sd * 8, -10); ctx.lineTo(sd * 16, -26); ctx.lineTo(sd * 18, -6); }, INK, lw() * 0.7);
      shape(ctx, vgrad(ctx, -16, 20, shade(fur1, 0.3), fur1), () => { ctx.moveTo(-18, -2); ctx.quadraticCurveTo(-18, -16, 0, -16); ctx.quadraticCurveTo(18, -16, 18, -2); ctx.quadraticCurveTo(14, 10, 0, 12); ctx.quadraticCurveTo(-14, 10, -18, -2); });
      const open = Math.max(bk * 0.6, snap, hk);
      shape(ctx, vgrad(ctx, -2, 22, shade(fur1, 0.15), fur1), () => { ctx.moveTo(-8, 0); ctx.quadraticCurveTo(0, -3, 8, 0); ctx.lineTo(7, 14 + open * 4); ctx.quadraticCurveTo(0, 18 + open * 4, -7, 14 + open * 4); });
      if (open > 0.1) { shape(ctx, '#2a0a0a', () => { ctx.moveTo(-6, 14); ctx.quadraticCurveTo(0, 14 + open * 16, 6, 14); ctx.quadraticCurveTo(0, 18, -6, 14); }, INK, lw() * 0.5); shape(ctx, '#f8f0e0', () => { for (const sd of [-1, 1]) { ctx.moveTo(sd * 5, 14.6); ctx.lineTo(sd * 4.2, 20 + open * 6); ctx.lineTo(sd * 3, 15); ctx.moveTo(sd * 4.4, 14 + open * 14); ctx.lineTo(sd * 3.6, 10 + open * 12); ctx.lineTo(sd * 2.6, 14 + open * 13); } }, INK, lw() * 0.4); }
      ell(ctx, 0, 13 + open * 4, 2.4, 1.6, '#141010', null);
      for (const sd of [-1, 1]) { glow(ctx, sd * 7, -4, 5, eyeC, 0.5); geye(ctx, sd * 7, -4, 2.8, 1.6, eyeC, true); stroke(ctx, INK, lw() * 1.4, () => { ctx.moveTo(sd * 3, -8); ctx.lineTo(sd * 11, -6); }); }
    });
    if (hk > 0) for (let i = 0; i < 3; i++) { const was = ctx.globalAlpha; ctx.globalAlpha = was * hk * (1 - i * 0.3); stroke(ctx, '#e8f0ff', lw() * 1.6, () => { ctx.arc(0, hy - 18, 12 + i * 10 + (1 - hk) * 20, Math.PI * 1.15, Math.PI * 1.85); }); ctx.globalAlpha = was; }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Surtr
  /** The fire giant: black stone cracked over flame, a crown of fire, and a sword brighter than the sun that he sweeps round him and raises to call fire from the sky. */
  function surtr(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, g = gait(A, 0.4), b = blow(A.atk);
    const stone = P.skin, ember = P.trim, eyeC = P.eye;
    const sw = mv(A, 'flamesword'), fall = mv(A, 'meteor'), sons = mv(A, 'swarm'), slam = mv(A, 'slam');
    const sk = surge(sw), sweep = sw.act ? Math.min(1, sw.act * 2) : 0, fk = Math.max(surge(fall), surge(slam)), down = slam.act ? Math.min(1, slam.act * 3) : b.hit, ck = surge(sons);
    glow(ctx, 0, -50, 70, EMBER, 0.2 + fk * 0.2);
    ctx.save(); ctx.translate(0, -g.bob * 2);
    godLegs(ctx, g, stone, { w: 9, r: 7.6, bare: true, skin: stone, nail: '#ffb03a', lift: 4, stride: 3 });
    magmaCracks(ctx, [-14, -38, 14, -4], 11, t);
    shape(ctx, vgrad(ctx, -82, -36, shade(stone, 0.12), shade(stone, -0.2)), () => { ctx.moveTo(-26, -76); ctx.quadraticCurveTo(0, -86, 26, -76); ctx.quadraticCurveTo(28, -54, 19, -36); ctx.lineTo(-19, -36); ctx.quadraticCurveTo(-28, -54, -26, -76); });
    magmaCracks(ctx, [-22, -78, 22, -38], 5, t);
    shape(ctx, '#1a0a06', () => { ctx.rect(-20, -42, 40, 5); }, INK, lw() * 0.5);
    // The left arm (screen left) raised to call his sons out of the fire.
    const lh = { x: -30, y: lerp(-48, -92, ck) };
    arm(ctx, { x: -25, y: -72 }, { x: -33, y: lerp(-60, -78, ck) }, lh, 7.2, stone, stone, { bare: true });
    if (ck > 0) flames(ctx, lh.x, lh.y - 4, 6 * ck, t, 1);
    // The sword arm: swept all the way round, or raised to the sky.
    let a, hd;
    if (sw.on && sweep > 0) { a = lerp(-2.6, 1.2, ease(sweep)); hd = { x: Math.cos(a) * 26, y: -64 + Math.sin(a) * 14 }; }
    else { const r = Math.max(sk, fk, b.wind); a = lerp(lerp(-1.1, -1.75, r), 0.9, down); hd = { x: lerp(lerp(30, 22, r), 30, down), y: lerp(lerp(-50, -110, r), -36, down) }; }
    arm(ctx, { x: 25, y: -72 }, { x: (25 + hd.x) / 2 + 6, y: (hd.y - 72) / 2 + 2 }, hd, 7.2, stone, stone, { bare: true });
    for (const sd of [-1, 1]) { shape(ctx, vgrad(ctx, -86, -66, shade(stone, 0.22), shade(stone, -0.25)), () => { const pts = [[-9, 2], [-8, -5], [-3, -9], [4, -8.6], [9, -4], [9.6, 3], [3, 5.4], [-5, 5]]; pts.forEach(([x, y], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, sd * 25 + x, -75 + y)); }, INK, lw() * 0.6); magmaCracks(ctx, [sd * 25 - 7, -83, sd * 25 + 7, -71], 7 + sd, t); }
    at(ctx, hd.x, hd.y, a, () => {
      glow(ctx, 40, 0, 46, '#ffb03a', 0.45 + Math.max(sk, sweep, fk) * 0.3);
      pole(ctx, -4, 0, 6, 0, 2, '#2a1410');
      shape(ctx, GOLD, () => { ctx.rect(5, -7, 2.4, 14); }, INK, lw() * 0.6);
      shape(ctx, vgrad(ctx, -4, 4, '#fff8d0', '#ff8a2a'), () => { ctx.moveTo(7, -3.6); ctx.lineTo(70, -2.4); ctx.lineTo(78, 0); ctx.lineTo(70, 2.4); ctx.lineTo(7, 3.6); }, '#c83a0a', lw() * 0.6);
      for (let i = 0; i < 6; i++) { const x = 12 + i * 11; flames(ctx, x, -3, 3, t + i, 1); }
    });
    if (sweep > 0) { const was = ctx.globalAlpha; ctx.globalAlpha = was * (1 - sweep * 0.6); stroke(ctx, '#ffd04a', lw() * 6, () => { ctx.ellipse(0, -60, 90, 40, 0, -2.6, lerp(-2.6, 1.2, ease(sweep))); }); ctx.globalAlpha = was; }
    // The head: a crown of fire on a black stone skull, eyes like the sun.
    flames(ctx, 0, -94, 14 + fk * 6, t, 1);
    ell(ctx, 0, -86, 10, 10.4, vgrad(ctx, -97, -76, shade(stone, 0.35), stone));
    magmaCracks(ctx, [-8, -95, 8, -78], 2, t);
    shape(ctx, shade(stone, -0.3), () => { ctx.moveTo(-10, -90); ctx.quadraticCurveTo(0, -95, 10, -90); ctx.lineTo(9, -87.6); ctx.quadraticCurveTo(0, -91.6, -9, -87.6); }, INK, lw() * 0.5);
    for (const sd of [-1, 1]) { glow(ctx, sd * 4, -88, 9, eyeC, 0.8); geye(ctx, sd * 4, -88, 2.8, 1.6, eyeC); stroke(ctx, EMBER, lw() * 1.6, () => { ctx.moveTo(sd * 1, -91.6); ctx.lineTo(sd * 7.6, -93); }); }
    flames(ctx, 0, -79, 6, t + 2, -1);
    ctx.restore();
  }

  // ------------------------------------------------------------------ Odin
  /** The Allfather: a wide-brimmed hat and a long grey beard, one eye given for wisdom, a cloak of storm-blue, the spear Gungnir, Huginn and Muninn on his shoulders; Sleipnir's eight legs of light under him as he charges, and the fire of Ragnarök round him at the last. */
  function odin(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, g = gait(A, 0.45), b = blow(A.atk), ph = m.phase || 0;
    const skin = P.skin, storm = P.cloth, gold = P.trim, eyeC = P.eye;
    const gun = mv(A, 'gungnir'), om = mv(A, 'omen'), slp = mv(A, 'charge'), call = mv(A, 'swarm'), rain = mv(A, 'arrowrain'), fore = mv(A, 'foresight'), rag = mv(A, 'meteor');
    const gk = Math.max(surge(gun), b.wind), throwK = gun.act ? Math.min(1, gun.act * 3) : b.hit, ok = surge(om), sk = slp.on ? (slp.act ? 1 : slp.wind) : 0, ck = Math.max(surge(call), surge(rain)), fk = Math.max(surge(fore), m.foresight ? 1 : 0), rk = Math.max(surge(rag), ph >= 2 ? 0.5 : 0);
    if (rk > 0) { glow(ctx, 0, -40, 80, EMBER, 0.25 * rk); for (let i = 0; i < 5; i++) flames(ctx, -40 + i * 20, -2, 5 + rk * 4, t + i, 1); }
    // Sleipnir: eight legs of storm-light galloping under him as he charges.
    if (sk > 0) {
      const was = ctx.globalAlpha; ctx.globalAlpha = was * sk * 0.9;
      glow(ctx, 0, -30, 54, '#9ad8ff', 0.35);
      for (let i = 0; i < 8; i++) { const x = -21 + i * 6, s = Math.sin(t * 16 + i * 1.7), fy = -3 - Math.max(0, s) * 3; chain(ctx, [{ x, y: -30 }, { x: x + s * 3, y: -15 }, { x: x + s * 5, y: fy }], [3, 2.2, 1.6], i % 2 ? '#8aa4cc' : '#c8dcf4', { lineCol: '#2a3a5a' }); ell(ctx, x + s * 5, fy + 1, 2.2, 1.4, '#2a3a5a', null); }
      ell(ctx, 0, -36, 30, 13, vgrad(ctx, -49, -23, '#eef6ff', '#6a84b0'), '#2a3a5a');
      ctx.globalAlpha = was;
    }
    ctx.save(); ctx.translate(0, -g.bob * 1.8 - sk * 22);
    cloak(ctx, storm, t, { w: 27, lining: gold, flare: rk * 0.5 + sk * 0.4, rag: 3 });
    if (!sk) godLegs(ctx, g, '#3a3a48', { wrap: '#8a8a98', boot: '#2a2018' });
    tunic(ctx, -76, -30, 16, 20, '#5a5a6a', { mail: true, mailTo: -42, band: gold, belt: -48 });
    // The spear arm (screen right): Gungnir raised back to throw, empty a moment after it flies.
    const raise = gk;
    const hd = throwK > 0.2 && gun.act ? { x: 26, y: -60 } : { x: lerp(28, 22, raise), y: lerp(-48, -92, raise) };
    arm(ctx, { x: 16, y: -72 }, { x: lerp(26, 28, raise), y: lerp(-60, -80, raise) }, hd, 4.8, storm, skin, { cuff: gold });
    if (!(gun.act && throwK > 0.2)) { const sa = lerp(-1.52, -0.9, raise), grip = lerp(46, 26, raise); spear(ctx, hd.x - Math.cos(sa) * grip, hd.y - Math.sin(sa) * grip, sa, lerp(100, 80, raise), { r: 1.2, glow: '#9ad8ff', glowK: 0.3 + raise * 0.7, steel: '#e8f4ff' }); }
    // The other hand (screen left) raised to send the ravens, to call his host, or open with foresight.
    const lh = { x: lerp(-24, -28, Math.max(ok, ck, fk)), y: lerp(-50, -88, Math.max(ok, ck, fk)) };
    arm(ctx, { x: -16, y: -72 }, { x: -24, y: lerp(-60, -74, Math.max(ok, ck)) }, lh, 4.8, storm, skin, { cuff: gold });
    if (fk > 0) { glow(ctx, lh.x, lh.y - 4, 20 * fk, '#7ad8ff', 0.5 * fk); }
    // Huginn and Muninn: on his shoulders, flying out as he sends them.
    for (const sd of [-1, 1]) { const fly = ok, x = sd * lerp(18, 40, fly) + Math.sin(t * 3 + sd) * fly * 6, y = lerp(-80, -110, fly) - Math.abs(Math.sin(t * 5)) * fly * 6; raven(ctx, x, y, lerp(1.15, 1.5, fly), fly > 0.1 ? t * 10 + sd : -1.1, -sd, GOLD); }
    // The head: a long grey beard, one eye bright, the other under a patch, a wide-brimmed hat.
    face(ctx, 0, -86, 8, skin, eyeC, { angry: 0.15 });
    shape(ctx, '#1a1a22', () => { ctx.ellipse(-3, -86.2, 2.6, 2, -0.1, 0, TAU); }, INK, lw() * 0.5);
    stroke(ctx, '#1a1a22', lw() * 0.8, () => { ctx.moveTo(-8, -90); ctx.lineTo(8, -84); });
    glow(ctx, 3, -86.2, 6 + fk * 6, eyeC, 0.6 + fk * 0.3);
    beard(ctx, 0, -82.6, 8, 20, '#d8d8e0', { braid: 2, ring: gold, stache: true, sway: Math.sin(t * 1.4) * 1.2 });
    shape(ctx, vgrad(ctx, -98, -90, '#4a4a5a', '#1e1e2a'), () => { ctx.ellipse(0, -92.4, 20, 4.4, 0, 0, TAU); }, INK, lw() * 0.6);
    shape(ctx, vgrad(ctx, -110, -92, '#5a5a6a', '#2a2a36'), () => { ctx.moveTo(-9, -93); ctx.quadraticCurveTo(-9, -108, 0, -110); ctx.quadraticCurveTo(9, -108, 9, -93); ctx.quadraticCurveTo(0, -95, -9, -93); }, INK, lw() * 0.6);
    stroke(ctx, gold, lw() * 1, () => { ctx.moveTo(-9, -95.4); ctx.quadraticCurveTo(0, -97.4, 9, -95.4); });
    ctx.restore();
    // Sleipnir's long face and neck coming straight at you in front of his rider, ears back, mane streaming.
    if (sk > 0) {
      const was = ctx.globalAlpha; ctx.globalAlpha = was * sk * 0.95; const bb = Math.sin(t * 16) * 1.5, L2 = '#2a3a5a';
      for (let i = 0; i < 5; i++) stroke(ctx, rgba('#e8f4ff', 0.7), lw() * 1.6, () => { const x = -8 + i * 4; ctx.moveTo(x, -54 + bb); ctx.quadraticCurveTo(x * 1.6, -62 + bb, x * 2.4 + Math.sin(t * 9 + i) * 2, -66 + bb); });
      shape(ctx, vgrad(ctx, -56, -30, '#eef6ff', '#8aa4cc'), () => { ctx.moveTo(-8, -52 + bb); ctx.quadraticCurveTo(0, -58 + bb, 8, -52 + bb); ctx.lineTo(6, -36 + bb); ctx.lineTo(-6, -36 + bb); }, L2, lw() * 0.6);
      shape(ctx, vgrad(ctx, -50, -14, '#f4faff', '#9ab4dc'), () => { ctx.moveTo(-6, -48 + bb); ctx.quadraticCurveTo(0, -52 + bb, 6, -48 + bb); ctx.quadraticCurveTo(7, -30 + bb, 4.4, -18 + bb); ctx.quadraticCurveTo(0, -14 + bb, -4.4, -18 + bb); ctx.quadraticCurveTo(-7, -30 + bb, -6, -48 + bb); }, L2, lw() * 0.6);
      for (const sd of [-1, 1]) { shape(ctx, '#c8dcf4', () => { ctx.moveTo(sd * 3.6, -49 + bb); ctx.lineTo(sd * 6.6, -57 + bb); ctx.lineTo(sd * 6.4, -47 + bb); }, L2, lw() * 0.5); glow(ctx, sd * 4.6, -40 + bb, 4, '#9ad8ff', 0.8); ell(ctx, sd * 4.6, -40 + bb, 1.3, 1, '#ffffff', L2, 0, lw() * 0.4); ell(ctx, sd * 1.8, -19.4 + bb, 0.9, 1.2, L2, null); }
      ctx.globalAlpha = was;
    }
  }

  // ------------------------------------------------------------------ register
  const ARTS = { heimdall, skadi, tyr, loki, freyja, hel, jormungandr, thor, fenrir, surtr, odin };
  for (const [k, fn] of Object.entries(ARTS)) MUTANT_ART.ARTS[k] = wrap(fn);
  Object.assign(MUTANT_ART.FIT, { heimdall: 0.84, skadi: 0.84, tyr: 0.84, loki: 0.84, freyja: 0.84, hel: 0.82, jormungandr: 0.8, thor: 0.82, fenrir: 0.82, surtr: 0.78, odin: 0.78 });
  Object.assign(MUTANT_ART.SHADOW, { jormungandr: 0.01, fenrir: 34, freyja: 26, surtr: 30 });
})();
