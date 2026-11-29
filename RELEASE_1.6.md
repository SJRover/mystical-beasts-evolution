# Merge Beasts 1.6: release notes and checklist

## What's New (for the App Store)

WORLD 9: THE XENO DOMINION
Beat World 7 to open a new world of intelligent aliens, as hard as anything before it but won by thinking rather than hitting harder. Sprinters vault over your beasts to reach your coins, shielded troopers march on them in squads, snipers dig in at the back and blast away anything that comes close, mirror guards throw your blows back, drones learn to shrug off whichever element last hurt them, and puppeteers work drones that barely feel a blow until their master falls.

TEN NEW BOSSES
Zorvax drops troopers in pods behind your line, Sylith takes control of your strongest beast and turns it on the rest, Aeon winds back its own wounds unless you stun it in time, and the Titan Walker breaks apart to let its pilot climb out and fight on. At the end waits the Overmind, which fights four different ways as it weakens.

WAVE BATTLES
Half of World 9's levels are waves, won when every enemy has fallen, with the next wave arriving once the field is clear.

THE STARBORN
Three beasts you can only win in World 9. Zenith, the Star Lion, is the reward for clearing it. Astraea, the Star Serpent, is the reward for earning a star on every level. The Singularity Seraph, a Cosmic beast built around a black hole, is the reward for beating every level without a single comet beast. Each has a special of its own in battle and its own section in the Beastopedia.

ALSO
- Eight new achievements for World 9, with big rewards.
- Two new kinds of damage: plasma, which burns even fire beasts, and psychic, which leaves beasts striking softer and slower.
- The World 7 and World 8 giant-hunting achievements now show in the list.

## Before release

- [ ] Hardening pass for World 9 (tools/harden.mjs 9, then tools/hardjs.mjs), and a check that a six without comet beasts can still win every level, so the Singularity Seraph can be earned.
- [ ] Sam: play World 9 on the phone (TestFlight), above all the busiest wave levels (Siege Line, Warpstorm) for frame rate.
- [ ] MARKETING_VERSION to 1.6 in ios/App/App.xcodeproj/project.pbxproj.
- [ ] Merge update-1.6 into main for the Codemagic build (only with Sam's go-ahead).
- [ ] App Store screenshots and preview video of World 9 and the Starborn, if wanted.
