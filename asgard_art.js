/**
 * Merge Beasts 1.7: World 11's warriors and its halls, drawn (asgard.js has their numbers and ways;
 * asgard_bosses_art.js draws the gods of the Nine Realms).
 *
 * Sam (4 Dec): "the enemies can be gods and goddesses of nordic mythology ... really cool designs like
 * with world 10 ... dont just make reskins, completely new beasts and enemies". Drawn the same way as
 * Worlds 7 to 10 (mutants_art.js's tools, and the shared pieces of shogunate_art.js): from shapes,
 * facing down the field, feet at (0, 0), about 40 units tall, every limb one joined shape. Each shows
 * its way of fighting: an einherjar that has already died once burns gold, a shield-maiden's shield
 * rims with gold when the wall locks, a berserkr reddens and steams in his frenzy, a wolf-warrior's
 * eyes burn brighter with the pack round it, the seeress and the norn light up as they cast, the smith
 * throws sparks as he forges. The two stave halls carry their defenders in a gallery under a dragon-
 * headed roof; Valhalla is roofed with golden shields and raftered with spears, and while both halls
 * stand a rainbow of light bars its doors.
 *
 * No runes are drawn as symbols anywhere (Sam's game is for everyone, and some of the old staves have
 * been taken up by people it should not be associated with): carving is interlace and spirals.
 */
