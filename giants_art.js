/**
 * Merge Beasts 1.7: the Giants, drawn (giants.js).
 *
 * Sam, 3 Dec: not round and cute but scary, in the spirit of Battle Cats' Nekolugas (gaunt, long
 * limbed, uncanny), with more colour, detail and variety. These are our own creatures: every giant
 * stands on one shared skeleton (long thin legs, arms down to its knees with big long-fingered hands,
 * a small head on a hunched neck) and has its own head, body, colours and trimmings.
 *
 * The four stages are four postures, like phases: a Little one sits curled up hugging its knees, a
 * Young one squats with its knuckles on the ground, a Grown one stands stooped and a Colossal one
 * towers. When it strikes it unfolds, half way for a light move and to its full height for a heavy
 * one, then sinks back down.
 *
 * Drawn facing you, feet at (0, 0), about 100 tall when Colossal and standing. pose: t (time), walk
 * (distance walked), move ('light', 'heavy', 'third'), ph ('wind' or 'rec', the recovery after the
 * blow), k (0 to 1 through that phase), aim (in pixels, x right and y down; up the screen is towards
 * the enemy); moving (on its way, in battle: the Dusk Courser gallops), lift (how high it is off the
 * ground, in pixels: its shadow stays down), ghost (a fading copy trailing a leap: no shadow).
 *
 * GIANT_ART.draw(ctx, id, stage, pose, size): size is how many pixels a Colossal one stands.
 */
