# Merge Beasts 1.6: release notes and checklist

## What's New (for the App Store)

WORLD 9: THE XENO DOMINION
Beat World 7 to open a new world of intelligent aliens, as hard as anything before it but won by thinking rather than hitting harder. Sprinters vault over your beasts to reach your coins, shielded troopers march on them in squads, snipers dig in at the back and blast away anything that comes close, mirror guards throw your blows back, drones learn to shrug off whichever element last hurt them, and puppeteers work drones that barely feel a blow until their master falls.

TEN NEW BOSSES
Every boss fights in its own way. Zorvax drops troopers in pods behind your line and walks a barrage across the field, Sylith takes control of your strongest beast and turns it on the rest, Xyl'Kara wraps a beast in a cocoon and floods the ground with acid that has one gap in it, and the Titan Walker locks missiles onto your beasts before it breaks apart to let its pilot climb out and fight on. At the end waits the Overmind, which fights four different ways as it weakens, with a thousand eyes that burn whatever they look at.

WAVE BATTLES
Half of World 9's levels are waves, won when every enemy has fallen, with the next wave arriving once the field is clear.

WORLD 8'S GIANTS LEARN NEW TRICKS
The giants of World 8 no longer borrow World 7's moves. Magmaton splits the ground with cracks of fire, Skarnox snaps its pincers shut across the field, Thunderhoof drives a lightning rod among your beasts that keeps striking whoever stands nearest, the Abomination spews bile that leaves pools of acid behind, and Nyxara's eclipse leaves your beasts unable to see past arm's length.

COMET BEASTS, REBALANCED
Each comet species now has a build that fits what it is, and the rarer the species, the stronger it is. Every species also grows through four life stages, Hatchling, Young, Adult and Ascended, each with a build of its own, and the battle picker shows the highest tier you have reached of each stage, so you choose between four of each species rather than twenty. A Tier 20 Ascended beast is always the strongest of its kind, and in the Beastopedia you can look at each of a comet beast's four stages with its battle stats.

THE STARBORN
Three beasts you can only win in World 9, and the three strongest in the game. They battle in the Mutant Worlds, World 7 onwards. Zenith, the Star Lion, is the reward for clearing World 9. Astraea, the Star Serpent, is the reward for earning a star on every level. The Singularity Seraph, a Cosmic beast built around a black hole, is the reward for beating every level without a single comet beast. Each has a special of its own in battle and its own section in the Beastopedia.

ALSO
- Eight new achievements for World 9, with big rewards.
- Two new kinds of damage: plasma, which burns even fire beasts, and psychic, which leaves beasts striking softer and slower.
- The World 7 and World 8 giant-hunting achievements now show in the list.
- In the battle picker, Cosmic beasts now sort as the rarest of all, and a new filter shows only your comet beasts.
- The enemy guide's danger rating now goes up to six stars for the deadliest bosses.
- Every solar system's meadow now earns essence all the time, whichever system you are in, so leaving the game in Low Gravity no longer stops Prime from growing towards its next prestige. Time away counts for all of them too, including when the phone has been asleep with the game open.

## Before release

- [x] Hardening pass for Worlds 8 and 9 with the new boss moves and comet stats (tools/harden.mjs, then tools/hardjs.mjs; commit 4aa0dab). The bot's best six wins about one game in ten on every level.
- [x] The Singularity Seraph: at full strength the bot's best six without comet beasts (old beasts, Folded Legends, Zenith and Astraea) lost every game on all twenty World 9 levels; it needs the enemies at 55% to 89% of their strength (most levels about 77%) to win one game in ten. Sam decided on 29 Nov: in World 9 a six with no comet beasts faces the enemies at 75% (battle.js PURE_MUL), and the game does not say so.
- [x] The level sheet shows a tick (or an open circle) for whether the level's star has counted towards a live event's star challenge (LIMITED.starState).
- [ ] Sam: play World 9 on the phone (TestFlight), above all the busiest wave levels (Siege Line, Warpstorm) for frame rate.
- [x] MARKETING_VERSION to 1.6 in ios/App/App.xcodeproj/project.pbxproj.
- [x] Release checks (30 Nov): tools/native_check.mjs on a fresh install (same as 1.5.2: the plugin's own "reading 'exec'" error only, which needs the phone's bridge) and tools/upgrade16_check.mjs (a save made by live 1.5.2, left in Low Gravity eight hours, opened in 1.6 with the plugin: came up, all three systems paid for the time away, the old comet six moved up to the top of each stage).
- [x] Merge update-1.6 into main for the Codemagic build (Sam: "1.6 push", 30 Nov).
- [x] App Store screenshots: five each for iPhone 1206x2622 and iPad 2064x2752 in the git-ignored 'App Store 1.6/' (node tools/store_shots.mjs --xeno).
- [x] New app icon (Sam chose option 6 of tools/icon16.js on 30 Nov: Sparky facing the World-Eater), in icon.png, assets/icon.png and the iOS AppIcon; 1.6 build 2.

