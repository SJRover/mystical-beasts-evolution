/**
 * Merge Beasts 1.7: World 10's lords, drawn (shogunate.js has their numbers and moves;
 * shogunate_art.js the warriors, the towers and the shared pieces these use). The same way as
 * Worlds 7 to 9: from shapes, facing down the field, feet at (0, 0), about 100 units tall before
 * their size, posed every frame by walking, their blows and each move as it winds up and lands
 * (pose.mut: move, stage, k, phase, hard, stance).
 */
(() => {
  if (typeof MUTANT_ART === 'undefined' || typeof SHOGUN_ART === 'undefined' || !SHOGUN_ART) return;
  const H = MUTANT_ART.H;
  const { shape, ell, stroke, vgrad, rgrad, chain, tube, glow, gait, blow, shade, rgba, lerp, ease } = H;
  const S = SHOGUN_ART;
  const { mon, katana, lamellar, mv, surge, at, hash, GOLD, VERM, PAPER, INK } = S;
  const TAU = Math.PI * 2;
  const lw = () => H.LW;
  const pole = (ctx, x1, y1, x2, y2, r, col) => chain(ctx, [{ x: x1, y: y1 }, { x: x2, y: y2 }], [r, r], col);

  // ------------------------------------------------------------------ shared pieces
  /** A fierce almond eye, glowing, slanted by a. */
  function eyeG(ctx, x, y, rx, ry, col, a = 0) {
    glow(ctx, x, y, rx * 3, col, 0.55);
    at(ctx, x, y, a, () => { shape(ctx, col, () => { ctx.moveTo(-rx, ry * 0.3); ctx.quadraticCurveTo(0, -ry * 1.15, rx, -ry * 0.25); ctx.quadraticCurveTo(0, ry * 0.95, -rx, ry * 0.3); }, INK, lw() * 0.6); ell(ctx, rx * 0.1, 0, rx * 0.22, ry * 0.55, '#ffffff', null); });
  }
  /** Armoured legs in wide trousers, iron shin guards beneath, each leg one shape swinging with the stride. */
  function samuraiLegs(ctx, g, cloth, armour, gold, o = {}) {
    const W = o.w || 13, waist = o.waist || -40, stride = o.stride || 3.5, lift = o.lift || 6;
    for (const sd of [-1, 1]) {
      const s = sd * g.s, up = Math.max(0, s) * lift, fx = sd * W * 0.72 + s * stride;
      ell(ctx, fx, -2.4 - up, 5.8, 2.8, '#1e1824');
      shape(ctx, vgrad(ctx, -16 - up, -3 - up, shade(armour, 0.35), shade(armour, -0.2)), () => { ctx.moveTo(fx - 4.4, -15 - up); ctx.lineTo(fx + 4.4, -15 - up); ctx.lineTo(fx + 3.8, -3.6 - up); ctx.lineTo(fx - 3.8, -3.6 - up); });
      stroke(ctx, gold, lw() * 0.9, () => { for (const k of [0.3, 0.65]) { const y = lerp(-15, -3.6, k) - up; ctx.moveTo(fx - 4, y); ctx.lineTo(fx + 4, y); } });
      const hem = -13 - up, hw = W * 0.75;
      shape(ctx, vgrad(ctx, waist, hem, shade(cloth, 0.22), shade(cloth, -0.25)), () => { ctx.moveTo(sd * 1, waist); ctx.lineTo(sd * W, waist); ctx.quadraticCurveTo(sd * W * 1.2, lerp(waist, hem, 0.6), fx + sd * hw, hem); ctx.quadraticCurveTo(fx, hem + 2.4, fx - sd * hw * 0.8, hem + 0.4); ctx.quadraticCurveTo(sd * 2, lerp(waist, hem, 0.4), sd * 1, waist + 6); });
      stroke(ctx, shade(cloth, -0.38), lw() * 0.9, () => { for (const k of [0.4, 0.75]) { ctx.moveTo(sd * W * k, waist + 1); ctx.lineTo(fx + sd * hw * (k * 1.3 - 0.4), hem - 1); } });
    }
  }
  /** The armoured skirt: five laced panels. */
  function skirt(ctx, y, w, h, armour, lace) { for (const i of [-2, 2, -1, 1, 0]) lamellar(ctx, i * w * 0.4, y, w * 0.23, w * 0.27, h, 4, i ? shade(armour, -0.08 * Math.abs(i)) : armour, lace); }
  /** The cuirass: laced rows, a solid breastplate across the top with a gold rim. */
  function cuirass(ctx, y, w, h, armour, lace, gold) {
    lamellar(ctx, 0, y, w, w * 0.86, h, 6, armour, lace);
    shape(ctx, vgrad(ctx, y - 2, y + 6, shade(armour, 0.4), armour), () => { ctx.moveTo(-w * 0.95, y + 1); ctx.quadraticCurveTo(0, y - 3, w * 0.95, y + 1); ctx.lineTo(w * 0.9, y + 6.4); ctx.quadraticCurveTo(0, y + 3.4, -w * 0.9, y + 6.4); });
    stroke(ctx, gold, lw() * 1.3, () => { ctx.moveTo(-w * 0.9, y + 6.4); ctx.quadraticCurveTo(0, y + 3.4, w * 0.9, y + 6.4); });
  }
  /** A great shoulder guard, tilted out. */
  function sode(ctx, x, y, sd, armour, lace, gold, lift = 0) { at(ctx, x, y, sd * (0.22 + lift), () => { lamellar(ctx, 0, 0, 6.4, 7.6, 15, 5, armour, lace); stroke(ctx, gold, lw() * 1.2, () => { ctx.moveTo(-6.4, 0); ctx.lineTo(6.4, 0); }); }); }
  /** A helmet's flared neck guard (drawn before the face). y: the brow. */
  function shikoro(ctx, y, r, col, gold) {
    for (let i = 2; i >= 0; i--) { const yy = y + r * 0.1 + i * r * 0.26, w = r * (1.2 + i * 0.2); shape(ctx, vgrad(ctx, yy - r * 0.3, yy + r * 0.5, shade(col, 0.3), col), () => { ctx.moveTo(-w, yy + r * 0.38); ctx.quadraticCurveTo(0, yy - r * 0.5, w, yy + r * 0.38); ctx.lineTo(w * 0.92, yy + r * 0.56); ctx.quadraticCurveTo(0, yy - r * 0.28, -w * 0.92, yy + r * 0.56); }); stroke(ctx, gold, lw() * 0.8, () => { ctx.moveTo(w * 0.92, yy + r * 0.56); ctx.quadraticCurveTo(0, yy - r * 0.28, -w * 0.92, yy + r * 0.56); }); }
  }
  /** A helmet's bowl, visor, turned-back flaps and crest (a crescent moon, stag horns, an eclipse, a broken horn). */
  function kabuto(ctx, y, r, col, gold, crest, o = {}) {
    const lt = shade(col, 0.4), dk = shade(col, -0.4), t = o.t || 0;
    if (crest === 'eclipse') {
      // A black sun with a corona of gold, flaring as it rages.
      const cy = y - r * 1.62, R = r * 0.78, fl = o.flare || 0;
      glow(ctx, 0, cy, R * (2.4 + fl * 1.6), '#ffd76a', 0.45 + fl * 0.3);
      shape(ctx, GOLD, () => { for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + t * 0.2, rr = i % 2 ? R * 1.12 : R * (1.45 + fl * 0.5 + 0.08 * Math.sin(t * 3 + i)); const px = Math.cos(a) * rr, py = cy + Math.sin(a) * rr; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } }, INK, lw() * 0.6);
      ell(ctx, 0, cy, R, R, rgrad(ctx, 0, cy, R, '#2a2438', '#06040a'), GOLD, 0, lw() * 1.4);
    }
    shape(ctx, vgrad(ctx, y - r * 1.05, y, lt, col), () => { ctx.moveTo(-r * 1.02, y); ctx.bezierCurveTo(-r * 1.05, y - r * 1.25, r * 1.05, y - r * 1.25, r * 1.02, y); ctx.closePath(); });
    stroke(ctx, dk, lw() * 0.7, () => { for (let i = -3; i <= 3; i++) { ctx.moveTo(i * r * 0.12, y - r * 0.9); ctx.quadraticCurveTo(i * r * 0.28, y - r * 0.5, i * r * 0.3, y - r * 0.05); } });
    ell(ctx, 0, y - r * 0.92, r * 0.17, r * 0.09, gold);
    for (const sd of [-1, 1]) { shape(ctx, vgrad(ctx, y - r * 0.6, y + r * 0.3, lt, col), () => { ctx.moveTo(sd * r * 0.9, y - r * 0.3); ctx.quadraticCurveTo(sd * r * 1.55, y - r * 0.65, sd * r * 1.75, y - r * 0.22); ctx.quadraticCurveTo(sd * r * 1.6, y + r * 0.35, sd * r * 1.05, y + r * 0.22); }); stroke(ctx, gold, lw() * 0.8, () => { ctx.moveTo(sd * r * 0.9, y - r * 0.3); ctx.quadraticCurveTo(sd * r * 1.55, y - r * 0.65, sd * r * 1.75, y - r * 0.22); }); mon(ctx, sd * r * 1.38, y - r * 0.12, r * 0.17, gold); }
    shape(ctx, vgrad(ctx, y - 1, y + r * 0.25, lt, dk), () => { ctx.moveTo(-r * 1.1, y - r * 0.05); ctx.quadraticCurveTo(0, y - r * 0.22, r * 1.1, y - r * 0.05); ctx.quadraticCurveTo(r * 0.8, y + r * 0.3, 0, y + r * 0.22); ctx.quadraticCurveTo(-r * 0.8, y + r * 0.3, -r * 1.1, y - r * 0.05); });
    stroke(ctx, gold, lw(), () => { ctx.moveTo(-r * 1.08, y - r * 0.04); ctx.quadraticCurveTo(0, y - r * 0.2, r * 1.08, y - r * 0.04); });
    if (crest === 'moon') { glow(ctx, 0, y - r * 1.3, r * 2.2, GOLD, 0.25); shape(ctx, vgrad(ctx, y - r * 2, y - r * 0.4, '#fff4c0', GOLD), () => { ctx.moveTo(-r * 2.3, y - r * 1.9); ctx.quadraticCurveTo(0, y + r * 0.4, r * 2.3, y - r * 1.9); ctx.quadraticCurveTo(0, y - r * 0.35, -r * 2.3, y - r * 1.9); }); }
    if (crest === 'horns' || crest === 'broken') for (const sd of [-1, 1]) { const broken = crest === 'broken' && sd < 0; shape(ctx, vgrad(ctx, y - r * 2.2, y - r * 0.4, '#fff4c0', GOLD), () => { ctx.moveTo(sd * r * 0.12, y - r * 0.45); ctx.quadraticCurveTo(sd * r * 0.9, y - r * 0.8, sd * r * (broken ? 0.9 : 1.2), y - r * (broken ? 1.25 : 2.3)); if (broken) { ctx.lineTo(sd * r * 0.78, y - r * 1.12); ctx.lineTo(sd * r * 0.86, y - r * 1.3); } ctx.quadraticCurveTo(sd * r * 0.62, y - r * 0.9, sd * r * 0.02, y - r * 0.25); }); }
    if (crest !== 'eclipse') mon(ctx, 0, y - r * 0.45, r * 0.26, gold, dk);
  }
  /** A lacquered face mask over mouth and chin: a snarl, white bristles; open as it roars. */
  function menpo(ctx, y, w, col, open = 0) {
    shape(ctx, vgrad(ctx, y, y + w * 1.2, shade(col, 0.3), shade(col, -0.2)), () => { ctx.moveTo(-w, y); ctx.quadraticCurveTo(-w * 0.25, y + w * 0.1, 0, y - w * 0.2); ctx.quadraticCurveTo(w * 0.25, y + w * 0.1, w, y); ctx.quadraticCurveTo(w * 1.05, y + w * 0.75, w * 0.45, y + w * 1.15); ctx.quadraticCurveTo(0, y + w * 1.3, -w * 0.45, y + w * 1.15); ctx.quadraticCurveTo(-w * 1.05, y + w * 0.75, -w, y); });
    shape(ctx, '#140a0c', () => { ctx.moveTo(-w * 0.52, y + w * 0.62); ctx.quadraticCurveTo(0, y + w * (0.48 - open * 0.2), w * 0.52, y + w * 0.62); ctx.quadraticCurveTo(0, y + w * (0.9 + open * 0.5), -w * 0.52, y + w * 0.62); }, null);
    shape(ctx, '#ffffff', () => { for (let i = 0; i < 4; i++) { const x = -w * 0.36 + i * w * 0.24; ctx.moveTo(x - w * 0.07, y + w * 0.6); ctx.lineTo(x, y + w * 0.74); ctx.lineTo(x + w * 0.07, y + w * 0.6); } }, null);
    stroke(ctx, PAPER, lw() * 0.9, () => { for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { ctx.moveTo(sd * w * 0.2, y + w * (0.32 + k * 0.06)); ctx.quadraticCurveTo(sd * w * 0.6, y + w * (0.28 + k * 0.1), sd * w * (0.85 + k * 0.08), y + w * (0.5 + k * 0.14)); } });
  }
  /** Three commas chasing round a drum's face (a war drum's swirl). */
  function tomoe(ctx, x, y, R, t) {
    for (let i = 0; i < 3; i++) {
      const a = (i * TAU) / 3 + t, r0 = R * 0.32, rh = R * 0.24, cx = x + Math.cos(a) * r0, cy = y + Math.sin(a) * r0;
      shape(ctx, [VERM, '#1a1418', '#c8902a'][i], () => { ctx.moveTo(cx + Math.cos(a - Math.PI / 2) * rh, cy + Math.sin(a - Math.PI / 2) * rh); ctx.arc(cx, cy, rh, a - Math.PI / 2, a + Math.PI / 2, true); ctx.quadraticCurveTo(x + Math.cos(a - 0.7) * R * 0.86, y + Math.sin(a - 0.7) * R * 0.86, x + Math.cos(a - 1.7) * R * 0.8, y + Math.sin(a - 1.7) * R * 0.8); ctx.quadraticCurveTo(x + Math.cos(a - 0.8) * R * 0.5, y + Math.sin(a - 0.8) * R * 0.5, cx + Math.cos(a - Math.PI / 2) * rh, cy + Math.sin(a - Math.PI / 2) * rh); }, null);
    }
  }
  /** A war drum seen face on: a barrel rim, a pale face, gold tacks, the swirl. */
  function drum(ctx, x, y, R, t, lit) {
    if (lit) glow(ctx, x, y, R * 2.2, '#fff27a', 0.65 * lit);
    ell(ctx, x, y - R * 0.28, R, R * 0.97, vgrad(ctx, y - R * 1.3, y, '#b8682e', '#6a3010'));
    ell(ctx, x, y, R, R * 0.97, rgrad(ctx, x, y, R, lit ? '#ffffff' : '#fff2d8', lit ? '#ffe27a' : '#d8b888'));
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; ell(ctx, x + Math.cos(a) * R * 0.88, y + Math.sin(a) * R * 0.85, R * 0.06, R * 0.06, GOLD, null); }
    tomoe(ctx, x, y, R, t);
  }
  /** A storm cloud under something that rides it. */
  function cloud(ctx, x, y, w, t, col = '#5a5478') {
    for (let i = 0; i < 6; i++) { const k = i / 5, px = x + (k - 0.5) * w * 1.7, r = w * (0.36 + 0.14 * Math.sin(i * 2.1 + t)); ell(ctx, px, y - Math.sin(k * Math.PI) * w * 0.18, r, r * 0.6, vgrad(ctx, y - r, y + r * 0.5, shade(col, 0.4), col), null); }
    stroke(ctx, rgba('#ffffff', 0.35), lw() * 1.2, () => { for (let i = 0; i < 3; i++) { const px = x + (i - 1) * w * 0.55; ctx.moveTo(px - w * 0.2, y - w * 0.12); ctx.quadraticCurveTo(px, y - w * 0.3, px + w * 0.2, y - w * 0.12); } });
  }
  /** A jagged bolt of lightning. */
  function bolt(ctx, x1, y1, x2, y2, seed, col = '#fff27a') {
    const pts = [[x1, y1]]; for (let i = 1; i < 6; i++) { const k = i / 6; pts.push([lerp(x1, x2, k) + (hash(seed + i) - 0.5) * 10, lerp(y1, y2, k) + (hash(seed + i * 3) - 0.5) * 6]); } pts.push([x2, y2]);
    glow(ctx, (x1 + x2) / 2, (y1 + y2) / 2, 16, col, 0.4);
    stroke(ctx, col, lw() * 2.6, () => { ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]); });
    stroke(ctx, '#ffffff', lw() * 1, () => { ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]); });
  }
  /** A sword arm: shoulder, elbow, hand, the blade at angle a. */
  function swordArm(ctx, sh, el, hd, r, sleeve, skin, a, len, o = {}) {
    chain(ctx, [sh, el, hd], [r, r * 0.86, r * 0.68], sleeve);
    ell(ctx, lerp(el.x, hd.x, 0.7), lerp(el.y, hd.y, 0.7), r * 0.8, r * 0.66, o.cuff || shade(sleeve, -0.3));
    if (len) katana(ctx, hd.x, hd.y, a, len, o);
    ell(ctx, hd.x, hd.y, r * 0.86, r * 0.8, skin);
  }
  /** The angle of a right-hand blade mirrored for the left. */
  const mir = (sd, a) => (sd > 0 ? a : Math.PI - a);

  // ------------------------------------------------------------------ Lord Akagane, the Crimson Daimyō
  /** A four-armed lord in crimson lacquer, a gold crescent on his helm, a blade in every hand, a great gold war fan on his back. */
  function daimyo(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, g = gait(A, 0.55), b = blow(A.atk);
    const skin = P.skin, red = P.cloth, gold = P.trim, black = '#1e1620';
    const cut = mv(A, 'fourcut'), fan = mv(A, 'warfan'), call = mv(A, 'swarm'), chg = mv(A, 'charge');
    const second = (m.phase || 0) >= 1, up = Math.max(surge(cut), b.wind), slash = cut.act ? Math.min(1, cut.act * 3) : b.hit, fk = surge(fan), ck = surge(call);
    const lean = chg.on ? (chg.act ? 1 : chg.wind * 0.7) : 0;
    ctx.save(); ctx.translate(0, -g.bob * 2.2);
    // The war fan on his back, opening wide and blazing as he commands.
    const open = 0.4 + fk * 0.6;
    if (fk > 0) glow(ctx, 0, -100, 46 * fk, '#ffb43a', 0.45 * fk);
    at(ctx, 0, -64, 0, () => {
      for (let i = -6; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * open * 1.25, w = 0.105 * open; shape(ctx, i % 2 ? shade(gold, -0.12) : gold, () => { ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - w) * 42, Math.sin(a - w) * 42); ctx.quadraticCurveTo(Math.cos(a) * 44, Math.sin(a) * 44, Math.cos(a + w) * 42, Math.sin(a + w) * 42); }, INK, lw() * 0.5); }
      mon(ctx, 0, -31, 7, VERM);
    });
    samuraiLegs(ctx, g, '#3a1a24', black, gold);
    ctx.save(); ctx.translate(0, lean * 5);
    skirt(ctx, -47, 32, 14, red, gold);
    cuirass(ctx, -75, 17, 31, red, gold, gold);
    mon(ctx, 0, -57, 5.4, gold, black);
    // Four arms: the upper pair swords high, the lower pair on sheathed hilts until he draws them.
    const rest = { a: -1.05, hd: { x: 30, y: -52 }, el: { x: 28, y: -62 } }, raised = { a: -1.8, hd: { x: 24, y: -100 }, el: { x: 31, y: -82 } }, low = { a: 0.85, hd: { x: 28, y: -40 }, el: { x: 30, y: -54 } };
    const pose = (k1, k2) => ({ a: lerp(lerp(rest.a, raised.a, k1), low.a, k2), hd: { x: lerp(lerp(rest.hd.x, raised.hd.x, k1), low.hd.x, k2), y: lerp(lerp(rest.hd.y, raised.hd.y, k1), low.hd.y, k2) }, el: { x: lerp(lerp(rest.el.x, raised.el.x, k1), low.el.x, k2), y: lerp(lerp(rest.el.y, raised.el.y, k1), low.el.y, k2) } });
    for (const sd of [-1, 1]) {
      // (Lower pair.)
      const sh = { x: sd * 14, y: -57 };
      if (second) { const p = pose(up * 0.6, slash); const hd = { x: sd * (p.hd.x - 3), y: p.hd.y + 14 }; swordArm(ctx, sh, { x: sd * (p.el.x - 4), y: p.el.y + 12 }, hd, 3.6, black, skin, mir(sd, p.a + 0.5), 34, { glow: slash > 0.3 ? '#ffffff' : null }); }
      else { const hd = { x: sd * 10, y: -45 }; at(ctx, sd * 9, -44, mir(sd, 2.5), () => { shape(ctx, vgrad(ctx, -1.6, 1.6, '#3a2a30', '#14101a'), () => { ctx.rect(0, -1.6, 26, 3.2); }); ell(ctx, 26, 0, 1.4, 1.7, gold); }); at(ctx, sd * 9, -44, mir(sd, -0.64), () => { shape(ctx, '#20182a', () => { ctx.rect(0.6, -1.3, 9, 2.6); }); ell(ctx, 0.6, 0, 0.9, 3, gold); }); chain(ctx, [sh, { x: sd * 20, y: -50 }, hd], [3.6, 3.1, 2.4], black); ell(ctx, hd.x, hd.y, 3, 2.8, skin); }
    }
    for (const sd of [-1, 1]) {
      // (Upper pair; the right one raised to call his retainers.)
      const k1 = Math.max(up, sd > 0 ? ck : 0, fk * 0.8), p = pose(k1, slash);
      sode(ctx, sd * 19, -72, sd, red, gold, gold, k1 * 0.3);
      swordArm(ctx, { x: sd * 17, y: -69 }, { x: sd * p.el.x, y: p.el.y }, { x: sd * p.hd.x, y: p.hd.y }, 3.9, black, skin, mir(sd, p.a), 40, { glow: slash > 0.3 || fk > 0.3 ? '#ffffff' : null, glowK: Math.max(slash, fk) });
    }
    if (slash > 0.2) { const was = ctx.globalAlpha; ctx.globalAlpha = was * slash * 0.8; for (const sd of [-1, 1]) stroke(ctx, '#ffffff', lw() * 4, () => { ctx.arc(sd * 18, -64, 44, sd > 0 ? -1.6 : Math.PI + 1.6, sd > 0 ? 0.8 : Math.PI - 0.8, sd < 0); }); ctx.globalAlpha = was; }
    // The head: teal, red eyes over a red snarling mask, the crescent helm.
    ell(ctx, 0, -76, 5, 3.4, shade(skin, -0.25));
    shikoro(ctx, -87, 9.2, black, gold);
    ell(ctx, 0, -80.6, 7.4, 7.8, vgrad(ctx, -88, -73, shade(skin, 0.3), skin));
    for (const sd of [-1, 1]) eyeG(ctx, sd * 3.1, -82.6, 2.2, 1.4, P.eye, sd * 0.25);
    menpo(ctx, -80, 6.6, VERM, ck);
    kabuto(ctx, -86.6, 9.4, black, gold, 'moon');
    ctx.restore(); ctx.restore();
  }

  // ------------------------------------------------------------------ Raizan, the Thunder-Drum Oni
  /** A blue oni god riding a storm cloud, a ring of eight war drums round him that he beats into lightning. */
  function raijin(ctx, P, look, A) {
    const t = A.t, b = blow(A.atk);
    const skin = P.skin, gold = P.trim, lt = shade(skin, 0.3), dk = shade(skin, -0.35);
    const beat = mv(A, 'thunderdrum'), slam = mv(A, 'slam'), roll = mv(A, 'featherstorm');
    const bob = Math.sin(t * 1.8) * 2.4, sk = surge(slam), rolling = roll.on ? 1 : 0;
    cloud(ctx, 0, -8 + bob * 0.3, 32, t);
    ctx.save(); ctx.translate(0, -16 + bob);
    // The ring of drums, lighting one after another as he beats, lightning leaping between them.
    const cy = -64, RR = 46, lit = beat.on ? Math.floor(t * 9) % 8 : -1;
    stroke(ctx, INK, lw() * 4.6, () => { ctx.ellipse(0, cy, RR, RR * 0.92, 0, 0, TAU); });
    stroke(ctx, gold, lw() * 2.6, () => { ctx.ellipse(0, cy, RR, RR * 0.92, 0, 0, TAU); });
    for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i / 8) * TAU, on = i === lit || (rolling && (i + Math.floor(t * 14)) % 3 === 0) ? 1 : 0; drum(ctx, Math.cos(a) * RR, cy + Math.sin(a) * RR * 0.92, 7.6, t * 0.5 + i, on); }
    if (lit >= 0 || rolling) { const i = lit >= 0 ? lit : Math.floor(t * 14) % 8, a = -Math.PI / 2 + (i / 8) * TAU, a2 = a + (TAU / 8) * 3; bolt(ctx, Math.cos(a) * RR, cy + Math.sin(a) * RR * 0.92, Math.cos(a2) * RR * 0.6, cy + Math.sin(a2) * RR * 0.6, Math.floor(t * 10)); }
    // Legs bent wide on the cloud, a tiger-skin loincloth.
    for (const sd of [-1, 1]) { chain(ctx, [{ x: sd * 9, y: -34 }, { x: sd * 20, y: -22 }, { x: sd * 16, y: -6 }], [6.4, 5.4, 4.2], sd < 0 ? lt : skin); ell(ctx, sd * 17, -4, 5.6, 2.8, skin); }
    shape(ctx, vgrad(ctx, -40, -24, '#ffd04a', '#d8901a'), () => { ctx.moveTo(-15, -40); ctx.lineTo(15, -40); ctx.lineTo(12, -24); ctx.quadraticCurveTo(0, -20, -12, -24); });
    stroke(ctx, '#1a1410', lw() * 1.8, () => { for (let i = 0; i < 6; i++) { const x = -12 + i * 5; ctx.moveTo(x, -39); ctx.quadraticCurveTo(x + 2.4, -33, x + 0.4, -26); } });
    // A great chest, a floating sash looped over his shoulders.
    shape(ctx, vgrad(ctx, -76, -38, lt, skin), () => { ctx.moveTo(-19, -72); ctx.quadraticCurveTo(-24, -54, -15, -40); ctx.quadraticCurveTo(0, -36, 15, -40); ctx.quadraticCurveTo(24, -54, 19, -72); ctx.quadraticCurveTo(0, -79, -19, -72); });
    stroke(ctx, dk, lw() * 1.2, () => { ctx.moveTo(0, -70); ctx.lineTo(0, -48); ctx.moveTo(-13, -64); ctx.quadraticCurveTo(-6, -59, 0, -63); ctx.quadraticCurveTo(6, -59, 13, -64); for (let i = 0; i < 3; i++) { ctx.moveTo(-6, -53 + i * 4); ctx.lineTo(6, -53 + i * 4); } });
    const sw = Math.sin(t * 2) * 4;
    chain(ctx, [{ x: -26, y: -40 + sw }, { x: -22, y: -66 }, { x: 0, y: -78 }, { x: 22, y: -66 }, { x: 26, y: -40 - sw }], [1.6, 2.2, 2.4, 2.2, 1.6], '#e8e0f8');
    // Arms with drumsticks: out to the drums of the ring, faster in a roll, both overhead for a slam.
    for (const sd of [-1, 1]) {
      const strike = rolling ? Math.abs(Math.sin(t * 22 + sd)) : beat.on ? Math.abs(Math.sin(t * 9 * Math.PI / 2 + (sd > 0 ? 0 : 1.5))) : b.hit;
      const hd = sk > 0 ? { x: sd * lerp(30, 10, sk), y: lerp(-62, -112, sk) + (slam.act ? 50 * Math.min(1, slam.act * 3) : 0) } : { x: sd * lerp(36, 30, strike), y: lerp(-76, -86, strike) };
      const el = { x: sd * (sk > 0 ? 28 : 34), y: sk > 0 ? -84 : -66 };
      chain(ctx, [{ x: sd * 18, y: -69 }, el, hd], [5.6, 4.8, 4], skin);
      ell(ctx, lerp(el.x, hd.x, 0.7), lerp(el.y, hd.y, 0.7), 4.6, 3.8, gold);
      at(ctx, hd.x, hd.y, sk > 0 ? -Math.PI / 2 : mir(sd, lerp(-0.9, -1.6, strike)), () => { pole(ctx, 0, 0, 20, 0, 1.2, '#c8a878'); ell(ctx, 20, 0, 2.6, 2.6, '#e8d0a0'); });
      ell(ctx, hd.x, hd.y, 4.4, 4.2, skin);
    }
    // The head: wild golden hair like flame, two horns, a roar of fangs, white eyes crackling.
    shape(ctx, vgrad(ctx, -104, -78, '#fff4c0', '#ffb43a'), () => { for (let i = 0; i <= 12; i++) { const a = Math.PI + (i / 12) * Math.PI, r = i % 2 ? 12 : 17 + Math.sin(t * 6 + i) * 1.4; const x = Math.cos(a) * r * 1.1, y = -84 + Math.sin(a) * r; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.lineTo(12, -76); ctx.lineTo(-12, -76); });
    ell(ctx, 0, -83, 10, 9.6, vgrad(ctx, -93, -73, lt, skin));
    for (const sd of [-1, 1]) shape(ctx, vgrad(ctx, -104, -88, '#ffffff', '#e8e0c8'), () => { ctx.moveTo(sd * 4, -91); ctx.quadraticCurveTo(sd * 7, -100, sd * 12, -104); ctx.quadraticCurveTo(sd * 11, -96, sd * 8.6, -89.6); });
    stroke(ctx, INK, lw() * 2, () => { for (const sd of [-1, 1]) { ctx.moveTo(sd * 8.4, -89); ctx.lineTo(sd * 1.6, -86.6); } });
    for (const sd of [-1, 1]) eyeG(ctx, sd * 4.2, -85, 2.4, 1.6, P.eye, sd * 0.3);
    const roar = Math.max(sk, beat.on ? 0.6 : 0, rolling);
    shape(ctx, '#3a0a0a', () => { ctx.moveTo(-6, -77.6); ctx.quadraticCurveTo(0, -72 + roar * 4, 6, -77.6); ctx.quadraticCurveTo(0, -76.4, -6, -77.6); });
    for (const sd of [-1, 1]) shape(ctx, '#ffffff', () => { ctx.moveTo(sd * 4.6, -77.4); ctx.lineTo(sd * 3.6, -73.4 + roar); ctx.lineTo(sd * 2.6, -77); }, INK, lw() * 0.5);
    ctx.restore();
  }

  // ------------------------------------------------------------------ Lady Kokonoe, the Nine-Tailed Star
  /** A star-fox goddess in plum and gold robes: nine tails of living fire fanned behind her, foxfire in her hands. */
  function kyubi(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, b = blow(A.atk), g = gait(A, 0.5);
    const fur = P.skin, robe = P.cloth, fire = P.trim, eyeC = P.eye;
    const ff = mv(A, 'foxfire'), sweep = mv(A, 'tailsweep'), call = mv(A, 'swarm'), glam = mv(A, 'mindcontrol');
    const fk = Math.max(surge(ff), b.wind), sk = sweep.act ? Math.sin(Math.min(1, sweep.act * 2) * Math.PI) : -sweep.wind * 0.3, gk = surge(glam);
    const blaze = (m.phase || 0) >= 1 ? 1.3 : 1;
    ctx.save(); ctx.translate(0, -g.bob * 1.6 - 3 - Math.sin(t * 1.4) * 1.4);
    // Nine thick white fox tails fanned out behind, curling at the ends, their tips dipped in fire;
    // swept round together in a lash. (The outer tails first, so the middle ones lie on top.)
    for (const i of [0, 8, 1, 7, 2, 6, 3, 5, 4]) {
      const sp = (i - 4) / 4, a0 = -Math.PI / 2 + sp * 1.2 + sk * 0.9 + Math.sin(t * 2.2 + i * 0.7) * 0.05, pts = [];
      for (let k = 0; k < 7; k++) { const bend = k * k * 0.02 * sp + Math.sin(t * 2 + i + k * 0.6) * 0.03 * k; pts.push({ x: sp * 6 + Math.cos(a0 + bend) * k * 8.4, y: -38 + Math.sin(a0 + bend) * k * 8.4 }); }
      chain(ctx, pts, [4, 7.4, 9.6, 10.4, 9.8, 7.6, 3.4], fur, { lineCol: shade(fur, -0.45) });
      stroke(ctx, shade(fur, -0.18), lw() * 0.6, () => { ctx.moveTo(pts[1].x, pts[1].y); ctx.quadraticCurveTo(pts[3].x, pts[3].y, pts[5].x, pts[5].y); });
      chain(ctx, pts.slice(4), [7.4, 7, 3.2], rgba(fire, 0.88), { line: false, light: false });
      chain(ctx, pts.slice(5), [4.6, 2.2], rgba('#fff0b0', 0.65), { line: false, light: false });
      const tip = pts[6]; glow(ctx, tip.x, tip.y, 9 * blaze, fire, 0.4);
      const a = Math.atan2(tip.y - pts[5].y, tip.x - pts[5].x), fl = Math.sin(t * 8 + i) * 0.3;
      shape(ctx, rgrad(ctx, tip.x, tip.y, 5, '#ffffff', fire), () => { ctx.moveTo(tip.x + Math.cos(a + 1.6) * 3.2, tip.y + Math.sin(a + 1.6) * 3.2); ctx.quadraticCurveTo(tip.x + Math.cos(a) * 4, tip.y + Math.sin(a) * 4, tip.x + Math.cos(a + fl) * 8 * blaze, tip.y + Math.sin(a + fl) * 8 * blaze); ctx.quadraticCurveTo(tip.x + Math.cos(a) * 4, tip.y + Math.sin(a) * 4, tip.x + Math.cos(a - 1.6) * 3.2, tip.y + Math.sin(a - 1.6) * 3.2); }, null);
    }
    // A long robe to the ground, a gold sash, sleeves hanging wide.
    shape(ctx, vgrad(ctx, -70, 0, shade(robe, 0.3), shade(robe, -0.2)), () => { ctx.moveTo(-13, -68); ctx.quadraticCurveTo(0, -73, 13, -68); ctx.quadraticCurveTo(19, -32, 24 + g.s * 2, -1); ctx.quadraticCurveTo(0, 2, -24 + g.s * 2, -1); ctx.quadraticCurveTo(-19, -32, -13, -68); });
    stroke(ctx, GOLD, lw() * 1.2, () => { ctx.moveTo(-7, -71); ctx.lineTo(4, -44); ctx.moveTo(7, -71); ctx.lineTo(2, -58); for (let i = 0; i < 4; i++) { const x = -18 + i * 10; ctx.moveTo(x, -8); ctx.quadraticCurveTo(x + 4, -14, x + 8, -8); } });
    shape(ctx, vgrad(ctx, -50, -42, '#fff0b0', fire), () => { ctx.rect(-15, -50, 30, 7); });
    mon(ctx, 0, -46.5, 3.2, robe);
    // Arms: an orb of foxfire held in each hand, raised to throw; one hand beckoning her kitsune.
    for (const sd of [-1, 1]) {
      const raise = Math.max(fk, sd < 0 ? surge(call) : 0, gk * 0.5);
      const hd = { x: sd * lerp(20, 26, raise), y: lerp(-42, -86, raise) };
      shape(ctx, vgrad(ctx, -66, -30, shade(robe, 0.15), shade(robe, -0.3)), () => { ctx.moveTo(sd * 14, -64); ctx.lineTo(sd * lerp(22, 25, raise), lerp(-52, -70, raise)); ctx.quadraticCurveTo(sd * 27, lerp(-30, -48, raise), sd * 19, lerp(-32, -50, raise)); ctx.quadraticCurveTo(sd * 13, -46, sd * 14, -64); });
      chain(ctx, [{ x: sd * 12, y: -66 }, { x: sd * lerp(20, 24, raise), y: lerp(-54, -72, raise) }, hd], [4, 3.4, 2.8], robe);
      ell(ctx, hd.x, hd.y, 3, 2.8, fur);
      const orb = 4.6 + fk * 3;
      glow(ctx, hd.x, hd.y - 7, orb * 3, fire, 0.7); ell(ctx, hd.x, hd.y - 7, orb, orb, rgrad(ctx, hd.x, hd.y - 7, orb, '#ffffff', fire), null);
      shape(ctx, rgba('#ffffff', 0.8), () => { ctx.moveTo(hd.x - orb * 0.6, hd.y - 7); ctx.quadraticCurveTo(hd.x, hd.y - 7 - orb * 2.2 + Math.sin(t * 9 + sd), hd.x + orb * 0.6, hd.y - 7); }, null);
    }
    // The head: a white fox face, tall ears, red markings, pink eyes that ripple out when she bewitches; long white hair.
    for (const sd of [-1, 1]) { const pts = []; for (let k = 0; k < 5; k++) pts.push({ x: sd * (8 + k * 1.6) + Math.sin(t * 1.6 + k) * k * 0.4, y: -84 + k * 8 }); chain(ctx, pts, [4, 4.2, 3.8, 3, 1.6], '#f8f4fc'); }
    for (const sd of [-1, 1]) { shape(ctx, vgrad(ctx, -108, -88, '#ffffff', fur), () => { ctx.moveTo(sd * 3, -92); ctx.lineTo(sd * 9.6, -107); ctx.lineTo(sd * 11, -88); }); shape(ctx, '#ff9ab8', () => { ctx.moveTo(sd * 5.4, -92); ctx.lineTo(sd * 9.4, -102); ctx.lineTo(sd * 9.8, -90); }, null); }
    shape(ctx, vgrad(ctx, -95, -72, '#ffffff', fur), () => { ctx.moveTo(-10, -88); ctx.quadraticCurveTo(0, -97, 10, -88); ctx.quadraticCurveTo(10, -80, 4, -76); ctx.lineTo(0, -72); ctx.lineTo(-4, -76); ctx.quadraticCurveTo(-10, -80, -10, -88); });
    for (const sd of [-1, 1]) { shape(ctx, VERM, () => { ctx.moveTo(sd * 1.6, -85.6); ctx.quadraticCurveTo(sd * 6, -89.6, sd * 9.4, -87.4); ctx.quadraticCurveTo(sd * 6.4, -86.4, sd * 1.6, -85.6); }, null); eyeG(ctx, sd * 4.6, -85, 2.4, 1.3, eyeC, sd * 0.3); }
    shape(ctx, VERM, () => { ctx.moveTo(-1.2, -91); ctx.lineTo(0, -94); ctx.lineTo(1.2, -91); ctx.lineTo(0, -88.6); }, null);
    ell(ctx, 0, -73.6, 1.4, 1, INK, null);
    for (const sd of [-1, 1]) { ell(ctx, sd * 8, -95, 1.4, 1.4, GOLD); stroke(ctx, GOLD, lw() * 0.9, () => { ctx.moveTo(sd * 8, -95); ctx.lineTo(sd * 12, -99 + Math.sin(t * 3) * 0.6); }); }
    if (gk > 0) { const was = ctx.globalAlpha; for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3) % 1; ctx.globalAlpha = was * gk * (1 - k); stroke(ctx, eyeC, lw() * 2, () => { ctx.ellipse(0, -85, 14 + k * 40, 8 + k * 24, 0, 0, TAU); }); } ctx.globalAlpha = was; }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Kurobane, the Tengu King
  /** The crow-winged king of the tengu: a red long-nosed mask, a white mane, a monk's black robes, a great feather fan. */
  function tenguKing(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, b = blow(A.atk), g = gait(A, 0.65);
    const mask = P.skin, robe = P.cloth, gold = P.trim, feather = '#24222e';
    const gale = mv(A, 'gale'), leap = mv(A, 'leap'), storm = mv(A, 'featherstorm');
    const gk = gale.act ? 1 : gale.wind, lk = surge(leap), stormy = storm.on ? 1 : 0, sky = (m.phase || 0) >= 1 ? 1 : 0;
    const flap = Math.sin(t * (stormy ? 16 : 4)) * (stormy ? 0.3 : 0.1);
    ctx.save(); ctx.translate(0, -g.bob * 2 + lk * 6 - sky * 6 - Math.sin(t * 2) * sky * 3);
    // Great wings: broad crow feathers, raised high for a dive, beating fast in a storm.
    for (const sd of [-1, 1]) at(ctx, sd * 8, -68, sd * (flap - 0.05 - lk * 0.5), () => {
      for (let i = 8; i >= 0; i--) { const a = -Math.PI / 2 + sd * (0.3 + i * 0.17), L = 30 + i * 3.2 - Math.max(0, i - 6) * 3, dx = Math.cos(a), dy = Math.sin(a), px = -dy * 5, py = dx * 5; shape(ctx, i % 2 ? shade(feather, 0.12) : feather, () => { ctx.moveTo(0, 0); ctx.quadraticCurveTo(dx * L * 0.55 + px, dy * L * 0.55 + py, dx * L, dy * L); ctx.quadraticCurveTo(dx * L * 0.55 - px, dy * L * 0.55 - py, 0, 0); }); stroke(ctx, shade(feather, 0.45), lw() * 0.7, () => { ctx.moveTo(dx * 4, dy * 4); ctx.lineTo(dx * L * 0.85, dy * L * 0.85); }); }
      ell(ctx, sd * 7, -6, 12, 8, shade(feather, 0.08));
    });
    samuraiLegs(ctx, g, robe, '#3a3448', gold, { w: 12 });
    shape(ctx, vgrad(ctx, -74, -38, shade(robe, 0.3), robe), () => { ctx.moveTo(-15, -72); ctx.quadraticCurveTo(0, -77, 15, -72); ctx.lineTo(16, -38); ctx.quadraticCurveTo(0, -34, -16, -38); });
    // A monk's sash with white pompoms; a gold-trimmed collar.
    stroke(ctx, '#d8d0c0', lw() * 1.4, () => { ctx.moveTo(-14, -70); ctx.lineTo(12, -42); });
    for (let i = 0; i < 4; i++) ell(ctx, -11 + i * 7, -66 + i * 7.6, 3.4, 3.4, PAPER);
    stroke(ctx, gold, lw() * 1.6, () => { ctx.moveTo(-8, -74); ctx.lineTo(0, -60); ctx.lineTo(8, -74); });
    shape(ctx, '#3a2a40', () => { ctx.rect(-16, -45, 32, 5); });
    // The left hand on a sword at the hip; the right holding the feather fan, swept across in a gale.
    at(ctx, -16, -44, 2.6, () => { shape(ctx, '#14101a', () => { ctx.rect(0, -1.4, 24, 2.8); }); });
    chain(ctx, [{ x: -15, y: -69 }, { x: -22, y: -56 }, { x: -17, y: -45 }], [4.2, 3.6, 3], robe); ell(ctx, -17, -45, 3, 2.8, '#e8c8a0');
    const fa = lerp(lerp(-1.2, -2.2, gale.on && !gale.act ? gale.wind : 0), 0.6, gale.act ? Math.min(1, gale.act * 2.5) : b.hit);
    const hd = { x: lerp(28, 22, gk), y: lerp(-56, -70, gk) };
    chain(ctx, [{ x: 15, y: -69 }, { x: 25, y: -62 }, hd], [4.2, 3.6, 3], robe);
    at(ctx, hd.x, hd.y, fa, () => {
      pole(ctx, 0, 0, 10, 0, 1.1, '#6a4a2a');
      for (let i = -4; i <= 4; i++) { const a = i * 0.2; shape(ctx, i % 2 ? '#e8e0d0' : PAPER, () => { ctx.moveTo(9, 0); ctx.quadraticCurveTo(9 + Math.cos(a) * 12 - Math.sin(a) * 3, Math.sin(a) * 12 + Math.cos(a) * 3, 9 + Math.cos(a) * 24, Math.sin(a) * 24); ctx.quadraticCurveTo(9 + Math.cos(a) * 12 + Math.sin(a) * 3, Math.sin(a) * 12 - Math.cos(a) * 3, 9, 0); }, INK, lw() * 0.5); }
      ell(ctx, 9, 0, 2, 2, gold);
    });
    ell(ctx, hd.x, hd.y, 3, 2.8, '#e8c8a0');
    if (gale.act) { const was = ctx.globalAlpha; ctx.globalAlpha = was * (1 - gale.act); for (let i = 0; i < 4; i++) stroke(ctx, '#ffffff', lw() * 1.6, () => { ctx.moveTo(10 + i * 6, -40 + i * 4); ctx.quadraticCurveTo(30 + i * 6, -20 + i * 6, 20 + i * 8, 4 + i * 4); }); ctx.globalAlpha = was; }
    // The head: a white mane, the red mask with its long nose, gold eyes, a small black cap.
    shape(ctx, vgrad(ctx, -96, -66, '#ffffff', '#c8c0d0'), () => { for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.9 + (i / 10) * Math.PI * 1.2, r = i % 2 ? 12 : 15 + Math.sin(t * 2 + i) * 0.8; const x = Math.cos(a) * r, y = -80 + Math.sin(a) * r; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.quadraticCurveTo(0, -60, -13, -70); });
    ell(ctx, 0, -82, 9, 9.4, vgrad(ctx, -92, -72, shade(mask, 0.3), mask));
    shape(ctx, vgrad(ctx, -84, -60, shade(mask, 0.45), shade(mask, -0.25)), () => { ctx.moveTo(-3.2, -84); ctx.quadraticCurveTo(-1, -72, 8, -60); ctx.quadraticCurveTo(9, -58.4, 7.4, -59.4); ctx.quadraticCurveTo(2.6, -70, 3.2, -84); });
    stroke(ctx, rgba('#ffffff', 0.5), lw() * 1.2, () => { ctx.moveTo(-1, -82); ctx.quadraticCurveTo(0.8, -72, 6, -62.6); });
    for (const sd of [-1, 1]) { shape(ctx, PAPER, () => { ctx.moveTo(sd * 1.6, -88); ctx.lineTo(sd * 10, -91.4); ctx.lineTo(sd * 8, -86.6); }); eyeG(ctx, sd * 4.6, -85.6, 2.2, 1.5, P.eye, sd * 0.3); }
    shape(ctx, '#14101a', () => { ctx.moveTo(-4, -91); ctx.lineTo(0, -99); ctx.lineTo(4, -91); ctx.quadraticCurveTo(0, -89.6, -4, -91); });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Shirasaya, the Iron Ronin
  /** An alien swordsman in battered iron: a torn cloak, one helm horn snapped, a plain white sheath he draws from in a flash. */
  function ironRonin(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, b = blow(A.atk), g = gait(A, 0.5);
    const iron = P.skin, cloth = P.cloth, steel = P.trim, eyeC = P.eye;
    const iai = mv(A, 'iai'), stance = mv(A, 'stance'), cuts = mv(A, 'fourcut');
    const grip = iai.on && !iai.act ? iai.wind : 0, drawn = iai.act ? Math.min(1, iai.act * 3) : 0, st = m.stance ? 1 : surge(stance), flurry = cuts.on ? 1 : 0;
    const hunger = (m.phase || 0) >= 1 ? 1 : 0;
    ctx.save(); ctx.translate(0, -g.bob * 2 + grip * 5);
    // A torn cloak behind.
    shape(ctx, vgrad(ctx, -76, -6, shade(cloth, 0.2), shade(cloth, -0.3)), () => { ctx.moveTo(-17, -72); ctx.quadraticCurveTo(-26, -40, -28 + Math.sin(t * 2) * 2, -10); for (let i = 0; i <= 8; i++) { const x = -28 + i * 7, y = -10 + (i % 2 ? -5 : 0) + Math.sin(t * 3 + i) * 1.2; ctx.lineTo(x, y); } ctx.quadraticCurveTo(26, -40, 17, -72); });
    samuraiLegs(ctx, g, shade(cloth, 0.1), iron, steel, { stride: grip ? 1.5 : 3.5 });
    skirt(ctx, -47, 30, 13, iron, '#5a6070');
    cuirass(ctx, -75, 16.6, 31, iron, '#5a6070', steel);
    // Dents and scratches in the iron.
    stroke(ctx, rgba('#14101a', 0.6), lw() * 0.8, () => { ctx.moveTo(-9, -66); ctx.lineTo(-4, -61); ctx.moveTo(6, -55); ctx.lineTo(11, -51); ctx.lineTo(9, -48); ctx.moveTo(-12, -52); ctx.lineTo(-10, -49); });
    for (const sd of [-1, 1]) sode(ctx, sd * 19, -72, sd, iron, '#5a6070', steel, sd > 0 ? drawn * 0.3 : 0);
    // The white sheath at the left hip, and the blade: gripped as the draw comes, out in a flash, held upright in a mirror stance.
    at(ctx, -10, -44, 2.55, () => { shape(ctx, vgrad(ctx, -1.8, 1.8, '#ffffff', '#d8d0c0'), () => { ctx.rect(0, -1.8, 34, 3.6); }); ell(ctx, 34, 0, 1.8, 1.9, '#d8d0c0'); });
    if (grip > 0.2) glow(ctx, -10, -44, 10 + grip * 16, eyeC, grip * 0.6);
    chain(ctx, [{ x: -16, y: -69 }, { x: -22, y: -56 }, { x: -11, y: -45 }], [4, 3.4, 2.8], cloth); ell(ctx, -11, -45, 3, 2.8, shade(iron, 0.2));
    let hd, a;
    if (st > 0) { hd = { x: 6, y: -60 }; a = -Math.PI / 2 + 0.05; }
    else if (drawn > 0 || flurry) { const k = flurry ? (Math.sin(t * 30) + 1) / 2 : drawn; hd = { x: lerp(-4, 32, ease(k)), y: lerp(-48, -54, k) }; a = lerp(2.6, 0.1, ease(k)); }
    else if (b.p >= 0) { hd = { x: lerp(-4, 30, b.hit), y: -52 }; a = lerp(-0.7, 0.4, b.hit); }
    else { hd = { x: lerp(-4, -7, grip), y: -46 }; a = null; }
    chain(ctx, [{ x: 16, y: -69 }, { x: hd.x < 0 ? 10 : 24, y: -58 }, hd], [4, 3.4, 2.8], cloth);
    if (a != null) katana(ctx, hd.x, hd.y, a, 46, { glow: eyeC, glowK: Math.max(drawn, st, flurry, hunger * 0.6) });
    else at(ctx, -10, -44, -0.6, () => { shape(ctx, '#ffffff', () => { ctx.rect(0.6, -1.4, 10, 2.8); }, INK, lw() * 0.6); ell(ctx, 0.6, 0, 1, 2.6, '#d8d0c0'); });
    ell(ctx, hd.x, hd.y, 3, 2.8, shade(iron, 0.2));
    if (drawn > 0) { const was = ctx.globalAlpha; ctx.globalAlpha = was * (1 - drawn * 0.5); shape(ctx, rgba('#ffffff', 0.9), () => { ctx.moveTo(-40, -50); ctx.quadraticCurveTo(0, -56, 60, -52); ctx.quadraticCurveTo(0, -48, -40, -50); }, null); glow(ctx, 30, -52, 30, eyeC, 0.5); ctx.globalAlpha = was; }
    if (flurry) { const was = ctx.globalAlpha; for (let i = 0; i < 4; i++) { const a0 = t * 18 + i * 1.6; ctx.globalAlpha = was * 0.5; stroke(ctx, '#ffffff', lw() * 2, () => { ctx.arc(0, -55, 36 + i * 4, a0, a0 + 1.4); }); } ctx.globalAlpha = was; }
    if (st > 0) { const was = ctx.globalAlpha; ctx.globalAlpha = was * 0.3 * st; ell(ctx, 6, -64, 22, 34, '#c8f0ff', null); ctx.globalAlpha = was * 0.8 * st; stroke(ctx, '#ffffff', lw() * 1.4, () => { ctx.ellipse(6, -64, 22, 34, 0, 0, TAU); }); ctx.globalAlpha = was; }
    // The head: a face guard of iron and two cold blue eyes; the helm with one horn broken.
    ell(ctx, 0, -76, 5, 3.4, shade(iron, -0.3));
    shikoro(ctx, -87, 9, iron, steel);
    ell(ctx, 0, -80.6, 7.2, 7.6, vgrad(ctx, -88, -73, '#3a3a46', '#1a1820'));
    for (const sd of [-1, 1]) eyeG(ctx, sd * 3, -82.4, 2.2, 1.2, eyeC, sd * 0.2);
    menpo(ctx, -80, 6.4, shade(iron, -0.1), 0);
    kabuto(ctx, -86.6, 9.2, iron, steel, 'broken');
    ctx.restore();
  }

  // ------------------------------------------------------------------ Hone-no-Ō, the Starved Colossus
  /** A skeleton as tall as the keep, risen out of the ground to its waist and crawling on its great hands. */
  function gashadokuro(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, b = blow(A.atk), g = gait(A, 0.4);
    const bone = P.skin, ghost = P.trim;
    const grab = mv(A, 'grab'), rain = mv(A, 'arrowrain'), slam = mv(A, 'slam'), raise = mv(A, 'raise');
    const gk = surge(grab), rk = surge(rain), sk = surge(slam), uk = surge(raise), hunger = (m.phase || 0) >= 1 ? 1 : 0;
    const dk = shade(bone, -0.35), lt = shade(bone, 0.15);
    const sway = Math.sin(t * 1.2) * 2;
    // The ground mist it rises out of.
    for (let i = 0; i < 7; i++) { const k = i / 6; ell(ctx, (k - 0.5) * 80, -4 - Math.sin(k * Math.PI) * 4, 16, 7, rgba(ghost, 0.18 + 0.06 * Math.sin(t * 2 + i)), null); }
    ctx.save(); ctx.translate(sway, -g.bob * 1.2);
    // The spine down into the ground, the ribcage over it.
    for (let i = 0; i < 8; i++) ell(ctx, 0, -20 - i * 5.4, 3.4 - i * 0.1, 2.4, i % 2 ? dk : bone);
    for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) { const y = -62 + i * 5, w = 22 - i * 1.6 - Math.abs(i - 2) * 0.6; chain(ctx, [{ x: sd * 2, y }, { x: sd * w * 0.7, y: y - 3 }, { x: sd * w, y: y + 2 }, { x: sd * w * 0.85, y: y + 6 }], [1.6, 1.8, 1.6, 1.2], bone); }
    glow(ctx, 0, -50, 14 + uk * 14, ghost, 0.3 + uk * 0.4 + hunger * 0.1);
    // The arms: long and bony, hands flat on the ground; one reaching out to grab, both up to slam.
    for (const sd of [-1, 1]) {
      const up = Math.max(sk, sd > 0 ? gk : 0, rk * 0.5);
      const crawl = Math.sin(g.W * TAU + (sd > 0 ? 0 : Math.PI)) * 4;
      const hd = { x: sd * lerp(36, 30, up) + (sd > 0 ? gk * 10 : 0), y: lerp(-6 + crawl * 0.3, -100, up) + (slam.act ? 90 * Math.min(1, slam.act * 3) * sk : 0) };
      const el = { x: sd * lerp(44, 40, up), y: lerp(-40, -84, up) };
      chain(ctx, [{ x: sd * 18, y: -68 }, el], [3.4, 2.8], bone);
      chain(ctx, [el, hd], [2.8, 2.2], bone);
      ell(ctx, el.x, el.y, 3.8, 3.4, lt);
      // A great hand of bone: five long fingers, splayed to grab.
      const open = sd > 0 ? gk : 0;
      for (let f = 0; f < 5; f++) { const fa = (up > 0.5 ? -Math.PI / 2 : Math.PI / 2) + (f - 2) * (0.3 + open * 0.15); chain(ctx, [hd, { x: hd.x + Math.cos(fa) * 6, y: hd.y + Math.sin(fa) * 6 }, { x: hd.x + Math.cos(fa) * 11, y: hd.y + Math.sin(fa) * 11 + (up > 0.5 ? 0 : -1) }], [1.4, 1.1, 0.7], bone); }
      ell(ctx, hd.x, hd.y, 5, 4, bone);
    }
    // The skull: huge, cracked, its jaw dropping open for the bone rain, green fire in its eyes.
    const jaw = Math.max(rk, b.hit * 0.5, uk * 0.4) * 7;
    ell(ctx, 0, -80, 15, 15.6, vgrad(ctx, -96, -66, '#ffffff', bone));
    stroke(ctx, dk, lw() * 1.1, () => { ctx.moveTo(-4, -94); ctx.lineTo(-1, -88); ctx.lineTo(-4, -84); ctx.moveTo(8, -92); ctx.lineTo(6, -87); });
    shape(ctx, vgrad(ctx, -70, -58, bone, dk), () => { ctx.moveTo(-11, -70); ctx.quadraticCurveTo(0, -66, 11, -70); ctx.lineTo(9, -61 + jaw); ctx.quadraticCurveTo(0, -57 + jaw, -9, -61 + jaw); });
    shape(ctx, '#0a0a10', () => { ctx.rect(-9, -71, 18, 3 + jaw * 0.9); }, null);
    for (let i = 0; i < 7; i++) { shape(ctx, '#f8f4e8', () => { ctx.rect(-8.6 + i * 2.5, -72, 2, 3); }, INK, lw() * 0.4); shape(ctx, '#f8f4e8', () => { ctx.rect(-7.6 + i * 2.2, -64.4 + jaw, 1.8, 2.6); }, INK, lw() * 0.4); }
    for (const sd of [-1, 1]) { shape(ctx, '#0a0a10', () => { ctx.ellipse(sd * 5.6, -82, 4.4, 4.8, sd * 0.2, 0, TAU); }, null); glow(ctx, sd * 5.6, -82, 10 + uk * 8 + hunger * 4, ghost, 0.8); ell(ctx, sd * 5.6, -82, 1.8, 2.2, '#ffffff', null); }
    shape(ctx, '#0a0a10', () => { ctx.moveTo(0, -77); ctx.lineTo(-2, -73); ctx.lineTo(2, -73); }, null);
    if (uk > 0 || hunger) for (let i = 0; i < 5; i++) { const k = (t * 0.6 + i / 5) % 1, x = (hash(i * 7.1) - 0.5) * 70; const was = ctx.globalAlpha; ctx.globalAlpha = was * (1 - k) * Math.max(uk, 0.5); glow(ctx, x, -10 - k * 60, 8, ghost, 0.7); ell(ctx, x, -10 - k * 60, 2.4, 3, '#ffffff', null); ctx.globalAlpha = was; }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Amatsu, the Star Dragon
  /** A long dragon of the sky coiled in the air: jade scales, a golden mane and whiskers, antlers, a pearl of starlight in its claw. */
  function starDragon(ctx, P, look, A) {
    const t = A.t, b = blow(A.atk);
    const jade = P.skin, gold = P.trim, eyeC = P.eye;
    const flood = mv(A, 'flood'), pearl = mv(A, 'foxfire'), coil = mv(A, 'tailsweep'), wind = mv(A, 'gale');
    const fk = surge(flood), pk = surge(pearl), ck = coil.act ? Math.sin(Math.min(1, coil.act * 2) * Math.PI) : 0, wk = surge(wind);
    const roar = Math.max(fk, wk, b.hit * 0.6);
    cloud(ctx, 0, -14, 34, t, '#4a5a7a');
    ctx.save(); ctx.translate(0, -20 + Math.sin(t * 1.3) * 3);
    // The body: one long coil, from the tail tip behind round to the neck, rippling.
    const pts = [];
    for (let i = 0; i <= 16; i++) { const k = i / 16, a = k * Math.PI * 2.4 + t * 0.6 + ck * 1.4; pts.push({ x: Math.sin(a) * (34 - k * 14) * (1 - k * 0.3) + ck * 20 * (1 - k), y: -20 - k * 52 + Math.cos(a) * 7 }); }
    const r = pts.map((p, i) => 2 + Math.sin((i / 16) * Math.PI * 0.95) * 8);
    tube(ctx, pts, r, jade, '#e8f0c8', shade(jade, -0.3));
    // Fins of gold along its back.
    for (let i = 2; i < 16; i += 2) { const p = pts[i], q = pts[i + 1]; const a = Math.atan2(q.y - p.y, q.x - p.x) - Math.PI / 2; shape(ctx, gold, () => { ctx.moveTo(p.x + Math.cos(a) * r[i] * 0.8, p.y + Math.sin(a) * r[i] * 0.8); ctx.lineTo(p.x + Math.cos(a) * (r[i] + 5), p.y + Math.sin(a) * (r[i] + 5)); ctx.lineTo(q.x + Math.cos(a) * r[i] * 0.8, q.y + Math.sin(a) * r[i] * 0.8); }, INK, lw() * 0.6); }
    // The tail's tuft of golden flame.
    const tl = pts[0]; shape(ctx, vgrad(ctx, tl.y - 10, tl.y + 6, '#fff4c0', gold), () => { ctx.moveTo(tl.x, tl.y - 2); ctx.quadraticCurveTo(tl.x - 10, tl.y - 4 + Math.sin(t * 4) * 2, tl.x - 14, tl.y + 4); ctx.quadraticCurveTo(tl.x - 6, tl.y + 2, tl.x, tl.y + 2); });
    // Two forelegs from the upper coil: one holding the pearl of starlight up, glowing as it calls lights down.
    const neck = pts[16];
    for (const sd of [-1, 1]) {
      const base = { x: neck.x + sd * 6, y: neck.y + 16 }, hold = sd > 0;
      const hd = hold ? { x: base.x + 16, y: base.y - 10 - pk * 12 } : { x: base.x - 14, y: base.y + 6 };
      chain(ctx, [base, { x: (base.x + hd.x) / 2 + sd * 3, y: (base.y + hd.y) / 2 + 3 }, hd], [3.4, 2.8, 2.4], jade);
      for (let f = 0; f < 3; f++) { const fa = (hold ? -Math.PI / 2 : Math.PI / 2) + (f - 1) * 0.5; shape(ctx, '#f4ecd8', () => { ctx.moveTo(hd.x + Math.cos(fa) * 2, hd.y + Math.sin(fa) * 2); ctx.lineTo(hd.x + Math.cos(fa) * 5.4, hd.y + Math.sin(fa) * 5.4); ctx.lineTo(hd.x + Math.cos(fa + 0.4) * 2.4, hd.y + Math.sin(fa + 0.4) * 2.4); }, INK, lw() * 0.5); }
      if (hold) { const pr = 5 + pk * 3; glow(ctx, hd.x, hd.y - 6, pr * 4, '#ffffff', 0.6 + pk * 0.3); ell(ctx, hd.x, hd.y - 6, pr, pr, rgrad(ctx, hd.x, hd.y - 6, pr, '#ffffff', '#9af0ff')); }
    }
    // The head: a long snout, antlers, a golden mane, long whiskers streaming; its jaws open on the river of heaven.
    const hx = neck.x, hy = neck.y - 6;
    for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) shape(ctx, vgrad(ctx, hy - 14, hy + 4, '#fff4c0', gold), () => { const x = hx + sd * (6 + k * 2.4), y = hy - 4 + k * 3; ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sd * 8, y - 2 + Math.sin(t * 3 + k) * 2, x + sd * 12, y + 6); ctx.quadraticCurveTo(x + sd * 5, y + 3, x, y + 4); });
    for (const sd of [-1, 1]) { chain(ctx, [{ x: hx + sd * 4, y: hy - 8 }, { x: hx + sd * 9, y: hy - 18 }, { x: hx + sd * 8, y: hy - 26 }], [1.6, 1.3, 0.8], '#e8d8b0'); chain(ctx, [{ x: hx + sd * 8.6, y: hy - 17 }, { x: hx + sd * 14, y: hy - 21 }], [1, 0.6], '#e8d8b0'); }
    ell(ctx, hx, hy - 2, 9, 8, vgrad(ctx, hy - 10, hy + 6, shade(jade, 0.3), jade));
    shape(ctx, vgrad(ctx, hy, hy + 16, shade(jade, 0.2), jade), () => { ctx.moveTo(hx - 7, hy + 1); ctx.quadraticCurveTo(hx - 8, hy + 12, hx - 4, hy + 15); ctx.quadraticCurveTo(hx, hy + 17, hx + 4, hy + 15); ctx.quadraticCurveTo(hx + 8, hy + 12, hx + 7, hy + 1); });
    if (roar > 0.1) { shape(ctx, '#3a0a1a', () => { ctx.ellipse(hx, hy + 12, 5, 2 + roar * 4, 0, 0, TAU); }); if (fk > 0.2) glow(ctx, hx, hy + 14, 20 * fk, '#7ac8ff', 0.7); }
    for (const sd of [-1, 1]) { ell(ctx, hx + sd * 2.4, hy + 13, 1, 0.8, '#1a2a2a', null); chain(ctx, [{ x: hx + sd * 3, y: hy + 11 }, { x: hx + sd * 12, y: hy + 14 + Math.sin(t * 3 + sd) * 3 }, { x: hx + sd * 22, y: hy + 10 + Math.sin(t * 2.4 + sd) * 5 }, { x: hx + sd * 28, y: hy + 16 + Math.sin(t * 2 + sd) * 4 }], [0.9, 0.8, 0.6, 0.3], gold, { light: false }); }
    for (const sd of [-1, 1]) eyeG(ctx, hx + sd * 4, hy - 3, 2.2, 1.5, eyeC, sd * 0.35);
    stroke(ctx, INK, lw() * 1.4, () => { for (const sd of [-1, 1]) { ctx.moveTo(hx + sd * 7, hy - 7); ctx.lineTo(hx + sd * 1.6, hy - 5.4); } });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Agyō and Ungyō, the Gate Kings
  /** A temple guardian king: muscle like carved wood, a scarf looping behind his head, a gold-belted skirt; red and roaring, or blue and silent (and turning to stone). */
  function nio(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, b = blow(A.atk), g = gait(A, 0.6), open = look.kind === 'a';
    const skin = P.skin, cloth = P.cloth, gold = P.trim, lt = shade(skin, 0.3), dk = shade(skin, -0.35);
    const roar = mv(A, 'roar'), fists = mv(A, 'fourcut'), leap = mv(A, 'leap'), harden = mv(A, 'harden'), slam = mv(A, 'slam'), cmd = mv(A, 'warfan');
    const rk = surge(roar), lk = surge(leap), sk = surge(slam), ck = surge(cmd), stone = m.hard ? 1 : surge(harden);
    const punching = fists.on ? 1 : 0;
    ctx.save(); ctx.translate(0, -g.bob * 2 + lk * 8);
    // The floating scarf, a great loop behind his head.
    const scarf = [], sr = [];
    for (let i = 0; i <= 20; i++) {
      const k = i / 20, a = Math.PI * (1.12 - k * 1.24) + Math.PI, ripple = Math.sin(t * 1.8 + k * 9) * 2.2;
      scarf.push({ x: Math.cos(a) * (31 + ripple), y: -86 + Math.sin(a) * (30 + ripple) });
      sr.push(1.6 + Math.sin(k * Math.PI) * 2.2);
    }
    chain(ctx, scarf, sr, open ? '#ff9a6a' : '#8ac8ff');
    // Legs: a wide stance, bare, the feet planted.
    for (const sd of [-1, 1]) { const lift = Math.max(0, sd * g.s) * 5; chain(ctx, [{ x: sd * 9, y: -38 }, { x: sd * (18 + lk * 4), y: -22 - lift * 0.4 }, { x: sd * 15, y: -4 - lift }], [7, 6, 4.8], sd < 0 ? lt : skin); ell(ctx, sd * 16, -2.6 - lift, 6.4, 3, skin); }
    // The skirt: cloth caught by a gold belt, flaring as he moves.
    shape(ctx, vgrad(ctx, -46, -16, shade(cloth, 0.3), cloth), () => { ctx.moveTo(-17, -46); ctx.lineTo(17, -46); ctx.quadraticCurveTo(24, -30, 26 + Math.sin(t * 2) * 2, -16); ctx.quadraticCurveTo(0, -20, -26 + Math.sin(t * 2) * 2, -16); ctx.quadraticCurveTo(-24, -30, -17, -46); });
    stroke(ctx, gold, lw() * 2, () => { ctx.moveTo(-17, -45); ctx.lineTo(17, -45); });
    stroke(ctx, shade(cloth, -0.35), lw(), () => { for (let i = -2; i <= 2; i++) { ctx.moveTo(i * 6, -43); ctx.lineTo(i * 9, -19); } });
    // A carved chest.
    shape(ctx, vgrad(ctx, -80, -44, lt, skin), () => { ctx.moveTo(-21, -74); ctx.quadraticCurveTo(-26, -58, -16, -45); ctx.quadraticCurveTo(0, -42, 16, -45); ctx.quadraticCurveTo(26, -58, 21, -74); ctx.quadraticCurveTo(0, -81, -21, -74); });
    stroke(ctx, dk, lw() * 1.3, () => { ctx.moveTo(0, -72); ctx.lineTo(0, -50); ctx.moveTo(-15, -66); ctx.quadraticCurveTo(-7, -60, 0, -65); ctx.quadraticCurveTo(7, -60, 15, -66); for (let i = 0; i < 3; i++) { ctx.moveTo(-7, -56 + i * 4); ctx.lineTo(7, -56 + i * 4); } });
    // Arms: fists like boulders, punching in turn, both raised to slam or leap, a palm raised in command.
    for (const sd of [-1, 1]) {
      const pk = punching ? Math.max(0, Math.sin(t * 14 + (sd > 0 ? 0 : Math.PI))) : sd > 0 ? b.hit : 0;
      const up = Math.max(sk, lk, sd < 0 ? ck : 0);
      const hd = up > 0 ? { x: sd * lerp(30, 16, up), y: lerp(-50, -108, up) + (slam.act && sd > 0 ? 80 * Math.min(1, slam.act * 3) : 0) } : { x: sd * lerp(32, 20, pk), y: lerp(-48, -40, pk) };
      const el = { x: sd * (up > 0 ? 34 : lerp(34, 30, pk)), y: up > 0 ? -82 : -60 };
      chain(ctx, [{ x: sd * 20, y: -71 }, el, hd], [6.6, 5.6, 4.8], skin);
      ell(ctx, lerp(el.x, hd.x, 0.75), lerp(el.y, hd.y, 0.75), 5.2, 3.6, gold);
      H.fist(ctx, hd.x, hd.y, 6 + pk * 1.4, skin);
      if (pk > 0.6) { const was = ctx.globalAlpha; ctx.globalAlpha = was * (pk - 0.6) * 2; glow(ctx, hd.x, hd.y + 6, 12, '#ffffff', 0.6); ctx.globalAlpha = was; }
      if (sd < 0 && ck > 0) glow(ctx, hd.x, hd.y - 6, 16 * ck, gold, 0.6 * ck);
    }
    // The head: a topknot, glaring eyes, the mouth wide open (Agyō) or shut tight (Ungyō).
    ell(ctx, 0, -98, 4.4, 5, '#1a1214');
    ell(ctx, 0, -84, 11, 11, vgrad(ctx, -95, -73, lt, skin));
    for (const sd of [-1, 1]) { ell(ctx, sd * 10.4, -84, 2.4, 3.6, skin); stroke(ctx, INK, lw() * 2.2, () => { ctx.moveTo(sd * 9, -92.6); ctx.quadraticCurveTo(sd * 5, -95, sd * 1.4, -90.4); }); eyeG(ctx, sd * 4.4, -87.6, 2.6, 2, P.eye, sd * 0.25); }
    if (open) { const w = 1 + rk * 0.6; shape(ctx, '#3a0a0a', () => { ctx.ellipse(0, -77.4 + rk * 1.4, 5.4 * w, 3.6 * w, 0, 0, TAU); }); shape(ctx, '#ffffff', () => { ctx.rect(-4 * w, -80.6, 8 * w, 1.4); }, null); if (rk > 0) { const was = ctx.globalAlpha; for (let i = 0; i < 3; i++) { const k = (t * 1.6 + i / 3) % 1; ctx.globalAlpha = was * rk * (1 - k); stroke(ctx, '#ffd76a', lw() * 2, () => { ctx.arc(0, -78, 10 + k * 40, 0.3, Math.PI - 0.3); }); } ctx.globalAlpha = was; } }
    else stroke(ctx, INK, lw() * 2, () => { ctx.moveTo(-5, -77.6); ctx.quadraticCurveTo(0, -79.4, 5, -77.6); });
    stroke(ctx, dk, lw() * 1.1, () => { ctx.moveTo(-2.4, -84); ctx.quadraticCurveTo(0, -80.6, 2.4, -84); });
    // Temple stone: grey creeping over him, cracks, as he hardens.
    if (stone > 0) { const was = ctx.globalAlpha; ctx.globalAlpha = was * 0.6 * stone; ell(ctx, 0, -58, 38, 62, '#8a8a96', null); ctx.globalAlpha = was * stone; stroke(ctx, '#3a3a46', lw() * 1.2, () => { for (let i = 0; i < 6; i++) { let x = (hash(i * 5.3) - 0.5) * 50, y = -100 + hash(i * 2.1) * 80; ctx.moveTo(x, y); for (let k = 0; k < 3; k++) { x += (hash(i * 9 + k) - 0.5) * 10; y += 5; ctx.lineTo(x, y); } } }); ctx.globalAlpha = was; }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Hoshikage, the Star Shogun
  /** The Shogun: six arms, armour of night lacquer and gold, a cloak of stars, a crest like an eclipse; a bow and a war fan join his swords as he weakens. */
  function shogun(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, b = blow(A.atk), g = gait(A, 0.45);
    const night = P.skin, deep = P.cloth, gold = P.trim, eyeC = P.eye;
    const ph = m.phase || 0;
    const cut = mv(A, 'fourcut'), iai = mv(A, 'iai'), fan = mv(A, 'warfan'), rain = mv(A, 'arrowrain'), drumM = mv(A, 'thunderdrum'), call = mv(A, 'swarm'), fall = mv(A, 'starfall');
    const up = Math.max(surge(cut), b.wind), slash = cut.act ? Math.min(1, cut.act * 3) : b.hit, fk = surge(fan), rk = surge(rain), dk2 = surge(drumM), ek = surge(fall);
    const drawn = iai.act ? Math.min(1, iai.act * 3) : 0, grip = iai.on && !iai.act ? iai.wind : 0;
    const flare = Math.max(ek, ph >= 2 ? 0.5 : 0, m.enraged ? 0.8 : 0);
    ctx.save(); ctx.translate(0, -g.bob * 2 + grip * 4);
    // A cloak of stars behind him, wider and swirling in the eclipse.
    shape(ctx, vgrad(ctx, -82, 0, '#1a1630', '#06040e'), () => { ctx.moveTo(-20, -78); ctx.quadraticCurveTo(-40 - flare * 8, -40, -44 - flare * 10 + Math.sin(t * 1.6) * 3, -2); ctx.quadraticCurveTo(0, 4, 44 + flare * 10 + Math.sin(t * 1.6 + 1) * 3, -2); ctx.quadraticCurveTo(40 + flare * 8, -40, 20, -78); });
    for (let i = 0; i < 22; i++) { const x = (hash(i * 3.7) - 0.5) * 80, y = -70 + hash(i * 1.9) * 64, tw = 0.5 + 0.5 * Math.sin(t * 3 + i); if (Math.abs(x) < 16 + (y + 70) * 0.35) ell(ctx, x * (1 + flare * 0.15), y, 0.6 + tw * 0.6, 0.6 + tw * 0.6, i % 5 ? '#ffffff' : GOLD, null); }
    samuraiLegs(ctx, g, deep, night, gold, { w: 14 });
    skirt(ctx, -47, 34, 14, night, gold);
    cuirass(ctx, -76, 18, 32, night, gold, gold);
    mon(ctx, 0, -57, 6, gold, '#06040a');
    // Six arms. Upper: swords high. Middle: swords, then (from his second form) a great bow on the left and a war fan on the right. Lower: swords low.
    const swordPose = (k1, k2, base) => ({ a: lerp(lerp(base.a, -1.85, k1), 0.85, k2), hd: { x: lerp(lerp(base.x, base.x * 0.75, k1), base.x * 0.9, k2), y: lerp(lerp(base.y, base.y - 44, k1), base.y + 16, k2) } });
    const rows = [{ sh: { x: 18, y: -70 }, base: { a: -1.0, x: 32, y: -60 } }, { sh: { x: 17, y: -62 }, base: { a: -0.3, x: 36, y: -50 } }, { sh: { x: 14, y: -55 }, base: { a: 0.45, x: 30, y: -38 } }];
    rows.forEach((row, ri) => {
      for (const sd of [-1, 1]) {
        if (ri === 0) sode(ctx, sd * 20, -73, sd, night, gold, gold, up * 0.3);
        const sh = { x: sd * row.sh.x, y: row.sh.y };
        if (ri === 1 && ph >= 1 && sd < 0) {
          // The great bow, drawn up at the sky to loose a thousand arrows.
          const hd = { x: -34, y: lerp(-52, -80, rk) };
          chain(ctx, [sh, { x: -30, y: lerp(-58, -72, rk) }, hd], [3.6, 3, 2.6], deep);
          at(ctx, hd.x, hd.y, lerp(0, -0.9, rk), () => { stroke(ctx, INK, lw() * 4, () => { ctx.moveTo(4, -32); ctx.quadraticCurveTo(-10, 0, 4, 22); }); stroke(ctx, '#4a2a1a', lw() * 2.6, () => { ctx.moveTo(4, -32); ctx.quadraticCurveTo(-10, 0, 4, 22); }); stroke(ctx, GOLD, lw() * 1, () => { ctx.moveTo(4, -32); ctx.quadraticCurveTo(-10, 0, 4, 22); }); stroke(ctx, PAPER, lw() * 0.7, () => { ctx.moveTo(4, -32); ctx.lineTo(4 + rk * 14, 0); ctx.lineTo(4, 22); }); if (rk > 0.3) { pole(ctx, 4 + rk * 14, 0, -16, 0, 0.7, '#c8b088'); glow(ctx, -16, 0, 8, GOLD, 0.7); } });
          ell(ctx, hd.x, hd.y, 3, 2.8, shade(night, 0.4));
          continue;
        }
        if (ri === 1 && ph >= 1 && sd > 0) {
          // The war fan, raised to command the stars.
          const hd = { x: lerp(34, 26, fk), y: lerp(-50, -96, fk) };
          chain(ctx, [sh, { x: 30, y: lerp(-56, -78, fk) }, hd], [3.6, 3, 2.6], deep);
          at(ctx, hd.x, hd.y, -Math.PI / 2, () => { for (let i = -5; i <= 5; i++) { const a = (i / 5) * (0.6 + fk * 0.5); shape(ctx, i % 2 ? shade(gold, -0.15) : gold, () => { ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - 0.07) * 22, Math.sin(a - 0.07) * 22); ctx.lineTo(Math.cos(a + 0.07) * 22, Math.sin(a + 0.07) * 22); }, INK, lw() * 0.5); } ell(ctx, 13, 0, 5.4, 5.4, '#06040a', GOLD); });
          if (fk > 0) glow(ctx, hd.x, hd.y - 14, 30 * fk, GOLD, 0.5 * fk);
          ell(ctx, hd.x, hd.y, 3, 2.8, shade(night, 0.4));
          continue;
        }
        const k1 = Math.max(up, ri === 0 && sd > 0 ? Math.max(surge(call), dk2) : 0, ek * 0.9), k2 = slash;
        const p = swordPose(k1, k2, row.base);
        let a = p.a, hd = p.hd;
        if (ri === 0 && sd > 0 && (grip > 0 || drawn > 0)) { hd = { x: lerp(10, 40, ease(drawn)), y: lerp(-50, -58, drawn) }; a = lerp(2.6, 0.05, ease(drawn)); }
        swordArm(ctx, sh, { x: sd * (Math.abs(hd.x) * 0.55 + Math.abs(sh.x) * 0.45 + 4), y: (hd.y + sh.y) / 2 + 2 }, { x: sd * Math.abs(hd.x), y: hd.y }, 3.6, deep, shade(night, 0.4), mir(sd, a), ri === 0 ? 44 : 36, { glow: slash > 0.3 || drawn > 0 || ek > 0.3 ? eyeC : null, glowK: Math.max(slash, drawn, ek), cuff: gold });
        if (dk2 > 0.3 && ri === 0 && sd > 0) bolt(ctx, Math.abs(hd.x) + Math.cos(a) * 40, hd.y + Math.sin(a) * 40, Math.abs(hd.x) + Math.cos(a) * 40 + 10, hd.y + 40, Math.floor(t * 9), '#c8a0ff');
      }
    });
    if (slash > 0.2) { const was = ctx.globalAlpha; ctx.globalAlpha = was * slash * 0.8; for (const sd of [-1, 1]) for (const r of [44, 54]) stroke(ctx, '#ffffff', lw() * 3, () => { ctx.arc(sd * 18, -60, r, sd > 0 ? -1.6 : Math.PI + 1.6, sd > 0 ? 0.8 : Math.PI - 0.8, sd < 0); }); ctx.globalAlpha = was; }
    if (drawn > 0) { const was = ctx.globalAlpha; ctx.globalAlpha = was * (1 - drawn * 0.5); shape(ctx, rgba('#ffffff', 0.9), () => { ctx.moveTo(-50, -54); ctx.quadraticCurveTo(0, -60, 70, -56); ctx.quadraticCurveTo(0, -52, -50, -54); }, null); ctx.globalAlpha = was; }
    // The head: a mask of black and gold, red eyes; the eclipse crest blazing as he rages.
    ell(ctx, 0, -77, 5, 3.4, '#14101a');
    shikoro(ctx, -88, 9.6, night, gold);
    ell(ctx, 0, -81.6, 7.6, 8, vgrad(ctx, -90, -74, '#4a4058', '#1c1626'));
    for (const sd of [-1, 1]) { glow(ctx, sd * 3.2, -83.6, 6, eyeC, 0.6); eyeG(ctx, sd * 3.2, -83.6, 2.8, 1.6, eyeC, sd * 0.25); }
    menpo(ctx, -81, 6.8, '#3a2a48', ek);
    stroke(ctx, gold, lw() * 1.2, () => { ctx.moveTo(-6.6, -80.4); ctx.quadraticCurveTo(0, -82.4, 6.6, -80.4); });
    kabuto(ctx, -87.6, 9.8, night, gold, 'eclipse', { t, flare });
    if (ek > 0) { const was = ctx.globalAlpha; ctx.globalAlpha = was * ek * 0.35; ell(ctx, 0, -60, 70, 70, '#06040a', null); ctx.globalAlpha = was; }
    ctx.restore();
  }

  // ------------------------------------------------------------------ register
  const ARTS = { daimyo, raijin, kyubi, tengu_king: tenguKing, iron_ronin: ironRonin, gashadokuro, star_dragon: starDragon, nio, shogun };
  for (const [k, fn] of Object.entries(ARTS)) MUTANT_ART.ARTS[k] = (ctx, P, look, A) => { const hasted = (A.m || {}).haste; if (hasted) glow(ctx, 0, -50, 60, '#ff6a3a', 0.2); fn(ctx, P, look, A); if (hasted) S.hasteFx(ctx, A, 30); };
  Object.assign(MUTANT_ART.FIT, { daimyo: 0.86, raijin: 0.82, kyubi: 0.86, tengu_king: 0.84, iron_ronin: 0.88, gashadokuro: 0.82, star_dragon: 0.84, nio: 0.82, shogun: 0.8 });
  Object.assign(MUTANT_ART.SHADOW, { raijin: 0.01, star_dragon: 0.01, gashadokuro: 34, kyubi: 22 });
})();
