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
    node: { icon: '🛡', name: 'Shield generator', text: 'Does not move or fight. While it stands, the Titan Walker takes half of every blow.' },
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
    P(18, 'shield_node', 'Shield Generator', 'tank', 1.0, M('#6a7a8a', '#2a3038', '#7af0ff', '#7af0ff', { art: 'node', trait: 'node' }), 'Set down by the Titan Walker. While one stands, the Walker takes only half of every blow.'),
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
        { kind: 'barrage', every: 12, first: 7, wind: 1.1, n: 7, r: 85, gap: 0.16, dmg: 2.5, type: 'plasma', name: 'Creeping barrage' },
        { kind: 'volley', every: 8, first: 5, wind: 1.0, count: [2, 3, 3], w: 60, dmg: 2.6, type: 'plasma', name: 'Plasma volley' },
      ],
      phases: [{ at: 0.66, text: 'Zorvax calls up the reserves!', spawn: [['bulwark_trooper', 2]] }, { at: 0.33, text: 'Zorvax takes the field himself!', haste: 0.75, speed: 1.3 }],
      notes: 'He drops troopers in pods behind your line and calls strikes on your coins. Keep a guard at home.',
    },
    sylith: {
      top: 420, r: 112, speed: 60, reach: 260, ranged: true, hp: 1.05, atk: 0.95, multi: 1, area: 0.3, type: 'psychic', weak: { VOID: 1.6, DEITY: 1.3 }, resist: { LIGHT: 0.5, COSMIC: 0.6 }, puppets: true,
      moves: [
        { kind: 'mindcontrol', every: 13, first: 7, wind: 2.2, count: [1, 1, 2], range: 1100, dur: 6, name: 'Mind control' },
        { kind: 'lattice', every: 10, first: 4, wind: 1.4, range: 900, link: 240, dmg: 1.6, name: 'Thought lattice' },
        { kind: 'swarm', every: 14, first: 11, wind: 0.9, count: [2, 3, 3], peon: 'puppet_drone', mul: 0.45, name: 'Puppets' },
        { kind: 'strings', every: 12, first: 15, wind: 0.9, count: [2, 2, 3], range: 800, dur: 3, pull: 170, dmg: 0.7, phase: 1, name: 'Puppet strings' },
      ],
      phases: [{ at: 0.66, text: 'Sylith reaches into every mind!' }, { at: 0.33, text: 'Sylith\'s third eye opens!', haste: 0.75, spawn: [['puppet_drone', 3]] }],
      notes: 'She takes over your strongest beast for six seconds: stun her while she reaches, or Ward it. Her drones barely feel a blow while she lives.',
    },
    kragul: {
      top: 460, r: 140, speed: 75, reach: 95, hp: 1.4, atk: 1.15, multi: 3, area: 0.6, type: 'plasma', weak: { WATER: 1.6, EARTH: 1.3 }, resist: { FIRE: 0.4, LIGHT: 0.7 },
      moves: [
        { kind: 'fissure', every: 8, first: 3, wind: 1.0, len: 1000, w: 90, dmg: 3.2, linger: 4, name: 'Plasma fissure' },
        { kind: 'rush', every: 13, first: 7, wind: 1.0, len: 850, dmg: 3.5, knock: 140, name: 'Reactor rush' },
        { kind: 'hurl', every: 10, first: 5, wind: 0.8, range: 280, r: 130, dmg: 3, name: 'Hurl' },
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
        { kind: 'decay', every: 11, first: 8, wind: 1.1, r: 520, spread: 0.55, dur: 7, dmg: 1.2, name: 'Decay' },
        { kind: 'timeskip', every: 9, first: 6, wind: 0.6, r: 150, dur: 4, name: 'Time skip' },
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
        { kind: 'mines', every: 12, first: 15, wind: 1.0, count: [3, 4, 5], r: 110, dur: 20, dmg: 3, phase: 1, name: 'Plasma mines' },
      ],
      phases: [{ at: 0.66, text: 'Vortigan builds faster!', haste: 0.85 }, { at: 0.33, text: 'Overclocked!', haste: 0.75 }],
      notes: 'Break its turrets and burst its barrier dome with big hits. Its laser grid runs straight down the field: step out of the glowing lines.',
    },
    xylkara: {
      top: 480, r: 145, speed: 60, reach: 100, hp: 1.4, atk: 1.05, multi: 3, area: 0.5, type: 'acid', weak: { FIRE: 1.7, LIGHT: 1.3 }, resist: { EARTH: 0.5, WATER: 0.6 },
      moves: [
        { kind: 'cocoon', every: 13, first: 5, wind: 1.6, count: [1, 1, 2], range: 1000, dur: 4.5, dmg: 1, peon: 'xeno_larva', brood: 2, mul: 0.4, name: 'Cocoon' },
        { kind: 'tide', every: 11, first: 8, wind: 1.3, h: 110, dur: 3, gapW: 230, dmg: 1.6, name: 'Acid tide' },
        { kind: 'scythe', every: 6, first: 3, wind: 0.6, r: 260, dur: 0.8, dmg: 4, knock: 140, name: 'Tail scythe' },
        { kind: 'drop', every: 14, first: 12, wind: 1.0, count: [2, 3, 3], r: 100, burst: true, peon: 'xeno_larva', mul: 0.4, dmg: 2, type: 'acid', phase: 1, name: 'Brood burst' },
      ],
      phases: [{ at: 0.66, text: 'The brood boils over!', spawn: [['xeno_larva', 4]] }, { at: 0.33, text: 'Xyl\'Kara shrieks!', haste: 0.75 }],
      notes: 'She wraps your strongest beast in a cocoon that hatches larvae: Ward it, or keep it out of her reach. Her acid tide has one gap in it; her tail sweeps right round her.',
    },
    xalthar: {
      top: 420, r: 118, speed: 85, reach: 110, hp: 1.2, atk: 1.15, multi: 2, area: 0.3, type: 'plasma', weak: { LIGHT: 1.6, WIND: 1.3 }, resist: { VOID: 0.5, EARTH: 0.6 },
      moves: [
        { kind: 'vanish', every: 12, first: 5, wind: 0.6, dur: 3, name: 'Vanish' },
        { kind: 'skewer', every: 11, first: 8, wind: 1.6, len: 1300, dmg: 7, pin: 3, name: 'Skewer' },
        { kind: 'mines', every: 12, first: 3, wind: 0.8, count: [2, 3, 4], trap: true, r: 60, dur: 25, dmg: 2, stun: 2.5, name: 'Bear traps' },
        { kind: 'execute', every: 13, first: 14, wind: 1.6, below: 0.4, dmg: 6, phase: 1, name: 'Execute' },
      ],
      phases: [{ at: 0.66, text: 'Xal\'thar sharpens its blades!', haste: 0.85 }, { at: 0.33, text: 'The hunter takes trophies!', haste: 0.7, speed: 1.2 }],
      notes: 'It vanishes and comes back behind your line, skewers your strongest beast to the ground, sets bear traps, and finishes off any beast it finds weak unless that beast is warded.',
    },
    titan_walker: {
      top: 520, r: 155, speed: 38, reach: 260, ranged: true, hp: 1.7, atk: 1.15, multi: 3, area: 0.6, type: 'plasma', armour: { front: 0.5, side: 1.1, back: 1.5 }, weak: { WATER: 1.5, EARTH: 1.3 }, resist: { FIRE: 0.5, WIND: 0.5 },
      moves: [
        { kind: 'lockon', every: 10, first: 4, wind: 2.0, count: [3, 4, 5], r: 90, dmg: 2.8, name: 'Missile lock' },
        { kind: 'rail', every: 11, first: 8, wind: 1.7, w: 110, dmg: 5, name: 'Railgun' },
        { kind: 'piston', every: 6, first: 3, wind: 0.6, r: 120, gap: 0.3, dmg: 1.6, name: 'Piston stomp' },
        { kind: 'shieldgen', every: 18, first: 12, wind: 1.0, mul: 0.5, phase: 1, name: 'Shield generators' },
      ],
      phases: [{ at: 0.66, text: 'Shield generators online!' }, { at: 0.25, text: 'The cockpit bursts open: Zorvax climbs out!', spawn: [['zorvax_pilot', 1]], haste: 0.8 }],
      notes: 'Armoured in front: flank it. While its shield generators stand it takes half: break them. When it breaks, Zorvax climbs out to fight on, and he must fall too.',
    },
    zorvax_pilot: {
      top: 380, r: 105, speed: 70, reach: 230, ranged: true, hp: 1.2, atk: 1.3, multi: 2, area: 0.4, type: 'plasma', weak: { VOID: 1.5, EARTH: 1.3 }, resist: { LIGHT: 0.5 },
      moves: [
        { kind: 'volley', every: 6, first: 2, wind: 0.9, count: 3, w: 60, dmg: 2.6, type: 'plasma', name: 'Plasma volley' },
        { kind: 'drop', every: 11, first: 5, wind: 0.9, count: 2, r: 95, peon: 'skitterling', mul: 0.4, dmg: 2, name: 'Drop pods' },
      ],
      phases: [{ at: 0.5, text: 'Zorvax will not yield!', haste: 0.75 }],
    },
    overmind: {
      top: 560, r: 160, speed: 30, reach: 260, ranged: true, hp: 2.6, atk: 1.3, multi: 3, area: 0.5, type: 'psychic', weak: { DEITY: 1.5, LIGHT: 1.3 }, resist: { VOID: 0.4, COSMIC: 0.6, WIND: 0.6 }, enrage: 240, puppets: true,
      moves: [
        { kind: 'gaze', every: 9, first: 3, wind: 1.5, count: [4, 5, 6, 8], w: 50, dmg: 2.4, name: 'Thousand eyes' },
        { kind: 'mindcontrol', every: 14, first: 8, wind: 2.2, count: [1, 1, 2, 3], range: 1300, dur: 6, name: 'Dominate' },
        { kind: 'prison', every: 13, first: 10, wind: 1.6, count: [1, 2, 2, 3], dur: 6, free: 0.05, name: 'Thought prison' },
        { kind: 'swarm', every: 13, first: 4, wind: 0.9, count: [3, 3, 4, 4], peon: 'puppet_drone', mul: 0.45, phase: 1, upto: 1, name: 'Drone swarm' },
        { kind: 'storm', every: 11, first: 6, wind: 0.8, dur: 3.5, every2: 0.2, r: 70, dmg: 2.2, phase: 2, name: 'Neural storm' },
        { kind: 'implode', every: 13, first: 8, wind: 2.0, range: 1000, pull: 130, r: 360, dmg: 4, knock: 220, phase: 2, name: 'Implosion' },
        { kind: 'prism', every: 16, first: 2, wind: 0.9, dur: 12, phase: 3, name: 'Prismatic mind' },
        { kind: 'gaze', every: 7, first: 5, wind: 1.3, count: [8, 8, 8, 10], w: 50, dmg: 2.6, phase: 3, name: 'Thousand eyes' },
      ],
      phases: [{ at: 0.75, text: 'The Overmind calls its drones!', spawn: [['puppeteer', 1]] }, { at: 0.5, text: 'The Overmind bends time!', spawn: [['bio_weaver', 2]] }, { at: 0.25, text: 'The Overmind shields itself in thought!', haste: 0.7 }],
      notes: 'Four forms as it weakens: a thousand eyes and minds taken, then drones and a thought prison (strike it hard to free your beasts), then a neural storm and an implosion (stun it as it gathers), then a prismatic shield that only three different elements can shatter.',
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
        pts.forEach((p, k) => c.zones.push(K.zone(b, { shape: 'ring', x: p.x, y: p.y, r: m.r, at: c.at + 0.7 + k * 0.3, owner: u.uid, type: m.type || 'crush', pod: !m.burst, burst: !!m.burst, onLand: { spawn: m.peon, mul: m.mul || 0.4, dmg: m.dmg || 1.5 } })));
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

  // ------------------------------------------------------------------ 1.6, their own moves
  // (Sam, 29 Nov: World 9's bosses used moves copied from Worlds 7 and 8. Each now has its own.)
  const lineHits = (K, b, z) => K.beasts(b).filter((o) => K.inLine(o, z.x, z.y, z.a, z.len, z.w / 2 + o.r * 0.6));
  const beamFx = (b, z, mtype, w) => b.events.push({ type: 'mutant', kind: 'beam', unit: { x: z.x, y: z.y, r: 0 }, a: z.a, len: z.len, w: w || z.w, mtype });
  const shrug = (b, o, now) => {
    if (o.wardUntil > now) { o.wardUntil = -1; b.events.push({ type: 'mutant', kind: 'text', unit: o, text: 'Warded!', col: '#9ae6ff' }); return true; }
    if (o.passives && o.passives.unshakeable) { b.events.push({ type: 'mutant', kind: 'text', unit: o, text: 'Unshaken!', col: '#9ae6ff' }); return true; }
    return false;
  };
  const follow = (c) => (K, b, u, dt) => { (c.targets || []).forEach((o, k) => { const z = c.zones[k]; if (z && o.state !== 'dying') { z.x = o.x; z.y = o.y; } }); };
  Object.assign(MOVES, {
    // Zorvax: a line of shells marching across the field, one after another.
    barrage: {
      begin(K, b, u, m, i, c, cnt, all) {
        const p = K.cluster(b, u, 150, 1600) || (all[0] ? { x: all[0].x, y: all[0].y } : null);
        if (!p) { u.moveAt[i] = b.time + 1; return false; }
        const y = Math.min(K.AH - 200, p.y), n = m.n || 7, dir = p.x < 500 ? 1 : -1;
        for (let k = 0; k < n; k++) c.zones.push(K.zone(b, { shape: 'ring', x: 500 - dir * 430 + dir * k * (860 / (n - 1)), y: y + Math.sin(k * 1.7) * 40, r: m.r || 85, at: c.at + k * (m.gap || 0.16), owner: u.uid, type: m.type || 'plasma', fall: 'shell', onLand: { dmg: u.light * m.dmg, type: m.type || 'plasma', move: 'barrage', pileSec: 0.8 } }));
        return true;
      },
      land(K, b, u, c) { c.hold = 0.4; },
    },
    // Zorvax: three bolts at three beasts (shooters first), each line following its beast as it charges.
    volley: {
      begin(K, b, u, m, i, c, cnt, all) {
        const t = [...all].sort((a, b2) => (b2.reach >= 74) - (a.reach >= 74) || Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b2.x - u.x, b2.y - u.y)).slice(0, cnt);
        if (!t.length) { u.moveAt[i] = b.time + 1; return false; }
        c.targets = t;
        for (const o of t) c.zones.push(K.zone(b, { shape: 'line', x: u.x, y: u.y, a: Math.atan2(o.y - u.y, o.x - u.x), len: Math.hypot(o.x - u.x, o.y - u.y) + 160, w: m.w || 60, at: c.at, owner: u.uid, type: m.type || 'plasma' }));
        return true;
      },
      wind(K, b, u, dt, c) { c.targets.forEach((o, k) => { const z = c.zones[k]; if (!z || o.state === 'dying') return; z.x = u.x; z.y = u.y; z.a = Math.atan2(o.y - u.y, o.x - u.x); z.len = Math.hypot(o.x - u.x, o.y - u.y) + 160; }); },
      land(K, b, u, c) {
        const m = c.move;
        for (const z of c.zones) { K.blast(b, u, lineHits(K, b, z), u.light * m.dmg, m.type || 'plasma'); if (K.inLine(K.YOUR_PILE, z.x, z.y, z.a, z.len, z.w / 2 + K.PILE_R * 0.6)) K.takePile(b, 1, u); z.dead = true; beamFx(b, z, m.type || 'plasma'); }
        c.hold = 0.4;
      },
    },
    // Sylith: threads of thought between beasts standing close; each is hurt by how many it is tied to.
    lattice: {
      begin(K, b, u, m, i, c, cnt, all) {
        const list = all.filter((o) => Math.hypot(o.x - u.x, o.y - u.y) <= (m.range || 900)), links = [];
        for (let a = 0; a < list.length; a++) for (let d = a + 1; d < list.length; d++) if (Math.hypot(list[a].x - list[d].x, list[a].y - list[d].y) <= (m.link || 240)) links.push([list[a], list[d]]);
        if (!links.length) { u.moveAt[i] = b.time + 1.5; return false; }
        c.links = links.slice(0, 16);
        for (const [p, q] of c.links) c.zones.push(K.zone(b, { shape: 'line', x: p.x, y: p.y, a: Math.atan2(q.y - p.y, q.x - p.x), len: Math.hypot(q.x - p.x, q.y - p.y), w: 14, at: c.at, owner: u.uid, type: 'psychic', thread: true }));
        return true;
      },
      wind(K, b, u, dt, c) { c.links.forEach(([p, q], k) => { const z = c.zones[k]; if (!z) return; z.x = p.x; z.y = p.y; z.a = Math.atan2(q.y - p.y, q.x - p.x); z.len = Math.hypot(q.x - p.x, q.y - p.y); }); },
      land(K, b, u, c) {
        const m = c.move, count = new Map();
        for (const [p, q] of c.links) {
          if (p.state === 'dying' || q.state === 'dying' || Math.hypot(p.x - q.x, p.y - q.y) > (m.link || 240) * 1.25) continue;
          count.set(p, (count.get(p) || 0) + 1); count.set(q, (count.get(q) || 0) + 1);
          b.events.push({ type: 'mutant', kind: 'chain', unit: u, pts: [{ x: p.x, y: p.y - p.r }, { x: q.x, y: q.y - q.r }], col: '224,122,255' });
        }
        for (const [o, n] of count) b.hurt(o, u.light * m.dmg * Math.min(4, n), u, n >= 3, 'psychic');
        for (const z of c.zones) z.dead = true;
        c.hold = 0.5;
      },
    },
    // Sylith: strings on the strongest beasts, dragging them to her while she holds (a stun lets go).
    strings: {
      begin(K, b, u, m, i, c, cnt, all) {
        const t = all.filter((o) => Math.hypot(o.x - u.x, o.y - u.y) <= (m.range || 800)).sort((a, b2) => b2.light - a.light).slice(0, cnt);
        if (!t.length) { u.moveAt[i] = b.time + 1; return false; }
        c.targets = t; c.channel = true;
        return true;
      },
      land(K, b, u, c) { c.until = b.time + c.move.dur; },
      tick(K, b, u, dt, c) {
        const m = c.move, now = b.time;
        c.targets = c.targets.filter((o) => o.state !== 'dying');
        for (const o of c.targets) {
          if (o.passives && o.passives.unshakeable) continue;
          const d = Math.hypot(u.x - o.x, u.y - o.y) || 1;
          if (d > u.r + o.r + 40) { const st = Math.min(d, (m.pull || 160) * dt); o.x += ((u.x - o.x) / d) * st; o.y += ((u.y - o.y) / d) * st; o.stunUntil = Math.max(o.stunUntil, now + 0.15); }
        }
        if (!(c.nextTick > now)) { c.nextTick = now + 0.5; for (const o of c.targets) b.hurt(o, u.light * m.dmg, u, false, 'psychic'); }
        if (now >= c.until || !c.targets.length) u.cast = null;
      },
    },
    // Krag-Ul: a crack of plasma running from its fist towards your line, burning for a while after.
    fissure: {
      begin(K, b, u, m, i, c) {
        const tgt = K.cluster(b, u, 120, 1200) || K.YOUR_PILE;
        c.zone = K.zone(b, { shape: 'line', x: u.x, y: u.y, a: Math.atan2(tgt.y - u.y, tgt.x - u.x), len: m.len || 1000, w: m.w || 90, at: c.at, owner: u.uid, type: 'plasma', crack: true });
        return true;
      },
      land(K, b, u, c) {
        const m = c.move, z = c.zone, now = b.time;
        const hit = lineHits(K, b, z);
        K.blast(b, u, hit, u.light * m.dmg, 'plasma');
        for (const o of hit) { const along = (o.x - z.x) * Math.cos(z.a) + (o.y - z.y) * Math.sin(z.a); K.knockFrom(b, o, z.x + Math.cos(z.a) * along, z.y + Math.sin(z.a) * along, 110); }
        if (K.inLine(K.YOUR_PILE, z.x, z.y, z.a, z.len, z.w / 2 + K.PILE_R * 0.6)) K.takePile(b, 1.5, u);
        Object.assign(z, { linger: true, kind: 'fissure', until: now + (m.linger || 4), dps: u.light * m.dmg * 0.25 });
        beamFx(b, z, 'plasma');
        c.hold = 0.5;
      },
    },
    // Krag-Ul: a rush on its reactor at a crowd, everything in the way thrown aside, a burning trail behind.
    rush: {
      begin(K, b, u, m, i, c) {
        const p = K.cluster(b, u, 150, 1300) || K.YOUR_PILE;
        c.a = Math.atan2(p.y - u.y, p.x - u.x); c.len = Math.min(m.len || 850, Math.max(0, Math.hypot(p.x - u.x, p.y - u.y) - 60));
        if (c.len < 150) { u.moveAt[i] = b.time + 1.5; return false; }
        c.from = { x: u.x, y: u.y };
        c.zone = K.zone(b, { shape: 'line', x: u.x, y: u.y, a: c.a, len: c.len, w: u.r * 1.8, at: c.at, owner: u.uid, type: 'plasma' });
        c.hit = new Set(); c.done = 0;
        return true;
      },
      land(K, b, u, c) { c.zone.dead = true; },
      tick(K, b, u, dt, c) {
        const m = c.move, sp = 1100 * dt;
        c.done += sp;
        u.x = K.clampX(u.x + Math.cos(c.a) * sp, u.r + 6); u.y = Math.min(K.AH - 220, Math.max(u.mutant.top || 160, u.y + Math.sin(c.a) * sp));
        for (const o of K.beasts(b)) if (!c.hit.has(o.uid) && Math.hypot(o.x - u.x, o.y - u.y) - o.r < u.r * 1.1) { c.hit.add(o.uid); b.hurt(o, u.light * m.dmg, u, true, 'plasma'); K.knockFrom(b, o, u.x, u.y, m.knock || 140); }
        if (!c.hitPile && Math.hypot(K.YOUR_PILE.x - u.x, K.YOUR_PILE.y - u.y) < u.r + K.PILE_R) { c.hitPile = true; K.takePile(b, 2, u); }
        if (c.done >= c.len || u.y >= K.AH - 220) {
          K.zone(b, { shape: 'line', x: c.from.x, y: c.from.y, a: Math.atan2(u.y - c.from.y, u.x - c.from.x), len: Math.hypot(u.x - c.from.x, u.y - c.from.y), w: 70, at: b.time, owner: u.uid, type: 'plasma', linger: true, kind: 'fissure', until: b.time + 4, dps: u.light * m.dmg * 0.2 });
          u.cast = null;
        }
      },
    },
    // Krag-Ul: seizes the nearest beast and throws it into your biggest crowd.
    hurl: {
      begin(K, b, u, m, i, c, cnt, all) {
        const t = nearest(all.filter((o) => Math.hypot(o.x - u.x, o.y - u.y) - o.r - u.r <= (m.range || 280)), u.x, u.y)[0];
        const p = t && (K.cluster(b, t, 140, 1400) || { x: K.YOUR_PILE.x, y: K.YOUR_PILE.y - 200 });
        if (!t) { u.moveAt[i] = b.time + 1; return false; }
        c.target = t; c.to = { x: p.x, y: p.y };
        c.zones.push(K.zone(b, { shape: 'ring', x: t.x, y: t.y, r: t.r + 30, at: c.at, owner: u.uid, type: 'crush', small: true, grab: 'arm' }));
        c.zones.push(K.zone(b, { shape: 'ring', x: p.x, y: p.y, r: m.r || 130, at: c.at, owner: u.uid, type: 'crush', icon: '💥' }));
        return true;
      },
      wind(K, b, u, dt, c) { const t = c.target; if (t && t.state !== 'dying') { c.zones[0].x = t.x; c.zones[0].y = t.y; } },
      land(K, b, u, c) {
        const m = c.move, t = c.target, now = b.time;
        for (const z of c.zones) z.dead = true;
        if (!t || t.state === 'dying' || shrug(b, t, now)) { c.hold = 0.3; return; }
        const from = { x: t.x, y: t.y };
        t.x = K.clampX(c.to.x, t.r + 8); t.y = Math.max(200, Math.min(K.AH - 60, c.to.y));
        K.blast(b, u, K.within(K.beasts(b), t.x, t.y, m.r || 130), u.light * m.dmg, 'crush', { stun: 0.8 });
        K.pileHit(b, t.x, t.y, m.r || 130, 1, u);
        b.events.push({ type: 'mutant', kind: 'hurl', unit: t, from });
        c.hold = 0.5;
      },
    },
    // Aeon: a cone of years: beasts in it strike softer and move slower for a while.
    decay: {
      begin(K, b, u, m, i, c) {
        const p = K.cluster(b, u, 150, m.r || 520);
        if (!p) { u.moveAt[i] = b.time + 1; return false; }
        c.a = Math.atan2(p.y - u.y, p.x - u.x);
        c.zone = K.zone(b, { shape: 'cone', x: u.x, y: u.y, r: m.r || 520, a: c.a, spread: m.spread || 0.55, at: c.at, owner: u.uid, type: 'psychic', follow: true, icon: '⌛' });
        return true;
      },
      land(K, b, u, c) {
        const m = c.move, now = b.time, R = m.r || 520, sp = m.spread || 0.55;
        for (const o of K.beasts(b).filter((q) => Math.hypot(q.x - u.x, q.y - u.y) - q.r <= R && K.angDiff(Math.atan2(q.y - u.y, q.x - u.x), c.a) < sp + 0.1)) {
          b.hurt(o, u.light * m.dmg, u, false, 'psychic');
          o.sapUntil = Math.max(o.sapUntil || 0, now + (m.dur || 7)); o.slowUntil = Math.max(o.slowUntil, now + (m.dur || 7)); o.agedUntil = now + (m.dur || 7);
        }
        c.zone.dead = true; c.hold = 0.5;
        b.events.push({ type: 'mutant', kind: 'text', unit: u, text: '⌛ Decay!', col: '#ffe08a' });
      },
    },
    // Aeon: gone for a moment, leaving frozen time where it stood, and back where the fewest beasts are.
    timeskip: {
      begin(K, b, u, m, i, c, cnt, all) { if (!all.length) { u.moveAt[i] = b.time + 1; return false; } c.zone = K.zone(b, { shape: 'ring', x: u.x, y: u.y, r: m.r || 150, at: c.at, owner: u.uid, type: 'psychic', follow: true, icon: '⏳' }); return true; },
      land(K, b, u, c) {
        const m = c.move, now = b.time, all = K.beasts(b), from = { x: u.x, y: u.y };
        Object.assign(c.zone, { follow: false, linger: true, kind: 'stasis', until: now + (m.dur || 4) });
        let best = 500, bn = Infinity;
        for (const x of [180, 500, 820]) { const n = all.filter((o) => Math.abs(o.x - x) < 200).length; if (n < bn) { bn = n; best = x; } }
        u.x = K.clampX(best, u.r + 10); u.y = Math.max(u.mutant.top || 300, Math.min(K.AH - 700, u.y - 80));
        u.cloakUntil = now + 1.2;
        b.events.push({ type: 'mutant', kind: 'blink', unit: u, from });
        c.hold = 0.3;
      },
    },
    // Vortigan (and Xal'thar's bear traps): hidden among your beasts, set off by the first beast that steps on one.
    mines: {
      begin(K, b, u, m, i, c, cnt, all) {
        if (!all.length) { u.moveAt[i] = b.time + 1; return false; }
        c.spots = [];
        for (let k = 0; k < cnt; k++) { const o = all[(k * 3 + Math.floor(b.time * 7)) % all.length]; const x = K.clampX(o.x + ((k * 97) % 180) - 90, 60), y = Math.max(400, Math.min(K.AH - 260, o.y - 110 - (k % 2) * 60)); c.spots.push({ x, y }); c.zones.push(K.zone(b, { shape: 'ring', x, y, r: 40, at: c.at, owner: u.uid, type: m.trap ? 'crush' : 'plasma', small: true })); }
        return true;
      },
      land(K, b, u, c) {
        const m = c.move, now = b.time;
        c.zones.forEach((z) => Object.assign(z, { linger: true, kind: m.trap ? 'trap' : 'mine', until: now + (m.dur || 20), armAt: now + 0.6, blastR: m.r || 110, dmg: u.light * m.dmg, stun: m.stun || 0, r: 40 }));
        c.hold = 0.4;
      },
    },
    // Xyl'Kara: your strongest beast wrapped in a cocoon: held, eaten at by acid, and larvae hatch from it.
    cocoon: {
      begin(K, b, u, m, i, c, cnt, all) {
        const t = all.filter((o) => !(o.cocoonUntil > b.time) && Math.hypot(o.x - u.x, o.y - u.y) <= (m.range || 1000)).sort((a, b2) => b2.maxHp * b2.light - a.maxHp * a.light).slice(0, cnt);
        if (!t.length) { u.moveAt[i] = b.time + 1; return false; }
        c.targets = t;
        for (const o of t) c.zones.push(K.zone(b, { shape: 'ring', x: o.x, y: o.y, r: o.r + 30, at: c.at, owner: u.uid, type: 'acid', small: true, icon: '🕸' }));
        return true;
      },
      wind(K, b, u, dt, c) { follow(c)(K, b, u, dt); },
      land(K, b, u, c) {
        const m = c.move, now = b.time;
        c.targets.forEach((o, k) => {
          if (c.zones[k]) c.zones[k].dead = true;
          if (o.state === 'dying' || shrug(b, o, now)) return;
          Object.assign(o, { cocoonUntil: now + (m.dur || 4.5), cocoonDps: u.light * m.dmg * 0.25, cocoonPeon: m.peon, cocoonN: m.brood || 2, cocoonMul: m.mul || 0.4, stunUntil: Math.max(o.stunUntil, now + (m.dur || 4.5)) });
          b.events.push({ type: 'mutant', kind: 'text', unit: o, text: '🕸 Cocooned!', col: '#d8ff8a' });
        });
        c.hold = 0.5;
      },
    },
    // Xyl'Kara: a tide of acid sweeping down the whole field, with one gap in it to stand in.
    tide: {
      begin(K, b, u, m, i, c, cnt, all) {
        const gap = 160 + ((Math.floor(b.time * 13) * 211) % 680);
        c.zone = K.zone(b, { shape: 'band', x: 0, y: u.y + u.r, h: m.h || 110, gap, gapW: m.gapW || 230, at: c.at, owner: u.uid, type: 'acid' });
        return true;
      },
      land(K, b, u, c) { c.y0 = c.zone.y; },
      tick(K, b, u, dt, c) {
        const m = c.move, now = b.time, z = c.zone, k = Math.min(1, (now - c.at) / (m.dur || 3));
        z.y = c.y0 + (K.AH - 60 - c.y0) * k;
        if (!(c.nextTick > now)) {
          c.nextTick = now + 0.2;
          const mid = z.y + z.h / 2;
          for (const o of K.beasts(b)) if (Math.abs(o.y - mid) < z.h / 2 + o.r * 0.5 && Math.abs(o.x - z.gap) > z.gapW / 2) { b.hurt(o, u.light * m.dmg * 0.4, u, false, 'acid'); o.slowUntil = Math.max(o.slowUntil, now + 1.2); }
          if (Math.abs(K.YOUR_PILE.y - mid) < z.h / 2 + K.PILE_R * 0.5 && Math.abs(K.YOUR_PILE.x - z.gap) > z.gapW / 2) K.takePile(b, 0.4, u);
        }
        if (k >= 1) { z.dead = true; u.cast = null; }
      },
    },
    // Xyl'Kara: her bladed tail swung right round her, throwing back whatever it catches.
    scythe: {
      begin(K, b, u, m, i, c, cnt, all) {
        if (!K.within(all, u.x, u.y, m.r || 260).length) { u.moveAt[i] = b.time + 0.5; return false; }
        c.zone = K.zone(b, { shape: 'ring', x: u.x, y: u.y, r: m.r || 260, at: c.at, owner: u.uid, type: 'acid', follow: true });
        return true;
      },
      land(K, b, u, c) { c.zone.dead = true; c.hit = new Set(); c.a0 = u.facing || Math.PI / 2; c.spin = K.zone(b, { shape: 'cone', x: u.x, y: u.y, r: c.move.r || 260, a: c.a0, spread: 0.35, at: b.time, owner: u.uid, type: 'acid' }); },
      tick(K, b, u, dt, c) {
        const m = c.move, now = b.time, k = Math.min(1, (now - c.at) / (m.dur || 0.8)), a = c.a0 + k * Math.PI * 2;
        Object.assign(c.spin, { x: u.x, y: u.y, a });
        for (const o of K.beasts(b)) { if (c.hit.has(o.uid)) continue; if (Math.hypot(o.x - u.x, o.y - u.y) - o.r <= (m.r || 260) && K.angDiff(Math.atan2(o.y - u.y, o.x - u.x), a) < 0.45) { c.hit.add(o.uid); b.hurt(o, u.light * m.dmg, u, true, 'acid'); K.knockFrom(b, o, u.x, u.y, m.knock || 120); } }
        if (k >= 1) { c.spin.dead = true; u.cast = null; }
      },
    },
    // Xal'thar: a spear thrown at your strongest beast: the first it meets is pinned to the ground.
    skewer: {
      begin(K, b, u, m, i, c, cnt, all) {
        const t = [...all].sort((a, b2) => b2.maxHp * b2.light - a.maxHp * a.light)[0];
        if (!t) { u.moveAt[i] = b.time + 1; return false; }
        c.target = t;
        c.zone = K.zone(b, { shape: 'line', x: u.x, y: u.y, a: Math.atan2(t.y - u.y, t.x - u.x), len: m.len || 1300, w: 50, at: c.at, owner: u.uid, type: 'crush', icon: '🗡' });
        return true;
      },
      wind(K, b, u, dt, c) { const t = c.target; if (t && t.state !== 'dying') { c.zone.x = u.x; c.zone.y = u.y; c.zone.a = Math.atan2(t.y - u.y, t.x - u.x); } },
      land(K, b, u, c) {
        const m = c.move, z = c.zone, now = b.time;
        const hit = lineHits(K, b, z).sort((a, b2) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b2.x - u.x, b2.y - u.y));
        hit.forEach((o, k) => { b.hurt(o, u.light * (k ? m.dmg * 0.35 : m.dmg), u, !k, 'crush'); if (!k && !(o.passives && o.passives.unshakeable) && o.state !== 'dying') { o.stunUntil = Math.max(o.stunUntil, now + (m.pin || 3)); o.pinnedUntil = now + (m.pin || 3); } });
        z.dead = true; beamFx(b, z, 'crush', 22);
        c.hold = 0.4;
      },
    },
    // Xal'thar: unseen, to whichever beast is weakest; one left under two fifths of its health dies (unless warded).
    execute: {
      begin(K, b, u, m, i, c, cnt, all) {
        const t = [...all].sort((a, b2) => a.hp / a.maxHp - b2.hp / b2.maxHp)[0];
        if (!t) { u.moveAt[i] = b.time + 1; return false; }
        c.target = t;
        c.zone = K.zone(b, { shape: 'ring', x: t.x, y: t.y, r: t.r + 36, at: c.at, owner: u.uid, type: 'crush', small: true, icon: '🗡' });
        return true;
      },
      wind(K, b, u, dt, c) { const t = c.target; if (t && t.state !== 'dying') { c.zone.x = t.x; c.zone.y = t.y; } },
      land(K, b, u, c) {
        const t = c.target, now = b.time, m = c.move;
        c.zone.dead = true;
        if (!t || t.state === 'dying') { c.hold = 0.3; return; }
        const from = { x: u.x, y: u.y };
        u.x = K.clampX(t.x + (t.x < 500 ? -1 : 1) * (u.r + t.r + 10), u.r + 10); u.y = Math.max(u.mutant.top || 300, Math.min(K.AH - 260, t.y));
        u.cloakUntil = 0;
        b.events.push({ type: 'mutant', kind: 'blink', unit: u, from });
        if (t.hp < t.maxHp * (m.below || 0.4) && !(t.wardUntil > now)) { b.hurt(t, t.hp + 1, u, true, 'crush'); b.events.push({ type: 'mutant', kind: 'text', unit: u, text: '🗡 Executed!', col: '#ff8a8a' }); }
        else b.hurt(t, u.light * m.dmg, u, true, 'crush');
        c.hold = 0.5;
      },
    },
    // The Titan Walker: reticles that lock on and follow the toughest beasts, then a missile on each.
    lockon: {
      begin(K, b, u, m, i, c, cnt, all) {
        const t = [...all].sort((a, b2) => b2.maxHp - a.maxHp).slice(0, cnt);
        if (!t.length) { u.moveAt[i] = b.time + 1; return false; }
        c.targets = t;
        for (const o of t) c.zones.push(K.zone(b, { shape: 'ring', x: o.x, y: o.y, r: m.r || 90, at: c.at + 0.5, owner: u.uid, type: 'plasma', lock: true, fall: 'plasma', onLand: { dmg: u.light * m.dmg, type: 'plasma', move: 'lockon', pileSec: 0.6 } }));
        return true;
      },
      wind(K, b, u, dt, c) { follow(c)(K, b, u, dt); },
      land(K, b, u, c) { c.hold = 0.7; },
    },
    // The Titan Walker: a railgun straight down the lane with the most beasts in it.
    rail: {
      begin(K, b, u, m, i, c, cnt, all) {
        let best = K.YOUR_PILE.x, bn = 0;
        for (let x = 100; x <= 900; x += 50) { const n = all.filter((o) => Math.abs(o.x - x) < (m.w || 110) / 2 + o.r * 0.5 && o.y > u.y).length; if (n > bn) { bn = n; best = x; } }
        c.zone = K.zone(b, { shape: 'lane', x: best, y: u.y, w: m.w || 110, y2: K.AH, at: c.at, owner: u.uid, type: 'plasma', icon: '⚡' });
        return true;
      },
      land(K, b, u, c) {
        const m = c.move, z = c.zone;
        K.blast(b, u, K.beasts(b).filter((o) => Math.abs(o.x - z.x) < z.w / 2 + o.r * 0.5 && o.y > z.y - 40), u.light * m.dmg, 'plasma');
        if (Math.abs(K.YOUR_PILE.x - z.x) < z.w / 2 + K.PILE_R * 0.6) K.takePile(b, 2.5, u);
        z.dead = true;
        b.events.push({ type: 'mutant', kind: 'beam', unit: { x: z.x, y: z.y, r: 0 }, a: Math.PI / 2, len: K.AH - z.y, w: z.w, mtype: 'plasma' });
        c.hold = 0.5;
      },
    },
    // The Titan Walker: its four feet stamp one after another.
    piston: {
      begin(K, b, u, m, i, c, cnt, all) {
        if (!K.within(all, u.x, u.y, u.r + 240).length) { u.moveAt[i] = b.time + 1; return false; }
        [[-0.9, 0.3], [0.9, 0.3], [-0.6, 0.9], [0.6, 0.9]].forEach(([fx, fy], k) => c.zones.push(K.zone(b, { shape: 'ring', x: u.x + fx * u.r, y: u.y + fy * u.r, r: m.r || 120, at: c.at + k * (m.gap || 0.3), owner: u.uid, type: 'crush', onLand: { dmg: u.light * m.dmg, type: 'crush', move: 'piston', pileSec: 1 } })));
        return true;
      },
      land(K, b, u, c) { c.hold = 1.0; },
    },
    // The Titan Walker: two shield generators beside it; while one stands, it takes half.
    shieldgen: {
      begin(K, b, u, m, i, c) {
        if (K.foesAlive(b).some((o) => o.kind === 'shield_node' && o.builtBy === u.uid)) { u.moveAt[i] = b.time + 3; return false; }
        c.spots = [-1, 1].map((sd) => ({ x: K.clampX(u.x + sd * (u.r + 130), 80), y: Math.max(320, u.y - 40) }));
        for (const p of c.spots) c.zones.push(K.zone(b, { shape: 'ring', x: p.x, y: p.y, r: 60, at: c.at, owner: u.uid, type: 'plasma', small: true }));
        return true;
      },
      land(K, b, u, c) {
        for (const z of c.zones) z.dead = true;
        for (const p of c.spots) { const g = K.spawnAt(b, 'shield_node', p.x, p.y, c.move.mul || 0.5); g.builtBy = u.uid; }
        b.events.push({ type: 'mutant', kind: 'text', unit: u, text: '🛡 Shield generators online!', col: '#9af0ff' });
        c.hold = 0.5;
      },
    },
    // The Overmind: a beam from one of its eyes at each beast near; step out of the line before it fires.
    gaze: {
      begin(K, b, u, m, i, c, cnt, all) {
        const t = nearest(all, u.x, u.y).slice(0, cnt);
        if (!t.length) { u.moveAt[i] = b.time + 1; return false; }
        for (const o of t) c.zones.push(K.zone(b, { shape: 'line', x: u.x, y: u.y - u.r * 0.4, a: Math.atan2(o.y - u.y, o.x - u.x), len: Math.hypot(o.x - u.x, o.y - u.y) + 80, w: m.w || 50, at: c.at, owner: u.uid, type: 'psychic', icon: '👁' }));
        return true;
      },
      land(K, b, u, c) {
        const m = c.move, hit = new Set();
        for (const z of c.zones) { for (const o of lineHits(K, b, z)) hit.add(o); z.dead = true; beamFx(b, z, 'psychic'); }
        K.blast(b, u, [...hit], u.light * m.dmg, 'psychic');
        c.hold = 0.4;
      },
    },
    // The Overmind: the strongest beasts sealed in crystal; struck hard enough itself, it lets them go.
    prison: {
      begin(K, b, u, m, i, c, cnt, all) {
        const t = all.filter((o) => !(o.prisonUntil > b.time)).sort((a, b2) => b2.maxHp * b2.light - a.maxHp * a.light).slice(0, cnt);
        if (!t.length) { u.moveAt[i] = b.time + 1; return false; }
        c.targets = t;
        for (const o of t) c.zones.push(K.zone(b, { shape: 'ring', x: o.x, y: o.y, r: o.r + 30, at: c.at, owner: u.uid, type: 'psychic', small: true, icon: '💎' }));
        return true;
      },
      wind(K, b, u, dt, c) { follow(c)(K, b, u, dt); },
      land(K, b, u, c) {
        const m = c.move, now = b.time;
        u.prisonDmg = 0; u.prisonFree = u.maxHp * (m.free || 0.05);
        c.targets.forEach((o, k) => {
          if (c.zones[k]) c.zones[k].dead = true;
          if (o.state === 'dying' || shrug(b, o, now)) return;
          Object.assign(o, { prisonUntil: now + (m.dur || 6), prisonBy: u.uid, stunUntil: Math.max(o.stunUntil, now + (m.dur || 6)) });
          b.events.push({ type: 'mutant', kind: 'text', unit: o, text: '💎 Imprisoned!', col: '#e0c8ff' });
        });
        c.hold = 0.5;
      },
    },
    // The Overmind: a storm of thought, bolts striking among your beasts one after another.
    storm: {
      begin(K, b, u, m, i, c, cnt, all) { if (!all.length) { u.moveAt[i] = b.time + 1; return false; } return true; },
      land(K, b, u, c) { c.until = b.time + (c.move.dur || 3.5); c.nextBolt = b.time; },
      tick(K, b, u, dt, c) {
        const m = c.move, now = b.time;
        if (now >= c.nextBolt && now < c.until) {
          c.nextBolt = now + (m.every2 || 0.2);
          const all = K.beasts(b), o = all.length ? all[Math.floor(b.rng() * all.length)] : null;
          const x = K.clampX((o ? o.x : 500) + (b.rng() - 0.5) * 180, 40), y = Math.max(300, Math.min(K.AH - 80, (o ? o.y : 1500) + (b.rng() - 0.5) * 180));
          K.zone(b, { shape: 'ring', x, y, r: m.r || 70, at: now + 0.55, owner: u.uid, type: 'psychic', small: true, bolt: true, onLand: { dmg: u.light * m.dmg, type: 'psychic', move: 'storm', pileSec: 0.3 } });
        }
        if (now >= c.until + 0.6) u.cast = null;
      },
    },
    // The Overmind: everything near dragged in while it gathers itself, then thrown out (a stun stops it).
    implode: {
      begin(K, b, u, m, i, c, cnt, all) {
        if (!K.within(all, u.x, u.y, m.range || 1000).length) { u.moveAt[i] = b.time + 1; return false; }
        c.zone = K.zone(b, { shape: 'ring', x: u.x, y: u.y, r: m.r || 360, at: c.at, owner: u.uid, type: 'gravity', follow: true, icon: '🕳' });
        return true;
      },
      wind(K, b, u, dt, c) {
        const m = c.move;
        for (const o of K.within(K.beasts(b), u.x, u.y, m.range || 1000)) {
          if (o.passives && o.passives.unshakeable) continue;
          const d = Math.hypot(u.x - o.x, u.y - o.y) || 1, st = Math.min(d - u.r - o.r, (m.pull || 130) * dt);
          if (st > 0) { o.x += ((u.x - o.x) / d) * st; o.y += ((u.y - o.y) / d) * st; }
        }
      },
      land(K, b, u, c) {
        const m = c.move;
        K.blast(b, u, K.within(K.beasts(b), u.x, u.y, m.r || 360), u.light * m.dmg, 'gravity', { knock: m.knock || 220 });
        K.pileHit(b, u.x, u.y, m.r || 360, 2, u);
        c.zone.dead = true;
        b.events.push({ type: 'mutant', kind: 'emerge', unit: u, r: m.r || 360, mtype: 'gravity' });
        c.hold = 0.6;
      },
    },
    // The Overmind: a prismatic shield that takes nothing until three different elements have struck it.
    prism: {
      begin(K, b, u, m, i) { if (u.prismUntil > b.time) { u.moveAt[i] = b.time + 2; return false; } return true; },
      land(K, b, u, c) {
        u.prismUntil = b.time + (c.move.dur || 12); u.prismHits = [];
        b.events.push({ type: 'mutant', kind: 'text', unit: u, text: '🌈 Prismatic mind: strike it with three elements!', col: '#ffffff' });
        c.hold = 0.4;
      },
    },
  });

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
      case 'node': Object.assign(u, { baseSpeed: 0, noBasic: true }); break;
      case 'turret': Object.assign(u, { baseSpeed: 0, reach: Math.max(u.reach, 720), shooter: true, dmgType: 'plasma', swingRate: 0.7 }); break;
      default: break;
    }
    u.speed = u.baseSpeed;
  }

  // ------------------------------------------------------------------ blows on aliens, and theirs on beasts
  const ctrlOf = (b, u) => (u.linkTo ? b.units.find((o) => o.uid === u.linkTo && o.state !== 'dying') : null);
  function modify(K, b, o, dmg, by, heavy, type, tag) {
    if (b.level.world < 9 || b.level.dojo || type === 'dot') return null;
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
    // (1.6: shield generators standing: half. A thought prison breaks once it has taken enough.)
    if (o.mutant && b.units.some((x) => x.kind === 'shield_node' && x.builtBy === o.uid && x.state !== 'dying')) { dmg *= 0.5; tag = 'armour'; }
    if (o.prisonFree && dmg > 0) {
      o.prisonDmg = (o.prisonDmg || 0) + dmg;
      if (o.prisonDmg >= o.prisonFree) { o.prisonFree = 0; for (const p of b.units) if (p.prisonBy === o.uid && p.prisonUntil > now) { p.prisonUntil = now; p.stunUntil = now; b.events.push({ type: 'mutant', kind: 'text', unit: p, text: 'Freed!', col: '#9ae6ff' }); } }
    }
    // (1.6: the Overmind's prismatic shield: nothing gets through until three elements have struck it.)
    if (o.prismUntil > now && !pierce) {
      if (el && !o.prismHits.includes(el)) o.prismHits.push(el);
      if (o.prismHits.length >= 3) { o.prismUntil = 0; b.events.push({ type: 'mutant', kind: 'text', unit: o, text: '🌈 Shield shattered!', col: '#ffffff' }); }
      else { dmg = 0; tag = 'barrier'; }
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
    if (b.level.world < 9 || b.level.dojo) return;
    const now = b.time;
    const all = K.beasts(b);
    // Controllers (Puppeteers, and bosses that work drones).
    const ctrls = b.units.filter((u) => u.side === 'foe' && u.state !== 'dying' && (u.trait === 'puppeteer' || (u.mutant && u.mutant.puppets)));
    for (const u of b.units) {
      if (u.state === 'dying') continue;
      // A beast freed from mind control.
      if (u.side === 'you') {
        // (1.6: a cocoon eats at the beast inside, and larvae break out of it when it ends.)
        if (u.cocoonUntil) {
          if (u.cocoonUntil > now) { if (!(u.cocoonTick > now)) { u.cocoonTick = now + 0.5; b.hurt(u, u.cocoonDps || 1, null, false, 'dot'); } }
          else { for (let k = 0; k < (u.cocoonN || 2); k++) K.spawnAt(b, u.cocoonPeon || 'xeno_larva', u.x + (k ? 40 : -40), u.y - 30, u.cocoonMul || 0.4); u.cocoonUntil = 0; b.events.push({ type: 'mutant', kind: 'text', unit: u, text: 'Larvae hatch!', col: '#d8ff8a' }); }
        }
        if (u.state === 'dying') continue;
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
    // Frozen time: beasts in it crawl. (1.6: burning cracks, mines and traps.)
    for (const z of b.zones) {
      if (z.dead || now >= z.until) continue;
      if (z.kind === 'stasis') for (const o of K.within(all, z.x, z.y, z.r)) { o.slowUntil = Math.max(o.slowUntil, now + 0.4); o.stasisUntil = now + 0.4; }
      if (z.kind === 'fissure' && !(z.tickAt > now)) { z.tickAt = now + 0.5; for (const o of all.filter((q) => K.inLine(q, z.x, z.y, z.a, z.len, z.w / 2 + q.r * 0.5))) b.hurt(o, z.dps || 1, null, false, 'plasma'); }
      if ((z.kind === 'mine' || z.kind === 'trap') && now >= z.armAt) {
        const o = all.find((q) => Math.hypot(q.x - z.x, q.y - z.y) < q.r + 46);
        if (!o) continue;
        const owner = b.units.find((q) => q.uid === z.owner) || null;
        if (z.kind === 'mine') { K.blast(b, owner, K.within(all, z.x, z.y, z.blastR || 110), z.dmg || 50, 'plasma'); K.pileHit(b, z.x, z.y, z.blastR || 110, 1, owner); z.r = z.blastR || 110; }
        else { b.hurt(o, z.dmg || 40, owner, true, 'crush'); if (!(o.passives && o.passives.unshakeable)) o.stunUntil = Math.max(o.stunUntil, now + (z.stun || 2.5)); b.events.push({ type: 'mutant', kind: 'text', unit: o, text: '🪤 Trapped!', col: '#ffd0a0' }); }
        z.dead = true;
        b.events.push({ type: 'mutant', kind: 'zone-land', zone: z, unit: owner });
      }
    }
  }

  /** A controller falls: its drones short out; a mind-controller's hold breaks. */
  function death(K, b, o) {
    if (b.level.world < 9 || b.level.dojo) return;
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
    out.prism = u.prismUntil > now ? (u.prismHits || []) : null;
    out.nodes = b.units.filter((x) => x.kind === 'shield_node' && x.builtBy === u.uid && x.state !== 'dying').length;
  }

  /** Lines between units: a Puppeteer's links to its drones, a mind's hold on a beast. */
  function links(K, b, out) {
    if (b.level.world < 9 || b.level.dojo) return;
    const now = b.time;
    for (const u of b.units) {
      if (u.state === 'dying') continue;
      if (u.linkTo) { const c = ctrlOf(b, u); if (c) out.push({ x1: c.x, y1: c.y - c.r * 1.2, x2: u.x, y2: u.y - u.r * 0.8, col: '#c8a0ff' }); }
      if (u.kind === 'shield_node' && u.builtBy) { const c = b.units.find((o) => o.uid === u.builtBy && o.state !== 'dying'); if (c) out.push({ x1: u.x, y1: u.y - u.r, x2: c.x, y2: c.y - c.r * 1.4, col: '#7af0ff', wide: true }); }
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
    { name: 'Xyl\'Kara the Swarm Mother', tip: 'Ward the beast she cocoons, find the gap in her acid tide, and keep clear of her tail.', bosses: [['xylkara', 3, 0.5]], peons: [[1, 'xeno_larva', 0.3], [1.2, 'xeno_larva', 0.5], [1.4, 'xeno_larva', 0.7]], every: [[20, 'xeno_larva', 14]] },
    { name: 'Puppet Theatre', tip: 'Bring down the Puppeteers and their drones short out. Bubbles burst only under big hits.', waves: [
      [[1, 'puppeteer', 0.5, 0.6], ...row(1.5, 'puppet_drone', [0.3, 0.45, 0.6]), [4, 'barrier_warden', 0.5, 0.55]],
      [...row(0, 'puppeteer', [0.3, 0.7], 0.6), ...row(0.5, 'puppet_drone', [0.2, 0.4, 0.6, 0.8]), [3, 'bio_weaver', 0.5, 0.6]],
      [...row(0, 'barrier_warden', [0.3, 0.7], 0.55), [1, 'puppeteer', 0.5, 0.6], ...row(1.5, 'puppet_drone', [0.35, 0.65]), ...row(4, 'bio_weaver', [0.4, 0.6], 0.6)],
    ] },
    { name: 'Xal\'thar the Hunter', tip: 'It vanishes and comes back behind your line, and finishes off weak beasts. Watch for its traps. Light finds it.', bosses: [['xalthar', 3, 0.5]], peons: [[1, 'phase_dodger', 0.35], [1.3, 'phase_dodger', 0.65]], every: [[25, 'skitterling', 18]] },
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
    { name: 'The Titan Walker', tip: 'Break its shield generators, flank its armour, and step out of the railgun\'s lane. Zorvax climbs out at the end.', bosses: [['titan_walker', 4, 0.5]], peons: [[1, 'bulwark_trooper', 0.3], [1.2, 'bulwark_trooper', 0.7], [3, 'spire_sniper', 0.5, 0.5]], every: [[26, 'skitterling', 20]] },
    { name: 'The Dominion Gauntlet', tip: 'Three fights in turn: the Brute, then the Hunter and the Engineer together, then the Swarm Mother.', bosses: [['kragul', 3, 0.5], ['xalthar', 0, 0.3, { after: true }], ['vortigan', 0, 0.7, { with: true }], ['xylkara', 0, 0.5, { after: true }]], peons: [] },
    { name: 'The Overmind', tip: 'The last battle there is. Everything you have learned, at once.', bosses: [['overmind', 4, 0.5]], peons: [[1, 'bulwark_trooper', 0.3], [1.2, 'bulwark_trooper', 0.7], [3, 'puppeteer', 0.5, 0.55]], every: [[30, 'skitterling', 22], [40, 'warp_mage', 34]] },
  ];

  const short = { zorvax: 'Zorvax', sylith: 'Sylith', kragul: 'Krag-Ul', aeon: 'Aeon', vortigan: 'Vortigan', xylkara: 'Xyl\'Kara', xalthar: 'Xal\'thar', titan_walker: 'The Titan Walker', zorvax_pilot: 'Zorvax', overmind: 'The Overmind' };

  MUTANTS.extend(9, { enemies, bosses, levels, moves: MOVES, step, death, pose, short, modify, spawn, links });
})();
