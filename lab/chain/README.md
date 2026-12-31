# BolBol Pop: the joined build

One goal: how many fish can you pop before you touch the ground? Everything accepted so far is in one game: the six rules of `lab/hits2`, the boss row and the sea of `lab/boss`, and the rocket landing, row to row and bassy notes of `lab/leaps`. The game's new name, BolBol Pop, is on the title here; the repository and the older pages keep theirs. Open `index.html`; no build.

Three things sit on switches, all on at the start. **Start near** goes straight to the boss, the sea or a charged rocket; those runs are practice and count for nothing.

## Chain first
- The longest chain of a run is the big number at the end, the record under the crown and the daily run's score. Points come second. The ground ends the chain, not the run.
- The chain opens the other tops: 10, 40, 75, 120, 180, 250 (`OPEN` in `game.js`). Practice runs open nothing.
- From the 9th pop on the road tightens, half of the way every 20 pops, never all of it (`HARD` in `engine.js`): less time to leap after the last fish (0.10 to 0.05 s) and around touching down, longer gaps, shorter rows, holes in the long rows, a dearer rocket. The moment a chain breaks the timing eases; the road already laid (about 4 s) stays.
- **Prizes** still pay on the ground, so a broken chain pays for the next one: 8 points, 15 a spare jump, 25 a life. Each further life in a run costs a longer chain: 50, 100, 150, 200, 300. At most two are kept.
- Gates still open on points, which are 8,000 a pop after the first seven, so they come at the same times as before.

## Coin guide
- Coins only ever draw a jump, from the last fish of a row to the next row. The engine plans each line by playing the jump itself, and draws it only if it also works with a late thumb, a slide that is a little off, fish standing elsewhere, and wind the player leans against. No safe jump, no line. If he dawdles until the row has turned round, the line fades.
- Whole lines for the first 8 rows, the first 4 coins for 8 more, then none. Lines come back once for the first high road, long row and sea. Progress is remembered; switching the guide off and on starts it again.
- Coins play the chain's next notes, and the pops go on from there. They buy nothing.
- `node guide.js` follows every line in the real game with an unsteady thumb: 4 misses in 1,171 (0.3%). About half of the gaps get a line over all nine levels, about four in five at the start of level 1.

## Only enemies kill
- On: every fall flips the world, either way, as often as it happens. Off: the first fall of a run does, missing the rows down there flips him back up, and the next fall ends the run. Nobody drowns either way.
- The chain comes along only if he popped something since the last flip. After the first flip no row is laid under him: it takes the second jump to reach it.
- About 20 pops down there still open the way out. It keeps its point: it lands him on a full row with the chain alive, and falling does not.
- Iron urchins stand alone in the gaps on both sides, few at first and more later, always with room before and after. From above he bounces off, from the side they kill.

## The boss
At full speed he drills through for the prize. A plain leap off the last fish clears him: safe, chain alive, no prize. Running into him costs a life and the chain, and ends the run if there is no life left.

## Other
- Missions open a spin trail for each new rank (`TRAILS` in `missions.js` is the whole list). A placeholder for whatever they should pay.
- The daily run is not shown. `index.html?on=daily` turns it on.
- Each ability can be turned off alone in `g.on`: `air` (the second jump), `fever`, `sea`, `rocket`.

## Make-believe players
24 runs each, 150 s at most. Before = joined, untuned, chain and enemies switches off. Strong before = 16 runs, with the old boss that only bounced him.

| | before | chain first | chain first, only enemies kill |
| --- | --- | --- | --- |
| best chain of a run, weak | 10 | 10 | 10 |
| middling | 106 | 84 | 93 |
| strong | 133 | 118 | 164 |
| run, weak | 9 s | 9 s | 9 s |
| middling | 150 s, the limit | 87 s | 99 s |
| strong | 150 s, the limit | 149 s | 150 s, the limit |
| bosses drilled, middling | 88 of 100 | 42 of 55 | 43 of 70 |
| strong | 64 of 71 | 54 of 84 | 43 of 92 |
| ran into him, middling / strong | 9 / - | 9 / 8 | 19 / 20 |

- Medians. A strong player's chain over 5 lasts 53 pops before it breaks.
- Half of all pops still come from the long rows. A record nearly always has a boss row in it.
- With only enemies killing, strong players hardly ever die.
- Is it still possible? With a chain of 100, a thumb off by 10 ms makes every gap at every level with a press just before landing; one off by 35 ms makes 86%.

`node test.js` (parts 1 to 4 can run side by side), `node guide.js`, `node players.js 24 1 chain,flip`, `node listen.js`.

## Open
Not tried on a real phone; the sound was measured, not heard. Drawing costs about a tenth more than `lab/boss`.
