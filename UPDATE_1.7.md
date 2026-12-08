# Merge Beasts 1.7: Giants, the Land of the Giants and World 10

Branch `update-1.7` (from update-1.6 at a6fceaf, so it carries the 1.6.2 work: World 7's chest and the
Anchor fix). Every commit on it is `[skip ci]` until Sam says to build. Read this first when resuming.

## Sam's brief (3 Dec 2026), in short

1. **Fix:** buying comet eggs with shards could be tapped again and again. It took the shards, but past
   the field's limit the eggs never came.
2. **Shards buy two more things.** A comet egg with a guaranteed Tier 10 comet beast for 5,000 shards
   (the rarity odds stay the same), and, for 100,000 shards, a Godly **giant**. The giant can be bought
   from the shop as soon as the comet is unlocked. It slams with its long arms every 10 seconds (a
   large area) and throws a rock from the ground every 3 seconds (one target).
3. **Giants, a new kind of beast** (in the spirit of the big, slow, heavy-hitting giants of Battle Cats,
   but super colourful and our own designs). They are slow and have a lot of health. Some hit very hard
   but seldom, some have huge range, and their attacks and timings differ from giant to giant. Each one
   has a light attack and a heavy attack on their own clocks. Their Attack stat is the mean damage of a
   hit: three light hits of 20 and one heavy of 50 in ten seconds read 110 / 4. The Beastopedia shows
   each giant's light and heavy damage and how many seconds each takes, with no explanation. They are
   bigger than every beast in the game now, Super Rare to Cosmic, the next step after comet beasts and
   World 9, so stronger but more strategic (one an awful-range meat shield, another a glass cannon...).
4. **The Land of the Giants**, a fourth world for beasts that opens at **comet prestige 5** and works
   exactly like the comet: giant eggs, the comet's rarities, shards buy giant eggs. Music later.
   Most giants come from challenges and achievements; the Godly one from shards.
5. **World 10**, a new kind of battle: the enemy's space base, three towers like Clash Royale's. You
   damage the towers while defending your coin pile. Each tower has a defender that hits beasts near it
   or attacking it, and each is a spawn point, at its own rates and times. Japanese mythic warriors and
   gods; varied sizes, many bosses, peons with different abilities, styles and **rates of attack** (the
   emphasis). Harder than World 9 (high comet beasts may win the early levels). A different colour for
   its theme and stars. Enemy danger shown by Japanese-warrior-themed marks, 1 to 5, scary but well
   drawn. More achievements, some beasts from hard ones. Opens at **250 stars**. Music later.
6. Sam asked: should some achievements be a grind of hard random challenges across Worlds 1 to 9?
7. Art and animation at least on par with the comet and World 9. Keep play-1.6.html (the maxed-out
   sandbox) current.

## Decisions (made here; Sam can change any)

- **Egg buying (1):** a bought egg goes into the comet's egg bank, which already lets eggs fall only
  when the meadow has room. No egg is ever lost and there is no limit; the card says how many wait.
- **Tier 10 egg (2):** 5,000 shards, its own look (a silver egg with a "10" band), hatches at exactly
  Tier 10 by the ordinary egg's rarity odds. It waits in the bank too (state.cometEggBank10).
- **Two kinds of giant.** The Land of the Giants' **sixteen egg species**, each Tiers 1 to 20 in four
  life stages (like the comet), Super Rare to Cosmic (3/3/3/2/2/3: the Dusk Courser made a third
  Legendary). And **five
  titans** won outside the eggs (like the Starborn: one form, fixed stats, no prestige): the Godly one
  bought for shards, and four from World 10 and the Trials. Giants battle in Worlds 7 to 10.
- **Giant attacks:** each giant has a light move and a heavy move (some a third), each on its own clock
  with its own reach and shape (melee, thrown rock, lobbed shot, beam, ring around itself, sweep in
  front, cone, chain). Damage is in attack points (1 point = 3 damage, as for every beast). Its A stat
  on cards is the mean damage of a hit over a minute of fighting.
- **Size:** a giant's radius in battle is 92 to 115 (the biggest beast now is 90), drawn bigger still;
  on the meadow a giant's box is never under 130 px, and a fifth bigger than its tier's (at first
  45% bigger, which at Tier 20 covered most of the meadow).
- **Cost and rest (Sam, 3 Dec):** giants cost more mana and rest longer than any beast: 21 to 30 mana and
  27 to 40 s by tier (a titan 30 and 40; the most before was 20 and 25). Giants battle in Worlds 7 up.
- **Stats (Sam, 3 Dec):** a giant's stats are whole numbers, each rounded to the nearest.
- **Longer reaches (Sam, 3 Dec: "some can have even greater range").** The arena is 2,000 long, with
  1,760 between the piles. Starweaver's Star needle reaches 1,000 and its Falling star 1,300 (it can
  hit what stands at the enemy's pile); Sunhollow's barrage 650 and Noonday ray 950; Stormstilt's
  Lightning flick 800; Rimewraith's Comet hurl 480; Cinderhusk's lobs 450. A giant's RNG on cards
  comes from its longest reach, so Starweaver reads RNG 64 and Sunhollow 47.
