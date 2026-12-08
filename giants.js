/**
 * Merge Beasts 1.7: the Giants (Sam, 3 Dec 2026; UPDATE_1.7.md).
 *
 * A new kind of beast, in the spirit of the huge, slow, heavy-hitting giants of Battle Cats but our
 * own designs: gaunt and scary (Sam, 3 Dec: "like Nekolugas", with stages as phases), colourful and
 * each one different; slow, with a lot of health, bigger than any other beast, and each with a light
 * move and a heavy move (some a third) on clocks of their own. Some hit very hard and
 * seldom, some reach a long way, one is an awful-range wall and another a glass cannon.
 *
 * Two kinds:
 *  - sixteen egg species of the Land of the Giants (Tiers 1 to 20, four life stages, Super Rare to
 *    Cosmic in the comet's numbers), ids `${species}_${tier}`, template.giant = { species, stage };
 *  - the titans, won outside the eggs (one form, fixed stats, no prestige; they live like the
 *    Starborn, earning in any meadow): Rumblebelly, bought for 100,000 comet shards from any shop
 *    once the comet is found. template.giant = { titan: true }.
 *
 * Damage is in attack points, as for every beast (1 point is 3 damage). A giant's ATK on cards is the
 * mean damage of one of its hits over a minute of fighting: three light hits of 20 and a heavy of 50
 * read 110 / 4 = 27.5. The Beastopedia shows each move's damage and how often it comes.
 *
 * Giants battle in the Mutant Worlds (7 onwards). battle_engine.js runs their moves (giantTick),
 * giants_art.js draws them, and battle.js draws their moves.
 */
