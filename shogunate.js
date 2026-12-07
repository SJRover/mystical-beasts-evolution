/**
 * Merge Beasts 1.7: World 10, the Celestial Shogunate (Sam, 3 and 4 Dec 2026), opened at 250 stars.
 *
 * A new kind of battle. The enemy's citadel floats among the stars at the top of the field: two gate
 * towers (yagura) and the keep (tenshu). You win by bringing the keep down, and its gate is barred
 * until one of the gate towers has fallen; you lose if your coin pile is emptied. Each tower has a
 * defender on it that strikes the beasts near it, and first of all the ones attacking it: an archer
 * who looses fast, an onmyoji whose talismans slow a beast's blows, a gunner whose shot crosses half
 * the field, or a samurai guard who cuts at whatever stands at the foot of the tower; on the keep, the
 * great drum and the great bow. Each tower sends out its own warriors on its own clock, and a fallen
 * tower sends no more.
 *
 * The warriors are samurai aliens, Japanese mythic warriors and gods from beyond the stars, and the
 * emphasis is on how fast they strike (Sam: "the emphasis on world 10 is rate of attack varies"):
 * each has a rhythm of its own. An ashigaru strikes steadily, a shinobi four times in a blink and then
 * pauses, a ronin once every four seconds but like five blows, an archer in volleys of three, an oni
 * slowly at first and faster with every blow, a kitsune never on a beat; a taiko drummer makes
 * everything round it strike faster, and an onmyoji's talismans make your beasts strike slower.
 *
 * Danger is shown by oni masks, one to five (battle.js), not stars. This file is the numbers and the
 * rules (the battle and tools/battle_sim.mjs both use it); shogunate_art.js and
 * shogunate_bosses_art.js draw them.
 */
