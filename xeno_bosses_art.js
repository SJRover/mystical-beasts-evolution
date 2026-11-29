/**
 * Merge Beasts 1.6: World 9's bosses, drawn (xeno.js has their numbers and moves; xeno_art.js the
 * smaller aliens and the shared touches). The same way as Worlds 7 and 8: from shapes, facing down
 * the field, feet at (0, 0), about 85 to 100 units tall before their size, posed every frame by
 * walking, their blows and each move as it winds up and lands (pose.mut).
 */
(() => {
  if (typeof MUTANT_ART === 'undefined' || typeof XENO_ART === 'undefined' || !XENO_ART) return;
  const H = MUTANT_ART.H;
  const { shape, ell, stroke, vgrad, rgrad, chain, glow, eye, gait, blow, shade, rgba, lerp, ease, clamp, steam } = H;
  const { hex, bubble, sparks, wrap, mv, surge } = XENO_ART;
  const TAU = Math.PI * 2;
  const lw = () => H.LW;

  // ------------------------------------------------------------------ Zorvax, the Grey Commander
  /** A tall grey general in a long coat on a hover disc, a staff of plasma; on foot when unhorsed. */
  function commander(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, b = blow(A.atk), pilot = look.kind === 'pilot';
    const g = gait(A, pilot ? 0.9 : 0.5);
    const skin = P.skin, coat = P.cloth, trim = P.trim, dk = shade(skin, -0.35), lt = shade(skin, 0.3);
    const lance = mv(A, 'beam'), order = mv(A, 'command'), strike = mv(A, 'meteor'), pods = mv(A, 'drop');
    const hover = pilot ? 0 : -10 + Math.sin(t * 2) * 2;
    ctx.save(); ctx.translate(0, hover - (pilot ? g.bob * 1.6 : 0));
    // The hover disc: a ring of lights under its feet, a glow beneath.
    if (!pilot) {
      glow(ctx, 0, 4, 30, trim, 0.4);
      ell(ctx, 0, 2, 22, 5, vgrad(ctx, -3, 7, '#5a6470', '#1e242c'));
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + t * 1.5; if (Math.sin(a) < 0) continue; ell(ctx, Math.cos(a) * 19, 2 + Math.sin(a) * 4, 1.4, 1, trim, null); }
      ell(ctx, 0, 0.4, 14, 3, '#3a4450', undefined, 0, lw() * 0.6);
    }
    // Legs: long, thin, in tall boots.
    for (const sd of [-1, 1]) {
      const lift = pilot ? Math.max(0, sd * g.s) * 5 : 0;
      chain(ctx, [{ x: sd * 5, y: -34 }, { x: sd * 6, y: -18 - lift * 0.5 }, { x: sd * 5.4 + (pilot ? sd * g.s * 2 : 0), y: -1.6 - lift }], [3.2, 2.6, 2.4], '#1a1e26');
    }
    // The coat: long, flaring behind and to the sides, its trim lit; torn and singed when unhorsed.
    const flare = Math.sin(t * 1.8) * 2;
    shape(ctx, vgrad(ctx, -70, -4, shade(coat, 0.25), coat), () => {
      ctx.moveTo(-9, -68); ctx.quadraticCurveTo(-18, -40, -20 - flare, -6);
      if (pilot) for (let i = 0; i <= 8; i++) ctx.lineTo(-20 - flare + i * 5 + flare * (i / 8) * 2, -6 + (i % 2) * 4);
      else ctx.quadraticCurveTo(0, -1, 20 + flare, -6);
      ctx.quadraticCurveTo(18, -40, 9, -68);
    });
    stroke(ctx, trim, lw() * 1.4, () => { ctx.moveTo(-8, -66); ctx.quadraticCurveTo(-16, -40, -18 - flare, -8); ctx.moveTo(8, -66); ctx.quadraticCurveTo(16, -40, 18 + flare, -8); });
    // The body: a high-collared tunic, an insignia of three eyes at the chest.
    shape(ctx, vgrad(ctx, -72, -32, shade(coat, 0.35), shade(coat, 0.1)), () => { ctx.moveTo(-8, -70); ctx.lineTo(8, -70); ctx.lineTo(7, -34); ctx.lineTo(-7, -34); });
    shape(ctx, shade(coat, 0.4), () => { ctx.moveTo(-10, -74); ctx.lineTo(-6, -66); ctx.lineTo(0, -70); ctx.lineTo(6, -66); ctx.lineTo(10, -74); ctx.lineTo(0, -71); });
    glow(ctx, 0, -56, 6, trim, 0.5);
    for (const [x, y] of [[-2.2, -57], [2.2, -57], [0, -54]]) ell(ctx, x, y, 1.1, 0.8, trim, null);
    stroke(ctx, trim, lw() * 1.2, () => { ctx.moveTo(-7, -38); ctx.lineTo(7, -38); });
    // The left arm: raised in an order, at its ear for the pods, else at its side.
    const raise = Math.max(surge(order), surge(pods) * 0.7);
    const lh = { x: lerp(-12, -16, raise), y: lerp(-40, -86, raise) };
    chain(ctx, [{ x: -8, y: -66 }, { x: lerp(-13, -18, raise), y: lerp(-52, -72, raise) }, lh], [2.6, 2.2, 2], coat);
    ell(ctx, lh.x, lh.y, 2.6, 2.4, skin);
    if (surge(order) > 0.2) for (let k = 1; k <= 3; k++) { const was = ctx.globalAlpha; ctx.globalAlpha = was * surge(order) * (0.6 - k * 0.15); stroke(ctx, trim, lw() * 1.4, () => { ctx.arc(lh.x, lh.y, 4 + k * 5, 0, TAU); }); ctx.globalAlpha = was; }
    // The right arm and the staff: pointed down the field for the lance, raised high for a strike.
    const aim = surge(lance), up = surge(strike), sw = b.wind ? -b.wind : b.hit;
    const rh = { x: lerp(12, 10, up) + aim * 2, y: lerp(-40, -84, up) - aim * 4 + sw * 6 };
    chain(ctx, [{ x: 8, y: -66 }, { x: 14, y: lerp(-52, -74, up) }, rh], [2.6, 2.2, 2], coat);
    const ang = up > 0.3 ? -Math.PI / 2 : aim > 0.2 ? Math.PI / 2 - 0.2 : -Math.PI / 2 + 0.25 + sw * 0.6;
    const L = 46, tx = rh.x + Math.cos(ang) * L * 0.62, ty = rh.y + Math.sin(ang) * L * 0.62, bx = rh.x - Math.cos(ang) * L * 0.38, by = rh.y - Math.sin(ang) * L * 0.38;
    stroke(ctx, '#1a1e26', lw() * 3.6, () => { ctx.moveTo(bx, by); ctx.lineTo(tx, ty); });
    stroke(ctx, '#7a8494', lw() * 1.6, () => { ctx.moveTo(bx, by); ctx.lineTo(tx, ty); });
    const tip = 0.5 + Math.max(aim, up) * 0.8 + b.hit * 0.5;
    glow(ctx, tx, ty, 8 + tip * 8, trim, 0.7);
    shape(ctx, rgrad(ctx, tx, ty, 4, '#ffffff', trim), () => { ctx.moveTo(tx, ty - 5); ctx.lineTo(tx + 3, ty); ctx.lineTo(tx, ty + 5); ctx.lineTo(tx - 3, ty); }, '#0a2a34', lw() * 0.6);
    ell(ctx, rh.x, rh.y, 2.6, 2.4, skin);
    // The head: tall and grey, a long chin, three black eyes, a slit of a mouth.
    shape(ctx, vgrad(ctx, -100, -72, lt, skin), () => { ctx.moveTo(0, -72); ctx.bezierCurveTo(-6, -73, -11, -82, -10, -90); ctx.bezierCurveTo(-9, -101, 9, -101, 10, -90); ctx.bezierCurveTo(11, -82, 6, -73, 0, -72); });
    stroke(ctx, dk, lw() * 0.7, () => { ctx.moveTo(-6, -96); ctx.quadraticCurveTo(0, -98, 6, -96); });
    for (const sd of [-1, 1]) { ctx.save(); ctx.translate(sd * 4.2, -86); ctx.rotate(sd * 0.35); ell(ctx, 0, 0, 3.6, 2, '#05060a'); ell(ctx, -sd * 0.9, -0.6, 0.9, 0.6, rgba(trim, 0.9), null); ctx.restore(); }
    ell(ctx, 0, -92.4, 1.6, 1.2, '#05060a'); ell(ctx, -0.4, -92.8, 0.4, 0.3, '#ffffff', null);
    stroke(ctx, dk, lw() * 0.8, () => { ctx.moveTo(-2, -77); ctx.lineTo(2, -77); });
    if (pilot) { sparks(ctx, -6, -40, 8, t, '#ff8a5a'); steam(ctx, 8, -60, t, '#8a8a9a', 2); }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Sylith the Mind Weaver
  /** A floating weaver: a gown that frays into tendrils, four long arms trailing threads, a glowing brain for a crown. */
  function weaverQueen(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, b = blow(A.atk);
    const skin = P.skin, robe = P.cloth, psy = P.trim, eyeC = P.eye, dk = shade(skin, -0.3), lt = shade(skin, 0.3);
    const reach = mv(A, 'mindcontrol'), wave = mv(A, 'shockwave'), drain = mv(A, 'drain');
    const hover = -16 + Math.sin(t * 1.6) * 3;
    ell(ctx, 0, 0, 20, 4.6, 'rgba(0,0,0,0.25)', null);
    ctx.save(); ctx.translate(0, hover);
    // A halo of glyphs turning behind her.
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + t * 0.5, x = Math.cos(a) * 30, y = -78 + Math.sin(a) * 9; if (Math.sin(a) > 0) continue; const was = ctx.globalAlpha; ctx.globalAlpha = was * 0.7; stroke(ctx, psy, lw(), () => { ctx.moveTo(x - 2, y); ctx.lineTo(x, y - 2.6); ctx.lineTo(x + 2, y); ctx.moveTo(x, y - 2.6); ctx.lineTo(x, y + 2); }); ctx.globalAlpha = was; }
    // The gown, fraying into six tendrils that sway beneath her.
    for (let i = 0; i < 6; i++) { const x0 = -12 + i * 4.8, sw = Math.sin(t * 2.2 + i) * 4; chain(ctx, [{ x: x0, y: -22 }, { x: x0 * 1.2 + sw * 0.5, y: -10 }, { x: x0 * 1.3 + sw, y: 2 }, { x: x0 * 1.2 + sw * 1.4, y: 12 }], [3, 2.4, 1.6, 0.6], shade(robe, -0.1)); }
    shape(ctx, vgrad(ctx, -62, -16, shade(robe, 0.35), robe), () => { ctx.moveTo(-8, -60); ctx.quadraticCurveTo(-18, -36, -15, -18); ctx.quadraticCurveTo(0, -14, 15, -18); ctx.quadraticCurveTo(18, -36, 8, -60); });
    for (let i = 0; i < 4; i++) { const was = ctx.globalAlpha; ctx.globalAlpha = was * (0.4 + 0.3 * Math.sin(t * 3 + i)); stroke(ctx, psy, lw() * 0.8, () => { ctx.moveTo(-10 + i * 6, -58); ctx.quadraticCurveTo(-12 + i * 7, -36, -13 + i * 8.6, -18); }); ctx.globalAlpha = was; }
    // Four long arms, threads of thought trailing from the fingers; spread wide for a wave, reaching for a mind.
    const spread = surge(wave), grasp = surge(reach), pull = surge(drain);
    for (const [sd, y, up] of [[-1, -56, 1], [1, -56, 1], [-1, -48, -1], [1, -48, -1]]) {
      const ex = sd * (16 + spread * 6), ey = y - up * 4 - spread * 6;
      const hx = sd * (22 + spread * 10 - grasp * 4), hy = y + 10 - up * 10 - spread * 10 + grasp * 14 + Math.sin(t * 2 + sd + up) * 2 + (sd > 0 && up > 0 ? b.hit * 10 : 0);
      chain(ctx, [{ x: sd * 7, y }, { x: ex, y: ey }, { x: hx, y: hy }], [2, 1.6, 1.3], skin);
      for (let k = 0; k < 4; k++) { const a = Math.PI / 2 + (k - 1.5) * 0.35 * sd; chain(ctx, [{ x: hx, y: hy }, { x: hx + Math.cos(a) * 4, y: hy + Math.sin(a) * 4 }, { x: hx + Math.cos(a) * 7, y: hy + Math.sin(a) * 8 }], [0.8, 0.6, 0.35], skin); }
      const was = ctx.globalAlpha; ctx.globalAlpha = was * (0.35 + grasp * 0.4 + pull * 0.4);
      stroke(ctx, psy, lw() * 0.7, () => { for (let k = 0; k < 3; k++) { ctx.moveTo(hx, hy + 6); ctx.quadraticCurveTo(hx + sd * 6, hy + 20 + k * 6, hx + sd * (4 + k * 6) + Math.sin(t * 3 + k) * 4, hy + 40 + k * 8); } });
      ctx.globalAlpha = was;
      if (grasp > 0.3) glow(ctx, hx, hy + 4, 6 * grasp, psy, 0.6);
    }
    // The torso, slender.
    shape(ctx, vgrad(ctx, -64, -44, lt, skin), () => { ctx.moveTo(-7, -62); ctx.quadraticCurveTo(-9, -52, -6, -44); ctx.lineTo(6, -44); ctx.quadraticCurveTo(9, -52, 7, -62); });
    // The head: a pale face, and over it a great crest of brain, folded and glowing, flaring as she reaches.
    const crest = 0.6 + 0.4 * Math.sin(t * 2.6) + grasp * 1.2 + spread * 0.6;
    ell(ctx, 0, -70, 6, 7.4, vgrad(ctx, -78, -63, lt, skin));
    glow(ctx, 0, -86, 20 + crest * 8, psy, 0.3 + crest * 0.15);
    shape(ctx, rgrad(ctx, 0, -86, 15, shade(psy, 0.5), shade(psy, -0.2)), () => { ctx.moveTo(-6, -74); ctx.bezierCurveTo(-17, -78, -16, -96, -4, -100); ctx.bezierCurveTo(2, -103, 14, -98, 15, -88); ctx.bezierCurveTo(16, -80, 10, -75, 6, -74); });
    stroke(ctx, shade(psy, -0.35), lw() * 0.9, () => { ctx.moveTo(-10, -84); ctx.quadraticCurveTo(-6, -90, -1, -86); ctx.quadraticCurveTo(4, -92, 9, -87); ctx.moveTo(-8, -92); ctx.quadraticCurveTo(-2, -97, 4, -94); ctx.moveTo(-12, -80); ctx.quadraticCurveTo(-4, -82, 2, -79); ctx.quadraticCurveTo(8, -82, 12, -80); ctx.moveTo(0, -101); ctx.lineTo(0, -76); });
    for (let i = 0; i < 4; i++) { const k = (t * 0.8 + i / 4) % 1; ell(ctx, -10 + i * 6 + Math.sin(t + i) * 2, -96 + k * 18, 0.8, 0.8, rgba('#ffffff', 0.9 * (1 - k)), null); }
    for (const sd of [-1, 1]) { glow(ctx, sd * 2.4, -70, 3, eyeC, 0.6); ell(ctx, sd * 2.4, -70, 1.1, 1.6, eyeC, null); ell(ctx, sd * 2.4, -69.6, 0.35, 0.8, '#1a0a2a', null); }
    // A third eye on her brow that opens once she is hurt badly.
    if ((m.phase || 0) >= 2 || grasp > 0.5) { glow(ctx, 0, -76, 5, '#ffffff', 0.7); ell(ctx, 0, -76, 1.6, 1.1, '#ffffff', shade(psy, -0.4)); ell(ctx, 0, -76, 0.6, 0.8, '#1a0a2a', null); }
    else stroke(ctx, dk, lw() * 0.8, () => { ctx.moveTo(-1.6, -76); ctx.quadraticCurveTo(0, -75, 1.6, -76); });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Krag-Ul the Plasma Brute
  /** A reptile in power armour: a reactor on its back, plasma in its gauntlets, a horned crest. */
  function brute(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, b = blow(A.atk), g = gait(A, 0.65);
    const scale = P.skin, armour = P.cloth, plasma = P.trim, eyeC = P.eye, dk = shade(scale, -0.4), lt = shade(scale, 0.25), adk = shade(armour, -0.3), alt = shade(armour, 0.35);
    const slam = mv(A, 'slam'), charge = mv(A, 'stampede'), grab = mv(A, 'grab'), over = mv(A, 'overload');
    const hot = m.overload ? 1 : surge(over);
    const core = hot > 0.2 ? (Math.sin(t * 20) > 0 ? '#ffffff' : '#ff5a3a') : plasma;
    const lean = m.charging || charge.act ? 10 : surge(charge) * 6;
    ctx.save(); ctx.translate(0, -g.bob * 2.4);
    // A thick tail behind.
    const tw = Math.sin(t * 2) * 6;
    chain(ctx, [{ x: 0, y: -30 }, { x: tw * 0.4, y: -38 }, { x: tw, y: -46 }, { x: tw * 1.3, y: -52 }], [7, 5.4, 3.6, 1.8], dk);
    // Legs: thick, bent back, armoured shins, three clawed toes.
    for (const sd of [-1, 1]) {
      const lift = Math.max(0, sd * g.s) * 6;
      const hip = { x: sd * 11, y: -36 }, knee = { x: sd * 15, y: -22 - lift * 0.4 }, ank = { x: sd * 13, y: -10 - lift * 0.6 }, ft = { x: sd * 14 + sd * g.s * 2, y: -2 - lift };
      chain(ctx, [hip, knee, ank, ft], [8, 6.6, 5, 4.4], scale);
      shape(ctx, vgrad(ctx, knee.y - 4, ank.y + 2, alt, armour), () => { ctx.moveTo(knee.x - 5, knee.y - 3); ctx.lineTo(knee.x + 5, knee.y - 3); ctx.lineTo(ank.x + 4, ank.y + 1); ctx.lineTo(ank.x - 4, ank.y + 1); });
      for (let k = -1; k <= 1; k++) shape(ctx, '#e8e0c8', () => { ctx.moveTo(ft.x + k * 3.4 - 1.2, ft.y + 1); ctx.lineTo(ft.x + k * 3.8, ft.y + 4); ctx.lineTo(ft.x + k * 3.4 + 1.2, ft.y + 1); });
    }
    ctx.save(); ctx.translate(0, lean * 0.4); ctx.rotate(lean * 0.004);
    // The reactor on its back, showing over the shoulders: a cylinder with a glowing core.
    shape(ctx, vgrad(ctx, -96, -60, alt, adk), () => { ctx.rect(-12, -98, 24, 30); }, undefined, lw() * 1.2);
    glow(ctx, 0, -86, 20 + hot * 16, core, 0.5 + hot * 0.4);
    ell(ctx, 0, -86, 8, 10, rgrad(ctx, 0, -86, 10, '#ffffff', core), adk, 0, lw() * 1.2);
    for (let i = 0; i < 4; i++) stroke(ctx, adk, lw() * 1.2, () => { ctx.moveTo(-12, -94 + i * 7); ctx.lineTo(12, -94 + i * 7); });
    if (hot > 0.2) steam(ctx, 0, -100, t * 2, '#ffd0c0', 3);
    // The body: a barrel of plate over green scales.
    shape(ctx, vgrad(ctx, -80, -30, lt, scale), () => { ctx.moveTo(-18, -74); ctx.quadraticCurveTo(-24, -50, -14, -32); ctx.lineTo(14, -32); ctx.quadraticCurveTo(24, -50, 18, -74); ctx.quadraticCurveTo(0, -82, -18, -74); });
    shape(ctx, vgrad(ctx, -78, -46, alt, armour), () => { ctx.moveTo(-16, -74); ctx.lineTo(16, -74); ctx.lineTo(14, -50); ctx.quadraticCurveTo(0, -44, -14, -50); });
    stroke(ctx, adk, lw(), () => { ctx.moveTo(0, -74); ctx.lineTo(0, -46); ctx.moveTo(-15, -62); ctx.lineTo(15, -62); });
    for (let i = 0; i < 4; i++) stroke(ctx, dk, lw() * 0.8, () => { ctx.moveTo(-10, -42 + i * 3); ctx.quadraticCurveTo(0, -40 + i * 3, 10, -42 + i * 3); });
    // Arms: massive, in plated sleeves; gauntlets glowing with plasma; both up for a slam, one out to grab.
    const up = surge(slam), out = surge(grab), sw = b.wind ? -b.wind : b.hit;
    for (const sd of [-1, 1]) {
      const raise = up + (sd > 0 ? Math.max(0, sw) * 0.4 : 0), reach = sd > 0 ? out : 0;
      const sh = { x: sd * 18, y: -72 }, el = { x: sd * (26 - raise * 4), y: lerp(-56, -88, raise) - reach * 4 };
      const hd = { x: sd * lerp(24, 14, raise) + sd * reach * 6, y: lerp(-34, -104, raise) + reach * 26 + (up && slam.act ? 60 * Math.min(1, slam.act * 3) : 0) * 0 };
      chain(ctx, [sh, el, hd], [8, 7, 6.4], scale);
      shape(ctx, vgrad(ctx, sh.y - 8, sh.y + 6, alt, armour), () => { ctx.ellipse(sh.x, sh.y, 10, 8, 0, 0, TAU); });
      const fist = 0.6 + raise * 0.6 + b.hit * 0.6 + hot * 0.5;
      glow(ctx, hd.x, hd.y, 12 + fist * 8, plasma, 0.5 + fist * 0.2);
      ell(ctx, hd.x, hd.y, 8, 7.4, vgrad(ctx, hd.y - 8, hd.y + 8, alt, armour));
      for (let k = -1; k <= 1; k++) ell(ctx, hd.x + k * 3.6, hd.y + 4, 2, 1.6, rgrad(ctx, hd.x + k * 3.6, hd.y + 4, 2, '#ffffff', plasma), null);
    }
    // The head: low and wide, a short snout, tusks, a horned crest, yellow eyes.
    shape(ctx, vgrad(ctx, -92, -70, lt, scale), () => { ctx.moveTo(-10, -76); ctx.quadraticCurveTo(-12, -90, 0, -92); ctx.quadraticCurveTo(12, -90, 10, -76); ctx.quadraticCurveTo(6, -68, 0, -67); ctx.quadraticCurveTo(-6, -68, -10, -76); });
    for (const sd of [-1, 1]) { shape(ctx, '#e8dcc0', () => { ctx.moveTo(sd * 9, -90); ctx.quadraticCurveTo(sd * 18, -98, sd * 22, -96); ctx.quadraticCurveTo(sd * 16, -92, sd * 10, -86); }); shape(ctx, '#f4ecd8', () => { ctx.moveTo(sd * 4, -69); ctx.lineTo(sd * 5.6, -64); ctx.lineTo(sd * 6.4, -70); }); }
    for (const sd of [-1, 1]) eye(ctx, sd * 4.6, -82, 2, eyeC, 1, -sd, true);
    shape(ctx, '#2a1a10', () => { ctx.moveTo(-4, -71.6); ctx.quadraticCurveTo(0, -69.6 + b.hit * 2, 4, -71.6); ctx.quadraticCurveTo(0, -70.6, -4, -71.6); });
    ctx.restore();
    if (hot > 0.2) { const was = ctx.globalAlpha; ctx.globalAlpha = was * 0.5 * hot; stroke(ctx, '#ff8a5a', lw() * 2, () => { ctx.ellipse(0, -2, 30 + Math.sin(t * 10) * 3, 8, 0, 0, TAU); }); ctx.globalAlpha = was; }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Aeon the Chrono Seer
  /** A floating seer: an hourglass for a heart, clocks turning round its head, a pendulum staff. */
  function seer(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, b = blow(A.atk);
    const skin = P.skin, robe = P.cloth, gold = P.trim, eyeC = P.eye, lt = shade(skin, 0.3), dk = shade(skin, -0.3);
    const rew = mv(A, 'rewind'), stop = mv(A, 'stasis'), echoes = mv(A, 'clones');
    const back = surge(rew), halt = surge(stop);
    const spin = back > 0.1 ? -t * 6 : t * 0.6;
    const hover = -14 + Math.sin(t * 1.4) * 2.6;
    ell(ctx, 0, 0, 18, 4, 'rgba(0,0,0,0.25)', null);
    ctx.save(); ctx.translate(0, hover);
    // The robe, long and heavy, gold stars stitched into its hem.
    shape(ctx, vgrad(ctx, -66, 6, shade(robe, 0.35), robe), () => { ctx.moveTo(-9, -64); ctx.quadraticCurveTo(-20, -30, -16, 6); ctx.quadraticCurveTo(0, 10, 16, 6); ctx.quadraticCurveTo(20, -30, 9, -64); });
    for (let i = 0; i < 7; i++) { const x = -13 + i * 4.4; shape(ctx, gold, () => { ctx.moveTo(x, 1); ctx.lineTo(x + 0.6, 2.4); ctx.lineTo(x + 2, 2.6); ctx.lineTo(x + 0.8, 3.4); ctx.lineTo(x + 1.2, 5); ctx.lineTo(x, 4); ctx.lineTo(x - 1.2, 5); ctx.lineTo(x - 0.8, 3.4); ctx.lineTo(x - 2, 2.6); ctx.lineTo(x - 0.6, 2.4); }, null); }
    stroke(ctx, gold, lw() * 1.2, () => { ctx.moveTo(0, -62); ctx.lineTo(0, 6); });
    // The hourglass at its heart: sand running down, or back up while it rewinds.
    const hx = 0, hy = -46;
    glow(ctx, hx, hy, 12 + back * 12, gold, 0.4 + back * 0.4);
    shape(ctx, 'rgba(255,250,230,0.45)', () => { ctx.moveTo(hx - 6, hy - 9); ctx.lineTo(hx + 6, hy - 9); ctx.lineTo(hx + 1, hy); ctx.lineTo(hx + 6, hy + 9); ctx.lineTo(hx - 6, hy + 9); ctx.lineTo(hx - 1, hy); }, shade(gold, -0.4), lw());
    const sand = back > 0.1 ? 1 - ((t * 0.8) % 1) * 0.6 : 0.4 + 0.3 * ((t * 0.1) % 1);
    shape(ctx, gold, () => { ctx.moveTo(hx - 5 * sand, hy + 9 - 8 * sand); ctx.lineTo(hx + 5 * sand, hy + 9 - 8 * sand); ctx.lineTo(hx + 6, hy + 9); ctx.lineTo(hx - 6, hy + 9); }, null);
    shape(ctx, gold, () => { ctx.moveTo(hx - 4 * (1 - sand), hy - 1 - 7 * (1 - sand)); ctx.lineTo(hx + 4 * (1 - sand), hy - 1 - 7 * (1 - sand)); ctx.lineTo(hx + 1, hy); ctx.lineTo(hx - 1, hy); }, null);
    stroke(ctx, gold, lw() * 0.6, () => { ctx.moveTo(hx, hy); ctx.lineTo(hx, hy + 8); });
    for (const [y, w] of [[hy - 10, 8], [hy + 10, 8]]) shape(ctx, vgrad(ctx, y - 1.4, y + 1.4, shade(gold, 0.3), shade(gold, -0.3)), () => { ctx.rect(-w, y - 1.4, w * 2, 2.8); });
    // Arms: one holding a pendulum staff, the other raised to stop time.
    const raise = halt + surge(echoes) * 0.6;
    chain(ctx, [{ x: -8, y: -60 }, { x: -15, y: lerp(-48, -70, raise) }, { x: lerp(-14, -18, raise), y: lerp(-36, -88, raise) }], [2.4, 2, 1.8], robe);
    if (halt > 0.2) { glow(ctx, -18, -90, 12 * halt, '#e07aff', 0.7); for (let k = 1; k <= 2; k++) stroke(ctx, rgba('#e07aff', 0.6 * halt), lw() * 1.2, () => { ctx.arc(-18, -90, 4 + k * 5 * halt, 0, TAU); }); }
    const sw = b.wind ? -b.wind : b.hit;
    chain(ctx, [{ x: 8, y: -60 }, { x: 15, y: -48 }, { x: 14, y: -36 + sw * 4 }], [2.4, 2, 1.8], robe);
    stroke(ctx, shade(gold, -0.4), lw() * 2.4, () => { ctx.moveTo(14, -80); ctx.lineTo(14, 4); });
    stroke(ctx, gold, lw() * 1.1, () => { ctx.moveTo(14, -80); ctx.lineTo(14, 4); });
    const pa = Math.sin(t * (back > 0.1 ? -4 : 2)) * 0.5, px = 14 + Math.sin(pa) * 12, py = -80 + Math.cos(pa) * 12;
    stroke(ctx, gold, lw() * 0.7, () => { ctx.moveTo(14, -80); ctx.lineTo(px, py); });
    ell(ctx, px, py, 2.6, 2.6, rgrad(ctx, px, py, 2.6, '#ffffff', gold));
    ell(ctx, 14, -82, 3, 3, rgrad(ctx, 14, -82, 3, '#ffffff', gold));
    // The head: bald, long, four gold eyes; two clock rings turning round it, backwards as it rewinds.
    ell(ctx, 0, -72, 7, 9, vgrad(ctx, -82, -63, lt, skin));
    stroke(ctx, dk, lw() * 0.6, () => { ctx.moveTo(-4, -79); ctx.quadraticCurveTo(0, -81, 4, -79); });
    for (const [x, y, r] of [[-3, -73, 1.3], [3, -73, 1.3], [-2, -77, 0.8], [2, -77, 0.8]]) { glow(ctx, x, y, r * 2.6, eyeC, 0.6); ell(ctx, x, y, r, r * 1.2, eyeC, null); }
    for (const [tilt, R, sp] of [[0.3, 20, 1], [-0.5, 25, -0.7]]) {
      ctx.save(); ctx.translate(0, -74); ctx.rotate(tilt);
      const was = ctx.globalAlpha; ctx.globalAlpha = was * (0.75 + back * 0.25);
      stroke(ctx, gold, lw() * (1.2 + back), () => { ctx.ellipse(0, 0, R, R * 0.32, 0, 0, TAU); });
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + spin * sp * 0.3; ell(ctx, Math.cos(a) * R, Math.sin(a) * R * 0.32, 0.7, 0.7, '#fff6d8', null); }
      const a = spin * sp; stroke(ctx, '#fff6d8', lw() * 0.9, () => { ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.26); });
      ctx.globalAlpha = was; ctx.restore();
    }
    if (back > 0.2) for (let i = 0; i < 6; i++) { const k = (t * 1.5 + i / 6) % 1; ell(ctx, Math.sin(i * 2.4) * 18, -10 - k * 70, 1, 1, rgba(gold, 0.9 * (1 - k)), null); }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Vortigan the Engineer
  /** A four-armed engineer on four legs of steel, goggles, tools in every hand, a crane on its back. */
  function architect(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, b = blow(A.atk), g = gait(A, 0.6);
    const skin = P.skin, met = P.cloth, plasma = P.trim, eyeC = P.eye, dk = shade(skin, -0.35), lt = shade(skin, 0.3), mdk = shade('#6a7480', -0.4), mlt = '#a8b4c0';
    const build = mv(A, 'build'), grid = mv(A, 'grid'), dome = mv(A, 'dome');
    const busy = surge(build), tab = surge(grid), shield = surge(dome);
    ctx.save(); ctx.translate(0, -g.bob * 1.6);
    // Four legs of steel with pistons.
    for (const [sd, front] of [[-1, false], [1, false], [-1, true], [1, true]]) {
      const ph = (front ? 0.5 : 0) + (sd > 0 ? 0.25 : 0), s = Math.sin((g.W + ph) * TAU), lift = Math.max(0, s) * 5;
      const hip = { x: sd * (front ? 10 : 14), y: front ? -34 : -38 }, knee = { x: sd * (front ? 22 : 28), y: (front ? -40 : -46) - lift * 0.4 }, ft = { x: sd * (front ? 18 + s * 2 : 24 + s * 2), y: -1 - lift };
      chain(ctx, [hip, knee, ft], [3, 2.4, 1.8], front ? '#6a7480' : mdk);
      stroke(ctx, mlt, lw() * 1.4, () => { ctx.moveTo(lerp(hip.x, knee.x, 0.3), lerp(hip.y, knee.y, 0.3) + 2); ctx.lineTo(lerp(knee.x, ft.x, 0.4), lerp(knee.y, ft.y, 0.4)); });
      ell(ctx, knee.x, knee.y, 2.6, 2.6, mlt, undefined, 0, lw() * 0.8);
      shape(ctx, mdk, () => { ctx.moveTo(ft.x - 3, ft.y + 1); ctx.lineTo(ft.x, ft.y - 3); ctx.lineTo(ft.x + 3, ft.y + 1); });
    }
    // The crane on its back, a little drone hanging from it.
    const cs = Math.sin(t * 0.8) * 4;
    stroke(ctx, '#3a4450', lw() * 2.8, () => { ctx.moveTo(6, -60); ctx.lineTo(18, -96); ctx.lineTo(30 + cs, -92); });
    stroke(ctx, '#ffb43a', lw() * 1, () => { ctx.moveTo(6, -60); ctx.lineTo(18, -96); ctx.lineTo(30 + cs, -92); });
    stroke(ctx, '#20262e', lw() * 0.6, () => { ctx.moveTo(30 + cs, -92); ctx.lineTo(30 + cs, -80); });
    ell(ctx, 30 + cs, -77, 3.6, 3, rgrad(ctx, 30 + cs, -77, 3.6, mlt, '#5a6470')); ell(ctx, 30 + cs, -76, 1, 1, plasma, null);
    // The platform it stands on, and its body: stocky, in an apron of tools.
    shape(ctx, vgrad(ctx, -42, -30, mlt, '#4a5460'), () => { ctx.moveTo(-18, -40); ctx.lineTo(18, -40); ctx.lineTo(14, -30); ctx.lineTo(-14, -30); });
    for (let i = 0; i < 5; i++) ell(ctx, -12 + i * 6, -35, 1, 1, i % 2 ? plasma : '#ffb43a', null);
    shape(ctx, vgrad(ctx, -70, -40, lt, skin), () => { ctx.moveTo(-11, -66); ctx.quadraticCurveTo(-14, -50, -10, -40); ctx.lineTo(10, -40); ctx.quadraticCurveTo(14, -50, 11, -66); ctx.quadraticCurveTo(0, -72, -11, -66); });
    shape(ctx, vgrad(ctx, -58, -40, shade(met, 0.3), met), () => { ctx.moveTo(-9, -56); ctx.lineTo(9, -56); ctx.lineTo(8, -41); ctx.lineTo(-8, -41); });
    for (let i = 0; i < 3; i++) shape(ctx, '#2a3038', () => { ctx.rect(-6 + i * 4.4, -54, 2.4, 6); });
    // Four arms: a welder (sparks), a wrench, a holo-tablet (bright for the grid), a drill (spinning as it builds).
    const arms = [[-1, -64, 'tablet'], [1, -64, 'welder'], [-1, -54, 'wrench'], [1, -54, 'drill']];
    for (const [sd, y, tool] of arms) {
      const lift = tool === 'tablet' ? tab : busy * (tool === 'welder' || tool === 'drill' ? 1 : 0.5);
      const swing = tool === 'wrench' ? (b.wind ? -b.wind : b.hit) : 0;
      const hd = { x: sd * (20 + lift * 2), y: y + 12 - lift * 14 + swing * 8 + Math.sin(t * 6 + y) * busy * 2 };
      chain(ctx, [{ x: sd * 10, y }, { x: sd * 17, y: y - 2 }, hd], [2.4, 2, 1.8], skin);
      if (tool === 'tablet') { const was = ctx.globalAlpha; glow(ctx, hd.x, hd.y - 4, 8 + tab * 8, plasma, 0.4 + tab * 0.4); ctx.globalAlpha = was * 0.7; shape(ctx, rgba(plasma, 0.5), () => { ctx.rect(hd.x - 5, hd.y - 9, 10, 7); }, plasma, lw() * 0.6); ctx.globalAlpha = was; for (let k = 0; k < 3; k++) stroke(ctx, '#ffffff', lw() * 0.5, () => { ctx.moveTo(hd.x - 4 + k * 3, hd.y - 8); ctx.lineTo(hd.x - 4 + k * 3, hd.y - 3); }); }
      if (tool === 'welder') { shape(ctx, '#3a4450', () => { ctx.rect(hd.x - 1.4, hd.y, 2.8, 8); }); if (busy > 0.2 || Math.sin(t * 3) > 0.6) { glow(ctx, hd.x, hd.y + 9, 6, '#ffffff', 0.8); sparks(ctx, hd.x, hd.y + 9, 3, t * 2, '#ffd23a'); } }
      if (tool === 'wrench') { stroke(ctx, '#8a94a0', lw() * 2, () => { ctx.moveTo(hd.x, hd.y); ctx.lineTo(hd.x - 3, hd.y + 10); }); ell(ctx, hd.x - 3.4, hd.y + 11, 2.6, 2, '#8a94a0'); }
      if (tool === 'drill') { const r = t * (6 + busy * 30); shape(ctx, '#5a6470', () => { ctx.rect(hd.x - 2.4, hd.y - 1, 4.8, 5); }); shape(ctx, mlt, () => { ctx.moveTo(hd.x - 2, hd.y + 4); ctx.lineTo(hd.x, hd.y + 12); ctx.lineTo(hd.x + 2, hd.y + 4); }); stroke(ctx, '#4a5460', lw() * 0.6, () => { for (let k = 0; k < 3; k++) { const yy = hd.y + 5 + ((r + k * 2.4) % 7); ctx.moveTo(hd.x - 1.6, yy); ctx.lineTo(hd.x + 1.6, yy + 1); } }); }
    }
    // The head: broad, goggles over two big eyes, a jaw of mandibles.
    ell(ctx, 0, -76, 9, 8, vgrad(ctx, -84, -68, lt, skin));
    for (const sd of [-1, 1]) { ell(ctx, sd * 4, -78, 3.8, 3.4, '#20262e'); ell(ctx, sd * 4, -78, 2.8, 2.4, rgrad(ctx, sd * 4, -78, 2.8, shade(eyeC, 0.5), eyeC), null); ell(ctx, sd * 3.2, -79, 0.8, 0.6, '#ffffff', null); }
    stroke(ctx, '#20262e', lw() * 1.6, () => { ctx.moveTo(-9, -78); ctx.lineTo(-7.8, -78); ctx.moveTo(-0.2, -78); ctx.lineTo(0.2, -78); ctx.moveTo(7.8, -78); ctx.lineTo(9, -78); });
    for (const sd of [-1, 1]) chain(ctx, [{ x: sd * 4, y: -71 }, { x: sd * 5.4, y: -67 }, { x: sd * 3, y: -65 + Math.sin(t * 5) * 0.8 }], [1.4, 1.1, 0.7], dk);
    if (shield > 0.2) bubble(ctx, -50, 50 * shield, t, shield, plasma);
    ctx.restore();
  }

  // ------------------------------------------------------------------ Xyl'Kara the Swarm Mother
  /** A queen in glossy black: a long swept crest, an inner jaw, four arms, a swollen egg sac behind, a bladed tail. */
  function mother(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, b = blow(A.atk), g = gait(A, 0.65);
    const shell = P.skin, deep = P.cloth, acid = P.trim, eyeC = P.eye, lt = shade(shell, 0.55), dk = shade(shell, -0.4);
    const lay = mv(A, 'eggs'), spit = mv(A, 'spikes'), lash = mv(A, 'tail'), dig = mv(A, 'burrow');
    const sink = surge(dig) * 30;
    ctx.save(); ctx.translate(0, sink - g.bob * 1.4);
    // The egg sac behind her, swollen, eggs showing through, pulsing as she lays.
    const pulse = 1 + surge(lay) * 0.12 + Math.sin(t * 2) * 0.02;
    ctx.save(); ctx.translate(0, -58); ctx.scale(pulse, pulse);
    glow(ctx, 0, -10, 40, acid, 0.18 + surge(lay) * 0.3);
    shape(ctx, vgrad(ctx, -40, 20, 'rgba(232,238,170,0.85)', 'rgba(150,170,60,0.85)'), () => { ctx.ellipse(0, -10, 32, 28, 0, 0, TAU); }, dk, lw() * 1.2);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 8 + (i % 3) * 7, x = Math.cos(a) * r, y = -12 + Math.sin(a) * r * 0.8; ell(ctx, x, y, 4, 5, rgba('#f4f0c8', 0.8), rgba('#5a6020', 0.6), 0, lw() * 0.6); ell(ctx, x - 1, y - 1.6, 1, 1.2, 'rgba(255,255,255,0.6)', null); }
    stroke(ctx, rgba('#5a6020', 0.6), lw() * 0.8, () => { ctx.moveTo(-28, -4); ctx.quadraticCurveTo(-10, 8, 0, -2); ctx.quadraticCurveTo(10, 10, 28, -6); ctx.moveTo(-20, -28); ctx.quadraticCurveTo(0, -18, 20, -30); });
    ctx.restore();
    // The tail with its blade, whipping round on a lash.
    const tl = surge(lash), tw = Math.sin(t * 1.6) * 6 + tl * 30;
    chain(ctx, [{ x: 4, y: -30 }, { x: 16 + tw * 0.3, y: -20 }, { x: 26 + tw * 0.6, y: -12 }, { x: 34 + tw, y: -8 }, { x: 40 + tw * 1.2, y: -6 }], [5, 4, 3, 2, 1.2], dk);
    for (let i = 1; i < 4; i++) ell(ctx, lerp(4, 40 + tw * 1.2, i / 4), lerp(-30, -6, i / 4) - 3, 1.4, 2, lt, null);
    shape(ctx, '#d8d8e0', () => { ctx.moveTo(38 + tw * 1.2, -8); ctx.lineTo(50 + tw * 1.3, -4); ctx.lineTo(38 + tw * 1.2, -3); }, dk);
    // Legs: bent back, ridged, ending in hooked toes.
    for (const sd of [-1, 1]) {
      const lift = Math.max(0, sd * g.s) * 5;
      chain(ctx, [{ x: sd * 9, y: -36 }, { x: sd * 17, y: -24 - lift * 0.4 }, { x: sd * 13, y: -12 - lift * 0.6 }, { x: sd * 15 + sd * g.s * 2, y: -1.4 - lift }], [5.6, 4.4, 3.4, 2.6], shell);
      for (let k = 0; k < 3; k++) ell(ctx, sd * (12 + k * 2), -30 + k * 6 - lift * 0.4, 1.4, 1, lt, null);
    }
    // The body: ribbed, spines down the back.
    for (let i = 0; i < 6; i++) { const x = -12 + i * 4.8; shape(ctx, dk, () => { ctx.moveTo(x - 1.6, -66); ctx.lineTo(x + (x < 0 ? -4 : 4), -84 - Math.abs(Math.sin(i)) * 6); ctx.lineTo(x + 1.6, -66); }); }
    shape(ctx, vgrad(ctx, -72, -30, shade(shell, 0.25), shell), () => { ctx.moveTo(-12, -70); ctx.quadraticCurveTo(-16, -50, -9, -32); ctx.lineTo(9, -32); ctx.quadraticCurveTo(16, -50, 12, -70); ctx.quadraticCurveTo(0, -76, -12, -70); });
    for (let i = 0; i < 6; i++) stroke(ctx, lt, lw() * 0.7, () => { ctx.moveTo(-9, -64 + i * 5); ctx.quadraticCurveTo(0, -61 + i * 5, 9, -64 + i * 5); });
    // Four arms: two great clawed ones, two small ones folded at the chest.
    const sw = b.wind ? -b.wind : b.hit;
    for (const sd of [-1, 1]) {
      const raise = sd > 0 ? Math.max(0, sw) : surge(spit) * 0.5;
      const hd = { x: sd * 22, y: lerp(-44, -80, raise) + (sd > 0 && b.p >= 0 ? b.hit * 20 : 0) };
      chain(ctx, [{ x: sd * 11, y: -68 }, { x: sd * 22, y: -60 }, hd], [3.6, 3, 2.4], shell);
      for (let k = -1; k <= 1; k++) chain(ctx, [hd, { x: hd.x + k * 3, y: hd.y + 6 }, { x: hd.x + k * 4 + sd * 2, y: hd.y + 10 }], [1.4, 1, 0.4], dk);
      chain(ctx, [{ x: sd * 7, y: -58 }, { x: sd * 10, y: -52 }, { x: sd * 5, y: -50 }], [1.6, 1.3, 1], shell);
    }
    // The head: a long crest swept back over the sac, glossy; jaws, an inner jaw that shoots out; acid drool.
    const jaw = 0.3 + surge(spit) * 0.7 + b.hit * 0.5;
    shape(ctx, vgrad(ctx, -110, -70, lt, shell), () => { ctx.moveTo(-8, -74); ctx.quadraticCurveTo(-12, -92, -4, -104); ctx.quadraticCurveTo(4, -116, 14, -118); ctx.quadraticCurveTo(10, -104, 10, -92); ctx.quadraticCurveTo(9, -80, 8, -74); ctx.quadraticCurveTo(0, -70, -8, -74); });
    stroke(ctx, 'rgba(255,255,255,0.45)', lw() * 1.2, () => { ctx.moveTo(-6, -80); ctx.quadraticCurveTo(-8, -94, 0, -104); });
    for (let i = 0; i < 4; i++) stroke(ctx, dk, lw() * 0.7, () => { ctx.moveTo(-6 + i * 3, -96 + i * 2); ctx.lineTo(2 + i * 3, -100 - i * 2); });
    shape(ctx, '#1a0a10', () => { ctx.moveTo(-5, -76); ctx.lineTo(5, -76); ctx.lineTo(3, -70 + jaw * 4); ctx.lineTo(-3, -70 + jaw * 4); });
    for (let k = 0; k < 5; k++) shape(ctx, '#f4f0e0', () => { ctx.moveTo(-4 + k * 2, -76); ctx.lineTo(-3.4 + k * 2, -73.4); ctx.lineTo(-2.8 + k * 2, -76); }, null);
    if (jaw > 0.5) { ell(ctx, 0, -70 + jaw * 6, 2, 2.4, '#3a1a20'); for (let k = -1; k <= 1; k++) shape(ctx, '#f4f0e0', () => { ctx.moveTo(k * 1.2 - 0.4, -68 + jaw * 6); ctx.lineTo(k * 1.2, -66 + jaw * 6); ctx.lineTo(k * 1.2 + 0.4, -68 + jaw * 6); }, null); }
    for (const sd of [-1, 1]) { glow(ctx, sd * 4, -82, 3, eyeC, 0.5); shape(ctx, eyeC, () => { ctx.moveTo(sd * 2, -82.6); ctx.lineTo(sd * 6.6, -84); ctx.lineTo(sd * 5.6, -81); }, null); }
    const k = (t * 0.9) % 1; ctx.globalAlpha = 0.9 * (1 - k); ell(ctx, 2, -66 + k * 10, 0.9, 1.4 + k, acid, null); ctx.globalAlpha = 1;
    ctx.restore();
  }

  // ------------------------------------------------------------------ Xal'thar the Hunter
  /** A masked hunter: tendrils from its head, a plasma cannon on its shoulder, blades on its wrists. */
  function hunter(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, b = blow(A.atk), g = gait(A, 0.8);
    const skin = P.skin, mesh = P.cloth, red = P.trim, eyeC = P.eye, dk = shade(skin, -0.4), lt = shade(skin, 0.25), metal = '#8a8a7a', mdk = '#4a4a3e';
    const shot = mv(A, 'mark'), pounce = mv(A, 'leap'), nets = mv(A, 'meteor');
    const aim = surge(shot);
    ctx.save(); ctx.translate(0, -g.bob * 2);
    // Legs: long, muscled, mesh over the skin, armoured shins, clawed feet.
    for (const sd of [-1, 1]) {
      const lift = Math.max(0, sd * g.s) * 6 + surge(pounce) * 4;
      chain(ctx, [{ x: sd * 6, y: -42 }, { x: sd * 9, y: -24 - lift * 0.4 }, { x: sd * 7 + sd * g.s * 2.4, y: -2 - lift }], [5, 4, 3.4], skin);
      shape(ctx, vgrad(ctx, -24 - lift, -6 - lift, metal, mdk), () => { ctx.moveTo(sd * 9 - 4, -22 - lift * 0.4); ctx.lineTo(sd * 9 + 4, -22 - lift * 0.4); ctx.lineTo(sd * 8 + 3, -7 - lift); ctx.lineTo(sd * 8 - 3, -7 - lift); });
      for (let k = -1; k <= 1; k++) shape(ctx, '#e8e0c8', () => { ctx.moveTo(sd * 7 + k * 2.4 - 0.8, -1 - lift); ctx.lineTo(sd * 7 + k * 2.6, 2 - lift); ctx.lineTo(sd * 7 + k * 2.4 + 0.8, -1 - lift); }, null);
    }
    // A loincloth and a belt of trophies.
    shape(ctx, shade(mesh, 0.15), () => { ctx.moveTo(-8, -44); ctx.lineTo(8, -44); ctx.lineTo(5, -30); ctx.lineTo(0, -33); ctx.lineTo(-5, -30); });
    for (let i = 0; i < 4; i++) { const x = -9 + i * 6; stroke(ctx, mdk, lw() * 0.5, () => { ctx.moveTo(x, -44); ctx.lineTo(x, -40); }); ell(ctx, x, -38.6, 1.6, 1.8, '#e8e0c8'); ell(ctx, x - 0.5, -39, 0.4, 0.4, '#1a1a14', null); ell(ctx, x + 0.5, -39, 0.4, 0.4, '#1a1a14', null); }
    // The body: a broad chest in mesh, a plate over the heart.
    shape(ctx, vgrad(ctx, -82, -42, lt, skin), () => { ctx.moveTo(-16, -78); ctx.quadraticCurveTo(-18, -58, -9, -42); ctx.lineTo(9, -42); ctx.quadraticCurveTo(18, -58, 16, -78); ctx.quadraticCurveTo(0, -84, -16, -78); });
    const was0 = ctx.globalAlpha; ctx.globalAlpha = was0 * 0.5; stroke(ctx, mesh, lw() * 0.6, () => { for (let i = -3; i <= 3; i++) { ctx.moveTo(-15 + i * 5, -78); ctx.lineTo(-5 + i * 5, -44); ctx.moveTo(15 + i * 5, -78); ctx.lineTo(5 + i * 5, -44); } }); ctx.globalAlpha = was0;
    shape(ctx, vgrad(ctx, -74, -60, metal, mdk), () => { ctx.moveTo(-10, -74); ctx.lineTo(10, -74); ctx.lineTo(8, -60); ctx.lineTo(-8, -60); });
    // Arms: wrist blades out on a blow, the left hand throwing a net.
    const sw = b.wind ? -b.wind : b.hit, throwK = surge(nets);
    for (const sd of [-1, 1]) {
      const hd = sd > 0 ? { x: 20 + sw * 2, y: -46 - b.wind * 16 + b.hit * 14 } : { x: lerp(-20, -18, throwK), y: lerp(-46, -82, throwK) };
      chain(ctx, [{ x: sd * 16, y: -76 }, { x: sd * 22, y: -62 }, hd], [4, 3.4, 3], skin);
      shape(ctx, vgrad(ctx, hd.y - 6, hd.y + 2, metal, mdk), () => { ctx.rect(hd.x - 3, hd.y - 7, 6, 6); });
      if (sd > 0) { const out = 6 + Math.max(0, sw) * 8; for (const dx of [-1.4, 1.4]) shape(ctx, '#d8d8e0', () => { ctx.moveTo(hd.x + dx - 0.6, hd.y); ctx.lineTo(hd.x + dx * 1.6, hd.y + out); ctx.lineTo(hd.x + dx + 0.6, hd.y); }, mdk, lw() * 0.6); }
      else if (throwK > 0.3) { const was = ctx.globalAlpha; ctx.globalAlpha = was * throwK; stroke(ctx, '#d8d8c8', lw() * 0.6, () => { for (let i = 0; i < 5; i++) { ctx.moveTo(hd.x - 6 + i * 3, hd.y - 6); ctx.lineTo(hd.x - 6 + i * 3, hd.y - 16); ctx.moveTo(hd.x - 6, hd.y - 6 - i * 2.5); ctx.lineTo(hd.x + 6, hd.y - 6 - i * 2.5); } }); ctx.globalAlpha = was; }
    }
    // The plasma cannon on its left shoulder, swinging round to aim; charging blue then red.
    const ca = -Math.PI / 2 + 0.6 + aim * 1.6;
    ctx.save(); ctx.translate(-14, -82); ctx.rotate(ca);
    shape(ctx, vgrad(ctx, -4, 4, metal, mdk), () => { ctx.rect(-2, -4, 16, 8); }, undefined, lw());
    shape(ctx, mdk, () => { ctx.rect(12, -2.4, 6, 4.8); });
    glow(ctx, 18, 0, 4 + aim * 10, aim > 0.6 ? red : '#7ad8ff', 0.5 + aim * 0.4);
    ctx.restore();
    // The head: tendrils hanging behind, a metal mask, a triangle of red laser when it marks its prey.
    for (let i = 0; i < 8; i++) { const x0 = -8 + i * 2.3, sway = Math.sin(t * 1.8 + i) * 1.6; chain(ctx, [{ x: x0, y: -96 }, { x: x0 * 1.3 + sway * 0.5, y: -86 }, { x: x0 * 1.5 + sway, y: -74 }], [1.6, 1.4, 1], dk); ell(ctx, x0 * 1.5 + sway, -74, 1.2, 1.2, metal, null); }
    ell(ctx, 0, -92, 8, 9, vgrad(ctx, -101, -83, lt, skin));
    shape(ctx, vgrad(ctx, -100, -82, '#b8b8a8', metal), () => { ctx.moveTo(-7, -98); ctx.quadraticCurveTo(0, -101, 7, -98); ctx.lineTo(6, -86); ctx.lineTo(0, -82); ctx.lineTo(-6, -86); });
    stroke(ctx, mdk, lw() * 0.8, () => { ctx.moveTo(0, -100); ctx.lineTo(0, -83); ctx.moveTo(-6, -92); ctx.lineTo(6, -92); });
    for (const sd of [-1, 1]) { shape(ctx, '#1a1a14', () => { ctx.moveTo(sd * 1.4, -95); ctx.lineTo(sd * 6, -95.6); ctx.lineTo(sd * 5, -93); ctx.lineTo(sd * 1.4, -93.4); }, null); glow(ctx, sd * 3.6, -94.4, 2.4, eyeC, 0.5); }
    if (aim > 0.2) for (const [dx, dy] of [[-1.6, -88], [1.6, -88], [0, -91]]) { glow(ctx, dx, dy, 2.6, red, 0.8); ell(ctx, dx, dy, 0.6, 0.6, '#ffffff', null); }
    ctx.restore();
  }

  // ------------------------------------------------------------------ The Titan Walker
  /** A war machine on four legs: an armoured hull, a cockpit with Zorvax inside, missile pods, a laser under its chin. */
  function walker(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, b = blow(A.atk), g = gait(A, 0.4);
    const hull = P.skin, dkH = shade(hull, -0.45), ltH = shade(hull, 0.3), plasma = P.trim, warn = P.eye;
    const barrage = mv(A, 'meteor'), laser = mv(A, 'sweep'), stomp = mv(A, 'steps');
    const broken = (m.phase || 0) >= 2;
    ctx.save(); ctx.translate(0, -g.bob * 2);
    // Four legs: thick, jointed, with pistons and big round feet; the back pair first.
    for (const [sd, front] of [[-1, false], [1, false], [-1, true], [1, true]]) {
      const ph = (front ? 0.5 : 0) + (sd > 0 ? 0.25 : 0), s = Math.sin((g.W + ph) * TAU), lift = Math.max(0, s) * 8;
      const hip = { x: sd * (front ? 22 : 30), y: front ? -50 : -58 }, knee = { x: sd * (front ? 40 : 50), y: (front ? -60 : -68) - lift * 0.4 }, ft = { x: sd * (front ? 34 + s * 3 : 44 + s * 3), y: -3 - lift };
      chain(ctx, [hip, knee, ft], [6.4, 5.4, 4.4], front ? hull : dkH);
      stroke(ctx, '#c8ccd0', lw() * 2, () => { ctx.moveTo(lerp(hip.x, knee.x, 0.25), lerp(hip.y, knee.y, 0.25) + 4); ctx.lineTo(lerp(knee.x, ft.x, 0.45), lerp(knee.y, ft.y, 0.45)); });
      ell(ctx, knee.x, knee.y, 5, 5, vgrad(ctx, knee.y - 5, knee.y + 5, ltH, dkH));
      ell(ctx, ft.x, ft.y, 9, 4, vgrad(ctx, ft.y - 4, ft.y + 4, ltH, dkH));
    }
    // The hull: a great armoured box with plates and rivets, warning lights, vents.
    shape(ctx, vgrad(ctx, -104, -44, ltH, hull), () => { ctx.moveTo(-34, -96); ctx.lineTo(34, -96); ctx.lineTo(40, -62); ctx.lineTo(30, -44); ctx.lineTo(-30, -44); ctx.lineTo(-40, -62); });
    stroke(ctx, dkH, lw() * 1.4, () => { ctx.moveTo(-38, -68); ctx.lineTo(38, -68); ctx.moveTo(-16, -96); ctx.lineTo(-18, -44); ctx.moveTo(16, -96); ctx.lineTo(18, -44); });
    for (const [x, y] of [[-30, -90], [30, -90], [-34, -64], [34, -64], [-24, -50], [24, -50]]) ell(ctx, x, y, 1.4, 1.4, dkH, null);
    for (let i = 0; i < 4; i++) { const on = Math.sin(t * 4 + i * 1.6) > 0; ell(ctx, -27 + i * 18, -54, 1.6, 1.6, on ? warn : shade(warn, -0.6), null); if (on) glow(ctx, -27 + i * 18, -54, 4, warn, 0.5); }
    // Missile pods on its back: lids open as it fires, warheads showing.
    const open = surge(barrage);
    for (const sd of [-1, 1]) {
      const px = sd * 22, py = -104;
      shape(ctx, vgrad(ctx, py - 8, py + 8, ltH, dkH), () => { ctx.rect(px - 11, py - 8, 22, 16); });
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const cx = px - 7 + i * 7, cy = py - 4 + j * 7; ell(ctx, cx, cy, 2.4, 2.4, '#1a1e24'); if (open > 0.2) { ell(ctx, cx, cy - open * 2, 1.8, 1.8, '#d8dce0', null); ell(ctx, cx, cy - open * 2 - 1, 0.8, 0.8, '#ff5a3a', null); } }
      shape(ctx, vgrad(ctx, py - 12, py - 8, ltH, hull), () => { ctx.save(); ctx.translate(px - 11, py - 8); ctx.rotate(-open * 1.2 * sd); ctx.rect(sd > 0 ? 0 : 0, -3, 22, 3); ctx.restore(); });
    }
    // The cockpit dome at the front, Zorvax inside; cracked and empty once he has climbed out.
    const cy = -82;
    if (!broken) {
      ell(ctx, 0, cy, 14, 11, 'rgba(160,230,255,0.35)', dkH, 0, lw() * 1.2);
      ell(ctx, 0, cy + 2, 5, 6, '#a8b0bc', null); for (const sd of [-1, 1]) ell(ctx, sd * 2, cy + 1, 1.6, 1, '#05060a', null);
      shape(ctx, 'rgba(255,255,255,0.35)', () => { ctx.ellipse(-5, cy - 4, 5, 3, -0.5, 0, TAU); }, null);
    } else {
      ell(ctx, 0, cy, 14, 11, 'rgba(40,50,60,0.6)', dkH, 0, lw() * 1.2);
      stroke(ctx, '#d8f0ff', lw() * 0.9, () => { ctx.moveTo(-10, cy - 4); ctx.lineTo(-3, cy); ctx.lineTo(-6, cy + 6); ctx.moveTo(-3, cy); ctx.lineTo(4, cy - 3); ctx.lineTo(9, cy + 2); ctx.moveTo(4, cy - 3); ctx.lineTo(2, cy - 9); });
      sparks(ctx, 0, cy, 10, t, '#ff8a5a'); steam(ctx, 6, cy - 10, t, '#8a8a9a', 3);
    }
    // The laser cannon under its chin: glowing as it sweeps.
    const las = surge(laser) + (laser.act ? 1 : 0);
    shape(ctx, vgrad(ctx, -46, -30, ltH, dkH), () => { ctx.rect(-6, -48, 12, 10); });
    shape(ctx, '#20262e', () => { ctx.rect(-2.6, -40, 5.2, 12); });
    glow(ctx, 0, -27, 6 + las * 12, plasma, 0.4 + las * 0.4);
    ell(ctx, 0, -27, 2.4, 2.4, rgrad(ctx, 0, -27, 2.4, '#ffffff', plasma), null);
    // Shield generators lit while it is hardened.
    if (m.hardened) bubble(ctx, -60, 62, t, 1, plasma);
    if (surge(stomp) > 0.5) glow(ctx, 0, 0, 40, '#a89880', 0.2);
    ctx.restore();
  }

  // ------------------------------------------------------------------ The Overmind
  /** A brain the size of a moon in a shell of crystal, ringed with eyes, tendrils hanging, satellites circling. */
  function overmind(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, b = blow(A.atk), ph = m.phase || 0;
    const brain = P.skin, deep = P.cloth, psy = P.trim, eyeC = P.eye;
    const tint = ['#e07aff', '#ff5a8a', '#ffe08a', '#7af0ff'][Math.min(3, ph)];
    const dom = mv(A, 'mindcontrol'), wave = mv(A, 'shockwave'), storm = mv(A, 'meteor'), lit = mv(A, 'chain');
    const flare = Math.max(surge(dom), surge(wave) * 0.8, surge(storm) * 0.6, surge(lit) * 0.6) + b.hit * 0.3;
    const hover = -30 + Math.sin(t * 1.1) * 4;
    ell(ctx, 0, 0, 26, 6, 'rgba(0,0,0,0.3)', null);
    ctx.save(); ctx.translate(0, hover);
    glow(ctx, 0, -50, 70 + flare * 20, tint, 0.18 + flare * 0.2);
    // Satellites on two tilted rings, the far side first.
    const sats = (front) => { for (const [tilt, R, sp, n] of [[0.25, 52, 0.5, 6], [-0.4, 60, -0.35, 5]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU + t * sp, x = Math.cos(a) * R, y = -50 + Math.sin(a) * R * Math.sin(Math.abs(tilt) + 0.15) + Math.cos(a) * R * tilt * 0.4; if ((Math.sin(a) > 0) !== front) continue; ell(ctx, x, y, 3.4, 3.4, rgrad(ctx, x, y, 3.4, '#e8e8f4', '#5a5a7a')); ell(ctx, x, y, 1.2, 1.2, tint, null); glow(ctx, x, y, 5, tint, 0.4); } };
    sats(false);
    // Tendrils hanging beneath, swaying, glowing at the tips.
    for (let i = 0; i < 9; i++) { const x0 = -24 + i * 6, sw = Math.sin(t * 1.6 + i * 0.9) * 6; chain(ctx, [{ x: x0, y: -22 }, { x: x0 * 1.1 + sw * 0.4, y: -6 }, { x: x0 * 1.15 + sw, y: 10 }, { x: x0 * 1.1 + sw * 1.3, y: 22 }], [3.4, 2.6, 1.8, 0.8], shade(brain, -0.35)); glow(ctx, x0 * 1.1 + sw * 1.3, 22, 4, tint, 0.6); }
    // The collar ringed with eyes, beneath the brain.
    shape(ctx, vgrad(ctx, -34, -14, shade(deep, 0.3), deep), () => { ctx.ellipse(0, -24, 40, 12, 0, 0, TAU); });
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.1 + (0.8 * i) / 8), x = Math.cos(a) * 34, y = -24 + Math.sin(a) * 9; const blink = Math.sin(t * 1.3 + i * 2.1) > 0.96 ? 0.2 : 1; ell(ctx, x, y, 3.6, 2.4 * blink, '#f4eee0', undefined, 0, lw() * 0.7); if (blink > 0.5) { ell(ctx, x, y + 0.2, 1.6, 1.6, eyeC, null); ell(ctx, x, y + 0.2, 0.6, 1.2, '#100810', null); } }
    // The brain: folded and glowing, neural sparks running over it.
    shape(ctx, rgrad(ctx, 0, -58, 44, shade(brain, 0.35), shade(brain, -0.2)), () => { ctx.ellipse(0, -56, 42, 34, 0, 0, TAU); });
    stroke(ctx, shade(brain, -0.45), lw() * 1.2, () => {
      ctx.moveTo(0, -90); ctx.lineTo(0, -24);
      for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) { const y = -82 + i * 12; ctx.moveTo(sd * 4, y); ctx.bezierCurveTo(sd * 14, y - 6, sd * 20, y + 6, sd * 30, y - 2 + Math.sin(i) * 3); ctx.moveTo(sd * 10, y + 6); ctx.quadraticCurveTo(sd * 18, y + 10, sd * 26, y + 6); }
    });
    for (let i = 0; i < 6; i++) { const k = (t * 0.7 + i / 6) % 1, sd = i % 2 ? 1 : -1; ell(ctx, sd * (6 + k * 28), -84 + i * 10 + Math.sin(k * 6) * 3, 1.2, 1.2, rgba('#ffffff', 0.9 * Math.sin(k * Math.PI)), null); }
    // The crystal shell over it all: a faceted dome, catching light, blazing as it reaches into minds.
    const was = ctx.globalAlpha;
    ctx.globalAlpha = was * (0.28 + flare * 0.2);
    shape(ctx, vgrad(ctx, -100, -20, 'rgba(255,255,255,0.8)', rgba(tint, 0.3)), () => { ctx.ellipse(0, -56, 50, 42, 0, Math.PI, 0); ctx.lineTo(50, -40); ctx.quadraticCurveTo(0, -18, -50, -40); }, null);
    ctx.globalAlpha = was * 0.6;
    stroke(ctx, '#ffffff', lw() * 0.8, () => { for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; ctx.moveTo(0, -98); ctx.lineTo(Math.cos(a) * 50, -56 + Math.sin(a) * 42); } ctx.moveTo(-50, -56); ctx.quadraticCurveTo(0, -84, 50, -56); });
    ctx.globalAlpha = was;
    stroke(ctx, 'rgba(255,255,255,0.7)', lw() * 2, () => { ctx.arc(0, -56, 44, Math.PI * 1.15, Math.PI * 1.4); });
    if (flare > 0.2) for (let k = 1; k <= 3; k++) { ctx.globalAlpha = was * flare * (0.6 - k * 0.15); stroke(ctx, tint, lw() * 2, () => { ctx.ellipse(0, -56, 50 + k * 10 * flare, 42 + k * 8 * flare, 0, 0, TAU); }); }
    ctx.globalAlpha = was;
    sats(true);
    ctx.restore();
  }

  Object.assign(MUTANT_ART.ARTS, {
    commander: wrap(commander, -50, 46), weaver_queen: wrap(weaverQueen, -56, 46), brute: wrap(brute, -56, 56), seer: wrap(seer, -52, 44),
    architect: wrap(architect, -52, 52), mother: wrap(mother, -60, 58), hunter: wrap(hunter, -52, 48), walker: wrap(walker, -60, 64), overmind: wrap(overmind, -80, 70),
  });
  Object.assign(MUTANT_ART.FIT, { commander: 0.9, weaver_queen: 0.92, brute: 0.82, seer: 0.94, architect: 0.86, mother: 0.76, hunter: 0.88, walker: 0.64, overmind: 0.58 });
  Object.assign(MUTANT_ART.SHADOW, { weaver_queen: 0.01, seer: 0.01, overmind: 0.01, commander: 18 });
})();