## App Review: 1.5.2 crashed on launch (1 Dec 2026)

App Review rejected 1.5.2 build 35 under guideline 2.1(a): it crashed on launch on an iPad Air 11-inch (M3) running iPadOS 27.2.1. That build was the first made with Xcode 27.2 (Codemagic's `latest` since 29 Nov), and Apple's documentation says that "beginning in iOS 27, iPadOS 27, Mac Catalyst 27, tvOS 27, and visionOS 27, apps built with the latest SDK must adopt the scene-based life cycle or they fail to launch". This Capacitor 6 app has no UIApplicationSceneManifest, so it cannot launch on iOS 27 when built with Xcode 27, while it ran on phones still on iOS 26. 1.6 builds 1 to 3 were made the same way. Build 4 onwards is made with Xcode 26.6, as every approved build before it was, and a Codemagic step now refuses to build with Xcode 27 or later until the app adopts scenes.

- [ ] Before April 2027, when uploads must be built with the iOS 27 SDK: adopt the UIScene life cycle (Capacitor 8.5's SceneDelegate and Info.plist scene manifest, which means upgrading from Capacitor 6), test on an iOS 27 device, then move Codemagic back to `xcode: latest`.

### UIScene adoption (branch `uiscene`, version 1.6.1, 1 Dec 2026)

Capacitor goes from 6 to 8.6.3 (`@capacitor/core`, `@capacitor/ios` and `@capacitor/cli`; the config had nothing that 7 or 8 removed, the iOS target was already 15 and the Podfile already matches the 8.x template). Capacitor's own UIScene migration step (`migrateToUIScene` from the 8.6.3 CLI) wrote `SceneDelegate.swift` from the shipped template, added `configurationForConnecting` to `AppDelegate.swift` (its AVAudioSession playback setup is untouched) and registered the file in the App target. Two of its edits were corrected by hand: the new file's Xcode entry now matches AppDelegate's exactly (the tool wrote `explicitFileType = undefined`), and the scene manifest has no `UISceneStoryboardFile`, as Capacitor's 8.5 guide advises when the SceneDelegate makes the window itself, so no second, hidden game view is created. `npm audit` went from 9 known vulnerabilities to none. Codemagic builds this branch with Xcode 27.2. Checked on Windows: `npx cap sync ios` (the purchase plugin is found and wrapped for iOS 15), tools/native_check.mjs and tools/upgrade16_check.mjs. Not yet checked: that it compiles on Codemagic and launches on an iOS 27 device, and that a sandbox purchase still works.

## Comet fixes after TestFlight (1 Dec 2026)

Sam's playtest of the TestFlight build found four things on the comet. They are fixed on update-1.6 and ship in 1.6.1 with the UIScene work (Sam: '1.6.1 push', 1 Dec).

- A comet beast won before the comet opened (an achievement or a World chest) was put on the comet's meadow, earned there before the comet could even be reached, and was waiting on the first visit, so the first prestiges were almost instant; since the comet's prestige kept its beasts, it never left. Reward comet beasts now join your collection (battles and the Beastopedia) and never the meadow (game.js deliverCometBeast). A save whose comet has never been visited starts it fresh, and a comet not yet open earns nothing in the background (otherBranches).
- The comet's egg countdown ran only while the app was open. Time away now counts: the eggs that would have fallen wait in the egg bank, up to as many as could have been waiting had the app stayed open (five on the meadow with automatic drops on, five in the queue, none if the meadow was full), and the Welcome Back popup says how many (cometEggsWhileAway).
- The shop's comet egg had no size of its own, and on iPhone it grew over the card's text (style.css .comet-egg-card). Its button now shows only the price, and the shards you hold sit under the description.
- Sam's design change: the comet's prestige clears its meadow and cocoons, like any other prestige (unopened eggs go back to the bank, a golden premium egg stays), and gives back eggs that hatch higher (at prestige 10 with every Egg Quality level, Tier 3 to 10 and about Tier 6 on average, against Tier 1 to 4 and about Tier 2 at prestige 0) and more cocoons at once (a fifth at prestige 10, the highest). The comet's upgrades cost shards (about 20,000 for all of them, COMET_SHARD_PRICES) and stay through its prestige. The prestige targets were retuned with a model of an active player starting each run from one hatchling (prestige 1 in about an hour, 5 in about thirty, 8 in about 165, 10 in about 430 hours), and a comet beast battles at your comet prestige, as all of them did when the meadow kept them.

## What's New in 1.6.1 (for the App Store)

(If 1.6 never went live, use the 1.6 text at the top instead, with the comet section and the lines under ALSO here added to it.)

THE INTERSTELLAR COMET, REWORKED
Ascending the comet now clears its meadow like any other prestige, and pays you back for it. After each prestige its eggs hatch at higher tiers, and more cocoons can grow at once, up to five at the comet's highest prestige. The comet's upgrades now cost comet shards, and they stay when it ascends.

ALSO
- Comet beasts won in battle or by achievements join your collection to battle with, rather than landing on the comet's meadow.
- The comet's egg countdown keeps running while you are away, and the eggs that fell are waiting when you come back.
- The comet egg in the shop is the right size again on iPhone.
- Updated for iOS 27.

## 1.6.2 (started 1 Dec 2026, on update-1.6)

Sam's notes after 1.6.1 went to App Review.

- World 7's chest gave The Singularity Dragon at Tier 20, one of the best beasts in the game, for a star on every level, which the "Untouchable" achievement already rewards. The chest is now a premium crate in the spawner bar (battle_data.js, World 7's chest.premium). Opened in Prime or Low Gravity it is an ordinary premium crate, and opened on the comet it hatches a comet beast of Tier 5 or higher: Tier 5 to 8 at comet prestige 0, and up to Tier 12 at prestige 10. COMET.hatch's minTier now only ever raises an egg, so a bought Ultimate Crate still hatches at Tier 10 to 13. The dragon now comes only from the comet, hatched from an egg and fused up. Saves that already opened the chest keep their dragon.
- Anchor did not work against the giants of Worlds 7 to 9. It reached only 700 from the beast that used it, and those bosses stand at the top of the field, so it usually held the nearest minion instead (in a simulation, an anchored Gorrak still started a move within the six seconds every time). A boss that was already winding a move up also let it go anyway. Anchor now reaches a boss anywhere on the field, the one winding a move up first and otherwise the nearest, stops the move it was winding up as a stun would, and keeps it from starting another for six seconds (mutants.js anchor). A chain runs from the beast to the boss, "Anchored!" shows over it, and an anchor hangs over it while it is held. A leap already in the air still lands, as it does against Stagger and stuns. In a simulation of Worlds 7, 8 and 9 no held boss started a move, and a wind-up stopped every time except Gorrak's leaps once airborne; a live World 7 battle held Rime the Frost Giant from 1,280 away.

What's New lines for 1.6.2 (draft):
- World 7's chest is now a premium crate that hatches a comet beast of Tier 5 or higher on the comet. The Singularity Dragon is now earned on the comet itself.
- Anchor now works on bosses anywhere on the field. It stops the attack the boss was winding up and holds it for six seconds.