const ASGARD_ART = (() => {
  if (typeof MUTANT_ART === 'undefined' || typeof SHOGUN_ART === 'undefined' || !SHOGUN_ART) return null;
  const H = MUTANT_ART.H;
  const { shape, ell, stroke, vgrad, rgrad, chain, glow, gait, blow, shade, rgba, lerp } = H;
  const S = SHOGUN_ART;
  const { arm, geye, hasteFx, at, hash, cracks, damage, towerState, falling, pole } = S;
  const TAU = Math.PI * 2;
  const lw = () => H.LW;
  const GOLD = '#ffd24a', IRON = '#8a929e', STEEL = '#dfe6f0', INK = '#141820', WOOD = '#6a4a2a', SNOW = '#eef6ff', ICE = '#9ae8ff', EMBER = '#ff7a2a';

  // ------------------------------------------------------------------ shared pieces
  /** Boots: leather (a fur cuff if asked). */
  function boot(ctx, x, y, r, col, fur) {
    ell(ctx, x, y - r * 0.45, r * 1.05, r * 0.6, vgrad(ctx, y - r, y, shade(col, 0.25), col));
    if (fur) shape(ctx, fur, () => { for (let i = 0; i <= 6; i++) { const px = x - r * 1.05 + (i / 6) * r * 2.1, py = y - r * 0.85 - (i % 2 ? 0.7 : 0); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.lineTo(x + r * 0.9, y - r * 0.3); ctx.lineTo(x - r * 0.9, y - r * 0.3); }, null);
  }
  /** Legs in trousers, the shins wound with cloth strips, boots (or bare feet); each leg one shape, swinging with the stride. */
  function legs(ctx, g, hipY, w, col, o = {}) {
    for (const sd of [-1, 1]) {
      const s = sd * g.s, up = Math.max(0, s) * (o.lift || 2.6), r = o.r || 2.3;
      const hip = { x: sd * w, y: hipY }, ft = { x: sd * (w + (o.spread || 0.8)) + s * (o.stride || 1.8), y: -1.3 - up };
      const knee = { x: (hip.x + ft.x) / 2 + sd * (o.knee || 1.1), y: lerp(hipY, ft.y, 0.52) - up * 0.3 };
      chain(ctx, [hip, knee, ft], [r, r * 0.86, r * 0.66], sd < 0 ? shade(col, 0.1) : col);
      if (o.wrap) stroke(ctx, o.wrap, lw() * 0.6, () => { for (let k = 0; k < 4; k++) { const p = 0.15 + k * 0.2, x = lerp(knee.x, ft.x, p), y = lerp(knee.y, ft.y, p); ctx.moveTo(x - r * 0.75, y - 0.5); ctx.lineTo(x + r * 0.75, y + 0.5); } });
      if (o.bare) H.foot(ctx, ft.x, ft.y + 1.3, r * 0.95, o.skin || col, o.nail || '#e8e0d0', 3);
      else boot(ctx, ft.x, ft.y + 1.3, r, o.boot || '#4a3020', o.fur);
    }
  }
  /** Rings of mail: little arcs in rows between y0 and y1, w0 to w1 wide. */
  function mail(ctx, y0, y1, w0, w1) {
    stroke(ctx, 'rgba(20,24,32,0.45)', lw() * 0.4, () => {
      for (let y = y0; y < y1; y += 1.1) {
        const w = lerp(w0, w1, (y - y0) / Math.max(1, y1 - y0)), off = (Math.round((y - y0) / 1.1) % 2) * 0.55;
        for (let x = -w + off; x < w; x += 1.1) { ctx.moveTo(x + 0.45, y); ctx.arc(x, y, 0.45, 0, Math.PI); }
      }
    });
  }
  /** A tablet-woven band from x0 to x1 at y, h tall: a coloured strip with a running zigzag. */
  function band(ctx, x0, x1, y, h, col) {
    shape(ctx, col, () => { ctx.rect(x0, y - h / 2, x1 - x0, h); }, INK, lw() * 0.45);
    stroke(ctx, shade(col, 0.55), lw() * 0.45, () => { const n = Math.max(2, Math.round((x1 - x0) / 1.4)); for (let i = 0; i <= n; i++) { const x = lerp(x0 + 0.3, x1 - 0.3, i / n), yy = y + (i % 2 ? h * 0.28 : -h * 0.28); if (i) ctx.lineTo(x, yy); else ctx.moveTo(x, yy); } });
  }
  /** A tunic (a mail shirt, a robe) from the shoulders at y0 to its hem at y1, w0 wide at the shoulders and w1 at the hem; a woven band, a belt if asked. */
  function tunic(ctx, y0, y1, w0, w1, col, o = {}) {
    shape(ctx, vgrad(ctx, y0, y1, shade(col, 0.25), shade(col, -0.3)), () => { ctx.moveTo(-w0, y0 + 1); ctx.quadraticCurveTo(0, y0 - 1.4, w0, y0 + 1); ctx.quadraticCurveTo(w0 * 1.05, lerp(y0, y1, 0.5), w1, y1); ctx.quadraticCurveTo(0, y1 + 1.2, -w1, y1); ctx.quadraticCurveTo(-w0 * 1.05, lerp(y0, y1, 0.5), -w0, y0 + 1); });
    if (o.mail) mail(ctx, y0 + 1.5, (o.mailTo || y1) - 0.5, w0 * 0.92, w1 * 0.92);
    if (o.band) band(ctx, -w1, w1, y1 - 1.3, 1.5, o.band);
    if (o.neck) band(ctx, -w0 * 0.42, w0 * 0.42, y0 + 0.4, 1.2, o.neck);
    if (o.belt != null) {
      const w = lerp(w0, w1, (o.belt - y0) / (y1 - y0));
      shape(ctx, '#3a2418', () => { ctx.rect(-w - 0.2, o.belt - 0.8, w * 2 + 0.4, 1.6); }, INK, lw() * 0.5);
      ell(ctx, 0, o.belt, 1.1, 1, o.buckle || GOLD);
    }
  }
  /** A fur over the shoulders at y, half w wide: a ragged edge, strands. */
  function fur(ctx, y, w, col, h = 4) {
    shape(ctx, vgrad(ctx, y - 2, y + h, shade(col, 0.25), col), () => { ctx.moveTo(-w, y + h * 0.5); ctx.quadraticCurveTo(-w * 0.8, y - 2.4, 0, y - 2.2); ctx.quadraticCurveTo(w * 0.8, y - 2.4, w, y + h * 0.5); for (let i = 0; i <= 12; i++) { const x = lerp(-w, w, 1 - i / 12), yy = y + h * (0.55 + (i % 2 ? 0.45 : 0)) + Math.sin(i * 1.7) * 0.5; ctx.lineTo(x, yy); } });
    stroke(ctx, shade(col, -0.35), lw() * 0.45, () => { for (let i = 0; i < 9; i++) { const x = lerp(-w * 0.85, w * 0.85, i / 8); ctx.moveTo(x, y - 0.6); ctx.lineTo(x + 0.4, y + h * 0.7); } });
  }
  /** A small feathered wing out of a helmet's side, swept up and back. */
  function wing(ctx, x, y, sd, L, col, t) {
    const fl = Math.sin(t * 2) * 0.05;
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI / 2 + sd * (0.35 + i * 0.28 + fl), len = L * (1 - i * 0.15);
      shape(ctx, i % 2 ? shade(col, -0.08) : col, () => { ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a - sd * 0.25) * len * 0.6, y + Math.sin(a - sd * 0.25) * len * 0.6, x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.quadraticCurveTo(x + Math.cos(a + sd * 0.2) * len * 0.5, y + Math.sin(a + sd * 0.2) * len * 0.5, x + sd * 0.4, y + 0.6); }, INK, lw() * 0.45);
    }
  }
  /** A rounded iron helmet whose rim sits at y (the brow), half r wide: banded; a nasal, a spectacle guard, a mail curtain or wings if asked. */
  function helm(ctx, x, y, r, col, o = {}) {
    const lt = shade(col, 0.45), dk = shade(col, -0.4), pk = o.peak || 1.3, tr = o.trim || dk;
    if (o.mail) for (const sd of [-1, 1]) shape(ctx, vgrad(ctx, y, y + r * 1.2, shade(IRON, 0.1), shade(IRON, -0.3)), () => { ctx.moveTo(x + sd * r * 1.02, y - 0.3); ctx.lineTo(x + sd * r * 1.08, y + r * 1.1); ctx.quadraticCurveTo(x + sd * r * 0.85, y + r * 1.2, x + sd * r * 0.68, y + r * 1.0); ctx.lineTo(x + sd * r * 0.72, y - 0.3); }, INK, lw() * 0.5);
    shape(ctx, vgrad(ctx, y - r * pk, y, lt, col), () => { ctx.moveTo(x - r, y); ctx.quadraticCurveTo(x - r * 1.04, y - r * 0.85, x, y - r * pk); ctx.quadraticCurveTo(x + r * 1.04, y - r * 0.85, x + r, y); ctx.closePath(); });
    stroke(ctx, tr, lw() * 0.9, () => { ctx.moveTo(x - r, y - 0.2); ctx.lineTo(x + r, y - 0.2); ctx.moveTo(x, y - r * pk); ctx.lineTo(x, y); ctx.moveTo(x - r * 0.95, y - r * 0.55); ctx.quadraticCurveTo(x, y - r * 0.75, x + r * 0.95, y - r * 0.55); });
    if (o.spect) for (const sd of [-1, 1]) stroke(ctx, tr, lw() * 1.1, () => { ctx.moveTo(x, y - 0.2); ctx.quadraticCurveTo(x + sd * r * 0.05, y + r * 0.55, x + sd * r * 0.42, y + r * 0.52); ctx.quadraticCurveTo(x + sd * r * 0.85, y + r * 0.45, x + sd * r * 0.8, y - 0.2); });
    if (o.nasal || o.spect) shape(ctx, tr, () => { ctx.rect(x - r * 0.1, y - 0.4, r * 0.2, r * 0.7); }, INK, lw() * 0.4);
    if (o.wings) for (const sd of [-1, 1]) wing(ctx, x + sd * r * 0.92, y - r * 0.55, sd, r * 1.3, o.wingCol || SNOW, o.t || 0);
  }
  /** A beard from the jaw at y, half w wide, h long: strands, a moustache and braids with gold rings if asked. */
  function beard(ctx, x, y, w, h, col, o = {}) {
    const dk = shade(col, -0.3), sw = o.sway || 0;
    shape(ctx, vgrad(ctx, y, y + h, shade(col, 0.2), col), () => { ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x - w * 1.05, y + h * 0.55, x - w * 0.35 + sw, y + h * 0.9); ctx.lineTo(x + sw, y + h); ctx.lineTo(x + w * 0.35 + sw, y + h * 0.9); ctx.quadraticCurveTo(x + w * 1.05, y + h * 0.55, x + w, y); ctx.quadraticCurveTo(x, y + h * 0.25, x - w, y); });
    stroke(ctx, dk, lw() * 0.45, () => { for (let i = -2; i <= 2; i++) { ctx.moveTo(x + i * w * 0.32, y + h * 0.18); ctx.quadraticCurveTo(x + i * w * 0.3 + sw * 0.5, y + h * 0.55, x + i * w * 0.18 + sw, y + h * 0.85); } });
    if (o.braid) for (const sd of o.braid === 2 ? [-1, 1] : [0]) {
      const bx = x + sd * w * 0.4 + sw;
      for (let i = 0; i < 3; i++) ell(ctx, bx, y + h * (0.95 + i * 0.22), w * 0.18, h * 0.12, i % 2 ? dk : col, INK, 0, lw() * 0.4);
      ell(ctx, bx, y + h * 0.9, w * 0.2, h * 0.06, o.ring || GOLD, INK, 0, lw() * 0.4);
    }
    if (o.stache) shape(ctx, col, () => { ctx.moveTo(x - w * 0.7, y + h * 0.12); ctx.quadraticCurveTo(x - w * 0.2, y - h * 0.05, x, y + h * 0.06); ctx.quadraticCurveTo(x + w * 0.2, y - h * 0.05, x + w * 0.7, y + h * 0.12); ctx.quadraticCurveTo(x, y + h * 0.18, x - w * 0.7, y + h * 0.12); }, INK, lw() * 0.5);
  }
  /** A face: skin, glowing eyes, brows (angry tilts them down to the nose). Helm and beard go on after. */
  function face(ctx, x, y, r, skin, eye, o = {}) {
    ell(ctx, x, y, r * 0.95, r, vgrad(ctx, y - r, y + r, shade(skin, 0.25), skin));
    const ang = o.angry == null ? 0.12 : o.angry;
    for (const sd of [-1, 1]) {
      geye(ctx, x + sd * r * 0.38, y - r * 0.05, r * 0.22, r * (o.narrow ? 0.12 : 0.17), eye);
      stroke(ctx, o.brow || shade(skin, -0.5), lw() * 0.8, () => { ctx.moveTo(x + sd * r * 0.12, y - r * (0.3 - ang)); ctx.lineTo(x + sd * r * 0.65, y - r * 0.42); });
    }
    if (o.nose !== false) stroke(ctx, shade(skin, -0.35), lw() * 0.55, () => { ctx.moveTo(x, y - r * 0.1); ctx.lineTo(x + r * 0.08, y + r * 0.3); });
  }
  /** A round wooden shield face on: planks, a painted design (halves, quarters, rings, a serpent, a wave), an iron boss, a leather rim. */
  function shield(ctx, x, y, r, col, o = {}) {
    const paint = o.paint || 'halves', c2 = o.col2 || shade(col, -0.35);
    ell(ctx, x, y, r, r, vgrad(ctx, y - r, y + r, shade(col, 0.2), shade(col, -0.15)));
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, r, r, 0, 0, TAU); ctx.clip();
    if (paint === 'halves') shape(ctx, c2, () => { ctx.rect(x, y - r, r, r * 2); }, null);
    if (paint === 'quarters') shape(ctx, c2, () => { ctx.moveTo(x, y); ctx.lineTo(x + r, y - r); ctx.lineTo(x + r, y + r); ctx.closePath(); ctx.moveTo(x, y); ctx.lineTo(x - r, y + r); ctx.lineTo(x - r, y - r); }, null);
    if (paint === 'rings') for (const k of [0.78, 0.5]) ell(ctx, x, y, r * k, r * k, null, c2, 0, r * 0.12);
    if (paint === 'serpent') stroke(ctx, c2, r * 0.16, () => { ctx.moveTo(x - r * 0.7, y - r * 0.45); ctx.bezierCurveTo(x - r * 0.1, y - r * 0.95, x + r * 0.2, y + r * 0.1, x - r * 0.15, y + r * 0.25); ctx.bezierCurveTo(x - r * 0.5, y + r * 0.45, x + r * 0.3, y + r * 0.95, x + r * 0.75, y + r * 0.4); });
    if (paint === 'wave') stroke(ctx, c2, r * 0.18, () => { for (let i = 0; i <= 10; i++) { const px = x - r + (i / 10) * 2 * r, py = y + Math.sin(i * 1.3) * r * 0.25; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } });
    stroke(ctx, 'rgba(40,24,12,0.35)', lw() * 0.45, () => { for (let i = -3; i <= 3; i++) { ctx.moveTo(x + i * r * 0.28, y - r); ctx.lineTo(x + i * r * 0.28, y + r); } });
    ctx.restore();
    ell(ctx, x, y, r, r, null, '#3a2414', 0, Math.max(lw(), r * 0.14));
    ell(ctx, x, y, r * 0.26, r * 0.26, rgrad(ctx, x, y, r * 0.26, '#f0f4f8', '#5a606c'));
    if (o.glow) { glow(ctx, x, y, r * 1.6, o.glow, 0.45 * (o.glowK == null ? 1 : o.glowK)); ell(ctx, x, y, r * 1.02, r * 1.02, null, o.glow, 0, lw() * 1.2); }
  }
  /** An axe from the end of its haft at (x, y) along angle a: an ash haft, a bearded iron head (k its size, flip for the other side). */
  function axe(ctx, x, y, a, len, o = {}) {
    const k = o.k || 1, sd = o.flip ? -1 : 1;
    at(ctx, x, y, a, () => {
      pole(ctx, 0, 0, len, 0, o.r || 0.7, o.haft || WOOD);
      if (o.glow) glow(ctx, len - 1, sd * 3 * k, 7 * k, o.glow, 0.5 * (o.glowK == null ? 1 : o.glowK));
      shape(ctx, vgrad(ctx, -sd, 6 * k * sd, '#ffffff', o.steel || '#a8b0bc'), () => { ctx.moveTo(len - 0.6, -1.1 * sd); ctx.lineTo(len + 1.0 * k, 0.2 * sd); ctx.lineTo(len + 1.7 * k, 4.8 * k * sd); ctx.quadraticCurveTo(len + 0.2 * k, 6.6 * k * sd, len - 4.4 * k, 6.2 * k * sd); ctx.quadraticCurveTo(len - 2.6 * k, 3.6 * k * sd, len - 2.6 * k, 1.1 * sd); ctx.lineTo(len - 2.2 * k, -1.1 * sd); });
      stroke(ctx, 'rgba(255,255,255,0.8)', lw() * 0.5, () => { ctx.moveTo(len + 1.4 * k, 4.6 * k * sd); ctx.quadraticCurveTo(len + 0.1 * k, 6.1 * k * sd, len - 3.8 * k, 5.8 * k * sd); });
    });
  }
  /** A straight sword from its pommel at (x, y) along angle a: a lobed pommel, a short guard, a fullered blade. */
  function sword(ctx, x, y, a, len, o = {}) {
    const w = o.w || 1;
    at(ctx, x, y, a, () => {
      if (o.glow) glow(ctx, len * 0.6, 0, len * 0.5, o.glow, 0.45 * (o.glowK == null ? 1 : o.glowK));
      shape(ctx, vgrad(ctx, -w, w, '#ffffff', o.steel || STEEL), () => { ctx.moveTo(5, -w); ctx.lineTo(len - 2, -w * 0.85); ctx.lineTo(len, 0); ctx.lineTo(len - 2, w * 0.85); ctx.lineTo(5, w); });
      stroke(ctx, 'rgba(120,130,150,0.8)', lw() * 0.5, () => { ctx.moveTo(6, 0); ctx.lineTo(len - 3.5, 0); });
      shape(ctx, '#3a2418', () => { ctx.rect(1.2, -w * 0.7, 3.4, w * 1.4); }, INK, lw() * 0.45);
      shape(ctx, o.guard || GOLD, () => { ctx.rect(4.4, -w * 2.1, 1.1, w * 4.2); }, INK, lw() * 0.45);
      shape(ctx, o.guard || GOLD, () => { ctx.moveTo(1.3, -w * 1.4); ctx.quadraticCurveTo(-0.9, -w * 1.2, -0.6, 0); ctx.quadraticCurveTo(-0.9, w * 1.2, 1.3, w * 1.4); }, INK, lw() * 0.45);
    });
  }
  /** A spear from its butt at (x, y) along angle a: an ash shaft, a socket with two lugs, a long leaf blade. */
  function spear(ctx, x, y, a, len, o = {}) {
    at(ctx, x, y, a, () => {
      pole(ctx, 0, 0, len - 6, 0, o.r || 0.7, o.shaft || WOOD);
      if (o.glow) glow(ctx, len - 3, 0, 7, o.glow, 0.55 * (o.glowK == null ? 1 : o.glowK));
      shape(ctx, '#5a606c', () => { ctx.rect(len - 8, -0.95, 2.6, 1.9); }, INK, lw() * 0.4);
      for (const s of [-1, 1]) shape(ctx, '#7a808c', () => { ctx.moveTo(len - 7.6, s * 0.9); ctx.lineTo(len - 7.2, s * 2); ctx.lineTo(len - 6.6, s * 0.9); }, INK, lw() * 0.35);
      shape(ctx, vgrad(ctx, -1.6, 1.6, '#ffffff', o.steel || STEEL), () => { ctx.moveTo(len - 5.6, -0.8); ctx.quadraticCurveTo(len - 3, -1.9, len + 1.5, 0); ctx.quadraticCurveTo(len - 3, 1.9, len - 5.6, 0.8); });
      stroke(ctx, 'rgba(120,130,150,0.9)', lw() * 0.4, () => { ctx.moveTo(len - 5, 0); ctx.lineTo(len, 0); });
    });
  }
  /** A bear's head worn as a hood: ears, the snout over the wearer's brow, white teeth. */
  function bearHood(ctx, x, y, r, col) {
    for (const sd of [-1, 1]) ell(ctx, x + sd * r * 0.72, y - r * 0.62, r * 0.28, r * 0.26, col);
    shape(ctx, vgrad(ctx, y - r, y + r * 0.4, shade(col, 0.25), col), () => { ctx.moveTo(x - r * 1.05, y + r * 0.45); ctx.quadraticCurveTo(x - r * 1.1, y - r * 0.85, x, y - r * 0.95); ctx.quadraticCurveTo(x + r * 1.1, y - r * 0.85, x + r * 1.05, y + r * 0.45); ctx.quadraticCurveTo(x, y + r * 0.05, x - r * 1.05, y + r * 0.45); });
    ell(ctx, x, y + r * 0.05, r * 0.45, r * 0.32, shade(col, 0.15));
    ell(ctx, x, y - r * 0.08, r * 0.17, r * 0.11, '#1a1010', null);
    shape(ctx, '#f0e8d8', () => { for (const sd of [-1, 1]) { ctx.moveTo(x + sd * r * 0.32, y + r * 0.28); ctx.lineTo(x + sd * r * 0.26, y + r * 0.55); ctx.lineTo(x + sd * r * 0.18, y + r * 0.3); } }, INK, lw() * 0.4);
    for (const sd of [-1, 1]) ell(ctx, x + sd * r * 0.38, y - r * 0.3, r * 0.09, r * 0.07, '#1a1010', null);
  }
  /** A wolf's head worn as a hood: pricked ears, a long muzzle over the brow, glinting eyes (brighter with the pack, pk), bared fangs. */
  function wolfHood(ctx, x, y, r, col, pk = 0) {
    for (const sd of [-1, 1]) shape(ctx, col, () => { ctx.moveTo(x + sd * r * 0.35, y - r * 0.6); ctx.lineTo(x + sd * r * 0.75, y - r * 1.35); ctx.lineTo(x + sd * r * 0.9, y - r * 0.45); }, INK, lw() * 0.6);
    shape(ctx, vgrad(ctx, y - r, y + r * 0.6, shade(col, 0.25), col), () => { ctx.moveTo(x - r, y + r * 0.55); ctx.quadraticCurveTo(x - r * 1.05, y - r * 0.8, x, y - r * 0.85); ctx.quadraticCurveTo(x + r * 1.05, y - r * 0.8, x + r, y + r * 0.55); ctx.quadraticCurveTo(x, y + r * 0.1, x - r, y + r * 0.55); });
    shape(ctx, shade(col, 0.15), () => { ctx.moveTo(x - r * 0.38, y - r * 0.2); ctx.quadraticCurveTo(x, y - r * 0.4, x + r * 0.38, y - r * 0.2); ctx.lineTo(x + r * 0.22, y + r * 0.45); ctx.quadraticCurveTo(x, y + r * 0.55, x - r * 0.22, y + r * 0.45); });
    ell(ctx, x, y + r * 0.42, r * 0.13, r * 0.09, '#141010', null);
    shape(ctx, '#f4ecd8', () => { for (const sd of [-1, 1]) { ctx.moveTo(x + sd * r * 0.2, y + r * 0.5); ctx.lineTo(x + sd * r * 0.16, y + r * 0.8); ctx.lineTo(x + sd * r * 0.09, y + r * 0.52); } }, INK, lw() * 0.4);
    for (const sd of [-1, 1]) { glow(ctx, x + sd * r * 0.36, y - r * 0.12, r * 0.4, '#ffd24a', 0.4 + pk * 0.4); ell(ctx, x + sd * r * 0.36, y - r * 0.12, r * 0.1, r * 0.06, '#ffe680', null); }
  }
  /** Glowing cracks of magma through black stone, in the box [x0, y0, x1, y1]. */
  function magmaCracks(ctx, box, seed, t) {
    const [x0, y0, x1, y1] = box, pulse = 0.7 + 0.3 * Math.sin(t * 3 + seed);
    const path = () => { for (let i = 0; i < 5; i++) { let x = lerp(x0, x1, hash(seed + i * 3.3)), y = lerp(y0, y1, hash(seed + i * 5.1)); ctx.moveTo(x, y); for (let k = 0; k < 3; k++) { x += (hash(seed + i * 9 + k) - 0.5) * 4; y += (y1 - y0) * 0.12; ctx.lineTo(x, y); } } };
    stroke(ctx, rgba('#ff6a1a', 0.6 * pulse), lw() * 1.6, path);
    stroke(ctx, rgba('#ffe080', pulse), lw() * 0.6, path);
  }
  /** Tongues of flame (hair, a beard) at (x, y), w wide, licking up (dir 1) or down (dir -1). */
  function flames(ctx, x, y, w, t, dir) {
    glow(ctx, x, y - dir * w * 0.5, w * 2, EMBER, 0.45);
    for (const [k, col] of [[1, '#ff5a1a'], [0.7, '#ffb03a'], [0.4, '#fff2a0']]) shape(ctx, col, () => { ctx.moveTo(x - w * k, y); for (let i = 0; i <= 6; i++) { const u = i / 6, h = w * k * (1.2 + 0.5 * Math.sin(t * 8 + i * 1.7)) * Math.sin(u * Math.PI); ctx.lineTo(x - w * k + u * 2 * w * k, y - dir * h * (i % 2 ? 1 : 0.55)); } ctx.lineTo(x + w * k, y); }, null);
  }
  /** A raven at (x, y), s its size, flapping with phase ph, facing 1 (right) or -1; eyes like sparks. */
  function raven(ctx, x, y, s, ph, face, eye) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s * face, s);
    const f = Math.sin(ph);
    for (const sd of [-1, 1]) shape(ctx, vgrad(ctx, -6, 4, '#2a2e40', '#0a0a12'), () => { ctx.moveTo(-1, -0.5); ctx.quadraticCurveTo(sd * 3, -4 - f * 3 * sd, sd * 8, -1 - f * 5); ctx.lineTo(sd * 7, 0.2 - f * 4); ctx.lineTo(sd * 6.4, 0.8 - f * 3.4); ctx.lineTo(sd * 5.4, 1.2 - f * 2.6); ctx.quadraticCurveTo(sd * 3, 1.2, 1, 1); }, INK, lw() * 0.5);
    ell(ctx, 0, 0, 3.6, 2, vgrad(ctx, -2, 2, '#3a4058', '#0e0e18'));
    shape(ctx, '#0e0e18', () => { ctx.moveTo(-3, 0); ctx.lineTo(-6.4, -1.2); ctx.lineTo(-6.2, 1.4); }, INK, lw() * 0.5);
    ell(ctx, 3.2, -1, 1.8, 1.6, '#16162a');
    shape(ctx, '#2a2a34', () => { ctx.moveTo(4.6, -1.4); ctx.lineTo(7.6, -0.4); ctx.lineTo(4.6, 0.2); }, INK, lw() * 0.4);
    glow(ctx, 3.6, -1.4, 2.2, eye, 0.7); ell(ctx, 3.6, -1.4, 0.45, 0.45, eye, null);
    ctx.restore();
  }
  /** A raven banner on a staff from a great warrior's back: a white half-moon of cloth with a black raven, waving. */
  function banner(ctx, A, x = 4, y0 = -27, top = -58) {
    const t = A.t, wv = Math.sin(t * 3.4) * 0.9;
    pole(ctx, x, y0, x, top, 0.55, '#3a2418');
    shape(ctx, vgrad(ctx, top, top + 16, '#f4f0e8', '#c8c0b0'), () => { ctx.moveTo(x + 0.4, top + 1); ctx.quadraticCurveTo(x + 8 + wv, top + 2, x + 12 + wv * 1.5, top + 7 + wv * 0.4); ctx.quadraticCurveTo(x + 7 + wv, top + 12, x + 0.4, top + 15); });
    stroke(ctx, '#c8282a', lw() * 0.8, () => { ctx.moveTo(x + 0.4, top + 1); ctx.quadraticCurveTo(x + 8 + wv, top + 2, x + 12 + wv * 1.5, top + 7 + wv * 0.4); ctx.quadraticCurveTo(x + 7 + wv, top + 12, x + 0.4, top + 15); });
    raven(ctx, x + 5.4 + wv * 0.5, top + 7.4, 0.42, 0, 1, '#ff3a2a');
  }
  /** A dwarf-forged ward round a warrior: a ring of gold light with knotwork on it. */
  function wardFx(ctx, A, R) {
    const t = A.t, p = 0.7 + 0.3 * Math.sin(t * 4);
    glow(ctx, 0, -R * 1.4, R * 1.9, GOLD, 0.25 * p);
    const was = ctx.globalAlpha; ctx.globalAlpha = was * 0.8 * p;
    stroke(ctx, GOLD, lw() * 1.1, () => { ctx.ellipse(0, -R * 1.4, R * 1.25, R * 1.6, 0, 0, TAU); });
    stroke(ctx, '#fff2b0', lw() * 0.5, () => { for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU + t * 0.6, rr = 1 + Math.sin(i * 3) * 0.04; const px = Math.cos(a) * R * 1.25 * rr, py = -R * 1.4 + Math.sin(a) * R * 1.6 * rr; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } });
    ctx.globalAlpha = was;
  }
  /** Around any warrior: a raven banner if a great one, the red-gold of a haste, a forged ward, a skald's saga. */
  const wrap = (fn, R = 12) => (ctx, P, look, A) => {
    const m = A.m || {};
    if (m.big) banner(ctx, A);
    if (m.haste) glow(ctx, 0, -18, R * 1.8, '#ff6a3a', 0.25);
    if (m.saga) glow(ctx, 0, -18, R * 1.8, GOLD, 0.22);
    fn(ctx, P, look, A);
    if (m.haste) hasteFx(ctx, A, R);
    if (m.ward) wardFx(ctx, A, R);
  };

  // ------------------------------------------------------------------ Einherjar
  /** One of Valhalla's chosen dead, who fight again every day: gold eyes, a spectacled helm, mail over blue, a painted shield and a sword. Risen once, it burns gold. */
  function einherjar(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, g = gait(A, 1.0), b = blow(A.atk), skin = P.skin, cloth = P.cloth, trim = P.trim;
    if (m.risen) glow(ctx, 0, -20, 26, GOLD, 0.35 + 0.1 * Math.sin(t * 4));
    ctx.save(); ctx.translate(0, -g.bob * 1.1);
    legs(ctx, g, -12, 2.6, '#4a4048', { wrap: '#c8b890' });
    tunic(ctx, -27.5, -10.5, 6.2, 7.4, cloth, { mail: true, mailTo: -13, band: trim, belt: -15.5 });
    // The sword arm: raised, then chopping down.
    const up = b.wind, cut = b.hit;
    const sa = lerp(lerp(-1.1, -2.3, up), 0.6, cut);
    const hd = { x: lerp(lerp(9, 7, up), 9, cut), y: lerp(lerp(-17, -31, up), -15, cut) };
    arm(ctx, { x: 6.2, y: -25.6 }, { x: lerp(9.4, 10.5, up), y: lerp(-21.5, -27, up) }, hd, 1.9, shade(cloth, -0.1), skin, { cuff: GOLD });
    sword(ctx, hd.x, hd.y, sa, 22, { glow: m.risen ? GOLD : null });
    if (cut > 0.4) { const was = ctx.globalAlpha; ctx.globalAlpha = was * cut * 0.7; stroke(ctx, '#ffffff', lw() * 2.4, () => { ctx.arc(4, -20, 16, -1.5, 0.7); }); ctx.globalAlpha = was; }
    face(ctx, 0, -31.8, 4.1, skin, m.risen ? GOLD : P.eye);
    beard(ctx, 0, -30.4, 3.2, 4.4, '#8a6a4a', { braid: 1 });
    helm(ctx, 0, -32.6, 4.5, IRON, { spect: true, mail: true, trim: '#5a606c' });
    // The shield on the left arm, across the body.
    arm(ctx, { x: -6.2, y: -25.6 }, { x: -9, y: -20 }, { x: -6.5, y: -17 }, 1.9, shade(cloth, -0.1), skin);
    shield(ctx, -7.2 + cut * 1.2, -19.5, 7.6, trim, { paint: 'halves', col2: cloth, glow: m.risen ? GOLD : null });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Draugr
  /** A barrow-dead jarl out of his grave mound: grey-blue and bloated, rotted mail and burial gold, frost round him, a great axe in both hands. */
  function draugr(ctx, P, look, A) {
    const t = A.t, g = gait(A, 0.6), b = blow(A.atk), skin = P.skin, cloth = P.cloth;
    glow(ctx, 0, -6, 18, ICE, 0.18);
    for (let i = 0; i < 5; i++) { const k = (t * 0.25 + i / 5) % 1, was = ctx.globalAlpha; ctx.globalAlpha = was * 0.35 * (1 - k); ell(ctx, Math.sin(i * 2.1) * 9, -1 - k * 4, 4 + k * 3, 1.6 + k, SNOW, null); ctx.globalAlpha = was; }
    ctx.save(); ctx.translate(0, -g.bob * 0.8);
    legs(ctx, g, -12.5, 3, shade(skin, -0.15), { lift: 1.6, wrap: '#4a4a50', boot: '#2a2a30', r: 2.6 });
    tunic(ctx, -28, -10, 7.2, 8.6, cloth, { mail: true, band: '#5a5048' });
    // Rents in the rotted mail where grey skin shows through.
    for (const [x, y] of [[-3, -22], [3.5, -17], [-4.5, -14]]) ell(ctx, x, y, 1.6, 1.1, shade(skin, -0.1), INK, 0.4, lw() * 0.4);
    // Both hands on the axe: up over the shoulder, then down.
    const up = b.wind, cut = b.hit, a = lerp(lerp(-2.55, -1.75, up), 0.5, cut);
    const h1 = { x: lerp(lerp(6, 4, up), 6, cut), y: lerp(lerp(-15, -30, up), -14, cut) }, h2 = { x: h1.x - Math.cos(a) * 4.5, y: h1.y - Math.sin(a) * 4.5 };
    arm(ctx, { x: -7, y: -26 }, { x: lerp(-6, -3, up), y: lerp(-19, -25, up) }, h2, 2.3, skin, skin, { bare: true });
    axe(ctx, h2.x - Math.cos(a) * 4, h2.y - Math.sin(a) * 4, a, 30, { k: 1.5, steel: '#7a8088', haft: '#3a2c22', glow: cut > 0.3 ? ICE : null });
    arm(ctx, { x: 7, y: -26 }, { x: lerp(10, 8, up), y: lerp(-21, -27, up) }, h1, 2.3, skin, skin, { bare: true, cuff: GOLD });
    // A gold torc; long grey hair; a hollow face with a lipless grin under a rusted helm.
    stroke(ctx, GOLD, lw() * 1.4, () => { ctx.moveTo(-3.6, -28); ctx.quadraticCurveTo(0, -26, 3.6, -28); });
    stroke(ctx, '#b8bcc4', lw() * 0.8, () => { for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.moveTo(sd * (3.6 + i * 0.4), -33); ctx.quadraticCurveTo(sd * (5 + i * 0.6), -28, sd * (4.4 + i * 0.8) + Math.sin(t * 2 + i) * 0.4, -23 + i); } });
    face(ctx, 0, -31.5, 4.4, skin, P.eye, { narrow: true });
    stroke(ctx, shade(skin, -0.45), lw() * 0.6, () => { for (const sd of [-1, 1]) { ctx.moveTo(sd * 2.6, -31); ctx.lineTo(sd * 2.1, -29.4); } ctx.moveTo(-1.8, -28.8); ctx.lineTo(1.8, -28.8); });
    shape(ctx, '#e8e4d8', () => { for (let i = 0; i < 5; i++) ctx.rect(-1.6 + i * 0.8, -29.3, 0.55, 0.9); }, null);
    helm(ctx, 0, -33, 4.7, '#6a6458', { nasal: true, trim: '#4a4440' });
    const br = Math.sin(t * 1.3);
    if (br > 0.3) { const was = ctx.globalAlpha; ctx.globalAlpha = was * 0.5; ell(ctx, 0.5, -27.4, 2 + br * 1.5, 1, SNOW, null); ctx.globalAlpha = was; }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Shield-Maiden
  /** A warrior woman behind a great round shield, a long braid, a nasal helm, a spear thrust over the rim. In a shield wall her shield's edge burns gold. */
  function shieldmaiden(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, g = gait(A, 0.9), b = blow(A.atk), skin = P.skin, cloth = P.cloth, trim = P.trim, hair = P.hair || '#e8c070';
    ctx.save(); ctx.translate(0, -g.bob);
    legs(ctx, g, -12, 2.4, '#3a3440', { wrap: '#d8c8a0' });
    tunic(ctx, -27, -10, 5.8, 7.6, cloth, { band: trim, belt: -15.5, neck: trim });
    chain(ctx, [{ x: 3, y: -33 }, { x: 5.4, y: -28 }, { x: 5.6 + Math.sin(t * 2) * 0.5, y: -20 }], [1.3, 1.1, 0.8], hair);
    // The spear: drawn back over the shoulder, then thrust down the field.
    const th = b.hit * 9 - b.wind * 5, a = 1.25, hd = { x: 7.6, y: -27 + th * 0.35 };
    arm(ctx, { x: 5.8, y: -25 }, { x: 9.8, y: -24 }, hd, 1.8, cloth, skin, { cuff: trim });
    spear(ctx, hd.x - Math.cos(a) * 12 + Math.cos(a) * th, hd.y - Math.sin(a) * 12 + Math.sin(a) * th, a, 34, { glow: b.hit > 0.4 ? '#ffffff' : null });
    face(ctx, 0, -31.2, 3.9, skin, P.eye, { angry: 0.05 });
    for (const sd of [-1, 1]) shape(ctx, hair, () => { ctx.moveTo(sd * 3.6, -33.6); ctx.quadraticCurveTo(sd * 4.6, -30, sd * 3.8, -27.6); ctx.lineTo(sd * 3, -30); }, INK, lw() * 0.4);
    helm(ctx, 0, -32.6, 4.3, IRON, { nasal: true, trim: GOLD });
    arm(ctx, { x: -5.8, y: -25 }, { x: -8.4, y: -19.5 }, { x: -4, y: -17 }, 1.8, cloth, skin);
    shield(ctx, -2.6, -17.5, 9.6, trim, { paint: 'serpent', col2: cloth, glow: m.wall ? GOLD : null, glowK: 0.6 + 0.4 * Math.sin(t * 5) });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Berserkr
  /** A giant of a man in a bear's pelt, the bear's head over his own, bare-chested and war-painted, an axe in each hand. In his frenzy he burns red and steams. */
  function berserkr(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, fz = m.frenzy || 0, g = gait(A, 0.9 + fz * 0.4), b = blow(A.atk), skin = P.skin, pelt = P.cloth;
    if (fz) glow(ctx, 0, -20, 26, '#ff3a2a', 0.3 * fz);
    ctx.save(); ctx.translate(fz ? Math.sin(t * 40) * 0.3 * fz : 0, -g.bob * 1.4);
    legs(ctx, g, -12, 3.2, '#4a3a30', { lift: 3, stride: 2.4, r: 2.6, wrap: '#8a6a4a', boot: '#3a2418', fur: shade(pelt, 0.1) });
    // The pelt hanging behind.
    shape(ctx, vgrad(ctx, -36, -8, shade(pelt, 0.15), shade(pelt, -0.3)), () => { ctx.moveTo(-8.5, -30); ctx.quadraticCurveTo(-12, -18, -10, -8); for (let i = 0; i <= 8; i++) ctx.lineTo(-10 + i * 2.5, -8 + (i % 2 ? 1.6 : 0)); ctx.quadraticCurveTo(12, -18, 8.5, -30); });
    // A bare chest, broad and scarred, painted with red bands.
    shape(ctx, vgrad(ctx, -30, -11, shade(skin, 0.25), shade(skin, -0.1)), () => { ctx.moveTo(-8.2, -28); ctx.quadraticCurveTo(0, -30.5, 8.2, -28); ctx.quadraticCurveTo(8.6, -19, 6.4, -12); ctx.lineTo(-6.4, -12); ctx.quadraticCurveTo(-8.6, -19, -8.2, -28); });
    stroke(ctx, shade(skin, -0.35), lw() * 0.6, () => { ctx.moveTo(0, -27); ctx.lineTo(0, -16); for (const sd of [-1, 1]) { ctx.moveTo(sd * 0.5, -22.5); ctx.quadraticCurveTo(sd * 4, -20.5, sd * 6.6, -23); } for (let i = 0; i < 3; i++) { ctx.moveTo(-3, -17 + i * 1.6); ctx.lineTo(3, -17 + i * 1.6); } });
    stroke(ctx, '#c8282a', lw() * 1.2, () => { ctx.moveTo(-6, -26); ctx.lineTo(-1.6, -24); ctx.moveTo(6, -26); ctx.lineTo(1.6, -24); ctx.moveTo(-5.5, -14); ctx.lineTo(5.5, -14); });
    stroke(ctx, '#e8d8c8', lw() * 0.5, () => { ctx.moveTo(2, -25); ctx.lineTo(5, -19); });
    shape(ctx, '#3a2418', () => { ctx.rect(-6.8, -12.6, 13.6, 1.8); }, INK, lw() * 0.5);
    // Two axes swung together, high to low.
    const up = b.wind, cut = b.hit;
    for (const sd of [-1, 1]) {
      const a0 = lerp(lerp(-1.0, -2.2, up), 0.9, cut), a = sd > 0 ? a0 : Math.PI - a0;
      const hd = { x: sd * lerp(lerp(11, 9, up), 10, cut), y: lerp(lerp(-16, -32, up), -13, cut) };
      arm(ctx, { x: sd * 8, y: -27 }, { x: sd * lerp(12, 13, up), y: lerp(-21, -28, up) }, hd, 2.6, skin, skin, { bare: true, cuff: GOLD });
      axe(ctx, hd.x - Math.cos(a) * 3, hd.y - Math.sin(a) * 3, a, 17, { k: 1.1, flip: sd < 0, glow: fz > 0.3 ? '#ff5a3a' : null, glowK: fz });
    }
    face(ctx, 0, -31.5, 4.3, skin, fz > 0.2 ? '#ff4a3a' : P.eye, { angry: 0.25 });
    beard(ctx, 0, -30, 4, 5.4, '#b84a1a', { sway: Math.sin(t * 6) * 0.4 * fz });
    shape(ctx, '#3a0a0a', () => { ctx.ellipse(0, -28.8, 1.6, 0.6 + b.hit * 0.8 + fz * 0.5, 0, 0, TAU); }, INK, lw() * 0.4);
    bearHood(ctx, 0, -34, 5.6, pelt);
    if (fz > 0.4) for (let i = 0; i < 3; i++) H.steam(ctx, -4 + i * 4, -38, t * 0.8 + i * 0.4, '#ffd8c8', 2);
    ctx.restore();
  }

  // ------------------------------------------------------------------ Úlfheðinn
  /** A wolf-warrior crouched low in a grey wolf's pelt, the wolf's head over his own, a long knife in each hand. Its eyes burn brighter the more of the pack run with it. */
  function ulfhednar(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, pk = Math.min(1, (m.pack || 0) / 3), g = gait(A, 1.4), b = blow(A.atk), skin = P.skin, pelt = P.cloth;
    ctx.save(); ctx.translate(0, -g.bob * 1.6);
    chain(ctx, [{ x: -2, y: -14 }, { x: -7, y: -10 + Math.sin(t * 6) }, { x: -10, y: -6 + Math.sin(t * 6 + 1) * 1.5 }], [2, 1.6, 0.9], shade(pelt, -0.1));
    legs(ctx, g, -10.5, 2.6, '#3a3440', { lift: 3.4, stride: 2.8, knee: 2.6, wrap: '#6a5a48', boot: '#2a2228', fur: pelt });
    shape(ctx, vgrad(ctx, -26, -9, shade(pelt, 0.2), shade(pelt, -0.25)), () => { ctx.moveTo(-6.8, -22); ctx.quadraticCurveTo(0, -27.5, 6.8, -22); ctx.quadraticCurveTo(7.6, -14, 5.8, -9.5); for (let i = 0; i <= 8; i++) ctx.lineTo(5.8 - i * 1.45, -9.5 + (i % 2 ? 1.4 : 0)); ctx.quadraticCurveTo(-7.6, -14, -6.8, -22); });
    stroke(ctx, shade(pelt, -0.4), lw() * 0.45, () => { for (let i = 0; i < 8; i++) { const x = -5.5 + i * 1.6; ctx.moveTo(x, -22 + Math.abs(x) * 0.3); ctx.lineTo(x + 0.4, -15); } });
    // Two long knives, slashing one after the other.
    for (const sd of [-1, 1]) {
      const k = sd > 0 ? b.hit : b.wind, a = sd > 0 ? lerp(0.3, 1.3, k) : Math.PI - lerp(0.3, 1.0, k);
      const hd = { x: sd * lerp(8, 6.5, k), y: lerp(-14, -10, k) };
      arm(ctx, { x: sd * 6, y: -21 }, { x: sd * 8.4, y: -17 }, hd, 1.8, pelt, skin, { cuff: '#4a3a2a' });
      at(ctx, hd.x, hd.y, a, () => { shape(ctx, '#3a2418', () => { ctx.rect(-0.4, -0.6, 2.4, 1.2); }, INK, lw() * 0.4); shape(ctx, vgrad(ctx, -1, 1, '#ffffff', STEEL), () => { ctx.moveTo(2, -0.8); ctx.lineTo(9, -0.4); ctx.lineTo(10, 0.6); ctx.lineTo(2, 0.8); }); });
    }
    face(ctx, 0, -25, 3.6, skin, P.eye, { angry: 0.25, narrow: true });
    wolfHood(ctx, 0, -27.6, 5.2, pelt, pk);
    if (pk) glow(ctx, 0, -24, 8, P.eye, 0.25 * pk);
    ctx.restore();
  }

  // ------------------------------------------------------------------ Völva
  /** A seeress in a hooded blue cloak hung with glass beads, a staff with a bronze cage at its head, white gloves. She calls a ring of sorcery under your beasts. */
  function volva(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, g = gait(A, 0.6), b = blow(A.atk), skin = P.skin, cloak = P.cloth, magic = P.trim;
    const cast = Math.max(m.cast || 0, b.wind, b.hit);
    if (cast) glow(ctx, 0, -38, 16 * cast, magic, 0.5 * cast);
    ctx.save(); ctx.translate(0, -g.bob * 0.6);
    shape(ctx, vgrad(ctx, -32, 0, shade(cloak, 0.2), shade(cloak, -0.3)), () => { ctx.moveTo(-5.5, -28); ctx.quadraticCurveTo(-9, -14, -9.5 + g.s * 0.6, -0.5); ctx.quadraticCurveTo(0, 1, 9.5 + g.s * 0.6, -0.5); ctx.quadraticCurveTo(9, -14, 5.5, -28); });
    stroke(ctx, shade(cloak, -0.4), lw() * 0.5, () => { for (const x of [-5, -1.6, 1.6, 5]) { ctx.moveTo(x * 0.6, -25); ctx.quadraticCurveTo(x, -12, x * 1.25 + g.s * 0.4, -0.8); } });
    for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const k = i / 8, x = lerp(-4.6, 4.6, k), y = -24 + r * 2.4 + Math.sin(k * Math.PI) * 2; ell(ctx, x, y, 0.55, 0.55, ['#6ad8ff', '#ffd24a', '#ff6a8a'][(i + r) % 3], INK, 0, lw() * 0.3); }
    // The staff, raised as she casts, a light in its cage.
    const hd = { x: 7.6, y: lerp(-17, -27, cast) };
    arm(ctx, { x: 4.6, y: -26 }, { x: 8, y: lerp(-21, -26, cast) }, hd, 1.7, cloak, '#f4f0ec', { hang: 5 });
    pole(ctx, hd.x, hd.y + 14, hd.x, hd.y - 12, 0.6, '#5a3a22');
    glow(ctx, hd.x, hd.y - 13.5, 4 + cast * 5, magic, 0.5 + cast * 0.4);
    stroke(ctx, '#c89040', lw() * 0.7, () => { ctx.ellipse(hd.x, hd.y - 13.5, 1.8, 2.4, 0, 0, TAU); ctx.moveTo(hd.x, hd.y - 16); ctx.lineTo(hd.x, hd.y - 11); ctx.moveTo(hd.x - 1.8, hd.y - 13.5); ctx.lineTo(hd.x + 1.8, hd.y - 13.5); });
    ell(ctx, hd.x, hd.y - 13.5, 0.9, 0.9, '#ffffff', null);
    // The other hand open, sorcery curling up from it.
    const lh = { x: -7.4, y: lerp(-16, -22, cast) };
    arm(ctx, { x: -4.6, y: -26 }, { x: -8, y: -20.5 }, lh, 1.7, cloak, '#f4f0ec', { hang: 5 });
    if (cast > 0.1) stroke(ctx, rgba(magic, 0.8 * cast), lw() * 0.8, () => { for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1; ctx.moveTo(lh.x, lh.y); ctx.quadraticCurveTo(lh.x + Math.cos(a) * 4, lh.y - 3 + Math.sin(a) * 2, lh.x + Math.cos(a + 1) * 6, lh.y - 6); } });
    // Under the hood: a pale face, eyes white with sight; beads round the hood.
    shape(ctx, vgrad(ctx, -40, -26, shade(cloak, 0.3), cloak), () => { ctx.moveTo(-5.4, -27); ctx.quadraticCurveTo(-6.6, -38, 0, -40); ctx.quadraticCurveTo(6.6, -38, 5.4, -27); ctx.quadraticCurveTo(0, -29, -5.4, -27); });
    ell(ctx, 0, -32.2, 3.3, 3.8, '#120e18', null);
    ell(ctx, 0, -31.6, 2.8, 3.2, vgrad(ctx, -35, -28, shade(skin, 0.2), skin));
    for (const sd of [-1, 1]) geye(ctx, sd * 1.1, -32, 0.65, 0.5, '#ffffff');
    for (let i = 0; i < 7; i++) { const a = Math.PI * (0.15 + (i / 6) * 0.7); ell(ctx, Math.cos(a) * 5.2, -32 - Math.sin(a) * 6.4, 0.45, 0.45, GOLD, null); }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Valkyrie
  /** A chooser of the slain on swan-white wings: a winged helm, gold scales over mail, a spear of light. She hovers, and swoops. */
  function valkyrie(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, sw = m.swoop || 0, b = blow(A.atk), skin = P.skin, cloth = P.cloth, trim = P.trim, hair = P.hair || '#ffe08a';
    const hover = 5 + Math.sin(t * 2.4) * 1.5 - sw * 4, flap = Math.sin(t * (6 + sw * 6));
    ctx.save(); ctx.translate(0, -hover);
    for (const sd of [-1, 1]) {
      const spread = 0.55 + flap * 0.18 + sw * 0.3;
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + sd * (0.3 + i * 0.22) * (0.6 + spread), L = 22 - i * 1.8;
        shape(ctx, vgrad(ctx, -40, -10, '#ffffff', i % 2 ? '#d8e4f0' : '#eef4fa'), () => { ctx.moveTo(sd * 3, -25); ctx.quadraticCurveTo(sd * 3 + Math.cos(a - sd * 0.3) * L * 0.55, -25 + Math.sin(a - sd * 0.3) * L * 0.55, sd * 3 + Math.cos(a) * L, -25 + Math.sin(a) * L); ctx.quadraticCurveTo(sd * 3 + Math.cos(a + sd * 0.25) * L * 0.5, -25 + Math.sin(a + sd * 0.25) * L * 0.5, sd * 3.6, -23.4); }, INK, lw() * 0.5);
      }
    }
    // Legs trailing, toes pointed: she does not walk.
    for (const sd of [-1, 1]) { const sx = Math.sin(t * 2 + sd); chain(ctx, [{ x: sd * 2.2, y: -12 }, { x: sd * 2.6 + sx * 0.6, y: -6 }, { x: sd * 2.2 + sx, y: -1.4 }], [2.1, 1.7, 1.2], '#4a4a58'); ell(ctx, sd * 2.2 + sx, -0.6, 1.4, 1.1, '#3a2a20'); }
    tunic(ctx, -27, -10, 5.4, 7, cloth, { mail: true, band: trim, belt: -16 });
    for (let r = 0; r < 4; r++) for (let i = -2; i <= 2; i++) { const x = i * 1.8 + (r % 2) * 0.9, y = -25.5 + r * 2; if (Math.abs(x) < 5) ell(ctx, x, y, 1, 1.15, vgrad(ctx, y - 1, y + 1, '#fff2b0', GOLD), INK, 0, lw() * 0.3); }
    const st = b.hit * 10 - b.wind * 4, a = lerp(1.35, 1.1, b.hit), hd = { x: 7, y: -24 + st * 0.3 };
    arm(ctx, { x: 5.4, y: -25 }, { x: 8.8, y: -22 }, hd, 1.7, cloth, skin, { cuff: GOLD });
    spear(ctx, hd.x - Math.cos(a) * 13 + Math.cos(a) * st, hd.y - Math.sin(a) * 13 + Math.sin(a) * st, a, 36, { glow: '#fff6c0', glowK: 0.4 + b.hit * 0.6, steel: '#fff8e0' });
    arm(ctx, { x: -5.4, y: -25 }, { x: -8, y: -20 }, { x: -6.5, y: -16 }, 1.7, cloth, skin, { cuff: GOLD });
    for (const sd of [-1, 1]) shape(ctx, hair, () => { ctx.moveTo(sd * 3.4, -34); ctx.quadraticCurveTo(sd * 6.4, -28, sd * (5.6 + Math.sin(t * 3 + sd) * 0.8), -20); ctx.lineTo(sd * 3.6, -24); ctx.quadraticCurveTo(sd * 4, -29, sd * 3, -31); }, INK, lw() * 0.45);
    face(ctx, 0, -31, 3.7, skin, P.eye, { angry: 0.05 });
    helm(ctx, 0, -32.4, 4.1, '#e8ecf4', { trim: GOLD, wings: true, wingCol: '#ffffff', t, peak: 1.15 });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Dvergr Smith
  /** A smith of the dwarves, short and broad, his beard braided past his belt, a leather apron, hammer and tongs. When he forges, sparks fly and a ward forms round a warrior near him. */
  function dvergr(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, g = gait(A, 1.1), b = blow(A.atk), skin = P.skin, cloth = P.cloth, trim = P.trim;
    const forge = Math.max(m.cast || 0, b.hit);
    ctx.save(); ctx.translate(0, -g.bob * 0.9);
    legs(ctx, g, -9, 3, '#3a3038', { r: 2.6, lift: 1.8, stride: 1.4, boot: '#2a1a12', wrap: '#5a4a3a' });
    tunic(ctx, -22, -7.5, 7.4, 8.4, cloth, { band: trim });
    shape(ctx, vgrad(ctx, -20, -7, '#8a5a32', '#5a3a1e'), () => { ctx.moveTo(-4.6, -19); ctx.lineTo(4.6, -19); ctx.lineTo(5.6, -7.6); ctx.quadraticCurveTo(0, -6.8, -5.6, -7.6); });
    for (let i = 0; i < 4; i++) ell(ctx, -3 + i * 2, -10 - (i % 2) * 2, 0.5, 0.4, rgba('#2a1a0a', 0.5), null);
    shape(ctx, '#2a1a10', () => { ctx.rect(-7.6, -14.2, 15.2, 1.8); }, INK, lw() * 0.5);
    ell(ctx, 0, -13.3, 1.3, 1.1, GOLD);
    // The tongs and a glowing ingot in his left hand.
    const lh = { x: -8.6, y: -14 };
    arm(ctx, { x: -7, y: -20 }, { x: -10, y: -16.6 }, lh, 2.2, cloth, skin, { cuff: '#4a3020' });
    stroke(ctx, '#3a3a40', lw() * 1.2, () => { ctx.moveTo(lh.x, lh.y); ctx.lineTo(lh.x + 4, lh.y + 4.6); ctx.moveTo(lh.x + 0.6, lh.y - 0.4); ctx.lineTo(lh.x + 5, lh.y + 3.8); });
    glow(ctx, lh.x + 5, lh.y + 5, 3 + forge * 4, '#ffb03a', 0.6 + forge * 0.3);
    shape(ctx, rgrad(ctx, lh.x + 5, lh.y + 5, 2, '#fff8c0', '#ff8a2a'), () => { ctx.rect(lh.x + 3.6, lh.y + 4.2, 3, 1.6); }, INK, lw() * 0.4);
    // The hammer: raised, then struck.
    const up = b.wind, hit = b.hit, a = lerp(lerp(-1.6, -2.5, up), -0.2, hit);
    const hd = { x: lerp(lerp(9, 6, up), 7, hit), y: lerp(lerp(-15, -27, up), -14, hit) };
    arm(ctx, { x: 7, y: -20 }, { x: lerp(10.5, 10, up), y: lerp(-17, -24, up) }, hd, 2.2, cloth, skin, { cuff: '#4a3020' });
    at(ctx, hd.x, hd.y, a, () => { pole(ctx, 0, 0, 9, 0, 0.6, '#5a3a22'); shape(ctx, vgrad(ctx, -2.4, 2.4, '#c8ccd4', '#5a5e68'), () => { ctx.rect(8, -2.6, 3.4, 5.2); }); });
    if (forge > 0.3) for (let i = 0; i < 6; i++) { const k = (t * 2 + i / 6) % 1, ang = -Math.PI / 2 + (i - 2.5) * 0.4, was = ctx.globalAlpha; ctx.globalAlpha = was * (1 - k) * forge; ell(ctx, lh.x + 5 + Math.cos(ang) * k * 8, lh.y + 5 + Math.sin(ang) * k * 8, 0.45, 0.45, '#ffe080', null); ctx.globalAlpha = was; }
    // A big nose, forge-lit eyes, a beard braided past his belt, a leather cap with an iron rim.
    face(ctx, 0, -25, 4.2, skin, P.eye, { angry: 0.2 });
    ell(ctx, 0, -24.2, 1.3, 1.5, shade(skin, -0.05));
    beard(ctx, 0, -23.4, 4.6, 9.5, P.hair || '#d8d0c0', { braid: 2, ring: GOLD, stache: true });
    shape(ctx, vgrad(ctx, -32, -26, '#7a5032', '#4a2e1a'), () => { ctx.moveTo(-4.4, -26.6); ctx.quadraticCurveTo(-4.6, -31.6, 0, -32); ctx.quadraticCurveTo(4.6, -31.6, 4.4, -26.6); });
    stroke(ctx, IRON, lw() * 1.1, () => { ctx.moveTo(-4.4, -26.8); ctx.lineTo(4.4, -26.8); });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Frost Jötunn
  /** A giant of the ice-realm: blue-white skin crazed with frost, a beard of icicles, a crown of ice, a club of glacier ice. Its slam freezes. */
  function rimejotunn(ctx, P, look, A) {
    const t = A.t, g = gait(A, 0.45), b = blow(A.atk), skin = P.skin;
    glow(ctx, 0, -22, 30, ICE, 0.18);
    ctx.save(); ctx.translate(0, -g.bob * 1.2);
    legs(ctx, g, -13, 3.4, skin, { r: 3.2, lift: 1.4, stride: 1.4, bare: true, skin, nail: '#cfeaff' });
    shape(ctx, vgrad(ctx, -15, -6, '#ffffff', '#c8d8e8'), () => { ctx.moveTo(-7.4, -15); ctx.lineTo(7.4, -15); ctx.lineTo(6.4, -8); for (let i = 0; i <= 8; i++) ctx.lineTo(6.4 - i * 1.6, -8 + (i % 2 ? 1.6 : 0)); });
    shape(ctx, vgrad(ctx, -33, -14, shade(skin, 0.3), shade(skin, -0.1)), () => { ctx.moveTo(-9.6, -30); ctx.quadraticCurveTo(0, -33.6, 9.6, -30); ctx.quadraticCurveTo(10.4, -21, 7.4, -14.4); ctx.lineTo(-7.4, -14.4); ctx.quadraticCurveTo(-10.4, -21, -9.6, -30); });
    stroke(ctx, shade(skin, -0.3), lw() * 0.55, () => { ctx.moveTo(0, -29); ctx.lineTo(0, -17); for (const sd of [-1, 1]) { ctx.moveTo(sd * 0.6, -24); ctx.quadraticCurveTo(sd * 5, -22, sd * 8, -25.5); } });
    stroke(ctx, '#ffffff', lw() * 0.5, () => { for (let i = 0; i < 5; i++) { let x = -6 + hash(i * 3.1) * 12, y = -29 + hash(i * 1.7) * 12; ctx.moveTo(x, y); for (let k = 0; k < 3; k++) { x += (hash(i * 7 + k) - 0.5) * 3; y += 1.4; ctx.lineTo(x, y); } } });
    // The ice club: raised, then slammed down.
    const up = b.wind, hit = b.hit, a = lerp(lerp(-1.4, -2.4, up), 1.2, hit);
    const hd = { x: lerp(lerp(12, 9, up), 10, hit), y: lerp(lerp(-17, -34, up), -12, hit) };
    arm(ctx, { x: 9, y: -28 }, { x: lerp(13, 13.5, up), y: lerp(-22, -30, up) }, hd, 3, skin, skin, { bare: true });
    at(ctx, hd.x, hd.y, a, () => {
      glow(ctx, 14, 0, 12, ICE, 0.35 + hit * 0.4);
      shape(ctx, vgrad(ctx, -5, 5, '#ffffff', '#8ad8ff'), () => { ctx.moveTo(-1, -1.4); ctx.lineTo(8, -3); ctx.lineTo(13, -5.4); ctx.lineTo(19, -3.4); ctx.lineTo(21, 0); ctx.lineTo(19, 3.6); ctx.lineTo(12, 5); ctx.lineTo(7, 2.6); ctx.lineTo(-1, 1.4); }, '#3a6a8a');
      stroke(ctx, 'rgba(255,255,255,0.9)', lw() * 0.6, () => { ctx.moveTo(9, -1.6); ctx.lineTo(18, -1.8); });
    });
    arm(ctx, { x: -9, y: -28 }, { x: -12.5, y: -21 }, { x: -11.5, y: -14 }, 3, skin, skin, { bare: true });
    face(ctx, 0, -35, 4.8, skin, P.eye, { angry: 0.3, brow: '#3a6a8a' });
    shape(ctx, vgrad(ctx, -34, -24, '#ffffff', '#9ad8ff'), () => { ctx.moveTo(-4.4, -33.2); for (let i = 0; i <= 8; i++) ctx.lineTo(-4.4 + i * 1.1, i % 2 ? -26 - Math.abs(4 - i) * 0.6 : -32); ctx.quadraticCurveTo(0, -31, -4.4, -33.2); }, '#3a6a8a', lw() * 0.6);
    shape(ctx, vgrad(ctx, -46, -38, '#ffffff', '#9ad8ff'), () => { ctx.moveTo(-4.6, -38.6); for (let i = 0; i <= 6; i++) ctx.lineTo(-4.6 + i * 1.53, i % 2 ? -39 : -44 - (i === 3 ? 2 : 0)); ctx.lineTo(4.6, -38.4); }, '#3a6a8a', lw() * 0.6);
    const br = (Math.sin(t * 0.9) + 1) / 2;
    if (br > 0.5) { const was = ctx.globalAlpha; ctx.globalAlpha = was * (br - 0.5); ell(ctx, 1, -29, 3 + br * 3, 1.4, SNOW, null); ctx.globalAlpha = was; }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Rime Huntress
  /** An archer of the high snows in a white fur hood and cloak, a long bow, arrows tipped with ice. */
  function huntress(ctx, P, look, A) {
    const g = gait(A, 0.9), b = blow(A.atk), skin = P.skin, cloth = P.cloth, trim = P.trim;
    ctx.save(); ctx.translate(0, -g.bob);
    legs(ctx, g, -12, 2.3, '#5a6878', { boot: '#e8eef4', fur: '#ffffff', wrap: '#8a9aa8' });
    shape(ctx, vgrad(ctx, -30, -6, '#ffffff', '#c8d4e0'), () => { ctx.moveTo(-6, -28); ctx.quadraticCurveTo(-9.5, -16, -8.5, -6); for (let i = 0; i <= 8; i++) ctx.lineTo(-8.5 + i * 2.12, -6 + (i % 2 ? 1.2 : 0)); ctx.quadraticCurveTo(9.5, -16, 6, -28); });
    tunic(ctx, -27, -11, 5.2, 6.4, cloth, { band: trim, belt: -16 });
    at(ctx, 5.4, -14, -0.3, () => { shape(ctx, '#6a4a2a', () => { ctx.rect(-1.4, -9, 2.8, 9); }); for (let i = 0; i < 3; i++) ell(ctx, -0.8 + i * 0.8, -9.6, 0.5, 0.9, ICE, null); });
    // The bow held out: drawn as she aims, loosed as she strikes.
    const draw = b.wind, loose = b.hit, bx = -9.5, by = -21;
    arm(ctx, { x: -5.2, y: -25 }, { x: -8, y: -22.6 }, { x: bx, y: by }, 1.6, cloth, skin, { cuff: trim });
    stroke(ctx, '#4a2e1a', lw() * 1.3, () => { ctx.moveTo(bx + 1.6, by - 13); ctx.quadraticCurveTo(bx - 4.2, by, bx + 1.6, by + 13); });
    const nock = { x: bx + 1.6 + draw * 9 * (1 - loose), y: by };
    stroke(ctx, '#e8e8e8', lw() * 0.4, () => { ctx.moveTo(bx + 1.6, by - 13); ctx.lineTo(nock.x, nock.y); ctx.lineTo(bx + 1.6, by + 13); });
    if (draw > 0.2 && loose < 0.3) { pole(ctx, nock.x, by, bx - 3, by, 0.3, '#c8b088'); glow(ctx, bx - 3.6, by, 3, ICE, 0.7); ell(ctx, bx - 3.6, by, 1.1, 0.6, ICE, null); }
    arm(ctx, { x: 5.2, y: -25 }, { x: lerp(7, 4, draw), y: -22 }, { x: lerp(1, nock.x, draw), y: lerp(-18, by, draw) }, 1.6, cloth, skin, { cuff: trim });
    if (loose > 0.2) glow(ctx, bx - 4, by, 6 * loose, ICE, 0.8 * loose);
    for (const sd of [-1, 1]) chain(ctx, [{ x: sd * 3.9, y: -30 }, { x: sd * 4.7, y: -26 }, { x: sd * 4.5, y: -22.5 }], [0.8, 0.7, 0.5], P.hair || '#f0e8d8');
    face(ctx, 0, -30.6, 3.6, skin, P.eye);
    shape(ctx, vgrad(ctx, -38, -28, '#ffffff', '#d8e4ee'), () => { ctx.moveTo(-4.8, -28.5); ctx.quadraticCurveTo(-6, -37.5, 0, -37.8); ctx.quadraticCurveTo(6, -37.5, 4.8, -28.5); ctx.quadraticCurveTo(4.2, -34, 0, -34.6); ctx.quadraticCurveTo(-4.2, -34, -4.8, -28.5); });
    stroke(ctx, '#b8c8d8', lw() * 0.45, () => { for (let i = 0; i < 9; i++) { const a = Math.PI * (0.1 + i * 0.1); ctx.moveTo(Math.cos(a) * 4.6, -32.5 - Math.sin(a) * 4.4); ctx.lineTo(Math.cos(a) * 5.6, -32.5 - Math.sin(a) * 5.2); } });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Skald
  /** A poet of the halls in a red cloak with a lyre, singing; gold notes of a saga rise round him, and the warriors near fight harder for it. */
  function skald(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, g = gait(A, 0.8), skin = P.skin, cloth = P.cloth, trim = P.trim;
    const song = Math.max(m.beat || 0, 0.35 + 0.25 * Math.sin(t * 3)), tun = '#2a5a4a';
    ctx.save(); ctx.translate(0, -g.bob);
    legs(ctx, g, -12, 2.3, '#4a4038', { wrap: '#c8b890' });
    for (const sd of [-1, 1]) if (sd < 0) shape(ctx, vgrad(ctx, -28, -4, shade(cloth, 0.2), shade(cloth, -0.35)), () => { ctx.moveTo(-5.6, -27.6); ctx.quadraticCurveTo(-9, -16, -8 + g.s * 0.5, -4); ctx.lineTo(-5, -5); ctx.lineTo(-5, -26); });
    tunic(ctx, -27, -11, 5.2, 6.6, tun, { band: trim, belt: -16 });
    shape(ctx, vgrad(ctx, -28, -4, shade(cloth, 0.2), shade(cloth, -0.35)), () => { ctx.moveTo(5.6, -27.6); ctx.quadraticCurveTo(9, -16, 8 + g.s * 0.5, -4); ctx.lineTo(5, -5); ctx.lineTo(5, -26); });
    ell(ctx, 4.2, -26, 1.4, 1.4, GOLD); ell(ctx, 4.2, -26, 0.6, 0.6, '#c8282a', null);
    // The lyre against him, its strings trembling as he plays.
    const ly = { x: -2.2, y: -17.5 };
    shape(ctx, vgrad(ctx, ly.y - 8, ly.y + 6, '#c88a4a', '#7a4a22'), () => { ctx.moveTo(ly.x - 3.4, ly.y + 5); ctx.quadraticCurveTo(ly.x - 4.6, ly.y - 3, ly.x - 3.6, ly.y - 8); ctx.quadraticCurveTo(ly.x, ly.y - 9.4, ly.x + 3.6, ly.y - 8); ctx.quadraticCurveTo(ly.x + 4.6, ly.y - 3, ly.x + 3.4, ly.y + 5); ctx.quadraticCurveTo(ly.x, ly.y + 6.2, ly.x - 3.4, ly.y + 5); });
    shape(ctx, '#2a1a10', () => { ctx.ellipse(ly.x, ly.y - 5.6, 2.4, 1.6, 0, 0, TAU); }, null);
    stroke(ctx, '#f0e8d0', lw() * 0.3, () => { for (let i = -2; i <= 2; i++) { ctx.moveTo(ly.x + i * 0.8, ly.y - 6.8); ctx.lineTo(ly.x + i * 0.8 + Math.sin(t * 30 + i) * 0.12 * song, ly.y + 3.6); } });
    arm(ctx, { x: -5.2, y: -25 }, { x: -7.6, y: -19 }, { x: ly.x - 2.8, y: ly.y - 4 }, 1.6, tun, skin);
    arm(ctx, { x: 5.2, y: -25 }, { x: 6.6, y: -19 }, { x: ly.x + 1 + Math.sin(t * 9) * 1.2 * song, y: ly.y }, 1.6, tun, skin);
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.5 + i / 4) % 1, x = Math.sin(i * 2.4 + t) * 9, y = -30 - k * 18, was = ctx.globalAlpha;
      ctx.globalAlpha = was * (1 - k) * song;
      glow(ctx, x, y, 3, GOLD, 0.6); ell(ctx, x, y, 0.9, 0.7, GOLD, INK, -0.4, lw() * 0.4);
      stroke(ctx, INK, lw() * 0.5, () => { ctx.moveTo(x + 0.8, y); ctx.lineTo(x + 0.8, y - 3); ctx.lineTo(x + 2, y - 2.2); });
      ctx.globalAlpha = was;
    }
    for (const sd of [-1, 1]) shape(ctx, '#8a5a2a', () => { ctx.moveTo(sd * 3.6, -33.6); ctx.quadraticCurveTo(sd * 5, -29.5, sd * 4.2, -26.6); ctx.lineTo(sd * 3, -29.6); }, INK, lw() * 0.4);
    face(ctx, 0, -31, 3.7, skin, P.eye, { angry: -0.05 });
    beard(ctx, 0, -29.6, 2.8, 3.6, '#8a5a2a', { braid: 2, ring: GOLD });
    shape(ctx, '#3a0a0a', () => { ctx.ellipse(0, -29.2, 0.9, 0.4 + song * 0.7, 0, 0, TAU); }, INK, lw() * 0.4);
    shape(ctx, vgrad(ctx, -38, -33, '#8a5a2a', '#5a3a1a'), () => { ctx.moveTo(-3.8, -33.4); ctx.quadraticCurveTo(-4.2, -36.8, 0, -36.8); ctx.quadraticCurveTo(4.2, -36.8, 3.8, -33.4); ctx.quadraticCurveTo(0, -34.6, -3.8, -33.4); });
    ctx.restore();
  }

  // ------------------------------------------------------------------ Muspel Jötunn
  /** A giant out of the realm of fire: black stone skin cracked over magma, hair and beard of flame, a maul of molten rock. The ground it walks burns. */
  function muspel(ctx, P, look, A) {
    const t = A.t, g = gait(A, 0.5), b = blow(A.atk), skin = P.skin;
    glow(ctx, 0, -20, 30, EMBER, 0.22);
    ctx.save(); ctx.translate(0, -g.bob * 1.2);
    legs(ctx, g, -13, 3.4, skin, { r: 3.2, lift: 1.4, stride: 1.4, bare: true, skin, nail: '#ffb03a' });
    magmaCracks(ctx, [-6, -13, 6, -2], 21, t);
    shape(ctx, vgrad(ctx, -33, -13, shade(skin, 0.25), skin), () => { ctx.moveTo(-9.6, -30); ctx.quadraticCurveTo(0, -33.6, 9.6, -30); ctx.quadraticCurveTo(10.4, -21, 7.4, -13); ctx.lineTo(-7.4, -13); ctx.quadraticCurveTo(-10.4, -21, -9.6, -30); });
    magmaCracks(ctx, [-8, -31, 8, -14], 7, t);
    shape(ctx, '#1a1010', () => { ctx.rect(-7.8, -14.4, 15.6, 2); }, INK, lw() * 0.5);
    const up = b.wind, hit = b.hit, a = lerp(lerp(-1.4, -2.4, up), 1.2, hit);
    const hd = { x: lerp(lerp(12, 9, up), 10, hit), y: lerp(lerp(-17, -34, up), -12, hit) };
    arm(ctx, { x: 9, y: -28 }, { x: lerp(13, 13.5, up), y: lerp(-22, -30, up) }, hd, 3, skin, skin, { bare: true });
    at(ctx, hd.x, hd.y, a, () => {
      pole(ctx, 0, 0, 13, 0, 0.9, '#2a1a14');
      glow(ctx, 16, 0, 10, EMBER, 0.5 + hit * 0.4);
      shape(ctx, rgrad(ctx, 16, 0, 6, '#ffe080', '#c83a0a'), () => { ctx.moveTo(12, -4); ctx.lineTo(19, -5); ctx.lineTo(21, 0); ctx.lineTo(19, 5); ctx.lineTo(12, 4); }, '#3a0a00');
      magmaCracks(ctx, [12, -4, 20, 4], 3, t);
    });
    arm(ctx, { x: -9, y: -28 }, { x: -12.5, y: -21 }, { x: -11.5, y: -14 }, 3, skin, skin, { bare: true });
    flames(ctx, 0, -37, 6, t, 1);
    face(ctx, 0, -35, 4.8, skin, '#fff2a0', { angry: 0.3, brow: '#ff6a1a' });
    flames(ctx, 0, -31.4, 4.2, t + 1, -1);
    ctx.restore();
  }

  // ------------------------------------------------------------------ Ravens
  /** A flight of three of the Allfather's ravens, black with a blue sheen, eyes like sparks: one dives to peck as they strike. */
  function ravens(ctx, P, look, A) {
    const t = A.t, b = blow(A.atk);
    for (let i = 0; i < 3; i++) {
      const a = t * 2.2 + (i * TAU) / 3, dive = i === 0 ? b.hit * 9 : 0;
      raven(ctx, Math.cos(a) * 11, -20 - Math.sin(a) * 4 - i * 5 + dive, 1 - i * 0.12, t * 9 + i * 1.3, Math.cos(a + Math.PI / 2) < 0 ? -1 : 1, P.eye);
    }
  }

  // ------------------------------------------------------------------ Norn
  /** One of the weavers of fate, tall and veiled in pale grey: a spindle in one hand, a thread of gold drawn out of the air with the other, a third eye that opens as she weaves. */
  function norn(ctx, P, look, A) {
    const t = A.t, m = A.m || {}, g = gait(A, 0.4), b = blow(A.atk), cloth = P.cloth, thread = P.trim;
    const weave = Math.max(m.cast || 0, b.wind);
    ctx.save(); ctx.translate(0, -1.5 - Math.sin(t * 1.5) * 0.8);
    shape(ctx, vgrad(ctx, -34, 0, shade(cloth, 0.25), shade(cloth, -0.3)), () => { ctx.moveTo(-4.6, -30); ctx.quadraticCurveTo(-8, -14, -9 + g.s * 0.4, 0); for (let i = 0; i <= 8; i++) ctx.lineTo(-9 + i * 2.25, (i % 2 ? -1.4 : 0) + Math.sin(t * 2 + i) * 0.4); ctx.quadraticCurveTo(8, -14, 4.6, -30); });
    stroke(ctx, shade(cloth, -0.35), lw() * 0.45, () => { for (const x of [-4, -1.4, 1.4, 4]) { ctx.moveTo(x * 0.6, -27); ctx.quadraticCurveTo(x, -14, x * 1.6, -1); } });
    const lh = { x: -7, y: lerp(-18, -26, weave) }, rh = { x: 6.6, y: -17 };
    arm(ctx, { x: -4.2, y: -28 }, { x: -7.4, y: -22 }, lh, 1.5, cloth, '#e8e0f0', { hang: 6 });
    arm(ctx, { x: 4.2, y: -28 }, { x: 7.2, y: -22 }, rh, 1.5, cloth, '#e8e0f0', { hang: 6 });
    at(ctx, rh.x, rh.y, 0, () => { pole(ctx, 0, -4, 0, 5, 0.4, '#c8a060'); ell(ctx, 0, 3.5, 1.8, 0.8, '#8a6a3a'); ell(ctx, Math.sin(t * 6) * 0.4, -0.6, 1.4, 2, GOLD, INK, 0, lw() * 0.4); });
    stroke(ctx, rgba(thread, 0.9), lw() * 0.6, () => { ctx.moveTo(rh.x, rh.y - 1); ctx.quadraticCurveTo(0, -20 + Math.sin(t * 2) * 2, lh.x, lh.y); });
    glow(ctx, lh.x, lh.y, 4 + weave * 6, thread, 0.5 + weave * 0.4);
    shape(ctx, vgrad(ctx, -42, -28, '#f4f0f8', '#b8b0c8'), () => { ctx.moveTo(-4.6, -28.6); ctx.quadraticCurveTo(-5.8, -40, 0, -41.6); ctx.quadraticCurveTo(5.8, -40, 4.6, -28.6); ctx.quadraticCurveTo(0, -27, -4.6, -28.6); });
    stroke(ctx, 'rgba(120,110,140,0.6)', lw() * 0.45, () => { for (const x of [-2.6, 0, 2.6]) { ctx.moveTo(x * 0.5, -40); ctx.quadraticCurveTo(x, -34, x * 1.2, -28.6); } });
    for (const sd of [-1, 1]) geye(ctx, sd * 1.4, -34, 0.6, 0.35, P.eye);
    if (weave > 0.2) geye(ctx, 0, -36.6, 0.5 * weave, 0.4 * weave, thread);
    else stroke(ctx, 'rgba(90,80,110,0.8)', lw() * 0.5, () => { ctx.moveTo(-0.6, -36.6); ctx.lineTo(0.6, -36.6); });
    ctx.restore();
  }

  // ------------------------------------------------------------------ the defenders in the halls' galleries
  /** A defender, small, facing its mark: a spear-thrower, a seeress with her stones, a frost archer, an axe-thrower; on Valhalla's steps the horn-blower and the raven-keeper. */
  function defender(ctx, P, d, x, y, s, t, dim) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (dim) ctx.globalAlpha *= 0.55;
    const dx = Math.cos(d.dir), dyr = Math.sin(d.dir), face = dx >= 0 ? 1 : -1, shot = d.shot || 0;
    const skin = '#e8c8a8', robe = d.k === 'runes' || d.k === 'seer' ? '#2a3a6a' : d.k === 'frost' ? '#e8eef4' : d.k === 'horn' ? '#8a1a1a' : '#3a5a7a';
    shape(ctx, vgrad(ctx, -9, 0, shade(robe, 0.3), robe), () => { ctx.moveTo(-2.4, -8.6); ctx.quadraticCurveTo(0, -9.6, 2.4, -8.6); ctx.lineTo(2.8, 0); ctx.lineTo(-2.8, 0); });
    if (d.k === 'spear' || d.k === 'axes' || d.k === 'horn') mail(ctx, -8, -3, 2.3, 2.6);
    ell(ctx, 0, -11, 2.1, 2, skin);
    ell(ctx, -0.7, -11.1, 0.42, 0.42, '#5ac8ff', null); ell(ctx, 0.7, -11.1, 0.42, 0.42, '#5ac8ff', null);
    if (d.k === 'runes' || d.k === 'seer' || d.k === 'frost') shape(ctx, d.k === 'frost' ? '#ffffff' : robe, () => { ctx.moveTo(-2.4, -10); ctx.quadraticCurveTo(-2.6, -14.4, 0, -14.6); ctx.quadraticCurveTo(2.6, -14.4, 2.4, -10); ctx.quadraticCurveTo(0, -12.4, -2.4, -10); });
    else { beard(ctx, 0, -10, 1.6, 2.2, '#c89050'); helm(ctx, 0, -11.8, 2.3, IRON, { nasal: true }); }
    const hx = face * 2.6 + dx * 1.4, hy = -6.6 + dyr * 1.4, a = Math.atan2(dyr, dx);
    if (d.k === 'spear') { const back = 1 - shot; spear(ctx, hx - Math.cos(a) * (6 + back * 2), hy - Math.sin(a) * (6 + back * 2) - 2 * back, a, 15, { r: 0.4 }); }
    else if (d.k === 'axes') { const sw = shot > 0 ? lerp(-2.2, 0.8, 1 - shot) * face : -1.3 * face; axe(ctx, hx, hy, face > 0 ? sw : Math.PI - sw, 7, { k: 0.5, r: 0.35 }); }
    else if (d.k === 'frost') {
      const ab = Math.atan2(dyr * 0.6, dx), draw = 1 - shot;
      at(ctx, hx, hy, ab, () => { stroke(ctx, '#4a2a1a', 0.9, () => { ctx.moveTo(-1.6, -7); ctx.quadraticCurveTo(2.2, 0, -1.6, 7); }); stroke(ctx, '#e8e8e8', 0.35, () => { ctx.moveTo(-1.6, -7); ctx.lineTo(-1.6 - draw * 3, 0); ctx.lineTo(-1.6, 7); }); if (draw > 0.4) { pole(ctx, -1.6 - draw * 3, 0, 3, 0, 0.25, '#c8b088'); glow(ctx, 3.4, 0, 2.4, ICE, 0.7); } });
    } else if (d.k === 'runes' || d.k === 'seer') {
      glow(ctx, hx, hy - 1, 3 + shot * 5, d.k === 'seer' ? GOLD : '#c07aff', 0.5 + shot * 0.4);
      ell(ctx, hx, hy - 1, 1.2, 1.4, d.k === 'seer' ? GOLD : '#e0c8ff', INK, 0, 0.4);
      if (d.k === 'seer') { pole(ctx, -face * 2.4, 0, -face * 2.4, -16, 0.35, '#5a3a22'); raven(ctx, -face * 2.4, -17, 0.32, 0, -face, '#ffd24a'); }
    } else if (d.k === 'horn') {
      // Gjallarhorn: a great curved horn to the lips, blown as the hall shakes.
      at(ctx, 0.6, -10.4, -0.5 * face, () => { shape(ctx, vgrad(ctx, -2, 2, '#fff2c8', '#c8a060'), () => { ctx.moveTo(0, -0.4); ctx.quadraticCurveTo(face * 5, -3, face * 9, -6); ctx.lineTo(face * 10.4, -3.6); ctx.quadraticCurveTo(face * 5, -0.8, 0, 0.5); }, INK, 0.4); stroke(ctx, GOLD, 0.5, () => { ctx.moveTo(face * 3, -1.6); ctx.lineTo(face * 3.4, -0.2); ctx.moveTo(face * 6.6, -3.6); ctx.lineTo(face * 7.2, -2.2); }); });
      if (shot > 0.1) glow(ctx, face * 9, -15, 8 * shot, GOLD, 0.8 * shot);
    }
    ell(ctx, hx, hy, 0.9, 0.85, skin);
    ctx.restore();
  }

  // ------------------------------------------------------------------ the halls
  /** A steep roof from eaves at y (half w wide) to its ridge h above, of rounded shingles like a dragon's scales; dragons' heads at its ends and a spire if asked. */
  function shingleRoof(ctx, y, w, h, col, o = {}) {
    const lt = shade(col, 0.3), dk = shade(col, -0.4), tr = o.trim || GOLD;
    shape(ctx, vgrad(ctx, y - h, y, lt, col), () => { ctx.moveTo(-w, y); ctx.lineTo(-w * 0.22, y - h); ctx.lineTo(w * 0.22, y - h); ctx.lineTo(w, y); ctx.quadraticCurveTo(0, y + 0.8, -w, y); });
    stroke(ctx, dk, lw() * 0.45, () => {
      const rows = Math.max(2, Math.round(h / 1.8));
      for (let r = 1; r <= rows; r++) { const k = r / rows, yy = y - h + h * k, ww = lerp(w * 0.22, w, k), n = Math.max(2, Math.round(ww / 1.2)); for (let i = 0; i < n; i++) { const x0 = -ww + (i * 2 * ww) / n, x1 = x0 + (2 * ww) / n; ctx.moveTo(x0, yy - 1.2); ctx.quadraticCurveTo((x0 + x1) / 2, yy + 0.4, x1, yy - 1.2); } }
    });
    stroke(ctx, tr, lw() * 0.9, () => { ctx.moveTo(-w, y); ctx.lineTo(-w * 0.22, y - h); ctx.lineTo(w * 0.22, y - h); ctx.lineTo(w, y); });
    if (o.dragons) for (const sd of [-1, 1]) dragonHead(ctx, sd * w * 0.22, y - h, sd, h * 0.6, tr);
    if (o.spire) { pole(ctx, 0, y - h, 0, y - h - o.spire, 0.45, tr); ell(ctx, 0, y - h - o.spire, 0.9, 0.9, tr); }
  }
  /** A carved dragon's head at a gable's end, curling out and up as on a stave church or a longship's prow. */
  function dragonHead(ctx, x, y, sd, L, col) {
    shape(ctx, vgrad(ctx, y - L, y, shade(col, 0.3), shade(col, -0.2)), () => { ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sd * L * 0.2, y - L * 0.6, x + sd * L * 0.55, y - L * 0.85); ctx.quadraticCurveTo(x + sd * L * 0.85, y - L * 0.95, x + sd * L * 1.05, y - L * 0.7); ctx.lineTo(x + sd * L * 0.75, y - L * 0.62); ctx.lineTo(x + sd * L * 0.95, y - L * 0.48); ctx.quadraticCurveTo(x + sd * L * 0.55, y - L * 0.5, x + sd * L * 0.35, y - L * 0.2); ctx.lineTo(x + sd * L * 0.25, y); }, INK, lw() * 0.6);
    ell(ctx, x + sd * L * 0.66, y - L * 0.78, L * 0.06, L * 0.05, '#ff3a2a', null);
  }
  /** A carved panel of interlace: two strands weaving over and under. */
  function knotPanel(ctx, x, y, w, h, col) {
    shape(ctx, shade(col, -0.55), () => { ctx.rect(x - w, y - h, w * 2, h * 2); }, INK, lw() * 0.5);
    for (const ph of [0, Math.PI]) stroke(ctx, col, lw() * 0.6, () => { for (let i = 0; i <= 32; i++) { const k = i / 32, px = x - w * 0.88 + k * w * 1.76, py = y + Math.sin(k * TAU * 3 + ph) * h * 0.6; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } });
    stroke(ctx, col, lw() * 0.45, () => { ctx.rect(x - w * 0.95, y - h * 0.88, w * 1.9, h * 1.76); });
  }

  // ------------------------------------------------------------------ Stave Hall (a gate tower)
  /** A stave hall: a foundation of boulders, tarred upright staves with red corner posts, an arched gate of iron-strapped oak, a gallery for its defender, and steep scaled roofs with dragons at their ends. */
  function stavehall(ctx, P, look, A) {
    const m = A.m || {}, t = A.t, wear = m.wear || 0, timber = P.skin, red = P.cloth, gold = P.trim, lamp = P.eye;
    const defs = m.defs || [{ k: 'spear', shot: 0, dir: Math.PI / 2, aim: 0 }];
    if (m.haste) glow(ctx, 0, -30, 40, '#ff6a3a', 0.25);
    falling(ctx, A, 62, 20, () => {
      S.ishigaki(ctx, -12, 20.5, 17, '#5a6070', 5);
      // The gate: two oak doors under an arch, swinging open as warriors march out.
      const open = m.gate ? 1 : 0;
      shape(ctx, '#0e0a10', () => { ctx.moveTo(-5.6, 0); ctx.lineTo(-5.6, -9); ctx.quadraticCurveTo(0, -14, 5.6, -9); ctx.lineTo(5.6, 0); });
      if (open) { glow(ctx, 0, -5, 12, lamp, 0.55); shape(ctx, rgba(lamp, 0.35), () => { ctx.moveTo(-5, 0); ctx.lineTo(-8, 3); ctx.lineTo(8, 3); ctx.lineTo(5, 0); }, null); }
      for (const sd of [-1, 1]) {
        const w = open ? 1.6 : 5.4, x0 = sd * 5.4;
        shape(ctx, vgrad(ctx, -12, 0, '#8a5a32', '#4a2e1a'), () => { ctx.moveTo(x0, -9.2); ctx.quadraticCurveTo(x0 - sd * w * 0.5, -12.6, x0 - sd * w, -12.4 + (open ? 2 : 0)); ctx.lineTo(x0 - sd * w, -0.2 - (open ? 0.6 : 0)); ctx.lineTo(x0, 0); });
        stroke(ctx, '#2a2a30', lw() * 0.9, () => { for (const y of [-9, -5, -1.6]) { ctx.moveTo(x0, y); ctx.lineTo(x0 - sd * w, y); } });
      }
      // The walls: tarred staves, red corner posts, round windows lit from within, a carved panel over the gate.
      shape(ctx, vgrad(ctx, -30, -12, shade(timber, 0.3), timber), () => { ctx.rect(-14.5, -28, 29, 16); });
      stroke(ctx, shade(timber, -0.4), lw() * 0.5, () => { for (let x = -13; x < 14.5; x += 1.8) { ctx.moveTo(x, -27.6); ctx.lineTo(x, -12.4); } });
      for (const x of [-14.5, 14.5]) shape(ctx, vgrad(ctx, -28, -12, shade(red, 0.25), red), () => { ctx.rect(x - 1.2, -28, 2.4, 16); });
      for (const x of [-8.5, 8.5]) { ell(ctx, x, -22.5, 2.4, 2.4, rgba(lamp, 0.85)); glow(ctx, x, -22.5, 6, lamp, 0.35); stroke(ctx, timber, lw() * 0.6, () => { ctx.moveTo(x - 2.4, -22.5); ctx.lineTo(x + 2.4, -22.5); ctx.moveTo(x, -24.9); ctx.lineTo(x, -20.1); }); }
      knotPanel(ctx, 0, -19.6, 4.6, 2.6, gold);
      shingleRoof(ctx, -28, 18, 6, '#3a3038', { trim: gold, dragons: true });
      // The gallery: posts, a railing, the defender, and a steep top roof with a spire.
      shape(ctx, vgrad(ctx, -38, -34, shade(timber, 0.3), timber), () => { ctx.rect(-11, -36, 22, 2); });
      for (const x of [-10, 10]) shape(ctx, red, () => { ctx.rect(x - 0.8, -47.6, 1.6, 11.6); });
      shape(ctx, rgba(lamp, 0.12), () => { ctx.rect(-9.2, -47.6, 18.4, 11.4); }, null);
      defs.forEach((d, i) => defender(ctx, P, d, defs.length > 1 ? (i - 0.5) * 9 : 0, -36, 0.95, t, m.stunned));
      shape(ctx, red, () => { ctx.rect(-11, -40, 22, 1.1); });
      stroke(ctx, timber, lw() * 0.8, () => { for (let x = -9; x <= 9; x += 3) { ctx.moveTo(x, -38.9); ctx.lineTo(x, -36); } });
      shingleRoof(ctx, -47.6, 13, 9, '#3a3038', { trim: gold, dragons: true, spire: 4 });
      cracks(ctx, wear, 23, -14, 14, -28, -14);
      if (wear > 0.3) cracks(ctx, wear - 0.3, 47, -18, 18, -11, -2);
      damage(ctx, A, wear, [[-9, -30, 1], [7, -50, 2], [11, -29, 3]]);
      towerState(ctx, A, -62, 18);
    });
  }

  // ------------------------------------------------------------------ Valhalla (the keep)
  /** Valhalla, the hall of the slain: a long hall of logs, its roof of golden shields raftered with spears, great doors barred by a rainbow of light while both stave halls stand; Gjallarhorn's blower and the raven-keeper on its steps. */
  function valhalla(ctx, P, look, A) {
    const m = A.m || {}, t = A.t, wear = m.wear || 0, timber = P.skin, red = P.cloth, gold = P.trim, lamp = P.eye;
    const defs = m.defs || [{ k: 'horn', shot: 0, dir: Math.PI / 2, aim: 0 }, { k: 'seer', shot: 0, dir: Math.PI / 2, aim: 0 }];
    if (m.haste) glow(ctx, 0, -34, 46, '#ff6a3a', 0.25);
    falling(ctx, A, 66, 22, () => {
      S.ishigaki(ctx, -10, 22, 19.5, '#5a6070', 11);
      for (let i = 0; i < 3; i++) shape(ctx, shade('#6a7080', -i * 0.08), () => { ctx.rect(-8 + i * 1.2, -1.4 - i * 1.6, 16 - i * 2.4, 1.6); }, INK, lw() * 0.4);
      // The hall: walls of upright logs, red posts, lit windows.
      shape(ctx, vgrad(ctx, -30, -10, shade(timber, 0.3), timber), () => { ctx.rect(-19, -30, 38, 20); });
      stroke(ctx, shade(timber, -0.4), lw() * 0.5, () => { for (let x = -17.5; x < 19; x += 1.9) { ctx.moveTo(x, -29.6); ctx.lineTo(x, -10.4); } });
      for (const x of [-19, -9.5, 9.5, 19]) shape(ctx, vgrad(ctx, -30, -10, shade(red, 0.25), red), () => { ctx.rect(x - 1.1, -30, 2.2, 20); });
      for (const x of [-14.2, 14.2]) { shape(ctx, rgba(lamp, 0.85), () => { ctx.rect(x - 2, -27.9, 4, 4.8); }); glow(ctx, x, -25.5, 5, lamp, 0.35); }
      // The great doors, gold-banded.
      shape(ctx, '#0e0a10', () => { ctx.moveTo(-6, -10); ctx.lineTo(-6, -21); ctx.quadraticCurveTo(0, -26, 6, -21); ctx.lineTo(6, -10); });
      for (const sd of [-1, 1]) {
        shape(ctx, vgrad(ctx, -24, -10, '#9a6a3a', '#5a3a1e'), () => { ctx.moveTo(sd * 0.1, -10); ctx.lineTo(sd * 0.1, -24.2); ctx.quadraticCurveTo(sd * 3.6, -23.8, sd * 5.8, -21); ctx.lineTo(sd * 5.8, -10); });
        stroke(ctx, gold, lw() * 0.8, () => { for (const y of [-20, -15, -11.5]) { ctx.moveTo(sd * 0.4, y); ctx.lineTo(sd * 5.6, y); } });
        ell(ctx, sd * 1.4, -16, 0.7, 0.7, gold);
      }
      // The roof of shields: rows of round gold shields from the eaves to the ridge.
      const ry = -30, rw = 23, rh = 22;
      shape(ctx, vgrad(ctx, ry - rh, ry, '#5a4020', '#2a1a0a'), () => { ctx.moveTo(-rw, ry); ctx.lineTo(-rw * 0.2, ry - rh); ctx.lineTo(rw * 0.2, ry - rh); ctx.lineTo(rw, ry); ctx.quadraticCurveTo(0, ry + 1, -rw, ry); });
      for (let r = 0; r < 6; r++) {
        const k = (r + 0.5) / 6, yy = ry - rh + rh * k, ww = lerp(rw * 0.2, rw, k), n = Math.max(2, Math.round(ww / 2.6));
        for (let i = 0; i < n; i++) { const x = -ww + ((i + 0.5) * 2 * ww) / n, rr = Math.min(2.6, ww / n) * 1.05; ell(ctx, x, yy, rr, rr * 0.9, vgrad(ctx, yy - rr, yy + rr, '#fff2b0', '#c8902a'), '#5a3a10', 0, lw() * 0.45); ell(ctx, x, yy, rr * 0.3, rr * 0.28, '#fff8e0', null); }
      }
      // Spears for rafters, crossed over the ridge; a dragon at each end of it.
      for (const sd of [-1, 1]) spear(ctx, -sd * rw * 0.75, ry + 1, Math.atan2(-rh - 9, sd * rw * 0.95), 40, { r: 0.55, shaft: '#4a3020' });
      for (const sd of [-1, 1]) dragonHead(ctx, sd * rw * 0.2, ry - rh, sd, 12, gold);
      shield(ctx, 0, -33.4, 3.2, gold, { paint: 'rings', col2: red });
      // The steps' defenders: Gjallarhorn on the left, the raven-keeper on the right with the ravens over the roof.
      const horn = defs.find((d) => d.k === 'horn'), rav = defs.find((d) => d.k === 'seer');
      if (horn) {
        const s = horn.shot || 0;
        defender(ctx, P, { k: 'horn', shot: s, dir: Math.PI / 2 }, -15, -10, 0.72, t, m.stunned);
        if (s > 0) { const was = ctx.globalAlpha; ctx.globalAlpha = was * s; stroke(ctx, GOLD, lw() * 1.4, () => { ctx.arc(-15, -18, 4 + (1 - s) * 14, 0, TAU); }); ctx.globalAlpha = was; }
      }
      if (rav) {
        const s = rav.shot || 0;
        defender(ctx, P, { k: 'seer', shot: s, dir: rav.dir }, 15, -10, 0.72, t, m.stunned);
        for (let i = 0; i < 2; i++) { const a = t * 1.4 + i * Math.PI; raven(ctx, Math.cos(a) * 18, -58 + Math.sin(a) * 4 - s * 6, 0.5, t * 9 + i, Math.sin(a) > 0 ? -1 : 1, GOLD); }
      }
      cracks(ctx, wear, 29, -18, 18, -30, -11);
      if (wear > 0.3) cracks(ctx, wear - 0.3, 61, -20, 20, -10, -2);
      damage(ctx, A, wear, [[-12, -32, 1], [10, -40, 2], [-4, -48, 3], [14, -28, 4]]);
      // Barred: a rainbow of light over the hall and a bar of it across the doors.
      if (m.barred) {
        const p = 0.75 + 0.25 * Math.sin(t * 2.4), was = ctx.globalAlpha;
        ctx.globalAlpha = was * 0.14 * p; ell(ctx, 0, -30, 29, 40, '#9ae8ff', null);
        ctx.globalAlpha = was * 0.6 * p;
        ['#ff5a5a', '#ffb03a', '#ffe14a', '#6aff8a', '#5ac8ff', '#a87aff'].forEach((c, i) => stroke(ctx, c, lw() * 1.1, () => { ctx.ellipse(0, -30, 29 - i * 1.1, 40 - i * 1.1, 0, Math.PI, TAU); }));
        ctx.globalAlpha = was;
        glow(ctx, 0, -15, 12 * p, '#9ae8ff', 0.5);
        shape(ctx, vgrad(ctx, -16.5, -13.5, '#ffffff', '#9ae8ff'), () => { ctx.rect(-7, -16.2, 14, 2.4); }, '#3a6a8a', lw() * 0.5);
      }
      towerState(ctx, A, -62, 20);
    });
  }

  /** What is left of a fallen hall: its foundation, charred stave stumps, a broken roof with a dragon's head in the rubble, fallen shields, smoke. */
  function ruin(ctx, keep, t) {
    const w = keep ? 21 : 19;
    S.ishigaki(ctx, -5.5, w + 0.5, w - 2, '#4a5060', keep ? 9 : 3);
    for (let i = 0; i < 7; i++) { const x = -w * 0.8 + (i / 6) * w * 1.6, h = 3 + hash(i + (keep ? 5 : 1)) * 7; shape(ctx, vgrad(ctx, -5.5 - h, -5.5, '#3a2a24', '#140c0a'), () => { ctx.moveTo(x - 1, -5.5); ctx.lineTo(x - 1, -5.5 - h); ctx.lineTo(x, -6 - h - 1.2); ctx.lineTo(x + 1, -5.5 - h * 0.8); ctx.lineTo(x + 1, -5.5); }); glow(ctx, x, -5.5 - h, 2.4, '#ff6a1a', 0.35 + 0.2 * Math.sin(t * 5 + i)); }
    at(ctx, -w * 0.2, -8, -0.2, () => { shingleRoof(ctx, 0, 9, 4, '#2a2830', { trim: '#8a7a50' }); });
    dragonHead(ctx, w * 0.45, -6, 1, 7, '#8a7a50');
    if (keep) for (let i = 0; i < 4; i++) ell(ctx, -w * 0.6 + i * w * 0.4, -5 + hash(i * 7) * 2, 2, 1.4, vgrad(ctx, -7, -3, '#fff2b0', '#a8782a'), '#5a3a10', 0, lw() * 0.4);
    for (let i = 0; i < 3; i++) H.steam(ctx, -w * 0.5 + i * w * 0.5, -10, t * 0.5 + i * 0.3, '#5a5060', 2);
  }

  // ------------------------------------------------------------------ register
  const ARTS = { einherjar, draugr, shieldmaiden, berserkr, ulfhednar, volva, valkyrie, dvergr, rimejotunn, huntress, skald, muspel, ravens, norn };
  for (const [k, fn] of Object.entries(ARTS)) MUTANT_ART.ARTS[k] = wrap(fn);
  MUTANT_ART.ARTS.stavehall = stavehall;
  MUTANT_ART.ARTS.valhalla = valhalla;
  Object.assign(MUTANT_ART.SHADOW, { valkyrie: 5, ravens: 4, norn: 8, rimejotunn: 14, muspel: 14, berserkr: 11, draugr: 11, ulfhednar: 9, stavehall: 22, valhalla: 24 });
  return { legs, tunic, mail, band, fur, helm, wing, beard, face, shield, axe, sword, spear, bearHood, wolfHood, magmaCracks, flames, raven, knotPanel, dragonHead, shingleRoof, ruin, GOLD, IRON, STEEL, INK, WOOD, SNOW, ICE, EMBER };
})();
if (typeof window !== 'undefined') window.ASGARD_ART = ASGARD_ART;
