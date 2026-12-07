/**
 * Merge Beasts 1.6: the Starborn (Sam, 29 Nov 2026), three beasts won only by World 9's hardest
 * feats, never from a crate, the wheel or a merge:
 *
 *   Zenith, the Star Lion        clear every level of the Xeno Dominion            (Dark Matter, Light)
 *   Astraea, the Star Serpent    a star on every level of the Xeno Dominion        (Dark Matter, Cosmic)
 *   The Singularity Seraph       every level of the Xeno Dominion won without a    (Cosmic, Void)
 *                                comet beast
 *
 * They behave like the limited beasts (limited.js draws them and puts them on the field): they never
 * merge or go in an incubator, earn in any meadow, battle in every world, and each has a special of
 * its own. The Beastopedia has a Starborn section (won ones in colour, the rest as shadows with what
 * it takes). battle_data.js's World 9 achievements give them (battle.js grant: rw.starborn).
 */
const STARBORN = (() => {
  const TAU = Math.PI * 2;
  let h = null;
  const H = () => h || (h = typeof MUTANT_ART !== 'undefined' ? MUTANT_ART.H : null);

  const BEASTS = {
    zenith_lion: {
      id: 'zenith_lion', name: 'Zenith, the Star Lion', tier: 20, rarity: 'DARK_MATTER', element: 'LIGHT', ability: 'solarflare', baseCps: 2e22, motion: 'walk', stats: { atk: 30, hp: 26, spd: 10, rng: 6 },
      how: 'Clear every level of World 9, the Xeno Dominion.',
      lore: 'When the Overmind fell, its throne ship burned like a second sun, and something walked out of the fire with a mane of solar flame. It wears the Dominion\'s gold as armour now, and where it roars the dark burns away.',
    },
    astraea_serpent: {
      id: 'astraea_serpent', name: 'Astraea, the Star Serpent', tier: 20, rarity: 'DARK_MATTER', element: 'COSMIC', ability: 'constellation', baseCps: 2e22, motion: 'swim', stats: { atk: 26, hp: 20, spd: 10, rng: 20 },
      how: 'Earn a star on every level of World 9.',
      lore: 'A dragon drawn in the night sky by every star you earned, one line at a time. She swims through the air the way light swims through space, and the enemies she touches are tied into her constellation.',
    },
    singularity_seraph: {
      id: 'singularity_seraph', name: 'The Singularity Seraph', tier: 20, rarity: 'COSMIC', element: 'VOID', ability: 'eventhorizon', baseCps: 5e22, motion: 'float', stats: { atk: 32, hp: 27, spd: 9, rng: 14 },
      how: 'Win every level of World 9 without a single comet beast in your six.',
      lore: 'An angel built around a black hole, six wings of nebula and a mask that has never shown a face. It answers only those who beat the Dominion with the beasts of their own worlds. Light bends round it, and so does everything else.',
    },
  };
  const ORDER = ['zenith_lion', 'astraea_serpent', 'singularity_seraph'];
  for (const b of Object.values(BEASTS)) {
    if (typeof BEAST_TEMPLATES === 'undefined') break;
    BEAST_TEMPLATES[b.id] = { ...b, cost: 0, evolutions: [], system: 'relic', relic: true, limited: true, starborn: true, svgParams: { body: 'relic', eyes: 'normal', color: '#ffffff', glow: true } };
  }

  const won = (id) => !!((typeof state !== 'undefined' && state.starborn && state.starborn[id]) || (typeof state !== 'undefined' && state.unlockedBeasts && state.unlockedBeasts.includes(id)));
  /** One of them joins you (an achievement's reward): on the field if it can be, else kept for the Prime meadow. */
  function grant(id) {
    if (!BEASTS[id] || typeof state === 'undefined') return;
    const S = state.starborn || (state.starborn = {});
    if (S[id]) return;
    S[id] = Date.now();
    if (state.currentSolarSystem !== 'comet' && !state.inBeastHub && typeof spawnBeastOnField === 'function') {
      const p = typeof WORLD !== 'undefined' && WORLD.viewPct ? WORLD.viewPct(50, 48) : { x: 50, y: 48 };
      spawnBeastOnField(id, p.x, p.y, false, false);
    } else if (state.primeSystem && state.primeSystem.beastsOnField) state.primeSystem.beastsOnField.push({ type: id, x: 50, y: 48, evolved: false, infected: false, deathTimer: 45 });
    if (typeof checkDiscovery === 'function') checkDiscovery(id);
    if (typeof spawnToastNotification === 'function') spawnToastNotification('✦ A Starborn beast!', `<b>${BEASTS[id].name}</b> joins you.`, svg(id));
    if (typeof saveGame === 'function') saveGame();
  }

  // ------------------------------------------------------------------ Zenith, the Star Lion
  /** A lion of white-gold fire: a mane of solar flame, a turning corona, the Dominion's gold as armour, a star on its brow. */
  function lion(ctx, A) {
    const { shape, ell, stroke, vgrad, rgrad, chain, glow, gait, blow, shade, rgba, lerp } = H();
    const t = A.t, g = gait(A, 0.8), b = blow(A.atk), LW = H().LW;
    const fur = '#fff4d8', furD = '#e8c890', furS = '#c89a58', gold = '#ffd23a', goldD = '#a8781a', flame = '#ff9a3a', eyeC = '#fffbe0';
    const hy = -54;
    /** A tuft of fur (a short curved flame of a stroke), for its edges. */
    const tuft = (x, y, r, a, col) => shape(ctx, col, () => { const ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca; ctx.moveTo(x + px * r * 0.8, y + py * r * 0.8); ctx.quadraticCurveTo(x + ca * r * 1.6 + px * r * 0.3, y + sa * r * 1.6 + py * r * 0.3, x + ca * r * 2.2, y + sa * r * 2.2); ctx.quadraticCurveTo(x + ca * r * 1.2 - px * r * 0.5, y + sa * r * 1.2 - py * r * 0.5, x - px * r * 0.8, y - py * r * 0.8); }, null);
    ctx.save(); ctx.translate(0, -g.bob * 1.2);
    // The corona behind its head: rays and a ring of gold, turning.
    glow(ctx, 0, hy, 48, gold, 0.4);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU + t * 0.25, r1 = 27, r2 = 34 + (i % 2) * 7 + Math.sin(t * 3 + i) * 2; stroke(ctx, rgba('#ffe27a', 0.85), LW * 1.5, () => { ctx.moveTo(Math.cos(a) * r1, hy + Math.sin(a) * r1); ctx.lineTo(Math.cos(a) * r2, hy + Math.sin(a) * r2); }); }
    stroke(ctx, gold, LW * 2, () => { ctx.arc(0, hy, 27, 0, TAU); });
    stroke(ctx, rgba('#ffffff', 0.7), LW * 0.8, () => { ctx.arc(0, hy, 29.5, 0, TAU); });
    // The tail, up behind it, ending in a tuft that is a star.
    const tw = Math.sin(t * 1.6) * 4;
    chain(ctx, [{ x: 10, y: -20 }, { x: 21, y: -24 }, { x: 27 + tw * 0.5, y: -35 }, { x: 25 + tw, y: -46 }], [3, 2.6, 2, 1.5], furD);
    glow(ctx, 25 + tw, -48, 8, gold, 0.8);
    shape(ctx, '#ffffff', () => { const x = 25 + tw, y = -48; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2 + t * 0.6, r = i % 2 ? 1.8 : 4.8; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } }, goldD, LW * 0.6);
    // Back legs, broad haunches either side.
    for (const sd of [-1, 1]) {
      const lift = Math.max(0, -sd * g.s) * 3;
      ell(ctx, sd * 13, -22, 7, 8, vgrad(ctx, -30, -14, fur, furD));
      chain(ctx, [{ x: sd * 13, y: -18 }, { x: sd * 15, y: -10 - lift }, { x: sd * 14, y: -2 - lift }], [5.4, 4.4, 4], furD);
      ell(ctx, sd * 14, -1.6 - lift, 5, 2.6, furD);
    }
    // The body: a deep, broad chest of pale fur, tufts at its edges, shadow down the flanks.
    shape(ctx, vgrad(ctx, -46, -12, '#ffffff', furD), () => { ctx.moveTo(-17, -40); ctx.bezierCurveTo(-23, -30, -19, -16, -11, -12); ctx.lineTo(11, -12); ctx.bezierCurveTo(19, -16, 23, -30, 17, -40); ctx.quadraticCurveTo(0, -48, -17, -40); });
    for (let i = 0; i < 14; i++) { const sd = i % 2 ? 1 : -1, k = Math.floor(i / 2) / 6; tuft(sd * lerp(18, 12, k), lerp(-36, -14, k), 2.2, sd > 0 ? 0.3 : Math.PI - 0.3, i % 4 < 2 ? fur : furD); }
    for (const sd of [-1, 1]) ell(ctx, sd * 13, -26, 4, 10, rgba(furS, 0.25), null, sd * 0.15);
    // A ruff of white fur under the mane.
    for (let i = 0; i < 9; i++) tuft(-12 + i * 3, -38 + Math.abs(i - 4) * 0.6, 2.4, Math.PI / 2 + (i - 4) * 0.08, i % 2 ? '#ffffff' : fur);
    // Pauldrons and a collar of the Dominion's gold, cyan gems set in them.
    for (const sd of [-1, 1]) { shape(ctx, vgrad(ctx, -44, -32, '#fff0a0', gold), () => { ctx.ellipse(sd * 13, -36, 7, 5, sd * 0.3, Math.PI, 0); ctx.lineTo(sd * 13 + 7, -35); ctx.quadraticCurveTo(sd * 13, -31, sd * 13 - 7, -35); }, goldD, LW * 0.8); glow(ctx, sd * 13, -38, 3, '#7af0ff', 0.6); ell(ctx, sd * 13, -38, 1.2, 1.2, '#7af0ff', '#0a4a5a', 0, LW * 0.5); }
    shape(ctx, vgrad(ctx, -42, -32, '#fff0a0', gold), () => { ctx.moveTo(-12, -39); ctx.quadraticCurveTo(0, -32, 12, -39); ctx.lineTo(11, -35); ctx.quadraticCurveTo(0, -28, -11, -35); }, goldD, LW * 0.8);
    glow(ctx, 0, -32, 6, '#7af0ff', 0.7); shape(ctx, '#7af0ff', () => { ctx.moveTo(0, -35.4); ctx.lineTo(2.2, -32); ctx.lineTo(0, -28.6); ctx.lineTo(-2.2, -32); }, '#0a4a5a', LW * 0.6);
    // Front legs: thick and strong, gold bracers, broad paws with claws; one raised on a blow.
    for (const sd of [-1, 1]) {
      const lift = Math.max(0, sd * g.s) * 4 + (sd > 0 ? (b.wind ? b.wind * 8 : b.hit * 4) : 0);
      const sh = { x: sd * 9, y: -32 }, el = { x: sd * 10.4, y: -18 - lift * 0.5 }, pw = { x: sd * 9.6 + (sd > 0 ? b.hit * 2 : 0), y: -3 - lift };
      chain(ctx, [sh, el, pw], [6.4, 5.4, 4.8], fur);
      for (let k = 0; k < 3; k++) tuft(sh.x + sd * 5.6, sh.y + 3 + k * 4, 1.6, sd > 0 ? 0.4 : Math.PI - 0.4, furD);
      shape(ctx, vgrad(ctx, el.y - 2, el.y + 4, '#fff0a0', gold), () => { ctx.rect(el.x - 5.4, el.y - 1.8, 10.8, 4.2); }, goldD, LW * 0.7);
      stroke(ctx, '#ffffff', LW * 0.6, () => { ctx.moveTo(el.x - 4.6, el.y - 0.8); ctx.lineTo(el.x + 1, el.y - 0.8); });
      ell(ctx, pw.x, pw.y + 1, 6, 3.2, '#ffffff');
      for (let k = -1; k <= 1; k++) { ell(ctx, pw.x + k * 3.2, pw.y + 1.4, 1.8, 1.4, '#ffffff', undefined, 0, LW * 0.5); shape(ctx, '#fff6d8', () => { ctx.moveTo(pw.x + k * 3.2 - 0.8, pw.y + 2.6); ctx.lineTo(pw.x + k * 3.4, pw.y + 5.2); ctx.lineTo(pw.x + k * 3.2 + 0.8, pw.y + 2.6); }, furS, LW * 0.5); }
    }
    // Flames licking up off the mane into the corona.
    for (let i = 0; i < 5; i++) { const k = (t * 0.9 + i / 5) % 1, x = (i - 2) * 6 + Math.sin(t * 2 + i) * 2; ctx.globalAlpha = 0.85 * (1 - k); shape(ctx, i % 2 ? gold : flame, () => { ctx.moveTo(x - 2, hy - 18 - k * 14); ctx.quadraticCurveTo(x, hy - 26 - k * 18, x + 2, hy - 18 - k * 14); ctx.quadraticCurveTo(x, hy - 16 - k * 12, x - 2, hy - 18 - k * 14); }, null); ctx.globalAlpha = 1; }
    // The mane of solar flame: four layers of tongues round the head, flickering.
    for (const [layer, col, R, n] of [[0, '#ff6a1a', 27, 20], [1, flame, 23, 18], [2, gold, 18, 15], [3, '#fff8e0', 14, 12]]) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + layer * 0.2, f = 1 + 0.25 * Math.sin(t * 7 + i * 1.7 + layer), len = R * f;
        const bx = Math.cos(a) * R * 0.45, by = hy + 2 + Math.sin(a) * R * 0.45, tx = Math.cos(a + Math.sin(t * 3 + i) * 0.12) * len, ty = hy + 2 + Math.sin(a) * len - 3;
        shape(ctx, col, () => { ctx.moveTo(bx + Math.cos(a + 1.6) * 3.4, by + Math.sin(a + 1.6) * 3.4); ctx.quadraticCurveTo(tx * 0.8, ty * 0.92 + hy * 0.08, tx, ty); ctx.quadraticCurveTo(tx * 0.7, ty * 0.92 + hy * 0.08, bx + Math.cos(a - 1.6) * 3.4, by + Math.sin(a - 1.6) * 3.4); }, null);
      }
    }
    // The head: a broad lion's face, a heavy brow, a star of light on it, eyes of white fire.
    ell(ctx, 0, hy + 2, 11.4, 10.6, vgrad(ctx, hy - 8, hy + 12, '#ffffff', furD));
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) tuft(sd * (10 + k * 0.4), hy + 4 + k * 3, 1.8, Math.PI / 2 + sd * 0.6, k % 2 ? furD : fur);
    for (const sd of [-1, 1]) { ell(ctx, sd * 8.6, hy - 6, 2.6, 3.2, fur, undefined, sd * 0.4); ell(ctx, sd * 8.6, hy - 6, 1.2, 1.8, rgba(furS, 0.6), null, sd * 0.4); }
    ell(ctx, 0, hy + 7, 6, 4.4, vgrad(ctx, hy + 3, hy + 11, '#ffffff', '#f0dcb0'));
    shape(ctx, '#c88a5a', () => { ctx.moveTo(-2.4, hy + 4.4); ctx.lineTo(2.4, hy + 4.4); ctx.lineTo(0, hy + 6.8); }, '#7a4a2a', LW * 0.6);
    stroke(ctx, '#7a4a2a', LW * 0.7, () => { ctx.moveTo(0, hy + 6.8); ctx.lineTo(0, hy + 8.4); ctx.moveTo(-3, hy + 9.4); ctx.quadraticCurveTo(0, hy + 8.4 + b.hit * 2, 3, hy + 9.4); });
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) stroke(ctx, rgba('#ffffff', 0.8), LW * 0.4, () => { ctx.moveTo(sd * 3, hy + 7 + k); ctx.lineTo(sd * 10, hy + 5.6 + k * 1.6); });
    for (const sd of [-1, 1]) { glow(ctx, sd * 4, hy - 1, 4, eyeC, 0.8); shape(ctx, eyeC, () => { ctx.moveTo(sd * 1.6, hy - 1); ctx.quadraticCurveTo(sd * 4, hy - 3, sd * 6.4, hy - 1.4); ctx.quadraticCurveTo(sd * 4, hy + 0.6, sd * 1.6, hy - 1); }, '#7a5a1a', LW * 0.5); }
    stroke(ctx, furS, LW * 0.9, () => { ctx.moveTo(-6.4, hy - 3.6); ctx.quadraticCurveTo(-3, hy - 5.4, -1, hy - 4); ctx.moveTo(6.4, hy - 3.6); ctx.quadraticCurveTo(3, hy - 5.4, 1, hy - 4); });
    glow(ctx, 0, hy - 7, 6, '#ffffff', 0.8);
    shape(ctx, '#ffffff', () => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - Math.PI / 2, r = i % 2 ? 0.9 : 2.6; ctx.lineTo(Math.cos(a) * r, hy - 7 + Math.sin(a) * r); } }, goldD, LW * 0.4);
    ctx.restore();
    // Embers rising round it.
    for (let i = 0; i < 6; i++) { const k = (t * 0.4 + i / 6) % 1; ctx.globalAlpha = 0.85 * Math.sin(k * Math.PI); ell(ctx, Math.sin(i * 2.1 + t) * 24, -10 - k * 70, 0.9, 0.9, i % 2 ? '#ffe27a' : '#ff9a3a', null); ctx.globalAlpha = 1; }
  }

  // ------------------------------------------------------------------ Astraea, the Star Serpent
  /** A dragon drawn in stars: a deep-blue body that swims up through the air, its stars linked by lines of light, crystal horns, nebula along its spine. */
  function serpent(ctx, A) {
    const { shape, ell, stroke, vgrad, rgrad, chain, glow, blow, shade, rgba, lerp } = H();
    const t = A.t, b = blow(A.atk), LW = H().LW;
    const deep = '#1a2a6a', mid = '#3a4aa8', pale = '#bcd0ff', star = '#ffffff', neb1 = '#c87aff', neb2 = '#5ae0ff';
    // The body's path: coiling up from the ground to the head, swaying.
    const N = 16, pts = [], rr = [];
    for (let i = 0; i < N; i++) {
      const s = i / (N - 1);
      pts.push({ x: Math.sin(s * Math.PI * 2.2 + t * 1.3) * (18 - s * 7) + (s > 0.85 ? (s - 0.85) * 20 : 0), y: -4 - s * 60 + Math.sin(t * 1.3 + s * 4) * 2 });
      rr.push(1.8 + Math.sin(s * Math.PI * 0.9) * 5.6 + s * 1.6);
    }
    const head = pts[N - 1];
    glow(ctx, 0, -36, 40, '#6a7aff', 0.3);
    // Nebula wisps streaming off the spine, behind the body.
    for (let i = 2; i < N - 1; i += 2) { const p = pts[i], a = Math.atan2(pts[i + 1].y - p.y, pts[i + 1].x - p.x) - Math.PI / 2; for (const [col, d] of [[neb1, 9], [neb2, 6]]) { const was = ctx.globalAlpha; ctx.globalAlpha = was * 0.35; shape(ctx, col, () => { ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(p.x + Math.cos(a) * d + Math.sin(t * 2 + i) * 3, p.y + Math.sin(a) * d, p.x + Math.cos(a) * d * 1.6 + Math.sin(t * 2 + i) * 5, p.y + Math.sin(a) * d * 1.4 - 3); ctx.quadraticCurveTo(p.x + Math.cos(a) * d * 0.6, p.y + Math.sin(a) * d * 0.6 - 2, pts[i + 1].x, pts[i + 1].y); }, null); ctx.globalAlpha = was; } }
    // The body: deep blue, lighter down the middle, see-through at the edges.
    chain(ctx, pts, rr, deep, { lineCol: '#0a1030' });
    chain(ctx, pts.map((p) => ({ x: p.x - 0.6, y: p.y })), rr.map((r) => r * 0.55), mid, { line: false, light: false });
    // Its stars, linked by lines of light: a constellation down its body.
    const stars = pts.filter((_, i) => i % 2 === 1 && i < N - 1);
    const was0 = ctx.globalAlpha; ctx.globalAlpha = was0 * (0.6 + 0.3 * Math.sin(t * 2));
    stroke(ctx, pale, LW * 0.7, () => { stars.forEach((p, i) => { if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); });
    ctx.globalAlpha = was0;
    stars.forEach((p, i) => { const tw = 0.7 + 0.3 * Math.sin(t * 4 + i * 1.7); glow(ctx, p.x, p.y, 4 * tw, '#ffffff', 0.8); shape(ctx, star, () => { for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU, r = k % 2 ? 0.5 : 1.9 * tw; ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); } }, null); });
    // Fins of starlight along the spine.
    for (let i = 3; i < N - 2; i += 3) { const p = pts[i]; shape(ctx, rgba(pale, 0.7), () => { ctx.moveTo(p.x - 2, p.y); ctx.lineTo(p.x - 7, p.y - 5); ctx.lineTo(p.x + 1, p.y - 2); }, rgba('#0a1030', 0.6), LW * 0.5); }
    // Two small clawed arms near the front, holding a pearl that is a star.
    const fore = pts[N - 4];
    const pearl = { x: fore.x + Math.sin(t * 1.3) * 2, y: fore.y + 11 };
    glow(ctx, pearl.x, pearl.y, 12 + b.hit * 8, '#ffffff', 0.7);
    for (const sd of [-1, 1]) {
      chain(ctx, [{ x: fore.x + sd * 4, y: fore.y }, { x: fore.x + sd * 8, y: fore.y + 5 }, { x: pearl.x + sd * 3.6, y: pearl.y - 1 }], [1.8, 1.4, 1.1], deep, { lineCol: '#0a1030' });
      for (let k = -1; k <= 1; k++) stroke(ctx, pale, LW * 0.6, () => { ctx.moveTo(pearl.x + sd * 3.6, pearl.y - 1); ctx.lineTo(pearl.x + sd * (2.4 - k * 0.6), pearl.y + 1.6 + k); });
    }
    ell(ctx, pearl.x, pearl.y, 3.2, 3.2, rgrad(ctx, pearl.x, pearl.y, 3.2, '#ffffff', '#bcd0ff'), '#2a3a8a', 0, LW * 0.6);
    // The head: a dragon's, long-snouted, crystal horns like antlers, a nebula mane flowing back,
    // white eyes, a star on its brow, whiskers of light trailing.
    ctx.save(); ctx.translate(head.x, head.y); ctx.rotate(Math.sin(t * 1.3) * 0.12 + (b.hit ? 0.2 : 0));
    for (let i = 0; i < 6; i++) { const was = ctx.globalAlpha; ctx.globalAlpha = was * 0.5; const sd = i % 2 ? 1 : -1, k = Math.floor(i / 2); shape(ctx, i % 3 ? neb1 : neb2, () => { ctx.moveTo(sd * 3, -4 + k * 2); ctx.quadraticCurveTo(sd * (10 + k * 3) + Math.sin(t * 2 + i) * 2, -6 + k * 3, sd * (16 + k * 3) + Math.sin(t * 2 + i) * 3, 2 + k * 4); ctx.quadraticCurveTo(sd * (9 + k * 2), 0 + k * 3, sd * 3, 1 + k * 2); }, null); ctx.globalAlpha = was; }
    for (const sd of [-1, 1]) {
      shape(ctx, vgrad(ctx, -24, -2, '#ffffff', '#9ad8ff'), () => { ctx.moveTo(sd * 2.8, -5); ctx.quadraticCurveTo(sd * 7.4, -14, sd * 5, -24); ctx.lineTo(sd * 7, -23); ctx.quadraticCurveTo(sd * 10, -14, sd * 4.6, -5); }, '#2a5a8a', LW * 0.6);
      shape(ctx, vgrad(ctx, -18, -10, '#ffffff', '#9ad8ff'), () => { ctx.moveTo(sd * 6.4, -14); ctx.lineTo(sd * 13, -18); ctx.lineTo(sd * 7, -11.6); }, '#2a5a8a', LW * 0.5);
      shape(ctx, vgrad(ctx, -22, -16, '#ffffff', '#9ad8ff'), () => { ctx.moveTo(sd * 5.8, -19); ctx.lineTo(sd * 10, -24); ctx.lineTo(sd * 6.6, -17); }, '#2a5a8a', LW * 0.5);
    }
    shape(ctx, vgrad(ctx, -8, 14, mid, deep), () => { ctx.moveTo(-6.4, -5); ctx.quadraticCurveTo(-8, 3, -3.6, 13); ctx.lineTo(3.6, 13); ctx.quadraticCurveTo(8, 3, 6.4, -5); ctx.quadraticCurveTo(0, -9, -6.4, -5); }, '#0a1030');
    for (const sd of [-1, 1]) shape(ctx, shade(mid, 0.2), () => { ctx.moveTo(sd * 6.4, -3); ctx.quadraticCurveTo(sd * 4, -6.4, sd * 1, -4.6); ctx.lineTo(sd * 1.6, -3.4); ctx.quadraticCurveTo(sd * 4, -4.6, sd * 6, -2); }, '#0a1030', LW * 0.5);
    stroke(ctx, rgba(pale, 0.6), LW * 0.6, () => { ctx.moveTo(-2, -3); ctx.lineTo(-1.4, 11); ctx.moveTo(2, -3); ctx.lineTo(1.4, 11); });
    const jaw = b.hit * 3;
    shape(ctx, '#0a1030', () => { ctx.moveTo(-3.2, 11.6); ctx.lineTo(3.2, 11.6); ctx.lineTo(2.2, 13.6 + jaw); ctx.lineTo(-2.2, 13.6 + jaw); });
    for (const sd of [-1, 1]) { ell(ctx, sd * 1.4, 10.4, 0.5, 0.4, '#0a1030', null); shape(ctx, '#ffffff', () => { ctx.moveTo(sd * 2.4, 12); ctx.lineTo(sd * 2, 13.6 + jaw * 0.6); ctx.lineTo(sd * 1.6, 12); }, null); }
    for (const sd of [-1, 1]) { glow(ctx, sd * 3.2, 0.6, 3.6, '#ffffff', 0.9); shape(ctx, '#ffffff', () => { ctx.moveTo(sd * 1.4, 0.6); ctx.quadraticCurveTo(sd * 3.4, -1, sd * 5, 0.2); ctx.quadraticCurveTo(sd * 3.4, 1.6, sd * 1.4, 0.6); }, null); }
    glow(ctx, 0, -4.4, 5, '#ffe27a', 0.8);
    shape(ctx, '#fff6c8', () => { for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU - Math.PI / 2, r = k % 2 ? 0.6 : 1.8; ctx.lineTo(Math.cos(a) * r, -4.4 + Math.sin(a) * r); } }, null);
    for (const sd of [-1, 1]) { const was = ctx.globalAlpha; ctx.globalAlpha = was * 0.75; stroke(ctx, pale, LW * 0.55, () => { ctx.moveTo(sd * 3, 10); ctx.bezierCurveTo(sd * 10, 12, sd * 13 + Math.sin(t * 3 + sd) * 3, 19, sd * 18 + Math.sin(t * 2) * 4, 22); }); ctx.globalAlpha = was; }
    ctx.restore();
  }

  // ------------------------------------------------------------------ The Singularity Seraph
  /**
   * An angel built round a black hole: a sphere of nothing ringed by a blazing accretion disc, six
   * wings of nebula full of stars, a porcelain mask with eyes of white light, a halo of runes, and
   * starlight falling from it. Nothing else in the game looks like it (Sam's ask).
   */
  function seraph(ctx, A) {
    const { shape, ell, stroke, vgrad, rgrad, chain, glow, blow, rgba, lerp } = H();
    const t = A.t, b = blow(A.atk), LW = H().LW;
    const hover = -6 + Math.sin(t * 1.3) * 3, cy = -44 + hover;
    // Starlight falling from it to the ground.
    for (let i = 0; i < 8; i++) { const k = (t * 0.5 + i / 8) % 1; ctx.globalAlpha = 0.8 * (1 - k); ell(ctx, Math.sin(i * 1.9) * 10, cy + 20 + k * 26, 0.7, 1.4 + k, i % 2 ? '#c8a0ff' : '#9af0ff', null); ctx.globalAlpha = 1; }
    // Six wings of nebula, three on each side, slowly beating, full of stars.
    const beat = Math.sin(t * 1.4) * 0.12 + (b.wind ? -b.wind * 0.2 : b.hit * 0.25);
    for (const sd of [-1, 1]) for (let w = 2; w >= 0; w--) {
      const ang = sd * (0.55 + w * 0.5 + beat * (1 + w * 0.4)), len = 46 - w * 8, wid = 12 - w * 2;
      ctx.save(); ctx.translate(sd * 5, cy - 4 + w * 3); ctx.rotate(-Math.PI / 2 + ang);
      const gr = ctx.createLinearGradient(0, 0, len, 0);
      gr.addColorStop(0, 'rgba(40,10,70,0.95)'); gr.addColorStop(0.45, w === 1 ? 'rgba(90,224,255,0.85)' : 'rgba(176,90,255,0.85)'); gr.addColorStop(1, 'rgba(255,140,220,0.2)');
      shape(ctx, gr, () => { ctx.moveTo(0, 0); ctx.bezierCurveTo(len * 0.3, -wid, len * 0.75, -wid * 0.9, len, -wid * 0.2); for (let f = 4; f >= 0; f--) { const x = len * (0.55 + f * 0.1), y = wid * 0.2 + (f % 2) * 2.4; ctx.lineTo(x, y); } ctx.quadraticCurveTo(len * 0.3, wid * 0.6, 0, 0); }, rgba('#0a0418', 0.8), LW * 0.6);
      for (let s = 0; s < 6; s++) { const x = len * (0.2 + ((s * 0.37 + w * 0.13) % 0.75)), y = -wid * 0.5 + ((s * 0.61) % 1) * wid * 0.8, tw = 0.6 + 0.4 * Math.sin(t * 3 + s + w); ell(ctx, x, y, 0.6 * tw + 0.2, 0.6 * tw + 0.2, '#ffffff', null); }
      ctx.restore();
    }
    // A halo of runes behind it, turning.
    ctx.save(); ctx.translate(0, cy - 26);
    glow(ctx, 0, 0, 18, '#ffe27a', 0.35);
    stroke(ctx, '#ffe27a', LW * 1.4, () => { ctx.ellipse(0, 0, 15, 5, 0, 0, TAU); });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + t * 0.8, x = Math.cos(a) * 15, y = Math.sin(a) * 5; stroke(ctx, '#fff6c8', LW * 0.7, () => { ctx.moveTo(x - 1, y - 1.4); ctx.lineTo(x, y + 1.2); ctx.lineTo(x + 1, y - 1.4); }); }
    ctx.restore();
    // The black hole at its heart: a lensed glow, the accretion disc blazing round a sphere of nothing.
    glow(ctx, 0, cy, 34, '#b06aff', 0.45);
    glow(ctx, 0, cy, 22, '#ffd8a0', 0.35);
    const disc = (front) => {
      ctx.save(); ctx.translate(0, cy); ctx.rotate(-0.28);
      for (let k = 0; k < 3; k++) {
        const R = 15 + k * 3.4, a0 = front ? 0 : Math.PI, a1 = front ? Math.PI : TAU;
        const gr = ctx.createLinearGradient(-R, 0, R, 0); gr.addColorStop(0, '#ff7ad8'); gr.addColorStop(0.5, k === 0 ? '#ffffff' : '#ffd27a'); gr.addColorStop(1, '#7af0ff');
        ctx.globalAlpha = 0.85 - k * 0.2; stroke(ctx, gr, LW * (3.2 - k * 0.8), () => { ctx.ellipse(0, 0, R, R * 0.3, 0, a0, a1); });
      }
      ctx.globalAlpha = 0.9;
      for (let i = 0; i < 5; i++) { const a = ((t * 2.2 + i * 1.26) % TAU), on = Math.sin(a) > 0; if (on !== front) continue; ell(ctx, Math.cos(a) * 19, Math.sin(a) * 5.6, 1.2, 0.6, '#ffffff', null); }
      ctx.globalAlpha = 1; ctx.restore();
    };
    disc(false);
    ell(ctx, 0, cy, 10, 10, '#000000', null);
    stroke(ctx, rgba('#ffe8c8', 0.9), LW * 1.2, () => { ctx.arc(0, cy, 10.6, 0, TAU); });
    stroke(ctx, rgba('#c8a0ff', 0.6), LW * 0.8, () => { ctx.arc(0, cy, 12.4, Math.PI * 1.1, Math.PI * 1.9); });
    disc(true);
    // The mask above it: porcelain, eyes of white light, a third eye, cracks of gold.
    const my = cy - 18 + (b.hit ? -1 : 0);
    shape(ctx, vgrad(ctx, my - 9, my + 7, '#ffffff', '#c8c0d8'), () => { ctx.moveTo(0, my - 9); ctx.bezierCurveTo(6, my - 9, 7.4, my - 2, 5, my + 4); ctx.quadraticCurveTo(2, my + 7.6, 0, my + 8); ctx.quadraticCurveTo(-2, my + 7.6, -5, my + 4); ctx.bezierCurveTo(-7.4, my - 2, -6, my - 9, 0, my - 9); }, '#2a2040', LW * 0.7);
    stroke(ctx, '#ffd23a', LW * 0.6, () => { ctx.moveTo(2.4, my - 8.6); ctx.lineTo(1.4, my - 5); ctx.lineTo(2.6, my - 2.6); ctx.moveTo(-4.6, my + 3); ctx.lineTo(-3, my + 5); });
    for (const sd of [-1, 1]) { glow(ctx, sd * 2.6, my - 1, 4, '#ffffff', 0.9); shape(ctx, '#ffffff', () => { ctx.moveTo(sd * 0.8, my - 1); ctx.lineTo(sd * 4.4, my - 1.8); ctx.lineTo(sd * 4, my - 0.4); }, null); }
    glow(ctx, 0, my - 5.6, 3, '#b06aff', 0.9); ell(ctx, 0, my - 5.6, 0.9, 1.3, '#e8c8ff', null);
    // A ring of light bent round it all (the lensing), now and then.
    const k2 = (t * 0.35) % 1; ctx.globalAlpha = 0.5 * Math.sin(k2 * Math.PI); stroke(ctx, '#e8d8ff', LW * 0.6, () => { ctx.ellipse(0, cy, 26 + k2 * 18, 26 + k2 * 18, 0, 0, TAU); }); ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ their glows (behind, then in front)
  function sunAura(ctx, t, front) { const { glow } = H(); if (!front) { glow(ctx, 0, -40, 54, '#ffd23a', 0.42); glow(ctx, 0, -40, 30, '#ffffff', 0.3); } }
  function skyAura(ctx, t, front) {
    const { glow, ell } = H();
    if (!front) { glow(ctx, 0, -36, 54, '#3a4aff', 0.4); glow(ctx, 0, -36, 30, '#c8d8ff', 0.25); return; }
    for (let i = 0; i < 6; i++) { const a = t * 0.6 + (i / 6) * TAU; ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 3 + i); ell(ctx, Math.cos(a) * 32, -36 + Math.sin(a) * 26, 0.9, 0.9, '#ffffff', null); ctx.globalAlpha = 1; }
  }
  function voidAura(ctx, t, front) {
    const { glow, ell } = H();
    if (!front) { glow(ctx, 0, -42, 58, '#14002a', 0.85); glow(ctx, 0, -42, 44, '#b06aff', 0.35); return; }
    for (let i = 0; i < 10; i++) { const a = -t * 0.4 + (i / 10) * TAU, r = 30 + (i % 3) * 6; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4 + i); ell(ctx, Math.cos(a) * r, -42 + Math.sin(a) * r * 0.8, 0.8, 0.8, i % 2 ? '#ffffff' : '#e0c8ff', null); ctx.globalAlpha = 1; }
  }
  if (typeof LIMITED !== 'undefined' && LIMITED.register) {
    LIMITED.register('zenith_lion', lion, sunAura);
    LIMITED.register('astraea_serpent', serpent, skyAura);
    LIMITED.register('singularity_seraph', seraph, voidAura);
  }
  const svg = (id) => (typeof LIMITED !== 'undefined' ? LIMITED.svg(id) : '');

  // ------------------------------------------------------------------ the Beastopedia's Starborn section
  function beastopedia(grid) {
    const head = document.createElement('div');
    head.className = 'beastopedia-section-head starborn-section-head';
    const got = ORDER.filter(won).length;
    head.innerHTML = `<div><span class="starborn-dot"></span><span>Starborn Beasts</span></div><span class="comet-count">${got} / ${ORDER.length}</span>`;
    head.dataset.pediaTail = 'starborn';
    grid.appendChild(head);
    const sub = document.createElement('div');
    sub.className = 'beastopedia-grid';
    sub.dataset.pediaTail = 'starborn';
    ORDER.forEach((id, i) => {
      const B = BEASTS[id], has = won(id), cosmic = B.rarity === 'COSMIC';
      const card = document.createElement('div');
      card.className = `beastopedia-card limited-card starborn-card ${has ? '' : 'locked limited-shadow'}`;
      card.dataset.id = id;
      // (Numbered like every other beast, the rarity on the right in the same small capitals; Cosmic shines.)
      const rar = typeof RARITIES !== 'undefined' && RARITIES[B.rarity] ? RARITIES[B.rarity].name : B.rarity;
      card.innerHTML = `${has && typeof ELEMENT_ICON !== 'undefined' && ELEMENT_ICON[B.element] ? `<span class="pedia-elem" title="${ELEMENTS[B.element].name}">${ELEMENT_ICON[B.element]}</span>` : ''}<div class="beastopedia-card-num"><span>#${String(i + 1).padStart(2, '0')}</span><span class="beastopedia-card-rarity rarity-${B.rarity.toLowerCase()}" style="font-weight:bold; font-size:8px; text-transform:uppercase;">${cosmic ? `<span class="rarity-shine cosmic-shine">${rar}</span>` : rar}</span></div>
        <div class="beastopedia-card-icon">${svg(id)}</div>
        <div class="beastopedia-card-name" style="font-size:9px;margin-top:4px;text-align:center;">${has ? B.name : 'Not yet won'}</div>
        ${has ? '' : `<div class="limited-how">${B.how}</div>`}`;
      sub.appendChild(card);
    });
    grid.appendChild(sub);
  }

  return { BEASTS, ORDER, won, grant, svg, beastopedia };
})();
if (typeof window !== 'undefined') window.STARBORN = STARBORN;
