# Top Pop: boss and sea test

A copy of `lab/hits2` with its six rules built in (high road, combo prizes, fever, missions, daily run, other tops) and two experiments on switches, both off at the start. With both off it plays exactly like `lab/hits2`; the test checks that step by step. Open `index.html`; no build.

The daily run has no button on this page: it is a place of its own, for the home page later. Its code stays and `?on=daily` still turns it on.

**Start near** goes straight to a moment. Those runs are practice: they never count as a best. The boss button keeps the level picked at the top left.

## Boss row
- When a level's points are half in, a row of 32 comes. When they are all in, and at least three rows later, the giant row of 64 comes, then the boss, then the gate.
- The row speeds up on the beat: 16 pops on sixteenth notes, 24 on triplets, 24 on thirty-seconds.
- 45 pops of the row (69% of 64) bring full speed. It is shown by fire and heard as a riser; there is no bar, number or text for it.
- At full speed the top drills through: 50,000 points (double in a fever), one more in the chain, and the doors burst. Too slow, and he bounces over the boss, the doors swing open and the run goes on without the prize.
- From level 3 on, 6 fish are missing from the giant row, so a late landing is no longer enough.
- Each fish of a long row pays 2,000 at most, and neither these rows nor the boss move the level on. Otherwise one row would pay for several gates.

## The sea
- The first fall of a run goes through the surface into the upside-down world. The physics are the same, counted away from the surface.
- No spikes. The picture keeps its scale and moves up, so the rows hang near the top and the thumb stays clear.
- Missing the rows means drifting up into the dark, and the run is over. A second fall ends the run as before.
- After about 20 pops the light opens at the end of a row and he shoots out onto a full row.

## The chain
It carries on through the boss, the bounce, the gate, and the way into and out of the sea.

## Checks
- `node test.js` runs the rules (`N=9 node test.js` makes the first part shorter).
- `node players.js 24 1 sea,boss` lets weak, middling and strong make-believe players play it.

| 24 runs each, 150 s at most | weak | middling | strong |
| --- | --- | --- | --- |
| bosses met / beaten | 6 / 6 | 83 / 72 | 108 / 96 |
| falls into the sea / out again | 5 / 2 | 22 / 19 | 24 / 24 |
| share of the time on long rows | 13% | 20% | 20% |
| first five gates, boss row and sea on | 22, 49 s | 23, 47, 76, 114, 139 s | 24, 47, 78, 111, 142 s |
| first five gates, both off | 11, 24 s | 10, 21, 31, 49, 66 s | 9, 18, 36, 48, 64 s |

From the last point needed to the gate it takes about 11 s, most of it the giant row itself.
