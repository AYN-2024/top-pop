# BolBol Pop: the Layered Coast

The joined build of `lab/chain` with a new look: one coast with real parallax, in five moods. **Rules, inputs, score, rhythm and sound are the same files**; `engine.js` is identical. Open `index.html`; no build. The switch **New coast** goes back to the first look, so the two can be compared in one game. For the rules, see `lab/chain/README.md`.

## The look
- Moods by level: spring, summer, autumn, winter, first bloom, then back: winter, autumn, summer, spring. `ORDER` in `coast.js`. Level buttons 1 to 5 show all of them.
- First bloom is not a second spring: the snow is still on the mountains and in the grass, and the bare trees flower.
- Flat print shapes, with painted light, mist and reflections. No landmarks.
- Everything decorative is behind the play. Petals, leaves and snow thin out before they reach the rows.

## The layers
`SPEED` in `coast.js`, where 1 is the ground: high clouds .02, low clouds .035, mountains .06, hills .11, far islands and boats .19, the big island .32, near rocks .52. The strokes on the water go from .1 far out to .6 close by, so the sea lies flat. The layers also move up and down by different amounts when he jumps.

The layers are painted ahead of time by `paint/painter.js` and saved as one picture a mood (about 220 KB) in `coast/`. The game only moves them. Change colours in `paint/moods.js`, then `node paint/bake.js`. Only the mood on the screen and its neighbours stay unpacked. The sky, the ground and the next picture are made ready before the gate.

## Contrast
`node paint/contrast.js`. The sea is light far out and dark behind the rows, because no light sea can stand 3 to 1 against red, yellow, pink and green fish at once. All fish, the boss and the gold edge reach 3 there, also for the three kinds of colour blindness. Fish colours are unchanged. The hero and the iron urchins get a thin light outline: his red hat alone reaches only 2.3, and dark iron 1.6.
Fish on the high road stand in front of the light sky, where their dark outline does the work, not their colour.

## Open
Not tried on a real phone. In a phone-size browser without a graphics chip a frame takes about 10% longer than with the first look in spring and summer (14 against 13 ms) and up to 60% longer in winter (17 against 11 ms). The slowest frames come while a new mood opens at the gate, about 30 ms there.