(() => {
  if (typeof MUTANTS === 'undefined') return;
  const TAU = Math.PI * 2;
  const D = BATTLE_DATA;
  const M = (skin, cloth, trim, eye, x) => Object.assign({ skin, cloth, trim, eye }, x);
  const W = 10;

  // ------------------------------------------------------------------ two new kinds of damage
  MUTANTS.TYPES.steel = { name: 'Steel', icon: '🗡', text: 'cuts deep: a beast it hits bleeds for a few seconds', col: '#e8eef8' };
  MUTANTS.TYPES.spirit = { name: 'Spirit', icon: '📜', text: 'a talisman\'s curse: a beast it hits strikes at half speed for a while', col: '#ff5a7a' };
  MUTANTS.RESIST.steel = { EARTH: 0.6, COSMIC: 0.8 };
  MUTANTS.RESIST.spirit = { LIGHT: 0.5, DEITY: 0.6 };

  // A tower's numbers: health first, then the strength of its defender's shots.
  // (Sam, 4 Dec: they took far too long to bring down. Health 7 became 4.4, and a level made harder
  // after calibration toughens a tower only by the square root of what it does to the warriors.)
  D.ROLES.tower = { order: ['hp', 'atk', 'rng', 'spd'], split: [0.62, 0.34, 0.04, 0], points: 1.5, hp: 4.4, multi: 1 };
  D.PATTERNS.siege = { name: 'Siege', tip: 'Bring down a gate tower to open the keep, then the keep. Guard your coins' };

  // ------------------------------------------------------------------ their ways, for the screens
  Object.assign(D.TRAITS, {
    gate: { icon: '⛩', name: 'Gate tower', text: 'Its defender strikes any beast near it, and the ones attacking it first. Warriors march out of it on its own clock until it falls. While both gate towers stand, the keep is barred.' },
    keep: { icon: '🏯', name: 'The keep', text: 'Barred until a gate tower falls. Bring it down to win. Its great drum and great bow defend it, and the Shogunate\'s lords ride out of it.' },
    steady: { icon: '⏱', name: 'Steady', text: 'Strikes like clockwork, about once a second.' },
    flurry: { icon: '⚡', name: 'Flurry', text: 'Four strikes in a blink, then a long pause for breath. Hit it in the pause.' },
    iai: { icon: '🗡', name: 'Iaijutsu', text: 'Waits with its blade sheathed, then draws: one cut every four seconds that lands like five blows, on up to three beasts.' },
    volley: { icon: '🏹', name: 'Volleys', text: 'Looses three arrows one after another, then takes a long while to draw again.' },
    drum: { icon: '🥁', name: 'War drum', text: 'On every beat the warriors and towers round it strike faster, and its beat quickens the longer it lives. Silence it first.' },
    seal: { icon: '📜', name: 'Sealing talismans', text: 'A beast its talismans strike attacks at half speed for a few seconds.' },
    crescendo: { icon: '👹', name: 'Crescendo', text: 'Slow at first, then every blow comes faster than the last. A stun calms it down again.' },
    erratic: { icon: '🦊', name: 'Erratic', text: 'Never strikes on a beat: a blur of blows, then nothing, then another blur. It dodges a quarter of blows.' },
    dive: { icon: '🪶', name: 'Dives', text: 'Swoops out of the sky onto your longest-reaching beast.' },
    sweep: { icon: '🌀', name: 'Naginata sweep', text: 'A slow, wide sweep that strikes every beast in reach. Blows from in front of it are half turned aside.' },
    gun: { icon: '🔫', name: 'Teppō', text: 'One deafening shot every five seconds, from across the field. It stays by its tower.' },
    chain: { icon: '⛓', name: 'Chain-sickle', text: 'Hooks a beast that shoots from afar and drags it into reach.' },
    wisp: { icon: '🔥', name: 'Spirit bites', text: 'Tiny, quick bites, more than two a second.' },
    mend: { icon: '🪷', name: 'Mends towers', text: 'Stays by a tower and rebuilds it while she lives. Bring her down first.' },
  });

  // ------------------------------------------------------------------ the warriors of World 10
  const G = (debut, id, name, size, look, note) => [debut, id, name, 'mutant', Object.assign(look, { plan: 'mutant', size, boss: true, oni: 5 }), note];
  const P = (debut, id, name, role, size, oni, look, note) => [debut, id, name, role, Object.assign(look, { plan: 'mutant', size, oni }), note];
  const T = (debut, id, name, size, oni, look, note) => [debut, id, name, 'tower', Object.assign(look, { plan: 'mutant', size, boss: true, oni, still: true }), note];
  const enemies = [
    T(1, 'gate_tower', 'Gate Tower', 3.3, 4, M('#2a1c24', '#c8282a', '#ffd76a', '#ffb43a', { art: 'yagura', trait: 'gate' }), 'A yagura of black timber and vermilion lacquer on a rock adrift among the stars. A defender keeps watch on top, and warriors march out of its gate.'),
    T(1, 'tenshu_keep', 'The Keep', 4.4, 5, M('#1e1620', '#c8282a', '#ffd76a', '#ffe9a0', { art: 'tenshu', trait: 'keep' }), 'The Shogunate\'s tenshu, five roofs high, gold at every ridge. Its gate is barred while both gate towers stand. Bring it down and the citadel falls.'),
    G(2, 'akagane', 'Lord Akagane, the Crimson Daimyō', 3.9, M('#7ad0c8', '#b01e22', '#ffd76a', '#ff3a3a', { art: 'daimyo' }), 'A four-armed alien lord in crimson lacquer, a golden crescent on his helm and a sword in every hand. His war fan makes every warrior round him strike faster.'),
    G(4, 'raizan', 'Raizan, the Thunder-Drum Oni', 4.2, M('#3a6ad8', '#2a1a10', '#ffe14a', '#ffffff', { art: 'raijin' }), 'A blue oni god with a ring of war drums floating round him. Each beat calls lightning down, and his beat grows faster as he weakens.'),
    G(6, 'kokonoe', 'Lady Kokonoe, the Nine-Tailed Star', 3.8, M('#f4ece0', '#7a1a3a', '#ffb43a', '#ff5ad8', { art: 'kyubi' }), 'A star-fox goddess with nine tails of living fire. She throws foxfire that never falls on a beat, calls her kitsune, and her glamour turns a beast to her side.'),
    G(8, 'kurobane', 'Kurobane, the Tengu King', 4.0, M('#d84a3a', '#14141e', '#ffd76a', '#ffe14a', { art: 'tengu_king' }), 'The crow-winged king of the tengu, his long-nosed mask red as a lacquer bowl. One sweep of his feather fan blows your line back down the field.'),
    G(10, 'shirasaya', 'Shirasaya, the Iron Ronin', 4.1, M('#9aa8b8', '#2a2a34', '#e8eef8', '#7ad8ff', { art: 'iron_ronin' }), 'An alien swordsman in battered iron who never shows his blade until it strikes. Once every few seconds he draws, and the cut crosses half the field.'),
    G(12, 'hone_no_o', 'Hone-no-Ō, the Starved Colossus', 5.0, M('#e8e0c8', '#2a2030', '#7af0c8', '#7af0c8', { art: 'gashadokuro' }), 'A skeleton as tall as the keep, made of the bones of the Shogunate\'s fallen. It crawls on its great hands, grabs, and raises the fallen as wisps.'),
    G(14, 'amatsu', 'Amatsu, the Star Dragon', 4.8, M('#3ab89a', '#1a3a5a', '#ffd76a', '#ffffff', { art: 'star_dragon' }), 'A long dragon of the sky, its scales jade, its whiskers gold, a pearl of starlight in its claw. It floods the field with the river of heaven.'),
    G(16, 'agyo', 'Agyō, the Open-Mouthed King', 4.2, M('#d8483a', '#5a1a10', '#ffd76a', '#ffe14a', { art: 'nio', kind: 'a' }), 'One of the Gate Kings, red and roaring, fists like boulders. If his brother still stands, he rises again.'),
    G(16, 'ungyo', 'Ungyō, the Closed-Mouthed King', 4.2, M('#3a6ad8', '#1a2a5a', '#ffd76a', '#ffe14a', { art: 'nio', kind: 'un' }), 'The other Gate King, blue and silent, hard as temple stone. Bring both kings down together.'),
    G(20, 'hoshikage', 'Hoshikage, the Star Shogun', 5.0, M('#2a2438', '#12101c', '#ffd76a', '#ff3a5a', { art: 'shogun' }), 'The Shogun of the Celestial Shogunate: six arms, armour of night lacquer and gold, a crest like an eclipse. He fights three ways as he weakens. This is the last battle there is.'),
    P(1, 'ashigaru', 'Star Ashigaru', 'grunt', 1.0, 1, M('#7ac8d8', '#b01e22', '#ffd76a', '#ffe14a', { art: 'ashigaru', trait: 'steady' }), 'A foot soldier of the Shogunate: four eyes under a lacquered hat, a long spear, and a blow like clockwork.'),
    P(1, 'hitodama', 'Spirit Wisp', 'swarm', 0.8, 1, M('#7af0ff', '#2a5a8a', '#ffffff', '#ffffff', { art: 'wisp', trait: 'wisp' }), 'A ghost-flame with teeth. They drift out of the keep in clusters and nip many times a second.'),
    P(3, 'kunai_shade', 'Void Shinobi', 'runner', 0.95, 2, M('#5a4a7a', '#14121c', '#ff3a5a', '#ff3a5a', { art: 'shinobi', trait: 'flurry' }), 'A three-eyed alien in black, quick as a shadow. Four strikes in a blink, then a pause for breath.'),
    P(2, 'yumi_archer', 'Yumi Archer', 'ranged', 1.05, 2, M('#8ad8b8', '#1e3a5a', '#ffd76a', '#ffe14a', { art: 'yumi', trait: 'volley' }), 'An archer with a bow taller than itself. It looses three arrows one after another, then draws again slowly.'),
    P(4, 'taiko_drummer', 'Taiko Drummer', 'caster', 1.25, 3, M('#d87a4a', '#6a1a1a', '#ffd76a', '#ffe14a', { art: 'taiko', trait: 'drum' }), 'A big-bellied alien with a war drum on its back. Its beat makes every warrior and tower round it strike faster, and it beats faster the longer it lives.'),
    P(5, 'star_ronin', 'Star Ronin', 'brute', 1.35, 3, M('#b8a8d8', '#3a2a4a', '#e8eef8', '#c8a0ff', { art: 'ronin', trait: 'iai' }), 'A masterless alien swordsman in a straw hat and a torn kimono. It waits with its blade sheathed and draws once every four seconds, a cut like five blows.'),
    P(6, 'kitsune', 'Kitsune Trickster', 'runner', 0.95, 2, M('#f4ece0', '#7a1a3a', '#ffb43a', '#ff5ad8', { art: 'kitsune', trait: 'erratic' }), 'A fox-masked alien trailing tails of foxfire. It never strikes on a beat, and a quarter of blows find nothing there.'),
    P(7, 'kanabo_oni', 'Kanabō Oni', 'brute', 1.7, 4, M('#d8483a', '#3a2a1a', '#e8e0c8', '#ffe14a', { art: 'oni', trait: 'crescendo' }), 'A horned alien oni twice your size, with an iron club. Its first blow is slow; every one after comes faster, until a stun calms it.'),
    P(8, 'tengu', 'Tengu Diver', 'runner', 1.05, 3, M('#3a3a4a', '#14141e', '#d84a3a', '#ffe14a', { art: 'tengu', trait: 'dive' }), 'A crow-winged warrior in a long-nosed mask. It swoops out of the sky onto whichever beast shoots from furthest away.'),
    P(9, 'onmyoji', 'Onmyōji Sealer', 'caster', 1.0, 3, M('#e8e0f8', '#f4f0e8', '#c8282a', '#c8a0ff', { art: 'onmyoji', trait: 'seal' }), 'A priest of the stars with a tall black hat and a fan of paper talismans. A beast its talismans strike attacks at half speed for a while.'),
    P(9, 'kusarigama', 'Kusarigama Reaper', 'grunt', 1.05, 3, M('#8a9aaa', '#2a2a3a', '#c8c8d0', '#ff7a3a', { art: 'kusari', trait: 'chain' }), 'A masked alien with a sickle on a long chain. It hooks the beasts that shoot from afar and drags them into reach.'),
    P(10, 'sohei', 'Sōhei Monk', 'tank', 1.35, 3, M('#c8b8a0', '#f4f0e8', '#3a3a4a', '#ff7a3a', { art: 'sohei', trait: 'sweep' }), 'A hooded warrior monk with a naginata. Its slow sweep strikes every beast in reach, and blows from in front of it half glance off.'),
    P(11, 'miko', 'Shrine Mender', 'caster', 1.0, 2, M('#f4ece0', '#c8282a', '#ffd76a', '#ff9ad8', { art: 'miko', trait: 'mend' }), 'A shrine maiden of the stars with a bell staff. She stays by a tower and rebuilds it while she lives.'),
    P(13, 'teppo', 'Teppō Gunner', 'ranged', 1.05, 4, M('#7ab8c8', '#3a2a1a', '#ffd76a', '#ff5a3a', { art: 'teppo', trait: 'gun' }), 'An alien gunner with a long matchlock that fires starlight. One deafening shot every five seconds; it stays by its tower.'),
  ];

  // ------------------------------------------------------------------ how fast each strikes
  /**
   * A warrior's rhythm: for each blow, how hard it lands (times its usual blow) and how long until the
   * next. `heavy` makes it a heavy blow (five times) as well. Crescendo and erratic are worked out as
   * they fight. Each averages about one ordinary blow a second, the ronin and gunner a little more.
   */
  const RHYTHM = {
    ashigaru: [[1, 1]],
    hitodama: [[0.35, 0.42]],
    kunai_shade: [[0.6, 0.15], [0.6, 0.15], [0.6, 0.15], [0.6, 0.15], [0.6, 2.3]],
    yumi_archer: [[0.75, 0.22], [0.75, 0.22], [0.75, 3.0]],
    taiko_drummer: [[0.6, 1.5]],
    star_ronin: [[0.9, 4.2, true]],
    kitsune: 'erratic',
    kanabo_oni: 'crescendo',
    tengu: [[0.8, 0.8]],
    onmyoji: [[1.1, 2.0]],
    kusarigama: [[0.9, 1.1]],
    sohei: [[1.6, 2.6]],
    miko: [[0.5, 1.6]],
    teppo: [[3.6, 5.0]],
  };
  /** Words for the Foe Wiki: each one's rhythm. */
  const RHYTHM_WORD = {
    ashigaru: 'One blow a second, steady.', hitodama: 'More than two bites a second.', kunai_shade: 'Four strikes in about half a second, then two seconds\' rest.',
    yumi_archer: 'Three arrows in half a second, then three seconds to draw.', taiko_drummer: 'A drum beat every second and a half at first, faster and faster.',
    star_ronin: 'One cut every four seconds, as hard as five blows.', kitsune: 'Anywhere from ten blows a second to one every two seconds.',
    kanabo_oni: 'First blow after two and a half seconds; each faster, down to two a second.', tengu: 'A blow every 0.8 seconds, and a dive every seven.',
    onmyoji: 'A talisman every two seconds.', kusarigama: 'A blow a second, and a chain every six.', sohei: 'A sweep every 2.6 seconds.',
    miko: 'A light tap every 1.6 seconds; she would rather mend.', teppo: 'One shot every five seconds.',
  };

  // ------------------------------------------------------------------ the defenders on the towers
  /**
   * Each fires at whatever beast is attacking its tower, else the nearest in range (the gunner the
   * toughest). Damage is the tower's blow times `dmg`; `every` in seconds (a drum beat near makes it
   * a third quicker). `aim`: it takes aim for that long first, a red line on the target.
   */
  const DEF = {
    archer: { name: 'Archer', range: 560, every: 0.55, dmg: 0.42, shot: 'arrow', fly: 1500, n: 1 },
    priest: { name: 'Onmyōji', range: 520, every: 1.9, dmg: 0.6, shot: 'talisman', fly: 820, n: 2, type: 'spirit' },
    gunner: { name: 'Teppō gunner', range: 860, every: 4.4, dmg: 2.6, shot: 'bullet', fly: 2800, n: 1, aim: 1.0, pick: 'toughest' },
    guard: { name: 'Samurai guard', range: 150, every: 0.85, dmg: 0.75, shot: 'slash', n: 3, type: 'steel' },
    drum: { name: 'Great drum', range: 300, every: 7, dmg: 1.1, shot: 'wave', knock: 130 },
    bow: { name: 'Great bow', range: 700, every: 2.3, dmg: 1.4, shot: 'arrow', fly: 1700, n: 1, heavy: true },
  };
  // (The keep stands at 400, behind the gate towers as a castle's keep would, and is drawn at four
  // fifths of its size: at 250 and full size its upper roofs stood off the top of the field.)
  const TOWER_AT = { L: { x: 215, y: 640, r: 92 }, R: { x: 785, y: 640, r: 92 }, K: { x: 500, y: 400, r: 122, drawK: 0.8 } };
  /** Where a tower's warriors come out: below its gate. */
  const gateOf = (u) => ({ x: u.x, y: u.y + u.r + (u.tower === 'K' ? 34 : 30) });
  const live = (o) => o && o.state !== 'dying' && o.hp > 0;
  /** When the war horns sound (seconds). */
  const HORNS = 210;
  const isTower = (o) => !!o.tower;

  // ------------------------------------------------------------------ the bosses' ways of fighting
  const bosses = {
    akagane: {
      top: 470, r: 112, speed: 62, reach: 110, hp: 1.2, atk: 1.05, multi: 2, area: 0.4, type: 'steel', weak: { WATER: 1.5, VOID: 1.3 }, resist: { FIRE: 0.5, EARTH: 0.6 },
      moves: [
        { kind: 'fourcut', every: 7, first: 4, wind: 0.9, r: 150, gap: 0.2, dmg: 2.2, name: 'Four-sword cut' },
        { kind: 'warfan', every: 13, first: 8, wind: 0.8, r: 700, dur: 6, buff: 1.25, name: 'War fan' },
        { kind: 'swarm', every: 15, first: 11, wind: 0.8, count: [2, 3, 3], peon: 'ashigaru', mul: 0.5, name: 'Retainers' },
        { kind: 'charge', every: 14, first: 16, wind: 1.1, len: 700, dmg: 3, knock: 140, type: 'steel', phase: 1, name: 'Banner charge' },
      ],
      phases: [{ at: 0.66, text: 'Akagane draws his second pair of swords!', haste: 0.85 }, { at: 0.33, text: 'Akagane calls his warrior monks!', spawn: [['sohei', 2]], haste: 0.8 }],
      notes: 'His four swords cut all round him: keep your beasts spread. His war fan makes every warrior near him strike faster, and the towers\' defenders too.',
    },
    raizan: {
      top: 500, r: 120, speed: 50, reach: 240, ranged: true, hp: 1.25, atk: 1.0, multi: 2, area: 0.4, type: 'shock', weak: { EARTH: 1.6, VOID: 1.2 }, resist: { WIND: 0.4, LIGHT: 0.6 },
      moves: [
        { kind: 'thunderdrum', every: 9, first: 3, wind: 0.9, count: [5, 6, 8], gap: 0.55, r: 95, dmg: 2.2, name: 'Thunder beat' },
        { kind: 'slam', every: 10, first: 7, wind: 1.0, r: 210, dmg: 2.6, type: 'shock', knock: 120, name: 'Drum slam' },
        { kind: 'featherstorm', every: 13, first: 11, wind: 1.0, r: 230, dur: 3, dps: 0.9, type: 'shock', look: 'roll', name: 'Drum roll' },
      ],
      phases: [{ at: 0.66, text: 'Raizan\'s beat quickens!', haste: 0.8 }, { at: 0.33, text: 'Raizan beats a storm!', haste: 0.75, spawn: [['taiko_drummer', 1]] }],
      notes: 'His beat calls lightning on your beasts one by one, and every phase the beat comes faster: keep moving. Earth beasts ground him.',
    },
    kokonoe: {
      top: 480, r: 112, speed: 70, reach: 260, ranged: true, hp: 1.15, atk: 1.0, multi: 1, area: 0.3, type: 'fire', weak: { VOID: 1.5, WATER: 1.3 }, resist: { FIRE: 0.4, LIGHT: 0.6 },
      moves: [
        { kind: 'foxfire', every: 7, first: 3, wind: 0.8, count: [5, 6, 8], r: 80, spread: 1.2, dmg: 1.7, name: 'Foxfire' },
        { kind: 'swarm', every: 13, first: 9, wind: 0.8, count: [2, 2, 3], peon: 'kitsune', mul: 0.5, name: 'Kitsune' },
        { kind: 'tailsweep', every: 9, first: 6, wind: 0.8, r: 250, dmg: 2.6, knock: 120, name: 'Nine tails' },
        { kind: 'mindcontrol', every: 15, first: 14, wind: 2.2, count: [1, 1, 2], range: 1100, dur: 5, phase: 1, name: 'Glamour' },
      ],
      phases: [{ at: 0.66, text: 'Kokonoe\'s tails blaze!', haste: 0.85 }, { at: 0.33, text: 'Kokonoe bewitches the field!', haste: 0.75, spawn: [['kitsune', 2]] }],
      notes: 'Her foxfire falls at no rhythm at all. In her second form she turns your strongest beast to her side for five seconds: stun her as she reaches, or Ward it.',
    },
    kurobane: {
      top: 470, r: 115, speed: 80, reach: 120, hp: 1.15, atk: 1.05, multi: 2, area: 0.4, type: 'steel', weak: { EARTH: 1.5, LIGHT: 1.3 }, resist: { WIND: 0.4, VOID: 0.7 },
      moves: [
        { kind: 'gale', every: 9, first: 4, wind: 1.0, r: 520, spread: 0.6, dmg: 1.4, knock: 280, name: 'Feather fan' },
        { kind: 'leap', every: 11, first: 8, wind: 1.0, r: 150, range: 900, dmg: 3, knock: 100, type: 'steel', name: 'Dive' },
        { kind: 'featherstorm', every: 12, first: 6, wind: 0.9, r: 200, dur: 3.5, dps: 1.0, type: 'steel', look: 'feathers', name: 'Feather storm' },
        { kind: 'swarm', every: 16, first: 14, wind: 0.8, count: [2, 2, 3], peon: 'tengu', mul: 0.5, phase: 1, name: 'Tengu' },
      ],
      phases: [{ at: 0.66, text: 'Kurobane takes to the sky!', haste: 0.85 }, { at: 0.33, text: 'The tengu king\'s fury!', haste: 0.75, speed: 1.2 }],
      notes: 'His feather fan blows your line back down the field, away from the towers. He dives on clusters: keep your beasts loose.',
    },
    shirasaya: {
      top: 470, r: 110, speed: 55, reach: 130, hp: 1.3, atk: 1.15, multi: 2, area: 0.3, type: 'steel', weak: { FIRE: 1.4, VOID: 1.3 }, resist: { EARTH: 0.5, WIND: 0.6 },
      moves: [
        { kind: 'iai', every: 8, first: 4, wind: 1.8, len: 1100, w: 80, dmg: 6, name: 'Iai: the drawing cut' },
        { kind: 'stance', every: 12, first: 9, wind: 0.5, dur: 3.5, name: 'Mirror stance' },
        { kind: 'fourcut', every: 9, first: 7, wind: 0.7, r: 140, gap: 0.16, dmg: 1.8, name: 'Thousand cuts' },
        { kind: 'iai', every: 8, first: 2, wind: 1.4, len: 1100, w: 80, dmg: 5, phase: 2, name: 'Second draw' },
      ],
      phases: [{ at: 0.66, text: 'Shirasaya\'s blade grows hungry!', haste: 0.85 }, { at: 0.33, text: 'Shirasaya draws twice!', haste: 0.8 }],
      notes: 'He draws once every few seconds and the cut crosses half the field: step out of the line. In his mirror stance a blow up close is turned back on whoever struck it, but shots still land.',
    },
    hone_no_o: {
      top: 520, r: 140, speed: 38, reach: 140, hp: 1.6, atk: 1.1, multi: 3, area: 0.5, type: 'crush', weak: { LIGHT: 1.7, DEITY: 1.3 }, resist: { VOID: 0.3, EARTH: 0.6 },
      moves: [
        { kind: 'grab', every: 10, first: 4, wind: 1.0, count: [1, 1, 2], range: 300, r: 70, dmg: 3.2, type: 'crush', look: 'bone', name: 'Bone grip' },
        { kind: 'arrowrain', every: 11, first: 7, wind: 1.0, count: [5, 7, 9], r: 85, gap: 0.14, dmg: 1.8, type: 'crush', look: 'bone', name: 'Bone rain' },
        { kind: 'slam', every: 9, first: 10, wind: 1.1, r: 240, dmg: 2.8, type: 'crush', knock: 140, name: 'Hand slam' },
        { kind: 'raise', every: 14, first: 12, wind: 1.2, count: [2, 3, 4], peon: 'hitodama', mul: 0.5, phase: 1, name: 'Raise the fallen' },
      ],
      phases: [{ at: 0.66, text: 'Hone-no-Ō hungers!', haste: 0.85 }, { at: 0.33, text: 'The colossus calls its dead!', haste: 0.75, spawn: [['hitodama', 4]] }],
      notes: 'It grips your beasts in its bony hands and raises the fallen as wisps. Light beasts burn it clean.',
    },
    amatsu: {
      top: 480, r: 135, speed: 55, reach: 250, ranged: true, hp: 1.45, atk: 1.1, multi: 2, area: 0.5, type: 'frost', weak: { EARTH: 1.5, VOID: 1.3 }, resist: { WATER: 0.3, WIND: 0.6 },
      moves: [
        { kind: 'flood', every: 11, first: 5, wind: 1.3, h: 120, gapW: 240, dmg: 2.2, knock: 160, name: 'River of heaven' },
        { kind: 'foxfire', every: 8, first: 3, wind: 0.8, count: [4, 5, 7], r: 90, spread: 0.8, dmg: 1.8, type: 'frost', look: 'pearl', name: 'Pearl lights' },
        { kind: 'tailsweep', every: 10, first: 9, wind: 0.8, r: 280, dmg: 2.6, knock: 150, type: 'frost', name: 'Coil' },
        { kind: 'gale', every: 12, first: 12, wind: 1.0, r: 560, spread: 0.7, dmg: 1.5, knock: 260, type: 'frost', phase: 1, name: 'Sky wind' },
      ],
      phases: [{ at: 0.66, text: 'Amatsu stirs the river of heaven!', haste: 0.85 }, { at: 0.33, text: 'The star dragon roars!', haste: 0.75 }],
      notes: 'Its flood runs right across the field with one gap in it: get your beasts into the gap. Earth beasts break its scales.',
    },
    agyo: {
      top: 470, r: 115, speed: 62, reach: 100, hp: 0.78, atk: 1.05, multi: 2, area: 0.4, type: 'crush', weak: { WATER: 1.5 }, resist: { FIRE: 0.4 }, twin: 'ungyo',
      moves: [
        { kind: 'roar', every: 11, first: 5, wind: 1.0, r: 260, stun: 1.2, name: 'The open mouth' },
        { kind: 'fourcut', every: 6, first: 3, wind: 0.6, r: 130, gap: 0.12, dmg: 1.6, look: 'fists', name: 'Hundred fists' },
        { kind: 'leap', every: 12, first: 9, wind: 1.0, r: 160, range: 800, dmg: 2.8, knock: 120, type: 'crush', name: 'Temple leap' },
      ],
      phases: [{ at: 0.5, text: 'Agyō roars louder!', haste: 0.8 }],
      notes: 'Bring both Gate Kings down within six seconds of each other, or the fallen one rises.',
    },
    ungyo: {
      top: 470, r: 115, speed: 52, reach: 110, hp: 0.82, atk: 1.0, multi: 2, area: 0.5, type: 'crush', weak: { FIRE: 1.5 }, resist: { WATER: 0.4, EARTH: 0.6 }, twin: 'agyo',
      moves: [
        { kind: 'harden', every: 13, first: 6, wind: 0.6, dur: 4, name: 'Temple stone' },
        { kind: 'slam', every: 8, first: 4, wind: 1.1, r: 230, dmg: 2.8, type: 'crush', knock: 140, name: 'Closed fist' },
        { kind: 'warfan', every: 14, first: 10, wind: 0.8, r: 600, dur: 5, buff: 1.2, name: 'Silent command' },
      ],
      phases: [{ at: 0.5, text: 'Ungyō sets like stone!', haste: 0.8 }],
      notes: 'In his temple stone he takes a third of every blow: hit his brother then. Bring both down within six seconds of each other.',
    },
    hoshikage: {
      top: 540, r: 150, speed: 45, reach: 260, ranged: true, hp: 2.5, atk: 1.25, multi: 3, area: 0.5, type: 'steel', weak: { DEITY: 1.4, LIGHT: 1.3 }, resist: { VOID: 0.4, COSMIC: 0.6, WIND: 0.6 }, enrage: 240,
      moves: [
        { kind: 'fourcut', every: 7, first: 3, wind: 0.9, r: 170, gap: 0.18, dmg: 2.4, upto: 0, name: 'Six-sword cut' },
        { kind: 'iai', every: 10, first: 7, wind: 1.6, len: 1200, w: 90, dmg: 6, upto: 0, name: 'Shogun\'s draw' },
        { kind: 'warfan', every: 14, first: 10, wind: 0.8, r: 900, dur: 6, buff: 1.3, name: 'Command of the stars' },
        { kind: 'arrowrain', every: 9, first: 2, wind: 1.0, count: [0, 8, 10, 12], r: 80, gap: 0.1, dmg: 1.8, type: 'steel', phase: 1, name: 'Thousand arrows' },
        { kind: 'thunderdrum', every: 11, first: 6, wind: 0.9, count: [0, 6, 7, 8], gap: 0.45, r: 95, dmg: 2.2, phase: 1, name: 'Storm beat' },
        { kind: 'swarm', every: 15, first: 9, wind: 0.8, count: [0, 3, 3, 4], peon: 'star_ronin', mul: 0.45, phase: 1, upto: 1, name: 'Ronin of the stars' },
        { kind: 'starfall', every: 12, first: 3, wind: 1.6, count: [0, 0, 6, 8], r: 120, dmg: 3, phase: 2, name: 'Eclipse', aim: 'mixed', range: 1200, gap: 0.2, type: 'void', pileSec: 0.6 },
        { kind: 'fourcut', every: 5, first: 5, wind: 0.6, r: 190, gap: 0.12, dmg: 2.4, phase: 2, name: 'Six-sword storm' },
      ],
      phases: [{ at: 0.66, text: 'The Shogun takes up his bow!', spawn: [['onmyoji', 2]], haste: 0.85 }, { at: 0.33, text: 'Hoshikage eclipses the stars!', spawn: [['taiko_drummer', 2]], haste: 0.7 }],
      notes: 'Three forms as he weakens: six swords and a drawing cut, then a thousand arrows and a storm beat, then the eclipse and his blades faster than ever.',
    },
  };

  // ------------------------------------------------------------------ the bosses' new moves
  /** A ring that lands on its own (mutants.js step deals its damage then). */
  const strike = (K, b, u, x, y, r, at, dmg, type, extra = {}) => K.zone(b, { shape: 'ring', x: K.clampX(x, 40), y: Math.max(160, Math.min(K.AH - 80, y)), r, at, owner: u.uid, type, small: r < 120, onLand: { dmg, type, pileSec: extra.pileSec != null ? extra.pileSec : 0.6, move: extra.move || 'w10' }, look: extra.look || null });
  const MOVES = {
    // Four (or six) cuts all round it, one after another.
    fourcut: {
      begin(K, b, u, m, i, c, cnt, all) {
        if (!K.within(all, u.x, u.y, (m.r || 150) * 1.8).length) { u.moveAt[i] = b.time + 0.8; return false; }
        const n = u.kind === 'hoshikage' ? 6 : 4, a0 = (u.facing || Math.PI / 2) - Math.PI / 4;
        for (let k = 0; k < n; k++) { const a = a0 + (k * TAU) / n; c.zones.push(strike(K, b, u, u.x + Math.cos(a) * u.r * 0.75, u.y + Math.sin(a) * u.r * 0.75, m.r || 150, c.at + k * (m.gap || 0.2), u.light * m.dmg, u.dmgType || 'steel', { look: m.look || 'cut' })); }
        c.hold = n * (m.gap || 0.2) + 0.2;
        return true;
      },
      land(K, b, u, c) {},
    },
    // The drum: lightning on one beast a beat, the beat faster in every phase.
    thunderdrum: {
      begin(K, b, u, m, i, c, cnt, all) {
        if (!all.length || !cnt) { u.moveAt[i] = b.time + 1; return false; }
        const gap = (m.gap || 0.55) * Math.pow(0.8, u.phase || 0);
        for (let k = 0; k < cnt; k++) {
          const o = all[(k * 7 + Math.floor(b.time * 3)) % all.length];
          c.zones.push(strike(K, b, u, o.x + ((k * 37) % 50) - 25, o.y, m.r || 95, c.at + k * gap, u.light * m.dmg, 'shock', { look: 'bolt' }));
        }
        c.hold = cnt * gap + 0.2; c.beat = gap;
        return true;
      },
      land(K, b, u, c) { b.events.push({ type: 'mutant', kind: 'text', unit: u, text: '🥁 Don! Don! Don!', col: '#ffe14a' }); },
    },
    // Foxfire, pearls: orbs falling on beasts at no rhythm at all.
    foxfire: {
      begin(K, b, u, m, i, c, cnt, all) {
        const near = all.filter((o) => Math.hypot(o.x - u.x, o.y - u.y) < 1200);
        if (!near.length) { u.moveAt[i] = b.time + 1; return false; }
        let t = c.at;
        for (let k = 0; k < cnt; k++) {
          const o = near[Math.floor(b.rng() * near.length)];
          t += 0.08 + b.rng() * b.rng() * (m.spread || 1);
          c.zones.push(strike(K, b, u, o.x + (b.rng() - 0.5) * 60, o.y + (b.rng() - 0.5) * 60, m.r || 80, t, u.light * m.dmg, m.type || 'fire', { look: m.look || 'foxfire' }));
        }
        c.hold = t - c.at + 0.2;
        return true;
      },
      land(K, b, u, c) {},
    },
    // Arrows, bones: rings over your beasts, quickly one after another.
    arrowrain: {
      begin(K, b, u, m, i, c, cnt, all) {
        if (!all.length || !cnt) { u.moveAt[i] = b.time + 1; return false; }
        for (let k = 0; k < cnt; k++) { const o = all[(k * 5 + Math.floor(b.time * 7)) % all.length]; c.zones.push(strike(K, b, u, o.x + ((k * 53) % 90) - 45, o.y + ((k * 29) % 60) - 30, m.r || 80, c.at + k * (m.gap || 0.12), u.light * m.dmg, m.type || 'steel', { look: m.look || 'arrows' })); }
        c.hold = cnt * (m.gap || 0.12) + 0.2;
        return true;
      },
      land(K, b, u, c) {},
    },
    // A storm of feathers (or a drum roll): many small blows, many times a second, on a patch of ground.
    featherstorm: {
      begin(K, b, u, m, i, c, cnt, all) {
        const p = K.cluster(b, u, (m.r || 200) * 0.8, 1100);
        if (!p) { u.moveAt[i] = b.time + 1; return false; }
        c.zone = K.zone(b, { shape: 'ring', x: p.x, y: p.y, r: m.r || 200, at: c.at, owner: u.uid, type: m.type || 'steel', look: m.look || 'feathers' });
        return true;
      },
      land(K, b, u, c) {
        const z = c.zone, m = c.move;
        Object.assign(z, { linger: true, until: b.time + (m.dur || 3), kind: 'w10storm', dps: u.light * (m.dps || 1), mtype: m.type || 'steel', tickAt: b.time });
        c.hold = 0.3;
      },
    },
    // A fan's gust: everything in a cone in front blown back down the field.
    gale: {
      begin(K, b, u, m, i, c, cnt, all) {
        const t = K.cluster(b, u, 160, m.r || 520);
        if (!t) { u.moveAt[i] = b.time + 1; return false; }
        c.a = Math.atan2(t.y - u.y, t.x - u.x);
        c.zone = K.zone(b, { shape: 'cone', x: u.x, y: u.y, r: m.r || 520, a: c.a, spread: m.spread || 0.6, at: c.at, owner: u.uid, type: m.type || 'steel' });
        return true;
      },
      land(K, b, u, c) {
        const m = c.move, z = c.zone;
        for (const o of K.beasts(b)) {
          const d = Math.hypot(o.x - u.x, o.y - u.y);
          if (d - o.r > (m.r || 520) || K.angDiff(Math.atan2(o.y - u.y, o.x - u.x), c.a) > (m.spread || 0.6) + o.r / Math.max(80, d)) continue;
          b.hurt(o, u.light * m.dmg, u, true, m.type || 'steel');
          if (!(o.passives && o.passives.unshakeable) && !o.giant) { const k = m.knock || 260; o.y = Math.min(K.AH - 120, o.y + k * 0.9); o.x = K.clampX(o.x + Math.cos(c.a) * k * 0.3, o.r + 6); o.stunUntil = Math.max(o.stunUntil, b.time + 0.5); }
        }
        z.dead = true;
        b.events.push({ type: 'mutant', kind: 'w10gale', unit: u, a: c.a, r: m.r || 520, spread: m.spread || 0.6, col: m.type === 'frost' ? '#bfe8ff' : '#f4f0e8' });
        c.hold = 0.4;
      },
    },
    // Iai: a line cut through the strongest beast, all the way down the field.
    iai: {
      begin(K, b, u, m, i, c, cnt, all) {
        const t = [...all].sort((a, b2) => b2.maxHp * b2.light - a.maxHp * a.light)[0];
        if (!t) { u.moveAt[i] = b.time + 1; return false; }
        c.target = t;
        c.zone = K.zone(b, { shape: 'line', x: u.x, y: u.y, a: Math.atan2(t.y - u.y, t.x - u.x), len: m.len || 1100, w: m.w || 80, at: c.at, owner: u.uid, type: 'steel', icon: '🗡' });
        return true;
      },
      wind(K, b, u, dt, c) { const t = c.target; if (live(t) && c.at - b.time > 0.45) { c.zone.x = u.x; c.zone.y = u.y; c.zone.a = Math.atan2(t.y - u.y, t.x - u.x); } },
      land(K, b, u, c) {
        const m = c.move, z = c.zone;
        const hit = K.beasts(b).filter((o) => K.inLine(o, z.x, z.y, z.a, z.len, z.w / 2 + o.r * 0.6));
        for (const o of hit) b.hurt(o, u.light * m.dmg, u, true, 'steel');
        if (K.inLine({ x: K.YOUR_PILE.x, y: K.YOUR_PILE.y }, z.x, z.y, z.a, z.len, z.w / 2 + K.PILE_R * 0.6)) K.takePile(b, 2, u);
        z.dead = true;
        b.events.push({ type: 'mutant', kind: 'beam', unit: { x: z.x, y: z.y, r: 0 }, a: z.a, len: z.len, w: 14, mtype: 'steel' });
        b.events.push({ type: 'mutant', kind: 'w10iai', unit: u, a: z.a, len: z.len });
        c.hold = 0.5;
      },
    },
    // A war fan: every warrior and tower near strikes faster, and harder, for a while.
    warfan: {
      begin(K, b, u, m, i) {
        if (!K.foesAlive(b).some((o) => o !== u && Math.hypot(o.x - u.x, o.y - u.y) < (m.r || 700))) { u.moveAt[i] = b.time + 2; return false; }
        return true;
      },
      land(K, b, u, c) {
        const m = c.move, now = b.time;
        for (const o of K.foesAlive(b)) if (o !== u && Math.hypot(o.x - u.x, o.y - u.y) < (m.r || 700)) { o.hasteUntil = Math.max(o.hasteUntil || 0, now + (m.dur || 6)); o.buffUntil = now + (m.dur || 6); o.buff = m.buff || 1.25; }
        b.events.push({ type: 'mutant', kind: 'text', unit: u, text: `${m.icon || '🪭'} ${m.name || 'War fan'}: strike faster!`, col: '#ffd76a' });
        b.events.push({ type: 'mutant', kind: 'command', unit: u, r: m.r || 700 });
        c.hold = 0.4;
      },
    },
    // A stance: blows up close are turned back on whoever struck them; shots still land.
    stance: {
      begin(K, b, u, m, i, c, cnt, all) { if (!K.within(all, u.x, u.y, 400).length) { u.moveAt[i] = b.time + 1; return false; } return true; },
      land(K, b, u, c) { u.stanceUntil = b.time + (c.move.dur || 3.5); b.events.push({ type: 'mutant', kind: 'text', unit: u, text: c.move.say || '🪞 Mirror stance!', col: '#e8eef8' }); c.hold = 0.3; },
    },
    // A tail (or coil) swept all the way round it.
    tailsweep: {
      begin(K, b, u, m, i, c, cnt, all) {
        if (!K.within(all, u.x, u.y, (m.r || 250) + 20).length) { u.moveAt[i] = b.time + 1; return false; }
        c.zone = K.zone(b, { shape: 'ring', x: u.x, y: u.y, r: m.r || 250, at: c.at, owner: u.uid, type: m.type || 'fire', follow: true });
        return true;
      },
      land(K, b, u, c) {
        const m = c.move;
        K.blast(b, u, K.within(K.beasts(b), u.x, u.y, m.r || 250), u.light * m.dmg, m.type || 'fire', { knock: m.knock || 120 });
        K.pileHit(b, u.x, u.y, m.r || 250, 1.5, u);
        c.zone.dead = true;
        b.events.push({ type: 'mutant', kind: 'w10sweep', unit: u, r: m.r || 250, col: m.type === 'frost' ? '#7af0d8' : '#ffb43a' });
        c.hold = 0.4;
      },
    },
    // The river of heaven: a band right across the field below it, with one gap.
    flood: {
      begin(K, b, u, m, i, c, cnt, all) {
        if (!all.length) { u.moveAt[i] = b.time + 1; return false; }
        const y = Math.min(K.AH - 300, u.y + u.r + 260);
        const gap = 140 + b.rng() * 720;
        c.zone = K.zone(b, { shape: 'band', x: 0, y, h: m.h || 120, gap, gapW: m.gapW || 240, at: c.at, owner: u.uid, type: m.type || 'frost' });
        return true;
      },
      land(K, b, u, c) {
        const m = c.move, z = c.zone;
        for (const o of K.beasts(b)) {
          if (o.y < z.y - o.r * 0.5 || o.y > z.y + z.h + o.r * 0.5 || Math.abs(o.x - z.gap) < z.gapW / 2) continue;
          b.hurt(o, u.light * m.dmg, u, true, m.type || 'frost');
          if (!(o.passives && o.passives.unshakeable) && !o.giant) { o.y = Math.min(K.AH - 120, o.y + (m.knock || 160)); o.stunUntil = Math.max(o.stunUntil, b.time + 0.4); }
        }
        z.dead = true;
        b.events.push({ type: 'mutant', kind: 'w10flood', unit: u, y: z.y, h: z.h, gap: z.gap, gapW: z.gapW, mtype: m.type || 'frost' });
        c.hold = 0.4;
      },
    },
  };

  // (Hoshikage's Eclipse: World 8's meteor shower, falling as stars. Before, no move had this name and it never fell.)
  MOVES.starfall = MUTANTS.EXT.meteor;

  // ------------------------------------------------------------------ the siege rules, World 10's and World 11's
  /**
   * A siege world from its parts (wc): W, enemies, bosses, levels, moves, short; rhythm and rhythmWord
   * (how fast each warrior strikes); def (its defenders), gateDef and keepDefs (who stands on the gate
   * halls and the keep); gateId and keepId (the enemies that are its halls); hornFoe (what the keep sends
   * once the war horns sound); orderPool and orderWait (its war council); plain (warriors kept to one
   * size); words (what the screen says); ambience; maxEnemies; shot (a defender's shot has landed); and
   * traits, its warriors' own ways, as hooks: spawn, pre (every step), act (free to act), modifyFoe (a
   * beast's blow on one), modifyBeast (one's blow on a beast), field (once a step), death, pose, links.
   * World 10's warriors came first and their ways are written in here; World 11 brings its own as hooks.
   */
  function siegeWorld(wc) {
    const W = wc.W, RHYTHM = wc.rhythm || {}, DEF = wc.def, ORDER_POOL = wc.orderPool, ORDER_WAIT = wc.orderWait, T = wc.traits || {}, WD = wc.words, plain = wc.plain || [];
    Object.assign(SIEGE.DEF, DEF); Object.assign(SIEGE.RHYTHM, RHYTHM); Object.assign(SIEGE.RHYTHM_WORD, wc.rhythmWord || {});
    SIEGE.BY[W] = { def: DEF, gateDef: wc.gateDef, keepDefs: wc.keepDefs, words: WD };

    // ------------------------------------------------------------------ setting one up
    function spawn(K, b, u, s) {
      const e = D.ENEMIES[u.kind];
      if (!e || e.world !== W) return;
      u.w10 = true;
      const now = b.time;
      if (s && s.tower) { setupTower(K, b, u, s.tower); return; }
      // (The warriors drawn two fifths bigger than their footprint; Sam, 4 Dec: "the enemies still seem small".)
      if (!e.look.boss) u.drawK = (u.drawK || 1) * 1.4;
      // Every warrior a size of its own (Sam, 4 Dec: "they should vary in size with some big ones"): most a
      // little bigger or smaller than the next, about one in five a great one, one in fourteen a huge one.
      // Wisps and menders stay as they are.
      let size = s && s.big ? 'big' : null;
      if (!size && !e.look.boss && !plain.includes(u.trait)) { const roll = b.rng(); size = roll < 0.07 ? 'huge' : roll < 0.27 ? 'big' : null; if (!size) { const k = 0.88 + b.rng() * 0.24; u.drawK *= k; } }
      // A great one: bigger, tougher, a harder blow, a little slower. A huge one more so.
      if (size === 'big') { u.big = true; u.r = Math.min(110, u.r * 1.25); u.drawK = (u.drawK || 1) * 1.32; u.maxHp *= 1.9; u.hp = u.maxHp; u.light *= 1.25; u.baseSpeed *= 0.85; }
      if (size === 'huge') { u.big = true; u.huge = true; u.r = Math.min(125, u.r * 1.5); u.drawK = (u.drawK || 1) * 1.75; u.maxHp *= 3.2; u.hp = u.maxHp; u.light *= 1.5; u.baseSpeed *= 0.72; }
      u.from = s && s.from;
      const rh = RHYTHM[u.kind];
      if (rh) { u.rhythm = rh; u.rhyI = 0; u.rhyN = u.swings; setRhythm(b, u, 0); }
      switch (u.trait) {
        case 'flurry': u.baseSpeed *= 1.35; break;
        case 'iai': u.multi = 3; u.reach = Math.max(u.reach, 95); break;
        case 'volley': u.reach = Math.max(u.reach, 430); u.shooter = true; break;
        case 'drum': u.beatGap = 1.6; u.beatAt = now + 1; u.reach = Math.max(u.reach, 120); break;
        case 'seal': u.reach = Math.max(u.reach, 380); u.shooter = true; u.dmgType = 'spirit'; break;
        case 'crescendo': u.cresK = 0; u.reach = Math.max(u.reach, 80); break;
        case 'erratic': u.dmgType = 'fire'; u.baseSpeed *= 1.15; break;
        case 'dive': u.diveAt = now + 3 + b.rng() * 2; u.dmgType = 'steel'; break;
        case 'sweep': u.multi = 4; u.reach = Math.max(u.reach, 90); u.baseSpeed *= 0.8; break;
        case 'gun': {
          Object.assign(u, { reach: Math.max(u.reach, 900), shooter: true, aimLine: true });
          const tw = towerOf(b, u.from);
          u.campY = (tw ? tw.y + tw.r : 400) + 120 + b.rng() * 60; u.campUntil = Infinity;
          break;
        }
        case 'chain': u.chainAt = now + 2.5; u.dmgType = 'steel'; break;
        case 'mend': {
          const tw = towerOf(b, u.from);
          u.mend = tw ? tw.tower : null;
          u.campY = (tw ? tw.y + tw.r : 400) + 50; u.campUntil = Infinity;
          u.reach = Math.max(u.reach, 200);
          break;
        }
        default: break;
      }
      if (T.spawn) T.spawn(K, b, u, now);
      u.speed = u.baseSpeed;
    }
    const towerOf = (b, key) => (key && b.siege && live(b.siege.towers[key]) ? b.siege.towers[key] : null);

    /** A tower: where it stands, its health, its defenders and the warriors it sends out. */
    function setupTower(K, b, u, key) {
      const at = TOWER_AT[key], cfg = ((b.level.siege || {}).towers || {})[key] || {};
      const now = b.time;
      b.siege = b.siege || { towers: {}, ruins: [] };
      b.siege.towers[key] = u;
      Object.assign(u, { tower: key, fixed: true, x: at.x, y: at.y, homeX: at.x, homeY: at.y, r: at.r, drawK: at.drawK || 1, baseSpeed: 0, speed: 0, reach: 0, noBasic: true, shooter: false, facing: Math.PI / 2 });
      // (The keep a third as tough again as a gate tower. The level's multiplier, applied to every foe
      // after this, reaches a tower only as its square root.)
      u.maxHp *= ((cfg.hp || 1) * (key === 'K' ? 1.35 : 1)) / Math.sqrt(b.level.foeMul || 1); u.hp = u.maxHp;
      u.light *= cfg.atk || 1;
      u.defs = (key === 'K' ? wc.keepDefs : [cfg.def || wc.gateDef]).map((k, i) => ({ k, next: now + 2 + i * 0.8, last: -9, dir: Math.PI / 2 }));
      // (Sam, 4 Dec: "maybe more produced". Each kind comes out a fifth more often than the level lists.)
      u.sched = (cfg.spawns || []).map(([first, every, id, n = 1, mul = 0.6, o = {}]) => ({ first, every: every * 0.8, id, n, mul, next: now + first, ...o }));
      for (const [t, id] of cfg.bosses || []) u.sched.push({ id, n: 1, next: now + t, boss: true });
      if (key === 'K') u.barred = true;
    }

    /** Its rhythm's next blow: how hard, and how long until it. */
    function setRhythm(b, u, i) {
      const r = u.rhythm;
      let mul, gap, heavy = false;
      if (r === 'erratic') { mul = 0.7; gap = 0.1 + b.rng() * b.rng() * 1.9; }
      else if (r === 'crescendo') { mul = 0.9; gap = Math.max(0.45, 2.4 * Math.pow(0.8, u.cresK || 0)); }
      else { const e = r[i % r.length]; [mul, gap, heavy] = e; }
      u.hitMul = mul; u.swingRate = (u.rateK || 1) / gap; u.forceHeavyNext = !!heavy;
    }

    // ------------------------------------------------------------------ blows on them, and theirs on beasts
    function modify(K, b, o, dmg, by, heavy, type, tag) {
      if (b.level.world !== W || type === 'dot') return null;
      const now = b.time;
      // A warrior's blow on a beast: as hard as its rhythm says; steel bleeds, spirit seals.
      if (o.side === 'you') {
        if (!by || by.side !== 'foe' || type === 'thorns') return null;
        if (by.w10 && by.hitMul && !by.tower) dmg *= by.hitMul;
        if (T.modifyBeast && by.w10) ({ dmg, tag } = T.modifyBeast(K, b, o, dmg, by, heavy, type, tag, now));
        if (tag !== 'resist') {
          if (type === 'steel') { o.bleedUntil = now + 3; o.bleedDps = Math.max(o.bleedUntil > now ? o.bleedDps || 0 : 0, dmg * 0.1); }
          if (type === 'spirit') { o.sealUntil = now + 3.5; }
        }
        return { dmg, tag };
      }
      if (o.side !== 'foe' || !o.w10 || !by || by.side !== 'you' || type === 'thorns') return null;
      const pierce = by.sunderUntil > now;
      // The keep while both gate towers stand: barred.
      if (o.barred) return { dmg: 0, tag: 'barrier' };
      // A kitsune: a quarter of blows find nothing there.
      if (o.trait === 'erratic' && !(o.stunUntil > now) && b.rng() < 0.25) return { dmg: 0, tag: 'dodge' };
      // A sohei: blows from in front (your end of the field) half glance off.
      if (o.trait === 'sweep' && !pierce && K.angDiff(Math.atan2(by.y - o.y, by.x - o.x), Math.PI / 2) < 0.95) { dmg *= 0.5; tag = 'armour'; }
      if (T.modifyFoe) { const r = T.modifyFoe(K, b, o, dmg, by, heavy, type, tag, pierce, now); if (r.dmg <= 0) return r; ({ dmg, tag } = r); }
      // A mirror stance: a blow up close is turned back.
      if (o.stanceUntil > now && !pierce && !(by.reach >= 74 || by.shooter)) {
        if (by.state !== 'dying') { b.hurt(by, dmg * 0.8, o, false, 'thorns'); by.stunUntil = Math.max(by.stunUntil, now + 0.6); }
        return { dmg: dmg * 0.2, tag: 'reflect' };
      }
      return { dmg, tag };
    }

    // ------------------------------------------------------------------ every step
    function step(K, b, dt) {
      if (b.level.world !== W) return;
      const now = b.time;
      const all = K.beasts(b).filter((o) => !(o.cloakUntil > now));
      const S = b.siege || (b.siege = { towers: {}, ruins: [] });
      // Shots from the towers on their way.
      if (S.shots && S.shots.length) {
        for (const s of S.shots) {
          if (s.at > now) continue;
          s.done = true;
          if (!live(s.to) || s.to.airborne || s.to.burrowed) continue;
          b.hurt(s.to, s.dmg, s.by, !!s.heavy, s.type || null);
          if (wc.shot) wc.shot(K, b, s);
        }
        S.shots = S.shots.filter((s) => !s.done);
      }
      const foes = b.units.filter((o) => o.side === 'foe' && o.state !== 'dying');
      const warriors = foes.filter((o) => !o.tower).length;
      for (const u of b.units) {
        if (u.state === 'dying') continue;
        // Beasts bleeding from a steel blow.
        if (u.side === 'you') {
          if (u.bleedUntil > now && !(u.bleedAt > now)) { u.bleedAt = now + 0.5; b.hurt(u, (u.bleedDps || 0) * 0.5, null, false, 'dot'); }
          continue;
        }
        if (!u.w10) continue;
        if (u.tower) { towerTick(K, b, u, now, all, warriors); continue; }
        if (T.pre) T.pre(K, b, u, now);
        const free = !(u.stunUntil > now);
        // Its rhythm: on each blow it struck, the next one's weight and wait.
        if (u.rhythm) {
          if (u.rhythm === 'crescendo' && (!free || (u.state !== 'fight' && now - (u.lastSwing || -9) > 1.5)) && u.cresK) { u.cresK = 0; setRhythm(b, u, 0); if (!free) b.events.push({ type: 'mutant', kind: 'text', unit: u, text: 'Calmed!', col: '#9ae6ff' }); }
          if (u.swings !== u.rhyN) {
            u.rhyN = u.swings; u.rhyI++;
            if (u.rhythm === 'crescendo') { u.cresK = (u.cresK || 0) + 1; if (u.cresK % 5 === 0 && live(u.target) && !u.target.giant && !(u.target.passives && u.target.passives.unshakeable)) K.knockFrom(b, u.target, u.x, u.y, 110); }
            setRhythm(b, u, u.rhyI);
          }
          if (u.forceHeavyNext) u.forceHeavy = true;
        }
        if (!free) continue;
        if (u.order) steer(K, b, u, now, all, dt);
        switch (u.trait) {
          case 'drum': {
            if (now >= u.beatAt) {
              for (const o of foes) if (o !== u && Math.hypot(o.x - u.x, o.y - u.y) < 340 + o.r) o.hasteUntil = Math.max(o.hasteUntil || 0, now + u.beatGap + 0.3);
              b.events.push({ type: 'mutant', kind: 'w10beat', unit: u, r: 340 });
              u.lastBeat = now; u.beatAt = now + u.beatGap; u.beatGap = Math.max(0.6, u.beatGap * 0.94);
            }
            break;
          }
          case 'dive': {
            if (now < u.diveAt) break;
            const t = all.filter((o) => Math.hypot(o.x - u.x, o.y - u.y) < 1000 && !o.giant).sort((a, c) => (c.reach - a.reach) || (Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(c.x - u.x, c.y - u.y)))[0];
            if (!t || t.reach < 74) { u.diveAt = now + 1; break; }
            const from = { x: u.x, y: u.y };
            u.x = K.clampX(t.x + (u.x < t.x ? -1 : 1) * 20, u.r + 10); u.y = Math.max(200, t.y - t.r - u.r - 8);
            b.hurt(t, u.light * 2.2, u, true, 'steel'); t.stunUntil = Math.max(t.stunUntil, now + 0.3);
            u.target = t; u.state = 'fight'; u.diveAt = now + 7; u.divedAt = now;
            b.events.push({ type: 'trait', kind: 'leap', unit: u, from });
            break;
          }
          case 'chain': {
            if (now < u.chainAt) break;
            const t = all.filter((o) => (o.reach >= 74 || o.shooter) && !o.giant && !(o.passives && o.passives.unshakeable) && Math.hypot(o.x - u.x, o.y - u.y) - o.r - u.r < 460 && Math.hypot(o.x - u.x, o.y - u.y) - o.r - u.r > u.reach + 10).sort((a, c) => c.reach - a.reach)[0];
            if (!t) { u.chainAt = now + 0.6; break; }
            const from = { x: t.x, y: t.y }, d = Math.hypot(t.x - u.x, t.y - u.y) || 1, k = (u.r + t.r + 14) / d;
            t.x = K.clampX(u.x + (t.x - u.x) * k, t.r + 6); t.y = u.y + (t.y - u.y) * k;
            b.hurt(t, u.light * 0.8, u, false, 'steel'); t.stunUntil = Math.max(t.stunUntil, now + 0.5);
            u.chainAt = now + 6; u.chainedAt = now;
            b.events.push({ type: 'mutant', kind: 'w10chain', unit: u, to: t, from });
            break;
          }
          case 'mend': {
            const tw = towerOf(b, u.mend);
            if (!tw) { if (u.mend) { u.mend = null; u.campY = null; } break; }
            if (Math.hypot(tw.x - u.x, tw.y - u.y) - tw.r < 220 && tw.hp < tw.maxHp && !(u.mendAt > now)) {
              u.mendAt = now + 0.5; tw.hp = Math.min(tw.maxHp, tw.hp + tw.maxHp * 0.006);
              if (!(u.mendFx > now)) { u.mendFx = now + 1.5; b.events.push({ type: 'mutant', kind: 'w10mend', unit: u, to: tw }); }
            }
            break;
          }
          default: break;
        }
        if (T.act) T.act(K, b, u, now, all, foes);
      }
      // A storm of feathers (or a drum roll): a small blow every 0.15 s on every beast in it.
      for (const z of b.zones) {
        if (z.dead || z.kind !== 'w10storm' || !z.linger) continue;
        if (now >= z.until) { z.dead = true; continue; }
        if (z.tickAt > now) continue;
        z.tickAt = now + 0.15;
        const owner = b.units.find((q) => q.uid === z.owner) || null;
        for (const o of K.within(all, z.x, z.y, z.r)) b.hurt(o, z.dps * 0.15, owner, false, z.mtype);
        K.pileHit(b, z.x, z.y, z.r, 0.06, owner);
      }
      if (T.field) T.field(K, b, now, all, foes);
      // War horns: after three and a half minutes the towers send their warriors half as often again and
      // their defenders strike two fifths harder, so a siege never stands still for ever (like a boss's rage).
      if (!S.horns && now >= HORNS) {
        S.horns = true;
        for (const tw of Object.values(S.towers)) if (live(tw)) { tw.light *= 1.4; for (const s of tw.sched) if (s.every) { s.every *= 0.66; s.next = Math.min(s.next, now + 2); } }
        const k0 = S.towers.K;
        if (live(k0)) k0.sched.push({ id: wc.hornFoe, n: 1, every: 20, mul: 0.6, next: now + 3 });
        b.events.push({ type: 'mutant', kind: 'w10horns', unit: k0 || null, text: WD.horns });
      }
      // The keep's gate opens when a gate tower falls.
      const K0 = S.towers.K;
      if (K0 && K0.barred && ['L', 'R'].some((k) => S.towers[k] && !live(S.towers[k]))) {
        K0.barred = false;
        b.events.push({ type: 'mutant', kind: 'w10open', unit: K0, text: WD.open });
      }
      council(K, b, now, all, foes);
    }

    // ------------------------------------------------------------------ the war council
    /**
     * The Shogunate thinks as it fights (Sam, 4 Dec: "if its towers are in trouble it can release more
     * defensive troops, if it wants to counter it can go with speed and flank a side i might not have
     * many or any beasts on, or it could attack and defend, counter, many different balanced attack
     * types"). Every three seconds the council looks at the field and, when it is ready, gives one order:
     *   guard: a tower under attack calls warriors who stand by it and fight off whatever attacks it,
     *     then, once all is quiet, march on your coins themselves (defend, then counter-attack);
     *   flank: quick warriors run down the side of the field where you have fewest beasts, or none;
     *   counter: warriors chosen to answer what you brought (hunters for shooters, archers for
     *     brawlers, giant-breakers for giants);
     *   assault: when your end of the field is bare, a charge straight down the middle at your coins;
     *   band: otherwise a mixed band from one of the towers.
     * It weighs whichever of these make sense and draws one, less likely to repeat itself, so it
     * switches tactics. Orders come every 11 seconds or so in the first level and every 6 in the last,
     * a tower in trouble can call its guard in half that, and each order has its own wait.
     */

    function council(K, b, now, all, foes) {
      const S = b.siege;
      if (!S || !S.towers.K || b.keepFallen) return;
      const C = S.council || (S.council = { next: now + 8, last: {}, hp: {}, lastAny: -99, prev: null, n: +String(b.level.id).split('-')[1] || 1 });
      if (now < C.next) return;
      C.next = now + 3;
      const n = C.n, f = (n - 1) / 19;
      const tw = (k) => (live(S.towers[k]) ? S.towers[k] : null);
      // How much each tower lost since the council last looked.
      const lost = {};
      for (const k of ['L', 'R', 'K']) {
        const t = tw(k);
        if (!t) continue;
        lost[k] = C.hp[k] != null ? (C.hp[k] - t.hp) / t.maxHp : 0;
        C.hp[k] = t.hp;
      }
      const since = now - C.lastAny, gap = 11 - 5 * f;
      if (since < gap * 0.5) return;
      const warriors = foes.filter((o) => !o.tower).length, cap = (b.level.maxEnemies || 26) + 6;
      if (warriors >= cap - 1) return;
      const room = cap - warriors;
      const ready = (o) => now - (C.last[o] || -99) >= ORDER_WAIT[o.replace(/[LRK]$/, '')];
      const pool = (g) => ORDER_POOL[g].filter((id) => D.ENEMIES[id] && D.ENEMIES[id].debut <= n);
      const any = (ids) => ids[Math.floor(b.rng() * ids.length)];
      const size = Math.min(room, 4 + Math.floor(n / 5));
      const opts = [];
      // Guard: a tower being hit (or badly hurt with beasts at it), the worst first.
      let worst = null, wk = 0;
      for (const k of ['L', 'R', 'K']) {
        const t = tw(k);
        if (!t || t.barred || !ready('guard' + k)) continue;
        const near = all.filter((o) => Math.hypot(o.x - t.x, o.y - t.y) - o.r - t.r < 320).length;
        const pain = near ? lost[k] * 10 + (t.hp < t.maxHp * 0.75 ? 0.6 : 0) + near * 0.15 : 0;
        if (pain > 0.55 && pain > wk) { wk = pain; worst = k; }
      }
      if (worst && pool('guard').length) opts.push({ o: 'guard', w: 2 + Math.min(2.5, wk), k: worst });
      if (since >= gap) {
        // Flank: the side of the field with fewest beasts on it (the left and right thirds).
        const left = all.filter((o) => o.x < 400).length, right = all.filter((o) => o.x > 600).length;
        if (ready('flank') && all.length >= 2 && Math.abs(left - right) >= 2 && pool('fast').length) opts.push({ o: 'flank', w: Math.min(left, right) === 0 ? 5 : 3, side: left < right ? 'L' : 'R' });
        // Counter: what you brought.
        const shoot = all.filter((o) => o.reach >= 74 || o.shooter).length, giants = all.filter((o) => o.giant).length;
        let ans = null;
        if (giants) ans = 'breaker';
        else if (all.length >= 3 && shoot / all.length >= 0.6) ans = 'hunter';
        else if (all.length >= 3 && shoot / all.length <= 0.25) ans = 'ranged';
        if (ans && ready('counter') && pool(ans).length) opts.push({ o: 'counter', w: 3, g: ans });
        // Assault: nothing of yours near your coins (or hardly anything on the field).
        const home = all.filter((o) => o.y > 1250).length;
        if (ready('assault') && now > 25 && (home === 0 || all.length <= 1)) opts.push({ o: 'assault', w: all.length <= 1 ? 5 : 4 });
        if (ready('band')) opts.push({ o: 'band', w: 1.5 });
      }
      if (!opts.length) return;
      for (const p of opts) if (p.o === C.prev) p.w *= p.o === 'guard' ? 0.6 : 0.4;
      let r = b.rng() * opts.reduce((s, p) => s + p.w, 0), pick = opts[0];
      for (const p of opts) { r -= p.w; if (r <= 0) { pick = p; break; } }
      const mul = 0.55;
      const out = (t, ids, extra) => {
        const g = gateOf(t), made = [];
        ids.forEach((id, k) => {
          if (!id) return;
          const x = g.x + (k - (ids.length - 1) / 2) * 50, y = g.y + (k % 2) * 26;
          made.push(Object.assign(K.spawnAt(b, id, x, y, mul, { from: t.tower }), extra));
        });
        return made;
      };
      const towerFor = (side) => tw(side) || tw('K') || tw(side === 'L' ? 'R' : 'L');
      let text = '', side = null, loud = true, src = null;
      switch (pick.o) {
        case 'guard': {
          src = tw(pick.k);
          const ids = Array.from({ length: Math.min(room, 2 + Math.floor(n / 6)) }, () => any(pool('guard')));
          for (const u of out(src, ids, {})) {
            u.order = 'guard'; u.guardOf = src.tower; u.holdUntil = now + 25;
            const g = gateOf(src); u.post = { x: u.x, y: g.y };
            if (u.trait !== 'gun') { u.campY = 1; u.campUntil = Infinity; }
          }
          text = src.tower === 'K' ? WD.guardKeep : WD.guardGate(src.tower);
          C.last['guard' + src.tower] = now;
          break;
        }
        case 'flank': {
          side = pick.side; src = towerFor(side);
          const ids = Array.from({ length: size }, () => any(pool('fast')));
          for (const u of out(src, ids, {})) { u.order = 'flank'; u.laneX = side === 'L' ? 105 : 895; u.baseSpeed *= 1.25; u.speed = u.baseSpeed; }
          text = WD.flank(side);
          break;
        }
        case 'counter': {
          // From the side most of the beasts it answers are on.
          const tg = all.filter((o) => (pick.g === 'breaker' ? o.giant : pick.g === 'hunter' ? o.reach >= 74 || o.shooter : !(o.reach >= 74 || o.shooter)));
          const mx = tg.length ? tg.reduce((s, o) => s + o.x, 0) / tg.length : 500;
          src = towerFor(mx < 500 ? 'L' : 'R');
          const ids = Array.from({ length: size }, () => any(pool(pick.g)));
          for (const u of out(src, ids, {})) u.order = 'counter';
          text = WD[pick.g];
          break;
        }
        case 'assault': {
          src = tw('K') || towerFor(b.rng() < 0.5 ? 'L' : 'R');
          const h = pool('heavy').length ? pool('heavy') : pool('guard'), q = pool('fast');
          const ids = Array.from({ length: Math.min(room, 3 + Math.floor(n / 5)) }, (_, k) => any(k % 2 && q.length ? q : h));
          for (const u of out(src, ids, {})) { u.order = 'assault'; u.laneX = 500; u.baseSpeed *= 1.15; u.speed = u.baseSpeed; u.hasteUntil = now + 8; }
          text = WD.assault;
          break;
        }
        default: {
          const ks = ['L', 'R', 'K'].filter((k) => tw(k));
          src = tw(any(ks));
          const groups = ['heavy', 'ranged', 'fast', 'guard'].filter((g) => pool(g).length);
          const ids = Array.from({ length: size }, (_, k) => any(pool(groups[(k + Math.floor(b.rng() * groups.length)) % groups.length])));
          for (const u of out(src, ids, {})) u.order = 'band';
          text = WD.band; loud = false;
          break;
        }
      }
      C.last[pick.o] = now; C.lastAny = pick.o === 'guard' ? now - gap * 0.5 : now; C.prev = pick.o;
      b.events.push({ type: 'mutant', kind: 'w10order', unit: src, order: pick.o, text, side, loud });
    }

    /** A warrior under orders: a guard keeps to its tower and goes for what attacks it; a raider keeps to its lane. */
    function steer(K, b, u, now, all, dt) {
      if (u.order === 'guard') {
        const t = towerOf(b, u.guardOf);
        // Its tower fallen, or all quiet for a while: on at your coins (defend, then counter-attack).
        if (!t || now > u.holdUntil) { u.order = 'band'; u.campY = null; u.campUntil = undefined; return; }
        if (u.state === 'fight') return;
        let tg = null, td = 400;
        for (const o of all) { const d = Math.hypot(o.x - t.x, o.y - t.y) - t.r - o.r; if (d < td) { td = d; tg = o; } }
        if (tg) u.holdUntil = Math.max(u.holdUntil, now + 15);
        const goal = tg || u.post, dx = goal.x - u.x, dy = goal.y - u.y, d = Math.hypot(dx, dy) || 1;
        const stop = tg ? u.r + tg.r + Math.max(4, u.reach * (u.shooter ? 0.75 : 0.6)) : 6;
        if (d > stop) { const s = Math.min(d - stop, u.speed * dt); u.x = K.clampX(u.x + (dx / d) * s, u.r + 6); u.y += (dy / d) * s; }
        return;
      }
      if (u.laneX != null && u.state === 'walk' && u.y < 1450) {
        const dx = u.laneX - u.x;
        if (Math.abs(dx) > 4) u.x += Math.sign(dx) * Math.min(Math.abs(dx), u.speed * 0.9 * dt);
      }
    }

    /** A tower's turn: stand where it stands, its defenders, the warriors it sends out. */
    function towerTick(K, b, u, now, all, warriors) {
      u.x = u.homeX; u.y = u.homeY; u.state = 'walk'; u.target = null;
      const quick = u.hasteUntil > now ? 1.35 : 1;
      const S = b.siege;
      for (const d of u.defs) {
        const F = DEF[d.k];
        if (d.aiming) {
          // A gunner taking aim: it fires when its aim is done, if the beast is still there.
          if (now < d.fireAt) { if (live(d.aiming)) d.dir = Math.atan2(d.aiming.y - u.y, d.aiming.x - u.x); continue; }
          const t = d.aiming; d.aiming = null;
          if (live(t) && !t.airborne) fire(b, u, d, F, [t], now);
          d.next = now + F.every / quick;
          continue;
        }
        if (now < d.next) continue;
        if (u.stunUntil > now) { d.next = now + 0.2; continue; }
        const inRange = all.filter((o) => Math.hypot(o.x - u.x, o.y - u.y) - o.r - (F.shot === 'slash' ? u.r : 0) <= F.range);
        if (!inRange.length) { d.next = now + 0.25; continue; }
        if (F.shot === 'wave') {
          // The great drum: a ring of sound round the keep, beasts in it thrown back; warriors near strike faster.
          for (const o of inRange) { b.hurt(o, u.light * F.dmg, u, true, F.type || 'crush'); if (!o.giant && !(o.passives && o.passives.unshakeable)) { K.knockFrom(b, o, u.x, u.y, F.knock); if (F.stun) o.stunUntil = Math.max(o.stunUntil, now + F.stun); } }
          for (const o of b.units) if (o.side === 'foe' && o.state !== 'dying' && o !== u && Math.hypot(o.x - u.x, o.y - u.y) < 560) o.hasteUntil = Math.max(o.hasteUntil || 0, now + 3);
          b.events.push({ type: 'mutant', kind: 'w10drum', unit: u, r: F.range + u.r, def: d.k });
          d.last = now; d.next = now + F.every / quick;
          continue;
        }
        // Who: the beasts attacking this tower first, then the toughest (a gunner) or the nearest.
        const score = (o) => (o.target === u ? -10000 : 0) + (F.pick === 'toughest' ? -o.maxHp / 100 : Math.hypot(o.x - u.x, o.y - u.y));
        const pick = inRange.sort((a, c) => score(a) - score(c)).slice(0, F.n || 1);
        if (F.aim) { d.aiming = pick[0]; d.fireAt = now + F.aim; d.dir = Math.atan2(pick[0].y - u.y, pick[0].x - u.x); b.events.push({ type: 'mutant', kind: 'w10aim', unit: u, to: pick[0], dur: F.aim }); continue; }
        fire(b, u, d, F, pick, now);
        d.next = now + F.every / quick;
      }
      // Its warriors, each kind on its own clock; its lords at their hour. (None past the field's limit.)
      for (const s of u.sched) {
        if (now < s.next) continue;
        if (!s.boss && warriors >= (b.level.maxEnemies || 26)) { s.next = now + 1; continue; }
        const g = gateOf(u);
        for (let k = 0; k < s.n; k++) {
          const x = g.x + (k - (s.n - 1) / 2) * 52, y = g.y + (k % 2) * 24;
          if (s.boss) K.spawnAt(b, s.id, x, y, 1, { boss: true, announce: `${D.ENEMIES[s.id].name}!`, from: u.tower });
          else K.spawnAt(b, s.id, x, y, s.mul, { big: !!s.big, from: u.tower });
        }
        warriors += s.n;
        s.next = s.every ? s.next + s.every : Infinity;
        if (s.boss) b.events.push({ type: 'mutant', kind: 'w10gate', unit: u });
      }
    }

    /** A defender's shot (or cut): on its way now, landing when it gets there. */
    function fire(b, u, d, F, targets, now) {
      const S = b.siege;
      S.shots = S.shots || [];
      for (const t of targets) {
        const top = { x: u.x, y: u.y - u.r * (u.tower === 'K' ? 2.6 : 2.2) };
        const dist = Math.hypot(t.x - top.x, t.y - top.y);
        const fly = F.shot === 'slash' ? 0.12 : 0.05 + dist / (F.fly || 1500);
        S.shots.push({ at: now + fly, to: t, dmg: u.light * F.dmg, by: u, type: F.type || null, heavy: !!F.heavy, fx: F.fx || null });
        // (A thrown spear goes on through: the next beast close behind takes three fifths.)
        if (F.pierce && dist > 0) {
          const dx = (t.x - top.x) / dist, dy = (t.y - top.y) / dist;
          const n2 = b.units.filter((o) => o !== t && o.side === 'you' && o.state !== 'dying' && !o.airborne && !o.burrowed).map((o) => ({ o, along: (o.x - t.x) * dx + (o.y - t.y) * dy, off: Math.abs((o.x - t.x) * dy - (o.y - t.y) * dx) })).filter((p) => p.along > 0 && p.along < 170 && p.off < p.o.r + 24).sort((p, q) => p.along - q.along)[0];
          if (n2) S.shots.push({ at: now + fly + n2.along / (F.fly || 1500), to: n2.o, dmg: u.light * F.dmg * 0.6, by: u, type: F.type || null, heavy: false, fx: F.fx || null });
        }
        b.events.push({ type: 'mutant', kind: 'w10shot', unit: u, style: F.shot, from: top, to: t, dur: fly, heavy: !!F.heavy });
        d.dir = Math.atan2(t.y - u.y, t.x - u.x);
      }
      d.last = now;
    }

    /** A tower falls: rubble where it stood; the keep's fall wins the battle. */
    function death(K, b, o) {
      if (b.level.world !== W) return;
      if (T.death && o.side === 'foe') T.death(K, b, o);
      if (!o.tower) return;
      const S = b.siege || (b.siege = { towers: {}, ruins: [] });
      S.ruins.push({ key: o.tower, x: o.x, y: o.y, r: o.r, t: b.time, drawK: o.drawK || 1 });
      if (o.tower === 'K') b.keepFallen = true;
      b.events.push({ type: 'mutant', kind: 'w10fall', unit: o, key: o.tower, text: o.tower === 'K' ? WD.keepFalls : WD.gateFalls(o.tower) });
    }

    /** For the drawings: a tower's defenders and wear; a warrior's beat, fury, stance, size. */
    function pose(b, u, out) {
      // (Sam, 7 Dec: World 10 level 7 froze after 20 seconds. Every siege world's pose runs on every
      // unit, and World 11's looked up a World 10 gunner taking aim in its own defenders, found none and
      // threw, which stopped the battle's frame loop. The other hooks already kept to their own world.)
      if (!u.w10 || b.level.world !== W) return;
      const now = b.time;
      out.haste = u.hasteUntil > now;
      out.big = !!u.big;
      if (u.tower) {
        out.tower = u.tower; out.barred = !!u.barred; out.wear = 1 - u.hp / u.maxHp; out.stunned = u.stunUntil > now;
        out.defs = u.defs.map((d) => ({ k: d.k, shot: Math.max(0, 1 - (now - d.last) / 0.45), dir: d.dir, aim: d.aiming && live(d.aiming) ? Math.max(0, Math.min(1, 1 - (d.fireAt - now) / (DEF[d.k].aim || 1))) : 0 }));
        out.gate = u.sched.some((s) => s.next - now < 0.8 && s.next - now > -0.6) ? 1 : 0;
        out.mended = b.units.some((m) => m.mend === u.tower && m.state !== 'dying' && m.mendAt > now - 0.6);
        return;
      }
      out.beat = u.lastBeat != null ? Math.max(0, 1 - (now - u.lastBeat) / 0.3) : 0;
      out.cres = u.cresK || 0;
      out.stance = u.stanceUntil > now;
      // (A tengu just dived, its wings still flared; a reaper's chain just flung out.)
      out.dive = u.divedAt != null ? Math.max(0, 1 - (now - u.divedAt) / 0.7) : 0;
      out.hook = u.chainedAt != null ? Math.max(0, 1 - (now - u.chainedAt) / 0.6) : 0;
      out.hard = u.hardenUntil > now;
      // (An iai: how close the next draw is, so the drawing can grip its hilt and glow.)
      if (u.trait === 'iai' && u.state === 'fight') out.draw = Math.max(0, Math.min(1, 1 - u.swing));
      if (T.pose) T.pose(b, u, out, now);
    }

    /** Lines: a shrine mender's thread of light to the tower she rebuilds. */
    function links(K, b, out) {
      if (b.level.world !== W) return;
      for (const u of b.units) {
        if (u.state === 'dying' || !u.mend) continue;
        const tw = towerOf(b, u.mend);
        if (tw && Math.hypot(tw.x - u.x, tw.y - u.y) - tw.r < 220) out.push({ x1: u.x, y1: u.y - u.r * 1.4, x2: tw.x, y2: tw.y - tw.r * 0.8, col: '#ffd76a' });
      }
      if (T.links) T.links(K, b, out, b.time);
    }

    /** A level as the battle wants it: the three towers at the start, the rest from them. */
    function build(L, out, n) {
      const ids = new Set(), bossIds = [];
      for (const k of ['L', 'R', 'K']) {
        for (const s of L.towers[k].spawns || []) ids.add(s[2]);
        for (const [, id] of L.towers[k].bosses || []) { ids.add(id); bossIds.push(id); }
      }
      out.spawns = ['K', 'L', 'R'].map((k) => ({ t: 0, foe: k === 'K' ? wc.keepId : wc.gateId, x: 0.5, mul: 1, tower: k }));
      out.siege = { towers: L.towers };
      out.win = 'keep';
      out.pattern = 'siege';
      out.bossIds = bossIds;
      out.bossFoe = bossIds[0] || null;
      out.foes = [wc.gateId, wc.keepId, ...bossIds, ...[...ids].filter((id) => !bossIds.includes(id))];
      out.fresh = out.foes.find((id) => D.ENEMIES[id] && D.ENEMIES[id].world === W && D.ENEMIES[id].debut === n && D.ENEMIES[id].role !== 'tower') || (n === 1 ? wc.gateId : null);
      out.maxEnemies = L.max || wc.maxEnemies || 26;
      out.starTime = D.STAR_TIMES[out.id] || 200 + n * 4;
      out.ambience = L.ambience || wc.ambience || 'petals';
      out.waves = 0;
    }

    MUTANTS.extend(W, { enemies: wc.enemies, bosses: wc.bosses, levels: wc.levels, moves: wc.moves, step, death, pose, short: wc.short, modify, spawn, links, build });
  }

  // ------------------------------------------------------------------ the twenty levels
  /**
   * Each level's three towers: a gate tower's defender (archer, priest, gunner or guard), how tough
   * it and its shots are (hp, atk: times the usual), and what it sends out: [first, every, enemy,
   * how many, how strong, { big }] (every 0: once). The keep's lords come at their hour: [seconds, boss].
   * The ambience is the weather drawn over the field.
   */
  const S = (first, every, id, n = 1, mul = 0.6, o) => [first, every, id, n, mul, o];
  const levels = [
    { name: 'The Outer Gate', ambience: 'petals', tip: 'Bring down either gate tower and the keep\'s gate opens; bring down the keep to win. The archers on the towers shoot whatever attacks them.', towers: {
      L: { def: 'archer', hp: 0.8, spawns: [S(4, 11, 'ashigaru', 2)] },
      R: { def: 'archer', hp: 0.8, spawns: [S(9, 11, 'ashigaru', 2)] },
      K: { hp: 0.8, spawns: [S(14, 16, 'hitodama', 3, 0.5)] } } },
    { name: 'Lord Akagane, the Crimson Daimyō', ambience: 'embers', tip: 'The Daimyō rides out of the keep at 20 seconds. His war fan makes everything near him strike faster: spread your beasts and keep a guard at home.', towers: {
      L: { def: 'archer', spawns: [S(5, 12, 'ashigaru', 2)] },
      R: { def: 'guard', spawns: [S(8, 15, 'yumi_archer', 1)] },
      K: { spawns: [S(30, 22, 'ashigaru', 2)], bosses: [[20, 'akagane']] } } },
    { name: 'Blades in the Dark', ambience: 'rain', tip: 'Shinobi strike four times in a blink, then pause: their pause is your chance. The yumi archers loose in volleys of three.', towers: {
      L: { def: 'archer', spawns: [S(5, 13, 'kunai_shade', 1), S(20, 26, 'ashigaru', 2)] },
      R: { def: 'priest', spawns: [S(8, 12, 'yumi_archer', 1), S(14, 18, 'kunai_shade', 1)] },
      K: { spawns: [S(16, 18, 'hitodama', 3, 0.5)] } } },
    { name: 'Raizan, the Thunder-Drum Oni', ambience: 'storm', tip: 'His thunder falls on one beast a beat, and every phase the beat is faster. Taiko drummers make the warriors round them strike faster: silence them first.', towers: {
      L: { def: 'priest', spawns: [S(6, 26, 'taiko_drummer', 1), S(10, 12, 'ashigaru', 2)] },
      R: { def: 'archer', spawns: [S(8, 14, 'yumi_archer', 1)] },
      K: { bosses: [[16, 'raizan']], spawns: [S(40, 25, 'hitodama', 3, 0.5)] } } },
    { name: 'The Ronin\'s Road', ambience: 'maple', tip: 'A ronin draws once every four seconds, and the cut lands like five blows on up to three beasts. Strike it just after it draws.', towers: {
      L: { def: 'guard', spawns: [S(6, 18, 'star_ronin', 1), S(12, 18, 'ashigaru', 1)] },
      R: { def: 'guard', spawns: [S(15, 18, 'star_ronin', 1), S(21, 18, 'ashigaru', 1)] },
      K: { spawns: [S(10, 20, 'yumi_archer', 1), S(30, 24, 'kunai_shade', 1)] } } },
    { name: 'Lady Kokonoe, the Nine-Tailed Star', ambience: 'foxfire', tip: 'Her foxfire falls at no rhythm at all, and kitsune dodge a quarter of blows. Void beasts see through her.', towers: {
      L: { def: 'priest', spawns: [S(5, 12, 'kitsune', 1), S(12, 20, 'ashigaru', 2)] },
      R: { def: 'priest', spawns: [S(9, 12, 'kitsune', 1), S(16, 22, 'yumi_archer', 1)] },
      K: { bosses: [[18, 'kokonoe']] } } },
    { name: 'Drums of War', ambience: 'embers', tip: 'Every beat of a taiko drum makes the warriors and towers round it strike faster, and the beat quickens. The oni swing faster with every blow until a stun calms them.', towers: {
      L: { def: 'archer', spawns: [S(5, 24, 'taiko_drummer', 1), S(8, 10, 'ashigaru', 2)] },
      R: { def: 'gunner', spawns: [S(10, 17, 'kunai_shade', 1), S(14, 26, 'taiko_drummer', 1)] },
      K: { spawns: [S(20, 28, 'kanabo_oni', 1)] } } },
    { name: 'Kurobane, the Tengu King', ambience: 'feathers', tip: 'Tengu dive on the beasts that shoot from furthest away. Their king\'s fan blows your line back down the field: place your beasts again quickly.', towers: {
      L: { def: 'archer', spawns: [S(5, 13, 'tengu', 1), S(18, 20, 'ashigaru', 2)] },
      R: { def: 'archer', spawns: [S(9, 13, 'tengu', 1)] },
      K: { bosses: [[16, 'kurobane']], spawns: [S(30, 20, 'hitodama', 3, 0.5)] } } },
    { name: 'Sealed', ambience: 'snow', tip: 'Onmyōji talismans make your beasts strike at half speed for a while. Shrine Menders rebuild the towers: bring them down first.', towers: {
      L: { def: 'priest', spawns: [S(3, 0, 'miko', 1), S(7, 14, 'onmyoji', 1), S(12, 14, 'ashigaru', 2)] },
      R: { def: 'priest', spawns: [S(5, 15, 'onmyoji', 1), S(10, 16, 'kusarigama', 1)] },
      K: { spawns: [S(20, 22, 'kusarigama', 1), S(26, 26, 'kunai_shade', 1)] } } },
    { name: 'Shirasaya, the Iron Ronin', ambience: 'moon', tip: 'He draws once every few seconds and the cut crosses half the field: step out of the line. In his mirror stance, only shots land cleanly.', towers: {
      L: { def: 'guard', spawns: [S(6, 20, 'star_ronin', 1), S(10, 14, 'ashigaru', 2)] },
      R: { def: 'gunner', spawns: [S(8, 15, 'yumi_archer', 1)] },
      K: { bosses: [[14, 'shirasaya']], spawns: [S(35, 25, 'kunai_shade', 2)] } } },
    { name: 'The Mended Walls', ambience: 'petals', tip: 'A Shrine Mender stands by each gate tower and rebuilds it. Sohei turn blows from the front aside: come at them from the side.', towers: {
      L: { def: 'archer', spawns: [S(2, 0, 'miko', 1), S(6, 15, 'sohei', 1), S(24, 30, 'miko', 1)] },
      R: { def: 'priest', spawns: [S(2, 0, 'miko', 1), S(9, 12, 'yumi_archer', 1), S(28, 30, 'miko', 1)] },
      K: { hp: 1.1, spawns: [S(18, 24, 'kanabo_oni', 1)] } } },
    { name: 'Hone-no-Ō, the Starved Colossus', ambience: 'mist', tip: 'It grips your beasts in its bony hands and raises the fallen as wisps. Light beasts burn it clean.', towers: {
      L: { def: 'gunner', spawns: [S(5, 10, 'hitodama', 3, 0.5)] },
      R: { def: 'gunner', spawns: [S(8, 12, 'ashigaru', 2), S(16, 20, 'onmyoji', 1)] },
      K: { bosses: [[15, 'hone_no_o']] } } },
    { name: 'Chains and Thunder', ambience: 'rain', tip: 'Kusarigama hook your shooters and drag them in; teppō gunners stay by their towers and fire across the field.', towers: {
      L: { def: 'gunner', spawns: [S(5, 11, 'kusarigama', 1), S(10, 0, 'teppo', 1), S(40, 0, 'teppo', 1)] },
      R: { def: 'archer', spawns: [S(7, 12, 'yumi_archer', 2), S(20, 18, 'kunai_shade', 1)] },
      K: { spawns: [S(15, 20, 'sohei', 1)] } } },
    { name: 'Amatsu, the Star Dragon', ambience: 'rain', tip: 'Its flood runs right across the field with one gap: get your beasts into the gap. Earth beasts break its scales.', towers: {
      L: { def: 'priest', spawns: [S(5, 12, 'kitsune', 1), S(14, 18, 'onmyoji', 1)] },
      R: { def: 'archer', spawns: [S(8, 13, 'yumi_archer', 1), S(12, 16, 'ashigaru', 2)] },
      K: { bosses: [[15, 'amatsu']], spawns: [S(40, 25, 'tengu', 1)] } } },
    { name: 'The Oni Crescendo', ambience: 'embers', tip: 'Oni swing faster with every blow until a stun calms them, and the drummers quicken them further. Stun the great ones early.', towers: {
      L: { def: 'guard', spawns: [S(6, 22, 'kanabo_oni', 1), S(40, 40, 'kanabo_oni', 1, 0.6, { big: true })] },
      R: { def: 'guard', spawns: [S(16, 22, 'kanabo_oni', 1), S(10, 24, 'taiko_drummer', 1)] },
      K: { spawns: [S(25, 25, 'taiko_drummer', 1), S(12, 16, 'ashigaru', 2)] } } },
    { name: 'Agyō and Ungyō, the Gate Kings', ambience: 'snow', tip: 'Bring both Gate Kings down within six seconds of each other, or the fallen one rises. Ungyō takes a third of every blow in his temple stone.', towers: {
      L: { def: 'archer', spawns: [S(6, 16, 'sohei', 1)] },
      R: { def: 'archer', spawns: [S(10, 16, 'sohei', 1), S(14, 18, 'yumi_archer', 1)] },
      K: { bosses: [[14, 'agyo'], [14.5, 'ungyo']] } } },
    { name: 'Night of a Thousand Arrows', ambience: 'fireflies', tip: 'Volleys from everywhere, and the tengu dive on your shooters. Tough beasts up front, and bring the archers\' towers down fast.', towers: {
      L: { def: 'archer', atk: 1.15, spawns: [S(4, 11, 'yumi_archer', 2), S(15, 16, 'tengu', 1)] },
      R: { def: 'archer', atk: 1.15, spawns: [S(7, 11, 'yumi_archer', 2), S(25, 0, 'teppo', 1)] },
      K: { spawns: [S(18, 14, 'tengu', 1), S(30, 20, 'kunai_shade', 2)] } } },
    { name: 'The Shogun\'s Generals', ambience: 'maple', tip: 'The Daimyō first, then the Thunder-Drum Oni. Their war fan and drums make everything strike faster: bring them down fast.', towers: {
      L: { def: 'gunner', spawns: [S(5, 12, 'ashigaru', 2), S(20, 20, 'onmyoji', 1)] },
      R: { def: 'priest', spawns: [S(8, 13, 'kunai_shade', 1), S(25, 24, 'taiko_drummer', 1)] },
      K: { bosses: [[10, 'akagane'], [55, 'raizan']], spawns: [S(30, 30, 'sohei', 1)] } } },
    { name: 'The Last Gate', ambience: 'storm', tip: 'The Iron Ronin and the Nine-Tailed Star together, and every kind of warrior. Spread your beasts and mix your elements.', towers: {
      L: { def: 'guard', hp: 1.1, spawns: [S(5, 15, 'star_ronin', 1), S(10, 13, 'kitsune', 1), S(3, 0, 'miko', 1)] },
      R: { def: 'gunner', hp: 1.1, spawns: [S(7, 13, 'yumi_archer', 1), S(12, 16, 'kanabo_oni', 1), S(3, 0, 'miko', 1)] },
      K: { bosses: [[14, 'shirasaya'], [40, 'kokonoe']], spawns: [S(25, 20, 'onmyoji', 1)] } } },
    { name: 'Hoshikage, the Star Shogun', ambience: 'eclipse', tip: 'The last battle there is. The Shogun rides out at 12 seconds and fights three ways as he weakens; the keep stands behind him.', towers: {
      L: { def: 'gunner', hp: 1.15, spawns: [S(5, 13, 'star_ronin', 1), S(9, 14, 'ashigaru', 2), S(20, 24, 'taiko_drummer', 1)] },
      R: { def: 'priest', hp: 1.15, spawns: [S(7, 12, 'yumi_archer', 2), S(14, 16, 'kitsune', 1), S(3, 0, 'miko', 1)] },
      K: { hp: 1.2, bosses: [[12, 'hoshikage']], spawns: [S(40, 24, 'kanabo_oni', 1, 0.6, { big: true })] } } },
  ];


  const ORDER_POOL = {
    fast: ['kunai_shade', 'kitsune', 'tengu', 'hitodama'],
    guard: ['sohei', 'ashigaru', 'kanabo_oni', 'yumi_archer', 'star_ronin'],
    heavy: ['kanabo_oni', 'star_ronin', 'sohei', 'ashigaru'],
    ranged: ['yumi_archer', 'teppo', 'onmyoji'],
    hunter: ['tengu', 'kusarigama', 'kunai_shade'],
    breaker: ['star_ronin', 'teppo', 'kanabo_oni'],
  };
  const ORDER_WAIT = { guard: 14, flank: 15, counter: 14, assault: 18, band: 8 };
  const SIDE_WORD = { L: 'left', R: 'right', K: 'keep' };
  const words = {
    horns: 'The war horns sound!',
    open: 'The keep\'s gate is open!',
    keepFalls: 'The keep falls!',
    gateFalls: (k) => `The ${k === 'L' ? 'left' : 'right'} gate tower falls!`,
    guardKeep: '🛡 The keep calls its guard!',
    guardGate: (k) => `🛡 The ${SIDE_WORD[k]} gate calls its guard!`,
    flank: (k) => `⚡ A raid down your ${SIDE_WORD[k]} flank!`,
    hunter: '🎯 Hunters go for your shooters!',
    ranged: '🏹 Archers answer your brawlers!',
    breaker: '⚔ Giant-breakers march out!',
    assault: '📯 Charge! They go for your coins!',
    band: '⚔ A war band marches out!',
  };

  const short = { akagane: 'Akagane', raizan: 'Raizan', kokonoe: 'Kokonoe', kurobane: 'Kurobane', shirasaya: 'Shirasaya', hone_no_o: 'Hone-no-Ō', amatsu: 'Amatsu', agyo: 'Agyō', ungyo: 'Ungyō', hoshikage: 'The Shogun' };


  const SIEGE = (MUTANTS.SIEGE = { TOWER_AT, DEF: {}, RHYTHM: {}, RHYTHM_WORD: {}, BY: {}, world: siegeWorld, strike });
  siegeWorld({
    W, enemies, bosses, levels, moves: MOVES, short,
    rhythm: RHYTHM, rhythmWord: RHYTHM_WORD,
    def: DEF, gateDef: 'archer', keepDefs: ['drum', 'bow'],
    gateId: 'gate_tower', keepId: 'tenshu_keep',
    hornFoe: 'kanabo_oni',
    orderPool: ORDER_POOL, orderWait: ORDER_WAIT,
    plain: ['wisp', 'mend'],
    words, ambience: 'petals', maxEnemies: 26,
  });
})();
