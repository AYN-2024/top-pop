# Test page: flip and bend the rules

A copy of `lab/hits` with its three rules (high road, combo prizes, fever) always on, and three experiments behind switches, all off at the start. With all three off it plays exactly like `lab/hits` with its three on: `test.js` runs both engines side by side and compares every step. A test, not the release.

| Switch | What it does | Numbers (in `FLIP` in `engine.js`) |
|---|---|---|
| The sea | The first fall into the water in a run goes under instead. The world below is the one above in a mirror: he falls up, rows hang from the surface, thorns line it. Pop enough and he shoots back out with the chain alive. Touch the thorns and the run ends, or a spare life is spent. Once a run | First row reached 1.0 s after the splash with no thumb at all. The way out opens at the end of the row in which the 20th pop falls: three or four rows, about 6 s |
| Giant row | One row of 64, every ten rows or so. Sixteenth notes, then triplets, then thirty-seconds, so it speeds up on the band's beat. The tune climbs three octaves | 108, 72 and 54 ms from pop to pop, 4.6 s in all. 2,000 points each, or one row would open three gates |
| Soft urchins | In a fever urchins turn violet and gold, pop, and pay the most. Rows still out of sight get one or two while a fever is on | 20,000, doubled by the fever. They stay soft for 1 s after it ends and blink for the last half, so one he is already running at never turns to iron under him |

## Choices

- The water is a mirror in the rules too. Falling in is a jump in the world below, so the frozen controls, speeds and rhythm hold there unchanged. A slide up or down both count as "high".
- Taps do nothing for the first 0.45 s under water, because a player who thinks the run is over taps to restart.
- Under water and on the giant row his speed is set from head to head, so no head is skipped at any level.
- The first row under water and the row he lands on after it are gifts: they count neither for nor against the fever.
- After a giant row or the sea the next gap is always a plain leap. Gates wait until he is out of the water.

## Try it

- `Start near` above a switch turns it on and starts a run close to that moment. Such a run is not counted as a best.
- `node lab/flip/test.js` checks the rules. `node lab/flip/players.js 24 1 sea,giant,iron` lets make-believe players try a mix.
- With all three on, 24 runs each: strong players got out of the sea 23 times in 23, middling ones 15 in 19, weak ones 2 in 6. They see ahead better than people, so compare, do not forecast.