const GIANT_ART = (() => {
  const TAU = Math.PI * 2;
  let h = null;
  const H = () => h || (h = MUTANT_ART.H);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ease = (k) => k * k * (3 - 2 * k);
  const lerp = (a, b, k) => a + (b - a) * k;
  const smooth = (a, b, x) => ease(clamp((x - a) / (b - a), 0, 1));
  const hsl = (hue, s, l, a = 1) => `hsla(${((hue % 360) + 360) % 360},${s}%,${l}%,${a})`;
  const P = (x, y) => ({ x, y });
  const mixP = (a, b, k) => P(lerp(a.x, b.x, k), lerp(a.y, b.y, k));
  const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  const norm = (a, b) => { const L = dist(a, b) || 1; return P((b.x - a.x) / L, (b.y - a.y) / L); };

  /** Each stage a size of the Colossal one. */
  const STAGE_K = [0.64, 0.76, 0.88, 1];
  /** How curled up each stage sits: 1 hugging its knees, 0 standing straight. */
  const CROUCH = [0.95, 0.62, 0.32, 0.06];
  /** How far a heavy move unfolds each stage (a Little one cannot stand all the way up). */
  const RISE = [0.5, 0.65, 0.8, 0.9];
  /** In pictures, each stage drawn to fill its frame about as well as a Colossal one does. */
  const FIT = [1.7, 1.3, 1.1, 1];
  /** In battle, the younger ones a little bigger than their stage, so even a Little giant outsizes a beast. */
  const BATTLE = [1.35, 1.2, 1.12, 1.1];

  let INK = '#120a12';
  const LW = 1.15;

  /**
   * A move's state for drawing: w, the wind-up (0 to 1, eased); s, the blow (rises fast to 1 just
   * after it lands, then eases back to 0 through the recovery); on, whether it is under way.
   */
  function act(A, key) {
    if (!A.move || A.move !== key) return { on: false, w: 0, s: 0, k: 0 };
    const k = clamp(A.k || 0, 0, 1);
    if (A.ph === 'wind') return { on: true, w: ease(k), s: 0, k, wind: true };
    return { on: true, w: 1 - ease(Math.min(1, k * 4)), s: k < 0.12 ? ease(k / 0.12) : 1 - ease((k - 0.12) / 0.88), k, rec: true };
  }

  // ------------------------------------------------------------------ drawing
  /** A tapered capsule from a (half width wa) to b (wb), as a path. */
  function capsule(ctx, a, b, wa, wb) {
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 0.001, nx = -dy / L, ny = dx / L, an = Math.atan2(dy, dx);
    ctx.moveTo(a.x + nx * wa, a.y + ny * wa);
    ctx.lineTo(b.x + nx * wb, b.y + ny * wb);
    ctx.arc(b.x, b.y, wb, an + Math.PI / 2, an - Math.PI / 2, true);
    ctx.lineTo(a.x - nx * wa, a.y - ny * wa);
    ctx.arc(a.x, a.y, wa, an - Math.PI / 2, an + Math.PI / 2, true);
    ctx.closePath();
  }
  /** A shape in its colour, a shadow down its lower right, and inked round. */
  // (The ink goes on first, twice as thick, and the fill over it, so a shape made of several pieces, a
  // limb of capsules, shows only its outside edge, not a seam at every joint.)
  function blob(ctx, path, col, shade, o = 1.4, lw = LW) {
    if (lw) { ctx.beginPath(); path(); ctx.lineWidth = lw * 2; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
    ctx.beginPath(); path();
    if (shade) {
      ctx.save(); ctx.fillStyle = shade; ctx.fill(); ctx.clip();
      ctx.translate(-o, -o * 0.75); ctx.beginPath(); path(); ctx.fillStyle = col; ctx.fill();
      ctx.restore();
    } else { ctx.fillStyle = col; ctx.fill(); }
  }
  function stroke(ctx, path, col = INK, w = LW, a = 1) {
    ctx.globalAlpha = a; ctx.beginPath(); path(); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.globalAlpha = 1;
  }
  function ell(ctx, x, y, rx, ry, col, lw = LW, rot = 0, shade = null) {
    blob(ctx, () => ctx.ellipse(x, y, Math.max(0.05, rx), Math.max(0.05, ry), rot, 0, TAU), col, shade, Math.min(rx, ry) * 0.35, lw);
  }
  function dot(ctx, x, y, r, col, a = 1) { if (a < 0.02) return; ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, Math.max(0.05, r), 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  function glow(ctx, x, y, r, col, a = 1) { if (a > 0.01 && r > 0.3) H().glow(ctx, x, y, r, col, Math.min(1, a)); }
  function limb(ctx, pts, ws, col, shade) { blob(ctx, () => { for (let i = 0; i < pts.length - 1; i++) capsule(ctx, pts[i], pts[i + 1], ws[i], ws[i + 1]); }, col, shade, Math.max(0.6, ws[0] * 0.5)); }
  function vgrad(ctx, y0, y1, c0, c1) { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; }
  function rgrad(ctx, x, y, r, stops) { const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(0.1, r)); for (const [k, c] of stops) g.addColorStop(k, c); return g; }
  function sparkle(ctx, x, y, s, col, a = 1) {
    if (a < 0.03 || s <= 0) return;
    ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath();
    ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.22, y - s * 0.22); ctx.lineTo(x + s, y); ctx.lineTo(x + s * 0.22, y + s * 0.22);
    ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.22, y + s * 0.22); ctx.lineTo(x - s, y); ctx.lineTo(x - s * 0.22, y - s * 0.22);
    ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  }
  function rock(ctx, x, y, r, col, shade, seed = 0) {
    blob(ctx, () => {
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + seed, rr = r * (0.78 + 0.22 * Math.sin(seed * 3.1 + i * 2.3)); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.85; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.closePath();
    }, col, shade, r * 0.35);
  }
  /** A crystal shard, base at (x, y), pointing along ang (0 is up). */
  function crystal(ctx, x, y, w, hgt, ang, col, light, dark) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    blob(ctx, () => { ctx.moveTo(-w, 0); ctx.lineTo(-w, -hgt * 0.68); ctx.lineTo(0, -hgt); ctx.lineTo(w, -hgt * 0.68); ctx.lineTo(w, 0); ctx.closePath(); }, col, dark, w * 0.5);
    ctx.globalAlpha = 0.7; ctx.fillStyle = light;
    ctx.beginPath(); ctx.moveTo(-w * 0.7, -hgt * 0.08); ctx.lineTo(-w * 0.7, -hgt * 0.64); ctx.lineTo(-w * 0.12, -hgt * 0.9); ctx.lineTo(-w * 0.15, -hgt * 0.15); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    stroke(ctx, () => { ctx.moveTo(0, -hgt); ctx.lineTo(w * 0.15, -hgt * 0.1); }, INK, LW * 0.5, 0.45);
    ctx.restore();
  }
  /** A tongue of fire, its base at (x, y). */
  function flame(ctx, x, y, w, hgt, t, seed, c0, c1) {
    const fl = Math.sin(t * 9 + seed) * 0.16 + Math.sin(t * 13.7 + seed * 2) * 0.1;
    const tx = x + Math.sin(t * 5 + seed) * w * 0.6, ty = y - hgt * (1 + fl);
    ctx.fillStyle = vgrad(ctx, ty, y, c1, c0);
    ctx.beginPath(); ctx.moveTo(x - w, y);
    ctx.quadraticCurveTo(x - w * 0.9, y - hgt * 0.55, tx, ty);
    ctx.quadraticCurveTo(x + w * 0.9, y - hgt * 0.55, x + w, y);
    ctx.quadraticCurveTo(x, y + w * 0.7, x - w, y); ctx.fill();
  }
  function rose(ctx, x, y, r, col, dark) {
    ell(ctx, x, y, r, r * 0.9, col, LW * 0.8, 0, dark);
    stroke(ctx, () => ctx.arc(x, y, r * 0.55, 0.3, 4.2), dark, LW * 0.7);
    stroke(ctx, () => ctx.arc(x + r * 0.1, y - r * 0.05, r * 0.24, 2, 6), dark, LW * 0.6);
  }
  function flower(ctx, x, y, r, col, mid, rot = 0) {
    for (let i = 0; i < 5; i++) { const a = rot + (i / 5) * TAU; ell(ctx, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, r * 0.36, col, LW * 0.55, a); }
    ell(ctx, x, y, r * 0.32, r * 0.32, mid, LW * 0.55);
  }
  /** Shaggy fur hanging off both sides of a limb from a to b, half width w. */
  function tufts(ctx, a, b, w, col, n, t = 0) {
    const d = norm(a, b), nx = -d.y, ny = d.x;
    for (let i = 0; i < n; i++) {
      const c = mixP(a, b, (i + 0.5) / n), sway = Math.sin(t * 2 + i * 1.7) * 0.5;
      for (const sd of [-1, 1]) {
        const bx = c.x + nx * w * sd * 0.85, by = c.y + ny * w * sd * 0.85;
        blob(ctx, () => { ctx.moveTo(bx - d.x * w * 0.55, by - d.y * w * 0.55); ctx.lineTo(bx + nx * sd * w * 0.75 + sway, by + ny * sd * w * 0.75 + w * 0.85); ctx.lineTo(bx + d.x * w * 0.55, by + d.y * w * 0.55); ctx.closePath(); }, col, null, 0, LW * 0.6);
      }
    }
  }
  /** A vine wound along a to b, with thorns if asked. */
  function vine(ctx, a, b, amp, ph, col, thorn, w = 1.1) {
    const d = norm(a, b), nx = -d.y, ny = d.x, L = dist(a, b), n = Math.max(4, Math.round(L / 2.4));
    const pts = [];
    for (let i = 0; i <= n; i++) { const k = i / n, s = Math.sin(k * L * 0.42 + ph) * amp; pts.push(P(a.x + (b.x - a.x) * k + nx * s, a.y + (b.y - a.y) * k + ny * s)); }
    const path = () => pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    stroke(ctx, path, INK, w + LW * 1.3);
    stroke(ctx, path, col, w);
    if (thorn) for (let i = 1; i < n; i += 2) {
      const q = pts[i], sd = i % 4 === 1 ? 1 : -1;
      blob(ctx, () => { ctx.moveTo(q.x - d.x * 0.7, q.y - d.y * 0.7); ctx.lineTo(q.x + nx * sd * 2.2, q.y + ny * sd * 2.2); ctx.lineTo(q.x + d.x * 0.7, q.y + d.y * 0.7); ctx.closePath(); }, thorn, null, 0, LW * 0.45);
    }
  }
  function drip(ctx, x, y, t, seed, col, len = 9) {
    const k = ((t * 0.8 + seed) % 1.7) / 1.7;
    if (k > 0.85) return;
    ctx.globalAlpha = 1 - k; ell(ctx, x, y + k * k * len, 0.65, 0.95, col, LW * 0.4); ctx.globalAlpha = 1;
  }

  /** An ellipse traced the same way round as capsule(), so that both can be one shape in one path. */
  function ellP(ctx, x, y, rx, ry, rot = 0) {
    rx = Math.max(0.05, rx); ry = Math.max(0.05, ry);
    ctx.moveTo(x + Math.cos(rot) * rx, y + Math.sin(rot) * rx);
    ctx.ellipse(x, y, rx, ry, rot, TAU, 0, true);
  }
  /**
   * A big hand at the wrist w, pointing along dir, as shapes: a palm, long fingers and a thumb (caps,
   * capsules; ells, ellipses), and its claws. o: size, curl (0 open, 1 a fist), spread, claw (their
   * colour), n (fingers), finger (length), sd (which hand).
   */
  function handGeom(w, dir, o) {
    const s = o.size, sd = o.sd || 1, n = o.n || 4, curl = o.curl || 0, spread = o.spread == null ? 0.55 : o.spread;
    const an = Math.atan2(dir.y, dir.x), ca = Math.cos(an), sa = Math.sin(an);
    const W = (x, y) => P(w.x + x * ca - y * sa, w.y + x * sa + y * ca);
    const g = { caps: [], ells: [[W(s * 0.3, 0), s * 0.42, s * 0.37, an]], claws: [] };
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? 0 : i / (n - 1) - 0.5;
      const base = P(s * 0.55, f * s * 0.62);
      const len = s * (o.finger || 1) * (1 - Math.abs(f) * 0.3);
      const ang = f * spread * 1.3;
      const mid = P(base.x + Math.cos(ang) * len * 0.5, base.y + Math.sin(ang) * len * 0.5);
      const a2 = ang + curl * 1.7 * sd, l2 = len * 0.5 * (1 - curl * 0.35);
      const tip = P(mid.x + Math.cos(a2) * l2, mid.y + Math.sin(a2) * l2);
      g.caps.push([W(base.x, base.y), W(mid.x, mid.y), s * 0.12, s * 0.1], [W(mid.x, mid.y), W(tip.x, tip.y), s * 0.1, s * 0.07]);
      if (o.claw) { const ta = a2; g.claws.push({ tri: [W(tip.x + Math.cos(ta + 1.6) * s * 0.07, tip.y + Math.sin(ta + 1.6) * s * 0.07), W(tip.x + Math.cos(ta) * s * 0.3, tip.y + Math.sin(ta) * s * 0.3), W(tip.x + Math.cos(ta - 1.6) * s * 0.07, tip.y + Math.sin(ta - 1.6) * s * 0.07)] }); }
    }
    // the thumb, on the palm's side
    const t0 = W(s * 0.15, sd * s * 0.28), t1 = W(s * 0.42, sd * s * 0.55), t2 = W(s * 0.62 + curl * 0.1 * s, sd * s * (0.62 - curl * 0.3));
    g.caps.push([t0, t1, s * 0.12, s * 0.1], [t1, t2, s * 0.1, s * 0.075]);
    return g;
  }
  /** A long bony foot where it touches the ground at g0, its toes splayed, as shapes. */
  function footGeom(g0, sd, o) {
    const s = o.size, n = o.toes || 3, g = { caps: [[P(g0.x, g0.y - s * 0.55), P(g0.x + sd * s * 0.1, g0.y - s * 0.14), s * 0.24, s * 0.28]], ells: [], claws: [] };
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? 0 : i / (n - 1) - 0.5;
      const b = P(g0.x + sd * s * 0.1 + f * s * 0.42, g0.y - s * 0.14);
      const tip = P(b.x + f * s * 0.55 + sd * s * 0.12, g0.y - s * 0.03);
      g.caps.push([b, tip, s * 0.12, s * 0.085]);
      if (o.claw) g.claws.push({ ell: [tip.x + f * s * 0.12 + sd * s * 0.04, tip.y, s * 0.08, s * 0.055] });
    }
    return g;
  }
  const geomPath = (ctx, g) => { for (const [a, b, wa, wb] of g.caps) capsule(ctx, a, b, wa, wb); for (const [c, rx, ry, rot] of g.ells) ellP(ctx, c.x, c.y, rx, ry, rot); };
  const clawParts = (ctx, g, col) => (col ? g.claws.map((q) => ({ col, path: q.tri ? () => { ctx.moveTo(q.tri[0].x, q.tri[0].y); ctx.lineTo(q.tri[1].x, q.tri[1].y); ctx.lineTo(q.tri[2].x, q.tri[2].y); ctx.closePath(); } : () => ellP(ctx, ...q.ell) })) : []);
  /**
   * Shapes drawn as one skin: the ink round the whole of them first, then the shade, then each one lit
   * in its own colour inside the whole, so where they join there is no line and no shadow. parts:
   * [{ path, col, o (how far its light is shifted) }], every path traced anticlockwise. under: shapes
   * filled first, with their roots hidden under the skin (claws).
   */
  function skin(ctx, parts, shade, under = []) {
    const all = () => { for (const q of parts) q.path(); };
    ctx.lineWidth = LW * 2; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); all(); for (const u of under) u.path(); ctx.stroke();
    for (const u of under) { ctx.beginPath(); u.path(); ctx.fillStyle = u.col; ctx.fill(); }
    if (!shade) { for (const q of parts) { ctx.beginPath(); q.path(); ctx.fillStyle = q.col; ctx.fill(); } return; }
    ctx.beginPath(); all(); ctx.fillStyle = shade; ctx.fill();
    ctx.save(); ctx.beginPath(); all(); ctx.clip();
    for (const q of parts) { const o = q.o || 1.4; ctx.save(); ctx.translate(-o, -o * 0.75); ctx.beginPath(); q.path(); ctx.fillStyle = q.col; ctx.fill(); ctx.restore(); }
    ctx.restore();
  }
  /** Everything but these circles (where a limb joins the body, its own outline is left out). */
  function clipOut(ctx, circles) { ctx.beginPath(); ctx.rect(-1e4, -1e4, 2e4, 2e4); for (const [x, y, r] of circles) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.clip('evenodd'); }
  /** A hand on its own (the Starweaver's extra arms). */
  function hand(ctx, w, dir, o) { const g = handGeom(w, dir, o); skin(ctx, [{ col: o.col, path: () => geomPath(ctx, g), o: o.size * 0.1 }], o.shade, clawParts(ctx, g, o.claw)); }
  /** Two hollow sockets with a pinpoint of light in each, looking towards the aim, now and then going out. */
  function sockets(ctx, J, A, x, y, r, gap, o = {}) {
    const t = A.t || 0, off = (t * 0.8 + (o.seed || 0)) % 5.1 < 0.12;
    for (const sd of o.one ? [o.one] : [-1, 1]) {
      const ex = x + (sd * gap) / 2, ry = r * (o.tall || 1.2), rx = r * (o.wide || 1);
      blob(ctx, () => ctx.ellipse(ex, y, rx, ry, sd * (o.slant || 0.15), 0, TAU), o.sock || '#0a0408', null, 0, LW);
      if (off) continue;
      const px = ex + J.look.x * rx * 0.35, py = y + J.look.y * ry * 0.3;
      const pr = r * (o.pupil || 0.26) * (1 + J.charge * 0.4);
      glow(ctx, px, py, pr * 5, o.col || '#ffffff', 0.55 + J.charge * 0.4);
      ell(ctx, px, py, pr, pr * (o.slit ? 2.2 : 1), o.col || '#ffffff', 0);
    }
  }
  /** A grin of teeth from x - w to x + w: clenched at 0, gaping towards 1 and beyond. */
  function grin(ctx, x, y, w, open, o = {}) {
    const c = o.curve == null ? 0.3 : o.curve, gap = w * (0.2 + 0.6 * open), n = o.teeth || 8;
    const upY = (u) => y + c * w * 0.5 * (1 - u * u) - gap * 0.5 * (1 - u * u * 0.7);
    const loY = (u) => y + c * w * 0.5 * (1 - u * u) + gap * 0.5 * (1 - u * u * 0.7);
    const path = () => {
      for (let i = 0; i <= 10; i++) { const u = -1 + i / 5; if (i) ctx.lineTo(x + u * w, upY(u)); else ctx.moveTo(x + u * w, upY(u)); }
      for (let i = 10; i >= 0; i--) { const u = -1 + i / 5; ctx.lineTo(x + u * w, loY(u)); }
      ctx.closePath();
    };
    blob(ctx, path, o.inside || '#1a0408', null, 0, 0);
    ctx.save(); ctx.beginPath(); path(); ctx.clip();
    if (o.glow) glow(ctx, x, y + gap * 0.2, w * 1.1, o.glow, 0.5 + open * 0.4);
    const tw = (2 * w) / n, tl = Math.max(gap * 0.45, w * 0.12);
    for (let i = 0; i < n; i++) {
      const u = -1 + (i + 0.5) * (2 / n), tx = x + u * w, uy = upY(u), ly = loY(u);
      for (const [y0, dirY] of [[uy, 1], [ly, -1]]) {
        if (o.sharp) blob(ctx, () => { ctx.moveTo(tx - tw * 0.48, y0 - dirY); ctx.lineTo(tx, y0 + dirY * tl); ctx.lineTo(tx + tw * 0.48, y0 - dirY); ctx.closePath(); }, o.tooth || '#f2ead6', null, 0, LW * 0.45);
        else blob(ctx, () => ctx.rect(tx - tw * 0.46, dirY > 0 ? y0 - 1 : y0 - tl * 0.8, tw * 0.92, tl * 0.8 + 1), o.tooth || '#f2ead6', null, 0, LW * 0.45);
      }
    }
    ctx.restore();
    ctx.beginPath(); path(); ctx.lineWidth = LW; ctx.strokeStyle = INK; ctx.stroke();
  }

  // ------------------------------------------------------------------ the skeleton
  /** A joint between a and b (bones l1 and l2), bent towards x = out, and up (or down, up < 0). */
  function ik(a, b, l1, l2, out, up) {
    const dx = b.x - a.x, dy = b.y - a.y, d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);
    const th = Math.atan2(dy, dx), al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    const j1 = P(a.x + Math.cos(th + al) * l1, a.y + Math.sin(th + al) * l1), j2 = P(a.x + Math.cos(th - al) * l1, a.y + Math.sin(th - al) * l1);
    const score = (j) => j.x * out - j.y * up;
    return score(j1) >= score(j2) ? j1 : j2;
  }
  const reachTo = (a, b, L) => { const d = dist(a, b); return d <= L * 0.985 ? b : mixP(a, b, (L * 0.985) / d); };

  /** What each kind of move does to the body: where the hands go, the head, the mouth, the glow. */
  const ACT = {
    // One arm draws back, then strikes out at the target (a fist).
    reach(J, p, M) { const i = J.side > 0 ? 1 : 0, sh = J.sh[i], R = J.R; J.handT[i] = mixP(mixP(J.handT[i], P(sh.x + J.side * 5, sh.y - R * 0.45), M.w), P(sh.x + J.dir.x * R, sh.y + J.dir.y * R), M.s); J.curl[i] = lerp(0.4, 1, Math.max(M.w, M.s)); J.head = P(J.head.x + J.dir.x * 3 * M.s, J.head.y + J.dir.y * 2 * M.s); J.mouth = M.s * 0.5; },
    // The same, open-handed: a slap, a rake of claws.
    claw(J, p, M) { ACT.reach(J, p, M); J.curl[J.side > 0 ? 1 : 0] = lerp(0.2, 0.05, M.s); J.mouth = M.w * 0.4 + M.s * 0.7; },
    // Both fists up overhead, then down in front.
    slam2(J, p, M) { for (const k of [0, 1]) { const sd = k ? 1 : -1; J.handT[k] = mixP(mixP(J.handT[k], P(J.sh[k].x + sd * 4, J.sh[k].y - J.R * 0.9), M.w), P(J.shC.x + sd * J.R * 0.3 + J.dir.x * J.R * 0.25, -2), M.s); J.curl[k] = 1; } J.mouth = M.w * 0.6 + M.s * 0.8; },
    // Arms up and back, then flung out to both sides, flat on the ground (Rumblebelly's slam).
    outstretch(J, p, M) { for (const k of [0, 1]) { const sd = k ? 1 : -1; J.handT[k] = mixP(mixP(J.handT[k], P(J.sh[k].x + sd * J.R * 0.4, J.sh[k].y - J.R * 0.82), M.w), P(sd * J.R * 1.02 + J.dir.x * J.R * 0.25, -2), M.s); J.curl[k] = 0.05; } J.mouth = M.w * 0.9 + M.s; J.charge = M.w; },
    // Down to the ground for something to throw, up behind the head, then hurled.
    throw(J, p, M) {
      const i = J.side > 0 ? 1 : 0, sh = J.sh[i], R = J.R;
      const pick = J.S.pickFrom === 'chest' ? P(J.shC.x + J.side * 2, lerp(J.shC.y, J.pelvis.y, 0.35)) : P(sh.x + J.side * 8, -2);
      const over = P(sh.x - J.side * 3, sh.y - R * 0.85), out = P(sh.x + J.dir.x * R, sh.y + J.dir.y * R);
      if (M.wind) { const k = M.k; J.handT[i] = k < 0.45 ? mixP(J.handT[i], pick, ease(k / 0.45)) : mixP(pick, over, ease((k - 0.45) / 0.55)); if (k > 0.35) J.hold = { i, kind: J.S.hold || 'rock' }; J.curl[i] = 0.7; }
      else { J.handT[i] = mixP(mixP(J.handT[i], over, M.w), out, M.s); J.curl[i] = 0.2; }
      J.mouth = M.s * 0.6; J.charge = M.wind ? M.w * 0.6 : 0;
    },
    // Both hands into its own chest, then a great glob heaved up and out.
    heave(J, p, M) { const ch = P(J.shC.x, lerp(J.shC.y, J.pelvis.y, 0.3)); for (const k of [0, 1]) { const sd = k ? 1 : -1; J.handT[k] = mixP(mixP(J.handT[k], P(ch.x + sd * 3.5, ch.y), M.w), P(J.shC.x + sd * 5 + J.dir.x * J.R * 0.7, J.shC.y - J.R * 0.75), M.s); J.curl[k] = 0.5; } if (M.wind && M.k > 0.4) J.hold = { both: true, kind: J.S.heaveHold || 'magma' }; J.charge = Math.max(M.w, M.s); J.mouth = M.w * 0.8 + M.s * 0.6; },
    // A foot raised high, arms out to balance, then stamped down.
    stomp(J, p, M) { const i = J.side > 0 ? 1 : 0; J.footT[i] = P(J.footT[i].x + J.side * 4, -J.legs * 0.5 * M.w); for (const k of [0, 1]) { const sd = k ? 1 : -1; J.handT[k] = mixP(J.handT[k], P(J.sh[k].x + sd * J.R * 0.75, J.sh[k].y - J.R * 0.1), Math.max(M.w, M.s) * 0.85); J.curl[k] = 0.1; } J.mouth = M.w * 0.5 + M.s; J.charge = M.w; },
    // Arms flung wide, then a clap overhead.
    clap(J, p, M) { for (const k of [0, 1]) { const sd = k ? 1 : -1; J.handT[k] = mixP(mixP(J.handT[k], P(J.sh[k].x + sd * J.R * 0.88, J.sh[k].y - J.R * 0.3), M.w), P(sd * 1.5 + J.dir.x * 6, J.shC.y - J.R * 0.62), M.s); J.curl[k] = 0; } J.charge = Math.max(M.w, M.s); J.mouth = M.s * 0.8; },
    // The head thrown back, the arms spread, then the head thrust forward, mouth wide: a roar, a beam, a bloom.
    roar(J, p, M) { J.head = P(J.head.x + J.dir.x * 4 * M.s, J.head.y - 3 * M.w + J.dir.y * 3 * M.s); J.tilt *= 1 - M.w; J.mouth = M.w * 0.7 + M.s * 1.1; J.charge = Math.max(M.w, M.s); for (const k of [0, 1]) { const sd = k ? 1 : -1; J.handT[k] = mixP(J.handT[k], P(J.sh[k].x + sd * J.R * 0.72, J.sh[k].y + J.R * 0.3), Math.max(M.w, M.s) * 0.9); J.curl[k] = 0.1; } },
    // The head lunges out and snaps.
    bite(J, p, M) { J.head = P(J.head.x + J.dir.x * (4 * M.w + 14 * M.s), J.head.y + J.dir.y * (3 * M.w + 10 * M.s)); J.mouth = M.w * 1.2 * (1 - M.s * 0.9) + 0.1; for (const k of [0, 1]) J.handT[k] = mixP(J.handT[k], P(J.sh[k].x + J.dir.x * J.R * 0.75, J.sh[k].y + J.dir.y * J.R * 0.75), M.s * 0.6); },
    // The mouth opens wider than the head, then shuts on its prey.
    gulp(J, p, M) { J.head = P(J.head.x + J.dir.x * (6 * M.w + 18 * M.s), J.head.y + J.dir.y * (4 * M.w + 12 * M.s)); J.mouth = 1.7 * M.w * (1 - M.s) + 0.25 * M.s; for (const k of [0, 1]) { const sd = k ? 1 : -1; J.handT[k] = mixP(J.handT[k], P(J.sh[k].x + sd * J.R * 0.8, J.sh[k].y - J.R * 0.45), M.w); J.curl[k] = 0; } J.charge = M.w; },
    // Both hands raised together overhead, gathering light, then thrown towards the target.
    cast(J, p, M) { for (const k of [0, 1]) { const sd = k ? 1 : -1; J.handT[k] = mixP(mixP(J.handT[k], P(J.shC.x + sd * 5, J.shC.y - J.R * 0.98), M.w), P(J.shC.x + sd * 7 + J.dir.x * J.R * 0.6, J.shC.y - J.R * 0.85), M.s); J.curl[k] = 0; } J.charge = Math.max(M.w, M.s); J.mouth = M.w * 0.3; J.casting = true; },
    // Both hands beat its belly, faster and faster, then one great double blow.
    drum(J, p, M) {
      const B = P(J.shC.x, lerp(J.shC.y, J.pelvis.y, 0.64)), r = p.belly || 12;
      const beat = M.wind ? Math.sin(M.k * TAU * 3.5) : 0, raise = M.wind ? smooth(0.78, 1, M.k) : 0;
      for (const k of [0, 1]) {
        const sd = k ? 1 : -1, lift = (sd > 0 ? beat < 0 : beat > 0) ? 8 * Math.abs(beat) : 0;
        const q = P(B.x + sd * r * 0.55, B.y - r * 0.2 - lift - raise * 12);
        J.handT[k] = mixP(J.handT[k], q, Math.max(M.wind ? Math.min(1, M.k * 5) : 0, M.s));
        J.curl[k] = 0.15;
      }
      J.mouth = 0.25 + M.s * 0.9 + Math.abs(beat) * 0.2; J.charge = Math.max(M.w, M.s); J.boom = M.s;
    },
    // One arm swept across the body and back out, leaving a trail.
    sweep(J, p, M) { const i = J.side > 0 ? 1 : 0, sd = J.side, sh = J.sh[i]; const from = P(J.shC.x - sd * (p.sw + J.R * 0.3), sh.y - J.R * 0.45); J.handT[i] = mixP(mixP(J.handT[i], from, M.w), P(sh.x + sd * J.R * 0.92, sh.y + J.R * 0.12), M.s); J.trail = { i, k: M.s, from }; J.curl[i] = 0.5; J.mouth = M.s * 0.6; },
    // A quick flick of the fingers at the target.
    needle(J, p, M) { const i = J.side > 0 ? 1 : 0, sh = J.sh[i]; J.handT[i] = mixP(mixP(J.handT[i], P(sh.x + J.side * 2, sh.y - J.R * 0.4), M.w), P(sh.x + J.dir.x * J.R, sh.y + J.dir.y * J.R), M.s); J.curl[i] = 0; if (M.wind && M.k > 0.3) J.hold = { i, kind: J.S.hold || 'spark' }; J.charge = M.w * 0.7; },
    // Both arms wide, then the hands crushed together on the target.
    crush(J, p, M) { for (const k of [0, 1]) { const sd = k ? 1 : -1; J.handT[k] = mixP(mixP(J.handT[k], P(J.sh[k].x + sd * J.R * 0.85, J.sh[k].y - J.R * 0.35), M.w), P(J.shC.x + J.dir.x * J.R * 0.85 + sd * 3.5, J.shC.y + J.dir.y * J.R * 0.85), M.s); J.curl[k] = M.s > 0.3 ? 0.9 : 0; } J.mouth = M.w * 0.9 + M.s * 0.3; },
    // Crouched low, paws planted; then up into the air, claws spread over its head and jaws wide; then
    // down on its target, paws first (the Dusk Courser). Its body rises off the ground in draw().
    pounce(J, p, M) {
      const R = J.R, air = M.wind && M.k >= 0.4 ? ease(Math.min(1, (M.k - 0.4) / 0.35)) : 0;
      for (const k of [0, 1]) {
        const sd = k ? 1 : -1, sh = J.sh[k];
        const plant = P(sh.x + sd * 9, -1.2), up = P(sh.x + sd * R * 0.42 + J.dir.x * R * 0.2, sh.y - R * 0.72), down = P(sh.x + sd * 5 + J.dir.x * R * 0.25, -1.2);
        if (M.wind) J.handT[k] = M.k < 0.4 ? mixP(J.handT[k], plant, ease(M.k / 0.4)) : mixP(plant, up, air);
        else J.handT[k] = mixP(down, J.handT[k], ease(Math.min(1, M.k * 1.3)));
        J.curl[k] = air > 0.2 ? 0 : 0.25;
        J.footT[k] = P(J.footT[k].x, J.footT[k].y - J.legs * 0.12 * air);
      }
      J.head = P(J.head.x + J.dir.x * 3 * air, J.head.y - 7 * air);
      J.mouth = M.wind ? (M.k < 0.4 ? (0.35 * M.k) / 0.4 : 0.35 + 0.95 * air) : 1.3 * (1 - ease(Math.min(1, M.k * 1.2)));
      J.charge = M.wind ? Math.min(1, M.k * 1.4) : M.s;
      J.air = air;
    },
    // Hands clutching its head as its face fills with light, then shots spat out.
    barrage(J, p, M) { J.charge = Math.max(M.w, M.s); J.mouth = M.w * 0.5 + M.s; J.head = P(J.head.x + Math.sin(M.k * 50) * 1.2 * M.s, J.head.y - 2 * M.w + 2 * M.s); for (const k of [0, 1]) { const sd = k ? 1 : -1; J.handT[k] = mixP(J.handT[k], P(J.head.x + sd * p.headR * 1.7, J.head.y + p.headR * 0.5), M.w * 0.8); J.curl[k] = 0.3; } },
  };

  /** Where everything is this frame. */
  function rig(S, A, st) {
    const p = S.prop, t = A.t || 0, seed = S.seed || 0;
    let key = null, M = null;
    for (const k of ['heavy', 'third', 'light']) { const m = act(A, k); if (m.on) { key = k; M = m; break; } }
    const mv = key ? S.moves[key] : null;
    let c = Math.max(CROUCH[st - 1], S.minC || 0);
    if (M) {
      const rise = key === 'light' ? RISE[st - 1] * 0.45 : RISE[st - 1];
      c = Math.max(S.minC || 0, c * (1 - rise * Math.max(M.w, M.s * 0.85))) + (key === 'light' ? 0.03 : 0.1) * M.s;
    }
    // (A pounce: down into a crouch, stretched out in the air, landing low and rising again.)
    if (mv === 'pounce') {
      const c0 = Math.max(CROUCH[st - 1], S.minC || 0);
      c = M.wind ? (M.k < 0.4 ? lerp(c0, 0.58, ease(M.k / 0.4)) : lerp(0.58, 0.04, ease(Math.min(1, (M.k - 0.4) / 0.3)))) : lerp(0.52, c0, ease(Math.min(1, M.k * 1.5)));
    }
    c = clamp(c, 0, 1);
    const legs = p.thigh + p.shin, R = p.upper + p.fore;
    // (Galloping, S.gallop radians a second: the body bounds up and down, the forepaws and then the
    // hind feet leave the ground in turn.)
    const gal = S.gallop && A.moving && !M ? 1 : 0, gk = t * (S.gallop || 0) + seed, rise = gal * Math.sin(gk);
    const ph = (A.walk || 0) * 0.05 * (22 / p.shin) + seed, step = M || gal ? 0 : 1;
    const amp = p.shin * 0.2 * (1 - c * 0.6) * step, sw = Math.sin(ph), sway = sw * 1.1 * step;
    const breath = Math.sin(t * 1.6 + seed) * 0.6;
    const hug = smooth(0.62, 0.95, c);
    const pelvis = P(sway, -(p.foot * 0.55 + legs * lerp(0.95, 0.28, c)) - Math.abs(Math.cos(ph)) * 0.6 * step - rise * 2.5);
    const fwK = lerp(lerp(1, 1.6, smooth(0.12, 0.62, c)), 0.85, hug);
    const feet = [-1, 1].map((sd) => P(sd * p.fw * fwK, -Math.max(0, sd * sw) * amp));
    const hips = [-1, 1].map((sd) => P(pelvis.x + sd * p.hw, pelvis.y));
    const shC = P(pelvis.x * 1.4, pelvis.y - p.torso * lerp(1, 0.5, c) + breath * 0.4 - rise * 1.5);
    const sh = [-1, 1].map((sd) => P(shC.x + sd * p.sw, shC.y + 1.5));
    let head = P(shC.x + Math.sin(t * 0.5 + seed) * 0.6, shC.y - p.neck * (1 - 0.85 * c) - p.headR * lerp(0.95, 0.35, c));
    if (S.crawl) head = P(head.x, lerp(head.y, shC.y + p.headR * 0.5, 1 - hug));
    if (S.headDrop) head = P(head.x, head.y + S.headDrop);
    if (gal) head = P(head.x, head.y + rise * 2);
    const cyc = (t * 0.31 + seed * 0.7) % 6;
    const tilt = Math.sin(t * 0.6 + seed) * 0.04 + (cyc < 0.7 ? Math.sin((cyc / 0.7) * Math.PI) * 0.3 * (Math.floor(seed) % 2 ? 1 : -1) : 0);
    const ax = A.aim ? A.aim.x : 0, ay = A.aim ? A.aim.y : -300, dd = Math.hypot(ax - shC.x, ay - shC.y) || 1;
    const dir = P((ax - shC.x) / dd, (ay - shC.y) / dd);
    const J = { S, st, c, hug, M, key, mv, t, R, legs, pelvis, hips, feet, sh, shC, head, tilt, dir, look: A.aim ? P(clamp(dir.x * 1.5, -1, 1), clamp(dir.y, -1, 1)) : P(0, 0.2), mouth: 0, charge: 0, curl: [0.4, 0.4], hold: null, trail: null, side: dir.x >= 0 ? 1 : -1 };
    // At rest: arms hanging to the knees standing, knuckles on the ground squatting, hugging its knees curled up.
    const kneeHugY = pelvis.y - p.thigh * 0.78;
    J.handT = [0, 1].map((k) => {
      const sd = k ? 1 : -1;
      const stand = S.crawl ? P(sh[k].x + sd * (S.crawlOut != null ? S.crawlOut : 10 + (1 - c) * 9), -1.2) : P(sh[k].x + sd * (3 + (p.armOut || 0)) + Math.sin(ph + k * Math.PI) * 2.5 * step, sh[k].y + R * 0.95);
      const squat = S.crawl ? stand : P(sd * p.fw * 0.5, -1.5);
      const q = c < 0.62 ? mixP(stand, squat, smooth(0, 0.62, c)) : squat;
      return mixP(q, P(-sd * 3, kneeHugY + 12), hug);
    });
    J.footT = feet.slice();
    if (gal) for (let k = 0; k < 2; k++) {
      const sd = k ? 1 : -1, fr = Math.max(0, Math.sin(gk + k * 0.55)), hd = Math.max(0, Math.sin(gk + Math.PI + k * 0.55));
      J.handT[k] = P(J.handT[k].x - sd * fr * 4, J.handT[k].y - fr * R * 0.3);
      J.curl[k] = 0.3 + fr * 0.5;
      J.footT[k] = P(J.footT[k].x - sd * hd * 2, J.footT[k].y - hd * legs * 0.22);
    }
    J.gal = gal ? { k: gk, rise } : null;
    J.lift = A.lift || 0;
    J.air = 0;
    if (mv && ACT[mv]) ACT[mv](J, p, M);
    J.hand = []; J.elbow = []; J.knee = []; J.ankle = []; J.ground = [];
    for (let k = 0; k < 2; k++) {
      const sd = k ? 1 : -1;
      const ht = P(J.handT[k].x, Math.min(J.handT[k].y, -1.2));
      const hd = reachTo(sh[k], ht, R);
      J.hand[k] = hd;
      // (Standing, the elbows and knees come forward, towards you, so the arms hang and the legs stand
      // nearly straight; crouching, they bend out to the sides.)
      const stand = 1 - smooth(0.05, 0.45, c);
      let el = ik(sh[k], hd, p.upper, p.fore, sd, -0.4);
      if (!M) el = mixP(el, mixP(sh[k], hd, p.upper / R), stand * 0.6);
      J.elbow[k] = mixP(el, P(pelvis.x + sd * (p.hw + p.thigh * 0.5), -6), hug * (M ? 1 - Math.max(M.w, M.s) : 1));
      const an = reachTo(hips[k], P(J.footT[k].x, J.footT[k].y - p.foot * 0.55), legs);
      J.ankle[k] = an;
      J.ground[k] = P(an.x, an.y + p.foot * 0.55);
      const kn = mixP(ik(hips[k], an, p.thigh, p.shin, sd, 0.4), mixP(hips[k], an, p.thigh / legs), stand * 0.7);
      J.knee[k] = mixP(kn, P(pelvis.x + sd * (p.hw + 1.8), kneeHugY), hug);
    }
    return J;
  }

  // ------------------------------------------------------------------ a body, any giant
  /** Where the chest is: its top, its bottom, the ribcage's bottom, and x at any height. */
  function frame(S, J, o = {}) {
    const p = S.prop, sc = J.shC, pe = J.pelvis, top = sc.y, bot = pe.y, Ht = Math.max(4, bot - top);
    const cageB = top + Ht * (o.cage || 0.62);
    const xAt = (y) => lerp(sc.x, pe.x, clamp((y - top) / Ht, 0, 1));
    return { top, bot, Ht, cageB, xAt, wS: p.sw + p.armW * 0.45, wC: p.sw * (o.chest || 0.92) };
  }
  /** A leg's shapes, hip to toes, and its claws. */
  function legParts(ctx, S, J, k) {
    const p = S.prop, pal = S.pal, sd = k ? 1 : -1, col = pal.limb || pal.skin;
    const pts = [J.hips[k], mixP(J.hips[k], J.knee[k], 0.4), J.knee[k], mixP(J.knee[k], J.ankle[k], 0.35), J.ankle[k]];
    const ws = [p.legW, p.thighW || p.legW * 0.95, p.legW * 0.7, p.calfW || p.legW * 0.66, p.legW * 0.5];
    const f = footGeom(J.ground[k], sd, { size: p.foot, toes: S.toes || 3, claw: pal.claw });
    const o = Math.max(0.8, p.legW * 0.45);
    return { parts: [{ col, o, path: () => { for (let i = 0; i < 4; i++) capsule(ctx, pts[i], pts[i + 1], ws[i], ws[i + 1]); } }, { col: pal.hand || col, o: p.foot * 0.12, path: () => geomPath(ctx, f) }], claws: clawParts(ctx, f, pal.claw), root: [J.hips[k].x, J.hips[k].y, p.legW * 1.5] };
  }
  /** An arm's shapes, shoulder to fingertips, and its claws. */
  function armParts(ctx, S, J, k) {
    const p = S.prop, pal = S.pal, sd = k ? 1 : -1, col = pal.limb || pal.skin, sh = J.sh[k], el = J.elbow[k], hd = J.hand[k];
    const pts = [sh, mixP(sh, el, 0.45), el, mixP(el, hd, 0.4), hd];
    const ws = [p.armW, p.bicep || p.armW * 0.9, p.armW * 0.68, p.foreW || p.armW * 0.66, p.armW * 0.55];
    const h = handGeom(hd, norm(el, hd), { size: p.hand, curl: J.curl[k], sd, claw: pal.claw, n: S.fingers || 4, finger: S.fingerLen || 1 });
    const o = Math.max(0.8, p.armW * 0.45);
    return {
      parts: [{ col, o, path: () => { for (let i = 0; i < 4; i++) capsule(ctx, pts[i], pts[i + 1], ws[i], ws[i + 1]); if (p.delt) ellP(ctx, sh.x + sd * p.armW * 0.15, sh.y + p.armW * 0.2, p.armW * p.delt, p.armW * p.delt * 0.9, sd * 0.4); } },
        { col: pal.hand || col, o: p.hand * 0.1, path: () => geomPath(ctx, h) }],
      claws: clawParts(ctx, h, pal.claw), root: [sh.x, sh.y, p.armW * (p.delt ? 1.6 + p.delt * 0.5 : 1.6)],
    };
  }
  /**
   * The trunk, and with it the whole skin: legs, a waist (flesh, or the bare spine), a pelvis, shoulder
   * muscle, a ribcage, the neck and the arms, all one shape; then a belly if asked, and ribs. o: cage
   * (where the ribs end), chest (its width), waist, waistTop, spine, ribs (how many), ribCol, ribW, ribA,
   * belly (its half width), bellyY, bellyRy, bellyCol, bellyShade, chestCol, waistCol, boneCol.
   */
  function trunk(ctx, S, J, o = {}) {
    const p = S.prop, pal = S.pal, F = frame(S, J, o), { top, bot, Ht, cageB, xAt, wS, wC } = F;
    const sc = J.shC, pe = J.pelvis, xb = xAt(cageB), cH = cageB - top;
    // (Every shape here is traced anticlockwise, as capsule() is, so that together they make one.)
    F.chest = () => {
      ctx.moveTo(sc.x - wS, top + 1.5);
      ctx.bezierCurveTo(sc.x - wS - 0.5, top + cH * 0.45, xb - wC * 0.9, cageB - cH * 0.15, xb - wC * 0.5, cageB);
      ctx.quadraticCurveTo(xb, cageB + cH * 0.14, xb + wC * 0.5, cageB);
      ctx.bezierCurveTo(xb + wC * 0.9, cageB - cH * 0.15, sc.x + wS + 0.5, top + cH * 0.45, sc.x + wS, top + 1.5);
      ctx.quadraticCurveTo(sc.x, top - 2.5, sc.x - wS, top + 1.5);
      ctx.closePath();
    };
    const core = [], co = 2;
    if (o.waist) {
      const w0 = wC * (o.waistTop || 0.5), w1 = p.hw * 0.8, xm = lerp(xb, pe.x, 0.5), ym = lerp(cageB, bot, 0.5);
      core.push({ col: o.waistCol || pal.skin, o: co, path: () => { ctx.moveTo(xb - w0, cageB - 2); ctx.quadraticCurveTo(xm - w0 * 0.55, ym, pe.x - w1, bot - 1); ctx.lineTo(pe.x + w1, bot - 1); ctx.quadraticCurveTo(xm + w0 * 0.55, ym, xb + w0, cageB - 2); ctx.closePath(); } });
    } else if (o.spine !== false) core.push({ col: o.boneCol || pal.bone || pal.skin, o: 1, path: () => capsule(ctx, P(xb, cageB - 2), P(pe.x, bot - 2), p.hw * 0.45, p.hw * 0.4) });
    if (o.pelvis !== false) core.push({ col: o.pelvisCol || pal.bone || pal.skin, o: co, path: () => { ctx.moveTo(pe.x - p.hw - 2, bot - 3); ctx.quadraticCurveTo(pe.x - p.hw - 0.5, bot + 3, pe.x, bot + 2.5); ctx.quadraticCurveTo(pe.x + p.hw + 0.5, bot + 3, pe.x + p.hw + 2, bot - 3); ctx.quadraticCurveTo(pe.x, bot - 6, pe.x - p.hw - 2, bot - 3); ctx.closePath(); } });
    if (p.traps) { const a = J.sh[0], b = J.sh[1], hgt = p.traps; core.push({ col: pal.skin, o: co, path: () => { ctx.moveTo(a.x - p.armW * 0.6, a.y + 2); ctx.lineTo(b.x + p.armW * 0.6, b.y + 2); ctx.bezierCurveTo(b.x - 1, b.y - hgt * 0.9, sc.x + p.sw * 0.4, sc.y - hgt * 1.25, sc.x, sc.y - hgt * 1.25); ctx.bezierCurveTo(sc.x - p.sw * 0.4, sc.y - hgt * 1.25, a.x + 1, a.y - hgt * 0.9, a.x - p.armW * 0.6, a.y + 2); ctx.closePath(); } }); }
    core.push({ col: o.chestCol || pal.skin, o: co, path: F.chest });
    const nw = p.neckW || Math.max(1.5, p.headR * 0.3);
    core.push({ col: pal.neck || pal.skin, o: 0.8, path: () => capsule(ctx, P(sc.x, top + 3), J.head, nw * 1.25, nw) });
    const L = J.legP, Ar = J.armP;
    skin(ctx, [...L[0].parts, ...L[1].parts, ...core, ...Ar[0].parts, ...Ar[1].parts], pal.shade, [...L[0].claws, ...L[1].claws, ...Ar[0].claws, ...Ar[1].claws]);
    if (!o.waist && o.spine !== false) for (let y = cageB + 1; y < bot - 3; y += 2.6) { const x = lerp(xb, pe.x, (y - cageB) / Math.max(1, bot - cageB)); stroke(ctx, () => { ctx.moveTo(x - p.hw * 0.35, y); ctx.lineTo(x + p.hw * 0.35, y); }, INK, LW * 0.6, 0.5); }
    if (o.belly) {
      const by = lerp(top, bot, o.bellyY || 0.66), bx = xAt(by), rx = o.belly, ry = o.bellyRy || Math.max(4, Ht * 0.4);
      blob(ctx, () => ctx.ellipse(bx, by, rx, ry, 0, 0, TAU), o.bellyCol || pal.skin, o.bellyShade || pal.shade, rx * 0.25);
      Object.assign(F, { bx, by, brx: rx, bry: ry });
    }
    const n = o.ribs == null ? 4 : o.ribs;
    for (let i = 0; i < n; i++) {
      const y = top + cH * (0.24 + (0.62 * i) / Math.max(1, n - 1)), x = xAt(y), wr = wC * (0.86 - i * 0.07);
      for (const sd of [-1, 1]) stroke(ctx, () => { ctx.moveTo(x + sd * 0.8, y - 0.5); ctx.quadraticCurveTo(x + sd * wr * 0.6, y - 1.6, x + sd * wr, y + 2.2); }, o.ribCol || INK, LW * (o.ribW || 0.85), o.ribA || 0.6);
    }
    if (n) stroke(ctx, () => { ctx.moveTo(sc.x, top + 2); ctx.lineTo(xAt(top + cH * 0.75), top + cH * 0.75); }, o.ribCol || INK, LW * 0.8, (o.ribA || 0.6) * 0.8);
    return F;
  }
  /** Legs drawn in front of the body (curled up), with their own outline but where they join the hips. */
  function drawLegs(ctx, S, J) {
    for (const k of [0, 1]) {
      const L = J.legP[k];
      ctx.save(); clipOut(ctx, [L.root]); skin(ctx, L.parts, S.pal.shade, L.claws); ctx.restore();
      if (S.legDeco) S.legDeco(ctx, J, k);
    }
  }
  function held(ctx, S, J, at, kind, sz) {
    const t = J.t;
    if (kind === 'rock') rock(ctx, at.x, at.y, sz * 0.7, S.pal.rock || '#8a8078', S.pal.rockShade || '#5a524c', 1.7);
    else if (kind === 'ember' || kind === 'magma') { const r = kind === 'magma' ? sz * 1.1 : sz * 0.55; glow(ctx, at.x, at.y, r * 3, '#ff7a2a', 0.8); ell(ctx, at.x, at.y, r, r * 0.92, rgrad(ctx, at.x - r * 0.3, at.y - r * 0.3, r * 1.3, [[0, '#fff6c0'], [0.45, '#ffb040'], [1, '#c83a10']]), LW); }
    else if (kind === 'ice') { const r = sz * 0.6; glow(ctx, at.x, at.y, r * 3, '#7ae8ff', 0.7); ell(ctx, at.x, at.y, r, r, rgrad(ctx, at.x - r * 0.3, at.y - r * 0.3, r * 1.3, [[0, '#ffffff'], [0.5, '#bff4ff'], [1, '#5ab0e8']]), LW); sparkle(ctx, at.x + r * 0.4, at.y - r * 0.5, r * 0.7, '#ffffff', 0.8 + 0.2 * Math.sin(t * 9)); }
    else { const col = kind === 'star' ? '#ffffff' : S.pal.magic || '#ffe84a'; glow(ctx, at.x, at.y, sz * 1.8, col, 0.85); sparkle(ctx, at.x, at.y, sz * 0.7, '#ffffff', 1); }
  }
  /** The arms, in front of the body with their own outline, but joined to it at the shoulder. */
  function drawArms(ctx, S, J) {
    const p = S.prop, pal = S.pal;
    for (const k of [0, 1]) {
      const sh = J.sh[k], hd = J.hand[k], Ar = J.armP[k];
      if (J.trail && J.trail.i === k && J.trail.k > 0.05) {
        const R0 = dist(sh, hd), a0 = Math.atan2(J.trail.from.y - sh.y, J.trail.from.x - sh.x), a1 = Math.atan2(hd.y - sh.y, hd.x - sh.x);
        stroke(ctx, () => ctx.arc(sh.x, sh.y, R0, Math.min(a0, a1), Math.max(a0, a1)), pal.trail || pal.magic || '#ffffff', p.hand * 0.9, J.trail.k * 0.45);
      }
      ctx.save(); clipOut(ctx, [Ar.root]); skin(ctx, Ar.parts, pal.shade, Ar.claws); ctx.restore();
      if (S.armDeco) S.armDeco(ctx, J, k);
      const d = norm(J.elbow[k], hd);
      const h1 = J.hold && (J.hold.i === k || J.hold.both) ? J.hold : null;
      if (h1 && h1.both && k === 1) held(ctx, S, J, mixP(J.hand[0], J.hand[1], 0.5), h1.kind, p.hand);
      if (h1 && !h1.both) held(ctx, S, J, P(hd.x + d.x * p.hand * 0.45, hd.y + d.y * p.hand * 0.45), h1.kind, p.hand);
      if (S.handDeco) S.handDeco(ctx, J, k);
    }
    if (J.casting && J.charge > 0.05) { const m = mixP(J.hand[0], J.hand[1], 0.5); glow(ctx, m.x, m.y - 3, 8 + J.charge * 16, pal.magic || '#ffffff', 0.4 + J.charge * 0.5); sparkle(ctx, m.x, m.y - 3, 3 + J.charge * 5, '#ffffff', J.charge); }
  }
  /** The whole giant: what is behind it, its skin (trunk, legs and arms as one), legs in front if curled up, arms, head, what is in front. */
  function body(ctx, S, J, A) {
    const st = J.st, lift = J.lift || 0;
    INK = S.pal.ink || '#120a12';
    const spread = Math.max(Math.abs(J.ground[0].x), Math.abs(J.ground[1].x), Math.abs(J.knee[0].x) * J.c, Math.abs(J.hand[0].y) < 4 ? Math.abs(J.hand[0].x) : 0, Math.abs(J.hand[1].y) < 4 ? Math.abs(J.hand[1].x) : 0) + 7;
    // (In the air its shadow stays on the ground, smaller and fainter the higher it is.)
    const sk = 1 - Math.min(0.55, lift / 140);
    if (!A.ghost) { ctx.fillStyle = `rgba(0,0,0,${0.32 * sk})`; ctx.beginPath(); ctx.ellipse(0, 0, spread * sk, Math.max(3, spread * 0.2 * sk), 0, 0, TAU); ctx.fill(); }
    ctx.save();
    if (lift) ctx.translate(0, -lift);
    if (st >= 4 && S.aura) glow(ctx, 0, J.shC.y + 6, 70, S.aura, 0.3);
    if (S.back) S.back(ctx, J, A, st);
    J.legP = [0, 1].map((k) => legParts(ctx, S, J, k));
    J.armP = [0, 1].map((k) => armParts(ctx, S, J, k));
    S.trunk(ctx, J, A, st);
    if (J.c >= 0.5) drawLegs(ctx, S, J);
    else if (S.legDeco) for (const k of [0, 1]) S.legDeco(ctx, J, k);
    drawArms(ctx, S, J);
    ctx.save(); ctx.translate(J.head.x, J.head.y); ctx.rotate(J.tilt);
    S.head(ctx, J, A, st, S.prop.headR);
    ctx.restore();
    if (S.front) S.front(ctx, J, A, st);
    ctx.restore();
  }

  // ------------------------------------------------------------------ the giants
  const base = { thigh: 22, shin: 22, upper: 24, fore: 26, torso: 30, neck: 5, headR: 8, sw: 11, hw: 6, fw: 9, armW: 3.6, legW: 4.2, hand: 9.5, foot: 7.5 };
  const prop = (o) => ({ ...base, ...o });
  const SPEC = {};

  // Rumblebelly, the Godly titan: arms longer than it is tall, a tiny head with a grin wider than it, and
  // a belly that is a cave full of swallowed gems, glowing like a forge when it rumbles.
  SPEC.rumblebelly = {
    scale: 1.12, seed: 1.3, hold: 'rock', fingerLen: 0.95, aura: '#ffb04a',
    prop: prop({ thigh: 17, shin: 17, upper: 34, fore: 38, torso: 38, neck: 0, headR: 8, sw: 18, hw: 10, fw: 14, armW: 7, bicep: 7.6, foreW: 9.5, legW: 8, calfW: 7.2, hand: 16, foot: 10, traps: 8, delt: 1.2 }),
    pal: { skin: '#cf6a40', shade: '#8a3a22', limb: '#c86038', hand: '#b85a36', ink: '#1a0c08', belly: '#f0b878', bellyShade: '#c88850', horn: '#f0d08a', hornShade: '#b8904a', rock: '#8a8078', rockShade: '#5a524c', eye: '#ffd84a', magic: '#ffb040' },
    moves: { light: 'throw', heavy: 'outstretch' },
    back(ctx, J) { const p = this.prop; for (const [dx, dy, r, s] of [[-0.95, -2, 5.5, 0.4], [1, -1.5, 6.2, 2.2], [-0.4, -5.5, 4.6, 4.1], [0.45, -6, 5, 5.3]]) rock(ctx, J.shC.x + dx * p.sw, J.shC.y + dy, r, this.pal.rock, this.pal.rockShade, s); },
    // (Thin ribs over a vast belly with a jagged cave in it, gems glinting in the dark.)
    trunk(ctx, J) {
      const p = this.prop, pal = this.pal, t = J.t;
      const F = trunk(ctx, this, J, { cage: 0.42, ribs: 3, spine: false, waist: true, waistTop: 0.8, belly: p.sw * 1.12, bellyY: 0.66, bellyRy: Math.max(6, (J.pelvis.y - J.shC.y) * 0.42), bellyCol: pal.belly, bellyShade: pal.bellyShade });
      const { bx, by, brx, bry } = F, cr = brx * 0.55, cry = bry * 0.55;
      const cave = () => { for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU, rr = 0.8 + 0.2 * Math.sin(i * 2.7); const x = bx + Math.cos(a) * cr * rr, y = by + 1 + Math.sin(a) * cry * rr; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.closePath(); };
      blob(ctx, cave, rgrad(ctx, bx, by + 2, cr * 1.2, [[0, '#4a1a0a'], [1, '#120404']]), null, 0, LW * 1.2);
      ctx.save(); ctx.beginPath(); cave(); ctx.clip();
      glow(ctx, bx, by + cry * 0.4, cr * 1.4, '#ff6a1a', 0.35 + 0.2 * Math.sin(t * 3) + J.charge * 0.45);
      ['#ff3a5a', '#3ae8ff', '#b06aff', '#5aff8a', '#ffd84a', '#ff8ad8'].forEach((g, i) => { const x = bx + Math.cos(i * 2.1) * cr * 0.55, y = by + 2 + Math.sin(i * 1.7) * cry * 0.5, s = 1.3 + (i % 3) * 0.4; blob(ctx, () => { ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.8, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.8, y); ctx.closePath(); }, g, null, 0, LW * 0.4); sparkle(ctx, x + s * 0.4, y - s * 0.5, s * 0.9, '#ffffff', Math.max(0, Math.sin(t * 2.3 + i * 1.9))); });
      ctx.restore();
      for (let i = 0; i < 6; i++) { const u = (i / 5 - 0.5) * 1.3, x = bx + u * cr, y = by + 1 - cry * 0.82 * Math.sqrt(Math.max(0, 1 - u * u)); blob(ctx, () => { ctx.moveTo(x - 1.2, y - 0.5); ctx.lineTo(x, y + 2.6); ctx.lineTo(x + 1.2, y - 0.5); ctx.closePath(); }, '#e8c8a0', null, 0, LW * 0.5); }
      return F;
    },
    armDeco(ctx, J, k) { const a = J.elbow[k], b = J.hand[k]; for (const [q, r, s] of [[0.35, 2.4, 1], [0.65, 2, 2.4]]) { const c = mixP(a, b, q); rock(ctx, c.x + (k ? 1 : -1) * 2, c.y - 1, r, this.pal.rock, this.pal.rockShade, s + k); } },
    head(ctx, J, A, st, r) {
      const pal = this.pal;
      for (const sd of [-1, 1]) blob(ctx, () => { ctx.moveTo(sd * r * 0.35, -r * 0.72); ctx.quadraticCurveTo(sd * r * 1.25, -r * 1.0, sd * r * (1.15 + 0.1 * st), -r * (1.35 + 0.15 * st)); ctx.quadraticCurveTo(sd * r * 0.95, -r * 0.95, sd * r * 0.78, -r * 0.42); ctx.closePath(); }, pal.horn, pal.hornShade, 0.8);
      blob(ctx, () => ctx.ellipse(0, 0, r * 1.05, r * 0.95, 0, 0, TAU), pal.skin, pal.shade, 1.4);
      for (const [x, y, rr] of [[-0.6, -0.55, 0.22], [0.5, -0.7, 0.18], [0.75, 0.1, 0.16]]) ell(ctx, x * r, y * r, rr * r, rr * r * 0.8, pal.limb, LW * 0.6, 0, pal.shade);
      stroke(ctx, () => { ctx.moveTo(-r * 0.78, -r * 0.38); ctx.quadraticCurveTo(0, -r * 0.02, r * 0.78, -r * 0.38); }, INK, LW * 1.7);
      sockets(ctx, J, A, 0, -r * 0.12, r * 0.24, r * 0.85, { col: pal.eye, tall: 1.05, pupil: 0.34, seed: 1 });
      grin(ctx, 0, r * 0.45, r * 1.3, J.mouth, { teeth: 10, curve: 0.55, inside: '#2a0804', glow: J.charge > 0.1 ? '#ff7a2a' : null });
    },
  };

  // Mournroot: a dead tree from a graveyard that stood up. A wooden mask with knot-hole eyes, antlers of
  // branches dripping moss, roots for fingers, and a seed glowing in the hollow of its chest.
  SPEC.mournroot = {
    scale: 1.05, seed: 2.1, fingers: 5, fingerLen: 1.3, toes: 4, aura: '#9af06a',
    prop: prop({ thigh: 22, shin: 22, upper: 27, fore: 29, torso: 34, headR: 9, sw: 14, hw: 7, armW: 4.6, foreW: 5, legW: 5.8, calfW: 5.4, hand: 12, traps: 4 }),
    pal: { skin: '#7a5638', shade: '#4a321e', limb: '#6e4c30', hand: '#5a3c24', ink: '#140c06', moss: '#78c850', mossDark: '#3a7a2a', flower: '#ff8ac8', flower2: '#ffe2f0', eye: '#b8ff6a', magic: '#b8ff6a', trail: '#9af06a' },
    moves: { light: 'reach', heavy: 'roar' },
    trunk(ctx, J) {
      const pal = this.pal, t = J.t;
      const F = trunk(ctx, this, J, { cage: 0.6, ribs: 4, waist: true, waistTop: 0.55, ribCol: '#2a1a0c', ribW: 1.6, ribA: 0.9 });
      const { top, cageB, xAt } = F;
      for (let i = 0; i < 4; i++) { const x = J.shC.x + (i - 1.5) * 3.6; stroke(ctx, () => { ctx.moveTo(x, top + 2); ctx.lineTo(x + Math.sin(i) * 1.5, cageB + 6); }, '#3a2414', LW * 0.6, 0.5); }
      const hy = lerp(top, cageB, 0.45), hx = xAt(hy);
      ell(ctx, hx, hy, 3.2, 4, '#1a0c04', LW);
      glow(ctx, hx, hy, 6 + J.charge * 10, pal.eye, 0.6 + 0.2 * Math.sin(t * 2.4) + J.charge * 0.4);
      ell(ctx, hx, hy + 0.5, 1.4, 1.8, '#e8ffb0', 0);
      for (const sd of [-1, 1]) { const s = J.sh[sd > 0 ? 1 : 0]; ell(ctx, s.x - sd * 1, J.shC.y + 0.5, 4.2, 2.6, pal.moss, LW * 0.8, 0, pal.mossDark); for (let i = 0; i < 3; i++) vine(ctx, P(s.x + sd * (i - 1) * 1.6, J.shC.y + 2), P(s.x + sd * (i - 1) * 1.6, J.shC.y + 7 + i * 2 + Math.sin(t * 1.5 + i) * 0.6), 0.4, i, pal.moss, null, 0.8); }
      return F;
    },
    armDeco(ctx, J, k) { const c = mixP(J.elbow[k], J.hand[k], 0.4); vine(ctx, c, P(c.x + (k ? 1 : -1) * 0.5, c.y + 7 + Math.sin(J.t * 1.6 + k) * 0.6), 0.5, k, this.pal.moss, null, 0.8); },
    head(ctx, J, A, st, r) {
      const pal = this.pal, t = J.t, L = r * (0.8 + st * 0.35);
      for (const sd of [-1, 1]) {
        const a = P(sd * r * 0.4, -r * 0.8), b = P(sd * (r * 0.7 + L * 0.5), -r * 0.8 - L * 0.7), c = P(sd * (r * 0.5 + L * 0.95), -r * 0.9 - L * 1.3);
        limb(ctx, [a, b, c], [1.6, 1.2, 0.6], pal.limb, pal.shade);
        for (const [q, ln] of [[0.45, 0.45], [0.8, 0.35]]) { const s = mixP(b, c, q - 0.3), e = P(s.x + sd * L * ln * 0.6, s.y - L * ln * 0.5); limb(ctx, [s, e], [0.9, 0.45], pal.limb, pal.shade); if (st >= 3) vine(ctx, e, P(e.x, e.y + 5 + Math.sin(t * 1.4 + q) * 0.5), 0.3, q, pal.moss, null, 0.6); if (st >= 4) flower(ctx, e.x, e.y, 1.8, sd > 0 ? pal.flower : pal.flower2, '#ffe04a', t * 0.3); }
        if (st >= 2) flower(ctx, c.x, c.y, 2.2, pal.flower, '#ffe04a', t * 0.2 + sd);
      }
      blob(ctx, () => ctx.ellipse(0, 0, r * 0.8, r * 1.15, 0, 0, TAU), vgrad(ctx, -r * 1.15, r * 1.15, '#9a7450', '#5a3c22'), pal.shade, 1.4);
      for (let i = -2; i <= 2; i++) stroke(ctx, () => { ctx.moveTo(i * r * 0.22, -r * 0.95); ctx.quadraticCurveTo(i * r * 0.3, 0, i * r * 0.2, r * 1.0); }, '#3a2414', LW * 0.55, 0.55);
      blob(ctx, () => ctx.ellipse(0, -r * 0.95, r * 0.7, r * 0.3, 0, Math.PI, TAU), pal.moss, pal.mossDark, 0.6, LW * 0.7);
      sockets(ctx, J, A, 0, -r * 0.15, r * 0.27, r * 0.8, { col: pal.eye, tall: 1.4, slant: -0.25, pupil: 0.3, seed: 2 });
      ell(ctx, 0, r * 0.62, r * 0.16, r * (0.22 + J.mouth * 0.35), '#1a0c04', LW);
    },
    front(ctx, J) {
      // (Grave bloom: petals bursting out of it.)
      if (J.mv !== 'roar' || J.charge < 0.05) return;
      const n = 12, R = 10 + J.charge * 26, cy = lerp(J.shC.y, J.pelvis.y, 0.3);
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + J.t * 0.8; ctx.globalAlpha = J.charge; flower(ctx, J.shC.x + Math.cos(a) * R, cy + Math.sin(a) * R * 0.75, 1.6 + J.charge, i % 2 ? this.pal.flower : this.pal.flower2, '#ffe04a', a); ctx.globalAlpha = 1; }
    },
  };

  // Bog Wader: drowned, grey-green and dripping, on legs like a heron's. Weed hangs over its face with one
  // eye showing through, its jaw hangs slack, and reeds grow up through its ribs.
  SPEC.bogwader = {
    scale: 1.08, seed: 3.7, fingerLen: 1.25, aura: '#7ae0ff',
    prop: prop({ thigh: 30, shin: 33, upper: 26, fore: 29, torso: 22, headR: 9, neck: 7, sw: 9, hw: 4.5, fw: 9, armW: 2.8, legW: 3, hand: 10 }),
    pal: { skin: '#8fb4ac', shade: '#557a74', limb: '#86aca4', hand: '#7aa098', ink: '#0c1614', weed: '#3a7a4a', weedDark: '#1e4a2a', eye: '#e8ff7a', water: '#9ae8ff', reed: '#6a9a3a', cattail: '#6a4220', magic: '#9ae8ff', trail: '#9ae8ff' },
    moves: { light: 'claw', heavy: 'stomp' },
    back(ctx, J) { const pal = this.pal, t = J.t; for (const [dx, hgt, ph] of [[-5, 30, 0], [4, 36, 1.3], [-1, 26, 2.2]]) { const b = P(J.shC.x + dx, lerp(J.shC.y, J.pelvis.y, 0.6)), tip = P(b.x + Math.sin(t * 0.9 + ph) * 2, b.y - hgt * (0.6 + J.st * 0.1)); const path = () => { ctx.moveTo(b.x, b.y); ctx.quadraticCurveTo(b.x + dx * 0.2, (b.y + tip.y) / 2, tip.x, tip.y); }; stroke(ctx, path, INK, 2.6); stroke(ctx, path, pal.reed, 1.2); ell(ctx, tip.x, tip.y + 3, 1.3, 3.2, pal.cattail, LW * 0.7); } },
    trunk(ctx, J) {
      const F = trunk(ctx, this, J, { cage: 0.6, ribs: 4, ribA: 0.75 });
      for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) ell(ctx, J.shC.x + sd * (4 + i * 2.4), J.shC.y + 1.5 + (i % 2) * 1.4, 1.1, 0.9, '#d8e0c8', LW * 0.5, 0, '#8a9a80');
      return F;
    },
    armDeco(ctx, J, k) { const c = mixP(J.elbow[k], J.hand[k], 0.3); vine(ctx, c, P(c.x, c.y + 8), 0.5, k + J.t, this.pal.weed, null, 0.9); },
    handDeco(ctx, J, k) { const hd = J.hand[k]; drip(ctx, hd.x, hd.y + this.prop.hand * 0.9, J.t, k * 0.7, this.pal.water); },
    head(ctx, J, A, st, r) {
      const pal = this.pal, t = J.t;
      blob(ctx, () => ctx.ellipse(0, -r * 0.1, r * 0.85, r * 1.2, 0, 0, TAU), pal.skin, pal.shade, 1.4);
      ell(ctx, r * 0.15, r * 0.75, r * 0.32, r * (0.3 + 0.4 * (0.3 + J.mouth)), '#0c1614', LW);
      sockets(ctx, J, A, -r * 0.28, -r * 0.05, r * 0.3, 0, { one: 1, col: pal.eye, tall: 1.1, pupil: 0.35, seed: 3 });
      const n = 9, len = r * (1.8 + st * 0.35);
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1) - 0.5, x0 = u * r * 1.6;
        if (Math.abs(x0 + r * 0.28) < r * 0.3) continue;
        const sw = Math.sin(t * 1.3 + i * 0.9) * 1.2, end = -r * 1.15 + len * (0.75 + 0.25 * Math.sin(i * 1.9));
        vine(ctx, P(x0 * 0.7, -r * 1.15), P(x0 * 1.15 + sw, end), 0.7, i, i % 2 ? pal.weed : pal.weedDark, null, 1.5);
        if (i % 3 === 0) drip(ctx, x0 * 1.15 + sw, end + 1, t, i * 0.4, pal.water, 7);
      }
      blob(ctx, () => ctx.ellipse(0, -r * 1.05, r * 0.85, r * 0.35, 0, Math.PI, TAU), pal.weedDark, null, 0, LW * 0.8);
    },
    front(ctx, J) { if (J.mv !== 'stomp' || J.M.s < 0.05) return; const g = J.ground[J.side > 0 ? 1 : 0], s = J.M.s; for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; stroke(ctx, () => { ctx.moveTo(g.x + Math.cos(a) * 4, g.y + Math.sin(a) * 2); ctx.quadraticCurveTo(g.x + Math.cos(a) * 10 * s, g.y - 10 * s, g.x + Math.cos(a) * 16 * s, g.y + Math.sin(a) * 4 - 4 * s); }, this.pal.water, 1.6, s); } },
  };

  // Cinderhusk: burnt hollow in a fire that never went out. Charcoal with glowing cracks, a furnace for a
  // ribcage, a horned skull with fire for eyes and flames for hair; it reaches into its own chest for embers.
  SPEC.cinderhusk = {
    seed: 4.2, hold: 'ember', pickFrom: 'chest', heaveHold: 'magma', aura: '#ff9a4a',
    prop: prop({ thigh: 22, shin: 23, upper: 25, fore: 26, torso: 30, headR: 10, sw: 12.5, armW: 4, foreW: 4.6, legW: 4.4, hand: 10.5 }),
    pal: { skin: '#2e2626', shade: '#141010', limb: '#2a2222', hand: '#241c1c', ink: '#050202', crack: '#ff7a2a', hot: '#ffd060', claw: '#ff9a4a', magic: '#ffb040', trail: '#ff9a4a' },
    moves: { light: 'throw', heavy: 'heave' },
    back(ctx, J) { const t = J.t; for (const k of [0, 1]) for (let i = 0; i < 3; i++) { const q = (t * 0.35 + i / 3 + k * 0.5) % 1, s = J.sh[k]; ctx.globalAlpha = 0.45 * (1 - q); ell(ctx, s.x + Math.sin(t + i) * 2, s.y - 3 - q * 18, 2.5 + q * 4, 2 + q * 3.5, '#5a5050', 0); ctx.globalAlpha = 1; const e = (t * 0.6 + i * 0.33) % 1; dot(ctx, s.x + Math.sin(t * 2 + i * 2) * 4, s.y - 2 - e * 22, 0.6, '#ffb040', 1 - e); } },
    trunk(ctx, J) {
      const t = J.t;
      const F = trunk(ctx, this, J, { cage: 0.6, ribs: 0, spine: true, boneCol: '#3a3030' });
      const { top, cageB, xAt, wC } = F;
      ctx.save(); ctx.beginPath(); F.chest(); ctx.clip();
      const cy = lerp(top, cageB, 0.55), cx = xAt(cy), fl = 0.85 + 0.15 * Math.sin(t * 11) + J.charge * 0.3;
      ctx.fillStyle = rgrad(ctx, cx, cy + 2, wC * 1.5 * fl, [[0, '#fff6c0'], [0.35, '#ffb040'], [0.75, '#e04a10'], [1, '#3a0a04']]); ctx.fillRect(cx - wC * 2, top - 4, wC * 4, cageB - top + 8);
      for (let i = 0; i < 4; i++) flame(ctx, cx + (i - 1.5) * wC * 0.45, cageB, wC * 0.25, (cageB - top) * 0.5, t, i * 1.7, '#ff7a2a', '#fff2a0');
      ctx.restore();
      for (let i = 0; i < 4; i++) { const y = top + (cageB - top) * (0.22 + i * 0.2), x = xAt(y), wr = wC * (0.95 - i * 0.08); for (const sd of [-1, 1]) limb(ctx, [P(x + sd * 0.6, y - 0.4), P(x + sd * wr * 0.6, y - 1.4), P(x + sd * wr, y + 2.2)], [0.9, 0.8, 0.6], '#3a3232', '#1a1414'); }
      limb(ctx, [P(J.shC.x, top + 1.5), P(xAt(cageB - 2), cageB - 2)], [1.1, 0.9], '#3a3232', '#1a1414');
      glow(ctx, cx, cy, wC * 2, '#ff7a2a', 0.35 + J.charge * 0.4);
      return F;
    },
    legDeco(ctx, J, k) { this.cracks(ctx, J.hips[k], J.knee[k], k); this.cracks(ctx, J.knee[k], J.ankle[k], k + 3); },
    armDeco(ctx, J, k) { this.cracks(ctx, J.sh[k], J.elbow[k], k + 5); this.cracks(ctx, J.elbow[k], J.hand[k], k + 7); },
    cracks(ctx, a, b, s) {
      const d = norm(a, b), nx = -d.y, ny = d.x, a1 = 0.55 + 0.25 * Math.sin((this.t || 0) * 2 + s);
      const pts = []; for (let i = 0; i <= 4; i++) { const c = mixP(a, b, 0.15 + i * 0.17), o = (i % 2 ? 1 : -1) * 0.9 * Math.sin(s + i); pts.push(P(c.x + nx * o, c.y + ny * o)); }
      stroke(ctx, () => pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))), this.pal.crack, LW * 0.9, a1 + 0.2);
    },
    head(ctx, J, A, st, r) {
      const pal = this.pal, t = J.t;
      for (let i = 0; i < 3 + st; i++) { const u = i / (2 + st) - 0.5; flame(ctx, u * r * 1.3, -r * 0.6, r * 0.28, r * (0.8 + 0.25 * st) * (1 - Math.abs(u)), t, i * 2.3, '#ff5a1a', '#ffe08a'); }
      glow(ctx, 0, -r * 1.2, r * 2, '#ff7a2a', 0.4);
      for (const sd of [-1, 1]) blob(ctx, () => { ctx.moveTo(sd * r * 0.55, -r * 0.55); ctx.bezierCurveTo(sd * r * 1.5, -r * 0.7, sd * r * (1.7 + 0.15 * st), -r * (1.2 + 0.2 * st), sd * r * (1.35 + 0.2 * st), -r * (1.7 + 0.25 * st)); ctx.quadraticCurveTo(sd * r * 1.25, -r * 0.95, sd * r * 0.75, -r * 0.2); ctx.closePath(); }, '#3a3030', '#1a1414', 0.8);
      blob(ctx, () => { ctx.moveTo(-r * 0.9, -r * 0.2); ctx.bezierCurveTo(-r * 1.0, -r * 1.1, r * 1.0, -r * 1.1, r * 0.9, -r * 0.2); ctx.quadraticCurveTo(r * 0.8, r * 0.6, r * 0.45, r * 0.95); ctx.lineTo(-r * 0.45, r * 0.95); ctx.quadraticCurveTo(-r * 0.8, r * 0.6, -r * 0.9, -r * 0.2); ctx.closePath(); }, pal.skin, pal.shade, 1.3);
      stroke(ctx, () => { ctx.moveTo(-r * 0.5, -r * 0.8); ctx.lineTo(-r * 0.3, -r * 0.5); ctx.lineTo(-r * 0.45, -r * 0.3); ctx.moveTo(r * 0.6, -r * 0.6); ctx.lineTo(r * 0.4, -r * 0.45); }, pal.crack, LW * 0.8, 0.85);
      sockets(ctx, J, A, 0, -r * 0.15, r * 0.3, r * 0.8, { col: '#ffd060', tall: 1.0, pupil: 0.5, slant: 0.35, seed: 4 });
      grin(ctx, 0, r * 0.55, r * 0.6, J.mouth, { teeth: 6, sharp: true, curve: 0.1, inside: '#3a0a04', glow: '#ff7a2a', tooth: '#4a3a3a' });
    },
  };

  // Pallid Saint: a temple statue that walked out when the temple fell. Cracked porcelain mended with gold,
  // a face that weeps gold, a halo of floating blades, and long gilded claws.
  SPEC.pallid_saint = {
    scale: 1.08, seed: 5.1, fingerLen: 1.35, aura: '#ffd86a',
    prop: prop({ thigh: 26, shin: 27, upper: 28, fore: 30, torso: 31, headR: 8.5, neck: 10, sw: 10, hw: 5, armW: 2.8, legW: 3.2, hand: 11 }),
    pal: { skin: '#efe6d8', shade: '#b8ab98', limb: '#e8dece', hand: '#e0d4c2', ink: '#2a2018', gold: '#ffc83a', goldDark: '#b8861a', cloth: '#f8f2e8', clothShade: '#d0c4b0', claw: '#ffc83a', eye: '#fff2b0', magic: '#ffe08a', trail: '#ffd86a' },
    moves: { light: 'claw', heavy: 'slam2' },
    back(ctx, J, A, st) {
      const pal = this.pal, t = J.t, hc = J.head, n = 5 + st * 2, R = this.prop.headR * (1.9 + st * 0.12);
      glow(ctx, hc.x, hc.y, R * 1.3, '#ffe08a', 0.35);
      stroke(ctx, () => ctx.arc(hc.x, hc.y, R * 0.82, 0, TAU), pal.gold, 0.9, 0.7);
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + t * 0.25; ctx.save(); ctx.translate(hc.x + Math.cos(a) * R, hc.y + Math.sin(a) * R); ctx.rotate(a + Math.PI / 2); blob(ctx, () => { ctx.moveTo(0, -4.2); ctx.lineTo(1.1, 0); ctx.lineTo(0, 2.2); ctx.lineTo(-1.1, 0); ctx.closePath(); }, pal.gold, pal.goldDark, 0.4, LW * 0.6); ctx.restore(); }
    },
    trunk(ctx, J) {
      const pal = this.pal, p = this.prop, pe = J.pelvis;
      const F = trunk(ctx, this, J, { cage: 0.62, ribs: 3, ribA: 0.3, waist: true });
      const { top, cageB, xAt } = F;
      stroke(ctx, () => { ctx.moveTo(J.sh[0].x + 2, top + 2); ctx.lineTo(xAt(cageB) + 3, cageB - 1); }, pal.gold, 1.6);
      stroke(ctx, () => { ctx.moveTo(xAt(top + 3) + 3, top + 3); ctx.lineTo(xAt(top + 7) + 1, top + 7); ctx.lineTo(xAt(top + 10) + 4, top + 11); }, pal.goldDark, LW * 0.9);
      for (let i = 0; i < 7; i++) { const u = i / 6 - 0.5, x = pe.x + u * (p.hw * 2 + 6), sw = Math.sin(J.t * 1.6 + i); blob(ctx, () => { ctx.moveTo(x - 1.6, pe.y - 2); ctx.lineTo(x + 1.6, pe.y - 2); ctx.lineTo(x + 1.2 + sw, pe.y + 9 + (i % 3) * 2.5); ctx.lineTo(x - 0.4 + sw, pe.y + 7 + (i % 2) * 3); ctx.lineTo(x - 1.4 + sw, pe.y + 9.5); ctx.closePath(); }, pal.cloth, pal.clothShade, 0.6, LW * 0.8); }
      stroke(ctx, () => { ctx.moveTo(pe.x - p.hw - 4, pe.y - 2); ctx.lineTo(pe.x + p.hw + 4, pe.y - 2); }, pal.gold, 1.4);
      return F;
    },
    armDeco(ctx, J, k) { const c = mixP(J.elbow[k], J.hand[k], 0.75); stroke(ctx, () => ctx.arc(c.x, c.y, this.prop.armW * 0.6, 0, TAU), this.pal.gold, 1); },
    head(ctx, J, A, st, r) {
      const pal = this.pal, t = J.t, open = J.M ? Math.max(J.M.w, J.M.s) > 0.25 : false;
      blob(ctx, () => ctx.ellipse(0, 0, r * 0.75, r * 1.12, 0, 0, TAU), vgrad(ctx, -r, r, '#fffaf0', '#d8ccb8'), pal.shade, 1.1);
      stroke(ctx, () => { ctx.moveTo(-r * 0.2, -r * 1.1); ctx.lineTo(-r * 0.05, -r * 0.6); ctx.lineTo(-r * 0.3, -r * 0.35); ctx.moveTo(r * 0.55, -r * 0.5); ctx.lineTo(r * 0.3, -r * 0.15); }, pal.goldDark, LW * 1.1);
      if (open) sockets(ctx, J, A, 0, -r * 0.2, r * 0.22, r * 0.62, { col: pal.gold, tall: 1.25, pupil: 0.3, seed: 5 });
      else for (const sd of [-1, 1]) stroke(ctx, () => { ctx.moveTo(sd * r * 0.5, -r * 0.25); ctx.quadraticCurveTo(sd * r * 0.3, -r * 0.05, sd * r * 0.1, -r * 0.25); }, INK, LW * 1.2);
      for (const sd of [-1, 1]) { stroke(ctx, () => { ctx.moveTo(sd * r * 0.32, -r * 0.1); ctx.quadraticCurveTo(sd * r * 0.38, r * 0.4, sd * r * 0.3, r * 0.85); }, pal.gold, 1.1); drip(ctx, sd * r * 0.3, r * 0.9, t, sd * 0.6 + 1, pal.gold, 6); }
      if (J.mouth > 0.25) ell(ctx, 0, r * 0.55, r * 0.08, r * 0.12 + J.mouth * r * 0.2, '#2a2018', LW * 0.8);
      else stroke(ctx, () => { ctx.moveTo(-r * 0.12, r * 0.55); ctx.lineTo(r * 0.12, r * 0.55); }, INK, LW);
    },
  };

  // Lampwight: walks the edge of every battlefield looking for the lost. Its head is an iron lantern with a
  // ghostly flame for a face, a ragged cloak hangs off its shoulders, and it swings a second lantern on a chain.
  SPEC.lampwight = {
    scale: 1.04, seed: 6.3, fingerLen: 1.25, headDrop: 2, aura: '#7affd8',
    prop: prop({ thigh: 25, shin: 26, upper: 28, fore: 30, torso: 27, neck: 12, headR: 8.5, sw: 9, hw: 4.5, armW: 2.6, legW: 3, hand: 10 }),
    pal: { skin: '#5a6a74', shade: '#38444c', limb: '#56666e', hand: '#4e5c64', ink: '#0a1012', cloak: '#2a4a4a', cloakDark: '#163030', flame: '#7affd8', iron: '#3a3434', magic: '#9affe0', trail: '#7affd8' },
    moves: { light: 'sweep', heavy: 'cast' },
    back(ctx, J) {
      const pal = this.pal, t = J.t, sl = J.sh[0], sr = J.sh[1], bot = lerp(J.pelvis.y, Math.min(J.knee[0].y, J.knee[1].y), 0.6) + 4;
      blob(ctx, () => { ctx.moveTo(sl.x - 3, sl.y - 1); ctx.quadraticCurveTo(J.shC.x, J.shC.y - 5, sr.x + 3, sr.y - 1); ctx.lineTo(sr.x + 7, bot); for (let i = 0; i <= 8; i++) { const x = lerp(sr.x + 7, sl.x - 7, i / 8); ctx.lineTo(x + Math.sin(t * 1.5 + i) * 0.8, bot + (i % 2 ? -4 : 2)); } ctx.closePath(); }, pal.cloakDark, '#0a1a1a', 1.2);
    },
    trunk(ctx, J) {
      const pal = this.pal;
      const F = trunk(ctx, this, J, { cage: 0.62, ribs: 4, ribA: 0.7 });
      for (const sd of [-1, 1]) { const s = J.sh[sd > 0 ? 1 : 0]; blob(ctx, () => { ctx.moveTo(s.x - sd * 6, s.y - 3); ctx.quadraticCurveTo(s.x + sd * 4, s.y - 3, s.x + sd * 3.5, s.y + 3); ctx.lineTo(s.x + sd * 2, s.y + 12); ctx.lineTo(s.x - sd * 0.5, s.y + 9); ctx.lineTo(s.x - sd * 2, s.y + 13); ctx.lineTo(s.x - sd * 4, s.y + 4); ctx.closePath(); }, pal.cloak, pal.cloakDark, 1); }
      blob(ctx, () => { ctx.moveTo(J.shC.x - 6, J.shC.y - 1); ctx.quadraticCurveTo(J.shC.x, J.shC.y + 3, J.shC.x + 6, J.shC.y - 1); ctx.quadraticCurveTo(J.shC.x, J.shC.y - 6, J.shC.x - 6, J.shC.y - 1); }, pal.cloak, pal.cloakDark, 0.6);
      return F;
    },
    handDeco(ctx, J, k) {
      if (k !== 1) return;
      const pal = this.pal, t = J.t, hd = J.hand[1], swing = Math.sin(t * 1.8) * 0.25 + (J.trail ? J.trail.k * 0.9 : 0);
      const end = P(hd.x + Math.sin(swing) * 9, hd.y + Math.cos(swing) * 9);
      stroke(ctx, () => { ctx.moveTo(hd.x, hd.y + 1); ctx.lineTo(end.x, end.y); }, pal.iron, 1.1);
      this.lantern(ctx, end.x, end.y + 4, 3.2, t, J.charge, J.look, false);
    },
    lantern(ctx, x, y, r, t, ch, look, face) {
      const pal = this.pal;
      glow(ctx, x, y, r * (4 + ch * 3), pal.flame, 0.45 + ch * 0.4);
      stroke(ctx, () => ctx.arc(x, y - r * 1.55, r * 0.35, Math.PI, TAU), pal.iron, 1);
      blob(ctx, () => { ctx.moveTo(x - r * 0.6, y - r * 1.25); ctx.lineTo(x + r * 0.6, y - r * 1.25); ctx.lineTo(x + r * 1.05, y - r * 0.85); ctx.lineTo(x - r * 1.05, y - r * 0.85); ctx.closePath(); }, pal.iron, null);
      blob(ctx, () => ctx.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.75), 'rgba(160,255,230,0.25)', null);
      const fl = 1 + Math.sin(t * 10) * 0.08 + ch * 0.3;
      ctx.fillStyle = vgrad(ctx, y - r * 0.8 * fl, y + r * 0.7, '#ffffff', pal.flame);
      ctx.beginPath(); ctx.moveTo(x, y - r * 0.85 * fl); ctx.quadraticCurveTo(x + r * 0.7, y + r * 0.1, x, y + r * 0.75); ctx.quadraticCurveTo(x - r * 0.7, y + r * 0.1, x, y - r * 0.85 * fl); ctx.fill();
      if (face) for (const sd of [-1, 1]) { const ex = x + sd * r * 0.28 + look.x * r * 0.15, ey = y + r * 0.05 + look.y * r * 0.1; glow(ctx, ex, ey, r * 0.5, '#ffffff', 0.8); dot(ctx, ex, ey, r * 0.12, '#0a2a2a'); }
      for (const u of [-0.85, -0.3, 0.3, 0.85]) stroke(ctx, () => { ctx.moveTo(x + u * r, y - r * 0.85); ctx.lineTo(x + u * r, y + r * 0.9); }, pal.iron, Math.abs(u) > 0.5 ? 1.2 : 0.7);
      blob(ctx, () => ctx.rect(x - r * 1.05, y + r * 0.88, r * 2.1, r * 0.4), pal.iron, null);
    },
    head(ctx, J, A, st, r) { this.lantern(ctx, 0, r * 0.1, r * 0.95, J.t, J.charge, J.look, true); },
  };

  // Briarbone: brambles grew over a fallen giant's bones and stood it back up. A long animal skull under a
  // crown of thorns and roses, bare ribs with vines wound through, roses at the joints.
  SPEC.briarbone = {
    seed: 7.4, fingerLen: 1.3, aura: '#ff5a7a',
    prop: prop({ thigh: 24, shin: 24, upper: 26, fore: 27, torso: 30, headR: 9.5, sw: 12, armW: 2.6, legW: 3, hand: 10 }),
    pal: { skin: '#e8e0c8', shade: '#a89c80', bone: '#e8e0c8', ink: '#1a1410', vine: '#2f6a2a', vineLight: '#5aa040', thorn: '#d8e8b0', rose: '#e83a5a', roseDark: '#8a1430', eye: '#ff4a6a', claw: '#d8e8b0', magic: '#ff5a7a', trail: '#5aa040' },
    moves: { light: 'reach', heavy: 'sweep' },
    trunk(ctx, J) {
      const pal = this.pal, t = J.t;
      const F = trunk(ctx, this, J, { cage: 0.6, ribs: 0, chestCol: '#2a1a14' });
      const { top, cageB, xAt, wC } = F;
      for (let i = 0; i < 5; i++) { const y = top + (cageB - top) * (0.15 + i * 0.18), x = xAt(y), wr = wC * (0.98 - i * 0.07); for (const sd of [-1, 1]) limb(ctx, [P(x + sd * 0.6, y - 0.4), P(x + sd * wr * 0.6, y - 1.4), P(x + sd * wr, y + 2.4)], [0.95, 0.85, 0.6], pal.bone, pal.shade); }
      limb(ctx, [P(J.shC.x, top + 1), P(xAt(cageB - 2), cageB - 2)], [1.2, 1], pal.bone, pal.shade);
      vine(ctx, P(J.sh[0].x, top + 2), P(xAt(cageB) + wC * 0.4, cageB + 1), 1.6, t * 0.3, pal.vine, pal.thorn, 1.3);
      vine(ctx, P(J.sh[1].x, top + 4), P(xAt(cageB) - wC * 0.5, cageB - 2), 1.4, 1 + t * 0.3, pal.vineLight, pal.thorn, 1.1);
      rose(ctx, J.sh[1].x - 1, top + 1, 2.4, pal.rose, pal.roseDark);
      rose(ctx, J.pelvis.x - this.prop.hw, J.pelvis.y - 1, 2, pal.rose, pal.roseDark);
      return F;
    },
    legDeco(ctx, J, k) { vine(ctx, J.hips[k], J.ankle[k], 1.3, k * 2, this.pal.vine, this.pal.thorn, 1); if (k) rose(ctx, J.knee[k].x, J.knee[k].y, 1.9, this.pal.rose, this.pal.roseDark); },
    armDeco(ctx, J, k) { vine(ctx, J.sh[k], J.hand[k], 1.2, k * 3 + 1, this.pal.vineLight, this.pal.thorn, 1); if (!k) rose(ctx, J.elbow[k].x, J.elbow[k].y, 1.8, this.pal.rose, this.pal.roseDark); },
    head(ctx, J, A, st, r) {
      const pal = this.pal, t = J.t, L = r * (0.7 + st * 0.3);
      for (const sd of [-1, 1]) {
        vine(ctx, P(sd * r * 0.4, -r * 0.9), P(sd * (r * 0.6 + L * 0.6), -r * 0.9 - L * 1.1), 0.9, sd, pal.vine, pal.thorn, 1.5);
        vine(ctx, P(sd * r * 0.2, -r * 1.0), P(sd * (r * 0.2 + L * 0.2), -r * 1.0 - L * 1.3), 0.6, sd + 2, pal.vineLight, pal.thorn, 1.1);
        if (st >= 2) rose(ctx, sd * (r * 0.6 + L * 0.6), -r * 0.9 - L * 1.1, 2 + st * 0.3, pal.rose, pal.roseDark);
        if (st >= 4) rose(ctx, sd * (r * 0.2 + L * 0.2), -r * 1.0 - L * 1.3, 1.8, pal.rose, pal.roseDark);
      }
      blob(ctx, () => { ctx.moveTo(-r * 0.85, -r * 0.4); ctx.bezierCurveTo(-r * 0.95, -r * 1.25, r * 0.95, -r * 1.25, r * 0.85, -r * 0.4); ctx.bezierCurveTo(r * 0.7, r * 0.1, r * 0.4, r * 0.9, r * 0.3, r * 1.5); ctx.lineTo(-r * 0.3, r * 1.5); ctx.bezierCurveTo(-r * 0.4, r * 0.9, -r * 0.7, r * 0.1, -r * 0.85, -r * 0.4); ctx.closePath(); }, vgrad(ctx, -r, r * 1.5, '#f8f2e0', '#c8bca0'), pal.shade, 1.2);
      sockets(ctx, J, A, 0, -r * 0.35, r * 0.3, r * 0.95, { col: pal.eye, tall: 1.15, slant: 0.4, pupil: 0.28, seed: 7 });
      blob(ctx, () => { ctx.moveTo(0, r * 0.45); ctx.lineTo(-r * 0.18, r * 0.75); ctx.lineTo(r * 0.18, r * 0.75); ctx.closePath(); }, '#1a0c08', null, 0, LW * 0.7);
      grin(ctx, 0, r * 1.3, r * 0.32, J.mouth * 0.8, { teeth: 5, curve: 0, sharp: true, tooth: '#f2ead6' });
      vine(ctx, P(-r * 0.85, -r * 0.2), P(r * 0.5, r * 0.6), 0.8, t * 0.2, pal.vine, pal.thorn, 1.1);
    },
  };

  // Stormstilt: its head is a thundercloud, glaring out of the dark inside, on legs like stilts. It flicks
  // lightning from a long way off, and when anything comes close it claps.
  SPEC.stormstilt = {
    scale: 1.1, seed: 8.6, fingers: 3, fingerLen: 1.5, hold: 'spark', aura: '#ffe84a',
    prop: prop({ thigh: 32, shin: 35, upper: 31, fore: 33, torso: 16, neck: 3, headR: 12, sw: 7, hw: 3.5, fw: 11, armW: 2.2, legW: 2.3, hand: 9, foot: 6.5 }),
    pal: { skin: '#4a5878', shade: '#2a3450', limb: '#46547a', hand: '#3e4a6c', ink: '#0a0e1a', cloud: '#d0d8ec', cloudDark: '#7a84a8', bolt: '#ffe84a', eye: '#fff8a0', claw: '#ffe84a', magic: '#ffe84a', trail: '#ffe84a' },
    moves: { light: 'needle', heavy: 'clap' },
    trunk(ctx, J) {
      const F = trunk(ctx, this, J, { cage: 0.7, ribs: 3, ribA: 0.6 });
      const { top, cageB, xAt } = F;
      stroke(ctx, () => { const x = xAt(top); ctx.moveTo(x - 1, top + 2); ctx.lineTo(x + 2, top + (cageB - top) * 0.4); ctx.lineTo(x - 1.5, top + (cageB - top) * 0.55); ctx.lineTo(x + 1.5, cageB); }, this.pal.bolt, 1, 0.8);
      return F;
    },
    bolt(ctx, x, y, len, ang, seed, a) {
      if (a < 0.05) return;
      const pts = [P(x, y)];
      for (let i = 1; i <= 5; i++) { const k = i / 5; pts.push(P(x + Math.sin(ang) * len * k + Math.sin(seed * 7 + i * 3.1) * 2.2, y + Math.cos(ang) * len * k)); }
      const path = () => pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
      glow(ctx, x + Math.sin(ang) * len * 0.5, y + Math.cos(ang) * len * 0.5, len * 0.8, this.pal.bolt, a * 0.6);
      stroke(ctx, path, this.pal.bolt, 1.6, a); stroke(ctx, path, '#ffffff', 0.6, a);
    },
    head(ctx, J, A, st, r) {
      const pal = this.pal, t = J.t;
      for (let i = 0; i < 6; i++) { const x = (i / 5 - 0.5) * r * 1.6 + Math.sin(t * 0.7 + i) * 0.6, y0 = r * 0.6 + ((t * 2 + i * 0.37) % 1) * 4; stroke(ctx, () => { ctx.moveTo(x, y0); ctx.lineTo(x - 0.8, y0 + 4); }, '#9ac8ff', 0.6, 0.6); }
      const puffs = [[0, -0.1, 0.75], [-0.6, 0.1, 0.55], [0.6, 0.05, 0.6], [-0.3, -0.55, 0.55], [0.35, -0.55, 0.6], [-0.95, 0.25, 0.4], [0.95, 0.25, 0.42], [0, 0.35, 0.6]];
      const n = Math.min(puffs.length, 5 + st);
      for (let i = 0; i < n; i++) { const [x, y, rr] = puffs[i]; ell(ctx, x * r + Math.sin(t * 0.8 + i) * 0.4, y * r, rr * r, rr * r * 0.85, vgrad(ctx, (y - rr) * r, (y + rr) * r, pal.cloud, pal.cloudDark), LW); }
      blob(ctx, () => ctx.ellipse(0, r * 0.05, r * 0.6, r * 0.32, 0, 0, TAU), '#0c1020', null, 0, 0);
      sockets(ctx, J, A, 0, r * 0.05, r * 0.16, r * 0.62, { col: pal.eye, tall: 0.7, wide: 1.4, slant: -0.35, pupil: 0.45, seed: 8, sock: '#0c1020' });
      const fl = (t * 0.9 + 0.3) % 2.6;
      this.bolt(ctx, -r * 0.5, r * 0.5, r * (0.9 + st * 0.15), 0.25, Math.floor(t * 4), fl < 0.18 ? 1 : J.charge > 0.3 ? J.charge : 0);
      this.bolt(ctx, r * 0.6, r * 0.45, r * (0.7 + st * 0.15), -0.3, Math.floor(t * 5) + 3, fl > 1.3 && fl < 1.42 ? 1 : J.charge > 0.6 ? J.charge * 0.8 : 0);
    },
    front(ctx, J) { if (J.mv !== 'clap' || J.M.s < 0.05) return; const m = mixP(J.hand[0], J.hand[1], 0.5); glow(ctx, m.x, m.y, 30 * J.M.s, '#fff8c0', J.M.s); for (let i = 0; i < 6; i++) this.bolt(ctx, m.x, m.y, 12 + 10 * J.M.s, (i / 6) * TAU, i * 3, J.M.s); },
  };

  // Geode Crawler: crawled up out of a crystal mine with half the mine grown into its back. It goes on all
  // fours, its head hanging low between its shoulders: six eyes and two crystal fangs.
  SPEC.geode_crawler = {
    scale: 1.05, seed: 9.2, crawl: true, fingers: 3, fingerLen: 1.3, aura: '#c8a0ff',
    prop: prop({ thigh: 18, shin: 20, upper: 30, fore: 32, torso: 28, neck: 2, headR: 8.5, sw: 16, hw: 8, fw: 14, armW: 5, bicep: 5.5, foreW: 6.5, legW: 5, hand: 12, traps: 5 }),
    pal: { skin: '#3a3048', shade: '#221a2e', limb: '#382e46', hand: '#30283e', ink: '#08040c', crystal: '#b88aff', crystal2: '#6ae8e0', light: '#f4e8ff', dark: '#5a3a9a', dark2: '#2a8a8a', claw: '#d0b0ff', eye: '#e8b0ff', magic: '#c8a0ff', trail: '#c8a0ff' },
    moves: { light: 'claw', heavy: 'crush' },
    back(ctx, J, A, st) {
      const pal = this.pal, n = 3 + st * 2, t = J.t;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1) - 0.5, x = J.shC.x + u * this.prop.sw * 2.2, y = J.shC.y + 3 + Math.abs(u) * 6;
        const hgt = (9 + st * 4) * (1 - Math.abs(u) * 0.9) + (i % 2) * 3, a = u * 1.2, two = i % 2;
        crystal(ctx, x, y, 2.2 + st * 0.4, hgt, a, two ? pal.crystal2 : pal.crystal, pal.light, two ? pal.dark2 : pal.dark);
        sparkle(ctx, x + Math.sin(a) * hgt * 0.8, y - Math.cos(a) * hgt * 0.8, 2, '#ffffff', Math.max(0, Math.sin(t * 2 + i * 1.3)));
      }
      glow(ctx, J.shC.x, J.shC.y - 6, 20 + st * 4, pal.crystal, 0.25);
    },
    trunk(ctx, J) { const F = trunk(ctx, this, J, { cage: 0.7, ribs: 0, waist: true, waistTop: 0.8 }); for (const [x, y, r, s] of [[-0.5, 0.3, 2.6, 1], [0.4, 0.5, 2.2, 2], [0, 0.75, 1.8, 3]]) rock(ctx, J.shC.x + x * this.prop.sw, lerp(F.top, F.cageB, y), r, '#4a3e5a', this.pal.shade, s); return F; },
    armDeco(ctx, J, k) { const sd = k ? 1 : -1, e = J.elbow[k]; crystal(ctx, e.x, e.y, 1.4, 6, sd * 0.6 - 0.2, k ? this.pal.crystal2 : this.pal.crystal, this.pal.light, k ? this.pal.dark2 : this.pal.dark); },
    legDeco(ctx, J, k) { const e = J.knee[k]; crystal(ctx, e.x, e.y, 1.2, 5, (k ? 1 : -1) * 0.7, this.pal.crystal, this.pal.light, this.pal.dark); },
    head(ctx, J, A, st, r) {
      const pal = this.pal, gape = J.mouth;
      for (const sd of [-1, 1]) blob(ctx, () => { ctx.moveTo(sd * r * 0.3, r * 0.4); ctx.quadraticCurveTo(sd * (r * 0.9 + gape * r * 0.5), r * 0.9, sd * (r * 0.2 + gape * r * 0.5), r * (1.5 + gape * 0.2)); ctx.quadraticCurveTo(sd * r * 0.4, r * 0.85, sd * r * 0.05, r * 0.55); ctx.closePath(); }, pal.crystal, pal.dark, 0.6);
      blob(ctx, () => { ctx.moveTo(-r * 1.0, -r * 0.3); ctx.quadraticCurveTo(0, -r * 1.0, r * 1.0, -r * 0.3); ctx.quadraticCurveTo(r * 0.8, r * 0.7, 0, r * 0.75); ctx.quadraticCurveTo(-r * 0.8, r * 0.7, -r * 1.0, -r * 0.3); ctx.closePath(); }, pal.skin, pal.shade, 1.2);
      for (const [x, y, s] of [[-0.35, -0.1, 0.2], [0.35, -0.1, 0.2], [-0.62, -0.32, 0.12], [0.62, -0.32, 0.12], [-0.18, 0.25, 0.11], [0.18, 0.25, 0.11]]) sockets(ctx, J, A, x * r, y * r, s * r, 0, { one: 1, col: pal.eye, tall: 1, pupil: 0.45, seed: 9 });
      if (st >= 3) for (const sd of [-1, 1]) crystal(ctx, sd * r * 0.5, -r * 0.55, 1.2, 4 + st, sd * 0.5, pal.crystal, pal.light, pal.dark);
    },
  };

  // The Dusk Courser (Sam, 3 Dec: one super fast giant with a cool animation): a gaunt ash-grey hound
  // on four long legs, its head a bone mask with a long muzzle and slanted pink eyes, and a mane of
  // dusk, flames in orange, pink and violet, over its shoulders and at the end of its whip of a tail.
  // In battle it gallops, the mane blazing up, dust at its paws and speed lines streaming off it, and
  // it pounces: a crouch, a leap high into the air, claws spread, and a landing that shakes the ground.
  SPEC.dusk_courser = {
    scale: 1.02, seed: 12.7, crawl: true, crawlOut: 4, minC: 0.2, gallop: 15, fingers: 3, fingerLen: 1.2, toes: 3, aura: '#ff7ab8',
    prop: prop({ thigh: 17, shin: 20, upper: 27, fore: 31, torso: 22, neck: 3, neckW: 3.2, headR: 9.5, sw: 12, hw: 6, fw: 10, armW: 3.3, bicep: 3.9, foreW: 3.2, legW: 3.9, thighW: 4.6, calfW: 3, hand: 9, foot: 8, traps: 4.5 }),
    pal: { skin: '#5c5866', shade: '#34303e', limb: '#57536a', hand: '#3e3a4a', ink: '#0c0a12', bone: '#efe6da', boneShade: '#b4a694', eye: '#ff3aa0', claw: '#f6efe2', scar: '#ff6ab8', m1: ['#ff6a1a', '#ffe08a'], m2: ['#ff2a8a', '#ffc0e0'], m3: ['#8a3aff', '#e8c0ff'], magic: '#ff7ab8', trail: '#ff7ab8' },
    moves: { light: 'claw', heavy: 'pounce' },
    /** A tongue of the mane, at (x, y), pointing along ang (0 is up). */
    tongue(ctx, x, y, w, hgt, ang, t, seed, cols) { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); flame(ctx, 0, 0, w, hgt, t, seed, cols[0], cols[1]); ctx.restore(); },
    back(ctx, J, A, st) {
      const pal = this.pal, p = this.prop, t = J.t, run = J.gal ? 1 : J.air ? 1 : 0, tf = t * (run ? 1.8 : 1);
      // The tail: a whip from the hips up behind it, lashing (faster at a run), a flame at its tip.
      const sd = Math.sin(t * 0.7 + 1) > 0 ? 1 : -1, pts = [], ws = [];
      for (let i = 0; i <= 6; i++) { const u = i / 6, lash = Math.sin(tf * 3.2 - u * 3) * (3 + 5 * run) * u; pts.push(P(J.pelvis.x + sd * (u * (14 + st * 2)) + lash, J.pelvis.y - 2 - u * (26 + st * 3) + Math.sin(u * Math.PI) * 5)); ws.push(lerp(2.6, 0.9, u)); }
      limb(ctx, pts, ws, pal.limb, pal.shade);
      const tip = pts[6], cols = [pal.m1, pal.m2, pal.m3];
      glow(ctx, tip.x, tip.y - 4, 10 + run * 6, pal.m2[1], 0.45);
      for (let i = 0; i < 3; i++) this.tongue(ctx, tip.x, tip.y + 1, 2.4 - i * 0.5, (8 + st * 1.5) * (1 + run * 0.4) * (1 - i * 0.2), (i - 1) * 0.35, tf, i * 2.1, cols[i]);
      // The mane: tongues of dusk in a crest over the shoulders and up the back of the neck.
      const n = 9 + st * 2, cx = J.shC.x, cy = J.shC.y + 4;
      glow(ctx, cx, cy - 10, 26 + st * 5 + run * 8, pal.m2[0], 0.3 + run * 0.15);
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1) - 0.5, a = u * (2.6 + run * 0.3), rr = p.sw * 0.95;
        const bx = cx + Math.sin(a) * rr, by = cy - Math.cos(a) * rr * 0.75;
        const hgt = (10 + st * 3) * (1 - Math.abs(u) * 0.75) * (1 + run * 0.22) + (i % 2) * 2.5;
        this.tongue(ctx, bx, by, 2.6 + st * 0.3, hgt, a * 1.05, tf, i * 1.7, cols[i % 3]);
      }
      // Embers off the mane, more at a run.
      for (let i = 0; i < 4 + run * 5; i++) { const k = ((tf * 0.9 + i * 0.29) % 1), x = cx + Math.sin(i * 2.3) * p.sw * (0.6 + k * 0.6), y = cy - 12 - k * (18 + st * 4); dot(ctx, x, y, 0.8 * (1 - k) + 0.3, i % 2 ? pal.m2[1] : pal.m1[1], 1 - k); }
    },
    // (Gaunt: a narrow waist under a deep chest of ribs, three old claw scars glowing on it.)
    trunk(ctx, J) {
      const F = trunk(ctx, this, J, { cage: 0.66, ribs: 4, ribA: 0.55, waist: true, waistTop: 0.5, ribCol: '#221e2a' });
      const { top, cageB, xAt } = F;
      for (let i = 0; i < 3; i++) { const y0 = lerp(top, cageB, 0.28 + i * 0.13), x0 = xAt(y0) + 1.5; stroke(ctx, () => { ctx.moveTo(x0 - 3.5, y0 - 2); ctx.lineTo(x0 + 3.5, y0 + 2.6); }, this.pal.scar, 0.9, 0.55 + 0.3 * J.charge); }
      return F;
    },
    // (Feathered fur down the backs of its forelegs, ash on ash.)
    armDeco(ctx, J, k) { const e = J.elbow[k], h = J.hand[k]; tufts(ctx, mixP(e, h, 0.15), mixP(e, h, 0.8), 2.2, '#423e4e', 3, J.t * (J.gal ? 3 : 1)); },
    legDeco(ctx, J, k) { tufts(ctx, mixP(J.knee[k], J.ankle[k], 0.2), mixP(J.knee[k], J.ankle[k], 0.75), 2, '#423e4e', 2, J.t); },
    head(ctx, J, A, st, r) {
      const pal = this.pal, t = J.t, gape = clamp(J.mouth, 0, 1.4), jy = gape * r * 0.75;
      // Ears, tall and swept back, dark with pink inside.
      for (const sd of [-1, 1]) {
        blob(ctx, () => { ctx.moveTo(sd * r * 0.35, -r * 0.55); ctx.quadraticCurveTo(sd * r * 0.95, -r * 1.2, sd * r * (1.15 + st * 0.06), -r * (1.75 + st * 0.08)); ctx.quadraticCurveTo(sd * r * 1.1, -r * 0.9, sd * r * 0.85, -r * 0.2); ctx.closePath(); }, '#3e3a4a', '#24202c', 0.8);
        blob(ctx, () => { ctx.moveTo(sd * r * 0.55, -r * 0.55); ctx.quadraticCurveTo(sd * r * 0.98, -r * 1.1, sd * r * (1.08 + st * 0.05), -r * (1.5 + st * 0.07)); ctx.quadraticCurveTo(sd * r * 0.98, -r * 0.85, sd * r * 0.8, -r * 0.4); ctx.closePath(); }, '#c8507e', null, 0, 0);
      }
      // The lower jaw, dropping as it opens, with its fangs.
      const jaw = () => { ctx.moveTo(-r * 0.46, r * 0.75); ctx.quadraticCurveTo(-r * 0.4, r * 1.35 + jy, 0, r * 1.5 + jy); ctx.quadraticCurveTo(r * 0.4, r * 1.35 + jy, r * 0.46, r * 0.75); ctx.closePath(); };
      blob(ctx, jaw, pal.boneShade, '#8a7e70', 0.8);
      if (gape > 0.08) {
        blob(ctx, () => ctx.ellipse(0, r * 1.05 + jy * 0.55, r * 0.36, r * 0.12 + jy * 0.5, 0, 0, TAU), '#2a0614', null, 0, LW * 0.6);
        glow(ctx, 0, r * 1.1 + jy * 0.55, r * 0.6 + jy * 0.5, '#ff4a9a', 0.35 + 0.4 * J.charge);
        for (const sd of [-1, 1]) blob(ctx, () => { ctx.moveTo(sd * r * 0.3, r * 1.28 + jy); ctx.lineTo(sd * r * 0.22, r * 0.95 + jy * 0.6); ctx.lineTo(sd * r * 0.16, r * 1.3 + jy); ctx.closePath(); }, pal.claw, null, 0, LW * 0.5);
      }
      // The bone mask: a broad brow narrowing to a long muzzle, pointing at you.
      blob(ctx, () => { ctx.moveTo(-r * 0.95, -r * 0.35); ctx.bezierCurveTo(-r * 1.0, -r * 1.05, r * 1.0, -r * 1.05, r * 0.95, -r * 0.35); ctx.quadraticCurveTo(r * 0.82, r * 0.25, r * 0.4, r * 0.62); ctx.quadraticCurveTo(r * 0.36, r * 1.15, 0, r * 1.22); ctx.quadraticCurveTo(-r * 0.36, r * 1.15, -r * 0.4, r * 0.62); ctx.quadraticCurveTo(-r * 0.82, r * 0.25, -r * 0.95, -r * 0.35); ctx.closePath(); }, pal.bone, pal.boneShade, 1.2);
      // Its war paint: a pink blaze down the brow, and old cracks.
      blob(ctx, () => { ctx.moveTo(-r * 0.12, -r * 0.85); ctx.lineTo(r * 0.12, -r * 0.85); ctx.lineTo(r * 0.06, r * 0.25); ctx.lineTo(0, r * 0.4); ctx.lineTo(-r * 0.06, r * 0.25); ctx.closePath(); }, '#e0457e', null, 0, 0);
      stroke(ctx, () => { ctx.moveTo(r * 0.55, -r * 0.75); ctx.lineTo(r * 0.42, -r * 0.5); ctx.lineTo(r * 0.5, -r * 0.3); }, INK, LW * 0.5, 0.55);
      stroke(ctx, () => { ctx.moveTo(-r * 0.7, -r * 0.1); ctx.lineTo(-r * 0.52, r * 0.05); }, INK, LW * 0.5, 0.5);
      // Slanted, glaring eyes under a heavy brow.
      sockets(ctx, J, A, 0, -r * 0.2, r * 0.2, r * 0.92, { col: pal.eye, tall: 0.75, wide: 1.45, slant: 0.38, pupil: 0.42, seed: 12, sock: '#14060e' });
      for (const sd of [-1, 1]) stroke(ctx, () => { ctx.moveTo(sd * r * 0.78, -r * 0.55); ctx.quadraticCurveTo(sd * r * 0.45, -r * 0.42, sd * r * 0.12, -r * 0.3); }, INK, LW * 1.5);
      // Nostrils at the muzzle's end, and the upper fangs over the jaw.
      for (const sd of [-1, 1]) ell(ctx, sd * r * 0.12, r * 1.0, r * 0.07, r * 0.1, '#14060e', 0, sd * 0.4);
      for (const sd of [-1, 1]) blob(ctx, () => { ctx.moveTo(sd * r * 0.34, r * 0.82); ctx.lineTo(sd * r * 0.27, r * 1.22 + gape * r * 0.15); ctx.lineTo(sd * r * 0.2, r * 0.9); ctx.closePath(); }, pal.claw, null, 0, LW * 0.5);
    },
    front(ctx, J, A, st) {
      const t = J.t, pal = this.pal;
      if (J.gal) {
        // Speed lines streaming off it, and dust kicked up where its paws come down.
        for (let i = 0; i < 7; i++) { const x = (i / 6 - 0.5) * (40 + st * 6), k = (t * 2.6 + i * 0.37) % 1, y0 = -70 + k * 80; stroke(ctx, () => { ctx.moveTo(x, y0); ctx.lineTo(x, y0 + 14 + (i % 3) * 5); }, '#ffffff', 0.9, 0.35 * Math.sin(k * Math.PI)); }
        for (let k = 0; k < 2; k++) for (const q of [J.hand[k], J.ground[k]]) {
          if (q.y < -5) continue;
          const ph = (t * 3 + k * 0.5 + (q === J.hand[k] ? 0 : 0.25)) % 1;
          ctx.globalAlpha = 0.4 * (1 - ph); ctx.fillStyle = '#b8a898'; ctx.beginPath(); ctx.ellipse(q.x + (k ? 1 : -1) * ph * 6, 1 - ph * 4, 2 + ph * 6, 1.4 + ph * 3, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        }
      }
      if (J.air > 0.05) for (let i = 0; i < 5; i++) { const x = (i / 4 - 0.5) * 30; stroke(ctx, () => { ctx.moveTo(x, 4); ctx.lineTo(x * 1.2, 22 + (i % 2) * 8); }, pal.m2[1], 1, 0.4 * J.air); }
      // Landing: its claws rake the ground in pink.
      if (J.mv === 'pounce' && J.M && J.M.rec && J.M.s > 0.05) for (let k = 0; k < 2; k++) { const h = J.hand[k], sd = k ? 1 : -1; for (let j = 0; j < 3; j++) stroke(ctx, () => { ctx.moveTo(h.x + sd * (j * 2.6 - 2), h.y - 9); ctx.lineTo(h.x + sd * (j * 2.6 + 1), h.y + 3); }, pal.scar, 1.2, J.M.s); }
      if (J.mv === 'claw' && J.M && J.M.s > 0.1) { const i = J.side > 0 ? 1 : 0, h = J.hand[i]; for (let j = 0; j < 3; j++) stroke(ctx, () => ctx.arc(h.x, h.y, 6 + j * 2.5, -2.4, -0.7), pal.scar, 1, J.M.s * 0.8); }
    },
  };

  // Sunhollow: where its face should be there is a hole full of sunlight, ringed by blazing rays. It
  // stores the day's light and lets it out all at once, in a line.
  SPEC.sunhollow = {
    scale: 1.04, seed: 10.1, fingerLen: 1.2, aura: '#ffd02a',
    prop: prop({ thigh: 24, shin: 25, upper: 27, fore: 28, torso: 31, headR: 11, neck: 5, sw: 13, armW: 3.8, foreW: 4.2, legW: 4.2, hand: 10.5, delt: 1.1 }),
    pal: { skin: '#c89048', shade: '#8a5a28', limb: '#c08a44', hand: '#b07a38', ink: '#1a0c04', gold: '#ffd040', ray: '#ffb020', claw: '#fff0a0', magic: '#fff0a0', trail: '#ffd040' },
    moves: { light: 'barrage', heavy: 'roar' },
    trunk(ctx, J) {
      const pal = this.pal, p = this.prop;
      const F = trunk(ctx, this, J, { cage: 0.62, ribs: 3, ribA: 0.5, waist: true });
      const { top, cageB, xAt } = F, cy = lerp(top, cageB, 0.45), cx = xAt(cy);
      for (const r of [3, 5.5, 8]) stroke(ctx, () => ctx.arc(cx, cy, r, Math.PI * 1.1, Math.PI * 1.9), pal.gold, 0.9, 0.85);
      ell(ctx, cx, cy, 1.6, 1.6, pal.gold, LW * 0.6);
      stroke(ctx, () => { ctx.moveTo(J.pelvis.x - p.hw - 2, J.pelvis.y - 2); ctx.lineTo(J.pelvis.x + p.hw + 2, J.pelvis.y - 2); }, pal.gold, 1.8);
      for (let i = 0; i < 3; i++) stroke(ctx, () => ctx.arc(J.shC.x, J.shC.y - 1 + i * 1.3, 3.2, 0.2, Math.PI - 0.2), pal.gold, 1);
      return F;
    },
    head(ctx, J, A, st, r) {
      const pal = this.pal, t = J.t, ch = J.charge, n = 12 + st * 2, R0 = r, R1 = r * (1.55 + 0.12 * st + ch * 0.4);
      glow(ctx, 0, 0, R1 * 1.6, '#ffd040', 0.4 + ch * 0.4);
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + t * 0.15, len = i % 2 ? R1 : lerp(R0, R1, 0.7), w = 0.16; blob(ctx, () => { ctx.moveTo(Math.cos(a - w) * R0, Math.sin(a - w) * R0); ctx.quadraticCurveTo(Math.cos(a + Math.sin(t * 3 + i) * 0.05) * len * 0.8, Math.sin(a) * len * 0.8, Math.cos(a) * len, Math.sin(a) * len); ctx.lineTo(Math.cos(a + w) * R0, Math.sin(a + w) * R0); ctx.closePath(); }, i % 2 ? pal.ray : pal.gold, null, 0, LW * 0.8); }
      blob(ctx, () => ctx.arc(0, 0, r, 0, TAU), rgrad(ctx, -r * 0.3, -r * 0.3, r * 1.3, [[0, '#fff4b0'], [0.6, '#ffc030'], [1, '#e08010']]), null, 0, LW * 1.1);
      ell(ctx, 0, r * 0.05, r * 0.6, r * 0.7, '#1a0a04', LW * 1.2);
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, r * 0.05, r * 0.6, r * 0.7, 0, 0, TAU); ctx.clip();
      const core = 0.3 + 0.15 * Math.sin(t * 2) + ch * 0.7;
      glow(ctx, 0, r * 0.15, r * (0.4 + core * 0.8), '#fff8d0', 0.5 + core * 0.5);
      for (const sd of [-1, 1]) ell(ctx, sd * r * 0.22 + J.look.x * r * 0.1, -r * 0.1 + J.look.y * r * 0.08, r * 0.08, r * 0.28, '#1a0a04', 0);
      ctx.restore();
    },
  };

  // Drumgut: a war drum stretched over its ribs, painted and laced, on a starved frame; a small horned head
  // with a stitched-up grin. It beats the drum and its own side fights faster.
  SPEC.drumgut = {
    scale: 0.96, seed: 11.3, fingerLen: 1.15, aura: '#d07aff',
    prop: prop({ thigh: 18, shin: 18, upper: 26, fore: 28, torso: 36, headR: 8.5, sw: 14, hw: 8, fw: 11, armW: 4.4, foreW: 5.2, legW: 5.4, calfW: 5, hand: 11, belly: 21, traps: 4 }),
    pal: { skin: '#7a5aa8', shade: '#4a347a', limb: '#74569e', hand: '#6a4c92', ink: '#0c0618', drum: '#f2dcb0', drumShade: '#c8a878', paint: '#d83a5a', paint2: '#ffd040', rope: '#8a5a2a', horn: '#efe4cc', eye: '#ffe04a', magic: '#ffd040', trail: '#d07aff' },
    moves: { light: 'reach', heavy: 'drum' },
    trunk(ctx, J) {
      const pal = this.pal, t = J.t, p = this.prop;
      const F = trunk(ctx, this, J, { cage: 0.36, ribs: 3, ribA: 0.75, spine: false, waist: true, waistTop: 0.9, belly: p.belly * (1 + (J.boom || 0) * 0.06), bellyY: 0.66, bellyRy: Math.max(6, (J.pelvis.y - J.shC.y) * 0.4), bellyCol: pal.drum, bellyShade: pal.drumShade });
      const { bx, by, brx, bry } = F;
      ctx.save(); ctx.beginPath(); ctx.ellipse(bx, by, brx, bry, 0, 0, TAU); ctx.clip();
      for (let i = 0; i < 3; i++) stroke(ctx, () => { for (let k = 0; k <= 30; k++) { const a = k * 0.42 + i * 2.1 + t * 0.1, rr = (k / 30) * brx * 0.62; const x = bx + Math.cos(a) * rr, y = by + Math.sin(a) * rr * (bry / brx); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); } }, i % 2 ? pal.paint2 : pal.paint, 1.3, 0.9);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; dot(ctx, bx + Math.cos(a) * brx * 0.78, by + Math.sin(a) * bry * 0.78, 0.8, pal.paint2); }
      ctx.restore();
      stroke(ctx, () => ctx.ellipse(bx, by, brx * 0.97, bry * 0.97, 0, 0, TAU), '#5a2a14', 1.6);
      stroke(ctx, () => { for (let i = 0; i <= 24; i++) { const a = Math.PI * 0.05 + (i / 24) * Math.PI * 0.9, rr = i % 2 ? 0.97 : 1.12; const x = bx + Math.cos(a) * brx * rr, y = by + Math.sin(a) * bry * rr; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } }, pal.rope, 0.9);
      if (J.boom > 0.05) for (const k of [1.2, 1.5]) stroke(ctx, () => ctx.ellipse(bx, by, brx * k * (1 + J.boom * 0.3), bry * k * (1 + J.boom * 0.3), 0, 0, TAU), pal.paint2, 1.2, J.boom * 0.7);
      return F;
    },
    head(ctx, J, A, st, r) {
      const pal = this.pal;
      for (const sd of [-1, 1]) limb(ctx, [P(sd * r * 0.55, -r * 0.6), P(sd * r * 1.25, -r * 0.85), P(sd * r * (1.75 + st * 0.08), -r * (1.2 + st * 0.15)), P(sd * r * (1.8 + st * 0.12), -r * (1.75 + st * 0.3))], [r * 0.28, r * 0.22, r * 0.14, r * 0.04], pal.horn, '#b8a888');
      if (st >= 3) for (const sd of [-1, 1]) { stroke(ctx, () => { ctx.moveTo(sd * r * 0.9, -r * 1.0); ctx.lineTo(sd * r * 1.1, -r * 0.2); }, pal.rope, 0.6); ell(ctx, sd * r * 1.1, -r * 0.1, 0.9, 0.9, pal.paint, LW * 0.5); }
      blob(ctx, () => { ctx.moveTo(-r * 0.8, -r * 0.4); ctx.bezierCurveTo(-r * 0.9, -r * 1.1, r * 0.9, -r * 1.1, r * 0.8, -r * 0.4); ctx.quadraticCurveTo(r * 0.75, r * 0.7, 0, r * 1.05); ctx.quadraticCurveTo(-r * 0.75, r * 0.7, -r * 0.8, -r * 0.4); ctx.closePath(); }, pal.skin, pal.shade, 1);
      for (const sd of [-1, 1]) { blob(ctx, () => ctx.ellipse(sd * r * 0.35, -r * 0.1, r * 0.34, r * 0.42, 0, 0, TAU), '#f0e8f8', null, 0, 0); stroke(ctx, () => { ctx.moveTo(sd * r * 0.35, r * 0.25); ctx.lineTo(sd * r * 0.4, r * 0.6); }, pal.paint, 1.2); }
      sockets(ctx, J, A, 0, -r * 0.1, r * 0.2, r * 0.7, { col: pal.eye, tall: 1.2, pupil: 0.35, seed: 11 });
      const y = r * 0.6, w = r * 0.62, open = J.mouth;
      if (open > 0.15) grin(ctx, 0, y, w, open * 0.8, { teeth: 7, curve: 0.25, inside: '#2a0a1a' });
      else stroke(ctx, () => { ctx.moveTo(-w, y - 1); ctx.quadraticCurveTo(0, y + 1.5, w, y - 1); }, INK, LW * 1.2);
      for (let i = 0; i < 5; i++) { const x = -w * 0.8 + i * w * 0.4; stroke(ctx, () => { ctx.moveTo(x - 0.8, y - 1.6); ctx.lineTo(x + 0.8, y + 1.6); ctx.moveTo(x + 0.8, y - 1.6); ctx.lineTo(x - 0.8, y + 1.6); }, '#2a1a10', 0.6); }
    },
  };

  // Moonmaw: it ate the dark side of a moon. Its head is a pale crescent lying on its back, and the space
  // between the horns is a mouth full of teeth and night sky that opens wider than its whole body.
  SPEC.moonmaw = {
    seed: 12.7, fingerLen: 1.3, aura: '#8a5aff',
    prop: prop({ thigh: 23, shin: 24, upper: 30, fore: 32, torso: 30, headR: 13, neck: 3, sw: 11, armW: 3.2, legW: 3.6, hand: 11 }),
    pal: { skin: '#2a2040', shade: '#140e24', limb: '#282040', hand: '#221a38', ink: '#05020a', moon: '#f0ecd8', moonShade: '#b8b090', claw: '#f0ecd8', eye: '#ff4a8a', magic: '#8a5aff', trail: '#8a5aff' },
    moves: { light: 'bite', heavy: 'gulp' },
    stars(ctx, x0, y0, w, hgt, n, t, seed) { for (let i = 0; i < n; i++) { const fx = ((Math.sin(i * 12.9898 + seed) * 43758.5) % 1 + 1) % 1, fy = ((Math.sin(i * 78.233 + seed) * 12345.6) % 1 + 1) % 1; dot(ctx, x0 + fx * w, y0 + fy * hgt, 0.45, '#ffffff', 0.4 + 0.6 * Math.max(0, Math.sin(t * 2 + i))); } },
    trunk(ctx, J) {
      const F = trunk(ctx, this, J, { cage: 0.62, ribs: 4, ribCol: '#7a5ac8', ribA: 0.8 });
      ctx.save(); ctx.beginPath(); F.chest(); ctx.clip(); this.stars(ctx, J.shC.x - 14, F.top, 28, F.cageB - F.top, 14, J.t, 1); ctx.restore();
      return F;
    },
    head(ctx, J, A, st, r) {
      const pal = this.pal, t = J.t, m = clamp(J.mouth, 0, 1.8);
      const R1 = r, d0 = -r * (0.42 + m * 0.18), R2 = r * (0.8 + m * 0.18);
      const yI = (R1 * R1 - R2 * R2 + d0 * d0) / (2 * d0), xI = Math.sqrt(Math.max(0.01, R1 * R1 - yI * yI));
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R1, 0, TAU); ctx.clip();
      ctx.beginPath(); ctx.arc(0, d0, R2, 0, TAU); ctx.fillStyle = rgrad(ctx, 0, d0 + R2 * 0.4, R2, [[0, '#3a1a6a'], [1, '#05020c']]); ctx.fill();
      glow(ctx, 0, d0 + R2 * 0.5, R2 * 0.8, '#8a5aff', 0.3 + J.charge * 0.5);
      this.stars(ctx, -R2, d0 - R2, R2 * 2, R2 * 2, 18, t, 3);
      ctx.restore();
      const aL = Math.atan2(yI, -xI), aR = Math.atan2(yI, xI), bL = Math.atan2(yI - d0, -xI), bR = Math.atan2(yI - d0, xI);
      const crescent = () => { ctx.moveTo(-xI, yI); ctx.arc(0, 0, R1, aL, aR, true); ctx.arc(0, d0, R2, bR, bL, false); ctx.closePath(); };
      blob(ctx, crescent, vgrad(ctx, -r, r, '#fffcf0', '#c8c0a0'), pal.moonShade, 1.2);
      for (let i = 0; i < 11; i++) { const a = bR + ((bL - bR) * (i + 0.5)) / 11, x = Math.cos(a) * R2, y = d0 + Math.sin(a) * R2, ln = 1.6 + (i % 2) * 1.2 + m * 0.8; blob(ctx, () => { ctx.moveTo(x - Math.sin(a) * 0.9, y + Math.cos(a) * 0.9); ctx.lineTo(x - Math.cos(a) * ln, y - Math.sin(a) * ln); ctx.lineTo(x + Math.sin(a) * 0.9, y - Math.cos(a) * 0.9); ctx.closePath(); }, '#ffffff', null, 0, LW * 0.45); }
      for (const sd of [-1, 1]) { const ex = sd * xI * 0.85, ey = yI + r * 0.12; glow(ctx, ex, ey, 3, pal.eye, 0.7); ell(ctx, ex, ey, 0.9, 1.3, pal.eye, LW * 0.5); if (st >= 3) { glow(ctx, ex - sd * 1.6, ey + 2.6, 2, pal.eye, 0.6); ell(ctx, ex - sd * 1.6, ey + 2.6, 0.6, 0.9, pal.eye, LW * 0.4); } }
      for (const [x, y] of [[-0.4, 0.55], [0.3, 0.7], [0.65, 0.35]]) ell(ctx, x * r, y * r, r * 0.08, r * 0.06, pal.moonShade, LW * 0.4);
    },
  };

  // Rimewraith: lives at the very top of the coldest mountain under a coat of frozen starlight. A long dark
  // face in a hood of shaggy fur, curled horns, icicles, and eyes like cold stars.
  SPEC.rimewraith = {
    scale: 1.1, seed: 13.9, hold: 'ice', fingerLen: 1.2, aura: '#7ae8ff',
    prop: prop({ thigh: 21, shin: 21, upper: 29, fore: 31, torso: 34, neck: 2, headR: 9.5, sw: 16, hw: 8, fw: 12, armW: 5.6, bicep: 6, foreW: 7, legW: 6.2, calfW: 6, hand: 12.5, traps: 6, delt: 1.15 }),
    pal: { skin: '#3e5a96', shade: '#22345e', limb: '#3a5590', hand: '#141a34', ink: '#06081a', fur: '#e4f2ff', furDark: '#8aa8d8', ice: '#e0f8ff', horn: '#d8e4f0', eye: '#7ae8ff', claw: '#e0f8ff', magic: '#bff4ff', trail: '#bff4ff' },
    moves: { light: 'throw', heavy: 'slam2' },
    trunk(ctx, J) {
      const pal = this.pal, t = J.t;
      const F = trunk(ctx, this, J, { cage: 0.62, ribs: 0, waist: true, waistTop: 0.7 });
      const { top, cageB, xAt, wC } = F;
      for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { const y = lerp(top + 2, cageB + 4, i / 3), x = xAt(y) + sd * wC * (0.95 - i * 0.12); blob(ctx, () => { ctx.moveTo(x - sd * 2, y - 2); ctx.lineTo(x + sd * 1.6, y + 1.5); ctx.lineTo(x - sd * 0.6, y + 2.5); ctx.closePath(); }, pal.fur, null, 0, LW * 0.6); }
      for (let i = 0; i < 9; i++) sparkle(ctx, J.shC.x + Math.sin(i * 2.3) * wC * 0.7, lerp(top + 2, cageB, (i * 0.37) % 1), 0.9 + (i % 3) * 0.3, '#ffffff', 0.4 + 0.6 * Math.max(0, Math.sin(t * 2 + i * 1.7)));
      return F;
    },
    armDeco(ctx, J, k) { tufts(ctx, J.sh[k], J.elbow[k], this.prop.armW, this.pal.fur, 3, J.t); tufts(ctx, J.elbow[k], J.hand[k], this.prop.armW * 0.75, this.pal.fur, 3, J.t + 1); const c = mixP(J.elbow[k], J.hand[k], 0.55); for (let i = 0; i < 3; i++) blob(ctx, () => { const x = c.x + (i - 1) * 1.6; ctx.moveTo(x - 0.7, c.y + 2); ctx.lineTo(x, c.y + 5 + (i % 2) * 2); ctx.lineTo(x + 0.7, c.y + 2); ctx.closePath(); }, this.pal.ice, null, 0, LW * 0.5); },
    legDeco(ctx, J, k) { tufts(ctx, J.hips[k], J.knee[k], this.prop.legW, this.pal.fur, 3, J.t + k); },
    head(ctx, J, A, st, r) {
      const pal = this.pal, t = J.t;
      for (const sd of [-1, 1]) { const L = 0.75 + st * 0.12, q = (x, y) => P(sd * r * x * L, r * y * L); limb(ctx, [q(0.55, -0.9), q(1.3, -1.35), q(1.95, -0.75), q(1.7, 0.1), q(1.15, 0.0), q(1.2, -0.45)], [r * 0.3, r * 0.27, r * 0.22, r * 0.17, r * 0.11, r * 0.05], pal.horn, '#9aa8c0'); for (let i = 1; i < 4; i++) stroke(ctx, () => { const c = q(0.55 + i * 0.35, -0.9 - i * 0.12); ctx.arc(c.x, c.y, r * 0.2, 0.5, 2.2); }, '#7a88a0', LW * 0.6, 0.7); }
      blob(ctx, () => { for (let i = 0; i <= 16; i++) { const a = (i / 16) * TAU, rr = r * (1.25 + (i % 2) * 0.18); const x = Math.cos(a) * rr * 0.95, y = Math.sin(a) * rr * 1.05 + r * 0.1; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.closePath(); }, pal.fur, pal.furDark, 1.4);
      blob(ctx, () => ctx.ellipse(0, r * 0.15, r * 0.6, r * 1.0, 0, 0, TAU), vgrad(ctx, -r, r, '#2a3058', '#0a0c1e'), null, 0, LW);
      sockets(ctx, J, A, 0, -r * 0.1, r * 0.2, r * 0.6, { col: pal.eye, tall: 1.0, wide: 1.3, slant: 0.4, pupil: 0.45, seed: 13, sock: '#05060e' });
      grin(ctx, 0, r * 0.68, r * 0.35, J.mouth, { teeth: 5, curve: 0.1, sharp: true, tooth: pal.ice, inside: '#05060e' });
      const br = (t * 0.45) % 3;
      if (br < 1) for (let i = 0; i < 3; i++) { ctx.globalAlpha = (1 - br) * 0.5; ell(ctx, (i - 1) * 1.5 + br * 3 * (J.look.x || 0.3), r * 0.9 + br * 4 - i, 1.8 + br * 2, 1.2 + br * 1.4, '#ffffff', 0); ctx.globalAlpha = 1; }
    },
  };

  // Cairn Colossus: it has carried a mountain on its back so long that there are forests and a shrine on it.
  // Bent double under it, a carved stone face peers out from beneath with amber eyes.
  SPEC.cairn_colossus = {
    scale: 1.15, seed: 14.2, minC: 0.3, headDrop: 4, fingerLen: 0.85, toes: 4, aura: '#ffc04a',
    prop: prop({ thigh: 18, shin: 18, upper: 28, fore: 30, torso: 30, neck: 0, headR: 9, sw: 18, hw: 10, fw: 13, armW: 7, bicep: 7.5, foreW: 9, legW: 8, calfW: 7.5, hand: 15, foot: 10.5, traps: 7, delt: 1.2 }),
    pal: { skin: '#7a8a80', shade: '#4a5850', limb: '#76867c', hand: '#6a7a70', ink: '#0c100e', moss: '#6aa858', mount: '#8a8478', mountShade: '#5a5448', snow: '#f4f8ff', tree: '#2a6a3a', shrine: '#d83a2a', eye: '#ffc04a', water: '#9ae8ff', magic: '#ffc04a', trail: '#c8b8a0' },
    moves: { light: 'reach', heavy: 'stomp' },
    back(ctx, J, A, st) {
      const pal = this.pal, t = J.t, p = this.prop, H0 = [10, 19, 30, 40][st - 1], W = p.sw * (1.3 + st * 0.25), x0 = J.shC.x, y0 = J.shC.y + 6;
      if (st === 1) { rock(ctx, x0, y0 - 6, W * 0.75, pal.mount, pal.mountShade, 2); for (let i = 0; i < 3; i++) stroke(ctx, () => { ctx.moveTo(x0 + (i - 1) * 2, y0 - 12); ctx.lineTo(x0 + (i - 1) * 3, y0 - 15); }, pal.moss, 1); return; }
      const peak = P(x0 + 2, y0 - H0 - 6);
      const mtn = () => { ctx.moveTo(x0 - W, y0); ctx.lineTo(x0 - W * 0.6, y0 - H0 * 0.45); ctx.lineTo(x0 - W * 0.35, y0 - H0 * 0.55); ctx.lineTo(peak.x, peak.y); ctx.lineTo(x0 + W * 0.3, y0 - H0 * 0.7); ctx.lineTo(x0 + W * 0.5, y0 - H0 * 0.5); ctx.lineTo(x0 + W, y0); ctx.closePath(); };
      blob(ctx, mtn, vgrad(ctx, peak.y, y0, '#a8a294', pal.mountShade), pal.mountShade, 3);
      if (st >= 3) blob(ctx, () => { ctx.moveTo(peak.x, peak.y); ctx.lineTo(peak.x - H0 * 0.18, peak.y + H0 * 0.22); ctx.lineTo(peak.x - H0 * 0.08, peak.y + H0 * 0.18); ctx.lineTo(peak.x + H0 * 0.02, peak.y + H0 * 0.26); ctx.lineTo(peak.x + H0 * 0.12, peak.y + H0 * 0.16); ctx.lineTo(peak.x + H0 * 0.2, peak.y + H0 * 0.22); ctx.closePath(); }, pal.snow, '#c8d4e8', 0.6, LW * 0.8);
      for (const [u, v] of [[-0.7, 0.75], [-0.5, 0.62], [0.55, 0.7], [0.75, 0.82], [-0.25, 0.8], [0.35, 0.55], [-0.85, 0.88]].slice(0, 2 + st)) { const x = x0 + u * W, y = y0 - H0 * (1 - v) + 2; for (let k = 0; k < 2; k++) blob(ctx, () => { ctx.moveTo(x - 2.2 + k * 0.4, y - k * 2); ctx.lineTo(x, y - 4.5 - k * 2); ctx.lineTo(x + 2.2 - k * 0.4, y - k * 2); ctx.closePath(); }, pal.tree, '#1a4a2a', 0.5, LW * 0.6); }
      if (st >= 4) { const sx = x0 - W * 0.32, sy = y0 - H0 * 0.52; blob(ctx, () => ctx.rect(sx - 2, sy - 2.6, 4, 2.6), '#f0e0c0', null, 0, LW * 0.6); blob(ctx, () => { ctx.moveTo(sx - 3.2, sy - 2.4); ctx.lineTo(sx, sy - 4.6); ctx.lineTo(sx + 3.2, sy - 2.4); ctx.closePath(); }, pal.shrine, null, 0, LW * 0.6); stroke(ctx, () => { ctx.moveTo(x0 + W * 0.22, y0 - H0 * 0.6); ctx.quadraticCurveTo(x0 + W * 0.26, y0 - H0 * 0.3, x0 + W * 0.3, y0 - 2); }, pal.water, 1.1, 0.8 + 0.2 * Math.sin(t * 4)); }
    },
    trunk(ctx, J) {
      const pal = this.pal;
      const F = trunk(ctx, this, J, { cage: 0.75, ribs: 0, waist: true, waistTop: 0.85 });
      for (const [x, y, r] of [[-0.55, 0.25, 3], [0.5, 0.45, 2.4], [-0.1, 0.65, 2]]) ell(ctx, J.shC.x + x * this.prop.sw, lerp(F.top, F.cageB, y), r, r * 0.6, pal.moss, LW * 0.6, 0, '#3a7a2a');
      stroke(ctx, () => { const x = J.shC.x + 3; ctx.moveTo(x, F.top + 3); ctx.lineTo(x - 2, F.top + 7); ctx.lineTo(x + 1, F.top + 10); }, INK, LW * 0.8, 0.7);
      return F;
    },
    armDeco(ctx, J, k) { const c = mixP(J.elbow[k], J.hand[k], 0.5); stroke(ctx, () => { ctx.moveTo(c.x - 1.5, c.y - 2); ctx.lineTo(c.x + 0.5, c.y); ctx.lineTo(c.x - 0.5, c.y + 2); }, INK, LW * 0.7, 0.7); },
    head(ctx, J, A, st, r) {
      const pal = this.pal;
      blob(ctx, () => { ctx.moveTo(-r * 0.95, -r * 0.8); ctx.lineTo(r * 0.95, -r * 0.8); ctx.lineTo(r * 1.0, r * 0.5); ctx.lineTo(r * 0.6, r * 1.0); ctx.lineTo(-r * 0.6, r * 1.0); ctx.lineTo(-r * 1.0, r * 0.5); ctx.closePath(); }, vgrad(ctx, -r, r, '#9aa89e', '#5a6a60'), pal.shade, 1.4);
      blob(ctx, () => ctx.rect(-r * 1.02, -r * 0.55, r * 2.04, r * 0.32), '#5a6a60', null, 0, LW);
      sockets(ctx, J, A, 0, -r * 0.05, r * 0.22, r * 0.8, { col: pal.eye, tall: 0.8, wide: 1.3, slant: 0.01, pupil: 0.45, seed: 14 });
      grin(ctx, 0, r * 0.6, r * 0.5, J.mouth * 0.7, { teeth: 4, curve: 0, tooth: '#b8c4b8' });
      ell(ctx, -r * 0.5, -r * 0.85, r * 0.4, r * 0.15, pal.moss, LW * 0.6);
      stroke(ctx, () => { ctx.moveTo(r * 0.5, -r * 0.8); ctx.lineTo(r * 0.3, -r * 0.4); ctx.lineTo(r * 0.45, -r * 0.1); }, INK, LW * 0.7, 0.8);
    },
  };

  // Starweaver: a spider of the night sky as tall as a tower. Six thin arms weaving a constellation between
  // their fingers, a veil under a gold crown, and one great golden eye.
  SPEC.starweaver = {
    scale: 1.08, seed: 15.5, hold: 'star', fingerLen: 1.45, aura: '#8a7aff',
    prop: prop({ thigh: 27, shin: 28, upper: 25, fore: 27, torso: 33, headR: 8.5, neck: 7, sw: 10, hw: 5, armW: 2.4, legW: 2.8, hand: 9 }),
    pal: { skin: '#2a2458', shade: '#161238', limb: '#28225a', hand: '#221c4c', ink: '#06041a', veil: 'rgba(90,70,170,0.85)', veilDark: 'rgba(40,30,100,0.9)', thread: '#bfe8ff', gold: '#ffd06a', eye: '#ffe08a', claw: '#bfe8ff', magic: '#ffffff', trail: '#bfe8ff' },
    moves: { light: 'needle', heavy: 'cast' },
    extra(J) {
      const t = J.t, out = [];
      for (const [k, sd] of [[0, -1], [1, 1]]) for (const [j, a0, rr] of [[0, -2.2, 0.75], [1, -0.2, 0.85]]) {
        const s = P(J.sh[k].x - sd * 1.5, J.sh[k].y + 4 + j * 5), lift = J.casting ? J.charge * 0.8 : 0, wob = Math.sin(t * 0.9 + j + k) * 0.2;
        const ang = sd > 0 ? a0 + wob - lift : Math.PI - a0 - wob + lift;
        const R = J.R * rr, hd = P(s.x + Math.cos(ang) * R, s.y + Math.sin(ang) * R);
        out.push({ s, hd, el: ik(s, hd, this.prop.upper * 0.9, this.prop.fore * 0.9, sd, 0.6), sd });
      }
      return out;
    },
    back(ctx, J) {
      J.extra = this.extra(J);
      for (const e of J.extra) {
        const h = handGeom(e.hd, norm(e.el, e.hd), { size: 6.5, curl: 0.1, sd: e.sd, n: 4, finger: 1.4, claw: this.pal.claw });
        skin(ctx, [{ col: this.pal.limb, o: 1, path: () => { capsule(ctx, e.s, e.el, 2, 1.5); capsule(ctx, e.el, e.hd, 1.5, 1.1); } }, { col: this.pal.hand, o: 0.7, path: () => geomPath(ctx, h) }], this.pal.shade, clawParts(ctx, h, this.pal.claw));
      }
    },
    trunk(ctx, J) {
      const pal = this.pal, t = J.t;
      const F = trunk(ctx, this, J, { cage: 0.6, ribs: 0, waist: true, waistTop: 0.6 });
      const pts = [[-0.4, 0.2], [0.1, 0.35], [0.45, 0.15], [0.3, 0.6], [-0.2, 0.7]].map(([x, y]) => P(J.shC.x + x * F.wC, lerp(F.top, F.cageB, y)));
      stroke(ctx, () => pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))), pal.thread, 0.5, 0.7);
      pts.forEach((q, i) => sparkle(ctx, q.x, q.y, 1.4, '#ffffff', 0.6 + 0.4 * Math.sin(t * 3 + i)));
      stroke(ctx, () => { ctx.moveTo(J.pelvis.x - 7, J.pelvis.y - 2); ctx.lineTo(J.pelvis.x + 7, J.pelvis.y - 2); }, pal.gold, 1.5);
      return F;
    },
    head(ctx, J, A, st, r) {
      const pal = this.pal, t = J.t;
      blob(ctx, () => { ctx.moveTo(-r * 0.9, -r * 0.6); ctx.quadraticCurveTo(-r * 1.4, r * 0.8, -r * 1.25, r * 1.7); for (let i = 0; i <= 6; i++) ctx.lineTo(lerp(-r * 1.25, r * 1.25, i / 6), r * (1.7 + (i % 2) * 0.35) + Math.sin(t * 1.4 + i) * 0.3); ctx.quadraticCurveTo(r * 1.4, r * 0.8, r * 0.9, -r * 0.6); ctx.closePath(); }, pal.veil, pal.veilDark, 1.2);
      for (let i = 0; i < 6; i++) sparkle(ctx, Math.sin(i * 2.4) * r * 0.9, r * (0.5 + (i % 3) * 0.4), 0.9, '#ffffff', 0.5 + 0.5 * Math.sin(t * 2.6 + i));
      blob(ctx, () => { const n = 5 + (st >= 3 ? 2 : 0); ctx.moveTo(-r * 0.85, -r * 0.5); for (let i = 0; i <= n * 2; i++) { const u = i / (n * 2); ctx.lineTo(lerp(-r * 0.85, r * 0.85, u), -r * 0.5 - (i % 2 ? r * (0.7 + (Math.abs(u - 0.5) < 0.1 ? 0.5 : 0) + st * 0.08) : r * 0.15)); } ctx.lineTo(r * 0.85, -r * 0.5); ctx.closePath(); }, pal.gold, '#b8861a', 0.6);
      const ey = r * 0.05, open = (t * 0.7 + 1.1) % 4.6 < 0.15 ? 0.1 : 1;
      blob(ctx, () => { ctx.moveTo(-r * 0.75, ey); ctx.quadraticCurveTo(0, ey - r * 0.6 * open, r * 0.75, ey); ctx.quadraticCurveTo(0, ey + r * 0.6 * open, -r * 0.75, ey); ctx.closePath(); }, '#fff8e0', null, 0, LW);
      if (open > 0.5) { const px = J.look.x * r * 0.25, py = ey + J.look.y * r * 0.12; glow(ctx, px, py, r * 0.8, pal.eye, 0.5 + J.charge * 0.4); ell(ctx, px, py, r * 0.36, r * 0.36, rgrad(ctx, px, py, r * 0.36, [[0, '#fff0a0'], [1, '#e09a20']]), LW * 0.6); ell(ctx, px, py, r * 0.08, r * 0.28, '#1a0a04', 0); }
    },
    front(ctx, J) {
      const hs = [...(J.extra || []).map((e) => e.hd), J.hand[0], J.hand[1]], t = J.t;
      stroke(ctx, () => [0, 1, 3, 2, 5, 4, 0].forEach((i, k) => { const q = hs[i]; if (!q) return; if (k) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); }), this.pal.thread, 0.6, 0.55 + J.charge * 0.4);
      hs.forEach((q, i) => sparkle(ctx, q.x, q.y, 1.6 + J.charge * 1.4, '#ffffff', 0.6 + 0.4 * Math.sin(t * 3 + i)));
    },
  };

  // Prismarch: a god of light with a prism where its face should be. Pearl and gold, rainbow-banded arms,
  // shards of crystal circling it; when it turns its head the rainbow comes out like a wall.
  SPEC.prismarch = {
    scale: 1.08, seed: 16.8, fingerLen: 1.35, aura: '#ff9ad8',
    prop: prop({ thigh: 25, shin: 26, upper: 28, fore: 29, torso: 32, headR: 10, neck: 6, sw: 15, hw: 5.5, armW: 3.8, bicep: 4.2, foreW: 4.4, legW: 4, hand: 11, delt: 1.2 }),
    pal: { skin: '#f0e8ff', shade: '#b8a8d8', limb: '#ece2fc', hand: '#e4d8f8', ink: '#1a1028', gold: '#ffd86a', claw: '#ffd86a', magic: '#ffffff', trail: '#ff9ad8' },
    moves: { light: 'sweep', heavy: 'roar' },
    bands(ctx, a, b, w, t) { const d = norm(a, b); for (let i = 0; i < 4; i++) { const c = mixP(a, b, 0.25 + i * 0.16); stroke(ctx, () => { ctx.moveTo(c.x - d.y * w, c.y + d.x * w); ctx.lineTo(c.x + d.y * w, c.y - d.x * w); }, hsl(t * 60 + i * 70, 85, 62), 1.3); } },
    shards(ctx, J, st, front) { const t = J.t, n = st + 1; for (let i = 0; i < n; i++) { const a = t * 0.6 + (i / n) * TAU; if ((Math.sin(a) >= 0) !== front) continue; crystal(ctx, J.head.x + Math.cos(a) * 18, J.shC.y - 6 + Math.sin(a) * 6, 1.4, 5, Math.sin(t + i) * 0.4, hsl(t * 40 + i * 80, 80, 80), '#ffffff', hsl(t * 40 + i * 80, 60, 50)); } },
    back(ctx, J, A, st) { this.shards(ctx, J, st, false); },
    front(ctx, J, A, st) { this.shards(ctx, J, st, true); },
    trunk(ctx, J) {
      const pal = this.pal;
      const F = trunk(ctx, this, J, { cage: 0.62, ribs: 3, ribA: 0.35, waist: true });
      blob(ctx, () => { ctx.moveTo(J.sh[0].x + 1, J.shC.y); ctx.quadraticCurveTo(J.shC.x, J.shC.y + 9, J.sh[1].x - 1, J.shC.y); ctx.quadraticCurveTo(J.shC.x, J.shC.y + 4, J.sh[0].x + 1, J.shC.y); ctx.closePath(); }, pal.gold, '#b8901a', 0.6);
      for (let i = 0; i < 3; i++) ell(ctx, J.shC.x + (i - 1) * 3.5, J.shC.y + 4 + (i === 1 ? 1.5 : 0), 1, 1.2, hsl(J.t * 50 + i * 120, 85, 60), LW * 0.5);
      stroke(ctx, () => { ctx.moveTo(J.pelvis.x - 7, J.pelvis.y - 2); ctx.lineTo(J.pelvis.x + 7, J.pelvis.y - 2); }, pal.gold, 1.6);
      return F;
    },
    armDeco(ctx, J, k) { this.bands(ctx, J.elbow[k], J.hand[k], this.prop.armW * 0.7, J.t + k); },
    legDeco(ctx, J, k) { this.bands(ctx, J.knee[k], J.ankle[k], this.prop.legW * 0.6, J.t + k + 2); },
    head(ctx, J, A, st, r) {
      const pal = this.pal, t = J.t, ch = J.charge;
      if (ch > 0.05) { const a = Math.atan2(J.dir.y, J.dir.x) - J.tilt; for (let i = 0; i < 6; i++) { ctx.globalAlpha = ch * 0.35; ctx.fillStyle = hsl(i * 55, 90, 65); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r * (4 + ch * 4), a - 0.35 + i * 0.12, a - 0.23 + i * 0.12); ctx.closePath(); ctx.fill(); } ctx.globalAlpha = 1; }
      glow(ctx, 0, -r * 0.2, r * 2.2, '#ffffff', 0.4 + ch * 0.4);
      const pts = [P(0, -r * 1.6), P(r * 0.75, -r * 0.6), P(r * 0.7, r * 0.7), P(0, r * 1.2), P(-r * 0.7, r * 0.7), P(-r * 0.75, -r * 0.6)];
      const g = ctx.createLinearGradient(-r, -r, r, r); for (let i = 0; i <= 5; i++) g.addColorStop(i / 5, hsl(t * 40 + i * 60, 80, 88));
      blob(ctx, () => { pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); }, g, null, 0, LW * 1.1);
      for (const q of [pts[1], pts[2], pts[4], pts[5]]) stroke(ctx, () => { ctx.moveTo(0, -r * 0.2); ctx.lineTo(q.x, q.y); }, '#ffffff', 0.7, 0.8);
      stroke(ctx, () => { ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(0, -r * 0.2); ctx.lineTo(pts[3].x, pts[3].y); }, '#ffffff', 0.7, 0.8);
      blob(ctx, () => { ctx.moveTo(-r * 0.6, -r * 0.2); ctx.lineTo(0, -r * 0.4); ctx.lineTo(r * 0.6, -r * 0.2); ctx.lineTo(r * 0.55, r * 0.05); ctx.lineTo(0, -r * 0.15); ctx.lineTo(-r * 0.55, r * 0.05); ctx.closePath(); }, pal.gold, '#b8901a', 0.4, LW * 0.7);
      sparkle(ctx, -r * 0.25, -r * 0.8, r * 0.4, '#ffffff', 0.6 + 0.4 * Math.sin(t * 3));
    },
  };

  /** A giant at `size` (pixels a Colossal one stands), feet at (0, 0). */
  function draw(ctx, id, stage, pose, size = 100) {
    const S = SPEC[id];
    if (!S || typeof MUTANT_ART === 'undefined') return;
    const st = clamp(stage | 0, 1, 4);
    const s = (size / 100) * STAGE_K[st - 1] * (S.scale || 1);
    ctx.save(); ctx.scale(s, s);
    const A = { t: pose.t || 0, walk: pose.walk || 0, move: pose.move || null, ph: pose.ph || null, k: pose.k || 0, aim: pose.aim ? P(pose.aim.x / s, pose.aim.y / s) : null, moving: !!pose.moving, lift: (pose.lift || 0) / s, ghost: !!pose.ghost, mem: pose.mem || null, whirl: !!pose.whirl, n: pose.n || 0, headless: !!pose.headless, home: pose.home || 0 };
    S.t = A.t;
    // (1.7: a one-of-a-kind giant, Elyrion, draws itself: unparalleled.js.)
    if (S.draw) S.draw(ctx, A, st); else body(ctx, S, rig(S, A, st), A);
    ctx.restore();
  }
  const stageK = (stage) => STAGE_K[clamp(stage | 0, 1, 4) - 1];
  const fit = (stage) => FIT[clamp(stage | 0, 1, 4) - 1];
  const battleK = (stage) => BATTLE[clamp(stage | 0, 1, 4) - 1];
  const scaleOf = (id) => (SPEC[id] && SPEC[id].scale) || 1;
  // (1.7: the drawing kit, for the titans drawn in titans_art.js.)
  const K = { trunk, blob, stroke, ell, dot, glow, limb, vgrad, rgrad, sparkle, rock, crystal, flame, rose, flower, tufts, vine, drip, ellP, sockets, grin, capsule, hand, P, mixP, lerp, clamp, ease, smooth, hsl, dist, norm, prop, TAU, LW, ink: () => INK };
  return { draw, stageK, fit, battleK, scaleOf, SPEC, STAGE_K, act, K };
})();
if (typeof window !== 'undefined') window.GIANT_ART = GIANT_ART;
