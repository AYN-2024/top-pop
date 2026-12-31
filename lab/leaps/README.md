# Test page 3: rocket landing, row to row, bassy notes

All six rules from [test page 2](../hits2/README.md) are fixed parts of the game here: high road, combo prizes, fever, missions, daily run (a button, because it is another way to play) and other tops. Three new things sit on switches that start off at every visit. With them off it plays exactly like test page 2: `test.js` runs both engines side by side for 180 minutes and compares every step. This is a test, not the release. No other folder is touched.

## Rocket landing

The rule comes from a classic platform game: a fast dive out of flight that slams the ground shakes it and defeats every enemy on the screen. Checked at a source, and only the rule is taken.

- **Earned:** 16 pops in one chain charge it (`ROCKET` in `engine.js`). He burns until it is used, also after the chain ends.
- **Thumb:** a hard swipe down in the air, 44 px within 0.18 s. Down is the one direction the jump and the steering never use, so it cannot be set off by accident with either. Arrow down on a keyboard.
- **What happens:** he hangs for a moment, dives, and the picture, the fish and the phone shake. The shock runs forward 460 px and pops the fish one after another, two for every pop of a row. Urchins crack too. The ground throws him back up with the chain alive.
- **Points:** 2,000 for a shocked fish instead of 8,000, or one slam would open two gates.
- Over a hole he is carried to the next piece of ground.
- **Rocket ready** starts a practice run with it charged.

## Row to row

A press within 0.12 s before the ground, or 0.06 s after, is now a full leap that the slide aims, with the second jump still to come. Before, it was only the weaker second jump, which cannot be aimed. It works once after each row, so nobody skips along bare ground. A press between the last fish and that moment is still the weaker jump. The chain is paid out 0.06 s after landing.

The gaps changed too (`LEAP` in `engine.js`): a high step starts further off, wide gaps are 1.40 to 1.54 plain leaps instead of 1.62 to 1.78 and never lead upwards, a row after a long or wide gap has at least five in it, and the high road's decks are longer at the end.

`node lab/leaps/reach.js 5` and `node lab/leaps/reach.js 5 on` measure it on real courses with holes, urchins and wind, about 1,400 rows each. A row counts as reachable when a skilled thumb (off by about 35 ms and 10 px) lands on it in at least 9 of 12 tries, using the best slide and, if needed, the second jump. Careless = a plain tap at any moment.

| | Press just before landing: before | after | Leap off the last fish: before | after | Careless tap: before | after |
|---|---|---|---|---|---|---|
| Level 1 | 51% | 100% | 100% | 100% | 50% | 63% |
| Level 2 | 72% | 100% | 99% | 99% | 46% | 49% |
| Level 3 | 52% | 100% | 99% | 99% | 45% | 54% |
| Level 4 | 48% | 100% | 97% | 97% | 40% | 46% |
| Level 5 | 45% | 99% | 97% | 96% | 38% | 36% |
| Level 6 | 49% | 100% | 96% | 98% | 35% | 36% |
| Level 7 | 44% | 100% | 91% | 95% | 32% | 39% |
| Level 8 | 46% | 99% | 90% | 94% | 33% | 33% |
| Level 9 | 39% | 100% | 94% | 94% | 32% | 33% |
| All | 49% | 100% | 96% | 97% | 39% | 43% |

Make-believe players (`players.js`), middling, 16 runs: median score 836,000 before, 1,377,000 with row to row, 1,046,000 with the rocket as well. Longest chain in a run 25, 52, 44. The first five gates come within a few seconds of where they were (10, 18, 30, 49, 64 s before; 11, 17, 34, 42, 50 s with row to row), so the gate totals stay. Strong ones, with everything on, mostly reach the 150 s limit of the test: before, half were out by 65 s. If real players find it too easy, start with `LEAP.early`.

## Bassy notes

A chain starts on the D below the usual one, played by a bass marimba. The first row climbs an octave, then it goes up one step for every two pops, and reaches the top at the 35th pop. It never steps back down until the chain breaks. Same key as the band. Its overtones are strong because a phone cannot play its lowest part: `listen.js` measures every pop through a phone-like filter, and they stay within about 4 dB of each other.

## Open

Not tried on a real phone; the sound was measured, not judged by ear. Is 16 the right price, does the swipe down feel natural, is the shake too much?
