/**
 * Merge Beasts 1.7: the titans won in Worlds 10 and 11, drawn on the giants' skeleton (giants_art.js).
 *
 * World 10's two (Sam, 4 Dec): Daidara, a mountain of a giant in a straw rain cape full of stars with a
 * sacred rope round its waist, and the Lotus Colossus, a bronze temple giant with a bell in its chest
 * and a lotus for a crown that opens as it casts.
 *
 * World 11's five (Sam, 4 Dec: "mutant earth species giants... still resembling kind of a human shaped
 * giant but part harpy eagle mutant for example with wings, really cool but scary looking"): the Rhino
 * Bulwark, the Silverback, the Cobra Matriarch, the Mantis Reaver and the Harpy Sovereign.
 *
 * Each is a SPEC as in giants_art.js (scale, prop, pal, the moves it acts out, and its own back, trunk,
 * head and trimmings), added to GIANT_ART.SPEC, so GIANT_ART.draw draws it like any giant.
 */
(() => {
  if (typeof GIANT_ART === 'undefined' || !GIANT_ART.K) return;
  const { trunk, blob, stroke, ell, dot, glow, limb, vgrad, rgrad, sparkle, tufts, drip, sockets, grin, capsule, P, mixP, lerp, clamp, ease, prop, TAU, LW } = GIANT_ART.K;
  const INK = () => GIANT_ART.K.ink();
  const SPEC = GIANT_ART.SPEC;
  /** The shortest turn from angle a to angle b. */
  const turn = (a, b) => ((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;

  // ------------------------------------------------------------------ World 10
  // Daidara, Cosmic: the giant who walks the mountains at night. Stone skin speckled with stars, a straw
  // rain cape and a straw hat with a shrine's red ridge, a rope belt hung with white paper, pine-bough
  // beard, and two lantern eyes under a brow of rock.
  SPEC.daidara = {
    scale: 1.16, seed: 3.7, hold: 'rock', fingerLen: 1.0, toes: 3, aura: '#ffd76a',
    prop: prop({ thigh: 24, shin: 24, upper: 28, fore: 30, torso: 36, neck: 3, headR: 9, sw: 16, hw: 8, fw: 11, armW: 5.6, bicep: 6, foreW: 6.2, legW: 7, calfW: 6.4, hand: 13, foot: 9, traps: 6, delt: 1.1 }),
    pal: { skin: '#3e4470', shade: '#22264a', limb: '#384068', hand: '#30365c', ink: '#0a0a18', straw: '#d8b468', strawDark: '#8a6a2a', rope: '#e8d8a8', ropeDark: '#a8925a', paper: '#ffffff', eye: '#ffd76a', star: '#ffffff', claw: '#e8e0c8', rock: '#7a7468', rockShade: '#4a463e', magic: '#ffd76a' },
    moves: { light: 'stomp', heavy: 'throw' },
    back(ctx, J) {
      const p = this.prop, pal = this.pal, sc = J.shC, bot = J.pelvis.y + 8, w0 = p.sw + 6, w1 = p.sw + 13;
      blob(ctx, () => {
        ctx.moveTo(sc.x - w0, sc.y - 2); ctx.quadraticCurveTo(sc.x, sc.y - 8, sc.x + w0, sc.y - 2); ctx.lineTo(J.pelvis.x + w1, bot);
        for (let i = 0; i <= 12; i++) ctx.lineTo(J.pelvis.x + w1 - (2 * w1 * i) / 12, bot + (i % 2 ? 6 : 0));
        ctx.closePath();
      }, pal.straw, pal.strawDark, 2);
      for (let i = 0; i < 11; i++) { const u = -1 + (2 * i) / 10; stroke(ctx, () => { ctx.moveTo(sc.x + u * w0, sc.y); ctx.lineTo(J.pelvis.x + u * w1, bot + 2); }, pal.strawDark, LW * 0.6, 0.6); }
      for (let i = 0; i < 8; i++) { const v = (i * 0.37 + 0.1) % 1, u = Math.sin(i * 2.3 + 1); sparkle(ctx, lerp(sc.x, J.pelvis.x, v) + u * (w0 + v * 7), lerp(sc.y + 4, bot - 4, v), 1.4 + (i % 3) * 0.5, pal.star, 0.45 + 0.5 * Math.sin(J.t * 2 + i)); }
    },
    trunk(ctx, J) {
      const pal = this.pal, p = this.prop;
      const F = trunk(ctx, this, J, { cage: 0.55, ribs: 0, waist: true, waistTop: 0.75, chest: 1.0 });
      for (let i = 0; i < 12; i++) { const y = lerp(F.top + 3, F.bot - 3, (i * 0.31) % 1), x = F.xAt(y) + Math.sin(i * 1.9) * p.sw * 0.7; dot(ctx, x, y, 0.5 + (i % 2) * 0.3, '#c8d0ff', 0.75); }
      // The sacred rope, twisted, with white paper zigzags hanging from it.
      const y = lerp(F.top, F.bot, 0.86), x = F.xAt(y), w = p.hw + 6;
      blob(ctx, () => capsule(ctx, P(x - w, y - 1), P(x + w, y + 1), 2.3, 2.3), pal.rope, pal.ropeDark, 0.6);
      for (let i = 0; i < 6; i++) { const xx = x - w + (2 * w * (i + 0.5)) / 6; stroke(ctx, () => { ctx.moveTo(xx - 1.2, y - 1.7); ctx.lineTo(xx + 1.2, y + 1.7); }, pal.ropeDark, LW * 0.6, 0.85); }
      for (const sd of [-0.6, 0, 0.6]) {
        const sx = x + sd * w, sy = y + 2.2;
        blob(ctx, () => { ctx.moveTo(sx - 1.3, sy); ctx.lineTo(sx + 1.3, sy); ctx.lineTo(sx + 1.3, sy + 2.4); ctx.lineTo(sx - 0.4, sy + 2.4); ctx.lineTo(sx - 0.4, sy + 4.8); ctx.lineTo(sx + 1.3, sy + 4.8); ctx.lineTo(sx + 1.3, sy + 7.2); ctx.lineTo(sx - 1.3, sy + 7.2); ctx.closePath(); }, pal.paper, null, 0, LW * 0.5);
      }
      // The cape's straw over each shoulder.
      for (const sd of [-1, 1]) {
        const s = J.sh[sd > 0 ? 1 : 0];
        blob(ctx, () => { ctx.moveTo(s.x - sd * 6, s.y - 3); ctx.quadraticCurveTo(s.x + sd * 6, s.y - 5, s.x + sd * 8, s.y + 4); for (let i = 0; i <= 5; i++) ctx.lineTo(s.x + sd * (8 - i * 2.8), s.y + 6 + (i % 2 ? 3.5 : 0)); ctx.closePath(); }, pal.straw, pal.strawDark, 1);
      }
      return F;
    },
    head(ctx, J, A, st, r) {
      const pal = this.pal, t = J.t;
      for (let i = -2; i <= 2; i++) { const bx = i * r * 0.28; blob(ctx, () => { ctx.moveTo(bx - r * 0.2, r * 0.5); ctx.lineTo(bx, r * (1.25 + 0.14 * (2 - Math.abs(i)))); ctx.lineTo(bx + r * 0.2, r * 0.5); ctx.closePath(); }, '#2e5a3a', '#1a3a24', 0.3, LW * 0.7); }
      blob(ctx, () => ctx.ellipse(0, 0, r * 0.95, r * 1.05, 0, 0, TAU), vgrad(ctx, -r, r, '#5a6090', '#2a2e52'), pal.shade, 1.2);
      stroke(ctx, () => { ctx.moveTo(-r * 0.72, -r * 0.5); ctx.lineTo(-r * 0.45, -r * 0.2); ctx.lineTo(-r * 0.58, r * 0.15); }, INK(), LW * 0.6, 0.6);
      stroke(ctx, () => { ctx.moveTo(r * 0.6, r * 0.25); ctx.lineTo(r * 0.42, r * 0.45); }, INK(), LW * 0.6, 0.5);
      blob(ctx, () => { ctx.moveTo(-r * 0.92, -r * 0.28); ctx.quadraticCurveTo(0, -r * 0.64, r * 0.92, -r * 0.28); ctx.lineTo(r * 0.82, -r * 0.1); ctx.quadraticCurveTo(0, -r * 0.4, -r * 0.82, -r * 0.1); ctx.closePath(); }, '#262a4c', null, 0, LW * 0.8);
      sockets(ctx, J, A, 0, r * 0.02, r * 0.26, r * 0.9, { col: pal.eye, tall: 1.0, wide: 1.15, pupil: 0.42, seed: 3 });
      grin(ctx, 0, r * 0.55, r * 0.6, J.mouth, { teeth: 6, curve: -0.2, inside: '#120a20', glow: J.charge > 0.1 ? pal.eye : null });
      // The straw hat, wider every stage, a shrine's red ridge on top and a star over it.
      const W = r * (1.6 + st * 0.18), hy = -r * 0.75;
      blob(ctx, () => { ctx.moveTo(-W, hy + r * 0.25); ctx.quadraticCurveTo(-W * 0.4, hy - r * 0.55, 0, hy - r * 0.95); ctx.quadraticCurveTo(W * 0.4, hy - r * 0.55, W, hy + r * 0.25); ctx.quadraticCurveTo(0, hy + r * 0.05, -W, hy + r * 0.25); ctx.closePath(); }, vgrad(ctx, hy - r, hy + r * 0.3, '#f0d088', '#a8843a'), pal.strawDark, 1);
      for (let i = 1; i < 8; i++) { const u = -1 + (2 * i) / 8; stroke(ctx, () => { ctx.moveTo(0, hy - r * 0.9); ctx.lineTo(u * W, hy + r * 0.2); }, pal.strawDark, LW * 0.5, 0.6); }
      blob(ctx, () => { ctx.moveTo(-r * 0.35, hy - r * 0.9); ctx.lineTo(r * 0.35, hy - r * 0.9); ctx.lineTo(r * 0.55, hy - r * 1.15); ctx.lineTo(-r * 0.55, hy - r * 1.15); ctx.closePath(); }, '#c8282a', '#8a1a1a', 0.3, LW * 0.6);
      sparkle(ctx, 0, hy - r * 1.4, r * 0.32, '#ffd76a', 0.6 + 0.4 * Math.sin(t * 3));
    },
  };

  // The Lotus Colossus, Godly: a temple giant of bronze gone green in patches, a bell ringing in its open
  // chest, a ring of lotus petals behind its shoulders, and a lotus bud for a crown that opens as it casts.
  SPEC.lotus_colossus = {
    scale: 1.1, seed: 4.4, fingerLen: 1.1, aura: '#ffe9a0',
    prop: prop({ thigh: 22, shin: 22, upper: 26, fore: 28, torso: 36, neck: 3, headR: 9, sw: 15, hw: 8, fw: 10, armW: 5, foreW: 5.4, legW: 6.4, calfW: 6, hand: 11.5, foot: 8.5, traps: 5, delt: 1 }),
    pal: { skin: '#c8963a', shade: '#7a5418', limb: '#b8862e', hand: '#a87a28', ink: '#1a1006', patina: '#5ab898', patinaDark: '#2e7a62', petal: '#ffb8d8', petalDark: '#d86a9a', petalIn: '#fff0f6', bell: '#d8a848', bellDark: '#8a6420', eye: '#fff6c8', magic: '#ffe9a0', trail: '#ffe9a0' },
    moves: { light: 'clap', heavy: 'cast', third: 'roar' },
    back(ctx, J) {
      const pal = this.pal, c = P(J.shC.x, J.shC.y - 4), R = this.prop.sw + 10, t = J.t;
      glow(ctx, c.x, c.y, R * 1.3, pal.magic, 0.25 + 0.15 * Math.sin(t * 1.4) + J.charge * 0.3);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + t * 0.1; ell(ctx, c.x + Math.cos(a) * R, c.y + Math.sin(a) * R * 0.9, 3.4, 1.9, i % 2 ? pal.petal : pal.petalIn, LW * 0.6, a, pal.petalDark); }
    },
    trunk(ctx, J) {
      const pal = this.pal, p = this.prop, t = J.t;
      const F = trunk(ctx, this, J, { cage: 0.5, ribs: 0, waist: true, waistTop: 0.7 });
      for (const [u, v, rr] of [[-0.5, 0.22, 3], [0.6, 0.38, 2.4], [-0.25, 0.76, 2.2], [0.4, 0.9, 1.8]]) { const y = lerp(F.top, F.bot, v); ell(ctx, F.xAt(y) + u * p.sw, y, rr, rr * 0.7, pal.patina, 0, u); }
      const by = lerp(F.top, F.cageB, 0.55), bx = F.xAt(by), sw = Math.sin(t * 2) * 0.12 + J.charge * Math.sin(t * 20) * 0.2;
      blob(ctx, () => ctx.ellipse(bx, by, 6.5, 7.5, 0, 0, TAU), '#2a1a0a', null, 0, LW);
      glow(ctx, bx, by + 2, 8 + J.charge * 10, pal.magic, 0.3 + J.charge * 0.5);
      ctx.save(); ctx.translate(bx, by - 5); ctx.rotate(sw);
      blob(ctx, () => { ctx.moveTo(-1, 0); ctx.lineTo(1, 0); ctx.lineTo(1, 2); ctx.quadraticCurveTo(4.5, 3, 4.8, 9); ctx.lineTo(-4.8, 9); ctx.quadraticCurveTo(-4.5, 3, -1, 2); ctx.closePath(); }, pal.bell, pal.bellDark, 0.8, LW * 0.8);
      for (const yy of [5, 7.4]) stroke(ctx, () => { ctx.moveTo(-4.2, yy); ctx.lineTo(4.2, yy); }, pal.bellDark, LW * 0.5, 0.8);
      ctx.restore();
      const y2 = lerp(F.top, F.bot, 0.88), x2 = F.xAt(y2);
      blob(ctx, () => capsule(ctx, P(x2 - p.hw - 4, y2 - 2), P(x2 + p.hw + 4, y2 + 1), 2, 2), pal.patina, pal.patinaDark, 0.5);
      return F;
    },
    armDeco(ctx, J, k) { const c = mixP(J.elbow[k], J.hand[k], 0.75); blob(ctx, () => capsule(ctx, P(c.x - 2.4, c.y), P(c.x + 2.4, c.y), 1.2, 1.2), '#ffe08a', '#a8842a', 0.3, LW * 0.6); },
    head(ctx, J, A, st, r) {
      const pal = this.pal, open = clamp(0.15 + J.mouth * 0.6 + J.charge * 0.4, 0, 1);
      blob(ctx, () => ctx.ellipse(0, r * 0.15, r * 0.78, r * 0.95, 0, 0, TAU), vgrad(ctx, -r, r, '#e8b858', '#8a5e1a'), pal.shade, 1.2);
      for (const sd of [-1, 1]) {
        if (open < 0.45) stroke(ctx, () => { ctx.moveTo(sd * r * 0.5, r * 0.02); ctx.quadraticCurveTo(sd * r * 0.3, r * 0.16, sd * r * 0.1, r * 0.02); }, INK(), LW * 1.1);
        else { glow(ctx, sd * r * 0.3, r * 0.05, r * 0.5, pal.eye, open); ell(ctx, sd * r * 0.3, r * 0.05, r * 0.16, r * 0.1 * open, pal.eye, LW * 0.6); }
      }
      dot(ctx, 0, -r * 0.25, r * 0.08, '#ff5a7a', 1);
      stroke(ctx, () => { ctx.moveTo(-r * 0.18, r * 0.55); ctx.quadraticCurveTo(0, r * (0.6 + J.mouth * 0.2), r * 0.18, r * 0.55); }, INK(), LW * 0.9);
      const n = 7;
      for (let i = 0; i < n; i++) {
        const f = i / (n - 1) - 0.5, a = -Math.PI / 2 + f * (0.9 + open * 1.6), L = r * (1.1 + st * 0.12) * (1 - Math.abs(f) * 0.3);
        ctx.save(); ctx.translate(Math.cos(a) * r * 0.3, -r * 0.65 + Math.sin(a) * r * 0.15); ctx.rotate(a + Math.PI / 2);
        blob(ctx, () => { ctx.moveTo(0, 0); ctx.quadraticCurveTo(-L * 0.32, -L * 0.5, 0, -L); ctx.quadraticCurveTo(L * 0.32, -L * 0.5, 0, 0); ctx.closePath(); }, vgrad(ctx, -L, 0, pal.petalIn, pal.petal), pal.petalDark, 0.5, LW * 0.7);
        ctx.restore();
      }
      if (open > 0.4) { glow(ctx, 0, -r * 1.2, r * 1.2, pal.magic, open * 0.6); sparkle(ctx, 0, -r * 1.25, r * 0.4 * open, '#ffffff', open); }
    },
  };

  // ------------------------------------------------------------------ World 11: the mutant Earth giants
  // The Rhino Bulwark, Legendary: a giant of armoured grey hide in folds and saddle plates, a scar across
  // its chest, a rhino's long head with a horn longer every stage, and small furious red eyes.
  SPEC.rhino_bulwark = {
    scale: 1.12, seed: 5.2, fingers: 3, fingerLen: 0.8, toes: 3, aura: '#c8c0b0',
    prop: prop({ thigh: 21, shin: 20, upper: 25, fore: 26, torso: 36, neck: 2, headR: 10, sw: 18, hw: 10, fw: 12, armW: 7.4, bicep: 8, foreW: 8, legW: 8.6, calfW: 8, hand: 12, foot: 10, traps: 9, delt: 1.3 }),
    pal: { skin: '#8a8a90', shade: '#4e4e58', limb: '#808088', hand: '#6a6a72', ink: '#0e0e12', plate: '#a8a4a0', plateDark: '#62605c', horn: '#e8dcc0', hornDark: '#a8946a', eye: '#ff4a3a', scar: '#c86a6a', claw: '#3a3430' },
    moves: { light: 'reach', heavy: 'pounce' },
    trunk(ctx, J) {
      const pal = this.pal, p = this.prop;
      const F = trunk(ctx, this, J, { cage: 0.6, ribs: 0, waist: true, waistTop: 0.85, chest: 1.05 });
      for (let i = 0; i < 4; i++) { const y = lerp(F.top + 4, F.bot - 2, i / 3.4), x = F.xAt(y), w = p.sw * (1 - i * 0.12); stroke(ctx, () => { ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y + 3.5, x + w, y); }, pal.shade, LW * 1.3, 0.85); }
      for (const sd of [-1, 1]) {
        const s = J.sh[sd > 0 ? 1 : 0];
        blob(ctx, () => { ctx.moveTo(s.x - sd * 7, s.y - 2); ctx.quadraticCurveTo(s.x + sd * 2, s.y - 9, s.x + sd * 10, s.y - 1); ctx.quadraticCurveTo(s.x + sd * 11, s.y + 5, s.x + sd * 6, s.y + 7); ctx.quadraticCurveTo(s.x, s.y + 3, s.x - sd * 7, s.y - 2); ctx.closePath(); }, pal.plate, pal.plateDark, 1.2, LW * 1.1);
        for (let i = 0; i < 3; i++) dot(ctx, s.x + sd * (1 + i * 3), s.y - 2 - (i % 2), 0.8, '#e8e0d0', 0.9);
      }
      stroke(ctx, () => { ctx.moveTo(F.xAt(F.top + 6) - 8, F.top + 5); ctx.lineTo(F.xAt(F.top + 14) + 6, F.top + 15); }, pal.scar, LW * 1.2, 0.9);
      for (let i = 0; i < 3; i++) { const q = mixP(P(F.xAt(F.top + 6) - 8, F.top + 5), P(F.xAt(F.top + 14) + 6, F.top + 15), (i + 0.5) / 3); stroke(ctx, () => { ctx.moveTo(q.x - 1, q.y + 1.5); ctx.lineTo(q.x + 1, q.y - 1.5); }, pal.scar, LW * 0.7, 0.8); }
      return F;
    },
    armDeco(ctx, J, k) { const c = mixP(J.elbow[k], J.hand[k], 0.55), sd = k ? 1 : -1; blob(ctx, () => { ctx.moveTo(c.x - 4, c.y - 3); ctx.lineTo(c.x + 4, c.y - 3); ctx.lineTo(c.x + sd * 5, c.y + 3); ctx.lineTo(c.x - sd * 3, c.y + 3); ctx.closePath(); }, this.pal.plate, this.pal.plateDark, 0.6, LW * 0.8); },
    head(ctx, J, A, st, r) {
      const pal = this.pal;
      for (const sd of [-1, 1]) blob(ctx, () => { ctx.moveTo(sd * r * 0.55, -r * 0.55); ctx.quadraticCurveTo(sd * r * 1.15, -r * 1.05, sd * r * 0.95, -r * 0.4); ctx.closePath(); }, pal.skin, pal.shade, 0.6, LW * 0.8);
      blob(ctx, () => { ctx.moveTo(-r * 0.75, -r * 0.5); ctx.quadraticCurveTo(-r * 0.95, r * 0.3, -r * 0.55, r * 1.05); ctx.quadraticCurveTo(0, r * 1.3, r * 0.55, r * 1.05); ctx.quadraticCurveTo(r * 0.95, r * 0.3, r * 0.75, -r * 0.5); ctx.quadraticCurveTo(0, -r * 0.95, -r * 0.75, -r * 0.5); ctx.closePath(); }, vgrad(ctx, -r, r * 1.2, '#a0a0a8', '#5a5a64'), pal.shade, 1.3);
      for (let i = 0; i < 3; i++) stroke(ctx, () => { ctx.moveTo(-r * 0.45, r * (0.1 + i * 0.2)); ctx.quadraticCurveTo(0, r * (0.18 + i * 0.2), r * 0.45, r * (0.1 + i * 0.2)); }, pal.shade, LW * 0.7, 0.6);
      sockets(ctx, J, A, 0, -r * 0.15, r * 0.16, r * 1.05, { col: pal.eye, tall: 0.8, slant: 0.35, pupil: 0.45, seed: 5 });
      for (const sd of [-1, 1]) { ell(ctx, sd * r * 0.28, r * 1.0, r * 0.1, r * 0.06, '#1a1a1e', LW * 0.5); if (J.charge > 0.2) glow(ctx, sd * r * 0.35, r * 1.15, r * 0.45, '#ffffff', J.charge * 0.45); }
      const Hh = r * (1.3 + st * 0.2);
      blob(ctx, () => { ctx.moveTo(-r * 0.28, r * 0.75); ctx.quadraticCurveTo(-r * 0.2, r * 0.2 - Hh * 0.5, r * 0.05, r * 0.6 - Hh); ctx.quadraticCurveTo(r * 0.12, r * 0.2 - Hh * 0.4, r * 0.28, r * 0.75); ctx.closePath(); }, vgrad(ctx, r * 0.6 - Hh, r * 0.8, '#fff6e0', pal.hornDark), pal.hornDark, 0.6, LW);
      blob(ctx, () => { ctx.moveTo(-r * 0.18, r * 0.12); ctx.quadraticCurveTo(-r * 0.1, -r * 0.35, r * 0.05, -r * 0.45); ctx.quadraticCurveTo(r * 0.08, -r * 0.2, r * 0.18, r * 0.12); ctx.closePath(); }, pal.horn, pal.hornDark, 0.4, LW * 0.8);
      grin(ctx, 0, r * 1.15, r * 0.35, J.mouth * 0.6, { teeth: 4, curve: 0.2, sharp: true, inside: '#2a0a0a' });
    },
  };

  // The Silverback, Godly: a gorilla of a giant with arms like tree trunks, a silver saddle of fur across
  // its back, a crested skull, a heavy brow over amber eyes and a muzzle full of fangs. It beats its chest.
  SPEC.silverback = {
    scale: 1.14, seed: 6.1, fingers: 4, fingerLen: 0.85, toes: 4, aura: '#d8d8e8',
    prop: prop({ thigh: 18, shin: 17, upper: 30, fore: 32, torso: 38, neck: 0, headR: 9, sw: 19, hw: 9, fw: 12, armW: 8.5, bicep: 9.6, foreW: 9.6, legW: 7.6, calfW: 7, hand: 14, foot: 10, traps: 10, delt: 1.35, belly: 13 }),
    pal: { skin: '#36363e', shade: '#16161a', limb: '#303038', hand: '#26262c', ink: '#050508', silver: '#c8c8d4', silverDark: '#8a8a98', face: '#3a3238', faceDark: '#1e181c', eye: '#ffb030', claw: '#d8d0c0', chest: '#3a3440' },
    moves: { light: 'slam2', heavy: 'drum' },
    back(ctx, J) {
      const pal = this.pal, p = this.prop, sc = J.shC;
      blob(ctx, () => { ctx.moveTo(sc.x - p.sw - 4, sc.y + 2); ctx.quadraticCurveTo(sc.x, sc.y - p.traps - 6, sc.x + p.sw + 4, sc.y + 2); ctx.lineTo(J.pelvis.x + p.hw + 6, J.pelvis.y - 4); ctx.lineTo(J.pelvis.x - p.hw - 6, J.pelvis.y - 4); ctx.closePath(); }, pal.silver, pal.silverDark, 1.5);
    },
    trunk(ctx, J) {
      const pal = this.pal, p = this.prop, t = J.t;
      const F = trunk(ctx, this, J, { cage: 0.55, ribs: 0, waist: true, waistTop: 0.9, chest: 1.08 });
      for (const sd of [-1, 1]) { const y = F.top + (F.cageB - F.top) * 0.42, x = F.xAt(y) + sd * p.sw * 0.42; ell(ctx, x, y, p.sw * 0.42, (F.cageB - F.top) * 0.3, pal.chest, LW * 0.8, sd * 0.2, pal.faceDark); }
      for (const k of [0, 1]) tufts(ctx, J.sh[k], J.elbow[k], p.armW * 0.9, pal.skin, 3, t);
      // (The silver saddle wraps over its shoulders and runs down both flanks, so it shows from the front.)
      const a = J.sh[0], b = J.sh[1], sc = J.shC, hg = p.traps;
      blob(ctx, () => { ctx.moveTo(a.x - 2, a.y + 1); ctx.bezierCurveTo(a.x, a.y - hg, sc.x - p.sw * 0.5, sc.y - hg * 1.2, sc.x, sc.y - hg * 1.2); ctx.bezierCurveTo(sc.x + p.sw * 0.5, sc.y - hg * 1.2, b.x, b.y - hg, b.x + 2, b.y + 1); ctx.bezierCurveTo(b.x, b.y - hg * 0.45, sc.x + p.sw * 0.4, sc.y - hg * 0.65, sc.x, sc.y - hg * 0.65); ctx.bezierCurveTo(sc.x - p.sw * 0.4, sc.y - hg * 0.65, a.x, a.y - hg * 0.45, a.x - 2, a.y + 1); ctx.closePath(); }, vgrad(ctx, sc.y - hg * 1.2, a.y, '#e8e8f0', pal.silverDark), null, 0, LW * 0.8);
      for (const sd of [-1, 1]) {
        const y0 = lerp(F.top, F.bot, 0.42), y1 = lerp(F.top, F.bot, 0.95), x0 = F.xAt(y0) + sd * (p.sw * 0.95), x1 = F.xAt(y1) + sd * (p.hw + 2);
        blob(ctx, () => { ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + sd * 1.5, (y0 + y1) / 2, x1, y1); ctx.quadraticCurveTo(lerp(x0, x1, 0.5) - sd * 3.5, (y0 + y1) / 2, x0, y0); ctx.closePath(); }, pal.silver, pal.silverDark, 0.5, LW * 0.6);
      }
      return F;
    },
    head(ctx, J, A, st, r) {
      const pal = this.pal;
      blob(ctx, () => { ctx.moveTo(-r * 0.8, -r * 0.1); ctx.bezierCurveTo(-r * 0.75, -r * (1.25 + st * 0.04), -r * 0.2, -r * (1.45 + st * 0.05), 0, -r * (1.45 + st * 0.05)); ctx.bezierCurveTo(r * 0.2, -r * (1.45 + st * 0.05), r * 0.75, -r * (1.25 + st * 0.04), r * 0.8, -r * 0.1); ctx.closePath(); }, pal.skin, pal.shade, 1);
      blob(ctx, () => ctx.ellipse(0, r * 0.15, r * 0.95, r * 0.95, 0, 0, TAU), pal.skin, pal.shade, 1.2);
      blob(ctx, () => { ctx.moveTo(-r * 0.7, -r * 0.05); ctx.quadraticCurveTo(-r * 0.75, r * 0.85, 0, r * 1.05); ctx.quadraticCurveTo(r * 0.75, r * 0.85, r * 0.7, -r * 0.05); ctx.quadraticCurveTo(0, -r * 0.2, -r * 0.7, -r * 0.05); ctx.closePath(); }, vgrad(ctx, -r * 0.2, r, '#4a4048', pal.faceDark), null, 0, LW);
      sockets(ctx, J, A, 0, r * 0.08, r * 0.17, r * 0.62, { col: pal.eye, tall: 0.9, slant: -0.2, pupil: 0.5, seed: 6 });
      blob(ctx, () => { ctx.moveTo(-r * 0.78, -r * 0.08); ctx.quadraticCurveTo(0, -r * 0.42, r * 0.78, -r * 0.08); ctx.lineTo(r * 0.7, r * 0.05); ctx.quadraticCurveTo(0, -r * 0.2, -r * 0.7, r * 0.05); ctx.closePath(); }, '#141014', null, 0, LW * 0.8);
      blob(ctx, () => { ctx.moveTo(-r * 0.22, r * 0.32); ctx.quadraticCurveTo(0, r * 0.22, r * 0.22, r * 0.32); ctx.quadraticCurveTo(r * 0.28, r * 0.48, 0, r * 0.5); ctx.quadraticCurveTo(-r * 0.28, r * 0.48, -r * 0.22, r * 0.32); ctx.closePath(); }, '#1a1418', null, 0, LW * 0.6);
      grin(ctx, 0, r * 0.75, r * 0.42, 0.25 + J.mouth * 0.9, { teeth: 6, curve: 0.25, sharp: true, inside: '#3a0a0e', tooth: '#f0e6d0' });
    },
  };

  // The Cobra Matriarch, Dark Matter: a serpent queen on two legs, emerald scales banded in gold, a pale
  // belly of broad plates, a tail coiling behind her, a hood that flares wider as she strikes with its
  // two dark eye-marks, slit yellow eyes, fangs dripping venom and a forked tongue that never stops.
  SPEC.cobra_matriarch = {
    scale: 1.1, seed: 7.3, fingers: 4, fingerLen: 1.25, toes: 3, aura: '#9aff6a',
    prop: prop({ thigh: 23, shin: 23, upper: 27, fore: 29, torso: 38, neck: 7, headR: 8, sw: 13, hw: 7, fw: 9, armW: 4.4, foreW: 4.6, legW: 5.4, calfW: 5, hand: 11, foot: 8 }),
    pal: { skin: '#1e5a3a', shade: '#0e3020', limb: '#1a5234', hand: '#164a2e', ink: '#04120a', belly: '#e8d890', bellyDark: '#a89a4a', band: '#ffd24a', hoodIn: '#e8d890', mark: '#0a1a10', eye: '#ffe82a', venom: '#9aff6a', claw: '#e8e0b0', tongue: '#ff3a5a' },
    moves: { light: 'bite', heavy: 'roar' },
    back(ctx, J) {
      const pal = this.pal, t = J.t, pe = J.pelvis, pts = [];
      for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push(P(pe.x + Math.sin(k * 5 + t * 1.2) * (5 + k * 9) + k * 20, pe.y + k * (-pe.y - 2) * 0.92)); }
      const ws = pts.map((_, i) => 5.5 * (1 - i / 9) + 0.6);
      limb(ctx, pts, ws, pal.skin, pal.shade);
      for (let i = 1; i < 8; i += 2) { const q = pts[i]; stroke(ctx, () => { ctx.moveTo(q.x - ws[i], q.y); ctx.lineTo(q.x + ws[i], q.y); }, pal.band, LW * 0.9, 0.85); }
    },
    trunk(ctx, J) {
      const pal = this.pal, p = this.prop, n = 9;
      const F = trunk(ctx, this, J, { cage: 0.55, ribs: 0, waist: true, waistTop: 0.55 });
      for (let i = 0; i < n; i++) {
        const y0 = lerp(F.top + 3, F.bot - 2, i / n), y1 = lerp(F.top + 3, F.bot - 2, (i + 1) / n), x = F.xAt((y0 + y1) / 2), w = p.sw * (0.55 - i * 0.025);
        blob(ctx, () => { ctx.moveTo(x - w, y0); ctx.lineTo(x + w, y0); ctx.quadraticCurveTo(x + w * 0.95, y1, x, y1 + 0.8); ctx.quadraticCurveTo(x - w * 0.95, y1, x - w, y0); ctx.closePath(); }, pal.belly, pal.bellyDark, 0.4, LW * 0.6);
      }
      for (const v of [0.12, 0.93]) { const y = lerp(F.top, F.bot, v), x = F.xAt(y); stroke(ctx, () => { ctx.moveTo(x - p.sw * 0.95, y); ctx.quadraticCurveTo(x, y + 2, x + p.sw * 0.95, y); }, pal.band, LW * 1.4, 0.9); }
      return F;
    },
    legDeco(ctx, J, k) { for (let i = 1; i < 4; i++) { const c = mixP(J.knee[k], J.ankle[k], i / 4); stroke(ctx, () => { ctx.moveTo(c.x - 2.6, c.y); ctx.lineTo(c.x + 2.6, c.y); }, this.pal.band, LW * 0.7, 0.7); } },
    handDeco(ctx, J, k) { if (J.charge > 0.2) drip(ctx, J.hand[k].x, J.hand[k].y + 3, J.t, k * 0.7, this.pal.venom); },
    head(ctx, J, A, st, r) {
      const pal = this.pal, t = J.t, flare = 0.8 + 0.3 * Math.max(J.charge, 0.25) + st * 0.05, HW = r * 2.5 * flare, top = -r * 1.0, mid = r * 0.75, bot = r * 2.3;
      const hood = (k) => {
        const w = HW * k, tp = mid + (top - mid) * k, bt = mid + (bot - mid) * Math.min(1, k * 1.05), nk = r * 0.5 * k;
        ctx.moveTo(0, tp); ctx.bezierCurveTo(w * 0.6, tp, w, mid - r * 1.1 * k, w, mid); ctx.bezierCurveTo(w, mid + r * 0.9 * k, nk * 2, bt - r * 0.6 * k, nk, bt);
        ctx.lineTo(-nk, bt); ctx.bezierCurveTo(-nk * 2, bt - r * 0.6 * k, -w, mid + r * 0.9 * k, -w, mid); ctx.bezierCurveTo(-w, mid - r * 1.1 * k, -w * 0.6, tp, 0, tp); ctx.closePath();
      };
      blob(ctx, () => hood(1), vgrad(ctx, top, bot, '#3a9a5a', pal.shade), pal.shade, 1.6, LW * 1.1);
      blob(ctx, () => hood(0.74), vgrad(ctx, top, bot, pal.hoodIn, '#c8b860'), '#a8984a', 0.8, LW * 0.6);
      // (The broad pale scales across the inside of the hood, and the two dark eye-marks that frighten.)
      for (let i = 0; i < 6; i++) { const y = lerp(top * 0.6 + mid * 0.4, bot * 0.9, i / 5), w = HW * 0.7 * Math.sqrt(Math.max(0.05, 1 - Math.pow((y - mid) / (y < mid ? mid - top : bot - mid), 2))); stroke(ctx, () => { ctx.moveTo(-w, y); ctx.quadraticCurveTo(0, y + r * 0.2, w, y); }, pal.bellyDark, LW * 0.6, 0.6); }
      for (const sd of [-1, 1]) { const ex = sd * HW * 0.62; ell(ctx, ex, mid, r * 0.42, r * 0.55, pal.mark, LW * 0.6); ell(ctx, ex, mid, r * 0.2, r * 0.28, pal.band, 0); glow(ctx, ex, mid, r * 0.5, pal.venom, 0.15 + J.charge * 0.4); }
      blob(ctx, () => { ctx.moveTo(-r * 0.8, -r * 0.4); ctx.quadraticCurveTo(-r * 0.95, r * 0.5, -r * 0.35, r * 1.0); ctx.quadraticCurveTo(0, r * 1.15, r * 0.35, r * 1.0); ctx.quadraticCurveTo(r * 0.95, r * 0.5, r * 0.8, -r * 0.4); ctx.quadraticCurveTo(0, -r * 0.85, -r * 0.8, -r * 0.4); ctx.closePath(); }, vgrad(ctx, -r, r, '#2e8a50', '#123a24'), pal.shade, 1);
      for (const [x, y] of [[-0.35, -0.4], [0.35, -0.4], [0, -0.55], [-0.2, -0.1], [0.2, -0.1]]) ell(ctx, x * r, y * r, r * 0.16, r * 0.12, '#3a9a5a', LW * 0.4);
      sockets(ctx, J, A, 0, r * 0.05, r * 0.2, r * 0.95, { col: pal.eye, tall: 1.0, slant: 0.45, pupil: 0.3, slit: true, seed: 7, sock: '#1a1a04' });
      const gape = J.mouth;
      grin(ctx, 0, r * 0.72, r * 0.45, gape * 1.2, { teeth: 2, curve: 0.1, sharp: true, inside: '#4a0a1a', tooth: '#ffffff', glow: gape > 0.4 ? pal.venom : null });
      const fl = Math.max(0, Math.sin(t * 5.3)) * (1 - Math.min(1, gape));
      if (fl > 0.4 || gape > 0.5) { const L = r * (0.5 + fl * 0.6 + gape * 0.5); stroke(ctx, () => { ctx.moveTo(0, r * 0.8); ctx.lineTo(0, r * 0.8 + L); ctx.lineTo(-r * 0.12, r * 0.8 + L + r * 0.18); ctx.moveTo(0, r * 0.8 + L); ctx.lineTo(r * 0.12, r * 0.8 + L + r * 0.18); }, pal.tongue, LW * 0.9, 1); }
      if (gape > 0.3) for (const sd of [-1, 1]) drip(ctx, sd * r * 0.3, r * 0.95, t, sd + 1, pal.venom, 7);
    },
  };

  // The Mantis Reaver, Dark Matter: long-legged and green, a segmented thorax with a spined ridge, two
  // pairs of veined wings trembling behind it, a triangular head with huge faceted eyes and mandibles,
  // and serrated scythes folded along its forearms that swing out as it strikes.
  SPEC.mantis_reaver = {
    scale: 1.08, seed: 8.6, fingers: 2, fingerLen: 0.7, toes: 2, aura: '#c8ff6a',
    prop: prop({ thigh: 26, shin: 27, upper: 26, fore: 24, torso: 34, neck: 6, headR: 8, sw: 11, hw: 6, fw: 10, armW: 3.6, foreW: 4.6, legW: 4.2, calfW: 3.6, hand: 8, foot: 7 }),
    pal: { skin: '#7ac84a', shade: '#3a6a22', limb: '#6ab840', hand: '#5aa236', ink: '#0a1406', chitin: '#9ae060', dark: '#2a4a18', blade: '#e8fff0', bladeDark: '#7aa888', eye: '#ff2a4a', eyeShell: '#3a8a2a', wing: 'rgba(200,255,200,0.35)', claw: '#1a2a10' },
    moves: { light: 'sweep', heavy: 'crush' },
    back(ctx, J) {
      const pal = this.pal, sc = J.shC, t = J.t;
      for (const sd of [-1, 1]) for (const [k, L] of [[0, 1], [1, 0.8]]) {
        const tr = Math.sin(t * 30 + k) * 0.03 * (J.charge > 0.2 ? 1 : 0.2), a = sd * (0.85 + k * 0.5) - Math.PI / 2 + tr * sd, len = 46 * L;
        ctx.save(); ctx.translate(sc.x + sd * 4, sc.y + 6); ctx.rotate(a + Math.PI / 2);
        blob(ctx, () => ctx.ellipse(0, -len / 2, 7 * L, len / 2, 0, 0, TAU), pal.wing, null, 0, LW * 0.7);
        for (let i = -1; i <= 1; i++) stroke(ctx, () => { ctx.moveTo(0, 0); ctx.quadraticCurveTo(i * 4 * L, -len * 0.5, i * 2 * L, -len * 0.95); }, '#4a8a3a', LW * 0.45, 0.6);
        ctx.restore();
      }
    },
    trunk(ctx, J) {
      const pal = this.pal, p = this.prop;
      const F = trunk(ctx, this, J, { cage: 0.5, ribs: 0, waist: true, waistTop: 0.35 });
      for (let i = 0; i < 5; i++) { const y = lerp(F.top + 3, F.cageB + 4, i / 4), x = F.xAt(y), w = p.sw * (0.85 - i * 0.08); stroke(ctx, () => { ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y + 2.4, x + w, y); }, pal.dark, LW * 0.9, 0.8); }
      for (let i = 0; i < 4; i++) { const y = lerp(F.top + 2, F.cageB, i / 3), x = F.xAt(y); blob(ctx, () => { ctx.moveTo(x - 1.2, y + 1); ctx.lineTo(x, y - 2.6); ctx.lineTo(x + 1.2, y + 1); ctx.closePath(); }, pal.chitin, null, 0, LW * 0.5); }
      return F;
    },
    legDeco(ctx, J, k) { for (let i = 1; i < 4; i++) { const c = mixP(J.knee[k], J.ankle[k], i / 4), sd = k ? 1 : -1; blob(ctx, () => { ctx.moveTo(c.x, c.y - 1); ctx.lineTo(c.x + sd * 3, c.y + 0.5); ctx.lineTo(c.x, c.y + 1); ctx.closePath(); }, this.pal.dark, null, 0, LW * 0.4); } },
    handDeco(ctx, J, k) {
      const pal = this.pal, sd = k ? 1 : -1, el = J.elbow[k], hd = J.hand[k];
      const ux = hd.x - el.x, uy = hd.y - el.y, open = J.M ? Math.max(J.M.w, J.M.s) : 0.08, len = this.prop.fore * 0.78 + 2.5 * (J.st || 1);
      const a0 = Math.atan2(-uy, -ux) + sd * 0.25, a1 = Math.atan2(uy, ux) + sd * 0.35, a = a0 + turn(a0, a1) * ease(open);
      const cx = Math.cos(a), cy = Math.sin(a), tip = P(hd.x + cx * len, hd.y + cy * len), bend = P(hd.x + cx * len * 0.5 + Math.cos(a + sd * 1.57) * 8, hd.y + cy * len * 0.5 + Math.sin(a + sd * 1.57) * 8);
      blob(ctx, () => { ctx.moveTo(hd.x, hd.y); ctx.quadraticCurveTo(bend.x, bend.y, tip.x, tip.y); ctx.quadraticCurveTo(hd.x + cx * len * 0.5 + Math.cos(a + sd * 1.57) * 2, hd.y + cy * len * 0.5 + Math.sin(a + sd * 1.57) * 2, hd.x + Math.cos(a - sd * 1.57) * 2.5, hd.y + Math.sin(a - sd * 1.57) * 2.5); ctx.closePath(); }, vgrad(ctx, Math.min(hd.y, tip.y), Math.max(hd.y, tip.y) + 0.5, pal.blade, pal.bladeDark), pal.bladeDark, 0.5, LW);
      for (let i = 1; i < 6; i++) { const q = P(hd.x + (cx * len * i) / 6, hd.y + (cy * len * i) / 6); stroke(ctx, () => { ctx.moveTo(q.x, q.y); ctx.lineTo(q.x + Math.cos(a - sd * 1.9) * 2, q.y + Math.sin(a - sd * 1.9) * 2); }, pal.bladeDark, LW * 0.6, 0.9); }
      if (open > 0.5) glow(ctx, tip.x, tip.y, 6, '#ffffff', open - 0.5);
    },
    head(ctx, J, A, st, r) {
      const pal = this.pal, t = J.t;
      for (const sd of [-1, 1]) stroke(ctx, () => { ctx.moveTo(sd * r * 0.25, -r * 0.6); ctx.quadraticCurveTo(sd * r * 0.9, -r * 2.2, sd * r * (1.6 + Math.sin(t * 2 + sd) * 0.15), -r * (2.6 + st * 0.2)); }, pal.dark, LW * 0.9);
      blob(ctx, () => { ctx.moveTo(-r * 1.25, -r * 0.55); ctx.quadraticCurveTo(0, -r * 0.95, r * 1.25, -r * 0.55); ctx.quadraticCurveTo(r * 0.6, r * 0.5, r * 0.2, r * 1.1); ctx.lineTo(-r * 0.2, r * 1.1); ctx.quadraticCurveTo(-r * 0.6, r * 0.5, -r * 1.25, -r * 0.55); ctx.closePath(); }, vgrad(ctx, -r, r, '#a8e870', '#3a7a26'), pal.shade, 1);
      for (const sd of [-1, 1]) {
        const ex = sd * r * 0.95, ey = -r * 0.5;
        ell(ctx, ex, ey, r * 0.48, r * 0.55, rgrad(ctx, ex - sd * r * 0.1, ey - r * 0.15, r * 0.6, [[0, '#c8ff8a'], [1, pal.eyeShell]]), LW, sd * 0.4);
        for (let i = 0; i < 6; i++) dot(ctx, ex + Math.cos(i) * r * 0.25, ey + Math.sin(i * 1.7) * r * 0.3, r * 0.06, '#e8ffd0', 0.6);
        glow(ctx, ex, ey, r * 0.45, pal.eye, 0.2 + J.charge * 0.5);
        dot(ctx, ex + J.look.x * r * 0.15 - sd * r * 0.05, ey + J.look.y * r * 0.12, r * 0.14, pal.eye, 1);
      }
      const o = 0.15 + J.mouth * 0.5;
      for (const sd of [-1, 1]) blob(ctx, () => { ctx.moveTo(sd * r * 0.12, r * 0.85); ctx.quadraticCurveTo(sd * r * (0.45 + o * 0.4), r * 1.05, sd * r * (0.1 + o * 0.25), r * 1.45); ctx.lineTo(sd * r * 0.05, r * 1.1); ctx.closePath(); }, pal.dark, null, 0, LW * 0.7);
    },
  };

  // The Harpy Sovereign, Cosmic: a harpy eagle made giant. Vast slate wings barred with white and full
  // of stars, half spread as it breathes and wide as it strikes; a white breast with a black band, legs
  // feathered to yellow talons, a double crest raised like a crown, a hooked beak and furious eyes.
  SPEC.harpy_sovereign = {
    scale: 1.12, seed: 9.4, fingers: 3, fingerLen: 1.2, toes: 4, aura: '#c8a8ff',
    prop: prop({ thigh: 22, shin: 24, upper: 26, fore: 28, torso: 36, neck: 5, headR: 9, sw: 15, hw: 7, fw: 10, armW: 4.8, foreW: 4.6, legW: 5.8, calfW: 4.2, hand: 11, foot: 10 }),
    pal: { skin: '#4a4e5a', shade: '#262a34', limb: '#454a56', hand: '#e8b830', ink: '#08080e', chest: '#f0ece6', chestDark: '#b8b0a8', band: '#1a1a22', wing: '#2e3240', wingLight: '#6a7080', wingBar: '#e8e4dc', faceDark: '#6a6c78', beak: '#1a1a20', eye: '#ffd24a', claw: '#101014', star: '#ffffff' },
    moves: { light: 'claw', heavy: 'pounce', third: 'clap' },
    back(ctx, J) {
      const pal = this.pal, sc = J.shC, t = J.t, st = J.st;
      const open = clamp(0.45 + 0.08 * Math.sin(t * 1.6) + (J.M ? Math.max(J.M.w, J.M.s) * 0.5 : 0) + (J.air || 0) * 0.5, 0, 1);
      for (const sd of [-1, 1]) {
        const root = P(sc.x + sd * 5, sc.y + 2), span = 44 + st * 5;
        const tip = P(root.x + sd * span * lerp(0.55, 1, open), root.y - span * lerp(0.75, 0.35, open)), elbow = P(lerp(root.x, tip.x, 0.45), root.y - span * lerp(0.62, 0.42, open));
        blob(ctx, () => {
          ctx.moveTo(root.x, root.y); ctx.quadraticCurveTo(elbow.x, elbow.y - 6, tip.x, tip.y);
          for (let i = 0; i <= 8; i++) { const k = i / 8; ctx.lineTo(lerp(tip.x, root.x + sd * 4, k), lerp(tip.y + 6, root.y + span * 0.35, Math.pow(k, 0.7)) + (i % 2 ? 0 : 5) + span * 0.25 * Math.sin(k * Math.PI)); }
          ctx.closePath();
        }, vgrad(ctx, tip.y - 6, root.y + span * 0.6, pal.wingLight, pal.wing), pal.shade, 1.6, LW);
        for (let b = 0; b < 3; b++) { const k = 0.35 + b * 0.18; stroke(ctx, () => { ctx.moveTo(lerp(root.x, tip.x, k), lerp(root.y + 6, tip.y + 10, k) + 8 + b * 4); ctx.quadraticCurveTo(lerp(root.x, tip.x, k + 0.1), lerp(root.y, tip.y, k + 0.1) + 16 + b * 5, lerp(root.x, tip.x, k + 0.2), lerp(root.y, tip.y, k + 0.2) + 13 + b * 6); }, pal.wingBar, LW * 1.2, 0.55); }
        for (let i = 0; i < 6; i++) {
          const k = (i + 0.5) / 6;
          stroke(ctx, () => { ctx.moveTo(lerp(elbow.x, tip.x, k * 0.8), lerp(elbow.y, tip.y, k * 0.8) + 2); ctx.lineTo(lerp(root.x, tip.x, k) + sd * 2, lerp(root.y + span * 0.4, tip.y + 10, k) + 4); }, pal.shade, LW * 0.5, 0.5);
          sparkle(ctx, lerp(root.x, tip.x, k), lerp(root.y + span * 0.2, tip.y + 6, k) + 4, 1.1 + (i % 2) * 0.6, pal.star, 0.4 + 0.5 * Math.sin(t * 2.3 + i + sd));
        }
      }
    },
    trunk(ctx, J) {
      const pal = this.pal, p = this.prop;
      const F = trunk(ctx, this, J, { cage: 0.6, ribs: 0, waist: true, waistTop: 0.6, chestCol: pal.chest });
      const y = lerp(F.top, F.cageB, 0.18), x = F.xAt(y);
      blob(ctx, () => { ctx.moveTo(x - p.sw - 1, y - 2); ctx.quadraticCurveTo(x, y + 4, x + p.sw + 1, y - 2); ctx.lineTo(x + p.sw * 0.9, y + 3); ctx.quadraticCurveTo(x, y + 9, x - p.sw * 0.9, y + 3); ctx.closePath(); }, pal.band, null, 0, LW * 0.8);
      for (let row = 0; row < 4; row++) { const yy = lerp(F.cageB - 6, F.bot - 2, row / 4), xx = F.xAt(yy), w = p.sw * 0.7 - row; for (let i = -2; i <= 2; i++) stroke(ctx, () => ctx.arc(xx + i * w * 0.4, yy, Math.max(0.5, w * 0.18), 0.2, Math.PI - 0.2), pal.chestDark, LW * 0.5, 0.7); }
      return F;
    },
    legDeco(ctx, J, k) { tufts(ctx, J.hips[k], mixP(J.knee[k], J.ankle[k], 0.3), this.prop.legW * 1.1, this.pal.chest, 3, J.t); },
    head(ctx, J, A, st, r) {
      const pal = this.pal, crest = 0.6 + 0.4 * Math.max(J.charge, 0.2);
      for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) {
        const a = -Math.PI / 2 + sd * (0.35 + i * 0.22), L = r * (1.0 + crest * 0.9 - i * 0.12 + st * 0.06), b = P(sd * r * 0.4, -r * 0.6);
        blob(ctx, () => { ctx.moveTo(b.x - 1.2, b.y); ctx.quadraticCurveTo(b.x + Math.cos(a) * L * 0.6 - 1.5, b.y + Math.sin(a) * L * 0.6, b.x + Math.cos(a) * L, b.y + Math.sin(a) * L); ctx.quadraticCurveTo(b.x + Math.cos(a) * L * 0.6 + 1.5, b.y + Math.sin(a) * L * 0.6, b.x + 1.2, b.y); ctx.closePath(); }, i % 2 ? pal.wing : pal.faceDark, null, 0, LW * 0.6);
      }
      blob(ctx, () => ctx.ellipse(0, 0, r * 0.95, r * 0.9, 0, 0, TAU), vgrad(ctx, -r, r, '#c8cad4', pal.faceDark), pal.shade, 1.1);
      for (let i = 0; i < 9; i++) { const a = Math.PI * (0.15 + (0.7 * i) / 8); stroke(ctx, () => { ctx.moveTo(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.25); ctx.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.75); }, pal.faceDark, LW * 0.5, 0.6); }
      sockets(ctx, J, A, 0, -r * 0.12, r * 0.22, r * 0.85, { col: pal.eye, tall: 1.0, slant: -0.35, pupil: 0.55, seed: 9 });
      blob(ctx, () => { ctx.moveTo(-r * 0.85, -r * 0.42); ctx.quadraticCurveTo(-r * 0.35, -r * 0.6, 0, -r * 0.28); ctx.quadraticCurveTo(r * 0.35, -r * 0.6, r * 0.85, -r * 0.42); ctx.lineTo(r * 0.8, -r * 0.28); ctx.quadraticCurveTo(r * 0.35, -r * 0.42, 0, -r * 0.12); ctx.quadraticCurveTo(-r * 0.35, -r * 0.42, -r * 0.8, -r * 0.28); ctx.closePath(); }, '#2a2c36', null, 0, LW * 0.7);
      const o = J.mouth * 0.5;
      blob(ctx, () => { ctx.moveTo(-r * 0.3, r * 0.05); ctx.quadraticCurveTo(0, -r * 0.1, r * 0.3, r * 0.05); ctx.quadraticCurveTo(r * 0.3, r * 0.75, 0, r * (1.05 + o * 0.2)); ctx.quadraticCurveTo(-r * 0.12, r * 0.85, -r * 0.3, r * 0.05); ctx.closePath(); }, vgrad(ctx, 0, r, '#3a3a44', pal.beak), null, 0, LW);
      if (o > 0.05) blob(ctx, () => { ctx.moveTo(-r * 0.22, r * (0.55 + o)); ctx.quadraticCurveTo(0, r * (0.5 + o * 1.4), r * 0.22, r * (0.55 + o)); ctx.lineTo(0, r * (0.75 + o)); ctx.closePath(); }, pal.beak, null, 0, LW * 0.7);
      dot(ctx, -r * 0.1, r * 0.25, r * 0.05, '#ffffff', 0.6);
    },
  };
})();
