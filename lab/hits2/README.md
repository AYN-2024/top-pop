# Test page 2: missions, a daily course, other tops

The high road, combo prizes and fever from [test page 1](../hits/README.md) are fixed parts of the game here. Three more rules sit on switches that start off at every visit. With them off it plays exactly like test page 1 with its three switches on: `test.js` runs both engines side by side and compares every step. This is a test, not the release. No other folder is touched.

Only rules, structure and timing are taken from other games. Names, art, music and sounds are original. The six new tops are placeholder drawings.

| Switch | Rule it copies | From the source | Changed for Top Pop |
|---|---|---|---|
| Missions | [Jetpack Joyride](https://www.macworld.com/article/1163288/jetpack_joyride_for_iphone_and_ipad.html): always three goals, each worth 1 to 3 stars, replaced when done. [Picked at random](https://jetpackjoyride.fandom.com/wiki/Missions?oldid=7662). Stars raise a rank, and a rank pays coins | Three at a time, 1 to 3 stars | The three always come from different parts of the game: high road, chains, fever, the rest. The sources do not say when a finished one is replaced; here it is after the run. In Alto's Adventure all three have to be done before new ones come; we follow the first game |
| Daily run | [Tiny Wings](https://apps.apple.com/app/tiny-wings/id417817520): a new world every day. [Wordle](https://thenewyorktimeshelpcenter.helpjuice.com/24611727334932-Wordle): the same for everyone, new at midnight in the player's own time zone, with a count of days in a row | Midnight, local time | As many tries as you like; Wordle gives one. Every level is the same road for everyone, but the gate to it comes when your points are in, so only the gap right after a gate differs |
| New heroes | [Crossy Road](https://crossyroad.fandom.com/wiki/Crossy_Road): coins on the path, 100 coins open one random character, and it can be one you already have | 100 coins, repeats possible | Coins hang in the gaps, since he is hardly ever on the ground. No adverts, no payments, no timed gifts. Looks only. 100 coins to start with, so there is something to open |

Our own numbers: 6 stars and 50 coins a rank (`RANK` in `missions.js`), where coins hang (`COIN` in `engine.js`).

- Progress is one record in the browser's storage on that phone (`toppop.hits2`). Another phone or browser starts from nothing.
- A run belongs to the day it started on. Daily runs never change the normal best.
- `node lab/hits2/test.js` checks the engine and the missions, `node lab/hits2/base-test.js` is version 5's own test.
- `node lab/hits2/players.js 12 1 coins`: make-believe players take about 2 coins a run (weak), 17 (middling), 33 (strong).
- `index.html?on=missions,daily,heroes` opens with switches on, `&now=2027-01-01T23:59:50` moves the clock.
