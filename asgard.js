/**
 * Merge Beasts 1.7: World 11, the Nine Realms (Sam, 4 Dec 2026), opened at 250 stars like World 10.
 *
 * Sam: "the enemies can be gods and goddesses of nordic mythology. harder than world 10, really cool
 * designs like with world 10 ... keep the towers, and council just new theme, harder, dont just make
 * reskins, completely new beasts and enemies, with animations and attacks and stats that are new too".
 *
 * A siege like World 10's, run by the same siege rules (MUTANTS.SIEGE.world in shogunate.js): two stave
 * halls guard Valhalla, whose doors are barred by a rainbow of light while both halls stand, and the war
 * council of Asgard gives its orders as it fights. What is new is everything that fights. World 10 was
 * about how fast each warrior strikes; World 11 is about what each one does to the battle round it.
 *   Einherjar rise once more after they fall, burning gold. Shield-maidens lock their shields when
 *   another shield is beside them and turn blows from the front. Berserkers grow faster and harder the
 *   more they are hurt, and stuns barely hold them. Wolf-coats are stronger with the pack round them.
 *   A seeress's touch is light, but a ring of sorcery erupts under the beast she touched and dooms it to
 *   take a third more from every blow. Valkyries swoop on your weakest beast and choose the fallen to
 *   rise again. A dwarf smith forges wards of gold round the warriors near him. A frost giant's blows
 *   freeze, a fire giant leaves the ground burning behind it, a huntress's every third arrow pins a beast
 *   in ice, a skald's saga makes the warriors near him strike harder and heal, the Allfather's ravens
 *   mark the beasts they peck, and a Norn weaves a fate that falls on your strongest beast six seconds
 *   later unless the Norn dies first.
 * The gods each fight their own way, with moves of their own (below) and some of the old ones.
 *
 * Danger is shown by spectacled helms, one to five (battle.js). No runes are drawn or named as symbols:
 * the old staves have been taken up by people this game should never be associated with.
 */
