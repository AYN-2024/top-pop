# BolBol Pop: the rendered Layered Coast

The joined build of `lab/chain` with the rendered coast layers behind the play. `lab/coast` is the earlier look, painted in code; it stays for comparison. Rules, inputs, score, rhythm and sound are the same files. The switch **New coast** goes back to the very first look.

**The pictures are not in this repository.** `coast/` is ignored on purpose. To make it: `python3 pack.py <folder with layers.json>` (needs Pillow and NumPy, about a minute), then serve this folder and open `index.html`. Without the pictures the game runs with sky, sea and plain ground only.

## What the game does with the layers
- Order, places and sideways speeds come from `layers.json`: clouds .031, mountains .024, hills .052, distant islet .139, arch .265, near islet .467, ground 1. Colours are not touched, no tint, no blend modes.
- Mountains, clouds, mist and glints repeat. The islands move as whole objects and come back after gaps that keep changing (`BACK` in `coast.js`).
- The sun moves at the listed .008 at first, then sways, so it never leaves the sky. The glints follow it.
- The marks on the water that move at .09 to .35 are drawn on top, because that part of the study cannot be in a flat picture.
- When he jumps, the whole coast shifts a little as one, so islands keep their reflections.
- Only the mood on the screen and the next one are loaded. At a gate the new mood opens in a circle over the old one, both solid, so no sky shows through an island.
- `pack.py` scales to 0.75, puts the three arch layers together (they always move together) and fades the upper edge of the sun's glow, because a phone shows more sky than the source.
- Levels: spring, summer, autumn, winter, first bloom, winter, autumn, summer, spring.

## Contrast
The sea behind the rows is lighter than in `lab/coast`: red fish reach 1.6 to 3.1 against it, by colour alone. The switch **Pale outline**, off at the start (`?on=rim` turns it on), puts a thin light line round fish, boss, urchins and hero, 4.3 or more against the sea in every mood. Fish colours are unchanged. The gold edge is 2.9 to 5.5 against the sea and has a dark line under it.

## Open
Not tried on a real phone. In a phone-size browser without a graphics chip a frame takes 11 to 12 ms, against 9 to 11 with the first look, and up to 27 ms while a new mood opens at a gate.