const GIANTS = (() => {
  const STAGE_WORD = ['', 'Little', 'Young', 'Grown', 'Colossal'];
  const stageOf = (tier) => (tier <= 5 ? 1 : tier <= 10 ? 2 : tier <= 15 ? 3 : 4);
  const idOf = (species, tier) => `${species}_${tier}`;
  /** Points for its rarity: two more than a comet beast of the same rarity. */
  const RARITY_PTS = { SUPER_RARE: 6, ULTRA_RARE: 8, LEGENDARY: 10, GODLY: 12, DARK_MATTER: 14, COSMIC: 17 };
  const RARITY_ORDER = ['SUPER_RARE', 'ULTRA_RARE', 'LEGENDARY', 'GODLY', 'DARK_MATTER', 'COSMIC'];
  const RARITY_CPS = { SUPER_RARE: 1, ULTRA_RARE: 1.6, LEGENDARY: 2.5, GODLY: 4, DARK_MATTER: 7, COSMIC: 12 };

  /**
   * Moves. kind: melee (its target), throw (a shot at its target, flying), lob (lands where its target
   * stood, on everything there), ring (everything round the giant), slam (a spot in front, towards its
   * target), sweep (an arc in front), cone (a long narrow arc), beam (a line), barrage (several
   * targets at once), meteor (the farthest enemy in reach, landing a moment later), gulp (swallows a
   * small enemy whole), heal (mends the beasts round it), pounce (a leap onto its target that lands on everything round it). every: seconds from one to the next. wind:
   * the wind-up, seconds (the giant stands still and shows it coming). reach: how far off its target
   * may be (edge to edge). k: damage, times the giant's attack. r: an area's radius; arc: an arc's
   * width (radians); w: a beam's half width; n: a barrage's targets. fx: stun, slow, knock (units),
   * taunt, burn (seconds), haste (seconds), heal (a share of health).
   */
  const SPECIES = [
    { id: 'mournroot', name: 'Mournroot', rarity: 'SUPER_RARE', element: 'EARTH', role: 'Wall', hpK: 2.0, atkK: 0.45, spd: 1.2,
      moves: [
        { key: 'light', name: 'Root cudgel', kind: 'melee', every: 2.2, wind: 0.5, reach: 30, k: 1 },
        { key: 'heavy', name: 'Grave bloom', kind: 'ring', every: 9, wind: 1.2, reach: 120, k: 1.6, r: 170, fx: { taunt: 5 } },
      ],
      lore: 'A dead tree from an old graveyard that one night pulled up its roots and stood. Flowers burst out of it when it roars, and every enemy on the field turns to fight it, whether they want to or not.' },
    { id: 'bogwader', name: 'Bog Wader', rarity: 'SUPER_RARE', element: 'WATER', role: 'Stomper', hpK: 1.6, atkK: 0.6, spd: 1.5,
      moves: [
        { key: 'light', name: 'Sodden slap', kind: 'melee', every: 1.6, wind: 0.35, reach: 40, k: 1 },
        { key: 'heavy', name: 'Flood stomp', kind: 'ring', every: 6, wind: 0.9, reach: 120, k: 2.4, r: 160, fx: { slow: 2 } },
      ],
      lore: 'It wades out of the deepest bog on legs like a heron, with weed hanging over its face and one pale eye looking through. Each stomp floods the ground, and everything caught in the water slows to a crawl.' },
    { id: 'cinderhusk', name: 'Cinderhusk', rarity: 'SUPER_RARE', element: 'FIRE', role: 'Lobber', hpK: 1.3, atkK: 0.65, spd: 1.1,
      moves: [
        { key: 'light', name: 'Ember lob', kind: 'lob', every: 2.8, wind: 0.7, reach: 450, k: 1, r: 70 },
        { key: 'heavy', name: 'Magma geyser', kind: 'lob', every: 8, wind: 1.3, reach: 450, k: 2.8, r: 110, fx: { burn: 3 } },
      ],
      lore: 'It burnt hollow in a fire that never went out, and the fire is still going in its ribs. It reaches into its own chest for embers and throws them, and anything they land on keeps burning.' },
    { id: 'pallid_saint', name: 'Pallid Saint', rarity: 'ULTRA_RARE', element: 'LIGHT', role: 'Brawler', hpK: 1.7, atkK: 0.7, spd: 1.6, passive: 'mend',
      moves: [
        { key: 'light', name: 'Hook claw', kind: 'melee', every: 1.4, wind: 0.3, reach: 45, k: 1 },
        { key: 'heavy', name: 'Judgement', kind: 'slam', every: 7, wind: 1.1, reach: 120, k: 3, r: 140, fx: { stun: 0.8 } },
      ],
      lore: 'A porcelain statue that walked out of a fallen temple, cracked all over and mended with gold. Its eyes stay shut until it strikes, and it weeps gold as it heals itself.' },
    { id: 'lampwight', name: 'Lampwight', rarity: 'ULTRA_RARE', element: 'LIGHT', role: 'Healer', hpK: 1.5, atkK: 0.5, spd: 1.3,
      moves: [
        { key: 'light', name: 'Lantern swing', kind: 'sweep', every: 2.4, wind: 0.6, reach: 70, k: 1, arc: 1.4 },
        { key: 'heavy', name: 'Ghostlight', kind: 'heal', every: 9, wind: 1.2, reach: 400, k: 0, r: 260, fx: { heal: 0.18 } },
      ],
      lore: 'Its head is an iron lantern with a ghostly flame inside, and it walks the edges of battlefields looking for the lost. When it raises its hands the green light mends every beast it touches.' },
    { id: 'briarbone', name: 'Briarbone', rarity: 'ULTRA_RARE', element: 'EARTH', role: 'Brawler', hpK: 1.8, atkK: 0.6, spd: 1.4, passive: 'thorns',
      moves: [
        { key: 'light', name: 'Thorn jab', kind: 'melee', every: 1.8, wind: 0.4, reach: 40, k: 1 },
        { key: 'heavy', name: 'Bramble lash', kind: 'sweep', every: 6.5, wind: 1.0, reach: 150, k: 2.6, arc: 2.2, fx: { slow: 1.5 } },
      ],
      lore: 'Brambles grew over the bones of a fallen giant until they stood it back up. Roses bloom at its joints, thorns cover the rest, and nothing that hits it ever does so twice.' },
    { id: 'stormstilt', name: 'Stormstilt', rarity: 'LEGENDARY', element: 'WIND', role: 'Sniper', hpK: 1.2, atkK: 0.8, spd: 1.8,
      moves: [
        { key: 'light', name: 'Lightning flick', kind: 'throw', every: 2.0, wind: 0.5, reach: 800, k: 1 },
        { key: 'heavy', name: 'Thunderclap', kind: 'ring', every: 11, wind: 1.6, reach: 140, k: 2, r: 200, fx: { stun: 1.6 } },
      ],
      lore: 'Its head is a thundercloud with two eyes glaring out of the dark inside it, carried high on legs like stilts. It flicks lightning from very far off, and when anything comes close it claps.' },
    { id: 'geode_crawler', name: 'Geode Crawler', rarity: 'LEGENDARY', element: 'COSMIC', role: 'Tank', hpK: 2.2, atkK: 0.45, spd: 1.0, passive: 'stoneskin',
      moves: [
        { key: 'light', name: 'Shard snip', kind: 'melee', every: 1.2, wind: 0.25, reach: 50, k: 1 },
        { key: 'heavy', name: 'Geode crush', kind: 'melee', every: 5, wind: 1.0, reach: 60, k: 5 },
      ],
      lore: 'It crawled up out of a crystal mine with half the mine grown into its back. It goes on all fours with six eyes glittering under its brow, and blows glance off its crystals.' },
    // (Sam, 3 Dec: one giant super fast, with a cool animation, but lower stats, such as its range. It
    // runs at more than twice a giant's pace, faster than any beast, and has the least health of them
    // all and only claws: its pounce takes it to its target rather than hitting from afar.)
    { id: 'dusk_courser', name: 'Dusk Courser', rarity: 'LEGENDARY', element: 'WIND', role: 'Sprinter', hpK: 1.0, atkK: 0.7, spd: 6,
      moves: [
        { key: 'light', name: 'Raking dash', kind: 'melee', every: 1.1, wind: 0.2, reach: 40, k: 1 },
        { key: 'heavy', name: 'Pounce', kind: 'pounce', every: 6, wind: 0.9, reach: 300, k: 2.6, r: 110, fx: { stun: 0.5 } },
      ],
      lore: 'A hound of the last light of day, bone-masked, with a mane of dusk that burns pink and gold behind it. Nothing on legs is faster. It runs down whatever it sees and leaps the last of the way.' },
    { id: 'sunhollow', name: 'Sunhollow', rarity: 'GODLY', element: 'LIGHT', role: 'Artillery', hpK: 1.3, atkK: 0.75, spd: 1.0,
      moves: [
        { key: 'light', name: 'Sunspot barrage', kind: 'barrage', every: 3.2, wind: 0.8, reach: 650, k: 1, n: 3 },
        { key: 'heavy', name: 'Noonday ray', kind: 'beam', every: 12, wind: 2.0, reach: 950, k: 5, w: 50 },
      ],
      lore: 'Where its face should be there is a hole full of sunlight, ringed with blazing rays. It stores up the light all day and lets it out all at once, in one straight and terrible line.' },
    { id: 'drumgut', name: 'Drumgut', rarity: 'GODLY', element: 'WIND', role: 'Drummer', hpK: 1.6, atkK: 0.65, spd: 1.5,
      moves: [
        { key: 'light', name: 'Knuckle beat', kind: 'melee', every: 1.5, wind: 0.35, reach: 45, k: 1 },
        { key: 'heavy', name: 'War drum', kind: 'ring', every: 8, wind: 1.2, reach: 140, k: 2.2, r: 220, fx: { haste: 5, knock: 60 } },
      ],
      lore: 'A painted war drum is laced over its starved ribs, and its grin is stitched shut. When it beats the drum every beast on its side fights faster, and every enemy is blown off its feet.' },
    { id: 'moonmaw', name: 'Moonmaw', rarity: 'DARK_MATTER', element: 'VOID', role: 'Devourer', hpK: 1.6, atkK: 0.8, spd: 1.4,
      moves: [
        { key: 'light', name: 'Crescent bite', kind: 'melee', every: 1.6, wind: 0.4, reach: 50, k: 1 },
        { key: 'heavy', name: 'Devour', kind: 'gulp', every: 12, wind: 1.5, reach: 60, k: 4 },
      ],
      lore: 'It ate the dark side of a moon and it is still hungry. Its head is a crescent lying on its back, and the night between the horns is a mouth that opens wider than its whole body.' },
    { id: 'rimewraith', name: 'Rimewraith', rarity: 'DARK_MATTER', element: 'COSMIC', role: 'Brawler', hpK: 1.7, atkK: 0.75, spd: 1.6,
      moves: [
        { key: 'light', name: 'Comet hurl', kind: 'throw', every: 2.2, wind: 0.55, reach: 480, k: 1 },
        { key: 'heavy', name: 'Avalanche', kind: 'slam', every: 7.5, wind: 1.3, reach: 160, k: 3.2, r: 160, fx: { stun: 1, slow: 2 } },
      ],
      lore: 'It lives at the top of the coldest mountain under a coat of frozen starlight, and its face is a long dark hollow with two cold stars for eyes. It packs comets into ice and throws them very hard.' },
    { id: 'cairn_colossus', name: 'Cairn Colossus', rarity: 'COSMIC', element: 'EARTH', role: 'The ultimate wall', hpK: 2.8, atkK: 0.4, spd: 0.8, passive: 'shellup',
      moves: [
        { key: 'light', name: 'Stone fist', kind: 'melee', every: 2.6, wind: 0.6, reach: 45, k: 1 },
        { key: 'heavy', name: 'Earthquake', kind: 'ring', every: 10, wind: 1.8, reach: 140, k: 2, r: 240, fx: { slow: 3, stun: 0.5 } },
      ],
      lore: 'It has carried a mountain on its back for so long that forests, a waterfall and a shrine have grown on it. It is the slowest thing alive and the hardest to stop.' },
    { id: 'starweaver', name: 'Starweaver', rarity: 'COSMIC', element: 'COSMIC', role: 'Extreme range', hpK: 1.1, atkK: 0.85, spd: 1.2,
      moves: [
        { key: 'light', name: 'Star needle', kind: 'throw', every: 1.8, wind: 0.4, reach: 1000, k: 1 },
        { key: 'heavy', name: 'Falling star', kind: 'meteor', every: 9, wind: 1.8, reach: 1300, k: 4, r: 130 },
      ],
      lore: 'A spider of the night sky as tall as a tower, with six thin arms, a veil and one great golden eye. It weaves constellations between its fingers and pulls stars down out of them, so it never needs to come close.' },
    { id: 'prismarch', name: 'Prismarch', rarity: 'COSMIC', element: 'DEITY', role: 'Rainbow wall', hpK: 2.0, atkK: 0.75, spd: 1.3,
      moves: [
        { key: 'light', name: 'Prism sweep', kind: 'sweep', every: 2.0, wind: 0.5, reach: 90, k: 1, arc: 2.0 },
        { key: 'heavy', name: 'Rainbow ray', kind: 'cone', every: 9, wind: 1.6, reach: 380, k: 3.6, arc: 0.7, fx: { stun: 0.6 } },
      ],
      lore: 'A god of light with a prism where its face should be, in pearl and gold, with shards of crystal circling it. When it turns its head the rainbow comes out of it like a wall.' },
  ];
  const BY_ID = {}; for (const s of SPECIES) BY_ID[s.id] = s;

  /** The titans: one form each, fixed stats, won outside the eggs. hp and atk in points. */
  const TITANS = {
    rumblebelly: {
      id: 'rumblebelly', name: 'Rumblebelly', rarity: 'GODLY', element: 'EARTH', role: 'Titan', hp: 95, atk: 38, spd: 1.2, price: 100000,
      moves: [
        // (Sam, 3 Dec: a rock from the ground every 3 seconds at one target, and every 10 seconds a
        // slam with its arms outstretched over a large area.)
        { key: 'light', name: 'Rock toss', kind: 'throw', every: 3, wind: 0.7, reach: 320, k: 1 },
        { key: 'heavy', name: 'Long-arm slam', kind: 'slam', every: 10, wind: 1.5, reach: 230, k: 4.5, r: 180, fx: { stun: 0.6 } },
      ],
      how: 'Bought for 100,000 comet shards in the shop.',
      lore: 'The mountain that rumbles. Its arms are longer than it is tall, and it has been picking up rocks and throwing them since before there were mountains to throw them at. Its belly is full of gems it has swallowed by accident.',
    },
    // ---- World 10's two (titans_art.js draws them). Sam (4 Dec): reward giants for Worlds 10 and 11,
    // "different variants with different abilities, maybe deflect, resist certain enemies or so on".
    daidara: {
      id: 'daidara', name: 'Daidara', rarity: 'COSMIC', element: 'DEITY', role: 'Titan', hp: 120, atk: 40, spd: 1.0,
      resist: { types: ['steel', 'spirit'], k: 0.6, word: 'blades and spirit magic' },
      moves: [
        { key: 'light', name: 'Lantern stride', kind: 'ring', every: 2.6, wind: 0.6, reach: 60, k: 1, r: 140 },
        { key: 'heavy', name: 'Mountain-shrine toss', kind: 'lob', every: 9, wind: 1.6, reach: 600, k: 4, r: 150, fx: { stun: 0.8 } },
      ],
      how: 'Beat Hoshikage, the Star Shogun, at the end of World 10.',
      lore: 'The giant who walks the mountains at night in a straw rain cape full of stars. Where it sets its foot down a lake is left behind, and where it puts down the shrine it carries a new mountain grows. Blades and charms slide off its stone.',
    },
    lotus_colossus: {
      id: 'lotus_colossus', name: 'Lotus Colossus', rarity: 'GODLY', element: 'LIGHT', role: 'Titan', hp: 100, atk: 36, spd: 1.1, passive: 'mend',
      moves: [
        { key: 'light', name: 'Temple-bell toll', kind: 'ring', every: 2.4, wind: 0.5, reach: 70, k: 1, r: 150, fx: { slow: 1 } },
        { key: 'heavy', name: 'Thousand-petal light', kind: 'heal', every: 10, wind: 1.4, reach: 300, k: 0, r: 300, fx: { heal: 0.22 } },
        { key: 'third', name: 'Lotus ray', kind: 'beam', every: 12, wind: 1.6, reach: 900, k: 4.5, w: 45 },
      ],
      how: 'Beat every lord of World 10.',
      lore: 'A temple giant of bronze gone green with age, a bell ringing in its open chest. Its crown is a lotus bud that opens when it calls down the light, and everyone near it is mended by the petals that fall.',
    },
    // ---- World 11's five (Sam: "mutant earth species giants ... resembling kind of a human shaped
    // giant but part harpy eagle mutant for example with wings, really cool but scary looking ...
    // maybe the stats can be more balanced, with different resistance or increased damage to certain
    // enemy types"). A little better than World 10's, up with the Land of the Giants' best.
    rhino_bulwark: {
      id: 'rhino_bulwark', name: 'Rhino Bulwark', rarity: 'LEGENDARY', element: 'EARTH', role: 'Titan', hp: 150, atk: 40, spd: 1.4, passive: 'deflect',
      moves: [
        { key: 'light', name: 'Horn hook', kind: 'melee', every: 1.8, wind: 0.45, reach: 70, k: 1 },
        { key: 'heavy', name: 'Stampede', kind: 'pounce', every: 8, wind: 1.1, reach: 320, k: 3, r: 130, fx: { knock: 120, stun: 0.6 } },
      ],
      how: 'Earn every star in World 10.',
      lore: 'A giant in the armoured hide of a rhinoceros, plated across the shoulders and scarred across the chest. Arrows and spells glance off its plates and go back the way they came, and its horn grows longer with every year it keeps charging.',
    },
    silverback: {
      id: 'silverback', name: 'Silverback', rarity: 'GODLY', element: 'EARTH', role: 'Titan', hp: 140, atk: 46, spd: 1.6,
      bane: { roles: ['brute', 'tank', 'boss', 'mutant'], k: 1.5, word: 'brutes, tanks, mutants and bosses' },
      moves: [
        { key: 'light', name: 'Hammer fists', kind: 'melee', every: 2, wind: 0.5, reach: 75, k: 1.1 },
        { key: 'heavy', name: 'Chest-beat', kind: 'ring', every: 9, wind: 1.3, reach: 90, k: 2.4, r: 230, fx: { stun: 1, haste: 5 } },
      ],
      how: 'Beat Odin, the Allfather (World 11, level 20), with every one of your coins still there.',
      lore: 'Half a gorilla and twice the size of any, with arms like old oaks and a saddle of silver fur. It picks out the biggest thing on the field and beats its chest at it, and the beasts behind it fight faster for the sound.',
    },
    cobra_matriarch: {
      id: 'cobra_matriarch', name: 'Cobra Matriarch', rarity: 'DARK_MATTER', element: 'VOID', role: 'Titan', hp: 125, atk: 50, spd: 1.4,
      resist: { types: ['spirit', 'frost', 'shock', 'fire', 'poison'], k: 0.55, word: 'magic of every kind' },
      bane: { roles: ['caster', 'ranged'], k: 1.4, word: 'casters and archers' },
      moves: [
        { key: 'light', name: 'Venom spit', kind: 'throw', every: 2.2, wind: 0.5, reach: 520, k: 1, fx: { slow: 1.5 } },
        { key: 'heavy', name: 'Hood of dread', kind: 'cone', every: 9, wind: 1.4, reach: 360, k: 3.4, arc: 0.9, fx: { stun: 1.2 } },
      ],
      how: 'Earn every star in World 11.',
      lore: 'A serpent queen on two legs, emerald and gold, with a hood that spreads wider the angrier she gets. Spells wash off her scales, and she spits at the ones who cast them from far away.',
    },
    mantis_reaver: {
      id: 'mantis_reaver', name: 'Mantis Reaver', rarity: 'DARK_MATTER', element: 'WIND', role: 'Titan', hp: 115, atk: 55, spd: 3,
      bane: { roles: ['runner', 'swarm', 'grunt'], k: 1.5, word: 'swarms, runners and foot soldiers' },
      moves: [
        { key: 'light', name: 'Scythe flurry', kind: 'sweep', every: 1.2, wind: 0.3, reach: 80, k: 0.8, arc: 1.6 },
        { key: 'heavy', name: 'Reaping arc', kind: 'sweep', every: 7, wind: 1.0, reach: 170, k: 3.2, arc: 3.0, fx: { slow: 1 } },
      ],
      how: 'Beat every god of World 11.',
      lore: 'A praying mantis grown to the height of a hill and stood up like a man, with scythes folded along its forearms. It is faster than anything its size has a right to be, and it reaps the little ones in rows.',
    },
    harpy_sovereign: {
      id: 'harpy_sovereign', name: 'Harpy Sovereign', rarity: 'COSMIC', element: 'WIND', role: 'Titan', hp: 150, atk: 52, spd: 2.2,
      resist: { ranged: true, k: 0.5, word: 'arrows, bolts and spells from afar' },
      bane: { roles: ['ranged', 'caster'], k: 1.4, word: 'archers and casters' },
      moves: [
        { key: 'light', name: 'Talon rake', kind: 'melee', every: 1.7, wind: 0.4, reach: 80, k: 1 },
        { key: 'heavy', name: 'Sky-dive', kind: 'pounce', every: 8, wind: 1.2, reach: 520, k: 3.6, r: 140, fx: { stun: 0.8 } },
        { key: 'third', name: 'Gale of wings', kind: 'cone', every: 11, wind: 1.2, reach: 380, k: 2, arc: 1.2, fx: { knock: 140 } },
      ],
      how: 'Beat Odin, the Allfather, at the end of World 11.',
      lore: 'A harpy eagle made giant and stood upright, with wings wide enough to shade a village and full of stars. Its crest rises like a crown when it is angry, and nothing that shoots at it from afar is safe once it has seen them.',
    },
  };
  const TITAN_ORDER = ['rumblebelly', 'lotus_colossus', 'daidara', 'rhino_bulwark', 'silverback', 'cobra_matriarch', 'mantis_reaver', 'harpy_sovereign'];
  /**
   * 1.7 (Sam, 8 Dec): beasts of one form beyond even the titans, each fought like a giant on its own
   * clocks but with stats, cost and size of its own. unparalleled.js adds Elyrion here.
   */
  const UNIQUE = {};
  const addUnique = (g) => { UNIQUE[g.id] = g; };

  const PASSIVES = {
    mend: ['Gilded mend', 'It mends itself all the time, a little faster when nothing has hit it for a moment.'],
    thorns: ['Thorns', 'Anything that strikes it up close is hurt in return.'],
    stoneskin: ['Stoneskin', 'Every blow on it does a third less.'],
    shellup: ['Stone sleep', 'Once a battle, badly hurt, it curls up under its mountain and takes almost nothing for five seconds.'],
    deflect: ['Deflect', 'Arrows, bolts and spells from afar do two fifths less to it, and part of each one goes back at whoever fired it.'],
  };

  // ------------------------------------------------------------------ templates
  const BUILT = new Set();
  function build() {
    if (typeof BEAST_TEMPLATES === 'undefined') return;
    for (const s of SPECIES) for (let tier = 1; tier <= 20; tier++) {
      const id = idOf(s.id, tier);
      if (BUILT.has(id)) continue;
      BUILT.add(id);
      BEAST_TEMPLATES[id] = {
        id, name: s.name, tier, rarity: s.rarity, element: s.element, system: 'giants',
        baseCps: Math.round(5000 * Math.pow(3.2, tier - 1) * RARITY_CPS[s.rarity]),
        cost: 0, lore: s.lore, giant: { species: s.id, stage: stageOf(tier) },
        evolutions: tier < 20 ? [{ to: idOf(s.id, tier + 1), weight: 100 }] : [],
        svgParams: { body: 'golem', eyes: 'cute', color: ['#ffffff', '#888888'] },
      };
    }
    for (const g of Object.values(TITANS)) {
      if (BUILT.has(g.id)) continue;
      BUILT.add(g.id);
      // (Like the Starborn: never merges or goes in an incubator, earns in any meadow, drawn by limited.js.)
      BEAST_TEMPLATES[g.id] = { id: g.id, name: g.name, tier: 20, rarity: g.rarity, element: g.element, baseCps: 3e22, lore: g.lore, how: g.how,
        cost: 0, evolutions: [], system: 'relic', relic: true, limited: true, titan: true, giant: { titan: true }, motion: 'walk',
        svgParams: { body: 'relic', eyes: 'normal', color: '#ffffff', glow: true } };
    }
  }
  build();

  const T = (id) => (typeof BEAST_TEMPLATES !== 'undefined' ? BEAST_TEMPLATES[id] : null);
  const isGiant = (id) => !!(T(id) || {}).giant;
  const isTitan = (id) => !!TITANS[id];
  const dataOf = (id) => { const t = T(id); if (!t || !t.giant) return null; return t.giant.unique ? UNIQUE[id] || null : t.giant.titan ? TITANS[id] : BY_ID[t.giant.species]; };

  // ------------------------------------------------------------------ numbers
  /** Its points: tier, rarity, the comet's fifteen, its prestige (up to ten) and two for Colossal. */
  function points(id, prestige = 0) {
    const t = T(id);
    return Math.max(0, t.tier - 1) + (RARITY_PTS[t.rarity] || 6) + 15 + Math.min(prestige || 0, 10) + (t.tier >= 16 ? 2 : 0);
  }
  /** Its health and attack in points. */
  function core(id, prestige = 0) {
    const d = dataOf(id);
    if (!d) return null;
    if (TITANS[id] || UNIQUE[id]) return { hp: d.hp, atk: d.atk };
    const P = points(id, prestige);
    return { hp: Math.round(P * d.hpK), atk: Math.max(1, Math.round(P * d.atkK)) };
  }
  /** Its moves with their damage in points (pts). */
  function moves(id, prestige = 0) {
    const d = dataOf(id), c = core(id, prestige);
    if (!d) return [];
    return d.moves.map((m) => ({ ...m, pts: Math.round(c.atk * m.k * 10) / 10 }));
  }
  /** The mean damage of one of its hits over a minute of fighting (moves that do no damage left out). */
  /** Rounded to the nearest whole number (Sam, 3 Dec: no decimals on the stats). */
  const whole = (x) => Math.round(x);
  function meanHit(id, prestige = 0) {
    let n = 0, sum = 0;
    for (const m of moves(id, prestige)) { if (!m.k) continue; const c = 60 / m.every; n += c; sum += c * m.pts; }
    return n ? Math.round((sum / n) * 10) / 10 : 0;
  }
  /** Its stats for cards: ATK the mean hit, HP, SPD and RNG from its longest reach. */
  function stats(id, prestige = 0) {
    const d = dataOf(id), c = core(id, prestige);
    if (!d) return null;
    // (A pounce does not count: it carries the giant to its target rather than reaching from afar.)
    const reach = Math.max(...d.moves.filter((m) => m.kind !== 'pounce').map((m) => (m.reach != null ? m.reach : m.r || 0)));
    // (Sam, 3 Dec: no decimals on the stats, each rounded to the nearest whole number.)
    return { atk: whole(meanHit(id, prestige)), hp: c.hp, spd: whole(d.spd), rng: Math.max(1, Math.round(1 + (reach - 34) / 20)) };
  }
  /** Units a second (a beast at SPD 1 walks 70): giants lumber. */
  // (1.7: a one-of-a-kind giant may have a speed of its own: Elyrion runs as fast as the fastest beasts.)
  const speedOf = (id) => { const d = dataOf(id); return d ? (d.speed || Math.round(30 + 15 * d.spd)) : 60; };
  /** Its radius in battle: 92 to 110 by stage, a titan 115 (the biggest beast before them was 90). */
  const radiusOf = (id) => { const t = T(id); if (!t || !t.giant) return 60; return t.giant.unique ? (UNIQUE[id] || {}).radius || 115 : t.giant.titan ? 115 : 86 + 6 * t.giant.stage; };
  /**
   * Sam (3 Dec): a giant costs more mana and rests longer than any other beast. The dearest before
   * them was a Tier 20 comet beast, 20 mana and 25 seconds; a giant costs 21 (Tier 1) to 30 (Tier 20)
   * and rests 27 to 40 seconds, a titan 30 mana and 40 seconds.
   */
  const costOf = (id) => { const t = T(id); if (!t) return 21; if (UNIQUE[id]) return UNIQUE[id].cost || 30; if (TITANS[id]) return 30; return 21 + Math.floor((t.tier - 1) / 2); };
  const cooldownOf = (id) => { const t = T(id); if (!t) return 27; if (UNIQUE[id]) return UNIQUE[id].cooldown || 40; if (TITANS[id]) return 40; return 26 + Math.round(t.tier * 0.7); };
  /** "every 3 s", "every 2.5 s". */
  const secs = (x) => `${Math.round(x * 10) / 10} s`;

  // ------------------------------------------------------------------ owning them
  const has = (id) => typeof state !== 'undefined' && (state.unlockedBeasts || []).includes(id);
  const comFound = () => typeof state !== 'undefined' && (state.cometUnlocked || state.currentSolarSystem === 'comet');
  /**
   * A titan joins you, to battle with and in the Beastopedia. (Sam, 7 Dec: "only the beasts from rewards
   * that can be in the meadows go to it": a titan never hatches from an egg or merges, so it no longer
   * goes on the Prime meadow, as it did before. One already on a meadow stays there.)
   */
  function grantTitan(id) {
    if (!TITANS[id] || typeof state === 'undefined') return;
    const G = state.titans || (state.titans = {});
    if (G[id]) return;
    G[id] = Date.now();
    if (typeof checkDiscovery === 'function') checkDiscovery(id);
    if (typeof saveGame === 'function') saveGame();
  }
  /**
   * The shop's card for Rumblebelly (Sam: 100,000 shards, in the shop as soon as the comet is found).
   * Returns the card, or null if it is not for sale here (not found yet, or already yours).
   */
  function shopCard(onBought) {
    if (!comFound() || typeof document === 'undefined') return null;
    const g = TITANS.rumblebelly, own = has(g.id) || !!(state.titans || {})[g.id];
    if (own) return null;
    const shards = state.cometShards || 0;
    const card = document.createElement('div');
    card.className = 'shop-card giant-shop-card';
    const shard = typeof COMET !== 'undefined' ? COMET.shardSvg() : '';
    card.innerHTML = `<div class="shop-card-icon giant-shop-icon">${svg(g.id)}</div><div class="shop-card-info"><div class="shop-card-name">${g.name} <span class="giant-tag">Giant</span></div><div class="shop-card-desc">A Godly giant for the Mutant Worlds. It throws a rock every 3 seconds and slams its long arms down every 10.</div><div class="shop-card-meta">${shard}<span>You have ${typeof formatNumber === 'function' ? formatNumber(shards) : shards} shards</span></div></div><button class="shop-buy-btn" data-cost="${g.price}" data-shards="1" ${shards >= g.price ? '' : 'disabled'}>${shard} ${typeof formatNumber === 'function' ? formatNumber(g.price) : g.price}</button>`;
    const btn = card.querySelector('button');
    const buy = () => {
      if ((state.cometShards || 0) < g.price || has(g.id) || (state.titans || {})[g.id]) return;
      const go = () => {
        if ((state.cometShards || 0) < g.price) return;
        state.cometShards -= g.price;
        grantTitan(g.id);
        if (typeof onBought === 'function') onBought();
      };
      if (typeof askConfirm === 'function') askConfirm(`Buy ${g.name}?`, `${g.name} costs ${typeof formatNumber === 'function' ? formatNumber(g.price) : g.price} comet shards. He joins you for good and battles in World 7 and beyond.`, 'Buy him', go, '#ffb08a');
      else go();
    };
    if (typeof onTap === 'function') onTap(btn, buy); else btn.addEventListener('click', buy);
    return card;
  }

  // ------------------------------------------------------------------ pictures
  const svgCache = new Map();
  /**
   * A picture of a giant on a canvas `px` square (feet near the bottom, the whole of it in view), with
   * its rarity's glow round its outline (a titan's gold), as a comet beast's picture has (Sam, 4 Dec:
   * on a battle card a dark giant was lost against the card).
   */
  function canvasFor(id, px, glow = true) {
    const raw = document.createElement('canvas'); raw.width = raw.height = px;
    const g = raw.getContext('2d');
    const t = T(id);
    if (!t || typeof GIANT_ART === 'undefined') return raw;
    g.translate(px / 2, px * 0.93);
    const sp = t.giant.titan ? id : t.giant.species, st = t.giant.titan ? 4 : t.giant.stage;
    // (Every stage drawn as big as a Colossal one in pictures, as the comet's.)
    GIANT_ART.draw(g, sp, st, { t: 1.3 }, (px * 0.78 * GIANT_ART.fit(st)) / GIANT_ART.stageK(st) / GIANT_ART.scaleOf(sp));
    if (!glow) return raw;
    const c = document.createElement('canvas'); c.width = c.height = px;
    const ctx = c.getContext('2d');
    // (1.7, Sam 8 Dec: a one-of-a-kind giant glows in many colours, not one, so it never looks Godly:
    // violet and green either side, a red comet's glow above and blue all round.)
    if (t.giant.unique && t.unparalleled) {
      for (const [col, blur, dx, dy] of [['rgba(160,100,255,0.95)', 0.1, -0.018, -0.006], ['rgba(70,255,170,0.95)', 0.09, 0.018, 0.008], ['rgba(255,60,80,0.9)', 0.06, 0, -0.02], ['rgba(255,210,100,0.8)', 0.045, -0.01, 0.014], ['rgba(80,200,255,0.95)', 0.035, 0, 0]]) {
        ctx.shadowColor = col; ctx.shadowBlur = px * blur; ctx.shadowOffsetX = px * dx; ctx.shadowOffsetY = px * dy; ctx.drawImage(raw, 0, 0);
      }
      ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
    } else {
      ctx.shadowColor = t.giant.titan && !t.tale ? 'rgba(255,214,120,0.95)' : ((typeof RARITIES !== 'undefined' && RARITIES[t.rarity]) || {}).glow || 'rgba(255,255,255,0.7)';
      ctx.shadowBlur = px * 0.08; ctx.drawImage(raw, 0, 0);
      ctx.shadowBlur = px * 0.035; ctx.drawImage(raw, 0, 0);
    }
    ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.drawImage(raw, 0, 0);
    return c;
  }
  function svg(id) {
    if (typeof document === 'undefined') return '';
    if (!svgCache.has(id)) svgCache.set(id, `<svg viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="overflow:visible"><image href="${canvasFor(id, 192).toDataURL('image/png')}" x="0" y="0" width="100" height="100"/></svg>`);
    return svgCache.get(id);
  }

  // ------------------------------------------------------------------ what the Beastopedia shows
  /** Its moves: each one's damage and how often (Sam: no explanation needed). */
  function movesHtml(id, prestige = 0) {
    const ms = moves(id, prestige);
    if (!ms.length) return '';
    const word = { light: 'Light', heavy: 'Heavy', third: 'Third', ultimate: 'Ultimate' };
    return `<div class="giant-moves">${ms.map((m) => `<div class="giant-move ${m.key}"><span class="gm-key">${word[m.key] || m.key}</span><span class="gm-name">${m.name}</span><span class="gm-dmg">${m.k ? `⚔ ${whole(m.pts)}` : `✚ ${Math.round((m.fx.heal || 0) * 100)}%`}</span><span class="gm-every">⏱ ${secs(m.every)}</span></div>`).join('')}</div>`;
  }
  function passiveHtml(id) {
    const d = dataOf(id);
    if (!d) return '';
    const out = [];
    if (d.passive && PASSIVES[d.passive]) { const p = PASSIVES[d.passive]; out.push(`<b>${p[0]}</b> (always): ${p[1]}`); }
    // (1.7, the titans: what it shrugs off and what it is made to hunt.)
    if (d.resist) out.push(`<b>Resists</b> (always): ${d.resist.word} do ${Math.round((1 - d.resist.k) * 100)}% less to it.`);
    if (d.bane) out.push(`<b>Hunter</b> (always): it does ${Math.round((d.bane.k - 1) * 100)}% more to ${d.bane.word}.`);
    // (1.7, Elyrion: what its four attacks do beyond their damage.)
    if (d.notes) out.push(d.notes);
    return out.join(' ');
  }
  /** How many giants you have found (a species at any tier, and each titan), of how many. */
  function count() {
    const found = SPECIES.filter((s) => { for (let t = 1; t <= 20; t++) if (has(idOf(s.id, t))) return true; return false; }).length + TITAN_ORDER.filter(has).length;
    return { found, total: SPECIES.length + TITAN_ORDER.length };
  }
  function beastopedia(grid) {
    // (Sam, 3 Dec: in rarity order, Super Rare to Cosmic, each titan among the giants of its rarity.)
    const head = document.createElement('div');
    head.className = 'beastopedia-section-head giant-section-head';
    head.dataset.comet = '1'; head.dataset.pediaTail = 'giants';
    const best = (sp) => { for (let t = 20; t >= 1; t--) if (has(idOf(sp, t))) return t; return 0; };
    const tally = count();
    head.innerHTML = `<div><span class="giant-dot"></span><span>The Giants</span></div><span class="comet-count">${tally.found} / ${tally.total}</span>`;
    grid.appendChild(head);
    const note = document.createElement('div');
    note.className = 'comet-section-note';
    note.dataset.comet = '1'; note.dataset.pediaTail = 'giants';
    note.textContent = 'Slow, huge and very hard to stop, giants battle in the Mutant Worlds. Rumblebelly can be bought with comet shards, the other titans are won in Worlds 10 and 11, and the rest live in the Land of the Giants, which opens at comet prestige 5.';
    grid.appendChild(note);
    const sub = document.createElement('div');
    sub.dataset.comet = '1'; sub.dataset.pediaTail = 'giants';
    sub.className = 'beastopedia-grid';
    const rarity = (r) => (typeof rarityHtml === 'function' ? rarityHtml(r) : r);
    const card = (id, n, got, name, extra) => {
      const t = T(id), r = (typeof RARITIES !== 'undefined' && RARITIES[t.rarity]) || {};
      const el = document.createElement('div');
      el.className = `beastopedia-card giant-card ${got ? '' : 'locked'}`;
      el.setAttribute('data-id', id);
      el.innerHTML = `${got && typeof ELEMENT_ICON !== 'undefined' && ELEMENT_ICON[t.element] ? `<span class="pedia-elem">${ELEMENT_ICON[t.element]}</span>` : ''}<div class="beastopedia-card-num"><span>#${String(n).padStart(2, '0')}</span><span class="beastopedia-card-rarity rarity-${t.rarity.toLowerCase()}" style="color:${r.color || '#fff'}; font-weight:bold; font-size:8px; text-transform:uppercase;">${rarity(t.rarity)}</span></div>
        <div class="beastopedia-card-icon ${got ? '' : 'comet-shadow'}">${svg(id)}</div>
        <div class="beastopedia-card-name" style="font-size:9px; margin-top:4px; text-align:center;">${got ? name : 'Unknown'}</div>${extra || ''}`;
      sub.appendChild(el);
    };
    const rank = (r) => { const i = RARITY_ORDER.indexOf(r); return i < 0 ? 99 : i; };
    const list = [...SPECIES.map((s) => ({ s, rank: rank(s.rarity), titan: 0 })), ...TITAN_ORDER.map((id) => ({ g: TITANS[id], rank: rank(TITANS[id].rarity), titan: 1 }))];
    list.sort((a, b) => a.rank - b.rank || a.titan - b.titan);
    let n = 1;
    for (const e of list) {
      if (e.g) { const g = e.g, got = has(g.id); card(g.id, n++, got, g.name, got ? '<div class="comet-card-tier">Titan</div>' : `<div class="limited-how">${g.how}</div>`); continue; }
      const s = e.s, tier = best(s.id), id = idOf(s.id, Math.max(1, tier));
      card(id, n++, !!tier, s.name, tier ? `<div class="comet-card-tier">T${tier} · ${STAGE_WORD[stageOf(tier)]}</div>` : '');
    }
    grid.appendChild(sub);
  }

  return { SPECIES, BY_ID, TITANS, TITAN_ORDER, UNIQUE, addUnique, PASSIVES, STAGE_WORD, stageOf, idOf, isGiant, isTitan, dataOf, points, core, moves, meanHit, stats, speedOf, radiusOf, costOf, cooldownOf, grantTitan, shopCard, canvasFor, svg, movesHtml, passiveHtml, beastopedia, count, secs, build };
})();
if (typeof window !== 'undefined') window.GIANTS = GIANTS;
