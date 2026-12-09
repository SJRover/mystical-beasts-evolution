/**
 * Merge Beasts 1.7: Challenge Dojo 1's enemies, drawn in three dimensions (dojo.js has their numbers
 * and ways; rig3d.js the rig they share with Elyrion's way of turning).
 *
 * Sam (8 Dec): Pacific island mythology, "high detail for all enemies", and from now on "always the 3d
 * movement". Each turns round to face where it is going, and every part is placed round its feet and
 * drawn from the farthest to the nearest, so a leg on the far side goes behind the body and the near one
 * in front. Monsters from the old stories only, never gods people pray to (Sam, 8 Dec), and nothing
 * borrowed from any film: no tattoo patterns, no demigods, no lava titans.
 *
 * Small ones are about 40 tall, feet at (0, 0); the two bosses about 80. dojo.js's pose hook gives each
 * its heading (m.facing), whether it is walking (m.moving) and what it is busy with (m.move, m.stage,
 * m.k): a Tipua raising a wall, a Maeroero hurling, a Moʻo leaping, Pahua-nui luring and snapping,
 * Pouākai diving, Hotupuku's tail.
 */
const DOJO_ART = (() => {
  if (typeof MUTANT_ART === 'undefined' || typeof RIG3D === 'undefined') return null;
  const H = MUTANT_ART.H;
  const { glow, blow } = H;
  const { cam, frame, scene, yawOf, stride, reach, tone, rgba, add, mix, v3, TAU, clamp, lerp, ease } = RIG3D;
  const LEAF = '#4f8a34', LEAF2 = '#6aa040', HORN = '#e0b444', TALON = '#1e1612', BONE = '#efe4c8', BASALT = '#5e5854', MOSS = '#5a7a3a';

  /** The rig for one drawing: its yaw (eased, from its heading), the camera and an empty scene. */
  function rig(ctx, P, A, o = {}) {
    const m = A.m || {};
    const yaw = o.yaw != null ? o.yaw : yawOf(A.mem, A.t, m.facing, o);
    const V = cam(yaw, { phi: o.phi != null ? o.phi : 0.32 });
    const S = scene(ctx, V, { lw: H.LW, line: P.line });
    return { m, V, S, yaw };
  }
  /** What it is busy with: 0 to 1 through the wind-up (wind) and the act (act), as mutants_art.js move(). */
  function busy(m, kind) {
    if (m.move !== kind) return { on: false, wind: 0, act: 0, k: 0 };
    return { on: true, wind: m.stage === 'wind' ? ease(clamp(m.k, 0, 1)) : 1, act: m.stage === 'act' ? clamp(m.k, 0, 1) : 0, k: clamp(m.k || 0, 0, 1) };
  }
  /**
   * An eye at c looking out along n: it shows only from the side it faces, narrowing as it turns away,
   * with a glow round it, a dark pupil and a glint (r across; brow: a heavy line over it).
   */
  function eye3(S, c, n, r, col, o = {}) {
    const vis = S.faces(n);
    if (vis <= 0.05) return;
    S.draw(c, (ctx, p) => {
      const w = r * (0.3 + 0.7 * vis);
      if (o.glow !== false) glow(ctx, p.x, p.y, r * (o.glowK || 3), col, 0.45 * vis);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, w, r * 0.85, o.tilt || 0, 0, TAU); ctx.fillStyle = col; ctx.fill();
      ctx.strokeStyle = S.LINE; ctx.lineWidth = S.LW * 0.8; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(p.x, p.y, o.slit ? w * 0.22 : w * 0.45, r * (o.slit ? 0.75 : 0.55), 0, 0, TAU); ctx.fillStyle = '#120a10'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(p.x - w * 0.3, p.y - r * 0.3, w * 0.25, r * 0.22, 0, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill();
      if (o.brow) {
        const s = o.browSide || 1;
        ctx.strokeStyle = S.LINE; ctx.lineWidth = S.LW * 1.8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x - w * 1.3 * s, p.y - r * 1.25); ctx.lineTo(p.x + w * 1.2 * s, p.y - r * 0.7); ctx.stroke();
      }
    }, { bias: o.bias != null ? o.bias : 0.8 });
  }
  /** A claw or nail from a along dir, l long, hooked down: a tapering curved limb. */
  function claw(S, a, dir, l, r, col, o = {}) {
    const hook = o.hook != null ? o.hook : 0.35;
    const b = add(a, dir, l * 0.55), c = add(add(a, dir, l), v3(0, l * hook, 0));
    S.limb([a, b, c], [r, r * 0.6, r * 0.12], col, { shine: 0.45, lw: 0.7, bias: o.bias || 0 });
  }
  /** Drops of water flicked off a wet hide, falling as they go. */
  function drips(S, base, t, n, spread, col = '#bfefff') {
    for (let i = 0; i < n; i++) {
      const k = (t * 1.4 + i / n) % 1;
      const p = add(base, v3(Math.sin(i * 2.4) * spread, k * k * 14 - 2, Math.cos(i * 1.7) * spread));
      S.draw(p, (ctx, q) => { ctx.globalAlpha *= 1 - k; ctx.beginPath(); ctx.ellipse(q.x, q.y, 0.7, 1.1, 0, 0, TAU); ctx.fillStyle = col; ctx.fill(); }, { bias: 2 });
    }
  }

  // ------------------------------------------------------------------ Tipua
  /**
   * A living rock: a lump of old lava on six jointed legs of stone, moss and a fern growing on its back,
   * a glowing crack for a mouth and two ember eyes, pebbles circling it like moons. To raise a wall it
   * roots itself, its legs splayed, every crack glowing, and the ground in front heaves up.
   */
  function tipua(ctx, P, look, A) {
    const { m, S } = rig(ctx, P, A, { tq: 0.5 });
    const bd = busy(m, 'build');
    const b = blow(A.atk);
    const walking = m.moving !== false && !bd.on && A.atk < 0;
    const g = A.walk * 1.6;
    const rock = P.skin, rockD = tone(rock, -0.25), ember = P.eye;
    const sink = bd.on ? 4 * Math.min(1, bd.k * 3) : 0;
    const bob = walking ? Math.abs(Math.sin(g * TAU * 2)) * 0.8 : 0;
    const lunge = b.hit * 4 - b.wind * 2;
    const c0 = v3(lunge, -17 - bob + sink, 0);
    // Six legs of stone, jointed like a crab's, in two tripods.
    for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) {
      const root = add(c0, v3(6 - i * 6, 4, sd * 7.5));
      const st = stride(g + ((i + (sd > 0 ? 0 : 1)) % 2) * 0.5);
      const foot = v3(root.x + 2 - i * 1.5 + (walking ? st.ahead * 3.5 : 0), walking ? -st.lift * 3.4 : 0, sd * (15 + (bd.on ? 3 : 0)));
      const knee = reach(root, foot, 9, 11, v3(0, -1, sd * 0.4));
      const col = sd > 0 ? rock : rockD;
      S.limb([root, knee], [2.6, 2.1], col, { bias: sd * 0.5, lw: 0.8 });
      S.limb([knee, foot], [2.1, 0.5], col, { bias: sd * 0.5, lw: 0.8 });
      S.ball(knee, [2.4, 2, 2.2], tone(rock, 0.08), { bias: sd * 0.5 + 0.2, lw: 0.7 });
    }
    // The rock: a great lump with smaller lumps on it, all one stone.
    const f = frame({ x: c0.x, y: c0.y, z: c0.z, pitch: b.wind * 0.15 - b.hit * 0.1 });
    S.ball(f(0, 0, 0), [11.5, 9, 10.5], rock, { skin: 'rock', shine: 0.22, dark: -0.45 }, f);
    for (const [x, y, z, r] of [[5, -3, 5, 5.5], [-5, -2, -5, 6], [-6, -4, 4, 5], [4, 2, -6, 4.5], [1, -6, 0, 6]]) S.ball(f(x, y, z), r, tone(rock, (x + z) * 0.008), { skin: 'rock', shine: 0.2, dark: -0.45 }, f);
    // (Cracks over it, glowing as it roots.)
    const heat = bd.on ? 0.5 + 0.5 * Math.sin(A.t * 10) * 0.5 + bd.k * 0.4 : 0.25 + b.wind * 0.5;
    S.draw(f(0, -2, 0), (c) => {
      c.strokeStyle = rgba(ember, 0.35 + heat * 0.6); c.lineWidth = S.LW * (0.8 + heat); c.lineCap = 'round';
      for (const [a0, a1] of [[[-6, -6, 8], [0, -2, 10], [-3, 3, 10]], [[-8, -5, -6], [-2, -1, -10], [2, 3, -9]]]) {
        const n = f.dir(0, -0.3, Math.sign(a0[2]));
        if (S.faces(n) < -0.1) continue;
        const pts = [a0, a1, [a1[0] + 4, a1[1] + 3, a1[2] * 0.9]].map(([x, y, z]) => S.at(f(x, y, z)));
        c.beginPath(); c.moveTo(pts[0].x, pts[0].y); for (const p of pts.slice(1)) c.lineTo(p.x, p.y); c.stroke();
      }
    }, { bias: 6 });
    // Its face: a crack of a mouth, grinding, and two ember eyes.
    for (const sd of [-1, 1]) eye3(S, f(10.6, -2.5, sd * 3.4), f.dir(1, -0.15, sd * 0.35), 1.3, ember, { slit: true, glowK: 3.4, bias: 2 });
    S.draw(f(11, 2.6, 0), (c, q) => {
      if (S.faces(f.dir(1, 0, 0)) < 0.1) return;
      const open = 0.6 + b.wind * 1.6 + Math.abs(Math.sin(A.t * 3)) * 0.3;
      glow(c, q.x, q.y, 4 + heat * 3, ember, 0.5);
      c.fillStyle = '#2a0a04'; c.beginPath(); c.moveTo(q.x - 3.6, q.y); c.lineTo(q.x - 1.6, q.y - open); c.lineTo(q.x, q.y - 0.3); c.lineTo(q.x + 1.8, q.y - open); c.lineTo(q.x + 3.6, q.y); c.lineTo(q.x + 1.6, q.y + open * 0.8); c.lineTo(q.x, q.y + 0.3); c.lineTo(q.x - 1.8, q.y + open * 0.8); c.closePath(); c.fill();
      c.strokeStyle = rgba(ember, 0.8); c.lineWidth = S.LW * 0.6; c.stroke();
    }, { bias: 2 });
    // Moss on its back, a fern and a sprig of leaves.
    S.ball(f(-1, -8.6, 0), [9.5, 2.6, 8.6], MOSS, { bias: 1.5, shine: 0.35, after: (c, it) => { c.fillStyle = 'rgba(210,250,150,0.55)'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(it.e.x + Math.cos(k * 2.1) * it.e.rx * 0.6, it.e.y + Math.sin(k * 1.7) * it.e.ry * 0.5, 0.6, 0, TAU); c.fill(); } } }, f);
    S.draw(f(-3, -10.5, 2), (c, q) => {
      c.strokeStyle = '#3a6a2a'; c.lineWidth = S.LW * 1.2; c.lineCap = 'round';
      let x = q.x, y = q.y, a = -1.7 + Math.sin(A.t * 1.6) * 0.12; c.beginPath(); c.moveTo(x, y);
      const pts = [];
      for (let k = 0; k < 7; k++) { a += 0.32; x += Math.cos(a) * 1.9; y += Math.sin(a) * 1.9; c.lineTo(x, y); pts.push([x, y, a]); }
      c.stroke(); c.fillStyle = LEAF2;
      for (const [px, py, pa] of pts.slice(0, 5)) for (const s2 of [-1, 1]) { c.beginPath(); c.ellipse(px + Math.cos(pa + s2 * 1.6) * 1.2, py + Math.sin(pa + s2 * 1.6) * 1.2, 1.2, 0.5, pa + s2 * 1.2, 0, TAU); c.fill(); }
    }, { bias: 3 });
    S.poly([f(3, -10, -3), f(6, -14.5, -4.5), f(7.2, -11.5, -2.5), f(4.5, -9.6, -2.2)], LEAF, { lw: 0.6, bias: 2.5 });
    // Pebbles circling it like little moons.
    for (let k = 0; k < 3; k++) {
      const a = A.t * (1.3 + k * 0.2) + (k * TAU) / 3;
      S.ball(add(c0, v3(Math.cos(a) * 16, -6 + Math.sin(a * 2 + k) * 2.5, Math.sin(a) * 16)), [1.5, 1.2, 1.4], tone(rock, 0.15), { lw: 0.6 });
    }
    // Rooting: the ground heaves up in front.
    if (bd.on) for (let k = 0; k < 5; k++) {
      const up = Math.min(1, bd.k * 2 - k * 0.12);
      if (up <= 0) continue;
      S.ball(v3(17 + (k % 2) * 2, -up * 3, (k - 2) * 5), [2.6, 1.6 * up + 0.4, 2.4], k % 2 ? BASALT : '#6a6460', { bias: 1, lw: 0.6 });
    }
    S.render();
  }

  // ------------------------------------------------------------------ Ngārara
  /**
   * A reptile monster plated from snout to tail: rows of bronze plates with gold rims, a spike on every
   * plate of its back, a jagged frill round its neck, three horns, four glowing eyes and a tail ending
   * in a spiked club. It plods, the club swinging.
   */
  function ngarara(ctx, P, look, A) {
    const { m, S } = rig(ctx, P, A, { tq: 0.5, rate: 5 });
    const b = blow(A.atk);
    const walking = m.moving !== false && A.atk < 0;
    const g = A.walk * 0.8;
    const skin = P.skin, skinD = tone(skin, -0.25), plate = P.cloth, rim = P.trim;
    const xs = [19, 14, 9, 3, -3, -9, -15, -21, -27, -32], rs = [3.4, 4.6, 5.2, 7.4, 8.2, 8, 7, 5, 3.4, 2];
    const spine = xs.map((x, i) => {
      const tk = Math.max(0, (i - 5) / 4);
      const sw = (walking ? Math.sin(g * TAU - i * 0.5) : Math.sin(A.t * 1.2 - i * 0.4) * 0.5) * (0.3 + tk * 3.5);
      return v3(x + (i < 3 ? b.hit * 4 - b.wind * 2 : 0), -10 + (i < 2 ? -1 : 0) + tk * 4, sw);
    });
    // Legs: short, thick, turned out, three claws each.
    for (const [i, sd, ph] of [[3, 1, 0], [3, -1, 0.5], [6, 1, 0.5], [6, -1, 0]]) {
      const root = add(spine[i], v3(0, 2, sd * 5));
      const st = stride(g + ph);
      const foot = v3(root.x + (walking ? st.ahead * 4 : 0), walking ? -st.lift * 2.6 : 0, root.z + sd * 6);
      const knee = reach(root, foot, 6, 6.5, v3(0, -1, sd));
      S.limb([root, knee, add(foot, v3(0, -1.2, 0))], [3.2, 2.6, 2.2], sd > 0 ? skin : skinD, { bias: sd > 0 ? 1 : -1 });
      for (let k = -1; k <= 1; k++) claw(S, add(foot, v3(2, -0.6, k * 1.3)), v3(1, 0, k * 0.3), 2.2, 0.6, BONE, { bias: sd > 0 ? 1.2 : -0.8 });
    }
    // Body and tail, then the tail club.
    S.limb(spine.slice(2), rs.slice(2), skin, { skin: 'body', shine: 0.3 });
    const club = spine[9];
    S.ball(club, [3.6, 3.2, 3.4], plate, { bias: 0.5, shine: 0.35 });
    for (const [x, y, z] of [[1, -1, 0], [0, -0.7, 0.7], [0, -0.7, -0.7], [-0.4, 0.4, 1], [-0.4, 0.4, -1], [0.6, 0.6, 0]]) {
      const n = Math.hypot(x, y, z), tip = add(club, v3((x / n) * 6.4, (y / n) * 6.4, (z / n) * 6.4));
      S.limb([add(club, v3(x * 2.4, y * 2.4, z * 2.4)), tip], [1.1, 0.15], BONE, { bias: 0.8, lw: 0.6 });
    }
    // Plates: three rows a side and one down the back, each rimmed in gold; a spike on each back plate.
    for (let i = 3; i <= 8; i++) {
      const r = rs[i], p = spine[i], len = (xs[i - 1] - xs[i + 1]) * 0.42 + 1.2;
      for (const ang of [-1.25, -0.6, 0, 0.6, 1.25]) {
        const n = v3(0, -Math.cos(ang), Math.sin(ang));
        if (S.faces(n) < -0.25) continue;
        const ctr = add(p, n, r * 1.02), side = v3(0, Math.sin(ang), Math.cos(ang));
        const pts = [add(add(ctr, v3(len, 0, 0)), side, r * 0.36), add(add(ctr, v3(len, 0, 0)), side, -r * 0.36), add(add(ctr, v3(-len, 0, 0)), side, -r * 0.42), add(add(ctr, v3(-len - 1.2, 0, 0)), n, 0.8), add(add(ctr, v3(-len, 0, 0)), side, r * 0.42)];
        S.poly(pts, plate, { lw: 0.7, bias: 1.5 + (i - 3) * -0.05, grad: [tone(plate, 0.25), tone(plate, -0.25)], gradTo: 2, after: (c) => { const q = pts.map((x) => S.at(x)); c.strokeStyle = rim; c.lineWidth = S.LW * 0.7; c.beginPath(); c.moveTo(q[2].x, q[2].y); c.lineTo(q[3].x, q[3].y); c.lineTo(q[4].x, q[4].y); c.stroke(); } });
        if (ang === 0 && i <= 7) S.limb([add(ctr, n, 0.2), add(add(ctr, n, 4.2 - (i - 3) * 0.3), v3(-1.6, 0, 0))], [1.1, 0.15], rim, { bias: 2, lw: 0.6 });
      }
    }
    // Head: a wedge with a jaw, four eyes, three horns and a jagged frill behind it.
    const dir = { x: spine[1].x - spine[2].x, z: spine[1].z - spine[2].z };
    const hf = frame({ x: spine[1].x, y: spine[1].y, z: spine[1].z, yaw: Math.atan2(dir.z, dir.x), pitch: b.wind * 0.3 - b.hit * 0.15 });
    S.ball(hf(0, 0, 0), [6, 4, 5], skin, { skin: 'body', shine: 0.3 }, hf);
    S.ball(hf(5, 0.8, 0), [4.4, 2.8, 3.4], skin, { skin: 'body', shine: 0.3 }, hf);
    const jf = frame({ x: -1, y: 2, pitch: -(b.wind * 0.6 + b.hit * 0.2) }, hf);
    S.ball(jf(4.4, 0.8, 0), [5.2, 1.4, 3.4], tone(skin, 0.3), { bias: -0.6 }, jf);
    S.ball(hf(3, -2.6, 0), [6, 1.6, 4.2], plate, { bias: 0.9, shine: 0.35 }, hf);
    for (const sd of [-1, 1]) {
      eye3(S, hf(3.2, -1.6, sd * 3.6), hf.dir(0.5, -0.2, sd), 0.85, P.eye, { slit: true, glowK: 2.6, bias: 1.4 });
      eye3(S, hf(1, -0.8, sd * 4.4), hf.dir(0.3, -0.1, sd), 0.7, P.eye, { slit: true, glowK: 2.2, bias: 1.4 });
      S.limb([hf(-1, -3.6, sd * 3), hf(-5, -7.4, sd * 4.6), hf(-9.6, -7.8, sd * 5)], [1.5, 1, 0.15], BONE, { bias: 1.6, lw: 0.6 });
      const fr = [hf(-3.6, -2, sd * 4), hf(-6, -8, sd * 7.6), hf(-6.6, -4, sd * 8.6), hf(-8, -1, sd * 10.4), hf(-6.8, 2, sd * 8.4), hf(-7, 5, sd * 9.6), hf(-3.6, 3, sd * 4.6)];
      S.poly(fr, rim, { lw: 0.7, bias: sd * 0.4 - 0.3, grad: [tone(rim, -0.35), rim], gradTo: 3 });
    }
    S.limb([hf(7.4, -1.6, 0), hf(9, -4.6, 0), hf(8.2, -7, 0)], [1.3, 0.8, 0.12], BONE, { bias: 1.8, lw: 0.6 });
    S.render();
  }

  // ------------------------------------------------------------------ Pahua-nui
  /**
   * The giant clam: two great fluted shells, white and grey under barnacles and pink coral, their wavy
   * lips set with teeth; between them a bright blue mantle dotted with dozens of tiny glowing eyes; two
   * eyes on stalks over the hinge; and a pearl on a stalk in its open mouth. It gapes wide and the pearl
   * blazes to draw beasts in, then slams shut.
   */
  function pahua(ctx, P, look, A) {
    const { m, S } = rig(ctx, P, A, { yaw: Math.PI / 2 - 0.42, phi: 0.38 });
    const lu = busy(m, 'lure'), sn = busy(m, 'snap');
    const b = blow(A.atk);
    let open = 0.32 + 0.06 * Math.sin(A.t * 1.3) + b.wind * 0.2 - b.hit * 0.25;
    if (lu.on) open = lerp(open, 0.95, ease(Math.min(1, lu.k * 3)));
    if (sn.on) open = lerp(0.03, 0.32, ease(clamp((sn.k - 0.25) / 0.75, 0, 1)));
    const shell = P.skin, mantle = P.cloth, coral = P.trim, glowC = P.eye;
    const R = 28, W = 24, hinge = v3(-16, -8, 0);
    // A valve: its lip (waves along it) and ribs, turned up by `ang` about the hinge; down for the lower one.
    const valve = (ang, up) => {
      const sg = up ? -1 : 1, ca = Math.cos(ang), sa = Math.sin(ang);
      // (Turned about the hinge, the front lifting.)
      const at = (x, y, z) => { const dx = x - hinge.x, dy = y - hinge.y; return v3(hinge.x + dx * ca + dy * sa, hinge.y - dx * sa + dy * ca, z); };
      const lip = [];
      for (let i = 0; i <= 16; i++) {
        const ph = -Math.PI / 2 + (i / 16) * Math.PI;
        const wave = Math.sin(ph * 10) * 2.6;
        lip.push(at(hinge.x + (Math.cos(ph) * R + 2), hinge.y + sg * (wave * 0.4 + 0.5), Math.sin(ph) * W));
      }
      const dome = at(hinge.x + R * 0.42, hinge.y + sg * (up ? 11 : 7), 0);
      return { lip, dome, at };
    };
    const lo = valve(0, false), hi = valve(open, true);
    // (The lower shell on the ground.)
    S.poly([hinge, ...lo.lip], tone(shell, -0.15), { lw: 1, bias: -8, depthAt: v3(-30, 0, 0), grad: [tone(shell, -0.35), shell], gradTo: 9 });
    for (let i = 1; i < 16; i += 2) S.limb([mix(hinge, lo.dome, 0.3), lo.dome, lo.lip[i]], [0.8, 1.6, 1.4], tone(shell, -0.05), { bias: -7.5 + Math.abs(i - 8) * -0.05, lw: 0.6 });
    // The mantle inside, with its little glowing eyes, the teeth along the lower lip, the pearl.
    const gape = open * 18;
    S.ball(v3(0, -9 - gape * 0.35, 0), [R * 0.72, 1.8 + gape * 0.4, W * 0.7], mantle, { bias: -4, shine: 0.45, after: (c, it) => {
      const e = it.e;
      for (let k = 0; k < 22; k++) {
        const a = (k / 22) * TAU, x = e.x + Math.cos(a) * e.rx * 0.8, y = e.y + Math.sin(a) * e.ry * 0.62;
        glow(c, x, y, 2.6, glowC, 0.35 + 0.3 * Math.sin(A.t * 4 + k));
        c.fillStyle = k % 3 ? '#e8fbff' : '#7af0ff'; c.beginPath(); c.arc(x, y, 0.6, 0, TAU); c.fill();
      }
      c.strokeStyle = rgba('#0a3a4a', 0.4); c.lineWidth = S.LW * 0.7;
      for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(e.x, e.y, e.rx * (0.25 + k * 0.15), e.ry * (0.2 + k * 0.12), e.rot, 0, TAU); c.stroke(); }
    } });
    for (let i = 1; i < 16; i++) {
      const p = lo.lip[i], n = add(mix(p, hinge, 0.06), v3(0, -2.4 - open * 1.5, 0));
      S.poly([mix(p, lo.lip[i - 1], 0.35), mix(p, lo.lip[i + 1] || p, 0.35), n], BONE, { lw: 0.5, bias: -3 });
    }
    const pull = lu.on ? 1 : 0;
    const pearl = v3(4, -10 - gape * 0.65, 0);
    S.limb([v3(-6, -6, 0), v3(-1, -9 - gape * 0.4, 0), pearl], [2.6, 1.8, 1.4], tone(mantle, 0.2), { bias: -2 });
    S.ball(pearl, 3.4 + pull * 0.6, '#fff4fa', { bias: -1.5, shine: 0.6, after: (c, it) => { glow(c, it.e.x, it.e.y, 10 + pull * 16 + Math.sin(A.t * 6) * 2, '#ffe0f4', 0.45 + pull * 0.45); } });
    if (pull) S.draw(pearl, (c, q) => { c.strokeStyle = 'rgba(255,230,250,0.5)'; c.lineWidth = S.LW * 1.2; for (let k = 0; k < 3; k++) { const r = ((A.t * 40 + k * 18) % 54) + 6; c.globalAlpha = 1 - r / 60; c.beginPath(); c.ellipse(q.x, q.y + 6, r * 1.3, r * 0.5, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; }, { bias: -1 });
    // The upper shell, fluted, crusted with barnacles and coral, teeth on its lip.
    S.poly([hinge, ...hi.lip], shell, { lw: 1, bias: 6, depthAt: v3(10, -20, 0), grad: [tone(shell, 0.25), tone(shell, -0.2)], gradTo: 9 });
    for (let i = 1; i < 16; i += 2) S.limb([mix(hinge, hi.dome, 0.3), hi.dome, hi.lip[i]], [0.8, 1.8, 1.5], tone(shell, 0.12), { bias: 6.2 + (8 - Math.abs(i - 8)) * 0.02, lw: 0.6 });
    for (let i = 1; i < 16; i++) {
      const p = hi.lip[i], n = add(mix(p, hinge, 0.06), v3(0, 2.4 + open * 1.5, 0));
      S.poly([mix(p, hi.lip[i - 1], 0.35), mix(p, hi.lip[i + 1] || p, 0.35), n], BONE, { lw: 0.5, bias: 5.5 });
    }
    for (const [u, w, s] of [[0.5, -0.4, 1.6], [0.62, 0.3, 1.3], [0.4, 0.55, 1.1], [0.7, -0.1, 1]]) {
      const p = mix(hinge, hi.lip[Math.round(8 + w * 8)], u);
      S.ball(add(p, v3(0, -1, 0)), [s * 1.4, s, s * 1.4], '#c8c0b0', { bias: 7, lw: 0.6, after: (c, it) => { c.fillStyle = '#3a3430'; c.beginPath(); c.arc(it.e.x, it.e.y - it.e.ry * 0.2, it.e.rx * 0.35, 0, TAU); c.fill(); } });
    }
    const cr = mix(hinge, hi.lip[4], 0.55);
    for (let k = 0; k < 4; k++) S.limb([cr, add(cr, v3(-1 + k, -5 - (k % 2) * 2, -2 + k * 1.4)), add(cr, v3(-2 + k * 1.6, -8 - (k % 2) * 3, -3 + k * 2))], [1.1, 0.8, 0.5], coral, { bias: 7.5, lw: 0.6 });
    // Two eyes on stalks over the hinge, looking about.
    for (const sd of [-1, 1]) {
      const base = v3(-14, -10 - open * 8, sd * 6), top = add(base, v3(3 + Math.sin(A.t * 1.7 + sd) * 2, -10 - pull * 3, sd * 3));
      S.limb([base, mix(base, top, 0.5), top], [1.6, 1.2, 1], tone(mantle, 0.1), { bias: 8 });
      S.ball(top, 2.4, '#f4f0e0', { bias: 8.2, after: (c, it) => { glow(c, it.e.x, it.e.y, 6, glowC, 0.4); c.fillStyle = '#0a1a24'; c.beginPath(); c.arc(it.e.x + 0.6, it.e.y, 1.1, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(it.e.x, it.e.y - 0.7, 0.4, 0, TAU); c.fill(); } });
    }
    if (sn.on && sn.k < 0.4) S.draw(v3(10, -8, 0), (c, q) => { c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = S.LW * 2; for (let k = 0; k < 5; k++) { const a = -Math.PI + (k / 4) * Math.PI; c.beginPath(); c.moveTo(q.x + Math.cos(a) * 20, q.y + Math.sin(a) * 9); c.lineTo(q.x + Math.cos(a) * (30 + sn.k * 20), q.y + Math.sin(a) * (14 + sn.k * 8)); c.stroke(); } }, { bias: 12 });
    S.render();
  }

  // ------------------------------------------------------------------ Matuku-tangotango
  /**
   * The ogre of the story of Rata as a monstrous wading bird: legs like stilts, a hunched body in a
   * shaggy cloak of streaked feathers like dry reeds, wings ending in long clawed hands, a crown of
   * reed-plumes, six burning eyes and a beak like a spear. It wades slowly, peering; to strike it draws
   * its long neck back and drives the beak down like a spear.
   */
  function matuku(ctx, P, look, A) {
    const { m, S } = rig(ctx, P, A, { tq: 0.55, rate: 5 });
    const b = blow(A.atk);
    const walking = m.moving !== false && A.atk < 0;
    const g = A.walk * 0.45;
    const tawny = P.skin, dark = P.cloth, buff = P.trim, leg = '#9aa040', beak = '#c8c060';
    const bob = walking ? Math.abs(Math.sin(g * TAU)) * 2 : Math.sin(A.t * 1.1) * 0.6;
    const bf = frame({ x: -2, y: -54 - bob, pitch: 0.45 + b.wind * 0.2 - b.hit * 0.15 });
    // Legs: stilts, the ankle bending back, long toes with claws.
    for (const sd of [-1, 1]) {
      const st = stride(g + (sd > 0 ? 0 : 0.5));
      const hip = bf(-2, 6, sd * 7), ft = v3(walking ? st.ahead * 12 : 0, walking ? -st.lift * 8 : 0, sd * 8);
      const ankle = reach(hip, add(ft, v3(0, -3, 0)), 22, 26, v3(-1, 0, 0));
      S.ball(mix(hip, ankle, 0.2), [7, 9, 6], sd > 0 ? tawny : tone(tawny, -0.15), { bias: sd > 0 ? 1 : -1 }, frame({ pitch: 0.3 }));
      S.limb([hip, ankle, add(ft, v3(0, -3, 0))], [3.6, 2.4, 2.2], sd > 0 ? leg : tone(leg, -0.25), { bias: sd > 0 ? 1.2 : -0.8, after: (c) => { const q = S.at(ankle); c.fillStyle = tone(leg, -0.3); c.beginPath(); c.arc(q.x, q.y, 2.6, 0, TAU); c.fill(); } });
      for (const [dx, dz, l] of [[1, -0.5, 11], [1, 0, 13], [1, 0.5, 11], [-1, 0, 7]]) {
        const tip = add(ft, v3(dx * l, -0.5, dz * l));
        S.limb([add(ft, v3(0, -2, 0)), tip], [1.6, 1], sd > 0 ? leg : tone(leg, -0.25), { bias: sd > 0 ? 1.4 : -0.6, lw: 0.7 });
        claw(S, tip, v3(dx, 0, dz), 3.4, 0.9, TALON, { hook: 0.5, bias: sd > 0 ? 1.5 : -0.5 });
      }
    }
    // The body in its cloak of streaked reed-feathers.
    S.ball(bf(0, 0, 0), [19, 15, 14], tawny, { skin: 'body', shine: 0.2 }, bf);
    S.ball(bf(10, 4, 0), [11, 12, 12], buff, { skin: 'body', shine: 0.2 }, bf);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU, ca = Math.cos(a), sa = Math.sin(a);
      const top = bf(4 + ca * 10, -6, sa * 12), tip = add(top, v3(ca * 6 - 4, 26 + Math.abs(Math.sin(i * 2.3)) * 6, sa * 7 + (walking ? Math.sin(g * TAU + i) : 0)));
      feather3(S, top, tip, 4.2, i % 3 ? tawny : dark, buff, Math.max(0, ca) * 3 - 1);
    }
    S.draw(bf(16, 6, 0), (c) => {
      if (S.faces(bf.dir(1, 0.3, 0)) < 0.05) return;
      c.strokeStyle = rgba('#3a2a1a', 0.7); c.lineWidth = S.LW * 1.2; c.lineCap = 'round';
      for (let j = -3; j <= 3; j++) { const q0 = S.at(bf(15 - Math.abs(j) * 0.6, -4, j * 3)), q1 = S.at(bf(13 - Math.abs(j) * 0.6, 12, j * 3.2)); c.beginPath(); c.moveTo(q0.x, q0.y); c.lineTo(q1.x, q1.y); c.stroke(); }
    }, { bias: 9 });
    // Wings folded down its sides, ending in long clawed hands.
    for (const sd of [-1, 1]) {
      const sh = bf(6, -8, sd * 13), wr = add(sh, v3(8 + b.wind * 4, 24 - b.wind * 8, sd * 4)), back = sd > 0 ? 2 : -2;
      S.limb([sh, mix(sh, wr, 0.5), wr], [6, 5, 3], dark, { bias: back });
      for (let k = 0; k < 5; k++) feather3(S, mix(sh, wr, 0.2 + k * 0.18), add(mix(sh, wr, 0.2 + k * 0.18), v3(-12, 12 + k, sd * 1.5)), 4.4, k % 2 ? tawny : dark, buff, back + 0.2);
      for (let k = -1; k <= 1; k++) {
        const f1 = add(wr, v3(4, 3, sd * k * 2)), f2 = add(f1, v3(3, 4 + b.hit * 2, sd * k * 1.4));
        S.limb([wr, f1, f2], [1.2, 1, 0.8], leg, { bias: back + 0.6, lw: 0.6 });
        claw(S, f2, v3(0.4, 1, 0), 3, 0.8, TALON, { hook: 0.2, bias: back + 0.7 });
      }
    }
    // Neck: long and shaggy; drawn back to strike, then driven down like a spear.
    const n0 = bf(15, -10, 0);
    const reachK = b.hit, coil = b.wind;
    const head = add(n0, v3(6 - coil * 10 + reachK * 26, -26 + coil * 4 + reachK * 18, 0));
    const mid = add(mix(n0, head, 0.5), v3(-4 - coil * 6 + reachK * 4, -4, 0));
    S.limb([n0, mid, head], [8, 6, 5], tawny, { skin: 'body' });
    for (let i = 0; i < 8; i++) { const p = mix(n0, head, 0.2 + i * 0.09); feather3(S, add(p, v3(-1, 0, (i % 2 ? 1 : -1) * 3)), add(p, v3(-3, 9, (i % 2 ? 1 : -1) * 5)), 3, i % 2 ? dark : tawny, buff, 0.5); }
    // Head: six eyes, a crown of reed-plumes, the spear of a beak.
    const hf = frame({ x: head.x, y: head.y, z: head.z, yaw: Math.sin(A.t * 0.8 + A.seed) * 0.2 * (walking ? 0.4 : 1), pitch: -0.1 - reachK * 0.7 + coil * 0.3 });
    S.ball(hf(0, 0, 0), [8, 6.6, 6.4], tawny, { skin: 'head', shine: 0.25 }, hf);
    S.ball(hf(3, 1.6, 0), [5, 4, 4.6], buff, { skin: 'head' }, hf);
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) eye3(S, hf(3.6 - k * 2.4, -2.6 + k * 1.3, sd * (4.2 + k * 0.4)), hf.dir(0.5, -0.1, sd), 1 - k * 0.12, P.eye, { slit: true, glowK: 2.8, bias: 1.6 });
    for (let k = 0; k < 6; k++) { const a = -0.6 + k * 0.24; feather3(S, hf(-3, -4, (k - 2.5) * 1.2), hf(-3 - Math.cos(a) * 16, -6 - Math.sin(-a) * 6 - 4 + Math.sin(A.t * 2 + k) * 1.2, (k - 2.5) * 2.6), 2.6, k % 2 ? dark : buff, null, -0.5); }
    S.limb([hf(6, -0.6, 0), hf(18, 0.6, 0), hf(30, 2.2, 0)], [2.8, 1.6, 0.2], beak, { bias: 1.2, shine: 0.5 });
    S.limb([hf(6, 1.8, 0), hf(17, 2.4 + b.wind * 1.5, 0), hf(27, 2.8 + b.wind * 2, 0)], [1.8, 1, 0.2], tone(beak, -0.2), { bias: 1 });
    S.render();
  }

  // ------------------------------------------------------------------ the Tipua's wall
  /** Lava stones in three courses, across the path, moss on the top. */
  function stonewall(ctx, P, look, A) {
    const { S } = rig(ctx, P, A, { yaw: Math.PI / 2, phi: 0.42 });
    const rnd = (i) => { const x = Math.sin(i * 12.9898 + (A.seed % 7) * 78.233) * 43758.5453; return x - Math.floor(x); };
    const rows = [5, 4, 3];
    let i = 0;
    for (let r = 0; r < rows.length; r++) {
      const n = rows[r];
      for (let j = 0; j < n; j++, i++) {
        const z = (j - (n - 1) / 2) * 9.2 + (rnd(i) - 0.5) * 1.2, y = -4.6 - r * 8 - (rnd(i + 40) - 0.5) * 0.8, x = (rnd(i + 80) - 0.5) * 1.6 - r * 0.6;
        const col = [BASALT, '#6a6460', '#4e4844', '#56504c'][(i + r) % 4];
        S.ball(v3(x, y, z), [5.4 - r * 0.5, 4.6 - r * 0.2, 5 + rnd(i + 3) * 0.8], col, { shine: 0.22, dark: -0.45, after: (c, it) => {
          const e = it.e; c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = S.LW * 0.7;
          c.beginPath(); c.arc(e.x - e.rx * 0.15, e.y - e.ry * 0.1, e.rx * 0.55, Math.PI * 1.1, Math.PI * 1.6); c.stroke();
          c.fillStyle = 'rgba(0,0,0,0.25)'; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(e.x + (rnd(i * 3 + k) - 0.5) * e.rx, e.y + (rnd(i * 5 + k) - 0.3) * e.ry * 0.8, 0.45, 0, TAU); c.fill(); }
        } });
        if (r === rows.length - 1 || rnd(i + 9) > 0.7) S.ball(v3(x - 0.5, y - 3.8 + r * 0.2, z + (rnd(i + 5) - 0.5) * 3), [2.6, 1.2, 2.8], MOSS, { bias: 1, lw: 0.6, shine: 0.35 });
      }
    }
    // (Chips at its foot.)
    for (let k = 0; k < 4; k++) S.ball(v3(5 + rnd(k + 20) * 3, -0.6, (rnd(k + 30) - 0.5) * 36), [1.1, 0.7, 1], '#6a6460', { bias: 2, lw: 0.5 });
    S.render();
  }

  // ------------------------------------------------------------------ Maeroero
  /**
   * A wild giant of the mountain forests: hunched, long-armed, hidden in a mantle of long hair from
   * which only a dark face and two burning eyes look out, with long pale nails. To hurl, it heaves a
   * boulder up over its head with both hands and flings it the length of the field.
   */
  function maeroero(ctx, P, look, A) {
    const { m, S } = rig(ctx, P, A, { tq: 0.5 });
    const hu = busy(m, 'hurl');
    const b = blow(A.atk);
    const walking = m.moving !== false && !hu.on && A.atk < 0;
    const g = A.walk * 0.7;
    const bob = walking ? Math.abs(Math.sin(g * TAU)) * 1.2 : Math.sin(A.t * 1.6) * 0.4;
    const hair = P.cloth, hairL = tone(P.cloth, 0.22), grey = '#8a7a68', skin = P.skin, nail = '#e8dcc0';
    const heave = hu.on ? (m.stage === 'wind' ? hu.wind : 1 - ease(hu.act)) : 0, fling = hu.on && m.stage === 'act' ? hu.act : 0;
    const lean = 0.3 - heave * 0.35 + fling * 0.45;
    // Legs: thick under the hair, long-nailed feet.
    for (const sd of [-1, 1]) {
      const st = stride(g + (sd > 0 ? 0 : 0.5));
      const hip = v3(-1, -13 - bob, sd * 4.6), foot = v3(walking ? st.ahead * 5 : 0, walking ? -st.lift * 3 : 0, sd * 5.6);
      const knee = reach(hip, foot, 7, 7, v3(1, 0, sd * 0.25));
      S.limb([hip, knee, add(foot, v3(0, -1.4, 0))], [3.6, 2.9, 2.3], sd > 0 ? hair : tone(hair, -0.15));
      S.ball(add(foot, v3(1.4, -1, 0)), [3.4, 1.5, 2.4], skin);
      for (let k = -1; k <= 1; k++) claw(S, add(foot, v3(4.2, -0.5, k * 1.3)), v3(1, 0, k * 0.2), 2.2, 0.55, nail, { hook: 0.4, bias: 0.4 });
    }
    // Body: hunched forward.
    const bf = frame({ x: -1, y: -25 - bob, pitch: -lean });
    S.ball(bf(0, 0, 0), [8.5, 11, 9], hair, { skin: 'body', shine: 0.15 }, bf);
    S.ball(bf(1.5, -8, 0), [7.5, 5.5, 9.8], hair, { skin: 'body', shine: 0.15 }, bf);
    // Head, forward of the shoulders, and its face looking out of the hair.
    const hf = frame({ x: 0, y: -10.5, z: 0, pitch: lean * 0.6 + heave * 0.35 - fling * 0.2 }, frame({ x: 4.5, pitch: 0 }, bf));
    S.ball(hf(0, 0, 0), [6, 6.4, 6], hair, { skin: 'body' }, hf);
    S.ball(hf(4.4, 1.1, 0), [2.4, 4.4, 3.7], skin, { bias: 0.6 }, hf);
    for (const sd of [-1, 1]) eye3(S, hf(6.3, -0.6, sd * 1.55), hf.dir(1, -0.1, sd * 0.35), 1.05, P.eye, { brow: true, browSide: -sd, bias: 1.4 });
    S.draw(hf(6.6, 3, 0), (c, q) => {
      if (S.faces(hf.dir(1, 0, 0)) < 0.15) return;
      const open = 0.5 + heave * 2.2 + b.wind * 1.5;
      c.fillStyle = '#2a0e0a'; c.beginPath(); c.ellipse(q.x, q.y, 1.9, open * 0.8, 0, 0, TAU); c.fill();
      if (open > 1.2) { c.fillStyle = BONE; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(q.x + s * 1.2, q.y - open * 0.7); c.lineTo(q.x + s * 0.7, q.y - open * 0.2); c.lineTo(q.x + s * 0.3, q.y - open * 0.7); c.fill(); } }
    }, { bias: 1.4 });
    // The mantle of hair: long locks from the crown and shoulders down past its knees, swaying, parted at the face.
    const sway = walking ? Math.sin(g * TAU) : Math.sin(A.t * 1.3);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU + 0.17, ca = Math.cos(a), sa = Math.sin(a);
      if (Math.abs(Math.atan2(sa, ca)) < 0.6) continue;
      const crown = hf(ca * 3.6 - 0.5, -5.2 + Math.abs(sa) * 1.6, sa * 4.2);
      const p1 = add(crown, v3(ca * 6 - 1, 7, sa * 6));
      const p2 = add(p1, v3(ca * 3 - 1.5 - lean * 2, 10, sa * 3.5 + sway * 0.8));
      const p3 = add(p2, v3(ca * 1.5 - 1.5 + sway * 0.5, 9 - Math.abs(ca) * 2, sa * 1.6 + sway * 1.4));
      const col = i % 5 === 2 ? grey : i % 2 ? hair : hairL;
      S.limb([crown, p1, p2, p3], [2.2, 3, 2.5, 0.6], col, { lw: 0.8, shine: 0.25, bias: 0.4 + Math.max(0, ca) * 2 });
    }
    // (A beard of the same hair from under the face.)
    for (let i = -2; i <= 2; i++) {
      const a = hf(5.2, 4.6, i * 1.2), e = add(a, v3(2 + sway * 0.4, 9 - Math.abs(i) * 1.5, i * 1.4));
      S.limb([a, mix(a, e, 0.5), e], [1.4, 1.3, 0.4], i % 2 ? hairL : hair, { lw: 0.7, bias: 2.2 });
    }
    // Arms: down past its knees, swinging; raised with a boulder over its head to hurl.
    const sh = (sd) => bf(2, -9, sd * 9);
    const boulderAt = hu.on && m.stage === 'wind' ? mix(bf(12, 6, 0), bf(2, -28, 0), heave) : mix(bf(2, -28, 0), bf(22, -18, 0), fling);
    for (const sd of [-1, 1]) {
      let hand;
      if (hu.on && (m.stage === 'wind' || fling < 0.45)) hand = add(boulderAt, v3(-0.5, 2.4, sd * 4.2));
      else if (hu.on) hand = mix(add(boulderAt, v3(0, 2.4, sd * 4.2)), add(bf(12, 8, sd * 7), v3(0, 0, 0)), clamp((fling - 0.45) / 0.55, 0, 1));
      else if (A.atk >= 0 && sd < 0) hand = mix(bf(2, -14, sd * 11), bf(16, 6, sd * 4), b.hit);
      else hand = add(bf(5 + (walking ? Math.sin(g * TAU + (sd > 0 ? 0 : Math.PI)) * 4 : 0), 12, sd * 11), v3(0, 0, 0));
      const elbow = reach(sh(sd), hand, 9, 9, v3(-0.6, 0.4, sd));
      S.limb([sh(sd), elbow, hand], [3.4, 2.9, 2.3], sd > 0 ? hair : tone(hair, -0.12), { bias: sd > 0 ? 1.2 : 0 });
      S.ball(hand, [2.4, 2.2, 2.2], skin, { bias: sd > 0 ? 1.4 : 0.2 });
      for (let k = -1; k <= 2; k++) claw(S, add(hand, v3(1.6, 1.2, sd * k * 0.9)), v3(0.7, 0.7, sd * k * 0.15), 3.4, 0.55, nail, { bias: sd > 0 ? 1.6 : 0.4 });
    }
    if (hu.on && fling < 0.45) boulder3(S, boulderAt, 5, A.t, 2);
    S.render();
  }
  /** A boulder at c, r across: lava rock, lumpy, a crack of old fire glowing in it. */
  function boulder3(S, c, r, t, bias = 0) {
    const f = frame({ yaw: t * 1.1, roll: t * 0.7 });
    S.ball(c, [r, r * 0.88, r * 0.94], '#6e645c', { bias, shine: 0.25, dark: -0.5, skin: 'rock' + bias }, f);
    const lumps = [[0.6, -0.5, 0.4, 0.5], [-0.6, 0.3, 0.5, 0.45], [0.2, 0.6, -0.6, 0.5], [-0.3, -0.6, -0.5, 0.42]];
    for (const [x, y, z, s] of lumps) { const d = f.dir(x, y, z); S.ball(add(c, v3(d.x * r * 0.75, d.y * r * 0.75, d.z * r * 0.75)), r * s, '#5e554e', { bias, shine: 0.2, dark: -0.5, skin: 'rock' + bias }, f); }
    S.draw(c, (ctx, q) => {
      ctx.strokeStyle = 'rgba(255,140,60,0.55)'; ctx.lineWidth = S.LW * 1.1; ctx.lineCap = 'round';
      const a = t * 1.1;
      ctx.beginPath(); ctx.moveTo(q.x + Math.cos(a) * r * 0.6, q.y + Math.sin(a) * r * 0.3); ctx.lineTo(q.x + Math.cos(a + 2) * r * 0.2, q.y + Math.sin(a + 2) * r * 0.5); ctx.lineTo(q.x + Math.cos(a + 3) * r * 0.55, q.y + Math.sin(a + 3) * r * 0.2); ctx.stroke();
    }, { bias: bias + r * 0.8 });
  }
  /** The Maeroero's boulder in flight (the thrown-object code turns it as it goes). */
  function boulder(ctx, P, look, A) {
    const { S } = rig(ctx, P, A, { yaw: 0.8, phi: 0.3 });
    boulder3(S, v3(0, -9, 0), 8.5, A.t, 0);
    S.render();
  }

  // ------------------------------------------------------------------ Moʻo
  /**
   * A great water lizard: low and long, wet and gleaming, a soft crest down its back and a frill behind
   * its jaw, swimming along the ground with its whole body. Leaping, it stretches out flat, legs swept
   * back, scattering water.
   */
  function moo(ctx, P, look, A) {
    const { m, S } = rig(ctx, P, A, { tq: 0.45 });
    const lp = busy(m, 'leap');
    const b = blow(A.atk);
    const walking = m.moving !== false && A.atk < 0 && !lp.on;
    const g = A.walk * 0.9;
    const skin = P.skin, skinD = tone(skin, -0.25), crest = P.trim, belly = tone(skin, 0.38);
    const N = 11, xs = [17, 12.5, 8.5, 4.5, 0.5, -3.5, -8, -13, -18.5, -24, -30], rs = [2.3, 3.9, 3.5, 4.7, 5.3, 5.2, 4.5, 3.5, 2.5, 1.5, 0.5];
    const arch = lp.on ? Math.sin(lp.k * Math.PI) : 0;
    const spine = [];
    for (let i = 0; i < N; i++) {
      const wave = (walking ? 1 : 0.25) * Math.sin(g * TAU * 1 - i * 0.62) * (0.4 + i * 0.32) * (lp.on ? 0.2 : 1);
      const lunge = i < 3 ? b.hit * 5 - b.wind * 2 : 0;
      spine.push(v3(xs[i] + lunge, -6.4 - (i < 2 ? 1.3 : 0) + (i > 7 ? (i - 7) * 1.3 : 0) - arch * Math.sin((i / (N - 1)) * Math.PI) * 4, wave));
    }
    // Legs: splayed out to the sides, diagonal pairs together, three long toes each.
    const legs = [[3, 1, 0], [3, -1, 0.5], [6, 1, 0.5], [6, -1, 0]];
    for (const [i, sd, ph] of legs) {
      const root = add(spine[i], v3(0, 1.2, sd * 3.4));
      const st = stride(g + ph);
      let foot = v3(root.x + (walking ? st.ahead * 4.2 : 0), walking ? -st.lift * 2.4 : 0, root.z + sd * 6.6);
      if (lp.on) foot = add(root, v3(i < 5 ? -2 : -7, 3 - arch * 1.5, sd * 4));
      const knee = reach(root, foot, 5.2, 5.6, v3(0, -1, sd * 0.8));
      S.limb([root, knee, foot], [2.1, 1.6, 1.2], sd > 0 ? skin : skinD, { bias: sd > 0 ? 0.5 : -0.5 });
      for (let k = -1; k <= 1; k++) S.limb([foot, add(foot, v3(2.3 + k * 0.2, 0.4, sd * 0.2 + k * 1.5))], [0.8, 0.5], sd > 0 ? skin : skinD, { bias: sd > 0 ? 0.6 : -0.4, lw: 0.7 });
    }
    // Body: one long shape from neck to tail tip, a pale belly under it, pale spots along the flanks.
    S.limb(spine.slice(2), rs.slice(2), skin, { skin: 'body', shine: 0.4 });
    S.limb(spine.slice(2, 9).map((p, i) => add(p, v3(0, rs[i + 2] * 0.45, 0))), rs.slice(2, 9).map((r) => r * 0.62), belly, { skin: 'body', line: false, flat: true });
    for (let i = 3; i <= 8; i++) for (const sd of [-1, 1]) {
      const n = v3(0, -0.45, sd * 0.9);
      if (S.faces(n) < 0.15) continue;
      const p = add(spine[i], v3(0, -rs[i] * 0.45, sd * rs[i] * 0.82));
      S.draw(p, (c, q) => { c.fillStyle = 'rgba(220,255,230,0.6)'; c.beginPath(); c.ellipse(q.x, q.y, 0.9, 0.6, 0, 0, TAU); c.fill(); }, { bias: 6 });
    }
    // (A wet sheen along its back.)
    S.draw(spine[5], (c) => { c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = S.LW * 1.1; c.lineCap = 'round'; c.beginPath(); for (let i = 3; i <= 9; i++) { const q = S.at(add(spine[i], v3(0, -rs[i] * 0.85, 0))); if (i === 3) c.moveTo(q.x, q.y); else c.lineTo(q.x, q.y); } c.stroke(); }, { bias: 7 });
    // The crest: soft spines down its back, see-through at the edges.
    for (let i = 2; i <= 8; i++) {
      const base = add(spine[i], v3(0, -rs[i] * 0.9, 0)), h = [2.6, 3.4, 3.8, 3.6, 3.2, 2.6, 2][i - 2];
      S.poly([add(base, v3(1.4, 0.4, 0)), add(base, v3(-0.6, -h, 0)), add(base, v3(-1.8, 0.4, 0))], crest, { lw: 0.6, alpha: 0.85, bias: 0.8, grad: [crest, tone(skin, -0.1)], gradTo: 1 });
    }
    // Head: a long flat skull, the jaw opening to bite, eyes high on the sides, a frill behind the jaw.
    const dir = { x: spine[1].x - spine[2].x, y: spine[1].y - spine[2].y, z: spine[1].z - spine[2].z };
    const hf = frame({ x: spine[1].x, y: spine[1].y, z: spine[1].z, yaw: Math.atan2(dir.z, dir.x), pitch: b.wind * 0.25 - b.hit * 0.1 + arch * 0.25 });
    S.ball(hf(0, 0, 0), [4.8, 3.1, 3.7], skin, { skin: 'body', shine: 0.4 }, hf);
    S.ball(hf(4.4, 0.4, 0), [3.6, 2.1, 2.6], skin, { skin: 'body', shine: 0.4 }, hf);
    const jawOpen = b.wind * 0.6 + b.hit * 0.2 + arch * 0.3;
    const jf = frame({ x: -0.5, y: 1.4, pitch: -jawOpen }, hf);
    S.ball(jf(3.6, 0.6, 0), [4.4, 1.2, 2.6], belly, { bias: -0.6 }, jf);
    if (jawOpen > 0.15) S.ball(hf(3.8, 1.6, 0), [3.2, 0.9 + jawOpen * 1.5, 1.9], '#8a2a32', { bias: -0.3, flat: true, lw: 0.5 }, hf);
    for (const sd of [-1, 1]) {
      eye3(S, hf(1.4, -1.9, sd * 2.4), hf.dir(0.2, -0.5, sd), 0.95, P.eye, { slit: true, glowK: 2.2 });
      const fr = [hf(-1.6, 0.6, sd * 3.2), hf(-4.6, -2.6, sd * 5.4), hf(-5.6, 0.4, sd * 6.2), hf(-4.8, 3.4, sd * 5.2), hf(-1.2, 2.2, sd * 3)];
      S.poly(fr, crest, { lw: 0.6, alpha: 0.8, bias: sd * 0.6, grad: [tone(crest, -0.2), crest], gradTo: 2, after: (c) => { c.strokeStyle = rgba('#1c4434', 0.6); c.lineWidth = S.LW * 0.5; c.beginPath(); for (let k = 1; k < 4; k++) { const q0 = S.at(fr[0]), q1 = S.at(fr[k]); c.moveTo(q0.x, q0.y); c.lineTo(q1.x, q1.y); } c.stroke(); } });
      S.draw(hf(7.6, -0.6, sd * 0.9), (c, q) => { c.fillStyle = '#10241c'; c.beginPath(); c.arc(q.x, q.y, 0.4, 0, TAU); c.fill(); }, { bias: 1.2 });
    }
    if (lp.on || walking) drips(S, spine[5], A.t, lp.on ? 6 : 3, 4);
    if (lp.on) S.draw(spine[9], (c, q) => { c.strokeStyle = 'rgba(180,240,255,0.5)'; c.lineWidth = S.LW * 1.4; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(q.x - 4 - k * 3, q.y + 2, 3 + k * 2, -0.4, 0.9); c.stroke(); } }, { bias: -5 });
    S.render();
  }

  // ------------------------------------------------------------------ Hotupuku
  /**
   * A taniwha of the old stories: a lizard as long as a war canoe, crested down its back like a tuatara,
   * plated with bony studs, so old that moss and a fern grow on it. It lumbers, its great head low; its
   * bite opens a jaw full of teeth; its tail sweeps round in a wide arc.
   */
  function hotupuku(ctx, P, look, A) {
    const { m, S } = rig(ctx, P, A, { tq: 0.6, rate: 3 });
    const tl = busy(m, 'tail');
    const b = blow(A.atk);
    const walking = m.moving !== false && A.atk < 0 && !tl.on;
    const g = A.walk * 0.35;
    const skin = P.skin, skinD = tone(skin, -0.28), crest = P.trim, stud = tone(skin, -0.22), belly = tone(skin, 0.3);
    const xs = [58, 47, 37, 26, 13, 0, -13, -26, -40, -54, -68, -82, -95, -106], rs = [7, 11, 12.5, 17, 20, 21, 20, 18, 14, 11, 8, 5.5, 3.2, 1.2];
    const N = xs.length;
    // (The tail: a slow swish walking; coiled to one side to wind up, then swept hard to the other.)
    const sweep = tl.on ? (m.stage === 'wind' ? tl.wind : 1 - 2 * ease(tl.act)) : 0;
    const spine = [];
    for (let i = 0; i < N; i++) {
      const tk = Math.max(0, (i - 6) / (N - 7));
      const swish = (walking ? Math.sin(g * TAU - i * 0.4) * 2.4 : Math.sin(A.t * 0.8 - i * 0.3) * 1.2) * (0.3 + tk * 2);
      const tz = sweep * tk * tk * 60;
      const tx = Math.abs(sweep) * tk * tk * 22;
      const lunge = i < 3 ? b.hit * 9 - b.wind * 3 : 0;
      spine.push(v3(xs[i] + lunge + tx, -26 + (i < 2 ? 2 : 0) + tk * 16 + (walking ? Math.sin(g * TAU * 2) * 0.8 : 0), swish + tz));
    }
    // Legs: four, thick, elbows out, three hooked claws a foot.
    const legs = [[3, 1, 0], [3, -1, 0.5], [7, 1, 0.5], [7, -1, 0]];
    for (const [i, sd, ph] of legs) {
      const root = add(spine[i], v3(0, 4, sd * rs[i] * 0.7));
      const st = stride(g + ph);
      const foot = v3(root.x + (walking ? st.ahead * 9 : 0), walking ? -st.lift * 5 : 0, root.z + sd * 11);
      const knee = reach(root, foot, 14, 14, v3(i < 5 ? -0.3 : 0.4, -1, sd * 1.2));
      S.limb([root, knee, add(foot, v3(0, -3, 0))], [8, 6.4, 5.2], sd > 0 ? skin : skinD, { bias: sd > 0 ? 2 : -2, shine: 0.3 });
      S.ball(add(foot, v3(2.6, -2.4, 0)), [7, 3, 6], sd > 0 ? skin : skinD, { bias: sd > 0 ? 2.5 : -1.5 });
      for (let k = -1; k <= 1; k++) claw(S, add(foot, v3(8.4, -1.6, k * 3.4)), v3(1, 0, k * 0.25), 4.6, 1.3, BONE, { hook: 0.4, bias: sd > 0 ? 3 : -1 });
    }
    // Body: one shape from neck to tail tip, a pale belly, rows of bony studs down each flank.
    S.limb(spine.slice(2), rs.slice(2), skin, { skin: 'body', shine: 0.28 });
    S.limb(spine.slice(3, 10).map((p, i) => add(p, v3(0, rs[i + 3] * 0.5, 0))), rs.slice(3, 10).map((r) => r * 0.6), belly, { skin: 'body', line: false, flat: true });
    for (let i = 3; i <= 11; i++) for (const sd of [-1, 1]) for (const row of [0.55, 0.85]) {
      const n = v3(0, -row, sd * (1 - row * 0.5));
      if (S.faces(n) < -0.05) continue;
      S.ball(add(spine[i], v3(0, -rs[i] * row * 0.9, sd * rs[i] * (1.02 - row * 0.45))), [Math.max(0.8, rs[i] * 0.12), Math.max(0.5, rs[i] * 0.07), Math.max(0.8, rs[i] * 0.1)], stud, { bias: 3, lw: 0.5, shine: 0.3 });
    }
    // The crest: a row of pale spines from the nape to the tail, tallest over the shoulders.
    for (let i = 2; i <= 12; i++) {
      const base = add(spine[i], v3(0, -rs[i] * 0.95, 0)), h = [9, 12, 14, 13, 12, 10.5, 9, 7.5, 6, 4.5, 3][i - 2];
      const lean = -h * 0.45;
      S.poly([add(base, v3(3, 1.5, 0)), add(base, v3(lean, -h, 0)), add(base, v3(-3.4, 1.5, 0))], crest, { lw: 0.9, bias: 1.5, grad: [tone(crest, 0.3), tone(crest, -0.35)], gradTo: 2 });
    }
    // Moss and a curled fern on its back, so old it is.
    for (const [i, dz, r] of [[4, 6, 5], [5, -5, 6], [8, 3, 4.5]]) {
      const p = add(spine[i], v3(0, -rs[i] * 0.85, dz));
      S.ball(p, [r, r * 0.45, r * 0.9], MOSS, { bias: 2, shine: 0.35, after: (c, it) => { c.fillStyle = 'rgba(200,240,140,0.6)'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(it.e.x + Math.cos(k * 2.3) * it.e.rx * 0.5, it.e.y + Math.sin(k * 1.9) * it.e.ry * 0.5, 0.6, 0, TAU); c.fill(); } } });
    }
    const fern = add(spine[5], v3(0, -rs[5] * 0.9, -5));
    S.draw(fern, (c, q) => {
      c.strokeStyle = '#3a6a2a'; c.lineWidth = S.LW * 1.4; c.lineCap = 'round';
      const sw = Math.sin(A.t * 1.2) * 0.12;
      c.beginPath(); let x = q.x, y = q.y, a = -1.9 + sw; c.moveTo(x, y);
      const pts = [];
      for (let k = 0; k < 9; k++) { a += 0.28; x += Math.cos(a) * 2.4; y += Math.sin(a) * 2.4; c.lineTo(x, y); pts.push([x, y, a]); }
      c.stroke();
      c.fillStyle = '#5a9a3a';
      for (const [px, py, pa] of pts.slice(0, 7)) for (const s of [-1, 1]) { c.beginPath(); c.ellipse(px + Math.cos(pa + s * 1.6) * 1.6, py + Math.sin(pa + s * 1.6) * 1.6, 1.5, 0.6, pa + s * 1.2, 0, TAU); c.fill(); }
    }, { bias: 4 });
    // Head: broad and flat, a heavy brow over deep-set eyes, a jaw full of teeth, steam when it rages.
    const dir = { x: spine[1].x - spine[3].x, z: spine[1].z - spine[3].z };
    const hf = frame({ x: spine[1].x, y: spine[1].y, z: spine[1].z, yaw: Math.atan2(dir.z, dir.x), pitch: b.wind * 0.25 - b.hit * 0.1 + Math.sin(A.t * 0.6) * 0.04 });
    S.ball(hf(-3, -1, 0), [14, 9.5, 12.5], skin, { skin: 'body', shine: 0.3 }, hf);
    S.ball(hf(9, -0.4, 0), [9, 5.4, 8], skin, { skin: 'body', shine: 0.3 }, hf);
    // (Sam, 8 Dec: its eyes and mouth were off. The lower jaw is now part of the head's outline, the mouth
    // a line along the seam with the teeth on it, and the eyes sit high and forward where you can see them.)
    const jawOpen = b.wind * 0.55 + b.hit * 0.15;
    const jf = frame({ x: -2, y: 3.4, pitch: -jawOpen }, hf);
    if (jawOpen > 0.1) S.ball(hf(7, 4.6, 0), [10, 1.5 + jawOpen * 8, 7], '#7a2028', { bias: 0.6, flat: true, lw: 0.6 }, hf);
    S.ball(jf(9.5, 1.3, 0), [12, 2.9, 8.4], tone(skin, -0.05), { skin: 'body' }, jf);
    S.ball(jf(8, 2.9, 0), [9.5, 1.1, 6], belly, { bias: 0.2, lw: 0.4 }, jf);
    const seam = (sd) => [hf(-1, 3.3, sd * 9.4), hf(5, 3.8, sd * 8.6), hf(11, 3.9, sd * 7), hf(15.5, 3.7, sd * 4), hf(18, 3.5, 0)];
    S.draw(hf(17, 3.6, 0), (c) => {
      c.strokeStyle = '#14201a'; c.lineWidth = S.LW * 1.1; c.lineCap = 'round'; c.lineJoin = 'round';
      for (const sd of [-1, 1]) {
        if (S.faces(hf.dir(0.35, 0.1, sd)) < -0.25) continue;
        const q = seam(sd).map((p) => S.at(p));
        c.beginPath(); c.moveTo(q[0].x, q[0].y); for (let i = 1; i < q.length; i++) c.lineTo(q[i].x, q[i].y); c.stroke();
      }
    }, { bias: 3 });
    for (const sd of [-1, 1]) {
      // (Teeth along the seam of each side, pointing down, and up from the lower jaw when it gapes.)
      if (S.faces(hf.dir(0.35, 0.1, sd)) > -0.25) for (let k = 0; k < 6; k++) {
        const p = hf(2 + k * 2.7, 3.9, sd * (8.9 - k * 0.95));
        S.poly([add(p, v3(-0.8, -0.2, 0)), add(p, v3(0.8, -0.2, 0)), add(p, v3(0, 2 + jawOpen * 2, 0))], BONE, { lw: 0.45, bias: 3.1 });
        if (jawOpen > 0.15 && k % 2) { const q = jf(3 + k * 2.7, 0.2, sd * (8.2 - k * 0.95)); S.poly([add(q, v3(-0.7, 0, 0)), add(q, v3(0.7, 0, 0)), add(q, v3(0, -1.8, 0))], BONE, { lw: 0.45, bias: 2.6 }); }
      }
      S.ball(hf(4.6, -6.4, sd * 5.4), [4.4, 1.7, 2.6], tone(skin, -0.12), { bias: 1.2, shine: 0.35 }, hf);
      eye3(S, hf(6.6, -4.3, sd * 5.6), hf.dir(0.8, -0.45, sd * 0.55), 2.1, P.eye, { slit: true, glowK: m.enraged ? 5 : 3, bias: 2.5 });
      S.draw(hf(16.5, -2.4, sd * 2.6), (c, q) => { c.fillStyle = '#1a2a22'; c.beginPath(); c.ellipse(q.x, q.y, 0.9, 0.6, 0, 0, TAU); c.fill(); if (m.enraged || (m.phase || 0) > 0) { glow(c, q.x, q.y - 4 - ((A.t * 6) % 6), 4, '#ffffff', 0.5); } }, { bias: 2 });
    }
    if (tl.on && m.stage === 'act') S.draw(spine[N - 3], (c, q) => { c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = S.LW * 3; c.lineCap = 'round'; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(q.x, q.y - 6, 30 + k * 10, -0.5 - tl.act, 0.6 - tl.act * 0.4); c.stroke(); } }, { bias: 10 });
    S.render();
  }

  // ------------------------------------------------------------------ Pouākai
  /**
   * The giant bird of prey of the old stories: a dark-brown eagle bigger than a man, its breast barred
   * cream and brown, a hooked beak of yellow horn, a fierce brow over amber eyes, thighs feathered to
   * the knee, bare yellow feet and black talons like hooks. Walking it half-opens its wings to balance;
   * diving it spreads them wide and beats down; striking it rakes forward with one foot.
   */
  function pouakai(ctx, P, look, A) {
    const { m, S } = rig(ctx, P, A, { tq: 0.55, rate: 9 });
    const dv = busy(m, 'dive');
    const b = blow(A.atk);
    const air = clamp(m.air || 0, 0, 1.2);
    const walking = m.moving !== false && A.atk < 0 && !dv.on;
    const g = A.walk * 0.7;
    const brown = P.skin, dark = P.cloth, cream = P.trim, foot = '#d8b040';
    const hop = walking ? Math.abs(Math.sin(g * TAU)) * 2.2 : 0;
    const open = dv.on ? 0.55 + 0.45 * dv.wind : walking ? 0.18 + 0.1 * Math.abs(Math.sin(g * TAU)) : air > 0.05 ? 1 : 0.08;
    const beat = dv.on || air > 0.05 ? Math.sin(A.t * 11) * (dv.on && m.stage === 'act' ? 0.15 : 0.6) : walking ? Math.sin(g * TAU * 2) * 0.12 : 0;
    const pitch = 0.95 - (dv.on ? 0.55 * dv.wind : 0) - b.wind * 0.15 + b.hit * 0.25;
    const bf = frame({ x: 0, y: -46 - hop, pitch });
    // Legs: feathered thighs, bare scaled shins, four toes with black hooked talons; one rakes forward to strike.
    for (const sd of [-1, 1]) {
      const st = stride(g + (sd > 0 ? 0 : 0.5));
      const strike = sd < 0 ? b.hit : 0;
      const hip = bf(-6, 6, sd * 7.5);
      let ft = v3(walking ? st.ahead * 7 : 0, walking ? -st.lift * 4 : 0, sd * 9);
      if (strike > 0) ft = mix(ft, v3(24, -16, sd * 4), strike);
      if (b.wind > 0 && sd < 0) ft = mix(ft, v3(-6, -10, sd * 8), b.wind);
      if (dv.on) ft = mix(ft, m.stage === 'act' ? v3(20, -8, sd * 7) : v3(-10, -22 + hop, sd * 6), dv.wind);
      const knee = reach(hip, add(ft, v3(0, -2, 0)), 17, 20, v3(1, 0, sd * 0.2));
      S.ball(mix(hip, knee, 0.45), [7.5, 10, 6.5], sd > 0 ? brown : tone(brown, -0.15), { bias: sd > 0 ? 1 : -1, shine: 0.2 }, frame({ pitch: 0.4 }));
      S.limb([knee, add(ft, v3(0, -2, 0))], [3.4, 2.8], sd > 0 ? foot : tone(foot, -0.2), { bias: sd > 0 ? 1.4 : -0.8, after: (c) => { const q0 = S.at(knee), q1 = S.at(ft); c.strokeStyle = 'rgba(80,50,10,0.45)'; c.lineWidth = S.LW * 0.6; c.beginPath(); for (let k = 1; k < 5; k++) { const x = lerp(q0.x, q1.x, k / 5), y = lerp(q0.y, q1.y, k / 5); c.moveTo(x - 2, y); c.lineTo(x + 2, y + 0.6); } c.stroke(); } });
      const spread = strike > 0.3 || (dv.on && m.stage === 'act') ? 1.3 : 1;
      for (const [dx, dz, l] of [[1, -0.45, 7], [1, 0, 8], [1, 0.45, 7], [-1, 0, 5]]) {
        const tip = add(ft, v3(dx * l, -0.6, dz * spread * l));
        S.limb([add(ft, v3(0, -1.6, 0)), tip], [2.1, 1.3], sd > 0 ? foot : tone(foot, -0.2), { bias: sd > 0 ? 1.6 : -0.6, lw: 0.8 });
        claw(S, tip, v3(dx, 0, dz * spread), 4.6, 1.2, TALON, { hook: 0.6, bias: sd > 0 ? 1.8 : -0.4 });
      }
    }
    // Tail: a fan of broad feathers, pale-tipped.
    for (let i = 0; i < 8; i++) {
      const k = i / 7 - 0.5, base = bf(-17, 3, k * 6), tip = bf(-38, 6 + Math.abs(k) * 4, k * 26 * (0.5 + open * 0.5));
      feather3(S, base, tip, 4.6, i % 2 ? dark : brown, cream, -3);
    }
    // Body and breast: dark above, the breast cream barred with brown chevrons.
    S.ball(bf(0, 0, 0), [20, 15, 14.5], brown, { skin: 'body', shine: 0.22 }, bf);
    S.ball(bf(9, 5, 0), [13, 11.5, 12], cream, { skin: 'body', shine: 0.25 }, bf);
    S.draw(bf(12, 8, 0), (c) => {
      const n = bf.dir(1, 0.7, 0);
      if (S.faces(n) < 0.05) return;
      c.strokeStyle = rgba('#5a4030', 0.75); c.lineWidth = S.LW * 1.1; c.lineCap = 'round';
      for (let row = 0; row < 5; row++) {
        c.beginPath();
        for (let j = -4; j <= 4; j++) {
          const z = j * 2.3, y = 1 + row * 3.2 + Math.abs(j) * 0.55, x = 13 + Math.cos((j / 4) * 1.2) * 6 - row * 0.8;
          const q = S.at(bf(x, y, z));
          if (j === -4) c.moveTo(q.x, q.y); else c.lineTo(q.x, q.y);
        }
        c.stroke();
      }
    }, { bias: 9 });
    // Wings: dark arms, coverts and long flight feathers; folded along its sides or spread wide.
    for (const sd of [-1, 1]) wingOf(S, bf, sd, open, beat, brown, dark, cream, pitch);
    // Neck, its ruff of hackles, and the head.
    const turn = Math.sin(A.t * 0.9 + A.seed) * 0.25 * (walking ? 0.3 : 1);
    const neck0 = bf(14, -8, 0);
    const hf = frame({ x: 0, y: 0, z: 0, yaw: turn, pitch: 0.05 + b.wind * 0.3 - b.hit * 0.35 - (dv.on ? 0.25 * dv.wind : 0) }, frame({ x: neck0.x + 4, y: neck0.y - 14 + b.hit * 6, z: neck0.z }));
    S.limb([neck0, hf(-3, 2, 0)], [10, 8], brown, { skin: 'body' });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU, base = hf(-3 + Math.cos(a) * 3, 3, Math.sin(a) * 7.5), tip = add(base, v3(Math.cos(a) * 3 - 2, 8, Math.sin(a) * 2));
      feather3(S, base, tip, 3, i % 2 ? brown : dark, null, Math.cos(a) * 2);
    }
    S.ball(hf(0, 0, 0), [9, 8.5, 8], brown, { skin: 'head', shine: 0.25 }, hf);
    S.ball(hf(3.5, 2.5, 0), [6, 5, 6.6], tone(brown, -0.1), { skin: 'head' }, hf);
    for (const sd of [-1, 1]) {
      S.ball(hf(4, -4, sd * 4.4), [5, 1.8, 2.4], dark, { bias: 1 }, frame({ roll: sd * 0.3 }, hf));
      eye3(S, hf(5.2, -2.2, sd * 5.2), hf.dir(0.55, -0.1, sd), 1.5, P.eye, { brow: true, browSide: -sd, bias: 1.5, glowK: 2.4 });
    }
    // (The beak: a yellow cere, a hooked upper bill, a lower bill that opens to scream.)
    const scream = Math.max(b.wind, dv.on && m.stage === 'wind' ? 0.6 : 0);
    S.ball(hf(7.4, -0.6, 0), [2.4, 3, 3.8], '#e8c860', { bias: 0.5 }, hf);
    S.limb([hf(7, 2.4, 0), hf(12, 3 + scream * 2.4, 0), hf(14.4, 4.4 + scream * 4, 0)], [2.2, 1.4, 0.4], tone(HORN, -0.1), { bias: 0.6 });
    S.limb([hf(7.2, -0.4, 0), hf(12.5, -0.4, 0), hf(16.4, 2.4, 0), hf(15.4, 6.6, 0)], [3.6, 2.8, 1.8, 0.3], HORN, { bias: 1, shine: 0.45, after: (c) => { const q = S.at(hf(9.6, -1.2, 0)); c.fillStyle = '#3a2a10'; c.beginPath(); c.ellipse(q.x, q.y, 0.6, 0.4, 0, 0, TAU); c.fill(); } });
    S.render();
  }
  /**
   * One feather from base to tip, w wide, pale at the tip if tipCol: drawn flat on the screen along the
   * line it makes there, so it always shows its width, at the depth of its middle (nudged by bias).
   */
  function feather3(S, base, tip, w, col, tipCol, bias = 0) {
    S.draw(mix(base, tip, 0.5), (c) => {
      const a = S.at(base), b = S.at(tip), dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
      if (L < 0.5) return;
      const nx = (-dy / L) * w * 0.5, ny = (dx / L) * w * 0.5, mx = a.x + dx * 0.55, my = a.y + dy * 0.55;
      c.beginPath();
      c.moveTo(a.x + nx * 0.5, a.y + ny * 0.5);
      c.quadraticCurveTo(mx + nx * 1.25, my + ny * 1.25, b.x, b.y);
      c.quadraticCurveTo(mx - nx * 1.25, my - ny * 1.25, a.x - nx * 0.5, a.y - ny * 0.5);
      c.closePath();
      c.lineWidth = S.LW * 1.3; c.strokeStyle = S.LINE; c.lineJoin = 'round'; c.stroke();
      if (tipCol) { const g = c.createLinearGradient(a.x, a.y, b.x, b.y); g.addColorStop(0, tone(col, 0.12)); g.addColorStop(0.72, col); g.addColorStop(1, tipCol); c.fillStyle = g; } else c.fillStyle = col;
      c.fill();
      c.strokeStyle = 'rgba(255,240,220,0.3)'; c.lineWidth = S.LW * 0.45; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(a.x + dx * 0.9, a.y + dy * 0.9); c.stroke();
    }, { bias });
  }
  /**
   * One of Pouākai's wings on side sd: open 0 (folded along its side, the long feathers crossing over its
   * tail) to 1 (spread wide and level), beating by `beat`.
   */
  function wingOf(S, bf, sd, open, beat, brown, dark, cream, pitch) {
    const sh = bf(10, -6, sd * 12);
    const lift = -beat * 22 * open;
    const elbow = mix(add(sh, v3(-10, 6, sd * 3)), add(sh, v3(-2, -6 + lift * 0.5, sd * 22)), open);
    const wrist = mix(add(sh, v3(4, 12, sd * 5)), add(sh, v3(2, -4 + lift, sd * 44)), open);
    const back = sd > 0 ? 1.5 : -1.5;
    S.limb([sh, elbow, wrist], [6, 4.6, 3.4], dark, { bias: back, shine: 0.2 });
    // (Flight feathers: from the wrist, fanned from out along the wing to back along the body.)
    for (let i = 0; i < 9; i++) {
      const k = i / 8;
      const base = mix(wrist, elbow, k * 0.9);
      const foldDir = v3(-1, 0.18 + k * 0.1, sd * 0.06);
      const spreadDir = v3(lerp(0.15, -0.9, k), 0.25 + beat * 0.2, sd * lerp(1, 0.25, k));
      const d = mix(foldDir, spreadDir, open), L = lerp(36, 26, k) * (0.85 + open * 0.15);
      const n = Math.hypot(d.x, d.y, d.z) || 1;
      const tip = add(base, v3(d.x / n * L, d.y / n * L, d.z / n * L));
      feather3(S, base, tip, lerp(5, 6.5, k), i % 2 ? dark : tone(brown, -0.05), tone(dark, -0.3), back + 0.1 * (8 - i) * (sd > 0 ? 1 : -1));
    }
    // (Coverts: a broad brown cover over the bases of the flight feathers.)
    const c1 = mix(sh, wrist, 0.5);
    S.poly([sh, add(elbow, v3(-2, 2, 0)), add(wrist, v3(-3, 3, 0)), wrist, add(c1, v3(-12 * (1 - open) - 6, 10 * (1 - open) + 4, 0))], brown, { smooth: true, lw: 0.7, bias: back + 0.8 * (sd > 0 ? 1 : -1), grad: [tone(brown, 0.15), tone(brown, -0.15)], gradTo: 2 });
    void cream; void pitch;
  }

  // ------------------------------------------------------------------ registered
  Object.assign(MUTANT_ART.ARTS, { tipua, stonewall, maeroero, moo, ngarara, pahua, hotupuku, pouakai, matuku, boulder });
  // (Sized so the long ones fit their footprint: Hotupuku is long and low, Pouākai wide-winged.)
  Object.assign(MUTANT_ART.FIT, { hotupuku: 0.62, pouakai: 0.78, matuku: 0.8, stonewall: 0.95, pahua: 0.9 });
  Object.assign(MUTANT_ART.SHADOW, { tipua: 14, ngarara: 16, pahua: 26, matuku: 22, stonewall: 20, maeroero: 12, moo: 14, hotupuku: 48, pouakai: 26, boulder: 0.1 });
  return { rig, eye3, claw, feather3, boulder3 };
})();
