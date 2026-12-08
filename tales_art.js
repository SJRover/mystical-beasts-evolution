/**
 * Merge Beasts 1.7: the seven beasts of Challenge Dojo 1's rewards, from medieval English tales (tales.js
 * has their numbers and moves), drawn in three dimensions on rig3d.js like Elyrion and the dojo's
 * enemies (Sam, 8 Dec: "always the 3d movement"), and the Wild Huntsman's spectral hounds.
 *
 * Each is drawn about 40 high with its feet at (0, 0) and scaled up two and a half times, so it stands
 * about 100 high as the giants' drawings do (giants_art.js draw() sizes it from there). Like Elyrion it
 * rests in a three-quarter view towards the side its enemy is on, looks about when it stands, and turns
 * to face you for its greatest moves. A.move is the key of the move under way ('light', 'heavy',
 * 'third'), A.ph its wind-up ('wind') or follow-through ('rec') and A.k how far through; A.lift how high
 * a pounce has carried it; A.headless whether the Green Knight has picked up his head.
 */
const TALES_ART = (() => {
  if (typeof GIANT_ART === 'undefined' || typeof RIG3D === 'undefined' || typeof DOJO_ART === 'undefined' || !DOJO_ART) return null;
  const { cam, frame, scene, stride, reach, tone, rgba, add, mix, v3, TAU, clamp, lerp, ease } = RIG3D;
  const { eye3, claw, feather3 } = DOJO_ART;
  const glow = MUTANT_ART.H.glow;
  const act = (A, key) => GIANT_ART.act(A, key);
  const SCALE = 2.5, LW = 0.5, INK = '#16121e';

  // ------------------------------------------------------------------ shared
  /**
   * Which way it faces, eased round (as Elyrion's): three-quarters towards the side its enemy is on,
   * looking about a little when it stands, turned to face you by faceK (0 to 1).
   */
  function facing(A, faceK = 0, rest = 0.5) {
    const M = A.mem;
    let right = !(A.aim && A.aim.x < -0.5);
    if (M) { if (A.aim && Math.abs(A.aim.x) > 0.5) M.right = A.aim.x > 0; right = M.right !== false; }
    const base = right ? rest : Math.PI - rest, dir = right ? 1 : -1;
    const moving = A.moving ? 1 : 0;
    const look = (1 - moving) * clamp(0.18 + 0.2 * Math.sin(A.t * 0.37) + 0.1 * Math.sin(A.t * 0.91 + 1.3), 0, 1);
    const target = lerp(base, Math.PI / 2, clamp(Math.max(faceK, look), 0, 1));
    if (!M) return { yaw: target + dir * 0.12, dir };
    if (M.yaw == null || M.t == null || Math.abs(A.t - M.t) > 1) M.yaw = target;
    else M.yaw += (target - M.yaw) * (1 - Math.exp(-clamp(A.t - M.t, 0, 0.1) * 7));
    M.t = A.t;
    return { yaw: M.yaw, dir };
  }
  /** Its camera and an empty scene, and its shadow on the ground (len long, wid wide). */
  function start(ctx, A, yaw, len, wid, shade = 0.32) {
    const V = cam(yaw, { phi: 0.3 });
    ctx.globalAlpha = shade * (1 - clamp((A.lift || 0) / 40, 0, 0.6)); ctx.fillStyle = '#0a0a18';
    ctx.beginPath(); ctx.ellipse(0, 0, Math.hypot(len * Math.cos(yaw), wid * Math.sin(yaw)) + 2, 3.2, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    return { V, S: scene(ctx, V, { lw: LW, line: INK }) };
  }
  /** An arm (or leg) from a to its end e, two bones of l1 and l2, bending towards bend, then a hand ball. */
  function arm(S, a, e, l1, l2, bend, rs, col, bias = 0) {
    const m = reach(a, e, l1, l2, bend);
    S.limb([a, m, e], rs, col, { bias });
    return m;
  }
  /** A tuft of fur or hair: a thin tapering lock from a, d long and drooping. */
  function lock(S, a, d, w, col, bias = 0, alpha = 1) {
    const b = add(a, d, 0.55), c = add(add(a, d), v3(0, Math.hypot(d.x, d.z) * 0.15, 0));
    S.limb([a, b, c], [w, w * 0.7, 0.15], col, { lw: 0.6, bias, alpha, shine: 0.3 });
  }
  /**
   * A face on the front of a head, for the ones that look like people (Sam, 8 Dec: their faces and eyes
   * did not look good). hf is the head's frame and r = [ahead, down, side] its half-sizes as drawn. Each
   * feature sits on the head's own surface, so it turns and narrows with the head: almond eyes with a lid
   * line, an iris, a pupil and a glint (or eyes that shine, o.glow); brows, which o.angry tilts down to
   * the nose; a nose that is part of the head, so it stands out in profile; and a mouth (o.mouth: 'line',
   * 'grim', 'smile', or a number from 0 to 1 for how far open, as in a song or a shout).
   * o: skin, eye (the iris), white, glow, halo (a soft glow round natural eyes), lid, lash, brow, browW,
   * angry, eyeY, eyeS, eyeW, eyeH, nose (its size, or false), noseSkin (the skin group, or null), lips,
   * cheek, bias.
   */
  function face3(S, hf, r, o = {}) {
    const [rx, ry, rz] = r;
    const fr = (v, s) => Math.sqrt(Math.max(0.04, 1 - v * v - s * s));
    const on = (v, s, out = 1) => hf(rx * fr(v, s) * out, ry * v, rz * s);
    const nrm = (v, s) => hf.dir(fr(v, s) / rx, v / ry, s / rz);
    const skin = o.skin || '#d8a888', bias = o.bias != null ? o.bias : 0.4;
    if (o.nose !== false) {
      const nk = o.nose || 1, pts = [on(-0.14, 0, 0.99), on(0.17, 0, 1.06 + 0.07 * nk), on(0.27, 0, 1)];
      const rs = [0.08 * rz * nk, 0.15 * rz * nk, 0.08 * rz * nk];
      if (o.noseSkin === null) S.limb(pts, rs, skin, { bias: bias + 0.2, lw: 0.6 });
      else S.limb(pts, rs, skin, { skin: o.noseSkin || 'head' });
    }
    const vE = o.eyeY != null ? o.eyeY : -0.08, sE = o.eyeS || 0.36, ew = o.eyeW || 0.19, eh = o.eyeH || 0.14, ang = o.angry || 0;
    const dark = tone(skin, -0.5);
    S.draw(on(vE, 0), (c) => {
      const lw = S.LW;
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (const sd of [-1, 1]) {
        const vis = S.faces(nrm(vE, sd * sE));
        if (vis < 0.05) continue;
        const ci = S.at(on(vE + 0.02, sd * (sE - ew))), co = S.at(on(vE - 0.01 - ang * 0.02, sd * (sE + ew)));
        const cm = S.at(on(vE, sd * sE)), up = S.at(on(vE - eh * 2.1, sd * (sE + ew * 0.12))), dn = S.at(on(vE + eh * 1.5, sd * (sE - ew * 0.05)));
        const path = () => { c.beginPath(); c.moveTo(ci.x, ci.y); c.quadraticCurveTo(up.x, up.y, co.x, co.y); c.quadraticCurveTo(dn.x, dn.y, ci.x, ci.y); c.closePath(); };
        const ih = Math.hypot(up.x - cm.x, up.y - cm.y) * 0.52, iw = Math.min(ih, Math.hypot(co.x - ci.x, co.y - ci.y) * 0.3), rot = Math.atan2(co.y - ci.y, co.x - ci.x);
        if (o.glow) glow(c, cm.x, cm.y, ih * 5, o.eye, 0.55 * vis);
        else if (o.halo) glow(c, cm.x, cm.y, ih * 4, o.eye, 0.35 * vis);
        path(); c.fillStyle = o.glow ? o.eye : o.white || '#f4eee6'; c.fill();
        c.save(); path(); c.clip();
        if (o.glow) { c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(cm.x, cm.y, iw * 0.55, ih * 0.6, rot, 0, TAU); c.fill(); }
        else {
          c.fillStyle = o.eye || '#5a3a24'; c.beginPath(); c.ellipse(cm.x, cm.y, iw, ih, rot, 0, TAU); c.fill();
          c.fillStyle = '#120a10'; c.beginPath(); c.ellipse(cm.x, cm.y, iw * 0.45, ih * 0.45, rot, 0, TAU); c.fill();
          c.strokeStyle = 'rgba(20,10,20,0.22)'; c.lineWidth = ih * 0.5; c.beginPath(); c.moveTo(ci.x, ci.y); c.quadraticCurveTo(up.x, up.y, co.x, co.y); c.stroke();
        }
        c.restore();
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(cm.x - iw * 0.35, cm.y - ih * 0.35, Math.max(0.25, ih * 0.28), 0, TAU); c.fill();
        // (The upper lid, heavier, with a flick at the outer corner for lashes; the lower lid, light.)
        c.strokeStyle = o.lid || INK; c.lineWidth = lw * 0.7;
        c.beginPath(); c.moveTo(ci.x, ci.y); c.quadraticCurveTo(up.x, up.y, co.x, co.y);
        if (o.lash) c.lineTo(co.x + (co.x - cm.x) * 0.3, co.y - ih * 0.7);
        c.stroke();
        c.lineWidth = lw * 0.25; c.globalAlpha = 0.6; c.beginPath(); c.moveTo(ci.x, ci.y); c.quadraticCurveTo(dn.x, dn.y, co.x, co.y); c.stroke(); c.globalAlpha = 1;
        // (The brow.)
        const b1 = S.at(on(vE - 0.2 + ang * 0.12, sd * (sE - ew * 1.2))), bm = S.at(on(vE - 0.27 + ang * 0.03, sd * sE)), b2 = S.at(on(vE - 0.23 - ang * 0.03, sd * (sE + ew * 1.25)));
        c.strokeStyle = o.brow || dark; c.lineWidth = lw * (o.browW || 1);
        c.beginPath(); c.moveTo(b1.x, b1.y); c.quadraticCurveTo(bm.x * 2 - (b1.x + b2.x) / 2, bm.y * 2 - (b1.y + b2.y) / 2, b2.x, b2.y); c.stroke();
        if (o.cheek) { const q = S.at(on(0.28, sd * 0.5)); glow(c, q.x, q.y, ih * 3.2, o.cheek, 0.35 * vis); }
      }
    }, { bias });
    if (o.nose !== false) S.draw(on(0.24, 0, 1.08), (c) => {
      if (S.faces(nrm(0.2, 0)) < 0.1) return;
      const nk = o.nose || 1, t = S.at(on(0.2, 0, 1.06 + 0.07 * nk)), l = S.at(on(0.29, -0.08 * nk)), r2 = S.at(on(0.29, 0.08 * nk)), br = S.at(on(-0.1, 0.05));
      c.lineCap = 'round'; c.strokeStyle = tone(skin, -0.38); c.lineWidth = S.LW * 0.45;
      c.beginPath(); c.moveTo(l.x, l.y); c.quadraticCurveTo(t.x, t.y + (r2.y - t.y) * 1.4, r2.x, r2.y); c.stroke();
      c.globalAlpha = 0.5; c.beginPath(); c.moveTo(br.x, br.y); c.quadraticCurveTo(r2.x, (br.y + r2.y) / 2, r2.x, r2.y); c.stroke(); c.globalAlpha = 1;
    }, { bias: bias + 0.3 });
    const m = o.mouth;
    if (m == null || m === false) return;
    const vM = o.mouthY || 0.5, mw = o.mouthW || 0.21;
    S.draw(on(vM, 0), (c) => {
      if (S.faces(nrm(vM, 0)) < 0.06) return;
      const a = S.at(on(vM, -mw)), b = S.at(on(vM, mw)), lw = S.LW;
      c.lineCap = 'round'; c.lineJoin = 'round';
      if (typeof m === 'number' && m > 0.05) {
        const hi = S.at(on(vM - 0.05, 0)), lo = S.at(on(vM + 0.06 + 0.24 * m, 0));
        c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo(hi.x * 2 - (a.x + b.x) / 2, hi.y * 2 - (a.y + b.y) / 2, b.x, b.y); c.quadraticCurveTo(lo.x * 2 - (a.x + b.x) / 2, lo.y * 2 - (a.y + b.y) / 2, a.x, a.y);
        c.fillStyle = '#3a141e'; c.fill(); c.strokeStyle = o.lips || tone(skin, -0.4); c.lineWidth = lw * 0.6; c.stroke();
        return;
      }
      const sag = m === 'smile' ? 0.07 : m === 'grim' ? -0.05 : 0, mid = S.at(on(vM + sag, 0));
      c.strokeStyle = o.lips || tone(skin, -0.5); c.lineWidth = lw * (o.lips ? 0.8 : 0.55);
      c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo(mid.x * 2 - (a.x + b.x) / 2, mid.y * 2 - (a.y + b.y) / 2, b.x, b.y); c.stroke();
    }, { bias: bias - 0.1 });
  }
  /**
   * A beard on the same head (hf, r as for face3): one solid mass on the chin tapering to a point, len
   * long (0 a short one, 1 down to the chest), sideburns up to the ears, a moustache from under the nose
   * and fine strands drawn down it. o: len, wide, sway, moustache (false for none), bias.
   */
  function beard3(S, hf, r, col, o = {}) {
    const [rx, ry, rz] = r, len = o.len != null ? o.len : 0.6, wide = o.wide || 1, sw = o.sway || 0, bias = o.bias != null ? o.bias : 0.3;
    const dk = tone(col, -0.3);
    S.ball(hf(rx * 0.5, ry * 0.86, 0), [rx * 0.52, ry * 0.36, rz * 0.7 * wide], col, { bias, shine: 0.3 }, hf);
    const tip = hf(rx * 0.55 + sw * 0.4, ry * (1.15 + len * 0.9), sw);
    S.limb([hf(rx * 0.5, ry * 0.95, 0), hf(rx * 0.62, ry * (1.05 + len * 0.45), sw * 0.5), tip], [rz * 0.62 * wide, rz * 0.42 * wide, rz * 0.06], col, { bias: bias + 0.05, shine: 0.3 });
    for (const sd of [-1, 1]) S.limb([hf(rx * 0.05, -ry * 0.15, sd * rz * 0.97), hf(rx * 0.35, ry * 0.45, sd * rz * 0.88), hf(rx * 0.5, ry * 0.8, sd * rz * 0.55)], [rz * 0.16, rz * 0.24, rz * 0.3], col, { bias: bias - 0.15, shine: 0.3 });
    if (o.moustache !== false) for (const sd of [-1, 1]) S.limb([hf(rx * 0.99, ry * 0.32, sd * rz * 0.04), hf(rx * 0.88, ry * 0.43, sd * rz * 0.3), hf(rx * 0.7, ry * 0.62, sd * rz * 0.44)], [rz * 0.09, rz * 0.12, rz * 0.04], col, { bias: bias + 0.7, lw: 0.5, shine: 0.35 });
    S.draw(hf(rx * 0.75, ry * 1, 0), (c) => {
      c.strokeStyle = dk; c.lineWidth = S.LW * 0.4; c.lineCap = 'round'; c.globalAlpha = 0.7;
      for (let k = -2; k <= 2; k++) {
        const a = S.at(hf(rx * 0.85, ry * 0.75, k * rz * 0.16 * wide)), m = S.at(hf(rx * 0.8, ry * (1 + len * 0.35), k * rz * 0.12 * wide + sw * 0.4)), b = S.at(hf(rx * 0.62, ry * (1.05 + len * 0.7), k * rz * 0.05 + sw * 0.7));
        c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo(m.x, m.y, b.x, b.y); c.stroke();
      }
      c.globalAlpha = 1;
    }, { bias: bias + 0.4 });
  }
  /** Rings of sound going out from p (a howl, a song, a horn): k 0 to 1 through it. */
  function rings(S, p, k, col, n = 3, size = 10, bias = 4) {
    S.draw(p, (c, q) => {
      for (let i = 0; i < n; i++) {
        const f = (k * 1.6 + i / n) % 1;
        c.globalAlpha = (1 - f) * 0.7; c.strokeStyle = col; c.lineWidth = LW * 2.2;
        c.beginPath(); c.arc(q.x, q.y, 2 + f * size, -0.9, 0.9); c.stroke();
        c.beginPath(); c.arc(q.x, q.y, 2 + f * size, Math.PI - 0.9, Math.PI + 0.9); c.stroke();
      }
      c.globalAlpha = 1;
    }, { bias });
  }

  // ------------------------------------------------------------------ Black Shuck
  /**
   * The great black hound: long-legged and rough-coated, the tips of its fur smouldering like embers,
   * one huge burning eye in the middle of its brow, a broken chain round its neck and a tail that trails
   * away into smoke. It runs low and fast; it crouches to spring over the front line onto the ones at
   * the back, and lifts its head to howl. (ghost: one of the Wild Huntsman's hounds, pale and see-through
   * with two cold eyes.)
   */
  function hound(ctx, A, ghost = false) {
    const L = act(A, 'light'), J = act(A, 'third'), H = act(A, 'heavy');
    const howl = Math.max(H.w, H.s);
    const { yaw } = facing(A, howl * 0.5, 0.45);
    const { S } = start(ctx, A, yaw, 20, 7, ghost ? 0.15 : 0.32);
    const fur = ghost ? '#9ad8ff' : '#1a161f', furL = ghost ? '#d8f4ff' : '#2e2938', ember = ghost ? '#e8fbff' : '#ff6a2a', eye = ghost ? '#bff4ff' : '#ff3a14';
    const alpha = ghost ? 0.62 : 1;
    const g = (A.walk || 0) * 1.15, run = A.moving && !J.on ? 1 : 0;
    const lift = (A.lift || 0) / SCALE;
    // (Springing: it crouches low as it winds up, then stretches out in the air.)
    const crouch = J.wind ? J.w : 0, air = J.rec ? 1 - ease(J.k) : lift > 1 ? 1 : 0;
    const bound = run ? Math.sin(g * TAU * 2) * 1.2 : Math.sin(A.t * 2) * 0.3;
    const y0 = -15 - bound + crouch * 4 - lift;
    const pitch = (run ? Math.sin(g * TAU) * 0.06 : 0) + crouch * 0.12 - air * 0.1 - howl * 0.08;
    const bf = frame({ x: 0, y: y0, pitch });
    // Legs: long and lean, a rotary gallop when it runs; tucked back and stretched in the air.
    const legs = [[9, 1, 0], [9, -1, 0.12], [-9, 1, 0.5], [-9, -1, 0.62]];
    for (const [x, sd, ph] of legs) {
      const front = x > 0, root = bf(x, 2, sd * 3.6);
      const st = stride(g + ph);
      let foot = v3(x * 0.95 + (run ? st.ahead * 7 : 0) + L.s * (front ? 3 : 0), (run ? -st.lift * 4 : 0), sd * 4);
      if (crouch) foot = v3(x + (front ? 3 : -2) * crouch, 0, sd * 4.4);
      if (air > 0.05) foot = mix(foot, add(root, v3(front ? 9 : -9, 7, sd * 0.4)), air);
      foot.y = Math.min(foot.y, 0) - (air > 0.05 ? 0 : 0);
      const midA = front ? 6.5 : 7, midB = front ? 7 : 6.5;
      const knee = reach(root, add(foot, v3(0, -3.2, 0)), midA, midB, v3(front ? -1 : 1, 0.2, 0));
      const hock = add(foot, v3(front ? -0.6 : -1.6, -3.2, 0));
      S.limb([root, knee, hock, foot], [3.2, 2, 1.6, 1.3], sd > 0 ? fur : tone(fur, -0.2), { bias: sd * 0.8, alpha });
      S.ball(add(foot, v3(1.2, -0.6, 0)), [2, 1, 1.4], tone(fur, -0.1), { bias: sd * 0.8 + 0.2, alpha });
      if (!ghost && foot.y > -1) S.draw(foot, (c, q) => glow(c, q.x, q.y, 5, '#5a4a6a', 0.35), { bias: -4 });
    }
    // Body: a deep chest, a tucked waist, strong hips; one skin so no seam shows.
    S.ball(bf(7, 0, 0), [8, 7.4, 6], fur, { skin: 'body', shine: 0.2, alpha }, bf);
    S.ball(bf(0, -0.5, 0), [8, 5.6, 5], fur, { skin: 'body', shine: 0.2, alpha }, bf);
    S.ball(bf(-8, -0.4, 0), [6.6, 6, 5.4], fur, { skin: 'body', shine: 0.2, alpha }, bf);
    // (Its rough coat: shaggy locks down the neck and back, the near ones' tips glowing like embers.)
    for (let i = 0; i < 12; i++) {
      const x = lerp(12, -12, i / 11), sd = i % 2 ? 1 : -1;
      const a = bf(x, -5.6 + Math.abs(x - 6) * 0.06, sd * 2);
      lock(S, a, bf.dir(-4 - (run ? 2 : 0), 2.4, sd * 3.2), 1.5, i % 3 ? fur : furL, 0.6, alpha);
      if (!ghost && i % 2) S.draw(add(a, bf.dir(-4, 3, sd * 3.4)), (c, q) => { const f = 0.5 + 0.5 * Math.sin(A.t * 5 + i * 1.7); glow(c, q.x, q.y, 2.6, ember, 0.5 * f); c.fillStyle = ember; c.globalAlpha *= 0.5 + f * 0.5; c.beginPath(); c.arc(q.x, q.y, 0.45, 0, TAU); c.fill(); c.globalAlpha = 1; }, { bias: 1 });
    }
    // Tail: rough at the root, then smoke.
    const tw = Math.sin(A.t * 3) * 0.8 + (run ? Math.sin(g * TAU * 2) * 1.5 : 0);
    const t0 = bf(-13, -2, 0), t1 = add(t0, v3(-6, -2 + air * 2, tw)), t2 = add(t1, v3(-6, 1 - air * 2, tw * 1.6)), t3 = add(t2, v3(-5, 3, tw * 2));
    S.limb([t0, t1, t2, t3], [2.4, 2, 1.3, 0.4], fur, { alpha, bias: -0.5 });
    for (let i = 0; i < 4; i++) {
      const k = (A.t * 0.8 + i / 4) % 1, p = add(t3, v3(-k * 8, -k * 6, Math.sin(i * 2.1) * 2));
      S.draw(p, (c, q) => glow(c, q.x, q.y, 3 + k * 5, ghost ? '#bfefff' : '#3a3444', (1 - k) * 0.7), { bias: -2 });
    }
    // Neck and head: the neck reaching out, the head low as it runs, thrown up to howl, darting to bite.
    const neckPitch = howl * 0.9 - L.w * 0.1 + L.s * 0.2 - crouch * 0.2;
    const nf = frame({ x: 12.5, y: -3, pitch: 0.45 + neckPitch }, bf);
    const n0 = nf(0, 0, 0), n1 = nf(5.5 + L.s * 2, 0, 0);
    S.limb([n0, n1], [4.4, 3.4], fur, { skin: 'body', alpha });
    // (The broken chain round its neck.)
    if (!ghost) {
      const link = (p, ang, flat, bias) => S.draw(p, (c, q) => {
        c.lineCap = 'round';
        if (flat) { c.strokeStyle = '#2a2622'; c.lineWidth = LW * 1.5; c.beginPath(); c.ellipse(q.x, q.y, 0.95, 0.55, ang, 0, TAU); c.stroke(); c.strokeStyle = '#8a8478'; c.lineWidth = LW * 0.8; c.stroke(); }
        else { const dx = Math.cos(ang) * 0.9, dy = Math.sin(ang) * 0.9; c.strokeStyle = '#2a2622'; c.lineWidth = LW * 1.6; c.beginPath(); c.moveTo(q.x - dx, q.y - dy); c.lineTo(q.x + dx, q.y + dy); c.stroke(); c.strokeStyle = '#a8a090'; c.lineWidth = LW * 0.7; c.stroke(); }
      }, { bias });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU, p = nf(2.5, Math.cos(a) * 4.3, Math.sin(a) * 4.5), q1 = S.at(p), q2 = S.at(nf(2.5, Math.cos(a + 0.3) * 4.3, Math.sin(a + 0.3) * 4.5));
        link(p, Math.atan2(q2.y - q1.y, q2.x - q1.x), i % 2 === 0, Math.sin(a) * 2 + 0.3);
      }
      // (The broken end, hanging and swinging.)
      for (let k = 1; k <= 3; k++) link(nf(2.8 + k * 0.2, 4.3 + k * 1.3, Math.sin(A.t * 3 + k * 0.6) * k * 0.25), Math.PI / 2, k % 2 === 1, 0.6);
    }
    const hf = frame({ x: 6.5, y: 0, pitch: -0.45 - neckPitch * 0.6 + L.s * 0.2 }, nf);
    S.ball(hf(0, 0, 0), [4.4, 3.8, 3.6], fur, { skin: 'body', alpha }, hf);
    S.ball(hf(4.4, 1, 0), [3.8, 1.9, 2], fur, { skin: 'body', alpha }, hf);
    const open = Math.max(howl * 0.9, L.w * 0.7, L.s * 0.4);
    const jf = frame({ x: 1.4, y: 2.2, pitch: -open * 0.7 }, hf);
    S.ball(jf(3.6, 0.4, 0), [3.6, 1, 1.7], tone(fur, -0.1), { alpha }, jf);
    if (open > 0.1) {
      S.ball(hf(3.6, 2, 0), [2.6, 0.6 + open * 1.4, 1.5], ghost ? '#5a8ab0' : '#5a0a10', { flat: true, lw: 0.5, alpha }, hf);
      for (const sd of [-1, 1]) for (const k of [0, 1]) claw(S, hf(5.6 - k * 1.6, 2.2, sd * 1.1), hf.dir(0, -1, 0), 1.2, 0.35, '#f0e6d0', { hook: 0, bias: 1.5 });
      if (!ghost && howl > 0.2) S.draw(hf(6, 2, 0), (c, q) => glow(c, q.x, q.y, 8 * howl, '#ff8a3a', 0.4 * howl), { bias: 3 });
    }
    // Ears: tall, swept back as it runs.
    for (const sd of [-1, 1]) {
      const e0 = hf(-1.5, -2.6, sd * 1.8);
      S.poly([e0, hf(-3.4 - run * 1.5, -6.6 + run * 1.4, sd * 2.4), hf(-0.2, -3.2, sd * 2.6)], tone(fur, 0.05), { alpha, bias: sd * 0.4 });
    }
    // The eye: one, huge, in the middle of its brow (ghosts have two small cold ones).
    if (ghost) for (const sd of [-1, 1]) eye3(S, hf(2.4, -1.4, sd * 2), hf.dir(1, -0.1, sd * 0.45), 0.8, eye, { glowK: 3, bias: 1.6 });
    else {
      eye3(S, hf(2.6, -1.8, 0), hf.dir(1, -0.2, 0), 1.6, eye, { glowK: 4, slit: true, bias: 1.8 });
      S.draw(hf(2.6, -1.8, 0), (c, q) => glow(c, q.x, q.y, 7 + Math.sin(A.t * 6) * 1, '#ff5a1a', 0.35), { bias: 1.7 });
    }
    S.draw(hf(7.8, 0.6, 0), (c, q) => { c.fillStyle = '#0a0810'; c.beginPath(); c.ellipse(q.x, q.y, 0.9, 0.6, 0, 0, TAU); c.fill(); }, { bias: 1.2 });
    if (howl > 0.15) rings(S, hf(9, 0, 0), A.t, ghost ? '#dff8ff' : '#ffb08a', 3, 12, 4);
    S.render();
  }

  // ------------------------------------------------------------------ the Woodwose
  /**
   * The wild man of the woods: tall and broad and covered from head to foot in long shaggy hair, moss
   * and ivy caught in it, a face like old bark with a wild beard, green eyes glowing, and a crown of
   * twigs and leaves. He carries a great knotted oak club; he swings it from the shoulder, and for his
   * heavy blow brings it down two-handed so roots burst up from the ground.
   */
  function woodwose(ctx, A) {
    const L = act(A, 'light'), X = act(A, 'heavy');
    const slam = Math.max(X.w, X.s);
    const { yaw } = facing(A, X.w * 0.4);
    const { S } = start(ctx, A, yaw, 10, 8);
    const hair = '#5a4a30', hairL = '#7a6440', hairG = '#4a5a2a', bark = '#8a6a48', moss = '#6a9a3a', wood = '#6a4a2a';
    const g = (A.walk || 0) * 0.75, walk = A.moving && !L.on && !X.on ? 1 : 0;
    const bob = walk ? Math.abs(Math.sin(g * TAU)) * 1 : Math.sin(A.t * 1.6) * 0.35;
    const lean = 0.12 + X.w * -0.25 + X.s * 0.35;
    for (const sd of [-1, 1]) {
      const st = stride(g + (sd > 0 ? 0 : 0.5));
      const hip = v3(0, -18 - bob, sd * 4.4), foot = v3(walk ? st.ahead * 5 : sd * 0.5, walk ? -st.lift * 3 : 0, sd * 5.2);
      arm(S, hip, add(foot, v3(0, -1.6, 0)), 9, 8.6, v3(1, 0, sd * 0.15), [4, 3.3, 2.6], sd > 0 ? hair : tone(hair, -0.15), sd * 0.6);
      S.ball(add(foot, v3(1.6, -1, 0)), [3.6, 1.5, 2.4], bark, { bias: sd * 0.6 + 0.2 });
      for (let k = -1; k <= 1; k++) claw(S, add(foot, v3(4.6, -0.6, k * 1.3)), v3(1, 0.2, k * 0.2), 1.6, 0.5, '#3a2a1a', { bias: sd * 0.6 + 0.4 });
    }
    const bf = frame({ y: -30 - bob, pitch: -lean });
    S.ball(bf(0, 0, 0), [8, 11, 8.6], hair, { skin: 'body', shine: 0.15 }, bf);
    S.ball(bf(0.6, -8.5, 0), [7.4, 5.4, 10], hair, { skin: 'body', shine: 0.15 }, bf);
    // (Long locks all over him, some mossy, ivy wound through.)
    const sway = walk ? Math.sin(g * TAU) : Math.sin(A.t * 1.2) * 0.5;
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU, ca = Math.cos(a), sa = Math.sin(a), h = -10 + (i % 4) * 5;
      const root = bf(ca * 7.6, h, sa * 8.4);
      lock(S, root, v3(ca * 1.5 - 1, 7 + (i % 3), sa * 1.5 + sway * 0.6), 1.8, i % 5 === 0 ? hairG : i % 2 ? hair : hairL, 0.5 + Math.max(0, ca) * 1.5);
      if (i % 4 === 1) S.ball(add(root, v3(ca * 0.8, 2, sa * 0.8)), [1.3, 1, 1.3], moss, { bias: 0.8 + Math.max(0, ca) * 1.5, lw: 0.6 });
    }
    // (Ivy round his chest.)
    for (let i = 0; i < 9; i++) {
      const a = -1.2 + i * 0.3, p = bf(Math.cos(a) * 8.6, -3 + i * 1.1, Math.sin(a) * 8.8);
      S.draw(p, (c, q) => { c.fillStyle = i % 2 ? '#4a8a2a' : '#6aaa3a'; c.beginPath(); c.ellipse(q.x, q.y, 1.4, 0.8, a, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = LW * 0.6; c.stroke(); }, { bias: 2.5 });
    }
    // Head: bark-brown face in the hair, glowing green eyes, a wild beard and the crown of twigs.
    const hf = frame({ x: 2, y: -15.5, pitch: lean * 0.5 + X.s * 0.2 }, bf);
    S.ball(hf(0, 0, 0), [5.2, 5.6, 5.2], hair, { skin: 'body' }, hf);
    const ff = frame({ x: 3.6, y: 0.4 }, hf), wface = '#b08660';
    S.ball(ff(0, 0, 0), [2.4, 3.6, 3.3], wface, { skin: 'face', skinBias: 0.6 }, ff);
    face3(S, ff, [2.4, 3.6, 3.3], { skin: wface, eye: '#5aa83a', halo: true, angry: 0.55, brow: hair, browW: 1.7, eyeY: -0.2, eyeS: 0.4, eyeW: 0.2, eyeH: 0.13, nose: 1.5, noseSkin: 'face', mouth: X.on ? X.w : 'grim', mouthY: 0.42, mouthW: 0.24, bias: 0.8 });
    beard3(S, ff, [2.4, 3.6, 3.3], hairL, { len: 1.2, wide: 1.25, sway: sway * 0.5, bias: 0.5 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU, base = hf(Math.cos(a) * 3.6, -4.6, Math.sin(a) * 3.8), tip = add(base, v3(Math.cos(a) * 1.6, -4 - (i % 2) * 2, Math.sin(a) * 1.6));
      S.limb([base, tip], [0.6, 0.25], '#5a3a1e', { bias: Math.sin(a) * 1.5 + 0.5, lw: 0.5 });
      S.draw(tip, (c, q) => { c.fillStyle = i % 2 ? '#8ac84a' : '#c8a83a'; c.beginPath(); c.ellipse(q.x, q.y, 1.4, 0.7, a, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = LW * 0.5; c.stroke(); }, { bias: Math.sin(a) * 1.5 + 0.7 });
    }
    // Arms and the club: swung from over the shoulder (light), or raised high in both hands and brought
    // down to the ground (heavy).
    const sh = (sd) => bf(1, -9, sd * 9.5);
    let grip, tipDir;
    if (X.on) {
      const up = X.wind ? X.w : 0, down = X.rec ? (X.k < 0.2 ? ease(X.k / 0.2) : 1) : 0;
      grip = mix(bf(4, -24, 0), bf(15, 8, 0), down);
      grip = mix(bf(8, -6, 0), grip, Math.max(up, down));
      tipDir = mix(v3(-0.5, -1, 0), v3(1, 0.6, 0), down);
    } else if (L.on) {
      const s = L.wind ? L.w : 1 - clamp(L.k * 1.5, 0, 1);
      grip = mix(bf(12, 2, 6), bf(-2, -16, 8), s);
      tipDir = mix(v3(1, 0.3, 0.2), v3(-0.6, -1, 0.1), s);
    } else {
      grip = bf(6 + (walk ? Math.sin(g * TAU) * 2 : 0), 4, 9);
      tipDir = v3(0.8, -0.9, 0.15);
    }
    const two = X.on;
    for (const sd of [-1, 1]) {
      const hand = sd > 0 || two ? add(grip, v3(0, 0, sd > 0 ? 0 : -2.6)) : bf(4 + (walk ? -Math.sin(g * TAU) * 3 : 0), 8, -10);
      arm(S, sh(sd), hand, 9.6, 9, v3(-0.4, 0.5, sd), [3.6, 3, 2.6], sd > 0 ? hair : tone(hair, -0.12), sd * 1.2);
      S.ball(hand, [2.4, 2.2, 2.2], bark, { bias: sd * 1.2 + 0.2 });
    }
    const tl = Math.hypot(tipDir.x, tipDir.y, tipDir.z) || 1, td = v3(tipDir.x / tl, tipDir.y / tl, tipDir.z / tl);
    const c0 = add(grip, td, -3), c1 = add(grip, td, 9), c2 = add(grip, td, 16);
    S.limb([c0, c1, c2], [1.4, 2.4, 3.6], wood, { bias: 2, shine: 0.25 });
    for (const k of [6, 11, 14]) S.ball(add(add(grip, td, k), v3(0, 0, k % 2 ? 1.6 : -1.6)), [1.4, 1.2, 1.2], tone(wood, -0.1), { bias: 2.1 });
    S.ball(add(c2, v3(0.6, 0.4, 0)), 1.6, moss, { bias: 2.2, lw: 0.6 });
    // (Roots bursting up where the heavy blow lands.)
    if (X.rec && X.k < 0.85) {
      const k = X.k / 0.85;
      for (let i = 0; i < 6; i++) {
        const base = v3(14 + (i % 3) * 4, 0, -6 + i * 2.4), h = Math.sin(k * Math.PI) * (5 + (i % 3) * 2.5);
        S.limb([base, add(base, v3(0.6, -h * 0.6, 0.4)), add(base, v3(1.6, -h, -0.4))], [1.3, 0.9, 0.2], '#6a4a2a', { bias: 1 + i * 0.1, lw: 0.6 });
      }
    }
    S.render();
  }

  // ------------------------------------------------------------------ the Mermaid of Zennor
  /**
   * The mermaid of the old Cornish church: rising from a swell of sea water that carries her over the
   * ground, a long tail of scales from deep teal to violet with a wide sheer fluke, long golden-green
   * hair strung with shells and pearls, a bodice of shells and kelp and a pearl at her throat. She flicks
   * spray from her hand; to sing she lifts her arms and head, and rings of song go out from her.
   */
  function mermaid(ctx, A) {
    const L = act(A, 'light'), X = act(A, 'heavy');
    const song = Math.max(X.w, X.s * 0.8);
    const { yaw } = facing(A, song * 0.7);
    const { S } = start(ctx, A, yaw, 12, 9, 0.22);
    const scaleA = '#1a8a8a', scaleB = '#6a5ad0', skin = '#f0cfb4', hairA = '#e8c868', hairB = '#7ac8a0', shell = '#f6e6d8';
    const t = A.t, swell = Math.sin(t * 2.2) * 0.8;
    // The swell of water under her: foam and a curling wave.
    S.draw(v3(0, -1, 0), (c, q) => {
      const gr = c.createRadialGradient(q.x, q.y - 2, 1, q.x, q.y, 14);
      gr.addColorStop(0, 'rgba(150,230,255,0.9)'); gr.addColorStop(1, 'rgba(40,140,200,0.15)');
      c.fillStyle = gr; c.beginPath(); c.ellipse(q.x, q.y - 1, 13, 4.2 + swell * 0.3, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = LW * 1.6;
      for (let i = 0; i < 5; i++) { const a = t * 1.5 + i * 1.26; c.beginPath(); c.arc(q.x + Math.cos(a) * 9, q.y - 1 + Math.sin(a) * 2.6, 1.4, 0, TAU); c.stroke(); }
    }, { bias: -30 });
    // The tail: from her waist down into the swell and curling up behind as a fluke.
    const sway = Math.sin(t * 2.4), waist = v3(0, -15 + swell, 0);
    const tail = [waist, v3(-1.5, -10 + swell * 0.6, 0.4 + sway * 0.6), v3(-3.5, -5.5, sway * 1.4), v3(-7.5, -3.2, sway * 2), v3(-12, -4.6, sway * 2.4), v3(-15.5, -8.4 - X.s * 2, sway * 2.6)];
    S.limb(tail, [4.6, 4.8, 4.2, 3.2, 2.1, 1.1], scaleA, { skin: 'tail', shine: 0.5, grad: null });
    for (let i = 1; i < tail.length - 1; i++) for (let k = -1; k <= 1; k++) {
      const p = add(tail[i], v3(0, -1.2, k * 2.2));
      S.draw(p, (c, q) => { c.strokeStyle = i % 2 ? rgba(scaleB, 0.8) : rgba('#9affea', 0.7); c.lineWidth = LW * 0.8; c.beginPath(); c.arc(q.x, q.y, 1.1, 0.3, Math.PI - 0.3); c.stroke(); }, { bias: 0.6 + k * 0.4 });
    }
    const fk = tail[tail.length - 1];
    for (const sd of [-1, 1]) S.poly([fk, add(fk, v3(-3.5, -5 + sd * 1.5, sd * 5.5)), add(fk, v3(-7, -3, sd * 7.5)), add(fk, v3(-4, 1, sd * 3))], scaleB, { smooth: true, alpha: 0.85, bias: sd * 0.4, grad: ['#bff8ff', scaleB], gradTo: 2 });
    // Her body: a bodice of shells over a slim waist.
    const bf = frame({ x: 0.5, y: -21 + swell, pitch: -0.05 - song * 0.12 });
    S.ball(bf(0, 3, 0), [3.4, 4.2, 3.8], skin, { skin: 'body' }, bf);
    S.ball(bf(0, -2, 0), [3.6, 4.4, 4.6], '#3a8a7a', { skin: 'body', shine: 0.35 }, bf);
    for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.36; S.disc(bf(Math.cos(a) * 3.5, -2.6 + (i % 2), Math.sin(a) * 4.2), bf.dir(Math.cos(a), -0.2, Math.sin(a)), 1.1, shell, { bias: 0.8, lw: 0.6 }); }
    S.disc(bf(3.2, -6.3, 0), bf.dir(1, 0, 0), 0.8, '#ffffff', { bias: 1, after: (c, it) => glow(c, it.e.x, it.e.y, 3, '#bfefff', 0.6) });
    // Arms: one flicking spray, or both lifted as she sings.
    const sh = (sd) => bf(0.4, -6, sd * 4.6);
    for (const sd of [-1, 1]) {
      let hand;
      if (song > 0.05) hand = mix(bf(4, 2, sd * 6), bf(3, -15, sd * 9), song);
      else if (L.on && sd > 0) hand = mix(bf(-2, -10, 7), bf(9, -6, 4), L.wind ? 0 : ease(clamp(L.k * 3, 0, 1)));
      else hand = bf(2.5, 3 + Math.sin(t * 1.4 + sd) * 0.6, sd * 5.6);
      arm(S, sh(sd), hand, 5, 5, v3(-0.5, 0.6, sd), [1.3, 1.1, 0.9], sd > 0 ? skin : tone(skin, -0.08), sd * 1.2);
      S.ball(hand, 1, skin, { bias: sd * 1.2 + 0.2 });
      if (L.on && sd > 0 && L.rec) S.draw(hand, (c, q) => { for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(190,245,255,0.85)'; c.beginPath(); c.arc(q.x + i * 1.8, q.y - 1 + Math.sin(i) * 1.5, 0.7, 0, TAU); c.fill(); } }, { bias: 3 });
    }
    // Head: tilted back to sing, the hair flowing down her back and over her shoulders.
    const hf = frame({ x: 0.5, y: -10, pitch: song * 0.35 + Math.sin(t * 0.9) * 0.04 }, bf);
    S.ball(hf(0, -0.3, 0), [2.9, 3, 2.8], skin, { skin: 'head' }, hf);
    S.ball(hf(0.5, 1.2, 0), [2.3, 2.1, 2.1], skin, { skin: 'head' }, hf);
    face3(S, hf, [2.9, 3.4, 2.8], { skin, eye: '#1e8a86', lid: '#2a1626', lash: true, brow: '#b8904a', browW: 0.55, eyeY: -0.1, eyeW: 0.19, eyeH: 0.15, nose: 0.6, mouth: song > 0.1 ? song : 'smile', mouthY: 0.47, mouthW: 0.15, lips: '#c04a5a', cheek: '#ff8a9a', bias: 0.6 });
    S.ball(hf(-0.7, -2.3, 0), [2.75, 1.3, 2.9], hairA, { bias: 0.9, shine: 0.45 }, hf);
    for (const sd of [-1, 1]) S.limb([hf(2, -2.9, sd * 0.15), hf(1.9, -2.5, sd * 1.5), hf(0.9, -1.4, sd * 2.8), hf(0.2, 1.4, sd * 3.1)], [0.6, 0.85, 0.8, 0.3], sd > 0 ? hairA : tone(hairA, -0.08), { bias: 1, lw: 0.5, shine: 0.45 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU, ca = Math.cos(a), sa = Math.sin(a);
      if (ca > 0.55) continue;
      const root = hf(ca * 2.4 - 0.4, -2.4 + Math.abs(sa) * 0.6, sa * 2.6);
      const wv = Math.sin(t * 1.8 + i) * 0.8;
      const p1 = add(root, v3(ca * 2 - 1.6, 4, sa * 2.2)), p2 = add(p1, v3(-1.8 - song * 1.5, 5, sa * 1.2 + wv)), p3 = add(p2, v3(-1.2, 5, sa * 0.6 + wv * 1.5));
      S.limb([root, p1, p2, p3], [1.4, 1.5, 1.2, 0.3], i % 3 ? hairA : hairB, { lw: 0.6, bias: 0.2 + Math.max(0, ca) * 2, shine: 0.4 });
      if (i % 4 === 0) S.disc(p2, v3(0, 0, 1), 0.7, i % 8 ? '#ffffff' : '#ffb8d0', { both: true, bias: 0.5 + Math.max(0, ca) * 2, lw: 0.4 });
    }
    if (song > 0.1) {
      rings(S, hf(3, 1.5, 0), t, '#bfefff', 4, 14, 5);
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.7 + i / 3) % 1, p = hf(4 + k * 6, -2 - k * 8, (i - 1) * 4);
        S.draw(p, (c, q) => { c.globalAlpha = (1 - k) * song; c.fillStyle = '#e8fbff'; c.strokeStyle = '#e8fbff'; c.lineWidth = LW * 1.2; c.beginPath(); c.ellipse(q.x, q.y, 1, 0.75, -0.4, 0, TAU); c.fill(); c.beginPath(); c.moveTo(q.x + 0.9, q.y); c.lineTo(q.x + 0.9, q.y - 3.6); c.lineTo(q.x + 2.2, q.y - 2.8); c.stroke(); c.globalAlpha = 1; }, { bias: 6 });
      }
    }
    S.render();
  }

  // ------------------------------------------------------------------ the Cockatrice
  /**
   * The serpent-cockerel of the bestiaries: a fighting cock's head and breast, red comb and wattles, a
   * hooked gold beak and eyes of poison green; leathery green wings like a dragon's; strong scaled legs
   * with long spurs; and behind, in place of tail feathers, a serpent's long coiling tail with a barbed
   * tip. For its gaze it stretches its neck out, wings spread, and its eyes blaze.
   */
  function cockatrice(ctx, A) {
    const L = act(A, 'light'), X = act(A, 'heavy');
    const gaze = Math.max(X.w, X.s);
    const { yaw } = facing(A, gaze * 0.3);
    const { S } = start(ctx, A, yaw, 16, 7);
    const red = '#c83a2a', gold = '#e8a83a', green = '#3a7a4a', greenD = '#24503a', mem = '#6aa05a', scale = '#d8b040', eye = '#9aff3a';
    const g = (A.walk || 0) * 0.85, walk = A.moving && !L.on && !X.on ? 1 : 0;
    const bob = walk ? Math.abs(Math.sin(g * TAU)) * 1.2 : Math.sin(A.t * 2) * 0.3;
    // Legs: scaled, three toes ahead and a long spur behind.
    for (const sd of [-1, 1]) {
      const st = stride(g + (sd > 0 ? 0 : 0.5));
      const hip = v3(0, -13 - bob, sd * 3.2), foot = v3(walk ? st.ahead * 4.5 : 0, walk ? -st.lift * 3 : 0, sd * 3.8);
      const knee = reach(hip, add(foot, v3(0, -4, 0)), 5.5, 5, v3(1, 0, 0));
      const ankle = add(foot, v3(-1, -4, 0));
      S.limb([hip, knee], [3.2, 2.2], gold, { bias: sd * 0.6 });
      S.limb([knee, ankle, foot], [1.4, 1.2, 1], scale, { bias: sd * 0.6 + 0.1 });
      for (let k = -1; k <= 1; k++) claw(S, foot, v3(1, 0.1, k * 0.4), 3, 0.6, '#8a6a2a', { bias: sd * 0.6 + 0.2 });
      claw(S, add(ankle, v3(0, 1, 0)), v3(-1, 0.6, 0), 2.6, 0.5, '#efe4c8', { bias: sd * 0.6 + 0.3 });
    }
    // The serpent tail: coiling back from its rump and round, scaled, barbed at the tip.
    const tw = Math.sin(A.t * 1.6);
    const tail = [v3(-6, -14 - bob, 0), v3(-12, -12, 1 + tw), v3(-17, -6, 3 + tw * 1.4), v3(-19, -1.5, 0 + tw), v3(-14, -0.8, -4), v3(-9, -1.4, -6 + tw), v3(-6, -4.5, -4.5)];
    S.limb(tail, [3.6, 3.4, 3, 2.6, 2.1, 1.5, 0.6], green, { shine: 0.35, bias: -0.3 });
    for (let i = 1; i < tail.length - 1; i++) S.draw(tail[i], (c, q) => { c.strokeStyle = rgba('#b8e0a0', 0.7); c.lineWidth = LW * 0.7; for (let k = -1; k <= 1; k++) { c.beginPath(); c.arc(q.x + k * 1.2, q.y - 0.6, 0.9, 0.2, Math.PI - 0.2); c.stroke(); } }, { bias: 0.4 });
    const tip = tail[tail.length - 1];
    S.poly([tip, add(tip, v3(1.2, -2.4, 0.6)), add(tip, v3(2.6, 0.4, 0.2)), add(tip, v3(0.6, 0.8, 0))], red, { bias: 0.5 });
    // Body: a round cockerel's breast, gold and red, covered with feathers.
    const bf = frame({ x: 1, y: -18 - bob, pitch: -0.1 - gaze * 0.15 + L.s * 0.1 });
    S.ball(bf(0, 0, 0), [7.6, 6.4, 5.6], gold, { skin: 'body', shine: 0.3 }, bf);
    S.ball(bf(-5, 0.4, 0), [5, 4.6, 4.6], green, { skin: 'body', shine: 0.3 }, bf);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU, p = bf(2 + Math.cos(a) * 4.5, 1 + (i % 3) * 1.5, Math.sin(a) * 5.4);
      feather3(S, p, add(p, bf.dir(-2.5, 2.6, Math.sin(a) * 0.6)), 2, i % 2 ? red : '#e86a2a', '#ffd06a', Math.max(0, Math.sin(a)) * 2);
    }
    // Wings: leathery, ribbed like a dragon's, half-open, spread wide for the gaze.
    for (const sd of [-1, 1]) {
      const open = 0.35 + gaze * 0.65 + (walk ? Math.sin(g * TAU * 2) * 0.05 : 0);
      const root = bf(-1, -4, sd * 4.4), wr = add(root, v3(-3 + open * 2, -6 - open * 5, sd * (3 + open * 7)));
      const tipW = add(wr, v3(-7 + open * 3, -2 - open * 3, sd * (2 + open * 8)));
      const ribs = [add(wr, v3(-9, 6, sd * 1)), add(wr, v3(-11, 2, sd * (1 + open * 3))), tipW];
      S.limb([root, wr], [1.6, 1], greenD, { bias: sd * 2 });
      for (const r of ribs) S.limb([wr, r], [0.8, 0.3], greenD, { bias: sd * 2 + 0.1 });
      S.poly([root, wr, tipW, ribs[1], ribs[0], add(root, v3(-6, 3, 0))], mem, { alpha: 0.88, bias: sd * 1.9, grad: [tone(mem, 0.15), greenD], gradTo: 2 });
    }
    // Neck and head: stretched out with the head low for the gaze; pecking for its light blow.
    const nf = frame({ x: 5, y: -4, pitch: 0.9 - gaze * 0.7 - L.s * 0.5 }, bf);
    S.limb([nf(0, 0, 0), nf(5 + gaze * 2, 0, 0)], [3.4, 2.4], red, { skin: 'body', shine: 0.3 });
    for (let i = 0; i < 6; i++) { const p = nf(1 + i * 0.9, -2.2, (i % 2 ? 1 : -1) * 1.4); feather3(S, p, add(p, nf.dir(-1.6, 3.2, 0)), 1.6, '#e86a2a', '#ffd06a', 0.6); }
    const hf = frame({ x: 5.6 + gaze * 2, pitch: -0.9 + gaze * 0.6 + L.s * 0.3 }, nf);
    S.ball(hf(0, 0, 0), [3, 2.8, 2.5], red, { skin: 'body' }, hf);
    // (Comb, wattles and beak.)
    for (let i = 0; i < 4; i++) S.ball(hf(-1 + i * 1.2, -3 - Math.sin((i / 3) * Math.PI) * 1.2, 0), [0.9, 1.4, 0.5], '#e8303a', { bias: 0.4 }, hf);
    for (const sd of [-1, 1]) S.ball(hf(1.8, 3, sd * 0.7), [0.8, 1.5, 0.5], '#e8303a', { bias: 0.3 }, hf);
    const open = L.w * 0.5 + gaze * 0.4;
    S.limb([hf(2.2, -0.6, 0), hf(4.6, 0.4, 0), hf(5.2, 1.4, 0)], [1.3, 0.7, 0.15], gold, { bias: 0.8, lw: 0.6 });
    S.limb([hf(2.2, 0.8, 0), hf(4.2, 1.2 + open, 0)], [1, 0.2], tone(gold, -0.15), { bias: 0.7, lw: 0.6 });
    for (const sd of [-1, 1]) {
      eye3(S, hf(1.2, -0.7, sd * 1.6), hf.dir(0.5, -0.1, sd), 0.75 + gaze * 0.25, eye, { slit: true, glowK: 2.5 + gaze * 3, bias: 1.2 });
      if (gaze > 0.2) S.draw(hf(1.6, -0.7, sd * 1.6), (c, q) => glow(c, q.x, q.y, 3 + gaze * 7, eye, 0.6 * gaze), { bias: 1.3 });
    }
    S.render();
  }

  // ------------------------------------------------------------------ the Sagittary
  /**
   * The archer of the Troy stories, half man and half horse: a dapple-grey horse's body with a dark mane
   * and tail and feathered hooves, and rising from its shoulders a man in a mail shirt and a crimson
   * tabard, a hood over his head and eyes like coals, a longbow taller than he is and a full quiver. He
   * draws the string right back to his ear and looses; for a storm of arrows he aims high.
   */
  function sagittary(ctx, A) {
    const L = act(A, 'light'), X = act(A, 'heavy');
    const bow = L.on ? L : X;
    const { yaw } = facing(A, X.w * 0.25);
    const { S } = start(ctx, A, yaw, 18, 7);
    const coat = '#a8a8b0', coatD = '#6a6a74', mane = '#2a2428', mail = '#8a8e98', tabard = '#a82a3a', skin = '#c8987a', wood = '#7a4a2a';
    const g = (A.walk || 0) * 0.9, walk = A.moving && !bow.on ? 1 : 0;
    const bob = walk ? Math.sin(g * TAU * 2) * 0.8 : Math.sin(A.t * 1.8) * 0.25;
    const hb = frame({ y: -15 - bob, pitch: walk ? Math.sin(g * TAU) * 0.04 : 0 });
    // The horse's legs: a trot, the diagonal pairs together.
    for (const [x, sd, ph] of [[8, 1, 0], [8, -1, 0.5], [-8, 1, 0.5], [-8, -1, 0]]) {
      const front = x > 0, root = hb(x, 1.5, sd * 3.6), st = stride(g + ph);
      const foot = v3(x + (walk ? st.ahead * 5 : 0), walk ? -st.lift * 3.5 : 0, sd * 3.8);
      const knee = reach(root, add(foot, v3(0, -3.5, 0)), 6.5, 5.6, v3(front ? 1 : -1, 0, 0));
      const fet = add(foot, v3(0, -3.5, 0));
      S.limb([root, knee, fet, foot], [3, 1.7, 1.3, 1.6], sd > 0 ? coat : tone(coat, -0.15), { bias: sd * 0.8 });
      S.ball(add(foot, v3(0.3, -0.6, 0)), [1.6, 0.8, 1.4], '#3a3238', { bias: sd * 0.8 + 0.2 });
      S.draw(add(foot, v3(0, -1.6, 0)), (c, q) => { c.fillStyle = rgba(tone(coat, 0.25), 0.8); c.beginPath(); c.ellipse(q.x, q.y, 1.4, 1, 0, 0, TAU); c.fill(); }, { bias: sd * 0.8 + 0.3 });
    }
    S.ball(hb(4, 0, 0), [7.4, 5.6, 5], coat, { skin: 'horse', shine: 0.3 }, hb);
    S.ball(hb(-4, 0, 0), [7.2, 5.4, 5.2], coat, { skin: 'horse', shine: 0.3 }, hb);
    for (let i = 0; i < 10; i++) { const p = hb(lerp(-9, 8, i / 9), -1 + (i % 3), (i % 2 ? 1 : -1) * 4.6); S.draw(p, (c, q) => { c.fillStyle = rgba(coatD, 0.45); c.beginPath(); c.arc(q.x, q.y, 1.1, 0, TAU); c.fill(); }, { bias: 0.4 }); }
    const ts = Math.sin(A.t * 2.4) * 0.8;
    for (let i = -1; i <= 1; i++) lock(S, hb(-10.5, -3, i * 0.8), v3(-4, 6 + Math.abs(i), i + ts), 1.4, mane, -0.3);
    // The man: from the horse's shoulders, a mail shirt and crimson tabard; leaning back as he draws.
    const draw = bow.on ? (bow.wind ? bow.w : 1 - clamp(bow.k * 3, 0, 1)) : 0;
    const high = X.on ? 0.6 : 0;
    const mf = frame({ x: 9, y: -4, pitch: 0.12 - draw * 0.1 + high * 0.25 }, hb);
    S.ball(mf(0, -3, 0), [3.8, 4.6, 4.2], mail, { skin: 'man', shine: 0.4 }, mf);
    S.ball(mf(0.4, -1, 0), [3.9, 3.4, 4.4], tabard, { skin: 'man' }, mf);
    S.ball(mf(0, -7.5, 0), [3.4, 2.6, 5.4], mail, { skin: 'man', shine: 0.4 }, mf);
    S.draw(mf(3.8, -2, 0), (c, q) => { if (S.faces(mf.dir(1, 0, 0)) < 0.2) return; c.strokeStyle = '#f0c060'; c.lineWidth = LW * 1.1; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(q.x, q.y - 2.2); c.lineTo(q.x, q.y + 2); c.moveTo(q.x - 1, q.y - 1.1); c.lineTo(q.x, q.y - 2.3); c.lineTo(q.x + 1, q.y - 1.1); c.moveTo(q.x - 0.8, q.y + 2.1); c.lineTo(q.x, q.y + 1.3); c.lineTo(q.x + 0.8, q.y + 2.1); c.stroke(); }, { bias: 1.2 });
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; S.draw(mf(Math.cos(a) * 3.6, -5 + (i % 2), Math.sin(a) * 4.6), (c, q) => { c.strokeStyle = rgba('#c8ccd8', 0.6); c.lineWidth = LW * 0.6; c.beginPath(); c.arc(q.x, q.y, 0.6, 0, TAU); c.stroke(); }, { bias: 0.6 + Math.sin(a) }); }
    // (The quiver on his back.)
    const qv = mf(-3.6, -5, -1.4);
    S.limb([qv, add(qv, mf.dir(-1, 6, 0.4))], [1.5, 1.3], '#5a3a22', { bias: -0.8 });
    for (let i = 0; i < 4; i++) S.draw(add(qv, mf.dir(0.4 * i - 0.6, -2.5, i * 0.3)), (c, q) => { c.fillStyle = i % 2 ? '#e8e0d0' : '#c83a3a'; c.beginPath(); c.moveTo(q.x, q.y - 1.6); c.lineTo(q.x + 0.8, q.y + 0.4); c.lineTo(q.x - 0.8, q.y + 0.4); c.fill(); }, { bias: -0.7 });
    // Head: hooded, a shadowed face and eyes like coals.
    const hf = frame({ x: 0.6, y: -12, pitch: high * 0.3 }, mf);
    S.ball(hf(0, 0, 0), [2.8, 3.2, 2.7], skin, { skin: 'head' }, hf);
    S.ball(hf(0.4, 1.3, 0), [2.2, 2, 2.1], skin, { skin: 'head' }, hf);
    S.ball(hf(-0.8, -0.9, 0), [3.3, 3.3, 3.25], tabard, { bias: -0.2 }, hf);
    S.limb([hf(1.6, -2.9, -2.6), hf(2.5, -2.4, 0), hf(1.6, -2.9, 2.6)], [0.9, 1.1, 0.9], tone(tabard, 0.1), { bias: 0.7, lw: 0.6 });
    face3(S, hf, [2.8, 3.2, 2.7], { skin, eye: '#d8601a', halo: true, angry: 0.45, brow: '#3a2418', browW: 1.3, eyeY: -0.12, nose: 1.1, mouth: 'grim', mouthY: 0.5, mouthW: 0.18, bias: 0.6 });
    beard3(S, hf, [2.8, 3.2, 2.7], '#3a2418', { len: 0.25, wide: 0.9 });
    S.limb([hf(-3, -2, 0), hf(-5, 0.6, 0), hf(-5.6, 3.6, 0)], [1.4, 1, 0.4], tabard, { bias: -0.4 });
    // The bow and arms: bow held out towards his aim, string drawn back to his ear.
    const aimUp = -0.2 - high * 0.8;
    const bowHand = mf(9 - draw, -7 + aimUp * 6, 1.4), stringHand = mix(add(bowHand, mf.dir(-1.4, 0, 0)), mf(1.6, -10.5, 2.2), draw);
    const sh = (sd) => mf(0, -7.5, sd * 4.6);
    arm(S, sh(-1), bowHand, 4.8, 4.6, v3(0, 0.4, -1), [1.6, 1.4, 1.1], mail, -1);
    arm(S, sh(1), stringHand, 4.8, 4.6, v3(-0.6, 0.6, 1), [1.6, 1.4, 1.1], mail, 1);
    S.ball(bowHand, 1, skin, { bias: 1 }); S.ball(stringHand, 1, skin, { bias: 1.4 });
    const up = mf.dir(0.1 - aimUp * 0.3, -1, 0), bend = 1.6 + draw * 1.4;
    const bt = add(bowHand, up, 11), bb = add(bowHand, up, -11), bm1 = add(add(bowHand, up, 6), mf.dir(bend * 0.5, 0, 0)), bm2 = add(add(bowHand, up, -6), mf.dir(bend * 0.5, 0, 0));
    S.limb([bb, bm2, bowHand, bm1, bt], [0.4, 0.75, 0.9, 0.75, 0.4], wood, { bias: 1.6, shine: 0.3 });
    S.draw(bowHand, (c) => { const a = S.at(bt), b = S.at(stringHand), d = S.at(bb); c.strokeStyle = '#efe8d8'; c.lineWidth = LW * 0.6; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.stroke(); if (draw > 0.15) { const e = S.at(add(bowHand, mf.dir(2, 0, 0))); c.strokeStyle = '#d8c8a8'; c.lineWidth = LW * 0.9; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(e.x, e.y); c.stroke(); c.fillStyle = '#c8ccd8'; c.beginPath(); c.arc(e.x, e.y, 0.6, 0, TAU); c.fill(); } }, { bias: 1.7 });
    // The horse's neck (no head: he is the head), with its mane, in front of the man's hips.
    S.limb([hb(8, -3, 0), mf(-0.2, 0, 0)], [4.4, 4], coat, { skin: 'horse' });
    for (let i = 0; i < 5; i++) lock(S, mix(hb(7, -6, 0), mf(-2, -1, 0), i / 4), v3(-2, 3.5, (i % 2 ? 1 : -1) * 1.6), 1.1, mane, 0.3);
    S.render();
  }

  // ------------------------------------------------------------------ the Green Knight
  /**
   * The giant knight all in green: green skin, a great green beard and hair down to his shoulders, a
   * green coat worked with gold and a gold-studded belt, a holly bough in one hand and a huge green and
   * gold axe in the other. He sweeps the axe round low, or raises it high and brings it straight down.
   * Once he has fallen and risen again, he carries his own head under his arm, its eyes still open.
   */
  function greenKnight(ctx, A) {
    const L = act(A, 'light'), X = act(A, 'heavy');
    const { yaw } = facing(A, X.w * 0.45);
    const { S } = start(ctx, A, yaw, 10, 8);
    const skin = '#6aa85a', skinD = '#4a8040', coat = '#2a7a3a', coatD = '#1e5a2a', gold = '#e8c050', hair = '#3a8a3a', steel = '#9ad8a8';
    const headless = !!A.headless;
    const g = (A.walk || 0) * 0.7, walk = A.moving && !L.on && !X.on ? 1 : 0;
    const bob = walk ? Math.abs(Math.sin(g * TAU)) * 1 : Math.sin(A.t * 1.4) * 0.3;
    for (const sd of [-1, 1]) {
      const st = stride(g + (sd > 0 ? 0 : 0.5));
      const hip = v3(0, -19 - bob, sd * 4), foot = v3(walk ? st.ahead * 5.5 : sd * 0.4, walk ? -st.lift * 3 : 0, sd * 4.6);
      arm(S, hip, add(foot, v3(0, -2.4, 0)), 9.4, 8.8, v3(1, 0, 0), [3.6, 2.9, 2.4], sd > 0 ? coatD : tone(coatD, -0.15), sd * 0.6);
      S.ball(add(foot, v3(1.4, -1.4, 0)), [3.8, 1.8, 2.2], '#5a3a1e', { bias: sd * 0.6 + 0.2 });
      S.ball(add(foot, v3(0, -3.6, 0)), [2.6, 1.2, 2.6], gold, { bias: sd * 0.6 + 0.1, lw: 0.6 });
    }
    const bf = frame({ y: -31 - bob, pitch: -0.05 - X.w * 0.2 + X.s * 0.3 });
    S.ball(bf(0, 2, 0), [6.4, 8, 6.8], coat, { skin: 'body', shine: 0.25 }, bf);
    S.ball(bf(0.4, -6, 0), [6.2, 5, 9.4], coat, { skin: 'body', shine: 0.25 }, bf);
    // (Gold work down the front of his coat and the studded belt.)
    S.draw(bf(6.4, 0, 0), (c, q) => { if (S.faces(bf.dir(1, 0, 0)) < 0.15) return; c.strokeStyle = gold; c.lineWidth = LW * 1.2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(q.x - 2, q.y - 8 + i * 3.2); c.quadraticCurveTo(q.x, q.y - 9 + i * 3.2, q.x + 2, q.y - 8 + i * 3.2); c.stroke(); } }, { bias: 1 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; S.draw(bf(Math.cos(a) * 6.6, 6, Math.sin(a) * 7), (c, q) => { c.fillStyle = gold; c.beginPath(); c.arc(q.x, q.y, 0.7, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = LW * 0.5; c.stroke(); }, { bias: 0.5 + Math.sin(a) * 1.4 }); }
    S.limb([bf(-6, 6.4, -6.4), bf(0, 6.8, 0), bf(6.4, 6.4, 6.4)], [1, 1, 1], '#8a6a2a', { bias: 0.4, lw: 0.6 });
    // His head (on his shoulders, or under his arm).
    const sh = (sd) => bf(0.6, -6.5, sd * 9.4);
    const headAt = headless ? bf(5, 3.5, -10.5) : null;
    const drawHead = (hf, s = 1) => {
      S.ball(hf(0, 0, 0), [4.2 * s, 4.6 * s, 4 * s], skin, { skin: 'head' }, hf);
      S.ball(hf(0.6 * s, 1.8 * s, 0), [3.4 * s, 3 * s, 3.2 * s], skin, { skin: 'head' }, hf);
      face3(S, hf, [4.2 * s, 4.6 * s, 4 * s], { skin, eye: '#d8a018', halo: true, angry: 0.5, brow: tone(hair, -0.35), browW: 1.9, eyeY: -0.16, eyeW: 0.18, eyeH: 0.13, nose: 1.3, mouth: false, bias: 0.6 });
      beard3(S, hf, [4.2 * s, 4.6 * s, 4 * s], tone(hair, 0.18), { len: 1.1, wide: 1.15, sway: Math.sin(A.t * 1.3) * 0.3 * s, bias: 1.5 });
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; if (Math.cos(a) > 0.6) continue; lock(S, hf(Math.cos(a) * 3.4 * s - 0.8, -3.4 * s, Math.sin(a) * 3.6 * s), v3(Math.cos(a) * 1.5 - 1.6, 7 * s, Math.sin(a) * 2), 1.5 * s, i % 2 ? hair : tone(hair, 0.15), 0.2 + Math.max(0, Math.cos(a)) * 1.6); }
    };
    if (!headless) drawHead(frame({ x: 1, y: -12.5, pitch: X.s * 0.2 }, bf));
    else {
      // (The neck: cut clean, glowing green.)
      S.ball(bf(0.6, -10.6, 0), [2.6, 1, 2.6], '#3aff8a', { bias: 0.6, after: (c, it) => glow(c, it.e.x, it.e.y, 8, '#5aff9a', 0.5) });
      drawHead(frame({ x: headAt.x, y: headAt.y - 4, z: headAt.z, pitch: 0.2 }), 0.9);
    }
    // Arms: the axe in his right; the holly bough (or his head) in his left.
    let grip, ad;
    if (X.on) {
      const down = X.rec ? (X.k < 0.15 ? ease(X.k / 0.15) : 1) : 0;
      grip = mix(bf(3, -22 * (X.wind ? X.w : 1), 3), bf(14, 6, 2), down);
      ad = mix(v3(-0.3, -1, 0), v3(1, 0.3, 0), down);
    } else if (L.on) {
      const s = L.wind ? L.w : 0, f = L.rec ? ease(clamp(L.k * 2, 0, 1)) : 0;
      grip = add(bf(8, 4, 0), v3(0, 0, lerp(lerp(4, -14, s), 12, f)));
      ad = v3(0.9, 0.2, lerp(lerp(0.3, -1, s), 1, f));
    } else { grip = bf(7 + (walk ? Math.sin(g * TAU) * 2 : 0), 8, 10.5); ad = v3(0.25, -1, 0.1); }
    arm(S, sh(1), grip, 9.4, 9, v3(-0.5, 0.5, 1), [3.4, 2.8, 2.4], coat, 1.2);
    S.ball(grip, 2.1, skin, { bias: 1.4 });
    const hand2 = headless ? add(headAt, v3(0, -1, 2)) : bf(5 + (walk ? -Math.sin(g * TAU) * 2 : 0), 4, -10.5);
    arm(S, sh(-1), hand2, 9.4, 9, v3(-0.3, 0.6, -1), [3.4, 2.8, 2.4], tone(coat, -0.1), -1);
    S.ball(hand2, 2.1, skinD, { bias: headless ? 2 : -0.8 });
    if (!headless) for (let i = 0; i < 5; i++) {
      const p = add(hand2, v3(0.6 * i - 1, -2 - i * 1.6, (i % 2 ? 1 : -1) * 1.2));
      S.poly([add(p, v3(-1.4, 0, 0)), add(p, v3(0, -0.8, 0.8)), add(p, v3(1.4, 0, 0)), add(p, v3(0, 0.8, -0.8))], '#2a6a2a', { bias: -0.6 + i * 0.05, lw: 0.6 });
      if (i % 2) S.ball(add(p, v3(0.4, 0.6, 0.6)), 0.6, '#e8303a', { bias: -0.5, lw: 0.4 });
    }
    // The axe: a long haft bound with gold, a broad green-steel blade.
    const al = Math.hypot(ad.x, ad.y, ad.z) || 1, d = v3(ad.x / al, ad.y / al, ad.z / al);
    const h0 = add(grip, d, -5), h1 = add(grip, d, 17);
    S.limb([h0, h1], [0.9, 0.9], '#6a4a2a', { bias: 1.6, shine: 0.3 });
    for (const k of [-3, 4, 11]) S.ball(add(grip, d, k), [0.9, 0.9, 0.9], gold, { bias: 1.65, lw: 0.4 });
    const side = Math.abs(d.y) > 0.7 ? v3(1, 0, 0) : v3(0, -1, 0);
    const b0 = add(h1, d, -1), b1 = add(h1, d, -8);
    S.poly([b0, add(b0, side, 6.5), add(add(h1, d, -4.5), side, 8), add(b1, side, 6.5), b1], steel, { bias: 1.7, grad: ['#e8fff0', '#5aa878'], gradTo: 2 });
    S.render();
  }

  // ------------------------------------------------------------------ the Wild Huntsman
  /**
   * The leader of the Wild Hunt, half man and half stag: tall and gaunt on a stag's long legs and black
   * hooves, a ragged cloak of storm cloud streaming behind him, a great spread of pale antlers, and in
   * the shadow under them only two cold blue eyes. A hunting horn bound in silver hangs at his hip and he
   * carries a spear. He hurls the spear, raises his arm to loose his hounds, and winds the horn.
   */
  function huntsman(ctx, A) {
    const L = act(A, 'light'), X = act(A, 'heavy'), C = act(A, 'third');
    const horn = Math.max(C.w, C.s);
    const { yaw } = facing(A, Math.max(X.w, horn) * 0.5);
    const { S } = start(ctx, A, yaw, 10, 8);
    const fur = '#6a5038', furD = '#4a3826', cloak = '#3a3e52', cloakL = '#5a6078', bone = '#e8dcc0', dark = '#1a1620', eye = '#9ae8ff';
    const g = (A.walk || 0) * 0.75, walk = A.moving && !L.on && !X.on && !C.on ? 1 : 0;
    const bob = walk ? Math.abs(Math.sin(g * TAU)) * 1.2 : Math.sin(A.t * 1.5) * 0.3;
    // The cloak behind, streaming in the wind of the Hunt.
    const wv = (i) => Math.sin(A.t * 2.6 + i * 0.9);
    // Stag's legs: thigh, a long backward-bent shank, a black cloven hoof.
    for (const sd of [-1, 1]) {
      const st = stride(g + (sd > 0 ? 0 : 0.5));
      const hip = v3(-0.5, -21 - bob, sd * 3.6), foot = v3(walk ? st.ahead * 6 : 0, walk ? -st.lift * 3.5 : 0, sd * 4);
      const hock = add(foot, v3(-3, -7.5, 0));
      const knee = reach(hip, hock, 7.5, 6.6, v3(1, 0, 0));
      S.limb([hip, knee, hock, add(foot, v3(0, -1.2, 0))], [3.2, 2.2, 1.3, 1.1], sd > 0 ? fur : furD, { bias: sd * 0.6 });
      S.ball(add(foot, v3(0.5, -0.7, 0)), [1.5, 1, 1.2], dark, { bias: sd * 0.6 + 0.2 });
    }
    const bf = frame({ y: -30 - bob, pitch: -0.08 - L.w * 0.15 + L.s * 0.2 });
    // (The cloak, behind him: ragged strips of storm cloud.)
    for (let i = 0; i < 9; i++) {
      const zz = (i - 4) * 2.1, top = bf(-3.6, -8, zz * 0.9);
      const p1 = add(top, v3(-5 - Math.abs(zz) * 0.2, 9, zz * 0.25 + wv(i) * 1.2)), p2 = add(p1, v3(-6 - (walk ? 4 : 1), 10, wv(i + 2) * 1.8));
      S.limb([top, p1, p2], [2.4, 2.4, 0.6], i % 2 ? cloak : cloakL, { bias: -2 - Math.abs(zz) * 0.05, alpha: 0.95, shine: 0.2 });
    }
    S.ball(bf(0, 0, 0), [4.6, 8.4, 5.6], furD, { skin: 'body', shine: 0.2 }, bf);
    S.ball(bf(0.4, -6.4, 0), [4.8, 3.8, 7.6], dark, { skin: 'body', shine: 0.25 }, bf);
    S.limb([bf(-1, -9, -7.6), bf(2, -8.4, 0), bf(-1, -9, 7.6)], [2.2, 2.6, 2.2], cloakL, { bias: 0.6 });
    // (The horn at his hip, bound in silver.)
    const hh = bf(1.5, 5, 5.6);
    const hornPts = horn > 0.05 ? null : [hh, add(hh, v3(3, 1.4, 0.6)), add(hh, v3(5.6, -0.6, 0.8))];
    if (hornPts) { S.limb(hornPts, [0.6, 1, 1.5], bone, { bias: 1.2, shine: 0.4 }); S.ball(hornPts[1], [0.5, 1.1, 1.1], '#d8dce8', { bias: 1.3, lw: 0.4 }); }
    // Head: a narrow dark face in shadow, two cold eyes; the antlers above.
    const hf = frame({ x: 1.2, y: -11.5, pitch: horn * 0.35 + X.w * 0.15 }, bf);
    const ash = '#a8a6a8', beard = '#2a2630';
    S.ball(hf(0, -0.3, 0), [2.8, 3.2, 2.6], ash, { skin: 'head' }, hf);
    S.ball(hf(0.5, 1.4, 0), [2.1, 2.2, 1.9], ash, { skin: 'head' }, hf);
    S.ball(hf(-0.7, -1.6, 0), [2.8, 2.2, 2.85], beard, { bias: 0.5, shine: 0.25 }, hf);
    face3(S, hf, [2.8, 3.4, 2.6], { skin: ash, eye, glow: true, angry: 0.7, brow: beard, browW: 1.6, eyeY: -0.12, eyeW: 0.19, eyeH: 0.11, nose: 1.4, mouth: horn > 0.2 ? false : 'grim', mouthY: 0.48, mouthW: 0.17, bias: 0.6 });
    beard3(S, hf, [2.8, 3.4, 2.6], tone(beard, 0.12), { len: 0.75, sway: Math.sin(A.t * 2.6) * 0.3 });
    for (const sd of [-1, 1]) {
      S.poly([hf(-0.6, -2, sd * 2.4), hf(-2.6, -2.6, sd * 5.6), hf(-0.6, -0.6, sd * 3.2)], fur, { bias: sd * 0.5 });
      const a0 = hf(0, -3.2, sd * 1.4), a1 = hf(-0.6, -8, sd * 4.4), a2 = hf(-1.8, -13, sd * 6.4), a3 = hf(-1, -17.5, sd * 7.2);
      S.limb([a0, a1, a2, a3], [0.9, 0.8, 0.6, 0.25], bone, { bias: sd * 0.6, lw: 0.6, shine: 0.4 });
      for (const [from, dd] of [[mix(a0, a1, 0.6), v3(2.6, -2.6, sd * 0.6)], [mix(a1, a2, 0.4), v3(2.4, -3.4, sd * 0.4)], [mix(a1, a2, 0.8), v3(-2.6, -2.4, sd * 0.8)], [mix(a2, a3, 0.6), v3(1.8, -2.6, sd * 0.2)]]) {
        S.limb([from, add(from, dd, 0.6), add(from, dd)], [0.5, 0.4, 0.15], bone, { bias: sd * 0.6 + 0.05, lw: 0.5 });
      }
    }
    // Arms: the spear in his right; his left raised to loose the hounds, or the horn at his lips.
    const sh = (sd) => bf(0.4, -6, sd * 7.2);
    let spearHand, spearDir;
    if (L.on) {
      const back = L.wind ? L.w : 0, thrown = L.rec;
      spearHand = mix(bf(4, -2, 7), bf(-5, -11, 8), back);
      if (thrown) spearHand = mix(bf(-5, -11, 8), bf(9, -5, 6), ease(clamp(L.k * 3, 0, 1)));
      spearDir = v3(1, -0.15, 0);
    } else { spearHand = bf(4 + (walk ? Math.sin(g * TAU) * 1.5 : 0), 4, 7.6); spearDir = v3(0.15, -1, 0.05); }
    arm(S, sh(1), spearHand, 7.6, 7.4, v3(-0.4, 0.5, 1), [2, 1.7, 1.4], cloakL, 1.2);
    S.ball(spearHand, 1.4, dark, { bias: 1.3 });
    if (!(L.rec && L.k > 0.3)) {
      const sl = Math.hypot(spearDir.x, spearDir.y, spearDir.z) || 1, sd3 = v3(spearDir.x / sl, spearDir.y / sl, spearDir.z / sl);
      const s0 = add(spearHand, sd3, -12), s1 = add(spearHand, sd3, 14);
      S.limb([s0, s1], [0.6, 0.6], '#4a3a2a', { bias: 1.5 });
      S.poly([s1, add(add(s1, sd3, -3), v3(0, 0, 1.2)), add(s1, sd3, 3.2), add(add(s1, sd3, -3), v3(0, 0, -1.2))], '#c8ccd8', { bias: 1.6 });
    }
    let leftHand;
    if (horn > 0.05) leftHand = mix(bf(3, 2, -7), hf(3.4, 1.6, -1.2), horn);
    else if (X.on) leftHand = mix(bf(3, 2, -7), bf(5, -22, -6), X.wind ? X.w : 1 - clamp(X.k * 2, 0, 1));
    else leftHand = bf(3 + (walk ? -Math.sin(g * TAU) * 1.5 : 0), 5, -7.6);
    arm(S, sh(-1), leftHand, 7.6, 7.4, v3(-0.4, 0.5, -1), [2, 1.7, 1.4], tone(cloakL, -0.1), -1);
    S.ball(leftHand, 1.4, dark, { bias: horn > 0.05 ? 2 : -0.8 });
    if (horn > 0.05) {
      const hp = [add(leftHand, v3(0.6, 0, 0)), add(leftHand, v3(4, -1.4, 0)), add(leftHand, v3(6.4, -4.4, 0))];
      S.limb(hp, [0.6, 1.1, 1.8], bone, { bias: 2.2, shine: 0.4 });
      if (C.rec || C.s > 0.1) rings(S, hp[2], A.t, '#dff4ff', 4, 16, 6);
    }
    if (X.on && X.rec) S.draw(leftHand, (c, q) => glow(c, q.x, q.y, 10, eye, 0.6 * (1 - X.k)), { bias: 3 });
    S.render();
  }

  // ------------------------------------------------------------------ registered
  const DRAW = { black_shuck: (c, A) => hound(c, A), woodwose: woodwose, zennor_mermaid: mermaid, cockatrice, sagittary, green_knight: greenKnight, wild_huntsman: huntsman, wild_hound: (c, A) => hound(c, A, true) };
  for (const [id, fn] of Object.entries(DRAW)) {
    GIANT_ART.SPEC[id] = {
      scale: 1, seed: 3.1,
      /** Drawn about 40 high and scaled up to the giants' 100. */
      draw(ctx, A) {
        ctx.save(); ctx.scale(SCALE, SCALE);
        fn(ctx, { ...A, aim: A.aim ? { x: A.aim.x / SCALE, y: A.aim.y / SCALE } : null });
        ctx.restore();
      },
    };
  }
  return { DRAW, SCALE };
})();
if (typeof window !== 'undefined') window.TALES_ART = TALES_ART;
