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
