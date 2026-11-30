// App icon options for 1.6, drawn inside the running game from its own art (beasts, comet beasts,
// the Starborn and the bosses). tools/make_icons16.mjs loads this into the game page and saves each
// option at 1024 by 1024; flatten to RGB before it goes to Apple (tools/flatten.py).
window.ICON16 = (() => {
  const S = 1024;
  let c = null;

  function rays(cx, cy, len, n, col, col2, alpha) {
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, len);
    g.addColorStop(0, col2); g.addColorStop(0.35, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save(); c.globalAlpha = alpha; c.fillStyle = g;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2, w = i % 2 ? 0.07 : 0.12;
      c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, len * (i % 2 ? 0.86 : 1), a - w, a + w); c.closePath(); c.fill();
    }
    c.restore();
  }
  function glow(cx, cy, r, col, a) {
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save(); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, 0, S, S); c.restore();
  }
  function sparkle(x, y, r, col) {
    c.save(); c.fillStyle = col; c.shadowColor = col; c.shadowBlur = r * 1.6;
    c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
    c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill(); c.restore();
  }
  /** A night sky in two colours, with stars. */
  function sky(top, bottom, stars = 110) {
    const g = c.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, top); g.addColorStop(1, bottom);
    c.fillStyle = g; c.fillRect(0, 0, S, S);
    for (let i = 0; i < stars; i++) {
      const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * S, y = (Math.sin(i * 47.3 + 1) * 0.5 + 0.5) * S;
      c.fillStyle = `rgba(255,255,255,${0.2 + (i % 5) * 0.12})`;
      c.beginPath(); c.arc(x, y, 1 + (i % 3) * 0.9, 0, Math.PI * 2); c.fill();
    }
  }
  /** The game's own biome painting, blurred and dimmed, as a ground. */
  function biome(name, dim) {
    const def = [...BIOMES.PRIME, ...BIOMES.LOW, BIOMES.HUB].find((b) => b.name === name);
    const art = BIOMES.paint(def, S * 1.5, S * 1.5, 1);
    c.save(); c.filter = 'blur(5px)'; c.drawImage(art, -S * 0.25, -S * 0.1, S * 1.5, S * 1.5); c.restore();
    c.fillStyle = `rgba(4,6,20,${dim})`; c.fillRect(0, 0, S, S);
  }
  /** A picture (canvas or image) centred at x, y, px across, with a coloured glow and a white rim. */
  function put(img, x, y, px, col, { flip = false, rot = 0, shadow = true } = {}) {
    c.save(); c.translate(x, y);
    if (rot) c.rotate((rot * Math.PI) / 180);
    if (flip) c.scale(-1, 1);
    if (shadow) { c.save(); c.globalAlpha = 0.35; c.fillStyle = '#000'; c.filter = 'blur(10px)'; c.beginPath(); c.ellipse(0, px * 0.4, px * 0.24, px * 0.05, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
    c.shadowColor = col; c.shadowBlur = px * 0.07; c.drawImage(img, -px / 2, -px / 2, px, px);
    c.shadowColor = '#ffffff'; c.shadowBlur = px * 0.02; c.drawImage(img, -px / 2, -px / 2, px, px);
    c.shadowBlur = 0; c.shadowColor = 'rgba(0,0,0,0)'; c.drawImage(img, -px / 2, -px / 2, px, px);
    c.restore();
  }
  const svgImg = (svg, px) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('width="100%" height="100%"', `width="${px}" height="${px}"`)); });
  const beastImg = (id, px, evolved = false) => svgImg(ART.beast(id, { evolved, noGround: true, pad: true }), px);
  const starborn = (id, px) => LIMITED.canvasFor(id, px, true);
  const comet = (id, px) => COMET.canvasFor(id, px, true);
  /** A boss drawn big, its feet at x, y, about `size` across (as the game draws its stills). */
  function boss(id, x, y, size, pose = {}) {
    const e = BATTLE_DATA.ENEMIES[id], big = (e && e.look.size) || 1;
    const k = ((size * 0.62) / Math.max(1, big)) * (e && e.look.plan === 'mutant' && e.look.boss ? 0.72 : 1);
    c.save(); c.translate(x, y);
    ENEMY_ART.draw(c, id, { t: 0.4, walk: 0.1, atk: -1, heavy: false, hurt: 0, dying: 0, seed: 1, ...pose }, k);
    c.restore();
  }
  function corners() {
    for (const [x, y, r] of [[0.18, 0.2, 0.028], [0.84, 0.18, 0.022], [0.86, 0.8, 0.026], [0.15, 0.82, 0.02]]) sparkle(x * S, y * S, r * S, '#ffffff');
  }
  function vignette(a = 0.4) {
    const v = c.createRadialGradient(S / 2, S / 2, S * 0.42, S / 2, S / 2, S * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${a})`);
    c.fillStyle = v; c.fillRect(0, 0, S, S);
  }

  const OPTS = {
    // 1. Zenith, the Star Lion, against the Overmind: gold against violet.
    1: async () => {
      sky('#1a0b3e', '#05121a');
      glow(S * 0.62, S * 0.2, S * 0.6, '#b46bff', 0.6);
      boss('overmind', S * 0.66, S * 0.56, S * 1.3);
      glow(S * 0.3, S * 0.72, S * 0.45, '#ffb21a', 0.8);
      rays(S * 0.3, S * 0.7, S * 0.62, 14, '#ffb21a', '#fff1b0', 0.45);
      put(starborn('zenith_lion', 900), S * 0.31, S * 0.6, S * 0.88, '#ffd23a');
      glow(S * 0.5, S * 0.46, S * 0.13, '#ffffff', 0.9);
      sparkle(S * 0.5, S * 0.46, S * 0.08, '#ffffff');
      corners(); vignette(0.45);
    },
    // 2. Little Sparky standing up to a giant.
    2: async () => {
      biome('Volcanic Canyon', 0.5);
      glow(S * 0.5, S * 0.25, S * 0.6, '#ff4a1a', 0.5);
      boss('omega_chimera', S * 0.5, S * 0.62, S * 1.1);
      c.fillStyle = 'rgba(10,4,20,0.25)'; c.fillRect(0, 0, S, S);
      glow(S * 0.5, S * 0.8, S * 0.3, '#ffe066', 0.85);
      rays(S * 0.5, S * 0.8, S * 0.45, 12, '#ffb21a', '#fff1b0', 0.5);
      put(await beastImg('sparky', 420), S * 0.5, S * 0.78, S * 0.4, '#ffe066');
      corners(); vignette(0.42);
    },
    // 3. Two Ascended comet beasts merging, among the stars.
    3: async () => {
      sky('#12062e', '#05081c');
      glow(S * 0.5, S * 0.5, S * 0.6, '#3ff6ff', 0.55);
      rays(S * 0.5, S * 0.5, S * 0.8, 16, '#3ff6ff', '#d8ffff', 0.45);
      put(comet('quasar_phoenix_20', 600), S * 0.3, S * 0.55, S * 0.6, '#ff9a3a', { rot: -8 });
      put(comet('quasar_phoenix_20', 600), S * 0.7, S * 0.55, S * 0.6, '#ff9a3a', { rot: 8, flip: true });
      glow(S * 0.5, S * 0.52, S * 0.16, '#ffffff', 0.95);
      sparkle(S * 0.5, S * 0.52, S * 0.1, '#ffffff');
      sparkle(S * 0.4, S * 0.38, S * 0.035, '#fff3a8'); sparkle(S * 0.61, S * 0.4, S * 0.028, '#ffffff');
      corners(); vignette(0.4);
    },
    // 4. The Singularity Seraph, a black hole with wings.
    4: async () => {
      sky('#16052e', '#030208', 150);
      glow(S * 0.5, S * 0.5, S * 0.62, '#b46bff', 0.75);
      rays(S * 0.5, S * 0.5, S * 0.8, 18, '#ff2fe9', '#ffc4f8', 0.5);
      put(starborn('singularity_seraph', 1180), S * 0.5, S * 0.47, S * 1.15, '#c87aff', { shadow: false });
      corners(); vignette(0.45);
    },
    // 5. Zenith alone, burning gold.
    5: async () => {
      sky('#1a0a3a', '#06030f');
      glow(S * 0.5, S * 0.52, S * 0.6, '#ff9a1f', 0.8);
      rays(S * 0.5, S * 0.52, S * 0.8, 14, '#ff9a1f', '#ffe08a', 0.55);
      put(starborn('zenith_lion', 1060), S * 0.5, S * 0.44, S * 1.03, '#ffd23a');
      corners(); vignette(0.42);
    },
    // 6. Little Sparky standing up to the World-Eater, among the stars.
    6: async () => {
      sky('#14062e', '#040210', 140);
      glow(S * 0.5, S * 0.3, S * 0.6, '#b06aff', 0.6);
      boss('world_eater', S * 0.5, S * 0.64, S * 1.15);
      c.fillStyle = 'rgba(10,4,20,0.2)'; c.fillRect(0, 0, S, S);
      glow(S * 0.5, S * 0.8, S * 0.3, '#ffe066', 0.85);
      rays(S * 0.5, S * 0.8, S * 0.45, 12, '#ffb21a', '#fff1b0', 0.5);
      put(await beastImg('sparky', 420), S * 0.5, S * 0.78, S * 0.4, '#ffe066');
      corners(); vignette(0.42);
    },
  };

  /** Option n drawn on a fresh 1024 canvas, as a PNG data URL. */
  async function render(n) {
    const cv = document.createElement('canvas'); cv.width = cv.height = S;
    c = cv.getContext('2d');
    await OPTS[n]();
    return cv.toDataURL('image/png');
  }
  return { render, count: Object.keys(OPTS).length };
})();
'ok';
