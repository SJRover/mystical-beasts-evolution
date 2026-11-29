/**
 * Merge Beasts 1.6: World 9's aliens, drawn (xeno.js has their numbers and ways; xeno_bosses_art.js
 * draws the bosses).
 *
 * The same way as Worlds 7 and 8 (mutants_art.js, whose drawing tools these use): from shapes,
 * facing down the field towards your coin pile, feet at (0, 0), the smaller aliens about 40 units
 * tall; every limb one joined shape, outlines first; posed every frame by walking, their blows and
 * their ways (pose.mut: a mirror up, a bubble, a drone's link, an aim, a repulsor's blast, the
 * element a drone has learned, a barrier dome, shorted out).
 */
const XENO_ART = (() => {
  if (typeof MUTANT_ART === 'undefined') return null;
  const H = MUTANT_ART.H;
  const { shape, ell, stroke, vgrad, rgrad, chain, glow, eye, gait, blow, shade, rgba, lerp, ease, clamp } = H;
  const TAU = Math.PI * 2;
  const lw = () => H.LW;
  const EL_COL = { FIRE: '#ff7a2a', WATER: '#4ab8ff', EARTH: '#8ad04a', WIND: '#c8f0ff', LIGHT: '#ffe27a', VOID: '#9a5aff', COSMIC: '#ff7ad8', DEITY: '#ffffff' };
  /** A move of a boss's under way: { on, wind (0 to 1), act, k }. */
  const mv = (A, kind) => { const m = A.m || {}; if (m.move !== kind) return { on: false, wind: 0, act: 0, k: 0 }; return { on: true, wind: m.stage === 'wind' ? ease(m.k) : 1, act: m.stage === 'act' ? m.k : 0, k: m.k }; };
  const surge = (x) => (x.on ? (x.act ? 1 - Math.min(1, x.act * 2.5) : x.wind) : 0);

  /** A hexagon (for hard light, domes and pads). */
  function hex(ctx, x, y, r, rot = 0) { for (let i = 0; i <= 6; i++) { const a = rot + (i / 6) * TAU; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } }
  /** A bubble of force round something (a Barrier Warden's own, or a dome cast over it): hexagons of light, a sheen. */
  function bubble(ctx, cy, R, t, k = 1, col = '#9af0ff') {
    const was = ctx.globalAlpha;
    glow(ctx, 0, cy, R * 1.25, col, 0.22 * k);
    ctx.globalAlpha = was * (0.16 + 0.06 * Math.sin(t * 3)) * k;
    ell(ctx, 0, cy, R, R * 1.02, col, null);
    ctx.globalAlpha = was * 0.5 * k;
    stroke(ctx, col, lw() * 0.6, () => { for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + t * 0.4, rr = R * 0.62; hex(ctx, Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.9, R * 0.2, 0.5); } hex(ctx, 0, cy, R * 0.2, 0.5); });
    ctx.globalAlpha = was * 0.9 * k;
    stroke(ctx, rgba('#ffffff', 0.8), lw() * 1.1, () => { ctx.ellipse(0, cy, R, R * 1.02, 0, 0, TAU); });
    ctx.globalAlpha = was * 0.55 * k;
    stroke(ctx, '#ffffff', lw() * 1.6, () => { ctx.arc(0, cy, R * 0.8, Math.PI * 1.1, Math.PI * 1.45); });
    ctx.globalAlpha = was;
  }
  /** Sparks: a shorted-out machine, a broken generator. */
  function sparks(ctx, x, y, r, t, col = '#fff27a') {
    for (let i = 0; i < 3; i++) {
      const k = (t * 3 + i / 3) % 1; if (k > 0.5) continue;
      const a = i * 2.1 + Math.floor(t * 6) * 0.7, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.7;
      stroke(ctx, col, lw() * 0.9, () => { ctx.moveTo(px, py); ctx.lineTo(px + 2, py - 2.5); ctx.lineTo(px + 0.5, py - 3); ctx.lineTo(px + 3, py - 6); });
    }
  }
  /** Drawn after any alien: a barrier dome cast over it, sparks if shorted out. */
  function overlays(ctx, A, cy, R) {
    const m = A.m || {};
    if (m.dome > 0) bubble(ctx, cy, R, A.t, 0.6 + 0.4 * m.dome, '#9af0ff');
    if (m.exposed) sparks(ctx, 0, cy, R * 0.6, A.t);
    // (The Overmind's prismatic shield: a ring in three parts, each lit by an element that has struck it.)
    if (m.prism) {
      glow(ctx, 0, cy, R * 1.3, '#ffffff', 0.25);
      for (let k = 0; k < 3; k++) { const el = m.prism[k], a0 = -Math.PI / 2 + (k * Math.PI * 2) / 3 + A.t * 0.4; stroke(ctx, el ? EL_COL[el] || '#ffffff' : 'rgba(255,255,255,0.35)', lw() * (el ? 3 : 1.6), () => { ctx.arc(0, cy, R * 1.05, a0 + 0.08, a0 + (Math.PI * 2) / 3 - 0.08); }); }
    }
  }
  const wrap = (fn, cy, R) => (ctx, P, look, A) => { fn(ctx, P, look, A); overlays(ctx, A, cy, R); };

  // ------------------------------------------------------------------ Skitterling
  /** A sprinter on four bent legs, its body leaning far forward, a visor for a face, a tail spike. */
  function skitter(ctx, P, look, A) {
    const t = A.t, g = gait(A, 1.9), b = blow(A.atk);
    const skin = P.skin, dk = shade(skin, -0.35), lt = shade(skin, 0.3), vis = P.eye;
    const bob = g.bob * 1.4;
    ctx.save(); ctx.translate(0, -bob);
    // Four legs, bent backwards like a bird's, the back pair first.
    for (const [hx, hy, ph, back] of [[-6, -15, 0.5, true], [6, -15, 0, true], [-7, -17, 0, false], [7, -17, 0.5, false]]) {
      const s = Math.sin((g.W + ph) * TAU), lift = Math.max(0, s) * 3.4, sd = Math.sign(hx);
      const knee = { x: hx + sd * 3, y: hy + 5 - lift * 0.4 }, hock = { x: hx + sd * 1.2 + s * 1.4, y: hy + 9 - lift * 0.3 }, foot = { x: hx + sd * 2.2 + s * 2.6, y: -0.8 - lift };
      chain(ctx, [{ x: hx, y: hy }, knee, hock, foot], [2.2, 1.6, 1.2, 0.8], back ? dk : skin);
      shape(ctx, '#e8fff8', () => { ctx.moveTo(foot.x - 1.2, foot.y); ctx.lineTo(foot.x + sd * 2.4, foot.y + 1); ctx.lineTo(foot.x + 1.2, foot.y - 0.6); }, null);
    }
    // The tail: a whip ending in a spike, swaying.
    const sw = Math.sin(t * 6) * 2.4;
    chain(ctx, [{ x: 0, y: -20 }, { x: sw * 0.5, y: -27 }, { x: sw, y: -33 }, { x: sw * 1.4, y: -37 }], [2.4, 1.8, 1.2, 0.6], dk);
    shape(ctx, P.trim, () => { ctx.moveTo(sw * 1.4 - 1.4, -36); ctx.lineTo(sw * 1.4, -42); ctx.lineTo(sw * 1.4 + 1.4, -36); });
    // The body: a sleek teardrop leaning forward (down the field), plates down its back.
    shape(ctx, vgrad(ctx, -26, -10, lt, skin), () => { ctx.moveTo(0, -27); ctx.bezierCurveTo(8, -26, 9, -16, 5, -11); ctx.quadraticCurveTo(0, -8, -5, -11); ctx.bezierCurveTo(-9, -16, -8, -26, 0, -27); });
    for (let i = 0; i < 4; i++) ell(ctx, 0, -24 + i * 3.4, 3.6 - i * 0.4, 1.4, dk, undefined, 0, lw() * 0.6);
    // Two thin forearms with hooked claws, snatching forward on a blow.
    const reach = b.wind ? -b.wind * 2 : b.hit * 4;
    for (const sd of [-1, 1]) {
      chain(ctx, [{ x: sd * 4.6, y: -15 }, { x: sd * 7, y: -11 + reach * 0.4 }, { x: sd * 5.4, y: -6 + reach }], [1.3, 1, 0.8], skin);
      shape(ctx, '#e8fff8', () => { ctx.moveTo(sd * 5.4 - 0.8, -6 + reach); ctx.quadraticCurveTo(sd * 3.6, -3 + reach, sd * 3, -4 + reach); ctx.lineTo(sd * 5.6, -5.4 + reach); }, null);
    }
    // The head: low and long, a glowing visor slit for a face.
    ell(ctx, 0, -9, 4.6, 3.6, vgrad(ctx, -12, -6, lt, skin));
    glow(ctx, 0, -8.6, 6, vis, 0.6);
    shape(ctx, vis, () => { ctx.moveTo(-3.6, -9.4); ctx.quadraticCurveTo(0, -7.4, 3.6, -9.4); ctx.lineTo(3, -8); ctx.quadraticCurveTo(0, -6.6, -3, -8); }, null);
    ctx.restore();
  }

  // ------------------------------------------------------------------ Grey Swarmling
  /** A little grey alien: a huge head, huge black eyes, a thin body, chattering. */
  function greyling(ctx, P, look, A) {
    const t = A.t, g = gait(A, 1.5), b = blow(A.atk), seed = A.seed || 0;
    const skin = P.skin, dk = shade(skin, -0.25), lt = shade(skin, 0.25);
    ctx.save(); ctx.translate(0, -g.bob * 1.2);
    for (const sd of [-1, 1]) {
      const lift = Math.max(0, sd * g.s) * 2.6;
      chain(ctx, [{ x: sd * 2.4, y: -12 }, { x: sd * 3, y: -6 - lift * 0.4 }, { x: sd * 3.2 + sd * g.s, y: -1 - lift }], [1.2, 1, 0.9], dk);
      ell(ctx, sd * 3.6 + sd * g.s, -0.6 - lift, 1.8, 0.9, dk);
    }
    // A small suit with a silver belt.
    shape(ctx, vgrad(ctx, -20, -10, shade(P.cloth, 0.2), P.cloth), () => { ctx.moveTo(-3.6, -19); ctx.quadraticCurveTo(-4.6, -12, -3, -10.4); ctx.lineTo(3, -10.4); ctx.quadraticCurveTo(4.6, -12, 3.6, -19); ctx.quadraticCurveTo(0, -20.4, -3.6, -19); });
    stroke(ctx, P.trim, lw() * 1.2, () => { ctx.moveTo(-3.8, -12.6); ctx.lineTo(3.8, -12.6); });
    // Long thin arms, waving, three long fingers.
    const wave = Math.sin(t * 7 + seed) * 2;
    for (const sd of [-1, 1]) {
      const hand = sd > 0 && (b.wind || b.p >= 0) ? { x: 7 - b.wind * 1, y: -22 + b.wind * -3 + b.hit * 12 } : { x: sd * 6.4, y: -12 + (sd > 0 ? wave : -wave) };
      chain(ctx, [{ x: sd * 3.2, y: -18 }, { x: sd * 5.4, y: (hand.y - 18) / 2 - 6 }, hand], [1, 0.8, 0.7], skin);
      for (let k = -1; k <= 1; k++) stroke(ctx, skin, lw() * 1.1, () => { ctx.moveTo(hand.x, hand.y); ctx.lineTo(hand.x + sd * 1.2 + k * 0.9, hand.y + 2); });
    }
    // The head: a bulb, the chin pointed, two enormous black eyes with stars in them.
    shape(ctx, vgrad(ctx, -36, -18, lt, skin), () => { ctx.moveTo(0, -18.4); ctx.bezierCurveTo(-4, -19, -9, -25, -8.4, -30); ctx.bezierCurveTo(-7.6, -37, 7.6, -37, 8.4, -30); ctx.bezierCurveTo(9, -25, 4, -19, 0, -18.4); });
    for (const sd of [-1, 1]) {
      ctx.save(); ctx.translate(sd * 3.8, -26.4); ctx.rotate(sd * 0.45);
      ell(ctx, 0, 0, 3.4, 2, '#06080c');
      ell(ctx, -sd * 0.8, -0.6, 0.9, 0.6, '#ffffff', null);
      ell(ctx, sd * 1, 0.6, 0.4, 0.3, P.trim, null);
      ctx.restore();
    }
    stroke(ctx, dk, lw() * 0.7, () => { ctx.moveTo(-0.8, -20.4); ctx.quadraticCurveTo(0, -20 + Math.abs(Math.sin(t * 9)) * 0.8, 0.8, -20.4); });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Bulwark Trooper
  /** A soldier in heavy armour behind a tower shield of hard light, a three-eyed visor. */
  function trooper(ctx, P, look, A) {
    const t = A.t, g = gait(A, 0.55), b = blow(A.atk);
    const arm = P.skin, dk = shade(arm, -0.4), lt = shade(arm, 0.3), lightC = P.trim, vis = P.eye;
    ctx.save(); ctx.translate(0, -g.bob * 1.1);
    // Legs: armoured, broad boots, heavy steps.
    for (const sd of [-1, 1]) {
      const lift = Math.max(0, sd * g.s) * 2.4;
      chain(ctx, [{ x: sd * 4, y: -15 }, { x: sd * 5, y: -8 - lift * 0.4 }, { x: sd * 5 + sd * g.s * 1.2, y: -2 - lift }], [3, 2.5, 2.2], dk);
      ell(ctx, sd * 5, -9 - lift * 0.4, 2.4, 2, lt, undefined, 0, lw() * 0.7);
      shape(ctx, vgrad(ctx, -3 - lift, 0, lt, dk), () => { ctx.rect(sd * 5 + sd * g.s * 1.2 - 3, -3 - lift, 6, 3); });
    }
    // The body: a barrel of plate, a reactor light at the chest, big pauldrons.
    shape(ctx, vgrad(ctx, -32, -13, lt, arm), () => { ctx.moveTo(-8, -30); ctx.lineTo(8, -30); ctx.lineTo(9, -18); ctx.lineTo(6, -13); ctx.lineTo(-6, -13); ctx.lineTo(-9, -18); });
    stroke(ctx, dk, lw(), () => { ctx.moveTo(-8.4, -22); ctx.lineTo(8.4, -22); ctx.moveTo(0, -30); ctx.lineTo(0, -13); });
    glow(ctx, 0, -25, 5, lightC, 0.7); ell(ctx, 0, -25, 1.8, 1.8, lightC, null);
    for (const sd of [-1, 1]) ell(ctx, sd * 9, -29, 4.6, 3.4, vgrad(ctx, -33, -25, lt, dk));
    // The rifle arm behind the shield (the muzzle shows over it on a blow).
    if (b.wind || b.p >= 0) { const k = b.wind || 1 - b.hit * 0.3; glow(ctx, 8, -24, 4 + b.hit * 6, lightC, 0.4 + b.hit * 0.5); shape(ctx, '#2a3038', () => { ctx.rect(6.4, -27 - k * 2, 3.2, 6); }); }
    // The helmet: rounded, a visor with three eyes.
    ell(ctx, 0, -35, 6, 5.6, vgrad(ctx, -41, -30, lt, arm));
    shape(ctx, '#0a1218', () => { ctx.moveTo(-4.6, -36.4); ctx.lineTo(4.6, -36.4); ctx.lineTo(3.6, -33); ctx.lineTo(-3.6, -33); });
    for (const x of [-2.6, 0, 2.6]) { glow(ctx, x, -34.8, 2.4, vis, 0.5); ell(ctx, x, -34.8, 0.75, 0.75, vis, null); }
    // The tower shield of hard light, held in front: a tall pane with a hex grid and a bright rim.
    const sx = -1 + Math.sin(t * 2) * 0.3, sy = -3;
    const was = ctx.globalAlpha;
    glow(ctx, sx, -17, 18, lightC, 0.25);
    ctx.globalAlpha = was * 0.42;
    shape(ctx, vgrad(ctx, -34, sy, rgba(lightC, 0.9), rgba(lightC, 0.5)), () => { ctx.moveTo(sx - 8, sy); ctx.lineTo(sx - 9, -30); ctx.quadraticCurveTo(sx, -36, sx + 9, -30); ctx.lineTo(sx + 8, sy); ctx.quadraticCurveTo(sx, sy + 2, sx - 8, sy); }, null);
    ctx.globalAlpha = was * 0.6;
    stroke(ctx, '#ffffff', lw() * 0.5, () => { for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) hex(ctx, sx - 5 + c * 5 + (r % 2) * 2.5, -28 + r * 6, 2.2, Math.PI / 6); });
    ctx.globalAlpha = was;
    stroke(ctx, lightC, lw() * 1.4, () => { ctx.moveTo(sx - 8, sy); ctx.lineTo(sx - 9, -30); ctx.quadraticCurveTo(sx, -36, sx + 9, -30); ctx.lineTo(sx + 8, sy); ctx.quadraticCurveTo(sx, sy + 2, sx - 8, sy); });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Zig Flitter
  /** A four-winged flier: a long jointed body, wings a blur, big compound eyes. */
  function flitter(ctx, P, look, A) {
    const t = A.t, b = blow(A.atk), seed = A.seed || 0;
    const skin = P.skin, dk = shade(skin, -0.4), lt = shade(skin, 0.3);
    const hover = -22 + Math.sin(t * 5 + seed) * 2, tilt = Math.sin(t * 2.6 + seed) * 0.25;
    ell(ctx, 0, 0, 7, 1.8, 'rgba(0,0,0,0.25)', null);
    ctx.save(); ctx.translate(0, hover); ctx.rotate(tilt);
    // Wings: four long panes, beating, their veins showing.
    const flap = Math.sin(t * 38 + seed);
    for (const [sd, up, len] of [[-1, 1, 15], [1, 1, 15], [-1, -1, 12], [1, -1, 12]]) {
      ctx.save(); ctx.rotate(sd * (0.3 + up * 0.25) + flap * 0.35 * sd);
      const was = ctx.globalAlpha; ctx.globalAlpha = was * 0.55;
      shape(ctx, vgrad(ctx, -4, 4, 'rgba(230,255,240,0.85)', 'rgba(160,255,200,0.4)'), () => { ctx.ellipse(sd * len * 0.55, -up * 1.6, len * 0.6, 2.6, 0, 0, TAU); }, rgba('#1a3a1a', 0.6), lw() * 0.6);
      ctx.globalAlpha = was * 0.5;
      stroke(ctx, '#ffffff', lw() * 0.4, () => { ctx.moveTo(0, -up); ctx.lineTo(sd * len * 1.1, -up * 1.8); ctx.moveTo(sd * len * 0.4, -up * 1.2); ctx.lineTo(sd * len * 0.8, -up * 0.2); });
      ctx.globalAlpha = was;
      ctx.restore();
    }
    // The body: a thorax and a long segmented tail curling up behind.
    chain(ctx, [{ x: 0, y: -2 }, { x: 0, y: -8 }, { x: Math.sin(t * 4) * 1.4, y: -13 }, { x: Math.sin(t * 4) * 2.4, y: -17 }], [2.4, 1.8, 1.4, 0.9], skin);
    for (let i = 0; i < 4; i++) stroke(ctx, dk, lw() * 0.7, () => { ctx.moveTo(-1.6, -5 - i * 3); ctx.lineTo(1.6, -5 - i * 3); });
    ell(ctx, 0, 1, 3.2, 3, vgrad(ctx, -2, 4, lt, skin));
    // A stinger under it that jabs on a blow.
    const jab = b.wind ? -b.wind : b.hit * 3;
    shape(ctx, P.trim, () => { ctx.moveTo(-0.8, 3.6); ctx.lineTo(0, 6.4 + jab); ctx.lineTo(0.8, 3.6); });
    // The head: two great compound eyes.
    for (const sd of [-1, 1]) { ell(ctx, sd * 2.2, 4.6, 2.2, 2, vgrad(ctx, 2.6, 6.6, shade(P.eye, 0.3), P.eye)); for (let k = 0; k < 3; k++) ell(ctx, sd * (1.6 + k * 0.5), 4 + k * 0.6, 0.35, 0.35, 'rgba(255,255,255,0.6)', null); }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Puppet Drone
  /** A drone on four spider legs: a metal ball, one red lens, an aerial that glows while it is worked. */
  function drone(ctx, P, look, A) {
    const t = A.t, g = gait(A, 1.2), b = blow(A.atk), m = A.m || {};
    const met = P.skin, dk = shade(met, -0.45), lt = shade(met, 0.35), lens = P.eye, link = P.trim;
    ctx.save(); ctx.translate(0, -g.bob);
    for (const [sd, front] of [[-1, false], [1, false], [-1, true], [1, true]]) {
      const ph = (front ? 0.5 : 0) + (sd > 0 ? 0.25 : 0), s = Math.sin((g.W + ph) * TAU), lift = Math.max(0, s) * 2.4;
      const hip = { x: sd * 5, y: front ? -11 : -13 }, knee = { x: sd * 11, y: (front ? -14 : -16) - lift * 0.3 }, ft = { x: sd * (9 + s), y: -0.6 - lift };
      chain(ctx, [hip, knee, ft], [1.4, 1.1, 0.7], front ? met : dk);
      ell(ctx, knee.x, knee.y, 1.4, 1.4, lt, undefined, 0, lw() * 0.6);
    }
    // The body: a ball of plates.
    ell(ctx, 0, -14, 7.4, 6.6, rgrad(ctx, 0, -14, 7.4, lt, met));
    stroke(ctx, dk, lw() * 0.8, () => { ctx.ellipse(0, -14, 7.4, 2.4, 0, 0, Math.PI); ctx.moveTo(-5, -19); ctx.lineTo(-3, -9); ctx.moveTo(5, -19); ctx.lineTo(3, -9); });
    // The lens, flaring on a blow.
    const fl = b.wind * 0.6 + b.hit;
    glow(ctx, 0, -12.6, 4 + fl * 6, lens, 0.6 + fl * 0.3);
    ell(ctx, 0, -12.6, 2.6, 2.4, '#1a0a0a'); ell(ctx, 0, -12.6, 1.5 + fl * 0.4, 1.4 + fl * 0.4, lens, null); ell(ctx, -0.6, -13.3, 0.5, 0.4, '#ffffff', null);
    // The aerial: a receiver dish, violet while its master works it.
    stroke(ctx, dk, lw() * 1.2, () => { ctx.moveTo(0, -20.4); ctx.lineTo(0, -26); });
    const on = m.puppet;
    shape(ctx, on ? link : lt, () => { ctx.moveTo(-3, -27.6); ctx.quadraticCurveTo(0, -24, 3, -27.6); ctx.lineTo(2, -26.6); ctx.quadraticCurveTo(0, -25.2, -2, -26.6); });
    if (on) { glow(ctx, 0, -27, 6 + Math.sin(t * 8) * 1.2, link, 0.7); for (let k = 1; k <= 2; k++) { const was = ctx.globalAlpha; ctx.globalAlpha = was * (0.5 - ((t * 1.6 + k * 0.5) % 1) * 0.5); stroke(ctx, link, lw() * 0.8, () => { ctx.arc(0, -27, 2 + (((t * 1.6 + k * 0.5) % 1) * 6), Math.PI * 1.15, Math.PI * 1.85); }); ctx.globalAlpha = was; } }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Spire Sniper
  /** A tall thin marksman kneeling behind a long rifle on a tripod, a repulsor ring at its waist. */
  function sniper(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, b = blow(A.atk);
    const skin = P.skin, dk = shade(skin, -0.4), lt = shade(skin, 0.28), red = P.eye, cloak = P.cloth;
    // A ring blasting out (its repulsor).
    if (m.repulse > 0) { const was = ctx.globalAlpha; ctx.globalAlpha = was * m.repulse; stroke(ctx, '#ff8a8a', lw() * 2, () => { ctx.ellipse(0, -2, 10 + (1 - m.repulse) * 26, 3 + (1 - m.repulse) * 8, 0, 0, TAU); }); ctx.globalAlpha = was; }
    // The tripod.
    stroke(ctx, '#2a2a34', lw() * 1.4, () => { ctx.moveTo(0, -16); ctx.lineTo(-7, 0); ctx.moveTo(0, -16); ctx.lineTo(7, 0); ctx.moveTo(0, -16); ctx.lineTo(0, 0); });
    // Kneeling legs, long and thin.
    for (const sd of [-1, 1]) chain(ctx, [{ x: sd * 3, y: -18 }, { x: sd * 7, y: -10 }, { x: sd * 4, y: -1 }], [1.8, 1.4, 1.2], dk);
    // A cloak over its shoulders, ragged at the hem.
    shape(ctx, vgrad(ctx, -40, -14, shade(cloak, 0.25), cloak), () => { ctx.moveTo(-6, -38); ctx.quadraticCurveTo(-12, -24, -10, -13); for (let i = 0; i <= 5; i++) ctx.lineTo(-10 + i * 4, -13 + (i % 2) * 2.4); ctx.quadraticCurveTo(12, -24, 6, -38); });
    // The body: lean, a repulsor ring round the waist.
    shape(ctx, vgrad(ctx, -38, -18, lt, skin), () => { ctx.moveTo(-4, -37); ctx.lineTo(4, -37); ctx.lineTo(3, -19); ctx.lineTo(-3, -19); });
    stroke(ctx, '#ff8a8a', lw() * 1.4, () => { ctx.ellipse(0, -21, 6, 1.8, 0, 0, TAU); });
    glow(ctx, 0, -21, 6, '#ff8a8a', 0.3 + 0.2 * Math.sin(t * 4));
    // The rifle: long, laid on the tripod, pointing down the field; the scope glowing red; charging at the muzzle.
    const aim = m.aim || 0, kick = b.hit * 1.6;
    shape(ctx, '#20202a', () => { ctx.moveTo(-1.6, -20 - kick); ctx.lineTo(1.6, -20 - kick); ctx.lineTo(1.1, 6 - kick); ctx.lineTo(-1.1, 6 - kick); });
    shape(ctx, '#3a3a48', () => { ctx.rect(-2.4, -24 - kick, 4.8, 6); });
    ell(ctx, 2.8, -22 - kick, 1.4, 2.4, '#1a1a22'); glow(ctx, 2.8, -21 - kick, 3, red, 0.6);
    if (aim > 0.1) { glow(ctx, 0, 6, 4 + aim * 8, red, 0.4 + aim * 0.5); ell(ctx, 0, 6, 1 + aim * 1.2, 1 + aim * 1.2, '#ffd0d0', null); }
    // Arms on the rifle.
    for (const sd of [-1, 1]) chain(ctx, [{ x: sd * 4, y: -34 }, { x: sd * 6, y: -26 }, { x: sd * 1.6, y: sd > 0 ? -12 : -20 }], [1.3, 1.1, 1], skin);
    // The head: tall and narrow, a crest swept back, one long eye slit of red.
    shape(ctx, vgrad(ctx, -52, -36, lt, skin), () => { ctx.moveTo(0, -36); ctx.bezierCurveTo(-4.4, -37, -5, -44, -3, -49); ctx.lineTo(0, -56); ctx.lineTo(3, -49); ctx.bezierCurveTo(5, -44, 4.4, -37, 0, -36); });
    glow(ctx, 0, -43, 5, red, 0.5);
    shape(ctx, red, () => { ctx.moveTo(-3.4, -43.6); ctx.lineTo(3.4, -43.6); ctx.lineTo(2.6, -42.4); ctx.lineTo(-2.6, -42.4); }, null);
  }

  // ------------------------------------------------------------------ Prism Guard
  /** Armoured in crystal, a hexagonal mirror shield that blazes while it is raised. */
  function prism(ctx, P, look, A) {
    const t = A.t, g = gait(A, 0.8), b = blow(A.atk), m = A.m || {};
    const cry = P.skin, dk = shade(cry, -0.45), lt = shade(cry, 0.3), deep = P.cloth, eyeC = P.eye;
    ctx.save(); ctx.translate(0, -g.bob);
    for (const sd of [-1, 1]) { const lift = Math.max(0, sd * g.s) * 2.4; chain(ctx, [{ x: sd * 3.6, y: -14 }, { x: sd * 4.6, y: -7 - lift * 0.4 }, { x: sd * 4.6 + sd * g.s, y: -1.4 - lift }], [2.4, 2, 1.8], deep); shape(ctx, lt, () => { ctx.moveTo(sd * 4.6 - 3, -lift); ctx.lineTo(sd * 4.6, -4 - lift); ctx.lineTo(sd * 4.6 + 3, -lift); }); }
    // The body: faceted crystal plates.
    shape(ctx, vgrad(ctx, -32, -13, lt, cry), () => { ctx.moveTo(0, -33); ctx.lineTo(8, -28); ctx.lineTo(7, -16); ctx.lineTo(0, -12); ctx.lineTo(-7, -16); ctx.lineTo(-8, -28); });
    stroke(ctx, dk, lw() * 0.7, () => { ctx.moveTo(0, -33); ctx.lineTo(0, -12); ctx.moveTo(-8, -28); ctx.lineTo(0, -22); ctx.lineTo(8, -28); ctx.moveTo(-7, -16); ctx.lineTo(0, -22); ctx.lineTo(7, -16); });
    shape(ctx, 'rgba(255,255,255,0.4)', () => { ctx.moveTo(-1, -32); ctx.lineTo(-7, -28); ctx.lineTo(-1, -23); }, null);
    // A crystal spear arm (right).
    const thrust = b.wind ? -b.wind * 3 : b.hit * 6;
    chain(ctx, [{ x: 7, y: -28 }, { x: 10, y: -20 }, { x: 9, y: -13 + thrust * 0.5 }], [1.8, 1.5, 1.3], deep);
    shape(ctx, lt, () => { ctx.moveTo(8, -26 + thrust); ctx.lineTo(10, -26 + thrust); ctx.lineTo(9, -4 + thrust); }, dk);
    // The head: a crystal helm, two cold eyes.
    shape(ctx, vgrad(ctx, -44, -32, lt, cry), () => { ctx.moveTo(0, -45); ctx.lineTo(5, -39); ctx.lineTo(4, -33); ctx.lineTo(-4, -33); ctx.lineTo(-5, -39); });
    for (const sd of [-1, 1]) { glow(ctx, sd * 2, -37.4, 2.4, eyeC, 0.6); ell(ctx, sd * 2, -37.4, 0.9, 0.6, eyeC, null); }
    // The mirror shield on the left arm: a hexagon, silver; while raised, blazing with a rainbow sheen.
    const on = m.reflect, sx = -7.4, sy = -22, R = on ? 10.5 : 8;
    chain(ctx, [{ x: -7, y: -28 }, { x: -9, y: -22 }], [1.8, 1.6], deep);
    if (on) { glow(ctx, sx, sy, 22, '#ffffff', 0.45 + 0.15 * Math.sin(t * 10)); }
    shape(ctx, on ? rgrad(ctx, sx, sy, R, '#ffffff', '#b8d8ff') : vgrad(ctx, sy - R, sy + R, '#e8f0ff', '#7a8aa8'), () => hex(ctx, sx, sy, R, Math.PI / 6), dk, lw() * 1.2);
    if (on) { const was = ctx.globalAlpha; for (let i = 0; i < 5; i++) { ctx.globalAlpha = was * 0.45; stroke(ctx, ['#ff7a7a', '#ffe27a', '#8aff8a', '#7ad8ff', '#c87aff'][i], lw() * 0.9, () => { ctx.arc(sx, sy, R * (0.3 + i * 0.13), Math.PI * 1.1 + t, Math.PI * 1.6 + t); }); } ctx.globalAlpha = was; }
    else stroke(ctx, 'rgba(255,255,255,0.6)', lw() * 0.8, () => { ctx.moveTo(sx - R * 0.5, sy - R * 0.4); ctx.lineTo(sx - R * 0.1, sy - R * 0.7); });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Adaptive Drone
  /** A floating sphere in turning rings of plates, tinted by the element it has learned. */
  function adapt(ctx, P, look, A) {
    const t = A.t, b = blow(A.atk), m = A.m || {}, seed = A.seed || 0;
    const met = P.skin, dk = shade(met, -0.45), lt = shade(met, 0.35);
    const col = (m.adaptEl && EL_COL[m.adaptEl]) || P.eye;
    const hover = -20 + Math.sin(t * 3 + seed) * 1.6;
    ell(ctx, 0, 0, 7, 1.8, 'rgba(0,0,0,0.25)', null);
    ctx.save(); ctx.translate(0, hover);
    glow(ctx, 0, 0, 14 + b.hit * 6, col, 0.35 + b.hit * 0.3);
    // Rings of plates turning round it, at two tilts.
    for (const [tilt, sp, n] of [[0.35, 1.4, 6], [-0.5, -1.1, 5]]) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + t * sp, x = Math.cos(a) * 10, y = Math.sin(a) * 10 * Math.sin(tilt) , front = Math.sin(a) > 0;
        if (front) continue;
        shape(ctx, vgrad(ctx, y - 2, y + 2, lt, dk), () => { ctx.rect(x - 2, y - 1.4, 4, 2.8); }, undefined, lw() * 0.6);
      }
    }
    ell(ctx, 0, 0, 6.6, 6.6, rgrad(ctx, 0, 0, 6.6, lt, met));
    stroke(ctx, dk, lw() * 0.7, () => { ctx.moveTo(-6.6, 0); ctx.lineTo(6.6, 0); ctx.moveTo(0, -6.6); ctx.lineTo(0, 6.6); });
    // The core: an eye of the learned element's colour.
    ell(ctx, 0, 0, 3, 3, '#0a0c10'); glow(ctx, 0, 0, 6, col, 0.8); ell(ctx, 0, 0, 1.8 + Math.sin(t * 6) * 0.3, 1.8, col, null);
    for (const [tilt, sp, n] of [[0.35, 1.4, 6], [-0.5, -1.1, 5]]) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + t * sp, x = Math.cos(a) * 10, y = Math.sin(a) * 10 * Math.sin(tilt), front = Math.sin(a) > 0;
        if (!front) continue;
        shape(ctx, vgrad(ctx, y - 2, y + 2, lt, dk), () => { ctx.rect(x - 2, y - 1.4, 4, 2.8); }, undefined, lw() * 0.6);
        ell(ctx, x, y, 0.6, 0.6, col, null);
      }
    }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Time Echo
  /** A ghost of the Chrono Seer from a moment ago: gold and see-through, trailing afterimages. */
  function echo(ctx, P, look, A) {
    const t = A.t, seed = A.seed || 0;
    const gold = P.skin, robe = P.cloth, eyeC = P.eye;
    const was = ctx.globalAlpha;
    const hover = -6 + Math.sin(t * 2.4 + seed) * 1.4;
    for (let k = 2; k >= 0; k--) {
      ctx.globalAlpha = was * (k ? 0.18 : 0.62);
      ctx.save(); ctx.translate(k * 2.6 * Math.sin(t * 2), hover + k * 1.2);
      shape(ctx, vgrad(ctx, -34, 0, shade(robe, 0.3), rgba(robe, 0.2)), () => { ctx.moveTo(-4, -30); ctx.quadraticCurveTo(-10, -12, -8, 0); ctx.lineTo(8, 0); ctx.quadraticCurveTo(10, -12, 4, -30); }, k ? null : undefined);
      ell(ctx, 0, -35, 5, 6, vgrad(ctx, -41, -29, shade(gold, 0.3), gold), k ? null : undefined);
      if (!k) {
        for (const sd of [-1, 1]) { glow(ctx, sd * 2, -35, 2.4, eyeC, 0.6); ell(ctx, sd * 2, -35, 0.8, 1.1, eyeC, null); }
        // An hourglass at its heart, running backwards.
        shape(ctx, 'rgba(255,240,180,0.85)', () => { ctx.moveTo(-2.4, -24); ctx.lineTo(2.4, -24); ctx.lineTo(0, -20); ctx.lineTo(2.4, -16); ctx.lineTo(-2.4, -16); ctx.lineTo(0, -20); });
        stroke(ctx, rgba(gold, 0.8), lw() * 0.8, () => { ctx.ellipse(0, -38, 8, 2.4, 0, 0, TAU); });
      }
      ctx.restore();
    }
    ctx.globalAlpha = was;
  }

  // ------------------------------------------------------------------ Phase Dodger
  /** A lean figure of violet light, flickering, leaving afterimages, never quite where it seems. */
  function phaser(ctx, P, look, A) {
    const t = A.t, g = gait(A, 1.3), b = blow(A.atk), seed = A.seed || 0;
    const body = P.skin, dk = shade(body, -0.4), lt = P.trim, eyeC = P.eye;
    const was = ctx.globalAlpha;
    const flick = 0.75 + 0.25 * Math.sin(t * 23 + seed) * Math.sin(t * 7);
    const figure = (alpha, dx) => {
      ctx.globalAlpha = was * alpha;
      ctx.save(); ctx.translate(dx, -g.bob);
      for (const sd of [-1, 1]) { const lift = Math.max(0, sd * g.s) * 2.4; chain(ctx, [{ x: sd * 2.4, y: -14 }, { x: sd * 3.4, y: -7 - lift * 0.4 }, { x: sd * 3 + sd * g.s * 1.4, y: -0.8 - lift }], [1.6, 1.2, 1], dk); }
      shape(ctx, vgrad(ctx, -30, -13, lt, body), () => { ctx.moveTo(-5, -29); ctx.quadraticCurveTo(-6.4, -20, -2.4, -13); ctx.lineTo(2.4, -13); ctx.quadraticCurveTo(6.4, -20, 5, -29); ctx.quadraticCurveTo(0, -31, -5, -29); });
      const lunge = b.wind ? -b.wind * 2 : b.hit * 5;
      for (const sd of [-1, 1]) chain(ctx, [{ x: sd * 4.6, y: -27 }, { x: sd * 7, y: -21 }, { x: sd * 6 + (sd > 0 ? 0 : 0), y: -15 + (sd > 0 ? lunge : 0) }], [1.3, 1, 0.9], body);
      if (b.p >= 0) { glow(ctx, 6, -15 + lunge, 4, lt, 0.7); }
      ell(ctx, 0, -34, 4.4, 5, vgrad(ctx, -39, -29, lt, body));
      for (const sd of [-1, 1]) { glow(ctx, sd * 1.8, -34, 2, eyeC, 0.7); shape(ctx, eyeC, () => { ctx.moveTo(sd * 0.6, -34.6); ctx.lineTo(sd * 3.2, -35); ctx.lineTo(sd * 2.6, -33.4); }, null); }
      ctx.restore();
    };
    figure(0.18, Math.sin(t * 3 + seed) * 6);
    figure(0.18, -Math.sin(t * 3 + seed) * 4);
    figure(flick, 0);
    ctx.globalAlpha = was;
  }

  // ------------------------------------------------------------------ Warp Mage
  /** A slender robed caster, a long head, a ring of folded space turning above its hand. */
  function warper(ctx, P, look, A) {
    const t = A.t, g = gait(A, 0.9), b = blow(A.atk);
    const skin = P.skin, robe = P.cloth, ring = P.trim, eyeC = P.eye;
    ctx.save(); ctx.translate(0, -g.bob * 0.8);
    // The robe, long and swaying, stars in its hem.
    const sway = Math.sin(t * 2) * 1.2;
    shape(ctx, vgrad(ctx, -34, 0, shade(robe, 0.35), robe), () => { ctx.moveTo(-4, -32); ctx.quadraticCurveTo(-9, -14, -9 + sway, 0); ctx.lineTo(9 + sway, 0); ctx.quadraticCurveTo(9, -14, 4, -32); });
    for (let i = 0; i < 6; i++) ell(ctx, -7 + i * 2.8 + sway, -2 - (i % 2) * 2, 0.5, 0.5, '#ffe0ff', null);
    stroke(ctx, ring, lw() * 0.8, () => { ctx.moveTo(0, -31); ctx.lineTo(sway * 0.5, 0); });
    // The ring of folded space, held up; it flares on a blow.
    const up = b.wind || (b.p >= 0 ? 1 - b.hit * 0.4 : 0.2);
    const hx = 7, hy = lerp(-24, -38, up);
    chain(ctx, [{ x: 3.6, y: -30 }, { x: 7.4, y: -28 }, { x: hx, y: hy }], [1.2, 1, 0.9], skin);
    chain(ctx, [{ x: -3.6, y: -30 }, { x: -6.4, y: -23 }, { x: -5, y: -17 }], [1.2, 1, 0.9], skin);
    const rx = hx, ry = hy - 6, R = 4.6 + b.hit * 2;
    glow(ctx, rx, ry, R * 3, ring, 0.4 + b.hit * 0.4);
    ell(ctx, rx, ry, R, R, '#0a0414', ring, 0, lw() * 1.6);
    for (let i = 0; i < 4; i++) { const a = t * 3 + i * 1.6; ell(ctx, rx + Math.cos(a) * R * 0.55, ry + Math.sin(a) * R * 0.55, 0.5, 0.5, '#ffffff', null); }
    // The head: long, swept back, a pale face, three eyes.
    shape(ctx, vgrad(ctx, -46, -31, shade(skin, 0.3), skin), () => { ctx.moveTo(-3.6, -32); ctx.bezierCurveTo(-5, -38, -3, -44, 2, -47); ctx.bezierCurveTo(4.6, -42, 4.4, -36, 3.6, -32); });
    for (const [x, y] of [[-1.6, -37.4], [1.6, -37.4], [0, -40]]) { glow(ctx, x, y, 2, eyeC, 0.6); ell(ctx, x, y, 0.7, 0.7, eyeC, null); }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Puppeteer
  /** A big-headed grey alien floating a little off the ground, a controller of light in its hands. */
  function puppeteer(ctx, P, look, A) {
    const t = A.t, b = blow(A.atk), seed = A.seed || 0;
    const skin = P.skin, suit = P.cloth, holo = P.trim;
    const hover = -5 + Math.sin(t * 2.2 + seed) * 1.4;
    ell(ctx, 0, 0, 8, 2, 'rgba(0,0,0,0.25)', null);
    ctx.save(); ctx.translate(0, hover);
    // Thin legs dangling.
    for (const sd of [-1, 1]) chain(ctx, [{ x: sd * 2.4, y: -12 }, { x: sd * 3, y: -6 }, { x: sd * 2.6 + Math.sin(t * 2 + sd) * 0.6, y: -1 }], [1.1, 0.9, 0.8], shade(skin, -0.2));
    shape(ctx, vgrad(ctx, -22, -11, shade(suit, 0.3), suit), () => { ctx.moveTo(-4, -21); ctx.quadraticCurveTo(-5.4, -14, -3, -11); ctx.lineTo(3, -11); ctx.quadraticCurveTo(5.4, -14, 4, -21); ctx.quadraticCurveTo(0, -22.6, -4, -21); });
    // The controller: a pane of violet light between its hands, buttons on it, strings of light rising.
    const push = b.wind * 0.6 + b.hit;
    for (const sd of [-1, 1]) chain(ctx, [{ x: sd * 3.6, y: -20 }, { x: sd * 5.4, y: -16 }, { x: sd * 3.4, y: -13.6 }], [1, 0.8, 0.7], skin);
    glow(ctx, 0, -13, 8 + push * 4, holo, 0.4 + push * 0.3);
    const was = ctx.globalAlpha; ctx.globalAlpha = was * 0.75;
    shape(ctx, rgba(holo, 0.55), () => { ctx.rect(-4, -15.6, 8, 4.4); }, holo, lw() * 0.8);
    ctx.globalAlpha = was;
    for (const [x, y, c] of [[-2.4, -13.4, '#ff5a8a'], [-0.8, -14.4, '#7af0ff'], [1.6, -13, '#ffe27a']]) ell(ctx, x, y, 0.5, 0.5, c, null);
    for (let i = 0; i < 3; i++) { ctx.globalAlpha = was * (0.35 + 0.2 * Math.sin(t * 5 + i)); stroke(ctx, holo, lw() * 0.6, () => { ctx.moveTo(-2 + i * 2, -15.6); ctx.quadraticCurveTo(-4 + i * 4 + Math.sin(t * 3 + i) * 3, -30, -8 + i * 8, -46); }); }
    ctx.globalAlpha = was;
    // The head: huge, ridged like a brain on top, two great black eyes.
    shape(ctx, vgrad(ctx, -44, -21, shade(skin, 0.3), skin), () => { ctx.moveTo(0, -21.4); ctx.bezierCurveTo(-5, -22, -11, -28, -10.4, -34); ctx.bezierCurveTo(-9.6, -44, 9.6, -44, 10.4, -34); ctx.bezierCurveTo(11, -28, 5, -22, 0, -21.4); });
    stroke(ctx, shade(skin, -0.25), lw() * 0.7, () => { ctx.moveTo(-6, -39); ctx.quadraticCurveTo(-3, -41, 0, -39); ctx.quadraticCurveTo(3, -41, 6, -39); ctx.moveTo(-8, -35); ctx.quadraticCurveTo(-4, -38, 0, -36); ctx.quadraticCurveTo(4, -38, 8, -35); });
    for (const sd of [-1, 1]) { ctx.save(); ctx.translate(sd * 4.4, -29.6); ctx.rotate(sd * 0.4); ell(ctx, 0, 0, 3.6, 2.2, '#05060a'); ell(ctx, -sd * 0.8, -0.6, 0.9, 0.6, rgba(holo, 0.9), null); ctx.restore(); }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Plasma Turret
  /** A gun on a tripod: a turning head, a plasma barrel glowing, a flash as it fires. */
  function turret(ctx, P, look, A) {
    const t = A.t, b = blow(A.atk);
    const met = P.skin, dk = shade(met, -0.45), lt = shade(met, 0.3), pl = P.trim;
    for (const sd of [-1, 0, 1]) chain(ctx, [{ x: sd * 1.4, y: -14 }, { x: sd * 7, y: -6 }, { x: sd * 9, y: -0.6 }], [1.4, 1.1, 0.9], dk);
    shape(ctx, vgrad(ctx, -18, -12, lt, met), () => { ctx.rect(-4, -18, 8, 5); }, undefined, lw());
    // The head and the barrel, pointing down the field; a recoil on firing.
    const kick = b.hit * 2;
    ell(ctx, 0, -22, 6.6, 5, rgrad(ctx, 0, -22, 6.6, lt, met));
    shape(ctx, '#20262e', () => { ctx.rect(-1.8, -22 - kick, 3.6, 12); });
    for (let i = 0; i < 3; i++) stroke(ctx, pl, lw() * 0.8, () => { ctx.moveTo(-1.8, -18 + i * 3 - kick); ctx.lineTo(1.8, -18 + i * 3 - kick); });
    glow(ctx, 0, -10 - kick, 3 + b.wind * 4 + b.hit * 8, pl, 0.5 + b.hit * 0.4);
    ell(ctx, -2, -24, 1.2, 1, pl, null); glow(ctx, -2, -24, 2.6, pl, 0.6 + 0.3 * Math.sin(t * 6));
  }

  // ------------------------------------------------------------------ Xeno Larva
  /** A segmented grub on little legs, all mouth, drooling acid. */
  function larva(ctx, P, look, A) {
    const t = A.t, g = gait(A, 2), b = blow(A.atk);
    const skin = P.skin, dk = shade(skin, -0.35), lt = shade(skin, 0.25), acid = P.trim;
    const wig = Math.sin(t * 9) * 1.2;
    const segs = [{ x: wig, y: -20 }, { x: -wig * 0.5, y: -16 }, { x: wig * 0.4, y: -12 }, { x: 0, y: -8 }, { x: 0, y: -4.4 }];
    for (let i = 0; i < segs.length; i++) for (const sd of [-1, 1]) { const s = Math.sin((g.W + i * 0.2) * TAU) * sd; stroke(ctx, dk, lw() * 1.2, () => { ctx.moveTo(segs[i].x + sd * 3, segs[i].y + 1); ctx.lineTo(segs[i].x + sd * 5 + s, segs[i].y + 3.4); }); }
    for (let i = 0; i < segs.length; i++) ell(ctx, segs[i].x, segs[i].y, 4.6 - i * 0.2, 3, vgrad(ctx, segs[i].y - 3, segs[i].y + 3, lt, skin));
    // The mouth: a ring of teeth, opening on a bite; acid dripping.
    const open = 0.4 + b.wind * 0.3 + b.hit * 0.6;
    ell(ctx, 0, -2, 4.4, 2.4 + open * 1.6, '#2a0a10');
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; const x = Math.cos(a) * 3.6, y = -2 + Math.sin(a) * (2 + open * 1.4); shape(ctx, '#fff8e0', () => { ctx.moveTo(x - 0.5, y); ctx.lineTo(x * 0.6, y * 0.6 - 0.8); ctx.lineTo(x + 0.5, y); }, null); }
    const k = (t * 1.2) % 1; ctx.globalAlpha = 0.9 * (1 - k); ell(ctx, 1.4, 1 + k * 4, 0.6, 0.9 + k, acid, null); ctx.globalAlpha = 1;
    ell(ctx, -2.4, -21, 0.8, 0.8, P.eye, null); ell(ctx, 2.4, -21, 0.8, 0.8, P.eye, null);
  }

  // ------------------------------------------------------------------ Bio-Weaver
  /** A green four-armed alien weaving threads of living light between its hands. */
  function bioweaver(ctx, P, look, A) {
    const t = A.t, g = gait(A, 0.9), b = blow(A.atk);
    const skin = P.skin, dk = shade(skin, -0.35), lt = shade(skin, 0.3), thread = P.trim;
    ctx.save(); ctx.translate(0, -g.bob);
    for (const sd of [-1, 1]) { const lift = Math.max(0, sd * g.s) * 2.4; chain(ctx, [{ x: sd * 2.6, y: -14 }, { x: sd * 3.6, y: -7 - lift * 0.4 }, { x: sd * 3.4 + sd * g.s, y: -1 - lift }], [1.6, 1.3, 1.1], dk); ell(ctx, sd * 3.8 + sd * g.s, -0.6 - lift, 1.8, 0.9, dk); }
    shape(ctx, vgrad(ctx, -30, -13, lt, skin), () => { ctx.moveTo(-5, -28); ctx.quadraticCurveTo(-6.4, -19, -3, -13); ctx.lineTo(3, -13); ctx.quadraticCurveTo(6.4, -19, 5, -28); ctx.quadraticCurveTo(0, -30, -5, -28); });
    for (let i = 0; i < 3; i++) ell(ctx, 0, -25 + i * 4, 1, 1, thread, null);
    // Four arms, the hands drawing threads of light between them.
    const hands = [];
    for (const [sd, y, up] of [[-1, -27, 1], [1, -27, 1], [-1, -22, -1], [1, -22, -1]]) {
      const wv = Math.sin(t * 3 + sd + up) * 2;
      const hd = { x: sd * 9, y: y - up * 4 + wv };
      chain(ctx, [{ x: sd * 4.4, y }, { x: sd * 7.4, y: y - up * 1.6 }, hd], [1.1, 0.9, 0.8], skin);
      hands.push(hd);
    }
    const was = ctx.globalAlpha;
    for (let i = 0; i < hands.length; i++) for (let j = i + 1; j < hands.length; j++) { ctx.globalAlpha = was * (0.35 + 0.25 * Math.sin(t * 4 + i + j)); stroke(ctx, thread, lw() * 0.7, () => { ctx.moveTo(hands[i].x, hands[i].y); ctx.quadraticCurveTo(0, (hands[i].y + hands[j].y) / 2 - 3, hands[j].x, hands[j].y); }); }
    ctx.globalAlpha = was;
    for (const hd of hands) glow(ctx, hd.x, hd.y, 3 + b.hit * 3, thread, 0.7);
    // The head: a pod with tendrils, a pale glow round its eyes.
    ell(ctx, 0, -33, 4.4, 5, vgrad(ctx, -38, -28, lt, skin));
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.4; chain(ctx, [{ x: Math.cos(a) * 3, y: -36 + Math.sin(a) * 2 }, { x: Math.cos(a) * 6 + Math.sin(t * 2 + i), y: -40 + Math.sin(a) * 3 }], [0.8, 0.4], skin); ell(ctx, Math.cos(a) * 6 + Math.sin(t * 2 + i), -40 + Math.sin(a) * 3, 0.7, 0.7, thread, null); }
    for (const sd of [-1, 1]) { glow(ctx, sd * 1.8, -33, 2, P.eye, 0.5); ell(ctx, sd * 1.8, -33, 0.8, 1, P.eye, null); }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Barrier Warden
  /** A squat armoured alien with a generator on its back, sitting in a bubble of force while it holds. */
  function bubbleWarden(ctx, P, look, A) {
    const t = A.t, g = gait(A, 0.7), b = blow(A.atk), m = A.m || {};
    const arm = P.skin, dk = shade(arm, -0.4), lt = shade(arm, 0.3), field = P.trim;
    ctx.save(); ctx.translate(0, -g.bob);
    // The generator on its back: two coils, humming (sparking when the bubble is burst).
    for (const sd of [-1, 1]) { shape(ctx, vgrad(ctx, -38, -24, lt, dk), () => { ctx.rect(sd * 6 - 2, -38, 4, 14); }); glow(ctx, sd * 6, -38, 4, field, m.barrier ? 0.7 : 0.15); }
    if (!m.barrier) sparks(ctx, 0, -36, 6, t, field);
    for (const sd of [-1, 1]) { const lift = Math.max(0, sd * g.s) * 2; chain(ctx, [{ x: sd * 4, y: -12 }, { x: sd * 5, y: -6 - lift * 0.4 }, { x: sd * 5, y: -1.4 - lift }], [2.6, 2.2, 2], dk); ell(ctx, sd * 5.4, -0.8 - lift, 2.8, 1.2, dk); }
    shape(ctx, vgrad(ctx, -30, -11, lt, arm), () => { ctx.moveTo(-9, -26); ctx.quadraticCurveTo(0, -31, 9, -26); ctx.lineTo(8, -14); ctx.quadraticCurveTo(0, -9, -8, -14); });
    stroke(ctx, dk, lw(), () => { ctx.moveTo(-8.6, -20); ctx.quadraticCurveTo(0, -17, 8.6, -20); });
    // Short heavy arms, a mace of light.
    const swing = b.wind ? -b.wind * 4 : b.hit * 8;
    for (const sd of [-1, 1]) chain(ctx, [{ x: sd * 8.4, y: -24 }, { x: sd * 11, y: -19 }, { x: sd * 10, y: -14 + (sd > 0 ? swing * 0.6 : 0) }], [2.2, 1.8, 1.6], arm);
    glow(ctx, 10, -14 + swing * 0.6, 4, field, 0.7); ell(ctx, 10, -14 + swing * 0.6, 2.4, 2.4, rgrad(ctx, 10, -14 + swing * 0.6, 2.4, '#ffffff', field));
    // A domed head sunk between its shoulders, a single wide eye.
    ell(ctx, 0, -30, 5.4, 4.4, vgrad(ctx, -34, -26, lt, arm));
    shape(ctx, '#0a1218', () => { ctx.moveTo(-3.6, -30.6); ctx.lineTo(3.6, -30.6); ctx.lineTo(3, -28.6); ctx.lineTo(-3, -28.6); });
    glow(ctx, 0, -29.6, 3, P.eye, 0.6); ell(ctx, 0, -29.6, 2.4, 0.6, P.eye, null);
    ctx.restore();
    if (m.barrier) bubble(ctx, -19, 21, t, 1, field);
  }

  // ------------------------------------------------------------------ register
  // ------------------------------------------------------------------ Shield Generator
  /** A pylon on three feet, a sphere of light on top, a beam of it running to the Walker (drawn by the battle). */
  function node(ctx, P, look, A) {
    const t = A.t, met = P.skin, dk = shade(met, -0.45), lt = shade(met, 0.3), pl = P.trim;
    for (const sd of [-1, 0, 1]) chain(ctx, [{ x: sd * 1.4, y: -12 }, { x: sd * 6, y: -5 }, { x: sd * 7.4, y: -0.6 }], [1.3, 1, 0.8], dk);
    shape(ctx, vgrad(ctx, -30, -10, lt, met), () => { ctx.moveTo(-3, -10); ctx.lineTo(-2, -28); ctx.lineTo(2, -28); ctx.lineTo(3, -10); });
    for (let i = 0; i < 3; i++) stroke(ctx, pl, lw() * 0.8, () => { ctx.moveTo(-2.6, -14 - i * 4.4); ctx.lineTo(2.6, -14 - i * 4.4); });
    const p = 0.8 + 0.2 * Math.sin(t * 5);
    glow(ctx, 0, -32, 12 * p, pl, 0.7);
    ell(ctx, 0, -32, 4.6, 4.6, rgrad(ctx, 0, -32, 4.6, '#ffffff', pl));
    for (let i = 0; i < 3; i++) { const a = t * 2 + (i * Math.PI * 2) / 3; ell(ctx, Math.cos(a) * 8, -32 + Math.sin(a) * 2.4, 0.9, 0.9, '#ffffff', null); }
  }

  const ARTS = { node, skitter, greyling, trooper, flitter, drone, sniper, prism, adapt, echo, phaser, warper, puppeteer, turret, larva, bioweaver, bubble: bubbleWarden };
  for (const [k, fn] of Object.entries(ARTS)) MUTANT_ART.ARTS[k] = wrap(fn, -20, 22);
  Object.assign(MUTANT_ART.SHADOW, { node: 9, skitter: 9, greyling: 7, trooper: 11, flitter: 0.01, drone: 10, sniper: 10, prism: 10, adapt: 0.01, echo: 0.01, phaser: 8, warper: 8, puppeteer: 0.01, turret: 10, larva: 8, bioweaver: 8, bubble: 11 });
  return { hex, bubble, sparks, overlays, wrap, EL_COL, mv, surge };
})();
if (typeof window !== 'undefined') window.XENO_ART = XENO_ART;
