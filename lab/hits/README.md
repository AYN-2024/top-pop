# Test page: rules from hit games

A copy of version 5 (levels) with three rules, each behind a switch. All switches start off, and then it plays exactly like version 5: `test.js` runs both engines side by side and compares every step. The switches are at the bottom of the screen between runs. Each mix keeps its own best score. This is a test, not the release: nothing in the main game's files is touched.

Only rules, structure and timing are taken from other games. Names, art, music and sounds are original.

| Switch | Rule it copies | Numbers from the source | Changed for Top Pop |
|---|---|---|---|
| High road | Classic Sonic: the upper route is hard to get onto, easy to cross and pays more; miss, and you land on the lower one, which has the dangers | None published. [Route design discussion](https://board.sonicstadium.org/topic/19113-ideal-2d-sonic-level-design/), [route map analysis](https://griminpink.substack.com/p/a-quick-and-dirty-path-analysis-of). Both are fan writing | Not faster, only richer: above about 180 px/s he already skips fish in a row, so more speed means fewer pops |
| Combo prizes | [Downwell](https://downwell.fandom.com/wiki/Combos): kills without touching ground build a combo, paid on landing. Being hit does not end it | 8: 100 gems. 15: also +1 charge. 25: also +1 health. Nothing more after | Gems are 20,000 points. A charge is one spare jump, kept until used. Health is a spare life. The old life at every 8th pop is off |
| Fever | [Tiny Wings](https://www.gamezebo.com/walkthroughs/tiny-wings-walkthrough/): three perfect slides in a row, then all points double until a slide is missed. [Safe for 5 s or more](http://www.cheatcodes.com/guide/walkthrough-and-tips-tiny-wings-iphone-98887/) after leaving an island | 3 in a row, points x2, 5 s | A perfect slide is a landing on the first fish of a row. Landing further in, or on the ground, is a miss. An island is a level, so the safe time follows a gate |

20,000 points, four rows to a high road, its height and the most you can hold (5) are our own numbers. They are in `HITS` in `engine.js`.

- High roads come at every level here so they are quick to reach: the first is about 9 s into a run.
- `node lab/hits/test.js` checks the rules. `node lab/hits/base-test.js` is version 5's own test on this engine.
- `node lab/hits/players.js 24 1 road,prize` lets make-believe players try a mix (runs, start level, switches).
- `index.html?on=road,fever&level=4` opens with switches on.

## Measured with make-believe players, 24 runs each, 150 s at most

They see ahead better than people, so compare, do not forecast.

- High road: 14,000 to 20,000 points a second up there, 2,500 to 8,600 on the low road. Strong players spent about a quarter of the run on it, weak ones 2%.
- Combo prizes: runs got shorter (a middling player's fell from 150 s, the cap, to 26 s), because lives now come only at 25.
- Fever: on for 6% of the time for middling players, 12% for strong ones, never for weak ones.
- In version 5 the points stop growing at the 7th pop (8,000 each from then on). The count goes on, and every 8th pop gives a life.