- **A fast giant (Sam, 3 Dec: "super fast speed with cool animation but lower stats like range").**
  The Dusk Courser runs at 120 (other giants 45 to 57, a beast at SPD 1 at 70), has the least health
  of the giants (hpK 1.0) and only claws: RNG 1. Its heavy move, Pounce, carries it to its target, so
  a pounce does not count towards RNG. It gallops when it runs, and its pounce is a crouch, a leap
  high into the air (its shadow stays on the ground, two fading copies trail it) and a landing on
  everything within 110.
- **Pick 6 (Sam, 3 Dec).** Giants are in the deck picker in Worlds 7 up, with a "🗿 Giants" choice in
  the rarity filter and "🗿 Giant moves" in the attack filter (both shown only when you own a giant).
- **Beastopedia order (Sam, 3 Dec: "rarities in order").** The giants go Super Rare to Cosmic, the
  titans among their rarity (Rumblebelly with the Godly ones). Prime and Low Gravity sorted rarity by
  its name within a tier, which put Legendary and Godly before Rare at Tiers 14 and 15 and Dark
  Matter before Legendary at Tier 20; they now go Common to Dark Matter.
- **Trials (6): yes.** Three Trials at a time, each a level from Worlds 1 to 9 with a twist (Tier 8 and
  under only, no specials, one element only, three beasts, beat it in 60 s, no comet beasts...). A won
  Trial is a Trial mark and a new Trial comes. Marks unlock achievements; two titans come from them.
