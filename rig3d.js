/**
 * Merge Beasts 1.7: the shared three-dimensional rig (Sam, 8 Dec 2026: "from now on any enemies or
 * beasts made that require 3d motion movement when animating attacking or movement can they be like
 * this too", meaning like Elyrion, unparalleled.js).
 *
 * A creature is built from parts placed round its feet: x ahead of it, y down (so up is negative), z out
 * of its left side. The camera turns round it by `yaw` (0 is side on facing right, a half pi is facing
 * you, pi is facing left, minus a half pi is walking away) and looks down on it a little (`phi`), so it
 * turns round to face where it is going rather than flipping, and parts nearer you are drawn over the
 * parts behind them.
 *
 * The parts: round ones (ellipsoids, projected exactly, shaded as lit from the upper left), limbs and
 * tails (a run of points, each with its own thickness), flat pieces (feathers, leaves, stones, claws),
 * discs (eyes and the like, which only show from the side they face) and anything else drawn by hand at
 * a point. Parts in one `skin` are drawn as one: every outline first, then every fill, so no seam shows
 * where a neck joins a body.
 */
const RIG3D = (() => {
  const TAU = Math.PI * 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (k) => k * k * (3 - 2 * k);
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  // ------------------------------------------------------------------ colours
  const tones = new Map();
  /** A colour lightened (f > 0) or darkened (f < 0), '#rrggbb' in and out (so it can be shaded again), remembered. */
  function tone(col, f) {
    const key = col + f;
    let v = tones.get(key);
    if (v) return v;
    const n = parseInt(col.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
    v = '#' + ((1 << 24) | ((r | 0) << 16) | ((g | 0) << 8) | (b | 0)).toString(16).slice(1);
    if (tones.size > 4000) tones.clear();
    tones.set(key, v);
    return v;
  }
  const rgba = (col, a) => { const n = parseInt(col.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };

  // ------------------------------------------------------------------ the camera
  /**
   * The view from `yaw`, looking down by `phi`, `k` screen units to one of the creature's, with its feet
   * at (x, y) on the screen. p() places a point (and gives its depth: more is nearer you); v() turns a
   * direction; toward() says how far a surface facing (nx, ny, nz) faces you (more than 0: it does).
   */
  function cam(yaw, o = {}) {
    const phi = o.phi != null ? o.phi : 0.3, k = o.k || 1, ox = o.x || 0, oy = o.y || 0;
    const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(phi), sp = Math.sin(phi);
    return {
      yaw, phi, c, s, cp, sp, k, ox, oy,
      p(x, y, z) { const d = x * s + z * c; return { x: ox + (x * c - z * s) * k, y: oy + (y * cp + d * sp) * k, d: d * cp - y * sp }; },
      v(x, y, z) { const d = x * s + z * c; return { x: (x * c - z * s) * k, y: (y * cp + d * sp) * k }; },
      toward(nx, ny, nz) { return (nx * s + nz * c) * cp - ny * sp; },
    };
  }

  // ------------------------------------------------------------------ placing parts
  /**
   * A frame for a part that turns on its own (a head looking round, a wing raised): turned by roll (round
   * its length), pitch (nose up for more than 0), then yaw (round the upright, towards its left for more
   * than 0), then moved to (x, y, z), then placed in `parent` if it has one. f(x, y, z) gives the point
   * in the creature's own space; f.dir(x, y, z) turns a direction only.
   */
  function frame(o = {}, parent = null) {
    const cr = Math.cos(o.roll || 0), sr = Math.sin(o.roll || 0), cpi = Math.cos(o.pitch || 0), spi = Math.sin(o.pitch || 0), cy = Math.cos(o.yaw || 0), sy = Math.sin(o.yaw || 0);
    const tx = o.x || 0, ty = o.y || 0, tz = o.z || 0;
    const turn = (x, y, z) => {
      const y1 = y * cr - z * sr, z1 = y * sr + z * cr;
      const x2 = x * cpi + y1 * spi, y2 = -x * spi + y1 * cpi;
      return { x: x2 * cy - z1 * sy, y: y2, z: x2 * sy + z1 * cy };
    };
    const f = (x, y, z) => { const q = turn(x, y, z); q.x += tx; q.y += ty; q.z += tz; return parent ? parent(q.x, q.y, q.z) : q; };
    f.dir = (x, y, z) => { const q = turn(x, y, z); return parent ? parent.dir(q.x, q.y, q.z) : q; };
    return f;
  }
  const ID = frame();

  /** An ellipsoid's outline on the screen: the 2x2 spread of its three axes as seen, and its two halves. */
  function project(V, c, axes) {
    let a = 0, b = 0, d = 0;
    for (const e of axes) { const q = V.v(e.x, e.y, e.z); a += q.x * q.x; b += q.x * q.y; d += q.y * q.y; }
    const tr = (a + d) / 2, det = a * d - b * b, disc = Math.sqrt(Math.max(0, tr * tr - det));
    const l1 = tr + disc, l2 = Math.max(0, tr - disc);
    const P = V.p(c.x, c.y, c.z);
    return { x: P.x, y: P.y, d: P.d, rx: Math.sqrt(l1), ry: Math.sqrt(l2), rot: 0.5 * Math.atan2(2 * b, a - d) };
  }

  // ------------------------------------------------------------------ a scene
  /**
   * The parts of one creature as seen by V, gathered and then drawn from the farthest to the nearest.
   * o.lw: outline width (screen units); o.line: outline colour.
   */
  function scene(ctx, V, o = {}) {
    const LW = o.lw != null ? o.lw : 1, LINE = o.line || '#1c1426';
    const items = [], skins = new Map();
    const push = (it, opt) => {
      it.after = opt.after || null;
      if (opt.skin) {
        let g = skins.get(opt.skin);
        if (!g) { g = { skin: true, parts: [], d: 0, n: 0, bias: 0 }; skins.set(opt.skin, g); items.push(g); }
        g.parts.push(it); g.d += it.d; g.n++;
        if (opt.skinBias != null) g.bias = opt.skinBias;
      } else items.push(it);
      return it;
    };
    /** A soft light from the upper left on a round part, or a flat fill. */
    const paint = (col, x, y, r, opt) => {
      if (opt.flat || !col || col[0] !== '#') return col;
      const g = ctx.createRadialGradient(x - r * 0.38, y - r * 0.45, r * 0.08, x - r * 0.1, y - r * 0.1, r * 1.25);
      g.addColorStop(0, tone(col, opt.shine != null ? opt.shine : 0.3)); g.addColorStop(0.5, col); g.addColorStop(1, tone(col, opt.dark != null ? opt.dark : -0.35));
      return g;
    };
    const S = {
      V, ctx, LW, LINE, tone, rgba,
      /** Where a point lands on the screen (with its depth). */
      at(p) { return V.p(p.x, p.y, p.z); },
      /** How far a surface facing n (in the creature's space) faces you. */
      faces(n) { return V.toward(n.x, n.y, n.z); },
      /**
       * A round part at c with half-sizes r = [ahead, down, side] (or one number), turned by frame f (its
       * .dir). opt: skin, bias (depth nudge), line (false for none), flat, shine, dark, alpha, after(ctx, it).
       */
      ball(c, r, col, opt = {}, f = null) {
        const [rx, ry, rz] = typeof r === 'number' ? [r, r, r] : r;
        const axes = f ? [f.dir(rx, 0, 0), f.dir(0, ry, 0), f.dir(0, 0, rz)] : [{ x: rx, y: 0, z: 0 }, { x: 0, y: ry, z: 0 }, { x: 0, y: 0, z: rz }];
        const e = project(V, c, axes);
        e.d += opt.bias || 0;
        return push({ kind: 'ell', e, col, opt, d: e.d }, opt);
      },
      /** A limb, neck or tail through pts, r thick at each (one shape, joints hidden). opt as for ball, plus sheen. */
      limb(pts, r, col, opt = {}) {
        const q = pts.map((p) => V.p(p.x, p.y, p.z));
        const d = q.reduce((s, p) => s + p.d, 0) / q.length + (opt.bias || 0);
        return push({ kind: 'limb', q, r: r.map((x) => x * V.k), col, opt, d }, opt);
      },
      /** A flat piece through pts (smoothed if opt.smooth). opt.back: shown only from the side n faces, else darker. */
      poly(pts, col, opt = {}) {
        const q = pts.map((p) => V.p(p.x, p.y, p.z));
        const d = (opt.depthAt ? V.p(opt.depthAt.x, opt.depthAt.y, opt.depthAt.z).d : q.reduce((s, p) => s + p.d, 0) / q.length) + (opt.bias || 0);
        return push({ kind: 'poly', q, col, opt, d }, opt);
      },
      /** A flat round piece at c facing n, r across (an eye, a shield boss): only from the side it faces. */
      disc(c, n, r, col, opt = {}) {
        const vis = V.toward(n.x, n.y, n.z);
        if (vis <= (opt.min != null ? opt.min : 0.02) && !opt.both) return null;
        // (Two directions across it, at right angles to n.)
        const L = Math.hypot(n.x, n.y, n.z) || 1, nx = n.x / L, ny = n.y / L, nz = n.z / L;
        let ux = -nz, uy = 0, uz = nx;
        if (Math.hypot(ux, uz) < 0.2) { ux = 0; uy = nz; uz = -ny; }
        const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
        const wx = ny * uz - nz * uy, wy = nz * ux - nx * uz, wz = nx * uy - ny * ux;
        const rr = typeof r === 'number' ? [r, r] : r;
        const e = project(V, c, [{ x: ux * rr[0], y: uy * rr[0], z: uz * rr[0] }, { x: wx * rr[1], y: wy * rr[1], z: wz * rr[1] }]);
        e.d += opt.bias != null ? opt.bias : 0.5;
        return push({ kind: 'ell', e, col, opt: Object.assign({ flat: true }, opt), d: e.d, vis }, opt);
      },
      /** Anything drawn by hand: fn(ctx, p) with p the point on the screen; depth from c plus opt.bias. */
      draw(c, fn, opt = {}) {
        const p = V.p(c.x, c.y, c.z);
        return push({ kind: 'fn', p, fn, opt, d: p.d + (opt.bias || 0) }, opt);
      },
      /** Draws it all, the farthest first. */
      render() {
        for (const g of skins.values()) g.d = g.d / g.n + g.bias;
        items.sort((a, b) => a.d - b.d);
        for (const it of items) {
          if (it.skin) {
            it.parts.sort((a, b) => a.d - b.d);
            for (const p of it.parts) if (p.opt.line !== false) part(p, true);
            for (const p of it.parts) part(p, false);
            for (const p of it.parts) if (p.after) p.after(ctx, p);
          } else {
            if (it.opt.line !== false) part(it, true);
            part(it, false);
            if (it.after) it.after(ctx, it);
          }
        }
        ctx.globalAlpha = 1;
      },
    };
    /** One part: its outline (grown by the line's width) or its fill. */
    function part(it, outline) {
      const opt = it.opt;
      const a0 = ctx.globalAlpha;
      if (opt.alpha != null) ctx.globalAlpha = a0 * opt.alpha;
      const lw = (opt.lw != null ? opt.lw : 1) * LW;
      const lineCol = opt.lineCol || LINE;
      if (it.kind === 'ell') {
        const e = it.e;
        ctx.beginPath(); ctx.ellipse(e.x, e.y, Math.max(0.1, e.rx + (outline ? lw : 0)), Math.max(0.1, e.ry + (outline ? lw : 0)), e.rot, 0, TAU);
        ctx.fillStyle = outline ? lineCol : paint(it.col, e.x, e.y, Math.max(e.rx, e.ry), opt); ctx.fill();
      } else if (it.kind === 'limb') {
        const { q, r } = it;
        if (outline) seg(q, r, lw, lineCol);
        else {
          let col = it.col;
          if (!opt.flat && col[0] === '#') {
            const a = q[0], b = q[q.length - 1], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, ang = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2, R = Math.max(...r) * 1.1;
            const nx = Math.cos(ang) * R, ny = Math.sin(ang) * R, up = ny < 0 || (ny === 0 && nx < 0) ? 1 : -1;
            const g = ctx.createLinearGradient(mx + nx * up, my + ny * up, mx - nx * up, my - ny * up);
            g.addColorStop(0, tone(col, opt.shine != null ? opt.shine : 0.25)); g.addColorStop(0.45, col); g.addColorStop(1, tone(col, opt.dark != null ? opt.dark : -0.3));
            col = g;
          }
          seg(q, r, 0, col);
        }
      } else if (it.kind === 'poly') {
        const q = it.q;
        ctx.beginPath();
        if (opt.smooth && q.length > 2) {
          const m = (i) => ({ x: (q[i].x + q[(i + 1) % q.length].x) / 2, y: (q[i].y + q[(i + 1) % q.length].y) / 2 });
          const s0 = m(q.length - 1); ctx.moveTo(s0.x, s0.y);
          for (let i = 0; i < q.length; i++) { const mm = m(i); ctx.quadraticCurveTo(q[i].x, q[i].y, mm.x, mm.y); }
        } else { ctx.moveTo(q[0].x, q[0].y); for (let i = 1; i < q.length; i++) ctx.lineTo(q[i].x, q[i].y); }
        ctx.closePath();
        if (outline) { ctx.strokeStyle = lineCol; ctx.lineWidth = lw * 2; ctx.lineJoin = 'round'; ctx.stroke(); }
        else {
          let col = it.col;
          if (opt.grad && q.length > 1) { const a = q[0], b = q[opt.gradTo != null ? opt.gradTo : q.length >> 1]; const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y); g.addColorStop(0, opt.grad[0]); g.addColorStop(1, opt.grad[1]); col = g; }
          ctx.fillStyle = col; ctx.fill();
        }
      } else if (it.kind === 'fn' && !outline) it.fn(ctx, it.p, it);
      ctx.globalAlpha = a0;
    }
    /** A run of joined segments, each a tapered capsule, grown by `grow`. */
    function seg(q, r, grow, fill) {
      ctx.fillStyle = fill;
      for (let i = 0; i < q.length - 1; i++) {
        const a = q[i], b = q[i + 1], r1 = Math.max(0.1, r[i] + grow), r2 = Math.max(0.1, r[i + 1] + grow);
        const ang = Math.atan2(b.y - a.y, b.x - a.x), nx = -Math.sin(ang), ny = Math.cos(ang);
        ctx.beginPath();
        ctx.moveTo(a.x + nx * r1, a.y + ny * r1); ctx.lineTo(b.x + nx * r2, b.y + ny * r2);
        ctx.arc(b.x, b.y, r2, ang + Math.PI / 2, ang - Math.PI / 2, true);
        ctx.lineTo(a.x - nx * r1, a.y - ny * r1);
        ctx.arc(a.x, a.y, r1, ang - Math.PI / 2, ang + Math.PI / 2, true);
        ctx.closePath(); ctx.fill();
      }
    }
    return S;
  }

  // ------------------------------------------------------------------ turning round
  /**
   * Which way it faces, eased round as it turns (as Elyrion's yawOf). `facing` is its heading on the
   * field (0 right, a half pi down the field towards you). Coming straight at you or going straight away
   * it is turned a little to one side (`tq`), so it is seen in three quarters rather than head on; it
   * keeps the side it last moved to. `mem` is the unit's own memory (none: a still picture).
   */
  function yawOf(mem, t, facing, o = {}) {
    const tq = o.tq != null ? o.tq : 0.55, rate = o.rate || 7;
    let f = facing == null ? Math.PI / 2 : facing;
    const dx = Math.cos(f);
    if (mem && Math.abs(dx) > 0.3) mem.side = dx > 0 ? 1 : -1;
    const side = mem && mem.side ? mem.side : o.side || 1;
    if (Math.abs(dx) < Math.sin(tq)) f = Math.sin(f) >= 0 ? Math.PI / 2 - side * tq : -Math.PI / 2 + side * tq;
    if (!mem) return f;
    if (mem.yaw == null || mem.t == null || Math.abs(t - mem.t) > 1) mem.yaw = f;
    else mem.yaw += wrap(f - mem.yaw) * (1 - Math.exp(-clamp(t - mem.t, 0, 0.1) * rate));
    mem.t = t;
    return mem.yaw;
  }

  /** A leg's step: 0 to 1 round its stride, how high it lifts and how far ahead it is (-1 to 1). */
  function stride(ph) {
    const p = ((ph % 1) + 1) % 1;
    if (p < 0.5) return { lift: 0, ahead: lerp(1, -1, p / 0.5) };
    const k = (p - 0.5) / 0.5;
    return { lift: Math.sin(k * Math.PI), ahead: lerp(-1, 1, ease(k)) };
  }
  /** A two-bone limb from a to the end e, l1 and l2 long, the joint bent towards `bend`. */
  function reach(a, e, l1, l2, bend) {
    const dx = e.x - a.x, dy = e.y - a.y, dz = e.z - a.z, L = Math.hypot(dx, dy, dz) || 1, Lc = Math.min(L, l1 + l2 - 0.01);
    const ux = dx / L, uy = dy / L, uz = dz / L;
    const along = (l1 * l1 - l2 * l2 + Lc * Lc) / (2 * Lc), up = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    // (The bend, made square to the limb's line.)
    const bd = bend.x * ux + bend.y * uy + bend.z * uz;
    let bx = bend.x - bd * ux, by = bend.y - bd * uy, bz = bend.z - bd * uz;
    const bl = Math.hypot(bx, by, bz) || 1; bx /= bl; by /= bl; bz /= bl;
    return { x: a.x + ux * along + bx * up, y: a.y + uy * along + by * up, z: a.z + uz * along + bz * up };
  }
  const add = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
  const mix = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k) });
  const v3 = (x, y, z) => ({ x, y, z });

  return { cam, frame, scene, yawOf, stride, reach, tone, rgba, add, mix, v3, ID, TAU, clamp, lerp, ease, wrap };
})();

if (typeof module !== 'undefined') module.exports = RIG3D;
