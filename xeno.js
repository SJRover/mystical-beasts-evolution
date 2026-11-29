/**
 * Merge Beasts 1.6: World 9, the Xeno Dominion (Sam, 29 Nov 2026), opened by beating World 8.
 *
 * Intelligent life from beyond the stars: as hard as World 8 or harder, but won by thinking more
 * than by hitting harder. Fewer enemies in a battle, of every size and skill, some with extreme
 * numbers and ways of fighting that each want a different answer:
 *
 *   Skitterlings sprint and vault clean over your beasts again and again to get at your coins.
 *   Bulwark Troopers come in squads, slow, with huge health, behind tower shields of hard light that
 *     turn blows from in front: hit them from the sides.
 *   Spire Snipers never move, shoot across the whole field and blast away whatever comes close.
 *   Prism Guards raise mirror shields that throw most of a blow back.
 *   Adaptive Drones soon shrug off whatever element last hurt them: mix your elements.
 *   Zig Flitters weave from side to side; Phase Dodgers side-step, back off and dodge blows.
 *   Puppeteers work Puppet Drones that barely feel a blow while their master lives.
 *   Barrier Wardens sit in bubbles that only one big blow can burst (a heavy hitter's job).
 *   Warp Mages fling the beasts they strike all the way back to your end.
 *
 * About half the levels are boss fights, each boss with its own stages; the rest are waves, won
 * when every enemy has fallen (the next wave comes when the field is clear, or when the one before
 * has been out long enough). Two new kinds of damage: plasma (burns, even fire beasts) and psychic
 * (beasts hit strike softer and slower for a while). Mind control turns one of your beasts against
 * the rest for a few seconds; a Ward stops it, and so does Unshakeable.
 *
 * This file is the numbers and rules (the battle and tools/battle_sim.mjs both use it); xeno_art.js
 * draws them.
 */
