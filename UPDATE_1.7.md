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
- **Two kinds of giant.** The Land of the Giants' **fifteen egg species**, each Tiers 1 to 20 in four
  life stages (like the comet), Super Rare to Cosmic in the comet's numbers (3/3/2/2/2/3). And **five
  titans** won outside the eggs (like the Starborn: one form, fixed stats, no prestige): the Godly one
  bought for shards, and four from World 10 and the Trials. Giants battle in Worlds 7 to 10.
- **Giant attacks:** each giant has a light move and a heavy move (some a third), each on its own clock
  with its own reach and shape (melee, thrown rock, lobbed shot, beam, ring around itself, sweep in
  front, cone, chain). Damage is in attack points (1 point = 3 damage, as for every beast). Its A stat
  on cards is the mean damage of a hit over a minute of fighting.
- **Size:** a giant's radius in battle is 92 to 115 (the biggest beast now is 90), drawn bigger still;
  on the meadow a giant's box is never under 130 px.
- **Trials (6): yes.** Three Trials at a time, each a level from Worlds 1 to 9 with a twist (Tier 8 and
  under only, no specials, one element only, three beasts, beat it in 60 s, no comet beasts...). A won
  Trial is a Trial mark and a new Trial comes. Marks unlock achievements; two titans come from them.
- **World 10, "The Celestial Shogunate":** a citadel of Japanese mythic warriors and gods afloat among
  the stars. Two gate towers (yagura) and the keep (tenshu). The keep's gate is barred until a gate
  tower falls; the keep falling wins. Your coin pile emptied loses. Each tower has a defender on it
  (an archer that fires fast, a priest whose talismans slow, the keep's great drum and bow) and sends
  out its own enemies on its own clock. Stars in **vermilion and gold**. Danger marks are oni masks.
- **World 10's unlock:** 250 stars (there are 300 in Worlds 1 to 9).

## Giants roster (designs are ours; colourful, round, huge, stubby limbs, big friendly faces)

| Giant | Rarity | Element | Role | Light | Heavy |
|---|---|---|---|---|---|
| Mossback | Super Rare | Earth | wall (taunts) | belly bump, melee | flower burst ring |
| Puddlefoot | Super Rare | Water | stomper | slap, melee | splash stomp ring |
| Kettlebelly | Super Rare | Fire | lobber | tea splash lob | boiling geyser |
| Gumdrop Behemoth | Ultra Rare | Light | brawler, mends itself | lick, melee | sugar slam area |
| Lantern Lummox | Ultra Rare | Light | healer | lantern swing | glow that mends beasts |
| Thornback | Ultra Rare | Earth | brawler (thorns) | punch | thorn sweep, front arc |
| Cloudbelly | Legendary | Wind | sniper | gust bolt, far | thunderclap ring (stuns) |
| Crystal Crabbus | Legendary | Cosmic | tank (stoneskin) | claw snip | pincer crush |
| Sunflower Titan | Godly | Light | artillery | seed barrage (3 targets) | solar beam, a line |
| Thunder Tum | Godly | Wind | drummer | fist | drum boom (hastes beasts) |
| Moonmaw | Dark Matter | Void | devourer | bite | gulp (swallows a small foe) |
| Galaxy Yeti | Dark Matter | Cosmic | brawler | snowball throw | avalanche slam |
| The World Turtle | Cosmic | Earth | the ultimate wall | snap | shell quake ring (slows) |
| Starweaver | Cosmic | Cosmic | extreme range | star needle | meteor on the farthest foe |
| Kaleidodon | Cosmic | Deity | rainbow mammoth | tusk sweep | prism trumpet cone |
| **Rumblebelly** (shop) | Godly | Earth | Sam's: rock every 3 s, long-arm slam every 10 s | rock toss | long-arm slam |
| Daidara (W10) | Cosmic | Deity | titan | | |
| Kintoki (Trials) | Legendary | Earth | | | |
| Raijū (Trials) | Dark Matter | Wind | | | |
| Lotus Colossus (W10) | Godly | Light | | | |

## Order of work and status

- [ ] 1. Egg bank for bought eggs; the Tier 10 egg.
- [ ] 2. Giants: data (giants.js), battle moves (battle_engine.js), art and animation (giants_art.js),
      Beastopedia section and stats, the shop titan for 100,000 shards.
- [ ] 3. The Land of the Giants: the comet's machinery generalised to "egg worlds" (game.js, field.js).
- [ ] 4. World 10: towers, defenders, spawns, the bigger map, enemies and bosses with art, oni marks,
      levels, calibration.
- [ ] 5. Achievements: Land of the Giants, World 10, Trials.
- [ ] 6. play-1.6.html, release notes, checks.

## Log