- **World 10, "The Celestial Shogunate":** a citadel of Japanese mythic warriors and gods afloat among
  the stars. Two gate towers (yagura) and the keep (tenshu). The keep's gate is barred until a gate
  tower falls; the keep falling wins. Your coin pile emptied loses. Each tower has a defender on it
  (an archer that fires fast, a priest whose talismans slow, the keep's great drum and bow) and sends
  out its own enemies on its own clock. Stars in **vermilion and gold**. Danger marks are oni masks.
- **World 10's unlock:** 250 stars (there are 300 in Worlds 1 to 9).
- **World chests (Sam, 4 Dec: "world 8 and 9 shouldnt give tier 20 cosmics, too OP, world 10 chest
  can however").** World 8's chest was The Ouroboros at Tier 20 and World 9's The Architect at Tier
  20. Each is now a premium crate like World 7's, which hatches on the comet at Tier 8 or higher
  (World 8) or Tier 10 or higher (World 9). World 10's chest is a Cosmic comet beast at Tier 20.
- **Comet fusion (Sam, 4 Dec: "keep it as a coin flip").** When two comet beasts of the same rarity
  fuse, which one the new beast becomes is a coin flip; the rarer one wins otherwise. Sam had seen
  Chrononaut again and again, but the rule tested at 50/50 over many fusions, so nothing changed.
- **World 10's field stays 1000 by 2000.** The brief asked for a bigger map. The field is the same
  size as every other world's because the whole game (the engine, the camera, the zones, the
  simulator's calibration) is built round it, and the siege fits in it with room: the gate towers stand
  at 640, the keep behind them at 400, and the courtyard path runs down to your end. If it feels
  cramped in play, lengthening it is a contained job and can be done later.
- **The keep stands behind the gate towers, drawn at four fifths of its size.** At y 250 and full
  size its upper roofs rose off the top of the field, behind the header.
- **Danger marks are samurai war masks** (one to five): a black kabuto with gold horns and rim,
  vermilion flaps and a snarling red face. The first drawing, an oni face, read as a cute devil emoji.
- **The war council (Sam, 4 Dec: "if its towers are in trouble it can release more defensive troops,
  if it wants to counter it can go with speed and flank a side i might not have many or any beasts
  on, or it could attack and defend, counter, many different balanced attack types").** On top of
  each tower's own warriors, the Shogunate looks at the field every three seconds and gives orders.
  A tower under attack calls out guards, who fight off whatever attacks it and, once all is quiet,
  march on your coins. Quick raiders run down whichever side has the fewest of your beasts. It sends
  hunters (tengu, kusarigama, shinobi) after a line of shooters, archers and gunners against a line
  of brawlers, and giant-breakers against giants. When your end of the field is bare it charges
  straight down the middle at your coins, and otherwise it sends out mixed war bands. It weighs the
  orders that make sense and draws one, less likely to repeat itself, so it switches tactics. Orders
  come every 11 seconds or so in the first level and every 6 in the last, in squads of three to six.
  Each order is announced in a banner, and a raid or a charge shows a column of arrows down its lane.
  The first version gave an order every 15 to 8 seconds in squads of two to four; in a test the
  field was empty of enemies at 26 seconds, which was Sam's complaint, so it was made faster.

## Giants roster (designs are ours; gaunt and scary, colourful, each a body type of its own)

Sam, 3 Dec, on the first round-and-cute drawings: "they all look like reskins, too cartoon like", he
wanted them scary like Battle Cats' Nekolugas, with phases. Then on the redraw: "better, some can be
thicker with different shape and size". So they are redrawn on one rig whose four stages are four
postures (Little curled up hugging its knees, Young squatting on its knuckles, Grown stooped, Colossal
towering), unfolding to strike and sinking back; and each species has a body type and size of its own.
Every design is original: none has a cat's head or copies a Battle Cats or Clash Royale character.

| Giant | Rarity | Element | Body | Role | Light | Heavy |
|---|---|---|---|---|---|---|
| Mournroot | Super Rare | Earth | hulking dead tree, mask, antlers | wall (taunts) | Root cudgel | Grave bloom ring |
| Bog Wader | Super Rare | Water | gaunt, heron legs, weed over its face | stomper | Sodden slap | Flood stomp ring |
| Cinderhusk | Super Rare | Fire | charcoal, furnace ribs, fire hair | lobber | Ember lob | Magma geyser |
| Pallid Saint | Ultra Rare | Light | tall porcelain doll, gold kintsugi, blade halo | brawler, Gilded mend | Hook claw | Judgement slam |
| Lampwight | Ultra Rare | Light | thin, lantern head, ragged cloak | healer | Lantern swing | Ghostlight |
| Briarbone | Ultra Rare | Earth | bones, brambles and roses | brawler (thorns) | Thorn jab | Bramble lash |
| Stormstilt | Legendary | Wind | stilt legs, thundercloud head | sniper | Lightning flick | Thunderclap ring |
| Geode Crawler | Legendary | Cosmic | heavy, on all fours, crystals, six eyes | tank (stoneskin) | Shard snip | Geode crush |
| Dusk Courser | Legendary | Wind | gaunt hound on all fours, bone mask, mane of dusk flames | sprinter (fastest) | Raking dash | Pounce |
| Sunhollow | Godly | Light | broad, a hole of sunlight for a face | artillery | Sunspot barrage | Noonday ray |
| Drumgut | Godly | Wind | pot-bellied war drum, stitched grin | drummer | Knuckle beat | War drum ring |
| Moonmaw | Dark Matter | Void | lean, crescent maw for a head | devourer | Crescent bite | Devour |
| Rimewraith | Dark Matter | Cosmic | yeti-bulky, fur hood, ram's horns | brawler | Comet hurl | Avalanche slam |
| Cairn Colossus | Cosmic | Earth | the biggest, a mountain on its back | the ultimate wall, Stone sleep | Stone fist | Earthquake ring |
| Starweaver | Cosmic | Cosmic | six thin arms, veil, one great eye | extreme range | Star needle | Falling star |
| Prismarch | Cosmic | Deity | heroic, a prism for a face | rainbow wall | Prism sweep | Rainbow ray cone |
| **Rumblebelly** (shop) | Godly | Earth | Sam's: rock every 3 s, long-arm slam every 10 s | rock toss | long-arm slam |
| Daidara (W10) | Cosmic | Deity | titan | | |
| Kintoki (Trials) | Legendary | Earth | | | |
| Raijū (Trials) | Dark Matter | Wind | | | |
| Lotus Colossus (W10) | Godly | Light | | | |

## Order of work and status

- [x] 1. Egg bank for bought eggs; the Tier 10 egg.
- [x] 2. Giants: data (giants.js), battle moves (battle_engine.js), art and animation (giants_art.js),
      Beastopedia section and stats, the shop titan for 100,000 shards.
- [x] 3. The Land of the Giants: the comet's machinery generalised to "egg worlds" (game.js, field.js).
- [x] 4. World 10: towers, defenders, spawns, the war council, enemies and bosses with art, war masks,
      levels, calibration.
- [x] 5. Achievements: Land of the Giants, Worlds 10 and 11, the Beastopedia collection. (Trials still to come.)
- [ ] 6. play-1.6.html, release notes, checks.
- [x] 7. World 11, the Nine Realms (Sam, 4 Dec): the gods of Norse myth, harder than World 10, open at 250 stars.
- [x] 8. World 11 calibration and hardening (all 20 levels, on the 6 Dec pathing; x1.32 to x2.13).
- [ ] 9. Challenge Dojo 1, the Island Sea (Sam, 8 Dec; plan in CHALLENGE_DOJOS.md): levels 1 to 8, the
      achievements and the seven reward beasts done; levels 9 to 20 to come.

## Log

- **3 Dec, step 1 done (1ec44f9).** Root cause: a bought egg went to the meadow, past the meadow's
  5-crate limit into the 5-slot queue, and past that it was simply dropped after the shards had gone.
  Now every bought egg goes into the egg bank (state.cometEggBank, and state.cometEggBank10 for the
  Tier 10 egg) and dropBankedEggs() lets one fall whenever the meadow has room. The same audit found
  eggs and crates lost in three more places, all fixed by unopenedOnField() and putBackUnopened():
  warping to another world, entering the Beast Hub, and closing the app (the save keeps a fieldStash).
  Ultimate Crates go back to the Ultimate count and battle crates to the battle queue. Tested
  headless: 15 egg taps and 2 Tier 10 taps spent exactly 11,800 shards and all 17 eggs hatched (two
  at Tier 10); warp, hub and reload all gave everything back; no errors.
- **3 Dec, step 2 under way.** giants.js (the fifteen species, Rumblebelly, moves, stats, shop card,
  Beastopedia section), battle_engine.js (giantTick: wind-up, strike, recovery for each move kind),
  battle.js (giant drawing, ground warnings for heavy moves, each move's effects), giants_art.js. Sam
  saw the first drawings and asked for scary, then for thicker and more varied, and both are done (see
  the roster). Tested headless: a World 7 battle with six giants (heavy moves telegraphed, Rumblebelly's
  long-arm slam landing, no errors); buying Rumblebelly (123,456 shards to 23,456 through the confirm,
  on the meadow, kept over a reload); the Beastopedia's giant section (16 cards, unknown ones dark).
  Sunhollow's heavy was renamed Noonday ray, as Solar flare is already a boss move and a special.
- **3 Dec, step 2 continued.** Sam: the body parts must join with no lines. Every giant is now one
  skin: legs, pelvis, waist, chest, neck and arms traced the same way round and filled as one shape
  (the outline round the whole, the shade, then each part's colour inside), so no part shows a seam
  where it meets another; arms and legs drawn in front leave out their own outline where they join.
  Then Sam's list: the Beastopedia in rarity order, giants in pick 6 with their filters, longer
  reaches, and a fast giant, the Dusk Courser (see the decisions). Also found and fixed: giants'
  pictures on battle cards and in the deck picker were the stand-in robot (art.js now paints them
  from giants_art.js). Tested headless: both giant sheets and a Dusk Courser sheet (stages, gallop,
  crouch, leap, landing); a World 7 battle where it ran at 120 and pounced 372 units for 250
  damage; the World 7 picker (the Giants filters list exactly the seven giants owned); the
  Beastopedia (17 giant cards Super Rare to Cosmic, Prime's Tiers 14 and 15 in rarity order); no
  errors.
- **4 Dec.** Sam: the giants' pictures did not show on their battle cards. They were there, but a
  card that cannot be afforded yet is greyed and dimmed, and the giants' dark bodies vanished into the
  dark card. A giant's picture now has its rarity's glow round it (gold for a titan), and a giant's
  card is dimmed less. World 8's and 9's chests became premium crates (see the decisions).
- **4 Dec, step 4: World 10, the Celestial Shogunate.** shogunate.js (the warriors, their rhythms,
  the towers and their defenders, the bosses' moves, the war council, the twenty levels),
  shogunate_art.js and shogunate_bosses_art.js (the drawings), and battle.js (the field, the ruins, the
  towers' health bars, the weather over each level, the shots, the order banners, the level card's
  towers and council rows, the samurai war masks, vermilion and gold stars). World 10 opens at 250
  stars. Sam saw the first test and asked where the enemies were, and for an enemy that defends,
  flanks and counters, so the war council was added (see the decisions). Difficulty: calibrated, then
  hardened against three decks (the reference deck, the best six old beasts and six comet beasts at
  the tier expected). Only the comet six ever wins. In 24 games the simulator's bot (no specials, no
  aiming) wins levels 1 to 5 two to five times, levels 6 to 14 one to four times, and levels 15 to 20
  once or twice. The enemy multipliers run from x1.28 to x2.21 (World 9's from x1.37 to x3.20, but
  World 10's warriors also come in far greater numbers). Tested in the browser: 10-9 with six Tier 20
  comet beasts placed only on the left; the council sent war bands, hunters after the shooters, a raid
  down the empty right flank (one reached the coins) and a charge down the middle, each with its
  banner; no errors. The titans Daidara and Lotus Colossus and World 10's achievements are step 5;
  World 10's music is still to come.
- **5 Dec, World 10 reworked, World 11 built.** Sam found World 10's towers far too slow to bring down,
  its warriors too small and too few, and wanted it harder than World 9 and needing high-tier comet
  beasts. The towers now have less health, the warriors vary in size with some big ones and come out in
  greater numbers, and the levels were hardened again (wins out of 24 for the reference bot: two to four
  on levels 1 to 5, one to three on 6 to 14, one or two on 15 to 20). The siege engine in shogunate.js
  became a function of the world (MUTANTS.SIEGE.world), so World 11 uses the same towers, council and
  rhythms with its own warriors, defenders and words, checked by a parity run that matched World 10
  before and after. World 11, the Nine Realms (asgard.js, asgard_art.js, asgard_bosses_art.js), is a
  siege of Asgard: two stave halls and Valhalla, twelve kinds of warrior from einherjar to norns, and
  eleven gods as bosses (Heimdall, Skaði, Týr, Loki, Freyja, Hel, Jörmungandr, Thor, Fenrir, Surtr and
  Odin on Sleipnir), each with moves of its own such as the Gjallarhorn freezing the field, the Bifröst
  burning along a line, Mjölnir thrown and Gungnir hurled. None of the designs copy any film or comic
  look, and no runes or co-opted symbols are used, only knotwork. Seiðr is a new damage type that dooms a
  beast to take a third more. Giants now resist or deflect some attacks and deal extra damage to some
  kinds of enemy (giants.js resist and bane, battle_engine.js). The battle screen has World 11's arena
  (snowy courtyard, pines, standing stones, braziers, the aurora), its world card, helm danger marks,
  its shots (spears, sorcery, frost arrows, axes, ravens, the hammer), the Bifröst drawn in bands, marks
  on doomed, raven-marked and fated beasts, and weather (aurora, rainbow sparks, ash). Worlds 10 and 11
  both open at 250 stars. World 10 has seven achievements and World 11 eight, their rewards including
  titans and giants. The hardest feats in the game are beating each world's level 20 boss with no
  giant in the six.
- **5 Dec, the Beastopedia counts every beast.** Sam: "remember to update total beasts at the top of the
  beastopedia". The top line now counts every section (208 beasts: both solar systems, the relics, the
  limited and Starborn beasts, the giants and titans, the comet species and the Folded Legends), from
  beastCollection() in game.js. Six collection achievements go with it, five for 25 to 175 beasts and
  The Complete Bestiary for every beast apart from the giants and the limited ones, which gives a Tier
  20 Prismarch giant. "Every Beast" (relics.js) counted the giants' 320 tiers by mistake and now counts
  the two solar systems only, as it says.
- **5 Dec, hatch boosts.** Sam: an essence boost is worth little on the comet or in the Land of the
  Giants. While you play an egg world, a reward's essence boost becomes a hatch boost for an hour, the
  three in turn: a tier leap (a 5% chance that a cocoon skips a tier), higher hatching (eggs hatch a tier
  higher) and rarer hatching (Dark Matter and Cosmic twice as likely from an egg). Bought premium eggs
  keep the odds the shop shows. Running boosts show in the boost pill at the top.
- **5 Dec, smaller things.** The merge arrow at the top of the screen is a full arrow now, not a
  triangle, so its direction reads at a glance. World 10 plays Sam's three Shogunate tracks (the boss
  track on boss levels) and the Land of the Giants plays its own; build.js has a slot for World 11's
  tracks once there are any.
- **6 Dec, Tier 20 rewards are the hardest to win, and none is given twice.** Sam: "some of the tier 20
  giants are way too easy to get as rewards from achievements, plus some of the chest achievements and
  other rewards give the same tier 20 giant". Every titan is a Tier 20 beast, and two came from easy
  feats. Rhino Bulwark is now the reward for every star in World 10 (which gave the Tier 18 Rimewraith,
  now the reward for ten World 11 wins). Silverback comes from a new feat, Not One Coin for the
  Allfather (beat Odin with every coin still there). Unbroken Shieldwall, a World 11 win with no coin
  lost, gives a Tier 16 Dusk Courser. Every Giant That Walks gave a Tier 20 Prismarch, the same as The
  Complete Bestiary, and gives a Tier 16 Moonmaw now. World 11's chest gave the Architect 20, which
  Every Star-Born (the comet) already gives, and gives the Ouroboros 20 instead. The Tier 20 egg giants
  are only on the three hardest feats. The comet's Tier 20s (shipped in 1.5) stay where they were,
  since every one of them is on a hard feat.
- **6 Dec, two of a kind can skip a tier.** Sam: in the comet and the Land of the Giants, two beasts of
  the same tier and the same species have an even chance of fusing two tiers up, so two Tier 3s of one
  kind may make a Tier 5 (game.js startCometFusion; never past Tier 20, and the Dark Matter pair that
  makes a Cosmic is untouched). A tier leap from a hatch boost does not add to a skip. Both intros say so.
- **6 Dec, beasts go round giants.** Sam: "cuz giants are large sometimes beasts get stuck behind them
  in battle and won't go around, so make sure beasts of all types always find a way around". A beast
  meeting a giant of its own side used to sidestep towards the enemy's side, chosen once, often the long
  way round a giant's body and against the push of the bodies, so the two held each other still while
  the beast dragged the giant along. Now (battle_engine.js roundAlly) a unit's way is bent round any one
  of its own standing across it, a giant or a beast stopped to fight, shoot or take coins, on the side it
  is already on, by heading for the point beside it, and never into another one standing there. A giant
  is no longer shoved along by its own beasts. In a test of a giant with four beasts behind it (240
  battles), time stuck behind the giant fell from 1.44 to 0.18 seconds a battle, and the beasts that
  never struck at all from 4 to none; behind a shooting beast, from 0.39 to 0.32.
- **6 Dec, World 11 tuned, and the balance after the pathing change.** The pathing change was checked on a
  sample of every world (54 levels, 12 games each, old engine against new): the reference six still wins
  every World 1 to 6 level it did, a six three tiers weaker wins a little more often in Worlds 1 and 4
  (its beasts now get their blows in), and the best deck's wins in Worlds 7 to 11 went from 38 to 40 of
  312 games, inside the noise of a world-by-world count, so Worlds 1 to 10 keep their tuning. World 11
  was hardened on the new engine, all 20 levels (tools/harden.mjs 11 in five groups); 11-2 and 11-8,
  which no deck won in the 24 checking games, were eased one 3% step (scratchpad floor11.mjs), then
  tools/hardjs.mjs wrote battle_hard.js. World 11 runs from x1.32 to x2.13 (Loki, 11-8).
- **6 Dec, giants go in the trash bin.** Sam: "can't seem to fit giants in the trash bin". A drop counted
  only when the dragged beast's middle came within 65 pixels of the bin's, but a dragged beast is kept
  inside the meadow, whose bottom edge stops at the top of the bar, and a Colossal giant is two thirds of
  a phone screen across, so with the meadow scrolled to its bottom its middle stayed about 180 pixels
  away. Now a drop counts when the finger is on the bin, or the beast's middle is near it as before
  (game.js overTrash), and the bin glows more strongly while a beast is held over it. A beast taken back
  out of the bin counts for the bin again only once the finger has left it: before, letting go of it
  without moving dropped it straight back in (for any beast, since it jumps to the finger on the bin).

- **6 Dec, the achievements tidied.** Sam: "make sure the subheadings have the correct achievements in like
  giant, comet and so on, and rewards for achievements that require other achievements to be earnt make
  sure they state which ones". The Battle tab's heading called Giants held the bosses of Worlds 7 and 8,
  not the giant beasts, and the Mutant Worlds' star and Old Ways achievements sat on the Comet tab. The
  bosses are now headed "The Mutant Worlds: the bosses" in the Battle tab, with "The Mutant Worlds: stars
  and the Old Ways" straight after them, and Worlds 10 and 11 and the Beastopedia come before Grand
  Master, which is last. The Comet tab holds only the comet's achievements, and a new Giants tab holds the
  Land of the Giants'. Grand Master now names the headings it needs, and says that the Mutant Worlds stars
  and Old Ways, Worlds 10 and 11 and the Beastopedia do not count (its test is unchanged). A limited
  beast's card says it is won by finishing all of its challenges. Four names were used twice and are
  renamed: World 8's giants are "Eleven Giants Fallen" (boss_1 keeps Giant Slayer), every World 7 star is
  "Stars of the Universal Mutants" (xeno_flawless keeps Untouchable), 25 Beastopedia beasts are "First
  Pages" (foes_50 keeps Field Notes) and the whole Beastopedia is "The Whole Beastopedia" (foes_all keeps
  Bestiary Complete). The Achievements button counted the comet's achievements but not the giants', the
  sieges' or the Beastopedia's, so its total was short; it now matches the sheet (115 in all).
- **6 Dec, the giants' four forms.** Sam: "like with the comet beasts, in beastopedia i should be able to
  click on the different 4 forms of the giant beasts and see the stats for each form at that tier, make
  sure the four versions show up in battle choose 6 menu too". A giant's Beastopedia page now has the
  same four stage tabs as a comet beast's (Little, Young, Grown and Colossal), each at the highest tier
  you have of that stage, or the top of the stage if you have not grown one, and the battle stats follow
  the tab (game.js updateCometStages). A titan has one form, so it has no tabs. The choose-6 list already
  held the four forms of each giant (the highest tier of each stage, as for comet beasts), but without
  the stage tag that comet beasts carry, so the four looked like one beast listed four times; each now
  carries its stage, and a titan says Titan.
- **6 Dec, the app version is 1.7.** A Codemagic build of main (version 1.6.1) was refused by App Store
  Connect because 1.6.1 is already approved and its version is closed to new builds (errors 90186 and
  90062). This branch was still marked 1.6.2 from the start of the 1.6.2 work, so MARKETING_VERSION is now
  1.7, and this commit is pushed without [skip ci] so that Codemagic builds the update for TestFlight.
- **7 Dec, World 10 level 7 froze after 20 seconds.** Every siege world's pose (the hook that tells the
  drawing what a tower or warrior is doing) ran on every unit, and World 11's looked up a World 10 gunner
  taking aim in World 11's own defenders, found nothing and threw, which stopped the battle's frame loop.
  Any World 10 level with a gunner could freeze the first time one took aim. The pose now keeps to its
  own world, as the other siege hooks already did (shogunate.js).
- **7 Dec, Worlds 10 and 11 a tenth harder.** Sam found them too easy, so every level's multiplier in
  tools/calib/hard.json (health, blows and speed) is ten per cent higher, and battle_hard.js is made
  again from it. The simulator's bot cannot judge this: with three Tier 20 giants in its six it won 6 of
  64 games over eight levels before and 1 of 64 after, far below what Sam does, so his play is the measure.
- **7 Dec, the coin-pile achievements of Worlds 10 and 11 are harder and give a Tier 1 giant.** "Not a
  Coin Taken" and "Unbroken Shieldwall" now need a level from level 11 on, won with every coin still
  there, and give Drumgut and the Dusk Courser at Tier 1 (they gave Tier 14 and Tier 16 for any level).
  They are recorded under a new key, flawlessLate, so an early level won before does not count.
- **7 Dec, a sixth mask in the foe wiki.** World 10's masks and World 11's helms now show halves and a
  sixth, the world's own mask or helm burning, as World 8's and 9's demon star does. World 10's first
  four lords keep five, the rest have five and a half and Hoshikage six; every god of World 11 has five
  and a half, Surtr and Odin six (battle.js ONI_PAST_FIVE).
- **7 Dec, ultimate eggs hatch at Tier 10 to 16** on the comet and in the Land of the Giants (they were
  Tier 10 to 13). The shop says so.
- **7 Dec, no plague for giants and comet beasts.** The titans live in the Prime meadow, where the
  plague spreads, and nothing kept it off them. Now giants (titans too) and comet beasts never catch it
  anywhere, nothing catches it on the comet or in the Land of the Giants, the sick no longer walk
  towards them, and a save with one sick is cured as it is laid out (game.js plagueProof).
- **7 Dec, the Beastopedia's last sections** are the comet's, then the Starborn, then the giants.
- **7 Dec, lag in Worlds 10 and 11.** Measured in a World 11 battle: drawing the enemies is about 85% of
  each frame (about 2,300 shapes a frame, 150 to 190 for each warrior and 500 for Valhalla), the game
  rules 7% and the hidden meadow very little. Three changes. During a battle the meadow does only what
  must go on (the incubators' clocks, twice a second), the particle layer stops, and the hidden meadow's
  CSS animations pause. The HUD writes only what has changed: it rewrote the clock, the star line and
  every card's timer every frame, which makes a phone lay the bars out again each time. And a phone
  that stays under about 40 frames a second for two seconds draws the battle a quarter less sharply, down
  to 1.25 times the screen's pixels at the least.
- **Still to come from Sam:** new music for World 11's battles and for the Land of the Giants.
- **7 Dec, The Architect at Tier 14.** Sam: "the tier 20 cosmic beasts for some of the achievements
  is too generous ... can be like tier 14 rewards", then, to make it clear, "it was the tier 20
  architect i was on about ... the one for finding all 15 comet beasts". Every Star-Born (all fifteen
  comet beasts found) now gives The Architect at Tier 14. The World 10 and 11 chests stay as they were,
  The Singularity Dragon and The Ouroboros at Tier 20. The chest cards now read the tier from the beast
  itself rather than always saying Tier 20.
- **7 Dec, the coin-pile giants at Tier 10.** Sam: "the unbroken shield wall reward should be tier 10
  not 1 ... other achievement not a coin taken should be a tier 10 too". Not a Coin Taken now gives
  Drumgut at Tier 10 and Unbroken Shieldwall the Dusk Courser at Tier 10.
- **7 Dec, reward beasts land on their own meadows.** Sam: "all comet beasts and giants when rewarded
  through an achievement spawn in their respective meadows, so even if ur not on that world, a giant
  rewarded will be waiting for u on that meadow". A comet beast or giant won from an achievement or a
  World chest still joins your collection, and now also lands on the comet's meadow or the meadow in
  the Land of the Giants (game.js deliverCometBeast). If you are on that meadow it appears at once. If
  you have been to that land before, it goes onto its saved meadow and earns there like the rest. If
  you have not been there yet, or are on it but in the Beast Hub or a battle, it waits in
  state.meadowGifts and comes onto the meadow as soon as you are on it (landMeadowGifts, from the game
  loop). The reward message says where it is. A full meadow still takes it. This undoes the 1.6.1 rule
  that sent reward comet beasts to the collection only, which was there because a high-tier one made
  the comet's first prestiges almost instant; since 1.6.1 the comet's prestige clears its meadow, so a
  reward beast now speeds up one run rather than every run.
- **7 Dec, only beasts that can be in a meadow go to one.** Sam: "only the beasts from rewards that can
  be in the meadows go to it, as some giants for example cant be merged as there are none that come from
  eggs". Every comet species (the Cosmic three too, at 0.2%) hatches from comet eggs and every one of
  the sixteen giant species from giant eggs, so those still land on their meadows. The eight titans
  and the three Starborn never hatch or merge. They had gone onto the Prime meadow when won (the
  Starborn since 1.6), where each earns about 3x10^22 a second before prestige. Sam chose that from
  now on they join you only for battle and the Beastopedia (giants.js grantTitan, starborn.js grant),
  Rumblebelly from the shop included, and that any already on a meadow stay there.
- **8 Dec, bosses jump on the coins only every other time.** Sam: "some of the bosses on world 10 and
  11 just jump straight to the coin pile over and over ... world 10 level 8 and world 11 level 4, maybe
  do it so their big jump only is towards the coin pile every other jump", then "it might be because
  giants are slow near the coin pile ... but nerf them jumping on the coin pile a bit". Kurobane's Dive
  lands on your thickest crowd, which giants guarding the coins make at the pile, and Skaði's Ski run
  always ran at the coins. In Worlds 10 and 11 every boss leap and charge (Dive, Temple leap, Banner
  charge, Ski run, Chariot of cats, Falcon cloak, Pounce, Sleipnir) now takes turns: the first, third
  and so on go for your beasts at least 620 from the coins and never take any, and the others go where
  they always did (mutants.js awayTurn). In the simulator every such move ended 640 to 940 from the coins.
- **8 Dec, World 11's music.** Sam added World11BattleMusic, World11BattleMusic2, World11BattleMusic3
  and World11BattleHardBossLevelMusic; build.js already files them under World 11. Every level of
  Worlds 10 and 11 counts as a boss level, so World 10 had only ever played its boss track: now a level
  with a named boss plays the boss track and the rest the casual tracks in turn, in both worlds.
- **8 Dec, the Unparalleled Beast.** Sam asked for a new beast in a Beastopedia section of its own at the
  very bottom, headed "Unparalleled Beast", of a new rarity, Transcendent (shiny blue and green with
  red comets and stars always shooting across it), the rarest in the game, with the most detail of any
  beast, four area attacks from every second to every twenty reaching to the sides as well as ahead, fast
  and giant-sized, the best stats by far, usable in any world, and won by the hardest achievement for
  collecting every other beast including all four stages of every comet and giant. It is **Elyrion,
  the Unbound** (unparalleled.js): a griffin of the night sky with an eagle's head, three eyes and a
  crown of red comets, a prism heart, four aurora wings and a comet's tail. 300 health, 95 attack, speed
  24, all far above any other beast. The achievement is **Beyond Every Page** (battle.js COLLECT_ACH,
  its own aurora colour): both solar systems, the relics, the Starborn, every Folded Legend, every
  titan, and every stage of every comet and giant species; the limited beasts are left out, as their
  events cannot be won again. The sandbox (play-1.6.html) has it.
- **8 Dec, Elyrion turns in three dimensions.** Sam: "i dont like how it jsut fplis between facing one
  way right to left like its 2d, give it like more motion and turninging aniamtions and so from other
  angles, and more aintrestjing attacks". Every part now has a place in 3D round its body and is drawn
  from the angle it is seen at, far parts first, so it turns round through facing you instead of
  flipping: its legs and wings swing round with real perspective, its head (a skull, beak, eyes and
  brows built in 3D) turns ahead of its body, it rests in a three-quarter view, looks about while it
  stands and now and then stretches its wings. Its attacks: every third **Aurora lash** is a whirl that
  spins it right round and strikes everything near it (the others alternate sides); each **Comet crown**
  comet bursts again from its embers; the **Prism wheel** (was the Aurora cross) has it rear up facing
  you and fire four beams in a prism's colours that turn an eighth of the way round, striking everything
  they sweep; **Transcendence** has it rise facing you with its wings gathered, drawing enemies in, then
  burst with its wings flung wide, and eight stars fall onto whatever is left. Alone it wins the last
  levels of Worlds 10 and 11 in about 20 seconds in the simulator.
- **8 Dec, landing markers.** Effects with no speed of their own (the red landing rings under enemy
  mortar shells since 1.6, and under giants' lobs and meteors) were drifting to NaN and never showed;
  they now stay put (battle.js tickFx).
- **8 Dec, "Transcendent" cut off on TestFlight.** On a phone the Beastopedia's square card is too narrow
  for the word, its number and Elyrion's full title, so it read "TRANSCEN". The only card in its section
  is now two cards wide and centred, and everything fits at 375 and 390 points wide (style.css). The
  details page, the "joins you" popup and the battle achievement already fitted.
- **8 Dec, the sandbox tops itself up.** Sam's maxed sandbox (play-1.6.html) only built its save on the
  first open, so a sandbox started before Elyrion never had it. Now each open adds whatever the maxed save
  would own and this one lacks (beasts, Starborn, titans, Elyrion, achievements, legends and the rest),
  leaving everything it already has alone (tools/make_sandbox.mjs).
- **8 Dec, Challenge Dojo 1, levels 1 to 8.** A second kind of battle beside the worlds, open from the
  start, where every level is a challenge of its own with its own star (CHALLENGE_DOJOS.md has the whole
  plan). The dojo is world 12 in the battle data with `dojo: 1`, so the level sheet, the battle and the
  rewards reuse the worlds' code; dojo.js holds its enemies, levels, stars and rules, and its rewards
  grow with the player. Every dojo enemy is drawn on rig3d.js, a shared 3D rig made from Elyrion's, so
  it turns as it moves instead of flipping (dojo_art.js; tools/dojo_art.html shows them from eight
  sides). Sam asked for the human Menehune to go and for more, stranger designs, so the wall-builders
  are now Tipua (living rocks), and the plated Ngārara, the Pahua-nui clam and Matuku-tangotango were
  added. Sam found level 7 pointless and easy, so the clam's pull now matches the ring on the ground,
  its snap swallows any beast but a giant, and the star asks for no beast swallowed. Sam's
  Dojo1Music.mp3 plays in the dojo (build.js now takes dojo tracks without "battle" in the name), and
  LandOfGiantsMusic2.mp3 joins the Land of the Giants' playlist (audio.js).
- **8 Dec, the seven beasts of the old tales and the Dojo achievements.** Challenge Dojo 1's rewards are
  built (tales.js, drawn in 3D in tales_art.js). They are Black Shuck, the Woodwose, the Mermaid of Zennor,
  the Cockatrice, the Sagittary, the Green Knight and the Wild Huntsman with his hounds. They fight as
  owned giants everywhere except Worlds 1 to 6. The engine gained what they need: a pounce that lands on
  the enemy's back line, armour-piercing blows, turning to stone, rising once after a fall, and summoned
  hounds that expire. The Dojos achievements tab has nine achievements that award them. Sam said the
  faces of the ones that look like people did not look good, so they were redrawn with proper eyes,
  brows, noses, mouths and beards (face3 and beard3 in tales_art.js).