(() => {
  if (typeof MUTANTS === 'undefined') return;
  const TAU = Math.PI * 2;
  const M = (skin, cloth, trim, eye, x) => Object.assign({ skin, cloth, trim, eye }, x);
  const nearest = (list, x, y) => [...list].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  const D = BATTLE_DATA;

  // ------------------------------------------------------------------ two new kinds of damage
  MUTANTS.TYPES.plasma = { name: 'Plasma', icon: '☄', text: 'burns hot: a beast it hits burns for a few seconds, fire beasts included', col: '#7af0ff' };
  MUTANTS.TYPES.psychic = { name: 'Psychic', icon: '🧠', text: 'scrambles minds: a beast it hits strikes softer and slower for a while', col: '#e07aff' };
  MUTANTS.RESIST.plasma = { COSMIC: 0.6, LIGHT: 0.7 };
  MUTANTS.RESIST.psychic = { DEITY: 0.5, VOID: 0.7 };

  // ------------------------------------------------------------------ their ways, for the screens
  Object.assign(D.TRAITS, {
    vault: { icon: '🦗', name: 'Vaults', text: 'Sprints for your coins and springs clean over any beast in its way, again and again.' },
    xshield: { icon: '🛡', name: 'Tower shield', text: 'Huge health, slow, and blows from in front of it barely land. Hit it from the sides.' },
    zigzag: { icon: '〰', name: 'Zig-zags', text: 'Weaves from side to side down the field, hard to pin down.' },
    repulse: { icon: '💫', name: 'Repulsor', text: 'Never moves and shoots across the whole field. Anything that gets close is blasted away.' },
    reflect: { icon: '🪞', name: 'Reflects', text: 'Now and then raises a mirror shield: most of a blow bounces back at whoever struck it.' },
    adapt: { icon: '🧬', name: 'Adapts', text: 'Soon shrugs off whatever element last hurt it. Strike it with a different one each time.' },
    evade: { icon: '💨', name: 'Dodges', text: 'Side-steps and backs away from blows, and dodges some outright.' },
    puppeteer: { icon: '🎮', name: 'Puppeteer', text: 'Its drones barely feel a blow while it lives. Bring it down and they short out.' },
    link: { icon: '🔗', name: 'Linked', text: 'Worked by a Puppeteer: barely hurt while its master lives, helpless for a moment after.' },
    barrier: { icon: '🫧', name: 'Barrier', text: 'A bubble turns aside every light blow. One big hit bursts it; it comes back if left alone.' },
    warp: { icon: '🌀', name: 'Warps', text: 'A beast it strikes is flung back to your end of the field.' },
    turret: { icon: '🔫', name: 'Turret', text: 'Built where it stands. It does not move, and fires plasma down the field.' },
  });

  // ------------------------------------------------------------------ the aliens of World 9
  const G = (debut, id, name, size, look, note) => [debut, id, name, 'mutant', Object.assign(look, { plan: 'mutant', size, boss: true }), note];
  const P = (debut, id, name, role, size, look, note) => [debut, id, name, role, Object.assign(look, { plan: 'mutant', size }), note];
  const enemies = [
    G(2, 'zorvax', 'Zorvax, the Grey Commander', 4.0, M('#a8b0bc', '#2a3040', '#7ad8ff', '#0a0c12', { art: 'commander' }), 'A grey general on a hover disc, in a long coat with a staff of plasma. He orders his troopers forward, drops more in pods behind your line and calls strikes down on your coins.'),
    G(4, 'sylith', 'Sylith the Mind Weaver', 3.8, M('#c8b8e8', '#2a1a4a', '#e07aff', '#ffffff', { art: 'weaver_queen' }), 'A floating alien with a crest of glowing brain and long thin fingers. She works drones like puppets, sends waves of thought through your line, and takes hold of your strongest beast and turns it on the rest.'),
    G(6, 'kragul', 'Krag-Ul the Plasma Brute', 4.6, M('#5a8a4a', '#2a3a2a', '#7af0ff', '#ffde3a', { art: 'brute' }), 'A reptile the size of a house in power armour, a reactor on its back and plasma in its fists. It charges, grabs, slams, and when its reactor overloads it burns everything round it, though it takes far more then too.'),
    G(8, 'aeon', 'Aeon the Chrono Seer', 3.7, M('#e8d8a8', '#3a2a5a', '#ffe08a', '#7ad8ff', { art: 'seer' }), 'A seer in robes with an hourglass for a heart and clocks turning round its head. It freezes time where your beasts stand, sends echoes of itself, and winds its own wounds back unless it is stunned while it does.'),
    G(10, 'vortigan', 'Vortigan the Engineer', 4.3, M('#8a7a6a', '#2a2420', '#7af0ff', '#ff8a3a', { art: 'architect' }), 'A four-armed engineer on legs of steel. It builds plasma turrets, raises barrier domes over its allies and lays grids of lasers across the field.'),
    G(12, 'xylkara', 'Xyl\'Kara the Swarm Mother', 4.8, M('#3a3a4a', '#14141c', '#c8ff2a', '#ff3a5a', { art: 'mother' }), 'A queen in black armour with a long crest and a swollen egg sac. She lays clutches that hatch larvae, spits acid, lashes with her tail and burrows under your line.'),
    G(14, 'xalthar', 'Xal\'thar the Hunter', 4.0, M('#8a7a5a', '#2a2014', '#ff3a3a', '#ff5a3a', { art: 'hunter' }), 'A hunter from a world of hunters, masked, with blades on its wrists and a plasma cannon on its shoulder. It vanishes, comes back behind your line, sets net traps and marks the beast it wants as a trophy.'),
    G(18, 'titan_walker', 'The Titan Walker', 5.6, M('#7a8a9a', '#2a3038', '#7af0ff', '#ff5a3a', { art: 'walker' }), 'A war machine on four legs, taller than a tower, with missile pods, a laser cannon and shield generators. Zorvax himself is at the controls, and when it breaks he climbs out to fight on.'),
    G(18, 'zorvax_pilot', 'Zorvax, Unhorsed', 3.4, M('#a8b0bc', '#2a3040', '#ff8a5a', '#0a0c12', { art: 'commander', kind: 'pilot' }), 'Thrown from his broken walker, the Commander fights on foot, furious.'),
    G(20, 'overmind', 'The Overmind', 6.2, M('#e8b8d8', '#2a1a3a', '#e07aff', '#ffde3a', { art: 'overmind' }), 'The mind behind the Dominion: a brain the size of a moon in a shell of crystal, ringed with eyes and satellites. It fights four ways as it weakens. This is the last battle there is.'),
    P(1, 'skitterling', 'Skitterling', 'runner', 0.95, M('#7ae0c8', '#1a3a3a', '#c8fff0', '#ff5ad8', { art: 'skitter', trait: 'vault' }), 'A sprinter on four bent legs, faster than anything on the field. It springs clean over your beasts again and again to get at your coins.'),
    P(1, 'grey_swarmling', 'Grey Swarmling', 'swarm', 0.85, M('#b8c0c8', '#3a4048', '#9ae8ff', '#0a0c10', { art: 'greyling', trait: null }), 'A little grey alien with huge black eyes. They come by the dozen, chattering.'),
    P(2, 'bulwark_trooper', 'Bulwark Trooper', 'tank', 1.4, M('#5a7a8a', '#1e2a34', '#7ad8ff', '#ffde3a', { art: 'trooper', trait: 'xshield' }), 'A soldier in heavy armour behind a tower shield of hard light, marching on your coins. Slow, with huge health, and blows from in front of it barely land: hit it from the sides.'),
    P(3, 'zig_flitter', 'Zig Flitter', 'runner', 0.9, M('#c8ff6a', '#2a4a10', '#ffffff', '#ff3a8a', { art: 'flitter', trait: 'zigzag' }), 'A four-winged flier that zig-zags down the field, hard to pin down.'),
    P(4, 'puppet_drone', 'Puppet Drone', 'grunt', 1.0, M('#8a9aaa', '#2a3440', '#c8a0ff', '#ff5a5a', { art: 'drone', trait: 'link' }), 'A drone on spider legs, worked from afar. Nearly unbreakable while its master lives; helpless for a moment after.'),
    P(5, 'spire_sniper', 'Spire Sniper', 'ranged', 1.15, M('#6a5a8a', '#1a1428', '#ff5a5a', '#ff3a3a', { art: 'sniper', trait: 'repulse' }), 'A tall, thin marksman dug in at the back. It never moves, its shots cross the whole field, and anything that gets close is blasted away by its repulsor.'),
    P(7, 'prism_guard', 'Prism Guard', 'tank', 1.25, M('#d8e8ff', '#3a4a7a', '#ffffff', '#7ad8ff', { art: 'prism', trait: 'reflect' }), 'Armoured in crystal, with a mirror shield it raises now and then. While it is up, most of a blow bounces back at whoever struck it.'),
    P(7, 'adaptive_drone', 'Adaptive Drone', 'grunt', 1.0, M('#9aa8b8', '#2a3038', '#ffffff', '#7af0ff', { art: 'adapt', trait: 'adapt' }), 'A floating sphere of plates that learns. Whatever element last hurt it, it soon shrugs off: strike it with a different one each time.'),
    P(8, 'chrono_echo', 'Time Echo', 'grunt', 1.1, M('#e8d8a8', '#3a2a5a', '#ffe08a', '#7ad8ff', { art: 'echo', trait: null }), 'An echo of the Chrono Seer from a moment ago, fighting beside it.'),
    P(9, 'phase_dodger', 'Phase Dodger', 'runner', 1.0, M('#8a7aff', '#1a1440', '#e0d8ff', '#ffffff', { art: 'phaser', trait: 'evade' }), 'It flickers out of the way of blows, side-steps and backs off, and is never quite where you aimed.'),
    P(9, 'warp_mage', 'Warp Mage', 'caster', 1.05, M('#3a2a6a', '#120a24', '#ff8ad8', '#ffe0ff', { art: 'warper', trait: 'warp' }), 'A slender caster with a ring of folded space. A beast it strikes is flung all the way back to your end of the field.'),
    P(9, 'puppeteer', 'Puppeteer', 'caster', 1.1, M('#a8b0c8', '#2a2a4a', '#c8a0ff', '#000000', { art: 'puppeteer', trait: 'puppeteer' }), 'A big-headed grey alien holding a controller of light. Its drones barely feel a blow while it lives; bring it down and they short out.'),
    P(10, 'plasma_turret', 'Plasma Turret', 'ranged', 1.1, M('#6a7a8a', '#2a3038', '#7af0ff', '#7af0ff', { art: 'turret', trait: 'turret' }), 'A gun on a tripod, built by the Architect. It does not move and fires plasma down the field.'),
    P(12, 'xeno_larva', 'Xeno Larva', 'swarm', 0.8, M('#d8d0a8', '#5a5030', '#c8ff2a', '#ff3a5a', { art: 'larva', trait: null }), 'Fresh out of the Swarm Mother\'s eggs, all mouth, already running.'),
    P(12, 'bio_weaver', 'Bio-Weaver', 'caster', 1.0, M('#6ac87a', '#1a3a24', '#c8ff8a', '#ffde3a', { art: 'bioweaver', trait: 'heal' }), 'Mends the aliens round it with threads of living light. Get to it first.'),
    P(13, 'barrier_warden', 'Barrier Warden', 'tank', 1.2, M('#4a8aaa', '#1a2a3a', '#9af0ff', '#ffffff', { art: 'bubble', trait: 'barrier' }), 'It hides in a bubble of force that turns aside every light blow. Only one big hit bursts it, and it comes back if left alone.'),
  ];

  // ------------------------------------------------------------------ the bosses' ways of fighting
  const bosses = {
    zorvax: {
      top: 360, r: 118, speed: 55, reach: 240, ranged: true, hp: 1.15, atk: 1.0, multi: 2, area: 0.4, type: 'plasma', weak: { VOID: 1.5, EARTH: 1.3 }, resist: { LIGHT: 0.5, COSMIC: 0.6 },
      moves: [
        { kind: 'drop', every: 12, first: 4, wind: 0.9, count: [2, 2, 3], r: 95, peon: 'bulwark_trooper', mul: 0.4, dmg: 2, name: 'Drop pods' },
        { kind: 'command', every: 13, first: 9, wind: 0.8, r: 800, dur: 6, buff: 1.35, say: 'Advance!', name: 'Orders' },
        { kind: 'meteor', every: 11, first: 7, wind: 1.1, count: [3, 4, 5], r: 90, gap: 0.2, dmg: 2.5, aim: 'pile', range: 1400, type: 'plasma', pileSec: 0.7, name: 'Orbital strike' },
        { kind: 'beam', every: 8, first: 5, wind: 1.0, w: 90, len: 1300, dmg: 3.5, type: 'plasma', aim: 'shooter', name: 'Plasma lance' },
      ],
      phases: [{ at: 0.66, text: 'Zorvax calls up the reserves!', spawn: [['bulwark_trooper', 2]] }, { at: 0.33, text: 'Zorvax takes the field himself!', haste: 0.75, speed: 1.3 }],
      notes: 'He drops troopers in pods behind your line and calls strikes on your coins. Keep a guard at home.',
    },
    sylith: {
      top: 420, r: 112, speed: 60, reach: 260, ranged: true, hp: 1.05, atk: 0.95, multi: 1, area: 0.3, type: 'psychic', weak: { VOID: 1.6, DEITY: 1.3 }, resist: { LIGHT: 0.5, COSMIC: 0.6 }, puppets: true,
      moves: [
        { kind: 'mindcontrol', every: 13, first: 7, wind: 2.2, count: [1, 1, 2], range: 1100, dur: 6, name: 'Mind control' },
        { kind: 'shockwave', every: 10, first: 4, wind: 1.1, r: 420, dur: 0.9, dmg: 2.2, knock: 100, type: 'psychic', name: 'Thought wave' },
        { kind: 'swarm', every: 14, first: 11, wind: 0.9, count: [2, 3, 3], peon: 'puppet_drone', mul: 0.45, name: 'Puppets' },
        { kind: 'drain', every: 12, first: 15, wind: 0.9, count: [2, 2, 3], range: 650, dur: 3, dmg: 0.8, type: 'psychic', phase: 1, name: 'Mind drain' },
      ],
      phases: [{ at: 0.66, text: 'Sylith reaches into every mind!' }, { at: 0.33, text: 'Sylith\'s third eye opens!', haste: 0.75, spawn: [['puppet_drone', 3]] }],
      notes: 'She takes over your strongest beast for six seconds: stun her while she reaches, or Ward it. Her drones barely feel a blow while she lives.',
    },
    kragul: {
      top: 460, r: 140, speed: 75, reach: 95, hp: 1.4, atk: 1.15, multi: 3, area: 0.6, type: 'plasma', weak: { WATER: 1.6, EARTH: 1.3 }, resist: { FIRE: 0.4, LIGHT: 0.7 },
      moves: [
        { kind: 'slam', every: 8, first: 3, wind: 1.0, r: 190, dmg: 3.5, knock: 130, type: 'plasma', name: 'Plasma fists' },
        { kind: 'stampede', every: 13, first: 7, wind: 1.0, count: [1, 2, 3], len: 850, dmg: 3.5, knock: 140, type: 'crush', name: 'Charge' },
        { kind: 'grab', every: 10, first: 5, wind: 0.8, count: [1, 1, 2], range: 260, r: 75, hold: 2.5, dmg: 3, type: 'plasma', look: 'arm', name: 'Crushing grip' },
        { kind: 'overload', every: 17, first: 14, wind: 1.2, r: 220, dur: 6, dmg: 1.4, phase: 1, name: 'Reactor overload' },
      ],
      phases: [{ at: 0.66, text: 'Krag-Ul\'s reactor roars!', haste: 0.85 }, { at: 0.33, text: 'Meltdown!', haste: 0.75, speed: 1.25, burst: { r: 280, dmg: 3, type: 'plasma' } }],
      notes: 'When its reactor overloads it burns everything near it, but takes far more itself: pull back, then pile in once it cools. Water shorts it out.',
    },
    aeon: {
      top: 430, r: 110, speed: 60, reach: 250, ranged: true, hp: 1.15, atk: 0.95, multi: 1, area: 0.3, type: 'psychic', weak: { WIND: 1.6, COSMIC: 1.3 }, resist: { VOID: 0.5, WATER: 0.6 }, rewind: true,
      moves: [
        { kind: 'rewind', every: 14, first: 12, wind: 2.6, back: 12, name: 'Rewind' },
        { kind: 'stasis', every: 10, first: 4, wind: 1.1, r: 170, range: 1100, dur: 6, name: 'Time stop' },
        { kind: 'clones', every: 15, first: 8, wind: 0.8, count: [2, 2, 3], peon: 'chrono_echo', mul: 0.5, name: 'Echoes' },
        { kind: 'blink', every: 7, first: 5, wind: 0.3 },
      ],
      phases: [{ at: 0.66, text: 'Time fractures!', spawn: [['chrono_echo', 2]] }, { at: 0.33, text: 'Aeon unravels the hour!', haste: 0.75 }],
      notes: 'It winds its wounds back to how they were a few seconds ago: stun it while it does. Keep out of the frozen time.',
    },
    vortigan: {
      top: 420, r: 125, speed: 50, reach: 230, ranged: true, hp: 1.25, atk: 1.0, multi: 2, area: 0.4, type: 'plasma', weak: { EARTH: 1.6, WATER: 1.3 }, resist: { WIND: 0.5, FIRE: 0.6 },
      moves: [
        { kind: 'build', every: 14, first: 3, wind: 1.0, count: [2, 2, 3], max: 4, peon: 'plasma_turret', mul: 0.45, name: 'Build turrets' },
        { kind: 'grid', every: 11, first: 8, wind: 1.3, count: [2, 3, 4], w: 80, dmg: 3, type: 'plasma', name: 'Laser grid' },
        { kind: 'dome', every: 16, first: 12, wind: 0.9, r: 360, dur: 8, self: 0.07, name: 'Barrier dome' },
        { kind: 'meteor', every: 12, first: 15, wind: 1.0, count: [3, 4, 5], r: 85, gap: 0.18, dmg: 2.2, linger: 5, lingerKind: 'burn', aim: 'beasts', range: 1100, type: 'plasma', pileSec: 0.5, phase: 1, name: 'Plasma mines' },
      ],
      phases: [{ at: 0.66, text: 'Vortigan builds faster!', haste: 0.85 }, { at: 0.33, text: 'Overclocked!', haste: 0.75 }],
      notes: 'Break its turrets and burst its barrier dome with big hits. Its laser grid runs straight down the field: step out of the glowing lines.',
    },
    xylkara: {
      top: 480, r: 145, speed: 60, reach: 100, hp: 1.4, atk: 1.05, multi: 3, area: 0.5, type: 'acid', weak: { FIRE: 1.7, LIGHT: 1.3 }, resist: { EARTH: 0.5, WATER: 0.6 },
      moves: [
        { kind: 'eggs', every: 12, first: 4, wind: 1.0, count: [2, 3, 4], peon: 'xeno_larva', brood: 3, hatch: 8, mul: 0.4, eggMul: 0.35, name: 'Egg clutch' },
        { kind: 'spikes', every: 9, first: 6, wind: 0.9, n: 10, gap: 75, r: 60, dmg: 2.5, range: 1000, type: 'acid', name: 'Acid spit' },
        { kind: 'tail', every: 5, first: 3, wind: 0.5, r: 250, dmg: 4.5, knock: 160, type: 'acid', name: 'Tail lash' },
        { kind: 'burrow', every: 15, first: 14, wind: 1.0, travel: 1.3, r: 210, dmg: 4.5, knock: 150, range: 1000, type: 'acid', phase: 1, name: 'Burrow' },
      ],
      phases: [{ at: 0.66, text: 'The brood boils over!', spawn: [['xeno_larva', 4]] }, { at: 0.33, text: 'Xyl\'Kara shrieks!', haste: 0.75 }],
      notes: 'Break her egg clutches before they hatch, and keep spread out for when she comes up from below. Fire burns her brood.',
    },
    xalthar: {
      top: 420, r: 118, speed: 85, reach: 110, hp: 1.2, atk: 1.15, multi: 2, area: 0.3, type: 'plasma', weak: { LIGHT: 1.6, WIND: 1.3 }, resist: { VOID: 0.5, EARTH: 0.6 },
      moves: [
        { kind: 'vanish', every: 12, first: 5, wind: 0.6, dur: 3, name: 'Vanish' },
        { kind: 'mark', every: 13, first: 9, wind: 2.6, range: 1200, dmg: 10, type: 'plasma', name: 'Trophy shot' },
        { kind: 'meteor', every: 11, first: 3, wind: 0.9, count: [2, 3, 4], r: 95, gap: 0.2, dmg: 1, freeze: 1.6, aim: 'beasts', range: 1000, type: 'shock', pileSec: 0.3, name: 'Net traps' },
        { kind: 'leap', every: 10, first: 14, wind: 1.2, r: 180, dmg: 4.5, knock: 140, range: 800, type: 'crush', phase: 1, name: 'Pounce' },
      ],
      phases: [{ at: 0.66, text: 'Xal\'thar sharpens its blades!', haste: 0.85 }, { at: 0.33, text: 'The hunter takes trophies!', haste: 0.7, speed: 1.2 }],
      notes: 'It vanishes and comes back behind your line, and the beast it marks is shot unless it is warded or the hunter is stunned first.',
    },
    titan_walker: {
      top: 520, r: 155, speed: 38, reach: 260, ranged: true, hp: 1.7, atk: 1.15, multi: 3, area: 0.6, type: 'plasma', armour: { front: 0.5, side: 1.1, back: 1.5 }, weak: { WATER: 1.5, EARTH: 1.3 }, resist: { FIRE: 0.5, WIND: 0.5 },
      moves: [
        { kind: 'meteor', every: 10, first: 4, wind: 1.2, count: [5, 6, 8], r: 85, gap: 0.14, dmg: 2.5, aim: 'mixed', range: 1500, type: 'plasma', pileSec: 0.6, name: 'Missile barrage' },
        { kind: 'sweep', every: 11, first: 8, wind: 1.3, dur: 2.0, spread: 1.0, len: 1300, w: 85, dmg: 1.0, type: 'plasma', name: 'Laser cannon' },
        { kind: 'steps', every: 2.8, first: 2, wind: 0.25, r: 160, dmg: 0.6, knock: 90, type: 'crush' },
        { kind: 'harden', every: 16, first: 12, wind: 0.8, dur: 6, phase: 1, name: 'Shield generators' },
      ],
      phases: [{ at: 0.66, text: 'Shield generators online!' }, { at: 0.25, text: 'The cockpit bursts open: Zorvax climbs out!', spawn: [['zorvax_pilot', 1]], haste: 0.8 }],
      notes: 'Armoured in front: flank it. When it breaks, Zorvax climbs out to fight on, and he must fall too.',
    },
    zorvax_pilot: {
      top: 380, r: 105, speed: 70, reach: 230, ranged: true, hp: 1.2, atk: 1.3, multi: 2, area: 0.4, type: 'plasma', weak: { VOID: 1.5, EARTH: 1.3 }, resist: { LIGHT: 0.5 },
      moves: [
        { kind: 'beam', every: 6, first: 2, wind: 0.9, w: 90, len: 1300, dmg: 3.5, type: 'plasma', aim: 'shooter', name: 'Plasma lance' },
        { kind: 'drop', every: 11, first: 5, wind: 0.9, count: 2, r: 95, peon: 'skitterling', mul: 0.4, dmg: 2, name: 'Drop pods' },
      ],
      phases: [{ at: 0.5, text: 'Zorvax will not yield!', haste: 0.75 }],
    },
    overmind: {
      top: 560, r: 160, speed: 30, reach: 260, ranged: true, hp: 2.1, atk: 1.15, multi: 3, area: 0.5, type: 'psychic', weak: { DEITY: 1.5, LIGHT: 1.3 }, resist: { VOID: 0.4, COSMIC: 0.6, WIND: 0.6 }, enrage: 240, puppets: true,
      moves: [
        { kind: 'shockwave', every: 9, first: 3, wind: 1.1, r: 500, dur: 1.0, dmg: 2.5, knock: 120, type: 'psychic', name: 'Psychic wave' },
        { kind: 'mindcontrol', every: 14, first: 8, wind: 2.2, count: [1, 1, 2, 3], range: 1300, dur: 6, name: 'Dominate' },
        { kind: 'chain', every: 10, first: 6, wind: 0.9, count: [3, 4, 5, 6], range: 900, jump: 260, dmg: 2.5, type: 'psychic', upto: 1, name: 'Mind lightning' },
        { kind: 'swarm', every: 13, first: 4, wind: 0.9, count: [3, 3, 4, 4], peon: 'puppet_drone', mul: 0.45, phase: 1, upto: 1, name: 'Drone swarm' },
        { kind: 'grid', every: 11, first: 7, wind: 1.3, count: [3, 3, 4, 4], w: 80, dmg: 3, type: 'plasma', phase: 1, name: 'Laser grid' },
        { kind: 'stasis', every: 10, first: 3, wind: 1.1, r: 190, range: 1300, dur: 6, phase: 2, name: 'Time stop' },
        { kind: 'meteor', every: 9, first: 6, wind: 1.1, count: [5, 6, 7, 8], r: 90, gap: 0.14, dmg: 2.5, aim: 'mixed', range: 1500, type: 'psychic', pileSec: 0.6, phase: 2, name: 'Psychic storm' },
        { kind: 'dome', every: 15, first: 2, wind: 0.9, r: 400, dur: 8, self: 0.06, phase: 3, name: 'Mind shield' },
        { kind: 'chain', every: 8, first: 5, wind: 0.8, count: [6, 6, 6, 7], range: 1000, jump: 280, dmg: 2.8, type: 'psychic', phase: 3, name: 'Mind lightning' },
      ],
      phases: [{ at: 0.75, text: 'The Overmind calls its drones!', spawn: [['puppeteer', 1]] }, { at: 0.5, text: 'The Overmind bends time!', spawn: [['bio_weaver', 2]] }, { at: 0.25, text: 'The Overmind shields itself in thought!', haste: 0.7 }],
      notes: 'Four forms as it weakens: mind control and lightning, then drones and lasers, then frozen time and a psychic storm, then a shield only big hits can break.',
    },
  };

  // ------------------------------------------------------------------ the new moves
  const MOVES = {
    // Pods dropped down the field, each landing on what is under it and opening to let out a soldier.
    drop: {
      begin(K, b, u, m, i, c, cnt, all) {
        const pts = [];
        for (let k = 0; k < cnt; k++) {
          let x, y;
          if (k % 2 === 0 && all.length) { const o = all[(k * 3 + Math.floor(b.time * 5)) % all.length]; x = o.x + ((k * 53) % 120) - 60; y = o.y - 60; }
          else { x = 150 + ((k * 211 + Math.floor(b.time * 13)) % 700); y = 1000 + ((k * 137) % 400); }
          x = K.clampX(x, 70); y = Math.max(520, Math.min(K.AH - 380, y));
          if (pts.some((p) => Math.hypot(p.x - x, p.y - y) < m.r * 1.6)) x = K.clampX(x + m.r * 2 * (k % 2 ? 1 : -1), 70);
          pts.push({ x, y });
        }
        pts.forEach((p, k) => c.zones.push(K.zone(b, { shape: 'ring', x: p.x, y: p.y, r: m.r, at: c.at + 0.7 + k * 0.3, owner: u.uid, type: m.type || 'crush', pod: true, onLand: { spawn: m.peon, mul: m.mul || 0.4, dmg: m.dmg || 1.5 } })));
        return true;
      },
      land(K, b, u, c) { c.hold = 0.5; },
    },
    // Orders: every alien near hits a third harder for a while.
    command: {
      begin(K, b, u, m, i) {
        if (!K.foesAlive(b).some((o) => o !== u && Math.hypot(o.x - u.x, o.y - u.y) < (m.r || 800))) { u.moveAt[i] = b.time + 2; return false; }
        return true;
      },
      land(K, b, u, c) {
        const m = c.move, now = b.time;
        for (const o of K.foesAlive(b)) if (o !== u && Math.hypot(o.x - u.x, o.y - u.y) < (m.r || 800)) { o.buffUntil = now + (m.dur || 6); o.buff = m.buff || 1.35; }
        b.events.push({ type: 'mutant', kind: 'text', unit: u, text: `📣 ${m.say || 'Advance!'}`, col: '#9ae8ff' });
        b.events.push({ type: 'mutant', kind: 'command', unit: u, r: m.r || 800 });
        c.hold = 0.4;
      },
    },
    // Mind control: the strongest beast (or several) fights your own side for a while. A stun during
    // the reach stops it; a Ward or Unshakeable shrugs it off.
    mindcontrol: {
      begin(K, b, u, m, i, c, cnt, all) {
        const now = b.time;
        const t = all.filter((o) => !(o.charmedUntil > now) && Math.hypot(o.x - u.x, o.y - u.y) <= (m.range || 1000)).sort((a, b2) => b2.maxHp * b2.light - a.maxHp * a.light).slice(0, cnt);
        if (!t.length || all.length < 2) { u.moveAt[i] = now + 1.5; return false; }
        c.targets = t;
        for (const o of t) {
          c.zones.push(K.zone(b, { shape: 'ring', x: o.x, y: o.y, r: o.r + 34, at: c.at, owner: u.uid, type: 'psychic', small: true, mark: true }));
          b.events.push({ type: 'mutant', kind: 'text', unit: o, text: '🌀 Mind reached!', col: '#e0a0ff' });
        }
        return true;
      },
      wind(K, b, u, dt, c) { c.targets.forEach((o, k) => { const z = c.zones[k]; if (z && o.state !== 'dying') { z.x = o.x; z.y = o.y; } }); },
      land(K, b, u, c) {
        const now = b.time, m = c.move;
        c.targets.forEach((o, k) => {
          if (c.zones[k]) c.zones[k].dead = true;
          if (o.state === 'dying') return;
          if (o.wardUntil > now) { o.wardUntil = -1; b.events.push({ type: 'mutant', kind: 'text', unit: o, text: 'Warded!', col: '#9ae6ff' }); return; }
          if (o.passives && o.passives.unshakeable) { b.events.push({ type: 'mutant', kind: 'text', unit: o, text: 'Unshaken!', col: '#9ae6ff' }); return; }
          Object.assign(o, { charmedUntil: now + (m.dur || 6), charmedBy: u.uid, target: null, state: 'walk' });
          b.events.push({ type: 'mutant', kind: 'charm', unit: o, by: u });
        });
        c.hold = 0.5;
      },
    },
    // Rewind: its health wound back to what it was a few seconds ago, unless stunned while it reaches back.
    rewind: {
      begin(K, b, u, m, i, c) {
        const h = u.hpHist || [], back = m.back || 12;
        const old = h.length >= back ? h[h.length - back] : null;
        if (!old || old < u.hp + u.maxHp * 0.06) { u.moveAt[i] = b.time + 1.5; return false; }
        c.to = old;
        c.zone = K.zone(b, { shape: 'ring', x: u.x, y: u.y, r: u.r + 70, at: c.at, owner: u.uid, type: 'psychic', follow: true, small: true, label: '⏪' });
        b.events.push({ type: 'mutant', kind: 'text', unit: u, text: '⏪ Rewinding: stun it!', col: '#ffe08a' });
        return true;
      },
      land(K, b, u, c) {
        c.zone.dead = true;
        if (u.hp < c.to) { u.hp = Math.min(u.maxHp, c.to); b.events.push({ type: 'mutant', kind: 'rewound', unit: u }); }
        u.hpHist = [];
        c.hold = 0.5;
      },
    },
    // Time stopped over a crowd: beasts in it are frozen a moment, then crawl while it lasts.
    stasis: {
      begin(K, b, u, m, i, c) {
        const p = K.cluster(b, u, m.r * 0.8, m.range || 1000);
        if (!p) { u.moveAt[i] = b.time + 1; return false; }
        c.zone = K.zone(b, { shape: 'ring', x: p.x, y: p.y, r: m.r, at: c.at, owner: u.uid, type: 'psychic' });
        return true;
      },
      land(K, b, u, c) {
        const z = c.zone, now = b.time;
        Object.assign(z, { linger: true, kind: 'stasis', until: now + (c.move.dur || 6) });
        for (const o of K.within(K.beasts(b), z.x, z.y, c.move.r)) o.stunUntil = Math.max(o.stunUntil, now + 1.2);
        K.pileHit(b, z.x, z.y, c.move.r, 0.5, u);
        c.hold = 0.4;
      },
    },
    // Turrets built in front of it (up to a few at once).
    build: {
      begin(K, b, u, m, i, c, cnt) {
        const have = K.foesAlive(b).filter((o) => o.kind === m.peon).length;
        if (have >= (m.max || 4)) { u.moveAt[i] = b.time + 3; return false; }
        c.count = Math.min(cnt, (m.max || 4) - have); c.spots = [];
        for (let k = 0; k < c.count; k++) {
          const x = K.clampX(u.x + (k - (c.count - 1) / 2) * 230 + ((k * 37) % 60), 80), y = Math.min(K.AH - 760, u.y + u.r + 150 + (k % 2) * 90);
          c.spots.push({ x, y });
          c.zones.push(K.zone(b, { shape: 'ring', x, y, r: 60, at: c.at, owner: u.uid, type: 'plasma', small: true }));
        }
        return true;
      },
      land(K, b, u, c) {
        for (const z of c.zones) z.dead = true;
        for (const p of c.spots) { const g = K.spawnAt(b, c.move.peon, p.x, p.y, c.move.mul || 0.45); g.builtBy = u.uid; }
        b.events.push({ type: 'mutant', kind: 'text', unit: u, text: '🔧 Turrets built!', col: '#9ae8ff' });
        c.hold = 0.5;
      },
    },
    // A grid of lasers straight down the field through where the beasts stand thickest.
    grid: {
      begin(K, b, u, m, i, c, cnt, all) {
        if (!all.length) { u.moveAt[i] = b.time + 1; return false; }
        const bins = [];
        for (let x = 80; x <= 920; x += 70) bins.push({ x, n: all.filter((o) => Math.abs(o.x - x) < m.w / 2 + o.r * 0.5).length + (Math.abs(x - K.YOUR_PILE.x) < 80 ? 0.5 : 0) });
        bins.sort((a, b2) => b2.n - a.n || a.x - b2.x);
        const xs = [];
        for (const q of bins) { if (xs.length >= cnt) break; if (xs.every((x) => Math.abs(x - q.x) > m.w * 1.7)) xs.push(q.x); }
        c.lines = xs.map((x) => ({ x, y: 240, a: Math.PI / 2 }));
        for (const L of c.lines) c.zones.push(K.zone(b, { shape: 'line', x: L.x, y: L.y, a: L.a, len: K.AH, w: m.w, at: c.at, owner: u.uid, type: m.type || 'plasma' }));
        return true;
      },
      land(K, b, u, c) {
        const m = c.move, all = K.beasts(b);
        c.lines.forEach((L, k) => {
          const hit = all.filter((o) => K.inLine(o, L.x, L.y, L.a, K.AH, m.w / 2 + o.r * 0.6));
          K.blast(b, u, hit, u.light * m.dmg, m.type || 'plasma');
          if (K.inLine(K.YOUR_PILE, L.x, L.y, L.a, K.AH, m.w / 2 + K.PILE_R * 0.6)) K.takePile(b, 1.5, u);
          if (c.zones[k]) c.zones[k].dead = true;
          b.events.push({ type: 'mutant', kind: 'beam', unit: { x: L.x, y: L.y, r: 0 }, a: L.a, len: K.AH, w: m.w, mtype: m.type || 'plasma' });
        });
        c.hold = 0.5;
      },
    },
    // A dome of force over it and its allies: it soaks up blows (big ones twice over) until it breaks.
    dome: {
      begin(K, b, u, m, i, c, cnt, all) {
        if (!K.within(all, u.x, u.y, 800).length) { u.moveAt[i] = b.time + 1; return false; }
        c.zone = K.zone(b, { shape: 'ring', x: u.x, y: u.y, r: m.r, at: c.at, owner: u.uid, type: null, follow: true, small: true });
        return true;
      },
      land(K, b, u, c) {
        const m = c.move, now = b.time;
        for (const o of K.foesAlive(b)) if (Math.hypot(o.x - u.x, o.y - u.y) <= m.r) { o.domeHp = o === u ? u.maxHp * (m.self || 0.07) : o.maxHp * 0.5; o.domeMax = o.domeHp; o.domeUntil = now + (m.dur || 8); }
        c.zone.dead = true;
        b.events.push({ type: 'mutant', kind: 'text', unit: u, text: `🛡 ${m.name || 'Barrier dome'}!`, col: '#9af0ff' });
        c.hold = 0.4;
      },
    },
    // Its reactor overloads: everything near burns while it lasts, and it takes two fifths more.
    overload: {
      begin(K, b, u, m, i, c, cnt, all) {
        if (!K.within(all, u.x, u.y, 420).length) { u.moveAt[i] = b.time + 1; return false; }
        c.zone = K.zone(b, { shape: 'ring', x: u.x, y: u.y, r: m.r, at: c.at, owner: u.uid, type: 'plasma', follow: true });
        return true;
      },
      land(K, b, u, c) {
        const m = c.move;
        Object.assign(u, { overloadUntil: b.time + m.dur, overloadR: m.r, overloadDmg: m.dmg });
        c.zone.dead = true;
        b.events.push({ type: 'mutant', kind: 'text', unit: u, text: '☢ Reactor overload!', col: '#7af0ff' });
        c.hold = 0.3;
      },
    },
    // Gone: invisible for a few seconds, and back beside the beast it wants (a shooter first).
    vanish: {
      begin(K, b, u, m, i, c, cnt, all) { if (!all.length) { u.moveAt[i] = b.time + 1; return false; } return true; },
      land(K, b, u, c) {
        const now = b.time, all = K.beasts(b);
        const t = all.filter((o) => o.reach >= 74).sort((a, b2) => b2.light - a.light)[0] || [...all].sort((a, b2) => b2.light - a.light)[0];
        const from = { x: u.x, y: u.y };
        if (t) {
          u.x = K.clampX(t.x + (t.x < 500 ? 1 : -1) * (u.r + t.r + 40), u.r + 10);
          u.y = Math.max(u.mutant.top || 300, Math.min(K.AH - 320, t.y + 30));
          u.target = t;
        }
        u.cloakUntil = now + (c.move.dur || 3);
        b.events.push({ type: 'mutant', kind: 'blink', unit: u, from });
        c.hold = 0.3;
      },
    },
  };

  // ------------------------------------------------------------------ setting an alien up
  function spawn(K, b, u) {
    const e = D.ENEMIES[u.kind];
    if (!e || e.world !== 9) return;
    u.xeno = true;
    // (Sam, 29 Nov: the smaller aliens drawn a third bigger; their footprint, and so the balance, unchanged.)
    if (!e.look.boss) u.drawK = (u.drawK || 1) * 1.3;
    const r = () => b.rng();
    switch (u.trait) {
      case 'vault': u.baseSpeed *= 1.55; break;
      case 'xshield': u.maxHp *= 2.4; u.hp = u.maxHp; u.baseSpeed *= 0.55; break;
      case 'zigzag': u.zigPh = r() * TAU; u.zigAmp = 260 + r() * 120; u.baseSpeed *= 1.1; break;
      case 'evade': u.zigPh = r() * TAU; u.zigAmp = 110; u.dodgeAt = b.time + 1; break;
      case 'repulse':
        // Dug in at the back: never moves; a long, slow, heavy shot; a red line shows who it aims at.
        Object.assign(u, { reach: Math.max(u.reach, 1150), baseSpeed: 0, swingRate: 0.38, shotMul: 1.7, shooter: true, aimLine: true, repulseAt: b.time + 2 });
        u.y = 160 + r() * 140;
        break;
      case 'reflect': u.reflectAt = b.time + 2 + r() * 2.5; break;
      case 'adapt': u.adaptEl = null; break;
      case 'puppeteer': u.baseSpeed *= 0.6; u.reach = Math.max(u.reach, 330); u.campY = 360 + r() * 140; u.campUntil = Infinity; break;
      case 'barrier': u.barrierUp = true; break;
      case 'warp': u.warp = true; u.reach = Math.max(u.reach, 230); break;
      case 'turret': Object.assign(u, { baseSpeed: 0, reach: Math.max(u.reach, 720), shooter: true, dmgType: 'plasma', swingRate: 0.7 }); break;
      default: break;
    }
    u.speed = u.baseSpeed;
  }

  // ------------------------------------------------------------------ blows on aliens, and theirs on beasts
  const ctrlOf = (b, u) => (u.linkTo ? b.units.find((o) => o.uid === u.linkTo && o.state !== 'dying') : null);
  function modify(K, b, o, dmg, by, heavy, type, tag) {
    if (b.level.world < 9 || type === 'dot') return null;
    const now = b.time;
    // An alien's blow on a beast: plasma burns (fire beasts too), psychic saps; a Warp Mage's flings it back.
    if (o.side === 'you') {
      if (!by || by.side !== 'foe' || type === 'thorns') return null;
      if (type === 'plasma' && !(o.passives && o.passives.fireproof)) { o.burnUntil = now + 3; o.burnDps = Math.max(o.burnDps || 0, dmg * 0.12); }
      if (type === 'psychic') { o.sapUntil = now + 4; o.slowUntil = Math.max(o.slowUntil, now + 1.5); }
      if (by.warp && !o.mutant && !(o.passives && o.passives.unshakeable) && !(o.warpedUntil > now) && o.state !== 'dying') {
        const from = { x: o.x, y: o.y };
        o.y = 1640 + b.rng() * 140; o.x = K.clampX(o.x + (b.rng() - 0.5) * 220, o.r + 10);
        o.stunUntil = Math.max(o.stunUntil, now + 0.5); o.warpedUntil = now + 3; o.target = null; o.state = 'walk';
        b.events.push({ type: 'mutant', kind: 'warp', unit: o, from });
      }
      return null;
    }
    if (o.side !== 'foe' || !by || by.side !== 'you' || type === 'thorns') return null;
    const el = K.elementOf(by), pierce = by.sunderUntil > now;
    // A drone worked by a living master: a fifth of a blow. Shorted out: half as much again.
    if (o.linkTo && ctrlOf(b, o)) { dmg *= 0.3; tag = 'linked'; }
    if (o.exposedUntil > now) dmg *= 1.5;
    // A tower shield: blows from in front of it (from your end of the field) mostly glance off.
    if (o.trait === 'xshield' && !pierce) {
      if (K.angDiff(Math.atan2(by.y - o.y, by.x - o.x), Math.PI / 2) < 0.95) { dmg *= 0.3; tag = 'armour'; } else tag = tag || 'flank';
    }
    // A reactor overloading: two fifths more.
    if (o.overloadUntil > now) { dmg *= 1.4; tag = tag || 'weak'; }
    // A mirror shield: three fifths thrown back at whoever struck.
    if (o.reflectUntil > now && !pierce) {
      const back = dmg * 0.6;
      dmg *= 0.4; tag = 'reflect';
      if (by.state !== 'dying') b.hurt(by, back, o, false, 'thorns');
    }
    // Adapting: whatever element last hurt it, a quarter of a blow, once it has had a moment to learn.
    if (o.trait === 'adapt' && el) {
      if (o.adaptEl === el && !pierce) { dmg *= 0.25; tag = 'resist'; }
      if (o.adaptNext !== el) { o.adaptNext = el; o.adaptAt = now + 1.2; }
    }
    // Dodging: three blows in ten miss outright.
    if (o.trait === 'evade' && !(o.stunUntil > now) && b.rng() < 0.3) { dmg = 0; tag = 'dodge'; }
    // A barrier dome: it soaks up blows (a heavy one twice over) until it breaks.
    if (o.domeUntil > now && o.domeHp > 0 && !pierce) {
      o.domeHp -= dmg * (heavy ? 2 : 1);
      dmg = 0; tag = 'barrier';
      if (o.domeHp <= 0) { o.domeUntil = 0; b.events.push({ type: 'mutant', kind: 'text', unit: o, text: 'Dome broken!', col: '#9af0ff' }); }
    }
    // A bubble barrier: every blow under a tenth of its health turned aside; a bigger one bursts it.
    if (o.barrierUp && dmg > 0) {
      if (dmg >= o.maxHp * 0.1 || pierce) { o.barrierUp = false; o.barrierAt = now + 12; b.events.push({ type: 'mutant', kind: 'text', unit: o, text: '🫧 Barrier burst!', col: '#9af0ff' }); }
      else { dmg = 0; tag = 'barrier'; }
    }
    return { dmg, tag };
  }

  // ------------------------------------------------------------------ every step
  function step(K, b, dt) {
    if (b.level.world < 9) return;
    const now = b.time;
    const all = K.beasts(b);
    // Controllers (Puppeteers, and bosses that work drones).
    const ctrls = b.units.filter((u) => u.side === 'foe' && u.state !== 'dying' && (u.trait === 'puppeteer' || (u.mutant && u.mutant.puppets)));
    for (const u of b.units) {
      if (u.state === 'dying') continue;
      // A beast freed from mind control.
      if (u.side === 'you') {
        if (u.charmedUntil && u.charmedUntil <= now) { u.charmedUntil = 0; u.target = null; b.events.push({ type: 'mutant', kind: 'text', unit: u, text: 'Freed!', col: '#9ae6ff' }); }
        continue;
      }
      if (!u.xeno) continue;
      const free = !(u.stunUntil > now);
      // Hp kept for a rewind.
      if (u.mutant && u.mutant.rewind && !(u.histAt > now)) { u.histAt = now + 0.5; (u.hpHist = u.hpHist || []).push(u.hp); if (u.hpHist.length > 24) u.hpHist.shift(); }
      // A reactor overloading burns what is near it.
      if (u.overloadUntil > now && !(u.overloadTick > now)) {
        u.overloadTick = now + 0.5;
        for (const o of K.within(all, u.x, u.y, u.overloadR || 200)) b.hurt(o, u.light * (u.overloadDmg || 1) * 0.5, u, false, 'plasma');
        K.pileHit(b, u.x, u.y, u.overloadR || 200, 0.2, u);
      }
      switch (u.trait) {
        case 'link': {
          if (!(u.linkCheck > now)) {
            u.linkCheck = now + 1;
            const c = ctrlOf(b, u) || nearest(ctrls, u.x, u.y)[0] || null;
            u.linkTo = c ? c.uid : null;
          }
          u.puppetOn = !!(u.linkTo && ctrlOf(b, u));
          break;
        }
        case 'zigzag': case 'evade': {
          // Weaving side to side as it walks (a dodger a little, a flitter a lot).
          if (free && (u.state === 'walk' || u.trait === 'evade')) u.x = K.clampX(u.x + Math.cos(now * (u.trait === 'evade' ? 3.4 : 2.6) + u.zigPh) * u.zigAmp * dt, u.r + 8);
          // A dodger side-steps and backs off when a beast squares up to it.
          if (u.trait === 'evade' && free && now >= u.dodgeAt && all.some((o) => o.target === u && Math.hypot(o.x - u.x, o.y - u.y) - o.r - u.r <= o.reach + 30)) {
            const from = { x: u.x, y: u.y };
            u.x = K.clampX(u.x + (u.x < 500 ? 1 : -1) * (90 + b.rng() * 60), u.r + 10);
            u.y = Math.max(200, u.y - 70 - b.rng() * 50);
            u.dodgeAt = now + 2.4; u.state = 'walk'; u.target = null;
            b.events.push({ type: 'mutant', kind: 'dodge', unit: u, from });
          }
          break;
        }
        case 'repulse': {
          // Its repulsor: anything close is blasted back down the field.
          if (free && now >= u.repulseAt) {
            const near = K.within(all, u.x, u.y, 230);
            if (near.length) {
              for (const o of near) { b.hurt(o, u.light * 1.2, u, false, 'shock'); K.knockFrom(b, o, u.x, u.y, 360); }
              u.repulseAt = now + 3.2;
              b.events.push({ type: 'mutant', kind: 'repulse', unit: u, r: 230 });
            } else u.repulseAt = now + 0.3;
          }
          break;
        }
        case 'reflect': {
          if (free && now >= u.reflectAt) { u.reflectUntil = now + 3; u.reflectAt = now + 3 + 4.5; b.events.push({ type: 'mutant', kind: 'text', unit: u, text: '🪞 Mirror up!', col: '#e0f0ff' }); }
          break;
        }
        case 'adapt': {
          if (u.adaptAt && now >= u.adaptAt) { u.adaptEl = u.adaptNext; u.adaptAt = 0; b.events.push({ type: 'mutant', kind: 'text', unit: u, text: `🧬 Adapts to ${MUTANTS.ELEMENT_WORD[u.adaptEl] || 'that'}!`, col: '#9ae8ff' }); }
          break;
        }
        case 'barrier': {
          if (!u.barrierUp && now >= (u.barrierAt || 0)) { u.barrierUp = true; b.events.push({ type: 'mutant', kind: 'text', unit: u, text: '🫧 Barrier up!', col: '#9af0ff' }); }
          break;
        }
        default: break;
      }
    }
    // Frozen time: beasts in it crawl.
    for (const z of b.zones) {
      if (z.kind !== 'stasis' || z.dead || now >= z.until) continue;
      for (const o of K.within(all, z.x, z.y, z.r)) { o.slowUntil = Math.max(o.slowUntil, now + 0.4); o.stasisUntil = now + 0.4; }
    }
  }

  /** A controller falls: its drones short out; a mind-controller's hold breaks. */
  function death(K, b, o) {
    if (b.level.world < 9) return;
    const now = b.time;
    if (o.side === 'foe' && (o.trait === 'puppeteer' || (o.mutant && o.mutant.puppets))) {
      for (const d of b.units) if (d.linkTo === o.uid && d.state !== 'dying') {
        d.linkTo = null; d.puppetOn = false; d.linkCheck = now + 3; d.stunUntil = Math.max(d.stunUntil, now + 2.5); d.exposedUntil = now + 8;
        b.events.push({ type: 'mutant', kind: 'text', unit: d, text: '⚡ Shorted out!', col: '#fff27a' });
      }
    }
    if (o.side === 'foe') for (const u of b.units) if (u.charmedBy === o.uid && u.charmedUntil > now) u.charmedUntil = now;
  }

  /** For the drawings: shields, barriers, links, aim, a dodge, an overload, adapting. */
  function pose(b, u, out) {
    if (!u.xeno) return;
    const now = b.time;
    out.reflect = u.reflectUntil > now;
    out.barrier = !!u.barrierUp;
    out.dome = u.domeUntil > now && u.domeHp > 0 ? u.domeHp / (u.domeMax || 1) : 0;
    out.adaptEl = u.adaptEl || null;
    out.puppet = !!(u.linkTo && ctrlOf(b, u));
    out.exposed = u.exposedUntil > now;
    out.overload = u.overloadUntil > now;
    out.cloaked = u.cloakUntil > now;
    out.repulse = u.trait === 'repulse' ? Math.max(0, 1 - (now - ((u.repulseAt || 0) - 3.2)) / 0.6) : 0;
    out.aim = u.aimLine && u.state === 'fight' ? Math.max(0, Math.min(1, 1 - u.swing)) : 0;
    out.stasis = false;
  }

  /** Lines between units: a Puppeteer's links to its drones, a mind's hold on a beast. */
  function links(K, b, out) {
    if (b.level.world < 9) return;
    const now = b.time;
    for (const u of b.units) {
      if (u.state === 'dying') continue;
      if (u.linkTo) { const c = ctrlOf(b, u); if (c) out.push({ x1: c.x, y1: c.y - c.r * 1.2, x2: u.x, y2: u.y - u.r * 0.8, col: '#c8a0ff' }); }
      if (u.side === 'you' && u.charmedUntil > now) { const c = b.units.find((o) => o.uid === u.charmedBy && o.state !== 'dying'); if (c) out.push({ x1: c.x, y1: c.y - c.r * 1.4, x2: u.x, y2: u.y - u.r, col: '#e07aff', wide: true }); }
    }
  }

  // ------------------------------------------------------------------ the twenty levels
  // A wave: [seconds (from the wave's start), enemy, across, how strong, options].
  const row = (t, id, xs, mul, o) => xs.map((x, k) => [t + k * 0.25, id, x, mul, o]);
  const levels = [
    { name: 'First Contact', tip: 'Skitterlings vault over your beasts for your coins: keep a guard at home.', waves: [
      [...row(1, 'grey_swarmling', [0.3, 0.5, 0.7]), ...row(4, 'skitterling', [0.4, 0.6])],
      [...row(0, 'skitterling', [0.3, 0.7]), ...row(1, 'grey_swarmling', [0.4, 0.6]), [3, 'skitterling', 0.5]],
      [[0, 'bulwark_trooper', 0.5], ...row(1, 'skitterling', [0.2, 0.8]), ...row(2, 'grey_swarmling', [0.4, 0.6]), [4, 'skitterling', 0.5]],
    ] },
    { name: 'Zorvax, the Grey Commander', tip: 'He drops troopers in pods behind your line. Earth beasts break his staff\'s focus; Void ones best of all.', bosses: [['zorvax', 3, 0.5]], peons: [[1, 'bulwark_trooper', 0.35], [1.3, 'bulwark_trooper', 0.65]], every: [[24, 'skitterling', 18]] },
    { name: 'The Long March', tip: 'Troopers turn blows from the front. Come at them from the sides.', waves: [
      [...row(1, 'bulwark_trooper', [0.3, 0.5, 0.7], 0.6), ...row(5, 'zig_flitter', [0.35, 0.65])],
      [...row(0, 'bulwark_trooper', [0.2, 0.4, 0.6, 0.8], 0.6), ...row(4, 'grey_swarmling', [0.3, 0.5, 0.7])],
      [...row(0, 'bulwark_trooper', [0.15, 0.32, 0.5, 0.68, 0.85], 0.6), ...row(3, 'zig_flitter', [0.3, 0.5, 0.7]), ...row(6, 'skitterling', [0.4, 0.6])],
    ] },
    { name: 'Sylith the Mind Weaver', tip: 'She turns your strongest beast against you. Stun her as she reaches, or Ward it. Her drones barely feel a blow while she lives.', bosses: [['sylith', 3, 0.5]], peons: [[1, 'puppet_drone', 0.35], [1.3, 'puppet_drone', 0.65]], every: [[30, 'puppet_drone', 24]] },
    { name: 'Snipers\' Ridge', tip: 'The snipers never move, and blast away whatever comes close. Shooters of your own reach them best.', waves: [
      [...row(1, 'spire_sniper', [0.3, 0.7], 0.55), ...row(2, 'bulwark_trooper', [0.4, 0.6], 0.55)],
      [[0, 'spire_sniper', 0.5, 0.55], ...row(1, 'zig_flitter', [0.25, 0.5, 0.75]), ...row(4, 'skitterling', [0.3, 0.7])],
      [...row(0, 'spire_sniper', [0.2, 0.5, 0.8], 0.55), ...row(1, 'bulwark_trooper', [0.35, 0.5, 0.65], 0.55), ...row(5, 'grey_swarmling', [0.4, 0.6])],
    ] },
    { name: 'Krag-Ul the Plasma Brute', tip: 'When its reactor overloads, back off: then pile in, for it takes far more. Water shorts it out.', bosses: [['kragul', 3, 0.5]], peons: [[1, 'bulwark_trooper', 0.4], [1.3, 'grey_swarmling', 0.6], [1.5, 'grey_swarmling', 0.7]], every: [[22, 'skitterling', 18]] },
    { name: 'Hall of Mirrors', tip: 'Hold back while a Prism Guard\'s mirror is up. Drones learn your elements: bring a mix.', waves: [
      [...row(1, 'prism_guard', [0.35, 0.65], 0.6), ...row(3, 'adaptive_drone', [0.25, 0.75])],
      [...row(0, 'adaptive_drone', [0.3, 0.5, 0.7]), ...row(2, 'zig_flitter', [0.35, 0.65]), [4, 'prism_guard', 0.5, 0.6]],
      [...row(0, 'prism_guard', [0.3, 0.5, 0.7], 0.6), ...row(2, 'adaptive_drone', [0.2, 0.4, 0.6, 0.8]), ...row(5, 'skitterling', [0.4, 0.6])],
    ] },
    { name: 'Aeon the Chrono Seer', tip: 'Stun it while it rewinds, or it winds its wounds back. Wind beasts unsettle it.', bosses: [['aeon', 3, 0.5]], peons: [[1, 'adaptive_drone', 0.35], [1.3, 'adaptive_drone', 0.65]], every: [[28, 'zig_flitter', 22]] },
    { name: 'Ambush', tip: 'They come out of the air in the middle of the field. Warp Mages throw your beasts back home: catch them first.', waves: [
      [...row(1, 'phase_dodger', [0.3, 0.7], 0.6, { portal: true }), ...row(2, 'skitterling', [0.4, 0.6])],
      [...row(0, 'warp_mage', [0.35, 0.65], 0.6, { portal: true }), ...row(1, 'phase_dodger', [0.2, 0.8]), ...row(4, 'grey_swarmling', [0.4, 0.5, 0.6])],
      [[0, 'puppeteer', 0.5, 0.6], ...row(0.5, 'puppet_drone', [0.3, 0.7]), ...row(2, 'phase_dodger', [0.25, 0.75], 0.6, { portal: true }), [4, 'warp_mage', 0.5, 0.6, { portal: true }]],
      [...row(0, 'skitterling', [0.2, 0.4, 0.6, 0.8]), ...row(1, 'warp_mage', [0.3, 0.7], 0.6, { portal: true }), ...row(3, 'phase_dodger', [0.4, 0.6], 0.6, { portal: true })],
    ] },
    { name: 'Vortigan the Engineer', tip: 'Break its turrets. Its barrier dome bursts under big hits; its laser grid runs straight down the field.', bosses: [['vortigan', 3, 0.5]], peons: [[1, 'bulwark_trooper', 0.35], [1.3, 'bulwark_trooper', 0.65]], every: [[30, 'bio_weaver', 26]] },
    { name: 'The Grey Legion', tip: 'Three waves, then the Commander himself.', waves: [
      [...row(1, 'grey_swarmling', [0.2, 0.35, 0.5, 0.65, 0.8]), ...row(3, 'skitterling', [0.3, 0.7])],
      [...row(0, 'bulwark_trooper', [0.3, 0.5, 0.7], 0.6), ...row(1, 'spire_sniper', [0.25, 0.75], 0.55)],
      [[0, 'zorvax', 0.5], ...row(1, 'bulwark_trooper', [0.3, 0.7], 0.6), ...row(3, 'zig_flitter', [0.4, 0.6])],
    ] },
    { name: 'Xyl\'Kara the Swarm Mother', tip: 'Break her egg clutches before they hatch, and keep spread out for when she comes up from below.', bosses: [['xylkara', 3, 0.5]], peons: [[1, 'xeno_larva', 0.3], [1.2, 'xeno_larva', 0.5], [1.4, 'xeno_larva', 0.7]], every: [[20, 'xeno_larva', 14]] },
    { name: 'Puppet Theatre', tip: 'Bring down the Puppeteers and their drones short out. Bubbles burst only under big hits.', waves: [
      [[1, 'puppeteer', 0.5, 0.6], ...row(1.5, 'puppet_drone', [0.3, 0.45, 0.6]), [4, 'barrier_warden', 0.5, 0.55]],
      [...row(0, 'puppeteer', [0.3, 0.7], 0.6), ...row(0.5, 'puppet_drone', [0.2, 0.4, 0.6, 0.8]), [3, 'bio_weaver', 0.5, 0.6]],
      [...row(0, 'barrier_warden', [0.3, 0.7], 0.55), [1, 'puppeteer', 0.5, 0.6], ...row(1.5, 'puppet_drone', [0.35, 0.65]), ...row(4, 'bio_weaver', [0.4, 0.6], 0.6)],
    ] },
    { name: 'Xal\'thar the Hunter', tip: 'It vanishes and comes back behind your line. Ward the beast it marks, or stun it first. Light finds it.', bosses: [['xalthar', 3, 0.5]], peons: [[1, 'phase_dodger', 0.35], [1.3, 'phase_dodger', 0.65]], every: [[25, 'skitterling', 18]] },
    { name: 'Siege Line', tip: 'A wall of shields marching on your coins. Flank them, and burst the bubbles with big hits.', waves: [
      [...row(1, 'bulwark_trooper', [0.15, 0.3, 0.45, 0.6, 0.75, 0.9], 0.55), ...row(3, 'barrier_warden', [0.35, 0.65], 0.5)],
      [...row(0, 'bulwark_trooper', [0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 0.82, 0.94], 0.55), ...row(1, 'spire_sniper', [0.3, 0.7], 0.5)],
      [...row(0, 'bulwark_trooper', [0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.88], 0.55), ...row(1, 'prism_guard', [0.35, 0.65], 0.55), ...row(3, 'bio_weaver', [0.4, 0.6], 0.55), ...row(5, 'barrier_warden', [0.2, 0.8], 0.5)],
    ] },
    { name: 'Minds Entwined', tip: 'The Weaver takes your beasts while the Seer stops time. Choose which to bring down first.', bosses: [['sylith', 3, 0.3], ['aeon', 10, 0.7]], peons: [[1, 'puppet_drone', 0.4], [1.2, 'puppet_drone', 0.6]], every: [[28, 'chrono_echo', 24]] },
    { name: 'Warpstorm', tip: 'Four waves out of thin air. Mix your elements for the drones, and catch the Warp Mages first.', waves: [
      [...row(1, 'warp_mage', [0.3, 0.7], 0.6, { portal: true }), ...row(2, 'zig_flitter', [0.4, 0.6])],
      [...row(0, 'adaptive_drone', [0.25, 0.5, 0.75]), ...row(1, 'phase_dodger', [0.35, 0.65], 0.6, { portal: true })],
      [...row(0, 'warp_mage', [0.2, 0.5, 0.8], 0.6, { portal: true }), ...row(2, 'skitterling', [0.3, 0.5, 0.7])],
      [...row(0, 'phase_dodger', [0.2, 0.4, 0.6, 0.8], 0.6, { portal: true }), ...row(1, 'adaptive_drone', [0.35, 0.65]), ...row(3, 'warp_mage', [0.4, 0.6], 0.6, { portal: true }), [5, 'prism_guard', 0.5, 0.6]],
    ] },
    { name: 'The Titan Walker', tip: 'Armoured in front: flank it. When it breaks, Zorvax climbs out, and he must fall too.', bosses: [['titan_walker', 4, 0.5]], peons: [[1, 'bulwark_trooper', 0.3], [1.2, 'bulwark_trooper', 0.7], [3, 'spire_sniper', 0.5, 0.5]], every: [[26, 'skitterling', 20]] },
    { name: 'The Dominion Gauntlet', tip: 'Three fights in turn: the Brute, then the Hunter and the Engineer together, then the Swarm Mother.', bosses: [['kragul', 3, 0.5], ['xalthar', 0, 0.3, { after: true }], ['vortigan', 0, 0.7, { with: true }], ['xylkara', 0, 0.5, { after: true }]], peons: [] },
    { name: 'The Overmind', tip: 'The last battle there is. Everything you have learned, at once.', bosses: [['overmind', 4, 0.5]], peons: [[1, 'bulwark_trooper', 0.3], [1.2, 'bulwark_trooper', 0.7], [3, 'puppeteer', 0.5, 0.55]], every: [[30, 'skitterling', 22], [40, 'warp_mage', 34]] },
  ];

  const short = { zorvax: 'Zorvax', sylith: 'Sylith', kragul: 'Krag-Ul', aeon: 'Aeon', vortigan: 'Vortigan', xylkara: 'Xyl\'Kara', xalthar: 'Xal\'thar', titan_walker: 'The Titan Walker', zorvax_pilot: 'Zorvax', overmind: 'The Overmind' };

  MUTANTS.extend(9, { enemies, bosses, levels, moves: MOVES, step, death, pose, short, modify, spawn, links });
})();