(() => {
  if (typeof MUTANTS === 'undefined' || !MUTANTS.SIEGE || !MUTANTS.SIEGE.world) return;
  const D = BATTLE_DATA;
  const M = (skin, cloth, trim, eye, x) => Object.assign({ skin, cloth, trim, eye }, x);
  const W = 11;
  const live = (o) => o && o.state !== 'dying' && o.hp > 0;

  // ------------------------------------------------------------------ a new kind of damage
  MUTANTS.TYPES.seidr = { name: 'Seiðr', icon: '🔮', text: 'sorcery that dooms: a beast it hits takes a third more from every blow for a few seconds', col: '#c07aff' };
  MUTANTS.RESIST.seidr = { VOID: 0.6, COSMIC: 0.7 };

  // ------------------------------------------------------------------ their ways, for the screens
  Object.assign(D.TRAITS, {
    stavegate: { icon: '🛖', name: 'Stave hall', text: 'Its defender strikes any beast near it, the ones attacking it first, and warriors march out of its doors until it falls. While both stave halls stand, Valhalla is barred.' },
    valhalla: { icon: '🏛', name: 'Valhalla', text: 'Barred by a rainbow of light until a stave hall falls. Bring it down to win. Gjallarhorn is blown from its steps and the raven-keeper marks your strongest beast, and the gods ride out of its doors.' },
    undying: { icon: '✨', name: 'Undying', text: 'The first time it falls it rises again with two fifths of its health, burning gold.' },
    grave: { icon: '🧊', name: 'Grave-cold', text: 'Its blows chill a beast and slow it, and when it falls it bursts in a blast of frost.' },
    shieldwall: { icon: '🛡', name: 'Shield wall', text: 'With another shield beside it, blows from in front of it do two fifths of their damage. Come at it from the side, or part the pair.' },
    frenzy: { icon: '🐻', name: 'Frenzy', text: 'The more it is hurt, the faster and harder it strikes, and once it is badly hurt a stun hardly holds it.' },
    pack: { icon: '🐺', name: 'Pack', text: 'Quick on its feet, and each wolf-coat near it makes it strike harder, up to three.' },
    hex: { icon: '🔮', name: 'Hex', text: 'Its touch is light, but a ring of sorcery erupts under the beast it touched a moment later and dooms every beast in it.' },
    swoop: { icon: '🪽', name: 'Chooser of the slain', text: 'Swoops onto your weakest beast, and every ten seconds raises a warrior that fell near her.' },
    forge: { icon: '🔨', name: 'Forge', text: 'Every seven seconds he forges a ward of gold round a warrior near him that soaks up three tenths of its health in blows.' },
    rime: { icon: '❄', name: 'Freezing blows', text: 'Every blow freezes the beast it lands on for a moment and chills the beasts beside it.' },
    frostbow: { icon: '🏹', name: 'Ice arrows', text: 'Shoots from afar, her arrows slow, and every third arrow pins a beast in ice.' },
    saga: { icon: '🎶', name: 'Saga', text: 'While he sings, every warrior near him strikes three tenths harder and slowly heals. Silence him first.' },
    muspel: { icon: '🔥', name: 'Burning steps', text: 'The ground burns where it walks, for a few seconds.' },
    omen: { icon: '👁', name: 'Omen', text: 'A beast the ravens peck takes a fifth more from every blow for five seconds.' },
    fate: { icon: '🧵', name: 'Fate', text: 'Weaves a fate on your strongest beast that falls on it six seconds later, as hard as a third of its health, unless the Norn falls first.' },
    illusion: { icon: '🎭', name: 'Illusion', text: 'One of the trickster\'s copies of himself. It strikes like him but falls at a touch.' },
  });

  // ------------------------------------------------------------------ the host of the Nine Realms
  const G = (debut, id, name, size, look, note) => [debut, id, name, 'mutant', Object.assign(look, { plan: 'mutant', size, boss: true, oni: 5 }), note];
  const P = (debut, id, name, role, size, oni, look, note) => [debut, id, name, role, Object.assign(look, { plan: 'mutant', size, oni }), note];
  const T = (debut, id, name, size, oni, look, note) => [debut, id, name, 'tower', Object.assign(look, { plan: 'mutant', size, boss: true, oni, still: true }), note];
  const enemies = [
    T(1, 'stave_hall', 'Stave Hall', 3.4, 4, M('#3a2a20', '#a82a22', '#ffd24a', '#ffb43a', { art: 'stavehall', trait: 'stavegate' }), 'A hall of tarred staves on a foundation of boulders, its steep roofs scaled like a dragon and carved with dragons\' heads. A defender keeps its gallery, and warriors march out of its oak doors.'),
    T(1, 'valhalla', 'Valhalla', 4.6, 5, M('#4a3420', '#a82a22', '#ffd24a', '#ffe9a0', { art: 'valhalla', trait: 'valhalla' }), 'The hall of the slain, roofed with golden shields and raftered with spears. A rainbow of light bars its doors while both stave halls stand. Bring it down and Asgard falls.'),
    G(2, 'heimdall', 'Heimdall, the Ever-Watchful', 4.0, M('#e8d0b0', '#e8ecf4', '#ffd24a', '#ffe9a0', { art: 'heimdall' }), 'The watchman of the gods, in white and gold, with the great horn Gjallarhorn at his hip. He sees every beast on the field, and when he blows his horn they all stand frozen.'),
    G(4, 'skadi', 'Skaði, the Winter Huntress', 3.9, M('#f0e0d8', '#e8f0f8', '#9ae8ff', '#9ae8ff', { art: 'skadi' }), 'The giantess of the high snows on her skis, a great bow of ice in her hands. Her arrows freeze, and she runs straight through your line.'),
    G(6, 'tyr', 'Týr, the One-Handed', 4.1, M('#e0b890', '#8a1e22', '#ffd24a', '#ffb43a', { art: 'tyr' }), 'The god of law and war, his right hand lost to the great wolf, a sword in his left and a shield strapped to his arm. He binds your beasts in chains and keeps his oath behind his shield.'),
    G(8, 'loki', 'Loki, the Trickster', 3.9, M('#f0d8c0', '#1e5a3a', '#ffd24a', '#7aff7a', { art: 'loki' }), 'The shape-changer, all green and gold and grinning, wildfire running from his hands. He casts copies of himself, slips round to your shooters, and talks your strongest beast to his side.'),
    G(10, 'freyja', 'Freyja, Lady of the Falcon Cloak', 3.9, M('#f4dcc8', '#c83a5a', '#ffd24a', '#ffb0e0', { art: 'freyja' }), 'The lady of the Vanir in a cloak of falcon feathers, the necklace Brísingamen at her throat. Her seiðr dooms your beasts, her chariot of great cats runs them down, and her tears of red gold mend her warriors.'),
    G(12, 'hel', 'Hel, Queen of the Dead', 4.3, M('#e8e4f0', '#1a1424', '#8a6aff', '#c0a0ff', { art: 'hel' }), 'The queen of the dead, one half of her living and the other half bone. Her touch takes half of what is left of a beast, and your fallen rise for her as draugr.'),
    G(14, 'jormungandr', 'Jörmungandr, the World Serpent', 4.9, M('#2a6a5a', '#0e2a2a', '#c8ff6a', '#e8ff7a', { art: 'jormungandr' }), 'The serpent that circles the world with its tail in its jaws, risen out of the sea. Its venom lingers, it dives beneath the field and bursts up under your beasts, and the sea rises with it.'),
    G(16, 'thor', 'Thor, the Thunderer', 4.4, M('#f0c8a0', '#2a3a6a', '#ffd24a', '#9ae8ff', { art: 'thor' }), 'The thunder god with his red beard and his hammer Mjölnir, which he throws through your line and catches again as it flies back. Lightning leaps from beast to beast round him.'),
    G(18, 'fenrir', 'Fenrir, the Great Wolf', 4.7, M('#5a5a66', '#2a2a32', '#c8ccd8', '#ffd24a', { art: 'fenrir' }), 'The great wolf the gods could not hold, with the broken fetter Gleipnir still round his neck. He devours your strongest beast and mends himself on it, and runs faster each time another chain breaks.'),
    G(19, 'surtr', 'Surtr, the Black Flame', 5.0, M('#2a1a18', '#140a08', '#ff7a2a', '#fff2a0', { art: 'surtr' }), 'The fire giant of Muspelheim, as tall as the hall, black stone cracked over flame, a sword brighter than the sun. Where it sweeps, the ground burns.'),
    G(20, 'odin', 'Odin, the Allfather', 5.0, M('#e8d8c8', '#2a3048', '#ffd24a', '#7ad8ff', { art: 'odin' }), 'The Allfather on the eight-legged horse Sleipnir, one eye given for wisdom, the spear Gungnir in his hand and his two ravens at his shoulders. He fights three ways as Ragnarök draws near.'),
    P(8, 'loki_illusion', 'Illusion of Loki', 'grunt', 2.2, 2, M('#f0d8c0', '#1e5a3a', '#ffd24a', '#7aff7a', { art: 'loki', trait: 'illusion', illusion: true }), 'One of the trickster\'s copies of himself, flickering green. It strikes like him, but it falls at a touch.'),
    P(1, 'einherjar', 'Einherjar', 'grunt', 1.0, 1, M('#e8c8a8', '#2a4a8a', '#c8282a', '#ffd24a', { art: 'einherjar', trait: 'undying' }), 'One of Valhalla\'s chosen dead, who fight every day and rise every evening. It falls once and gets up again, burning gold.'),
    P(1, 'ravens', 'Ravens of the Allfather', 'swarm', 0.8, 1, M('#2a2e40', '#0a0a12', '#2a2e40', '#ff3a2a', { art: 'ravens', trait: 'omen' }), 'A flight of the Allfather\'s ravens with eyes like sparks. A beast they peck is marked, and takes a fifth more from every blow.'),
    P(2, 'shield_maiden', 'Shield-Maiden', 'tank', 1.1, 2, M('#f0d0b0', '#2a5a4a', '#c8282a', '#5ac8ff', { art: 'shieldmaiden', trait: 'shieldwall', hair: '#e8c070' }), 'A warrior behind a great painted shield with a spear thrust over its rim. With another shield beside her, blows from the front glance off.'),
    P(3, 'berserkr', 'Berserkr', 'brute', 1.4, 3, M('#e0b090', '#5a3a22', '#c8282a', '#ffd24a', { art: 'berserkr', trait: 'frenzy' }), 'A giant of a man in a bear\'s pelt with an axe in each hand. The more you hurt him, the faster and harder he swings, until a stun hardly holds him.'),
    P(4, 'huntress', 'Rime Huntress', 'ranged', 1.0, 2, M('#f0d8c0', '#4a6a8a', '#9ae8ff', '#9ae8ff', { art: 'huntress', trait: 'frostbow', hair: '#f0e8d8' }), 'An archer of the high snows in a white fur hood. Her arrows of ice slow a beast, and every third one pins it where it stands.'),
    P(5, 'volva', 'Völva', 'caster', 1.0, 3, M('#e8d8d0', '#1e2a5a', '#7af0ff', '#ffffff', { art: 'volva', trait: 'hex' }), 'A seeress in a blue cloak hung with glass beads, her staff caged in bronze. A moment after she touches a beast, a ring of sorcery erupts under it and dooms everything in it.'),
    P(6, 'draugr', 'Draugr', 'tank', 1.3, 3, M('#8aa0b0', '#3a3a40', '#5a5048', '#7af0ff', { art: 'draugr', trait: 'grave' }), 'A dead jarl out of his barrow, grey and swollen, a great axe in his hands and frost on his breath. His blows chill, and he bursts into frost when he falls.'),
    P(7, 'ulfhednar', 'Úlfheðinn', 'runner', 1.0, 3, M('#d8b090', '#6a6a72', '#3a3a3a', '#ffd24a', { art: 'ulfhednar', trait: 'pack' }), 'A wolf-warrior crouched low in a wolf\'s pelt with a long knife in each hand. They run in packs, and each one makes the others strike harder.'),
    P(8, 'skald', 'Skald', 'caster', 1.0, 3, M('#e8c8a8', '#a81e22', '#ffd24a', '#5ac8ff', { art: 'skald', trait: 'saga' }), 'A poet of the halls with a lyre. While he sings his saga, the warriors near him strike harder and heal.'),
    P(9, 'valkyrie', 'Valkyrie', 'runner', 1.05, 4, M('#f0d8c0', '#e8ecf4', '#ffd24a', '#5ac8ff', { art: 'valkyrie', trait: 'swoop', hair: '#ffe08a' }), 'A chooser of the slain on swan-white wings, with a spear of light. She swoops on your weakest beast and raises the warriors who fell near her.'),
    P(10, 'dvergr', 'Dvergr Smith', 'caster', 0.85, 3, M('#d8a888', '#5a3a2a', '#c8902a', '#ffb03a', { art: 'dvergr', trait: 'forge', hair: '#d8d0c0' }), 'A dwarf smith with his beard braided past his belt, hammer and tongs in hand. Every few seconds he forges a ward of gold round a warrior near him.'),
    P(11, 'frost_jotunn', 'Frost Jötunn', 'brute', 2.0, 4, M('#a8d8f0', '#ffffff', '#9ae8ff', '#e8ffff', { art: 'rimejotunn', trait: 'rime' }), 'A giant of the ice realm with a beard of icicles and a club of glacier. Every blow freezes the beast it lands on.'),
    P(13, 'norn', 'Norn', 'caster', 1.0, 4, M('#e8e0f0', '#b8b0c8', '#ffd24a', '#c8a0ff', { art: 'norn', trait: 'fate' }), 'One of the weavers of fate, veiled in grey, a spindle in her hand. The fate she weaves falls on your strongest beast six seconds later, unless she falls first.'),
    P(15, 'fire_jotunn', 'Muspel Jötunn', 'brute', 1.8, 4, M('#2a2024', '#1a1010', '#ff7a2a', '#fff2a0', { art: 'muspel', trait: 'muspel' }), 'A giant out of the realm of fire, black stone cracked over magma, with a maul of molten rock. The ground burns where it walks.'),
  ];

  // ------------------------------------------------------------------ how fast each strikes
  const RHYTHM = {
    einherjar: [[1, 0.9]],
    ravens: [[0.3, 0.4]],
    shield_maiden: [[0.8, 1.0]],
    berserkr: [[1, 1.1]],
    huntress: [[0.8, 0.9]],
    volva: [[0.8, 2.2]],
    draugr: [[1.4, 1.6]],
    ulfhednar: [[0.5, 0.35], [0.5, 0.35], [1.2, 1.2]],
    skald: [[0.5, 1.6]],
    valkyrie: [[1.1, 1.0]],
    dvergr: [[1.2, 1.6]],
    frost_jotunn: [[2.4, 2.8]],
    norn: [[0.6, 2.0]],
    fire_jotunn: [[2.0, 2.2]],
    loki_illusion: [[0.8, 1.2]],
  };
  const RHYTHM_WORD = {
    einherjar: 'A blow every 0.9 seconds.', ravens: 'More than two pecks a second.', shield_maiden: 'A thrust every second.',
    berserkr: 'A blow a second at first, faster the more he is hurt.', huntress: 'An arrow every 0.9 seconds.', volva: 'A touch every 2.2 seconds, and the ring a moment after.',
    draugr: 'A heavy chop every 1.6 seconds.', ulfhednar: 'Two quick slashes and a hard one, over two seconds.', skald: 'A note every 1.6 seconds; he would rather sing.',
    valkyrie: 'A thrust every second, and a swoop every six.', dvergr: 'A hammer blow every 1.6 seconds, and a ward every seven.', frost_jotunn: 'A freezing slam every 2.8 seconds.',
    norn: 'A light touch every two seconds, and a fate every six.', fire_jotunn: 'A molten blow every 2.2 seconds.', loki_illusion: 'A blow every 1.2 seconds.',
  };

  // ------------------------------------------------------------------ the defenders in the halls
  const DEF = {
    spear: { name: 'Spear-thrower', range: 480, every: 0.8, dmg: 0.5, shot: 'spear', fly: 1400, n: 1, pierce: true, type: 'steel' },
    runes: { name: 'Seeress', range: 520, every: 1.9, dmg: 0.5, shot: 'sorcery', fly: 800, n: 2, type: 'seidr' },
    frost: { name: 'Frost archer', range: 620, every: 1.0, dmg: 0.48, shot: 'icearrow', fly: 1600, n: 1, type: 'frost' },
    axes: { name: 'Axe-thrower', range: 300, every: 0.7, dmg: 0.6, shot: 'axe', fly: 900, n: 2, type: 'steel' },
    horn: { name: 'Gjallarhorn', range: 330, every: 8, dmg: 1.0, shot: 'wave', knock: 110, stun: 0.6 },
    seer: { name: 'Raven-keeper', range: 900, every: 3.5, dmg: 0.9, shot: 'raven', fly: 900, n: 1, pick: 'toughest', fx: 'omen' },
  };

  // ------------------------------------------------------------------ the gods' ways of fighting
  const bosses = {
    heimdall: {
      top: 470, r: 115, speed: 60, reach: 120, hp: 1.25, atk: 1.05, multi: 2, area: 0.4, type: 'steel', weak: { VOID: 1.5, WATER: 1.3 }, resist: { LIGHT: 0.4, COSMIC: 0.6 },
      moves: [
        { kind: 'fourcut', every: 7, first: 4, wind: 0.8, r: 150, gap: 0.2, dmg: 2.2, name: 'Hofund\'s cut' },
        { kind: 'bifrost', every: 11, first: 6, wind: 1.0, len: 1100, w: 100, dmg: 2.2, dur: 4, dps: 0.8, name: 'Bifröst' },
        { kind: 'gjallar', every: 16, first: 10, wind: 1.4, stun: 1.0, count: [2, 3, 3], peon: 'einherjar', mul: 0.5, name: 'Gjallarhorn' },
      ],
      phases: [{ at: 0.66, text: 'Heimdall sees every beast on the field!', haste: 0.85 }, { at: 0.33, text: 'Heimdall sounds the end of days!', haste: 0.8, spawn: [['shield_maiden', 2]] }],
      notes: 'His horn stuns every beast on the field for a moment and calls the einherjar out to fight. The rainbow bridge keeps burning where it lands, so move your beasts off it.',
    },
    skadi: {
      top: 480, r: 110, speed: 75, reach: 300, ranged: true, hp: 1.15, atk: 1.05, multi: 1, area: 0.3, type: 'frost', weak: { FIRE: 1.6, EARTH: 1.2 }, resist: { WATER: 0.3, WIND: 0.6 },
      moves: [
        { kind: 'arrowrain', every: 7, first: 3, wind: 0.8, count: [5, 6, 8], r: 80, gap: 0.12, dmg: 1.7, type: 'frost', look: 'arrows', name: 'Frost volley' },
        { kind: 'charge', every: 12, first: 8, wind: 0.9, len: 800, dmg: 2.6, knock: 140, type: 'frost', name: 'Ski run' },
        { kind: 'swarm', every: 14, first: 10, wind: 0.8, count: [2, 2, 3], peon: 'huntress', mul: 0.5, name: 'Huntresses of the high snows' },
        { kind: 'featherstorm', every: 13, first: 12, wind: 1.0, r: 220, dur: 3.5, dps: 1.0, type: 'frost', look: 'snow', phase: 1, name: 'Blizzard' },
      ],
      phases: [{ at: 0.66, text: 'Skaði calls the blizzard!', haste: 0.85 }, { at: 0.33, text: 'The winter huntress\'s fury!', haste: 0.75, speed: 1.2 }],
      notes: 'Her arrows slow and freeze, and she skis straight through your line towards your coins. Fire beasts melt her snow.',
    },
    tyr: {
      top: 470, r: 112, speed: 58, reach: 110, hp: 1.35, atk: 1.1, multi: 2, area: 0.4, type: 'steel', weak: { WIND: 1.5, VOID: 1.3 }, resist: { EARTH: 0.5, FIRE: 0.6 },
      moves: [
        { kind: 'grab', every: 10, first: 4, wind: 0.8, count: [1, 1, 2], range: 320, r: 75, hold: 2.5, dmg: 2.4, type: 'steel', look: 'chain', name: 'The binding' },
        { kind: 'stance', every: 12, first: 8, wind: 0.5, dur: 3.5, say: '🛡 Oath parry!', name: 'Oath parry' },
        { kind: 'fourcut', every: 8, first: 6, wind: 0.7, r: 140, gap: 0.16, dmg: 2.0, name: 'Sword of the law' },
        { kind: 'warfan', every: 14, first: 11, wind: 0.8, r: 700, dur: 6, buff: 1.25, icon: '⚔', name: 'War-cry', phase: 1 },
      ],
      phases: [{ at: 0.66, text: 'Týr keeps his oath!', haste: 0.85 }, { at: 0.33, text: 'Týr fights on, fearless!', haste: 0.75, spawn: [['draugr', 2]] }],
      notes: 'He binds your beasts in chains. Behind his oath parry a blow up close is turned back on whoever struck it, but shots still land. Wind beasts slip past his guard.',
    },
    loki: {
      top: 480, r: 108, speed: 72, reach: 260, ranged: true, hp: 1.2, atk: 1.05, multi: 1, area: 0.3, type: 'fire', weak: { WATER: 1.5, LIGHT: 1.3 }, resist: { FIRE: 0.4, VOID: 0.6 },
      moves: [
        { kind: 'clones', every: 13, first: 4, wind: 0.8, count: [2, 2, 3], peon: 'loki_illusion', mul: 0.45, name: 'Illusions' },
        { kind: 'featherstorm', every: 10, first: 6, wind: 0.9, r: 200, dur: 3.5, dps: 1.0, type: 'fire', look: 'wildfire', name: 'Wildfire' },
        { kind: 'vanish', every: 11, first: 9, wind: 0.6, name: 'Shape-shift' },
        { kind: 'mindcontrol', every: 15, first: 14, wind: 2.0, count: [1, 1, 2], range: 1100, dur: 5, phase: 1, name: 'Silver tongue' },
      ],
      phases: [{ at: 0.66, text: 'Loki changes his shape!', haste: 0.85 }, { at: 0.33, text: 'The trickster laughs!', haste: 0.75, spawn: [['loki_illusion', 3]] }],
      notes: 'He casts illusions of himself, slips round to stand beside your shooters, and talks your strongest beast over to his side for a while. Stun him as he talks, or Ward the beast. Water beasts put out his wildfire.',
    },
    freyja: {
      top: 480, r: 112, speed: 66, reach: 240, ranged: true, hp: 1.25, atk: 1.05, multi: 1, area: 0.3, type: 'seidr', weak: { VOID: 1.5, EARTH: 1.2 }, resist: { LIGHT: 0.4, DEITY: 0.6 },
      moves: [
        { kind: 'seidr', every: 9, first: 3, wind: 1.0, count: [2, 3, 4], range: 900, dur: 6, dmg: 1.2, name: 'Seiðr' },
        { kind: 'charge', every: 12, first: 8, wind: 1.0, len: 750, dmg: 2.8, knock: 140, type: 'crush', name: 'Chariot of cats' },
        { kind: 'leap', every: 11, first: 6, wind: 1.0, r: 160, range: 900, dmg: 2.8, knock: 100, type: 'seidr', name: 'Falcon cloak' },
        { kind: 'goldtears', every: 15, first: 13, wind: 1.2, r: 600, heal: 0.15, self: 0.08, phase: 1, name: 'Tears of red gold' },
      ],
      phases: [{ at: 0.66, text: 'Freyja weaves her sorcery!', haste: 0.85 }, { at: 0.33, text: 'Freyja weeps tears of gold!', haste: 0.75, spawn: [['valkyrie', 2]] }],
      notes: 'Her seiðr dooms your beasts to take a third more from every blow. Her tears of gold mend all her warriors, so stun her while she weeps.',
    },
    hel: {
      top: 500, r: 125, speed: 45, reach: 200, ranged: true, hp: 1.5, atk: 1.1, multi: 2, area: 0.45, type: 'void', weak: { LIGHT: 1.7, FIRE: 1.2 }, resist: { VOID: 0.3, WATER: 0.6 },
      moves: [
        { kind: 'halfdeath', every: 12, first: 5, wind: 1.3, r: 260, range: 1000, cap: 9, name: 'Half of death' },
        { kind: 'grab', every: 9, first: 3, wind: 0.8, count: [1, 2, 2], range: 300, r: 75, hold: 2.5, dmg: 2.4, type: 'void', look: 'bone', name: 'Bone grasp' },
        { kind: 'raise', every: 12, first: 9, wind: 1.2, count: [2, 3, 4], peon: 'draugr', mul: 0.45, name: 'The dead rise' },
        { kind: 'swarm', every: 15, first: 12, wind: 0.8, count: [2, 2, 3], peon: 'draugr', mul: 0.5, phase: 1, name: 'Gates of Helheim' },
      ],
      phases: [{ at: 0.66, text: 'Hel opens the gates of the dead!', haste: 0.85 }, { at: 0.33, text: 'The queen of the dead hungers!', haste: 0.75, spawn: [['draugr', 3]] }],
      notes: 'Her half of death takes half the health each beast has left, though it never kills, and she raises your fallen as draugr. Light beasts burn her.',
    },
    jormungandr: {
      top: 500, r: 140, speed: 40, reach: 250, ranged: true, hp: 1.6, atk: 1.1, multi: 2, area: 0.5, type: 'poison', weak: { EARTH: 1.5, LIGHT: 1.3 }, resist: { WATER: 0.3, VOID: 0.6 },
      moves: [
        { kind: 'gas', every: 9, first: 3, wind: 1.0, count: [3, 4, 5], r: 115, dmg: 1.2, linger: 6, range: 800, type: 'poison', name: 'Venom' },
        { kind: 'burrow', every: 13, first: 8, wind: 1.0, travel: 1.4, r: 220, dmg: 4.5, knock: 160, range: 1000, type: 'crush', name: 'Under the sea' },
        { kind: 'tailsweep', every: 10, first: 6, wind: 0.8, r: 280, dmg: 2.6, knock: 150, type: 'crush', name: 'Coils of the world' },
        { kind: 'flood', every: 12, first: 12, wind: 1.3, h: 120, gapW: 240, dmg: 2.2, knock: 160, type: 'poison', phase: 1, name: 'The sea rises' },
      ],
      phases: [{ at: 0.66, text: 'The World Serpent stirs the sea!', haste: 0.85 }, { at: 0.33, text: 'Jörmungandr lets go of its tail!', haste: 0.75 }],
      notes: 'Its venom lingers, it dives beneath the field and bursts up under your beasts, and the sea it raises runs right across the field with one gap in it. Earth beasts break its scales.',
    },
    thor: {
      top: 480, r: 120, speed: 58, reach: 240, ranged: true, hp: 1.45, atk: 1.15, multi: 2, area: 0.45, type: 'shock', weak: { EARTH: 1.6, VOID: 1.2 }, resist: { WIND: 0.4, WATER: 0.6 },
      moves: [
        { kind: 'hammer', every: 8, first: 3, wind: 0.9, len: 900, w: 90, dmg: 2.4, name: 'Mjölnir' },
        { kind: 'chain', every: 9, first: 6, wind: 0.9, count: [3, 4, 6], range: 700, jump: 260, dmg: 2.6, type: 'shock', name: 'Chain lightning' },
        { kind: 'slam', every: 10, first: 9, wind: 1.0, r: 220, dmg: 2.8, type: 'shock', knock: 130, name: 'Thunder-stroke' },
        { kind: 'meteor', every: 13, first: 12, wind: 1.1, count: [0, 6, 8], r: 95, gap: 0.15, dmg: 2.2, aim: 'beasts', range: 1100, type: 'shock', pileSec: 0.5, phase: 1, name: 'Storm of the thunderer' },
      ],
      phases: [{ at: 0.66, text: 'Thunder rolls over the Nine Realms!', haste: 0.85 }, { at: 0.33, text: 'Thor\'s wrath!', haste: 0.75, spawn: [['berserkr', 2]] }],
      notes: 'He throws his hammer through your line and it flies back the same way, so get your beasts out of its path before it returns. Earth beasts ground his lightning.',
    },
    fenrir: {
      top: 490, r: 130, speed: 70, reach: 130, hp: 1.55, atk: 1.2, multi: 2, area: 0.45, type: 'crush', weak: { DEITY: 1.5, LIGHT: 1.3 }, resist: { EARTH: 0.5, WIND: 0.6 },
      moves: [
        { kind: 'devour', every: 9, first: 4, wind: 0.9, range: 260, dmg: 7, heal: 0.3, name: 'Devour' },
        { kind: 'roar', every: 12, first: 8, wind: 0.8, r: 280, stun: 1.2, name: 'Howl' },
        { kind: 'leap', every: 10, first: 6, wind: 0.9, r: 170, range: 900, dmg: 3, knock: 120, type: 'crush', name: 'Pounce' },
        { kind: 'swarm', every: 15, first: 12, wind: 0.8, count: [2, 2, 3], peon: 'ulfhednar', mul: 0.5, phase: 1, name: 'The pack' },
      ],
      phases: [{ at: 0.66, text: 'A chain snaps! Fenrir runs faster!', haste: 0.85, speed: 1.15 }, { at: 0.33, text: 'Fenrir breaks free!', haste: 0.75, speed: 1.2 }],
      notes: 'The great wolf bites your strongest beast and mends himself on it, and he runs faster every time a chain breaks. Deity beasts bind him again.',
    },
    surtr: {
      top: 520, r: 140, speed: 42, reach: 260, ranged: true, hp: 1.7, atk: 1.15, multi: 3, area: 0.5, type: 'fire', weak: { WATER: 1.7, DEITY: 1.2 }, resist: { FIRE: 0.2, EARTH: 0.6 },
      moves: [
        { kind: 'flamesword', every: 9, first: 4, wind: 1.0, r: 270, dmg: 2.6, knock: 120, patches: 3, dur: 5, dps: 0.9, name: 'The flaming sword' },
        { kind: 'meteor', every: 11, first: 7, wind: 1.1, count: [4, 5, 7], r: 95, gap: 0.2, dmg: 2.6, linger: 5, lingerKind: 'burn', aim: 'mixed', range: 1200, type: 'fire', pileSec: 0.8, name: 'Fire of Muspelheim' },
        { kind: 'swarm', every: 15, first: 10, wind: 0.8, count: [1, 2, 2], peon: 'fire_jotunn', mul: 0.45, name: 'The sons of Muspel' },
        { kind: 'slam', every: 10, first: 13, wind: 1.1, r: 240, dmg: 3, type: 'fire', knock: 140, phase: 1, name: 'World-burning' },
      ],
      phases: [{ at: 0.66, text: 'Surtr\'s sword blazes!', haste: 0.85 }, { at: 0.33, text: 'Surtr sets the world alight!', haste: 0.75, spawn: [['fire_jotunn', 1]] }],
      notes: 'His flaming sword sweeps all round him and leaves the ground burning, and fire falls from the sky. Water beasts are the only thing he fears.',
    },
    odin: {
      top: 540, r: 150, speed: 45, reach: 280, ranged: true, hp: 2.6, atk: 1.3, multi: 3, area: 0.5, type: 'seidr', weak: { VOID: 1.4, COSMIC: 1.2 }, resist: { DEITY: 0.4, LIGHT: 0.6, WIND: 0.6 }, enrage: 240,
      moves: [
        { kind: 'gungnir', every: 9, first: 4, wind: 1.5, len: 1200, w: 90, dmg: 6, name: 'Gungnir' },
        { kind: 'omen', every: 11, first: 7, wind: 0.8, count: [2, 3, 4, 5], range: 1100, dur: 6, dmg: 1, mark: 'omen', name: 'Huginn and Muninn' },
        { kind: 'charge', every: 14, first: 11, wind: 1.1, len: 800, dmg: 3.2, knock: 160, type: 'crush', upto: 1, name: 'Sleipnir' },
        { kind: 'swarm', every: 15, first: 9, wind: 0.8, count: [3, 3, 4], peon: 'einherjar', mul: 0.45, upto: 0, name: 'The einherjar' },
        { kind: 'arrowrain', every: 9, first: 3, wind: 1.0, count: [0, 8, 10, 12], r: 80, gap: 0.1, dmg: 1.8, type: 'steel', look: 'spears', phase: 1, name: 'Spears of the valkyries' },
        { kind: 'foresight', every: 14, first: 6, wind: 0.6, dur: 4, phase: 1, name: 'Foresight' },
        { kind: 'swarm', every: 16, first: 8, wind: 0.8, count: [0, 2, 2, 3], peon: 'valkyrie', mul: 0.45, phase: 1, name: 'The valkyries' },
        { kind: 'meteor', every: 12, first: 3, wind: 1.6, count: [0, 0, 7, 9], r: 110, gap: 0.18, dmg: 3, linger: 5, lingerKind: 'burn', aim: 'mixed', range: 1200, type: 'fire', pileSec: 0.8, phase: 2, name: 'Ragnarök' },
        { kind: 'gungnir', every: 6, first: 4, wind: 1.1, len: 1200, w: 90, dmg: 5, phase: 2, name: 'Gungnir, thrown again' },
      ],
      phases: [{ at: 0.66, text: 'The Allfather sees what is to come!', spawn: [['norn', 2]], haste: 0.85 }, { at: 0.33, text: 'Ragnarök!', spawn: [['fire_jotunn', 1], ['frost_jotunn', 1]], haste: 0.7 }],
      notes: 'Three forms as he weakens. First Gungnir and his ravens, then foresight and the spears of the valkyries, and last Ragnarök itself, with Gungnir thrown again and again.',
    },
  };

  // ------------------------------------------------------------------ the gods' own moves
  const S = MUTANTS.SIEGE;
  const storm = (K, b, u, x, y, r, dur, dps, type, look) => K.zone(b, { shape: 'ring', x: K.clampX(x, 40), y: Math.max(160, Math.min(K.AH - 80, y)), r, at: b.time, owner: u.uid, type, small: true, linger: true, until: b.time + dur, kind: 'w10storm', dps, mtype: type, tickAt: b.time, look });
  const strongest = (list) => [...list].sort((a, c) => c.maxHp * c.light - a.maxHp * a.light)[0];
  /** A line from the god through the beasts: hurt every beast in it (and your coins if it crosses them). */
  function lineHit(K, b, u, z, dmg, type, pile, after) {
    for (const o of K.beasts(b)) if (K.inLine(o, z.x, z.y, z.a, z.len, z.w / 2 + o.r * 0.6)) { b.hurt(o, dmg, u, true, type); if (after) after(o); }
    if (pile && K.inLine({ x: K.YOUR_PILE.x, y: K.YOUR_PILE.y }, z.x, z.y, z.a, z.len, z.w / 2 + K.PILE_R * 0.6)) K.takePile(b, pile, u);
  }
  /** Marks (the seeress's doom, the ravens' omen) on the strongest beasts not already marked. */
  const marks = {
    begin(K, b, u, m, i, c, cnt, all) {
      const now = b.time, key = m.mark === 'omen' ? 'omenUntil' : 'doomUntil';
      const near = all.filter((o) => Math.hypot(o.x - u.x, o.y - u.y) <= (m.range || 900));
      const t = near.sort((a, c2) => (a[key] > now ? 1 : 0) - (c2[key] > now ? 1 : 0) || c2.maxHp * c2.light - a.maxHp * a.light).slice(0, cnt);
      if (!t.length) { u.moveAt[i] = now + 1; return false; }
      c.targets = t;
      for (const o of t) c.zones.push(K.zone(b, { shape: 'ring', x: o.x, y: o.y, r: o.r + 30, at: c.at, owner: u.uid, type: m.mark === 'omen' ? 'void' : 'seidr', small: true, mark: true }));
      return true;
    },
    wind(K, b, u, dt, c) { c.targets.forEach((o, k) => { const z = c.zones[k]; if (z && live(o)) { z.x = o.x; z.y = o.y; } }); },
    land(K, b, u, c) {
      const m = c.move, now = b.time, omen = m.mark === 'omen';
      for (const o of c.targets) {
        if (!live(o)) continue;
        b.hurt(o, u.light * (m.dmg || 1), u, false, omen ? null : 'seidr');
        o[omen ? 'omenUntil' : 'doomUntil'] = now + (m.dur || 6);
        b.events.push({ type: 'mutant', kind: 'text', unit: o, text: omen ? '👁 Marked by the ravens!' : '🔮 Doomed!', col: omen ? '#d8d8e8' : '#c07aff' });
        if (omen) b.events.push({ type: 'mutant', kind: 'w10shot', unit: u, style: 'raven', from: { x: u.x, y: u.y - u.r * 2 }, to: o, dur: 0.5 });
      }
      for (const z of c.zones) z.dead = true;
      c.hold = 0.4;
    },
  };
  const MOVES = {
    // Gjallarhorn: every beast on the field stands frozen a moment, and the einherjar march out.
    gjallar: {
      begin(K, b, u, m, i, c, cnt, all) { if (!all.length) { u.moveAt[i] = b.time + 1; return false; } c.count = cnt; return true; },
      land(K, b, u, c) {
        const m = c.move, now = b.time;
        for (const o of K.beasts(b)) { const k = o.giant || (o.passives && o.passives.unshakeable) ? 0.5 : 1; o.stunUntil = Math.max(o.stunUntil, now + (m.stun || 1) * k); }
        for (let k = 0; k < (c.count || 0); k++) K.spawnAt(b, m.peon, u.x + (k - (c.count - 1) / 2) * 50, u.y + u.r * 0.7 + (k % 2) * 22, m.mul);
        b.events.push({ type: 'mutant', kind: 'w10drum', unit: u, r: 900 });
        b.events.push({ type: 'mutant', kind: 'w11horn', unit: u, text: '📯 Gjallarhorn! Every beast stands frozen!' });
        c.hold = 0.6;
      },
    },
    // Bifröst: a rainbow bridge from the god through the thickest crowd, that keeps burning a while.
    bifrost: {
      begin(K, b, u, m, i, c, cnt, all) {
        const p = K.cluster(b, u, 120, 1300);
        if (!p) { u.moveAt[i] = b.time + 1; return false; }
        c.zone = K.zone(b, { shape: 'line', x: u.x, y: u.y, a: Math.atan2(p.y - u.y, p.x - u.x), len: m.len || 1100, w: m.w || 100, at: c.at, owner: u.uid, type: 'shock', icon: '🌈' });
        return true;
      },
      land(K, b, u, c) {
        const m = c.move, z = c.zone, now = b.time;
        lineHit(K, b, u, z, u.light * m.dmg, 'shock', 1.5);
        Object.assign(z, { linger: true, until: now + (m.dur || 4), kind: 'w11line', dps: u.light * (m.dps || 0.8), mtype: 'fire', tickAt: now + 0.3, bridge: true });
        b.events.push({ type: 'mutant', kind: 'beam', unit: { x: z.x, y: z.y, r: 0 }, a: z.a, len: z.len, w: z.w * 0.6, mtype: 'bifrost' });
        c.hold = 0.4;
      },
    },
    // Mjölnir: thrown through the crowd, and back the same way.
    hammer: {
      begin(K, b, u, m, i, c, cnt, all) {
        const p = K.cluster(b, u, 120, (m.len || 900) + 100);
        if (!p) { u.moveAt[i] = b.time + 1; return false; }
        c.zone = K.zone(b, { shape: 'line', x: u.x, y: u.y, a: Math.atan2(p.y - u.y, p.x - u.x), len: m.len || 900, w: m.w || 90, at: c.at, owner: u.uid, type: 'shock', icon: '🔨' });
        return true;
      },
      wind(K, b, u, dt, c) { c.zone.x = u.x; c.zone.y = u.y; },
      land(K, b, u, c) {
        const m = c.move, z = c.zone;
        lineHit(K, b, u, z, u.light * m.dmg, 'shock', 1.2);
        c.back = b.time + 0.55;
        b.events.push({ type: 'mutant', kind: 'w11hammer', unit: u, x: z.x, y: z.y, a: z.a, len: z.len, dur: 0.55 });
      },
      tick(K, b, u, dt, c) {
        if (!c.returned && b.time >= c.back) { c.returned = true; lineHit(K, b, u, c.zone, u.light * c.move.dmg * 0.8, 'shock', 1); c.zone.dead = true; }
        if (c.returned && b.time >= c.back + 0.25) u.cast = null;
      },
    },
    // Seiðr: the strongest beasts doomed to take a third more from every blow.
    seidr: marks,
    // The ravens: the strongest beasts marked to take a fifth more.
    omen: marks,
    // Tears of red gold: her warriors and herself mended, and quickened a moment.
    goldtears: {
      begin(K, b, u, m, i) { if (!K.foesAlive(b).some((o) => o !== u && !o.tower && o.hp < o.maxHp)) { u.moveAt[i] = b.time + 2; return false; } return true; },
      land(K, b, u, c) {
        const m = c.move, now = b.time;
        u.hp = Math.min(u.maxHp, u.hp + u.maxHp * (m.self || 0.08));
        for (const o of K.foesAlive(b)) if (o !== u && !o.tower && Math.hypot(o.x - u.x, o.y - u.y) < (m.r || 600)) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * (m.heal || 0.15)); o.hasteUntil = Math.max(o.hasteUntil || 0, now + 3); }
        b.events.push({ type: 'mutant', kind: 'command', unit: u, r: m.r || 600 });
        b.events.push({ type: 'mutant', kind: 'text', unit: u, text: '💧 Tears of red gold!', col: '#ffd24a' });
        c.hold = 0.4;
      },
    },
    // Half of death: every beast in the ring loses half of what it has left (a giant a quarter); it never kills.
    halfdeath: {
      begin(K, b, u, m, i, c, cnt, all) {
        const p = K.cluster(b, u, (m.r || 260) * 0.8, m.range || 1000);
        if (!p) { u.moveAt[i] = b.time + 1; return false; }
        c.zone = K.zone(b, { shape: 'ring', x: p.x, y: p.y, r: m.r || 260, at: c.at, owner: u.uid, type: 'void' });
        return true;
      },
      land(K, b, u, c) {
        const m = c.move, z = c.zone;
        for (const o of K.within(K.beasts(b), z.x, z.y, z.r)) { const cut = Math.min(o.hp * (o.giant ? 0.25 : 0.5), u.light * (m.cap || 9)); if (cut > 1) b.hurt(o, cut * 0.75, u, true, null); }
        z.dead = true;
        b.events.push({ type: 'mutant', kind: 'w10sweep', unit: { x: z.x, y: z.y, r: 0 }, r: z.r, col: '#8a6aff' });
        b.events.push({ type: 'mutant', kind: 'text', unit: u, text: '💀 Half of death!', col: '#c0a0ff' });
        c.hold = 0.4;
      },
    },
    // Devour: a lunge at the strongest beast in reach, the wolf mended by part of the bite.
    devour: {
      begin(K, b, u, m, i, c, cnt, all) {
        const t = strongest(all.filter((o) => Math.hypot(o.x - u.x, o.y - u.y) - o.r - u.r <= (m.range || 260)));
        if (!t) { u.moveAt[i] = b.time + 0.8; return false; }
        c.target = t;
        c.zone = K.zone(b, { shape: 'ring', x: t.x, y: t.y, r: t.r + 40, at: c.at, owner: u.uid, type: 'crush', small: true, mark: true });
        return true;
      },
      wind(K, b, u, dt, c) { if (live(c.target)) { c.zone.x = c.target.x; c.zone.y = c.target.y; } },
      land(K, b, u, c) {
        const t = c.target, m = c.move;
        c.zone.dead = true; c.hold = 0.5;
        if (!live(t) || Math.hypot(t.x - u.x, t.y - u.y) - t.r - u.r > (m.range || 260) + 80) return;
        const d = Math.hypot(t.x - u.x, t.y - u.y) || 1, k = Math.max(0, (d - u.r - t.r) / d) * 0.8;
        u.x = K.clampX(u.x + (t.x - u.x) * k, u.r + 10); u.y += (t.y - u.y) * k;
        const before = t.hp;
        b.hurt(t, u.light * (m.dmg || 7), u, true, 'crush');
        u.hp = Math.min(u.maxHp, u.hp + Math.max(0, before - Math.max(0, t.hp)) * (m.heal || 0.3));
        if (!live(t)) u.hasteUntil = b.time + 4;
        b.events.push({ type: 'mutant', kind: 'text', unit: u, text: '🐺 Devoured!', col: '#ff5a3a' });
        b.events.push({ type: 'mutant', kind: 'w11bite', unit: u, to: t });
      },
    },
    // Gungnir: the spear that never misses, through the strongest beast and on down the field.
    gungnir: {
      begin(K, b, u, m, i, c, cnt, all) {
        const t = strongest(all);
        if (!t) { u.moveAt[i] = b.time + 1; return false; }
        c.target = t;
        c.zone = K.zone(b, { shape: 'line', x: u.x, y: u.y, a: Math.atan2(t.y - u.y, t.x - u.x), len: m.len || 1200, w: m.w || 90, at: c.at, owner: u.uid, type: 'steel', icon: '🔱' });
        return true;
      },
      wind(K, b, u, dt, c) { const t = c.target; if (live(t) && c.at - b.time > 0.4) { c.zone.x = u.x; c.zone.y = u.y; c.zone.a = Math.atan2(t.y - u.y, t.x - u.x); } },
      land(K, b, u, c) {
        const m = c.move, z = c.zone, now = b.time;
        lineHit(K, b, u, z, u.light * m.dmg, 'steel', 2, (o) => { o.omenUntil = now + 5; });
        z.dead = true;
        b.events.push({ type: 'mutant', kind: 'beam', unit: { x: z.x, y: z.y, r: 0 }, a: z.a, len: z.len, w: 12, mtype: 'gungnir' });
        b.events.push({ type: 'mutant', kind: 'w11spear', unit: u, a: z.a, len: z.len });
        c.hold = 0.5;
      },
    },
    // The flaming sword: a sweep all round, and the ground left burning where the beasts stood.
    flamesword: {
      begin(K, b, u, m, i, c, cnt, all) {
        if (!K.within(all, u.x, u.y, (m.r || 270) + 20).length) { u.moveAt[i] = b.time + 1; return false; }
        c.zone = K.zone(b, { shape: 'ring', x: u.x, y: u.y, r: m.r || 270, at: c.at, owner: u.uid, type: 'fire', follow: true });
        return true;
      },
      land(K, b, u, c) {
        const m = c.move, R = m.r || 270, hit = K.within(K.beasts(b), u.x, u.y, R);
        K.blast(b, u, hit, u.light * m.dmg, 'fire', { knock: m.knock || 120 });
        K.pileHit(b, u.x, u.y, R, 1.5, u);
        c.zone.dead = true;
        for (let k = 0; k < (m.patches || 3); k++) {
          const a = (u.facing || Math.PI / 2) + (k - ((m.patches || 3) - 1) / 2) * 0.9;
          storm(K, b, u, u.x + Math.cos(a) * R * 0.8, u.y + Math.sin(a) * R * 0.8, 85, m.dur || 5, u.light * (m.dps || 0.9), 'fire', 'fire');
        }
        b.events.push({ type: 'mutant', kind: 'w10sweep', unit: u, r: R, col: '#ff7a2a' });
        c.hold = 0.4;
      },
    },
    // Foresight: he sees every blow coming, and two in five miss him for a while.
    foresight: {
      begin(K, b, u, m, i, c, cnt, all) { if (!K.within(all, u.x, u.y, 700).length) { u.moveAt[i] = b.time + 1; return false; } return true; },
      land(K, b, u, c) { u.foresightUntil = b.time + (c.move.dur || 4); b.events.push({ type: 'mutant', kind: 'text', unit: u, text: '👁 Foresight!', col: '#7ad8ff' }); c.hold = 0.3; },
    },
  };

  // ------------------------------------------------------------------ the warriors' ways
  const shieldBearer = (o) => o.trait === 'shieldwall' || o.trait === 'undying';
  const traits = {
    /** Setting one up. */
    spawn(K, b, u, now) {
      switch (u.trait) {
        case 'grave': u.dmgType = 'frost'; break;
        case 'shieldwall': u.reach = Math.max(u.reach, 80); break;
        case 'pack': u.baseSpeed *= 1.3; u.dmgType = 'steel'; break;
        case 'hex': u.reach = Math.max(u.reach, 380); u.shooter = true; u.dmgType = 'seidr'; break;
        case 'swoop': u.swoopAt = now + 3 + b.rng() * 2; u.reviveAt = now + 6; u.dmgType = 'steel'; break;
        case 'forge': u.forgeAt = now + 2.5; u.reach = Math.max(u.reach, 90); break;
        case 'rime': u.dmgType = 'frost'; u.reach = Math.max(u.reach, 90); break;
        case 'frostbow': u.reach = Math.max(u.reach, 450); u.shooter = true; u.dmgType = 'frost'; u.arrows = 0; break;
        case 'saga': u.reach = Math.max(u.reach, 300); u.shooter = true; u.beatAt = now + 1; break;
        case 'muspel': u.dmgType = 'fire'; u.trailAt = now + 1; break;
        case 'fate': u.reach = Math.max(u.reach, 360); u.shooter = true; u.fateAt = now + 3; u.dmgType = 'seidr'; break;
        case 'illusion': u.dmgType = 'fire'; break;
        default: break;
      }
    },
    /** Every warrior every step, stunned or not. */
    pre(K, b, u, now) {
      if (u.trait === 'frenzy') {
        const k = Math.max(0, 1 - u.hp / u.maxHp);
        u.frenzy = k; u.rateK = 1 + 0.7 * k;
        if (k > 0.5 && u.stunUntil > now + 0.4) u.stunUntil = now + 0.4;
      }
    },
    /** A warrior free to act, after its rhythm and orders. */
    act(K, b, u, now, all, foes) {
      const Sg = b.siege;
      switch (u.trait) {
        case 'pack': {
          if (!(u.packAt > now)) { u.packAt = now + 0.5; u.pack = foes.filter((o) => o !== u && o.trait === 'pack' && Math.hypot(o.x - u.x, o.y - u.y) < 240).length; }
          break;
        }
        case 'swoop': {
          if (now >= u.swoopAt) {
            const t = all.filter((o) => !o.giant && Math.hypot(o.x - u.x, o.y - u.y) < 900).sort((a, c) => a.hp / a.maxHp - c.hp / c.maxHp)[0];
            if (!t) { u.swoopAt = now + 1; break; }
            const from = { x: u.x, y: u.y };
            u.x = K.clampX(t.x + (u.x < t.x ? -1 : 1) * 20, u.r + 10); u.y = Math.max(200, t.y - t.r - u.r - 8);
            b.hurt(t, u.light * 2, u, true, 'steel');
            u.target = t; u.state = 'fight'; u.swoopAt = now + 6; u.swoopedAt = now;
            b.events.push({ type: 'trait', kind: 'leap', unit: u, from });
          }
          if (now >= u.reviveAt) {
            const f = (Sg.fallen || []).filter((p) => now - p.t < 20 && Math.hypot(p.x - u.x, p.y - u.y) < 450);
            if (!f.length) { u.reviveAt = now + 1; break; }
            const p = f[f.length - 1];
            Sg.fallen = Sg.fallen.filter((q) => q !== p);
            const r = K.spawnAt(b, p.kind, p.x, p.y, 0.5, { from: p.from });
            r.stunUntil = now + 0.8; r.chosen = true;
            u.reviveAt = now + 10; u.castAt = now;
            b.events.push({ type: 'mutant', kind: 'w10mend', unit: u, to: r });
            b.events.push({ type: 'mutant', kind: 'text', unit: r, text: '🪽 Chosen to rise again!', col: '#fff2b0' });
          }
          break;
        }
        case 'forge': {
          if (now < u.forgeAt) break;
          const a = foes.filter((o) => o !== u && !o.tower && !(o.wardHp > 0) && Math.hypot(o.x - u.x, o.y - u.y) < 320).sort((p, q) => q.maxHp - p.maxHp)[0];
          if (!a) { u.forgeAt = now + 1; break; }
          a.wardHp = a.maxHp * 0.3; u.forgeAt = now + 7; u.castAt = now;
          b.events.push({ type: 'mutant', kind: 'w10mend', unit: u, to: a });
          break;
        }
        case 'saga': {
          if (now < u.beatAt) break;
          for (const o of foes) if (o !== u && !o.tower && Math.hypot(o.x - u.x, o.y - u.y) < 280 + o.r) { o.sagaUntil = now + 2; o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.012); }
          u.lastBeat = now; u.beatAt = now + 1.6;
          b.events.push({ type: 'mutant', kind: 'w10beat', unit: u, r: 280 });
          break;
        }
        case 'muspel': {
          if (now < u.trailAt || u.state === 'fight') break;
          u.trailAt = now + 0.7;
          const mine = b.zones.filter((z) => !z.dead && z.owner === u.uid && z.kind === 'w10storm').length;
          if (mine < 6) storm(K, b, u, u.x, u.y + u.r * 0.3, 55, 4, u.light * 0.5, 'fire', 'fire');
          break;
        }
        case 'fate': {
          if (now < u.fateAt) break;
          const t = strongest(all.filter((o) => !(o.fateAt > now) && Math.hypot(o.x - u.x, o.y - u.y) < 650));
          if (!t) { u.fateAt = now + 1; break; }
          t.fateAt = now + 6; t.fateBy = u.uid; u.fateAt = now + 6; u.castAt = now;
          b.events.push({ type: 'mutant', kind: 'text', unit: t, text: '🧵 A fate is woven!', col: '#ffd24a' });
          break;
        }
        default: break;
      }
    },
    /** A beast's blow on a warrior or a hall. */
    modifyFoe(K, b, o, dmg, by, heavy, type, tag, pierce, now) {
      if (o.wardHp > 0 && !pierce) {
        const a = Math.min(o.wardHp, dmg);
        o.wardHp -= a; dmg -= a; tag = 'ward';
        if (o.wardHp <= 0) b.events.push({ type: 'mutant', kind: 'text', unit: o, text: 'Ward broken!', col: '#ffd24a' });
        if (dmg <= 0) return { dmg: 0, tag };
      }
      if (o.trait === 'shieldwall' && o.walled && !pierce && K.angDiff(Math.atan2(by.y - o.y, by.x - o.x), Math.PI / 2) < 1.0) { dmg *= 0.4; tag = 'armour'; }
      if (o.foresightUntil > now && !(o.stunUntil > now) && b.rng() < 0.4) return { dmg: 0, tag: 'dodge' };
      if (o.trait === 'undying' && !o.risen && dmg >= o.hp) {
        o.risen = true; o.hp = o.maxHp * 0.4; o.stunUntil = Math.max(o.stunUntil, now + 1.6); o.risenAt = now;
        b.events.push({ type: 'mutant', kind: 'text', unit: o, text: '✨ Rises again!', col: '#ffd24a' });
        return { dmg: 0, tag: 'undying' };
      }
      return { dmg, tag };
    },
    /** A warrior's (or a god's, or a hall's) blow on a beast. */
    modifyBeast(K, b, o, dmg, by, heavy, type, tag, now) {
      if (by.trait === 'frenzy') dmg *= 1 + 0.6 * (by.frenzy || 0);
      if (by.trait === 'pack') dmg *= 1 + 0.15 * Math.min(3, by.pack || 0);
      if (by.sagaUntil > now) dmg *= 1.3;
      if (o.doomUntil > now) dmg *= 1.3;
      if (o.omenUntil > now) dmg *= 1.2;
      if (tag === 'resist' || o.state === 'dying') return { dmg, tag };
      if (type === 'seidr') o.doomUntil = Math.max(o.doomUntil || 0, now + 4);
      switch (by.trait) {
        case 'omen': o.omenUntil = now + 5; break;
        case 'grave': o.slowUntil = Math.max(o.slowUntil, now + 1.5); break;
        case 'frostbow': by.arrows = (by.arrows || 0) + 1; if (by.arrows % 3 === 0) K.freeze(b, o, 0.8); break;
        case 'rime': {
          if (by.splashing) break;
          K.freeze(b, o, 0.9);
          by.splashing = true;
          for (const x of K.within(K.beasts(b), o.x, o.y, 90)) if (x !== o) b.hurt(x, dmg * 0.4, by, false, 'frost');
          by.splashing = false;
          break;
        }
        case 'hex': {
          // (The ring lands 1.2 s after her touch, inside this guard, so its own damage starts no new ring.)
          if (now - (by.hexAt || -9) < 1.5) break;
          by.hexAt = now; by.castAt = now;
          S.strike(K, b, by, o.x, o.y, 90, now + 1.2, by.light * 1.4, 'seidr', { look: 'hex', move: 'w11hex' });
          dmg *= 0.35;
          break;
        }
        default: break;
      }
      return { dmg, tag };
    },
    /** Once a step for the whole field: fates falling, the rainbow bridge burning, shield walls locking. */
    field(K, b, now, all, foes) {
      for (const o of all) {
        if (!(o.fateAt > 0) || o.fateAt > now) continue;
        const n = b.units.find((q) => q.uid === o.fateBy);
        o.fateAt = 0;
        if (live(n)) { b.hurt(o, Math.min(o.maxHp * 0.35, n.light * 8), n, true, 'seidr'); b.events.push({ type: 'mutant', kind: 'w11fate', unit: o, text: '🧵 Fate falls!' }); }
        else b.events.push({ type: 'mutant', kind: 'text', unit: o, text: 'The thread is cut!', col: '#9ae6ff' });
      }
      for (const z of b.zones) {
        if (z.dead || z.kind !== 'w11line') continue;
        if (now >= z.until) { z.dead = true; continue; }
        if (z.tickAt > now) continue;
        z.tickAt = now + 0.2;
        const owner = b.units.find((q) => q.uid === z.owner) || null;
        for (const o of all) if (K.inLine(o, z.x, z.y, z.a, z.len, z.w / 2 + o.r * 0.4)) b.hurt(o, z.dps * 0.2, owner, false, z.mtype);
      }
      if (!(b.siege.wallAt > now)) {
        b.siege.wallAt = now + 0.4;
        for (const o of foes) if (o.trait === 'shieldwall') o.walled = foes.some((q) => q !== o && shieldBearer(q) && Math.hypot(q.x - o.x, q.y - o.y) < 130 + q.r);
      }
    },
    /** One falls: the fallen remembered for the valkyries; a draugr bursts in frost. */
    death(K, b, o) {
      const Sg = b.siege, e = D.ENEMIES[o.kind];
      if (!o.tower && e && !e.look.boss && o.trait !== 'illusion' && o.trait !== 'swoop' && !o.chosen) {
        (Sg.fallen = Sg.fallen || []).push({ kind: o.kind, x: o.x, y: o.y, t: b.time, from: o.from });
        if (Sg.fallen.length > 12) Sg.fallen.shift();
      }
      if (o.trait === 'grave') {
        for (const x of K.within(K.beasts(b), o.x, o.y, 130)) { b.hurt(x, o.light * 1.5, o, false, 'frost'); x.slowUntil = Math.max(x.slowUntil, b.time + 2); }
        b.events.push({ type: 'mutant', kind: 'w10sweep', unit: o, r: 130, col: '#9ae8ff' });
      }
    },
    /** For the drawings. */
    pose(b, u, out, now) {
      out.risen = !!u.risen;
      out.wall = !!u.walled;
      out.frenzy = u.frenzy || 0;
      out.pack = u.pack || 0;
      out.ward = u.wardHp > 0;
      out.saga = u.sagaUntil > now;
      out.cast = u.castAt != null ? Math.max(0, 1 - (now - u.castAt) / 0.7) : 0;
      out.swoop = u.swoopedAt != null ? Math.max(0, 1 - (now - u.swoopedAt) / 0.7) : 0;
      out.foresight = u.foresightUntil > now;
    },
    /** Lines: a Norn's thread of fate to the beast it will fall on. */
    links(K, b, out, now) {
      for (const o of b.units) {
        if (o.side !== 'you' || o.state === 'dying' || !(o.fateAt > now)) continue;
        const n = b.units.find((q) => q.uid === o.fateBy);
        if (live(n)) out.push({ x1: n.x, y1: n.y - n.r * 1.6, x2: o.x, y2: o.y - o.r, col: '#ffd24a' });
      }
    },
  };

  // ------------------------------------------------------------------ the war council of Asgard
  const ORDER_POOL = {
    fast: ['ulfhednar', 'valkyrie', 'ravens', 'berserkr'],
    guard: ['shield_maiden', 'einherjar', 'draugr', 'huntress', 'dvergr'],
    heavy: ['frost_jotunn', 'fire_jotunn', 'berserkr', 'draugr'],
    ranged: ['huntress', 'volva', 'norn'],
    hunter: ['valkyrie', 'ravens', 'ulfhednar'],
    breaker: ['frost_jotunn', 'norn', 'berserkr'],
  };
  const ORDER_WAIT = { guard: 13, flank: 14, counter: 13, assault: 16, band: 7 };
  const SIDE = { L: 'left', R: 'right', K: 'Valhalla' };
  const words = {
    horns: 'Gjallarhorn sounds over Asgard!',
    open: 'Valhalla\'s doors are open!',
    keepFalls: 'Valhalla falls!',
    gateFalls: (k) => `The ${SIDE[k]} stave hall falls!`,
    guardKeep: '🛡 Valhalla calls its shield wall!',
    guardGate: (k) => `🛡 The ${SIDE[k]} hall calls its shield wall!`,
    flank: (k) => `🐺 Wolf-coats run down your ${SIDE[k]} flank!`,
    hunter: '🪽 Valkyries come for your shooters!',
    ranged: '🏹 Huntresses answer your brawlers!',
    breaker: '❄ Giants march out to break your giants!',
    assault: '📯 The host of Asgard charges your coins!',
    band: '⚔ A war band marches out!',
  };

  // ------------------------------------------------------------------ the twenty levels
  const Sp = (first, every, id, n = 1, mul = 0.6, o) => [first, every, id, n, mul, o];
  const levels = [
    { name: 'The Rainbow Road', ambience: 'aurora', tip: 'Bring down either stave hall to open Valhalla, then bring Valhalla down to win. Einherjar rise once after they fall, so finish them twice.', towers: {
      L: { def: 'spear', hp: 0.85, spawns: [Sp(4, 10, 'einherjar', 2)] },
      R: { def: 'spear', hp: 0.85, spawns: [Sp(8, 10, 'einherjar', 2)] },
      K: { hp: 0.85, spawns: [Sp(12, 14, 'ravens', 3, 0.5)] } } },
    { name: 'Heimdall, the Ever-Watchful', ambience: 'bifrost', tip: 'Heimdall rides out of Valhalla at 18 seconds. His horn freezes every beast on the field, so keep a guard by your coins. Shield-maidens turn blows from the front when they stand together.', towers: {
      L: { def: 'spear', spawns: [Sp(5, 11, 'einherjar', 2)] },
      R: { def: 'axes', spawns: [Sp(8, 13, 'shield_maiden', 2)] },
      K: { spawns: [Sp(28, 20, 'ravens', 3, 0.5)], bosses: [[18, 'heimdall']] } } },
    { name: 'Bear-Shirts', ambience: 'embers', tip: 'Berserkers swing faster and harder the more you hurt them, so bring them down in one go rather than wearing them down.', towers: {
      L: { def: 'axes', spawns: [Sp(5, 13, 'berserkr', 1), Sp(14, 20, 'einherjar', 2)] },
      R: { def: 'spear', spawns: [Sp(8, 12, 'shield_maiden', 2), Sp(16, 18, 'berserkr', 1)] },
      K: { spawns: [Sp(14, 16, 'ravens', 3, 0.5)] } } },
    { name: 'Skaði, the Winter Huntress', ambience: 'snow', tip: 'Skaði skis straight through your line at your coins, and huntresses pin a beast in ice with every third arrow. Fire beasts melt the snow.', towers: {
      L: { def: 'frost', spawns: [Sp(6, 13, 'huntress', 1), Sp(10, 12, 'einherjar', 2)] },
      R: { def: 'spear', spawns: [Sp(8, 14, 'shield_maiden', 2)] },
      K: { bosses: [[15, 'skadi']], spawns: [Sp(36, 22, 'berserkr', 1)] } } },
    { name: 'The Seeress\'s Ring', ambience: 'mist', tip: 'A völva\'s touch is light, but a ring of sorcery erupts under the beast she touched a moment later. Move out of the ring, and bring the seeresses down first.', towers: {
      L: { def: 'runes', spawns: [Sp(5, 14, 'volva', 1), Sp(9, 12, 'einherjar', 2)] },
      R: { def: 'spear', spawns: [Sp(8, 13, 'huntress', 1), Sp(14, 16, 'volva', 1)] },
      K: { spawns: [Sp(15, 16, 'berserkr', 1), Sp(24, 20, 'ravens', 3, 0.5)] } } },
    { name: 'Týr, the One-Handed', ambience: 'aurora', tip: 'Týr binds your beasts in chains, and in his oath parry only shots land cleanly. Draugr burst into frost when they fall, so keep your beasts from crowding them.', towers: {
      L: { def: 'axes', spawns: [Sp(5, 14, 'draugr', 1), Sp(10, 12, 'einherjar', 2)] },
      R: { def: 'frost', spawns: [Sp(7, 12, 'shield_maiden', 2)] },
      K: { bosses: [[15, 'tyr']], spawns: [Sp(35, 22, 'volva', 1)] } } },
    { name: 'Wolf-Coats', ambience: 'snow', tip: 'Wolf-coats run in packs, and each one makes the others strike harder. Break a pack up with a stun or a blast before it reaches your line.', towers: {
      L: { def: 'spear', spawns: [Sp(4, 12, 'ulfhednar', 3), Sp(16, 20, 'berserkr', 1)] },
      R: { def: 'axes', spawns: [Sp(8, 12, 'ulfhednar', 2), Sp(12, 16, 'draugr', 1)] },
      K: { spawns: [Sp(18, 22, 'ulfhednar', 3)] } } },
    { name: 'Loki, the Trickster', ambience: 'embers', tip: 'Loki casts illusions of himself that fall at a touch, slips round to your shooters, and talks your strongest beast over to his side. Skalds make the warriors near them strike harder, so silence them first.', towers: {
      L: { def: 'runes', spawns: [Sp(5, 14, 'skald', 1), Sp(9, 11, 'einherjar', 2)] },
      R: { def: 'frost', spawns: [Sp(7, 12, 'ulfhednar', 2), Sp(18, 18, 'volva', 1)] },
      K: { bosses: [[15, 'loki']], spawns: [Sp(32, 20, 'berserkr', 1)] } } },
    { name: 'Choosers of the Slain', ambience: 'aurora', tip: 'Valkyries swoop onto your weakest beast and raise the warriors who fell near them. Bring the valkyries down before you clear the field, or it fills again.', towers: {
      L: { def: 'spear', spawns: [Sp(5, 15, 'valkyrie', 1), Sp(8, 11, 'einherjar', 2)] },
      R: { def: 'spear', spawns: [Sp(9, 15, 'valkyrie', 1), Sp(12, 12, 'shield_maiden', 2)] },
      K: { spawns: [Sp(18, 18, 'skald', 1), Sp(24, 18, 'draugr', 1)] } } },
    { name: 'Freyja, Lady of the Falcon Cloak', ambience: 'bifrost', tip: 'Freyja\'s seiðr dooms your beasts to take a third more from every blow, and her tears of gold mend her warriors, so stun her while she weeps. Dwarf smiths forge wards round the warriors near them.', towers: {
      L: { def: 'runes', spawns: [Sp(5, 15, 'dvergr', 1), Sp(8, 12, 'shield_maiden', 2)] },
      R: { def: 'frost', spawns: [Sp(7, 13, 'huntress', 1), Sp(12, 16, 'berserkr', 1)] },
      K: { bosses: [[16, 'freyja']], spawns: [Sp(36, 24, 'valkyrie', 1)] } } },
    { name: 'The Frost Giants\' March', ambience: 'snow', tip: 'A frost jötunn\'s every blow freezes the beast it lands on and chills the ones beside it. Fight it from afar, or stun it before it swings.', towers: {
      L: { def: 'frost', spawns: [Sp(6, 24, 'frost_jotunn', 1), Sp(10, 12, 'einherjar', 2)] },
      R: { def: 'axes', spawns: [Sp(9, 14, 'draugr', 1), Sp(14, 16, 'huntress', 1)] },
      K: { spawns: [Sp(20, 26, 'frost_jotunn', 1), Sp(12, 18, 'dvergr', 1)] } } },
    { name: 'Hel, Queen of the Dead', ambience: 'mist', tip: 'Hel takes half the health each beast has left, though her touch never kills, and she raises your fallen as draugr. Light beasts burn her.', towers: {
      L: { def: 'runes', spawns: [Sp(5, 12, 'draugr', 1), Sp(10, 14, 'volva', 1)] },
      R: { def: 'spear', spawns: [Sp(8, 12, 'einherjar', 2), Sp(16, 18, 'skald', 1)] },
      K: { bosses: [[15, 'hel']], spawns: [Sp(30, 18, 'draugr', 2)] } } },
    { name: 'The Weavers of Fate', ambience: 'aurora', tip: 'A Norn weaves a fate on your strongest beast that falls six seconds later, unless the Norn falls first. Follow the golden thread back to her.', towers: {
      L: { def: 'runes', spawns: [Sp(5, 16, 'norn', 1), Sp(9, 12, 'shield_maiden', 2), Sp(3, 0, 'dvergr', 1)] },
      R: { def: 'frost', spawns: [Sp(8, 16, 'norn', 1), Sp(12, 14, 'ulfhednar', 2)] },
      K: { spawns: [Sp(18, 20, 'berserkr', 1), Sp(26, 22, 'valkyrie', 1)] } } },
    { name: 'Jörmungandr, the World Serpent', ambience: 'rain', tip: 'The World Serpent\'s venom lingers, it bursts up from under the field, and the sea it raises runs right across with one gap in it. Earth beasts break its scales.', towers: {
      L: { def: 'spear', spawns: [Sp(5, 13, 'huntress', 1), Sp(10, 12, 'einherjar', 2)] },
      R: { def: 'axes', spawns: [Sp(8, 14, 'draugr', 1), Sp(14, 18, 'norn', 1)] },
      K: { bosses: [[15, 'jormungandr']], spawns: [Sp(38, 24, 'valkyrie', 1)] } } },
    { name: 'Muspelheim Burns', ambience: 'ash', tip: 'The ground burns wherever a Muspel jötunn walks. Keep your beasts out of its trail, and bring it down before it reaches your line.', towers: {
      L: { def: 'axes', spawns: [Sp(6, 24, 'fire_jotunn', 1), Sp(10, 12, 'berserkr', 1)] },
      R: { def: 'spear', spawns: [Sp(9, 13, 'einherjar', 2), Sp(14, 16, 'skald', 1)] },
      K: { spawns: [Sp(18, 26, 'fire_jotunn', 1), Sp(12, 16, 'ravens', 3, 0.5)] } } },
    { name: 'Thor, the Thunderer', ambience: 'storm', tip: 'Thor throws his hammer through your line and it flies back the same way, so move out of its path before it returns. Earth beasts ground his lightning.', towers: {
      L: { def: 'frost', spawns: [Sp(5, 12, 'shield_maiden', 2), Sp(14, 18, 'dvergr', 1)] },
      R: { def: 'axes', spawns: [Sp(8, 13, 'berserkr', 1), Sp(12, 16, 'huntress', 1)] },
      K: { bosses: [[15, 'thor']], spawns: [Sp(34, 22, 'frost_jotunn', 1)] } } },
    { name: 'The Twilight Gathers', ambience: 'aurora', tip: 'Every kind of warrior Asgard has, and the halls stand tougher. Bring down the skalds, smiths and Norns first, then the rest.', towers: {
      L: { def: 'runes', hp: 1.1, atk: 1.1, spawns: [Sp(4, 12, 'einherjar', 2), Sp(10, 16, 'skald', 1), Sp(18, 20, 'norn', 1)] },
      R: { def: 'frost', hp: 1.1, atk: 1.1, spawns: [Sp(6, 12, 'ulfhednar', 2), Sp(12, 16, 'dvergr', 1), Sp(20, 22, 'frost_jotunn', 1)] },
      K: { spawns: [Sp(16, 16, 'valkyrie', 1), Sp(28, 22, 'fire_jotunn', 1)] } } },
    { name: 'Fenrir, the Great Wolf', ambience: 'snow', tip: 'Fenrir bites your strongest beast and mends himself on it, and runs faster each time a chain breaks. Deity beasts bind him again.', towers: {
      L: { def: 'spear', spawns: [Sp(4, 11, 'ulfhednar', 3), Sp(16, 18, 'skald', 1)] },
      R: { def: 'axes', spawns: [Sp(7, 12, 'ulfhednar', 2), Sp(12, 16, 'shield_maiden', 2)] },
      K: { bosses: [[14, 'fenrir']], spawns: [Sp(36, 22, 'berserkr', 1, 0.6, { big: true })] } } },
    { name: 'Surtr, the Black Flame', ambience: 'ash', tip: 'Surtr\'s flaming sword sweeps all round him and leaves the ground burning, and fire falls from the sky. Water beasts are the only thing he fears.', towers: {
      L: { def: 'axes', hp: 1.1, spawns: [Sp(5, 22, 'fire_jotunn', 1), Sp(9, 12, 'einherjar', 2), Sp(3, 0, 'dvergr', 1)] },
      R: { def: 'frost', hp: 1.1, spawns: [Sp(7, 13, 'huntress', 1), Sp(12, 16, 'berserkr', 1), Sp(20, 22, 'volva', 1)] },
      K: { bosses: [[14, 'surtr']], spawns: [Sp(40, 24, 'fire_jotunn', 1)] } } },
    { name: 'Odin, the Allfather', ambience: 'aurora', tip: 'The last battle there is. The Allfather rides out at 12 seconds and fights three ways as Ragnarök draws near, and Valhalla stands behind him.', towers: {
      L: { def: 'runes', hp: 1.15, spawns: [Sp(5, 13, 'berserkr', 1), Sp(9, 12, 'einherjar', 2), Sp(20, 22, 'skald', 1), Sp(3, 0, 'dvergr', 1)] },
      R: { def: 'frost', hp: 1.15, spawns: [Sp(7, 12, 'shield_maiden', 2), Sp(14, 16, 'valkyrie', 1), Sp(24, 24, 'norn', 1)] },
      K: { hp: 1.2, bosses: [[12, 'odin']], spawns: [Sp(40, 24, 'frost_jotunn', 1, 0.6, { big: true })] } } },
  ];

  const short = { heimdall: 'Heimdall', skadi: 'Skaði', tyr: 'Týr', loki: 'Loki', freyja: 'Freyja', hel: 'Hel', jormungandr: 'Jörmungandr', thor: 'Thor', fenrir: 'Fenrir', surtr: 'Surtr', odin: 'The Allfather' };

  S.world({
    W, enemies, bosses, levels, moves: MOVES, short,
    rhythm: RHYTHM, rhythmWord: RHYTHM_WORD,
    def: DEF, gateDef: 'spear', keepDefs: ['horn', 'seer'],
    gateId: 'stave_hall', keepId: 'valhalla',
    hornFoe: 'frost_jotunn',
    orderPool: ORDER_POOL, orderWait: ORDER_WAIT,
    plain: ['omen', 'illusion'],
    words, traits,
    ambience: 'aurora', maxEnemies: 28,
    // A defender's shot landed: the raven-keeper's mark.
    shot(K, b, s) { if (s.fx === 'omen' && live(s.to)) { s.to.omenUntil = b.time + 6; b.events.push({ type: 'mutant', kind: 'text', unit: s.to, text: '👁 Marked by the ravens!', col: '#d8d8e8' }); } },
  });
})();
