# BolBol Pop: on land

The latest build with the sea switched off: every level is on land. The sea of `lab/surf` is all still in here, for harder and later levels. `lab/surf` itself stays as it was. The game that is online stays as it was.

- **One setting**: `SEA.from` in `engine.js` is the first level under water. 0 = no sea, as now. With 5, levels 5, 7 and 9 are sea and 6 and 8 land. `?sea=2` in the address tries it without changing anything.
- With the sea off no level has gaps to fall through. With the sea on, gaps come only from the level that leads down.
- Every boss, beaten, jumped over or not, leads on to the next level on land, through the gate.
- Kept from before: top speed x2.6, touching the ground takes the speed back, mini bosses, the gate boss with the rings, hero powers, the last fish.

## Speed: Balanced or Before
The button **Speed** switches between runs; Balanced is the default. `RUNUP` in `engine.js`: `steady` and `fast`.
- **Balanced**: about 4% more each second off the ground: x1.3 after 7 s, x1.6 after 12, x2 after 18, x2.6 after 25. **Before**: x1.6 after 3, x2 after 6, x2.6 after 11.5.
- Balanced also drops two things that came on top of the number: the jump of the clock after every clean wave (its flash and stretch now grow with the speed), and the faster feet of later levels at the top, so x2.6 is the same real speed in every level. Later levels still start a little faster.
- Rows get longer and waves closer with the speed, so they follow the slower climb by themselves.
- Make-believe players, 48 runs each, so rough. Longest time off the ground in a run, median: weak 4.5 s, middling 14, strong 17. Fastest of a run, median: x1.2, x1.75, x1.94; one strong run in ten gets past x2.36. None held out the 25 s for x2.6.

Checks: `node land.js` (no gaps, on past every boss, never wet, the setting itself), `node test.js`, `node idle.js`, `SEA=0 node deep.js 3` (every gap in reach, every hero, x1 to x2.6), `node look.cjs land`. The sea's own checks switch it on by themselves: `node deep.js 1`, `2`, `4` to `6`; for `players.js`, `idle.js` and `look.cjs` give `SEA=2`.

Not tried on a real phone.

# How the sea works, from lab/surf

The sea upside down again, as in the first version (`lab/flip`, `lab/boss`), now as a level of its own: the water's surface is a mirror. On it BolBol runs on top and jumps up, below it he spins against its underside and jumps down. `lab/water` (right way up, on the seabed) and `lab/deep` (the land's level turned over) stay for comparison. The game that is online stays as it was. The button **Sea level** turns it off.

## The road
- Levels take turns: 1 on land, 2 under water, 3 on land, and so on to 9.
- **Down**: the boss on land is beaten, and BolBol goes on through the ground and the surface into the water. **Up**: the boss below is beaten, and he bursts out through the surface. Chain, speed and score go with him. The two worlds are cut exactly at the waterline, so it is one move.
- **Past a boss without beating him**: no prize and no wait. On land the ground cracks under him, below he shoots up at once.
- **Accidents**: a fall through a gap on land is a short trip. After 20 pops, or as soon as he touches the surface, he bursts back up.
- No gaps in level 1 until a player has made the first dive (`seen.deep`); in the daily run never.

## Under the surface
- The surface is the ground: flat, no gaps, no spikes. Touching it ends the chain and the speed. Nobody drowns.
- **Shoals** instead of the land's rows (`SHOAL`, `SHAPES`): arcs, waves, dives, climbs and now and then a flat one. `w.d` is how deep a fish hangs. He hops from fish to fish on the same beat however steep it is (`roll`, `g.next`), and the last fish is still the big launch. The long row before the boss is one long wave.
- Only fish right at the surface block somebody who skims along it. No mini bosses, no high road and no lone urchins down there; from level 4 an urchin can swim in a flat shoal.
- Jumps reach 1.15 times as far from the surface, and floating slows the clock (`WATER`, `g.tide`): 0.64 s back to the surface after a plain jump, 0.47 s on land. The faster fall after a jump is a land rule.
- Slides: forward and back as on land, down (or up) is the high jump. A hard swipe up, towards the surface, is the rocket landing; in the first moment of a jump it is not.
- One boss, the land's own, upright, with the rings on his belly.

## The picture and the sound
`sea.js`: the level's own coast stands on the waterline and hangs from it as a rippling reflection, then open deep water with the bottom far away. Water, light and far bottom are stand-ins drawn by code; the coast is the rendered one. The reflection is painted at low resolution, every second picture. No green fish down here, they would drown in the blue.
The music is muffled at 1500 Hz and keeps its tempo.

## The big leap from 69% of a wave
Switch **Big leap**: 69% (default) or Last fish. `SHARE` in `engine.js`, `on.share`.
- After 69% of a wave, rounded up (3 of 4, 4 of 5, 6 of 8), the big leap is ready and stays the same from every fish after that, the last one included. Before it: the normal leap. The last fish is one more pop, no extra leap; the short wait on it stays, so a late thumb is forgiven.
- The ready moment: a sound, a burst of stars and rings, and a golden glow on the hero while it lasts. No text, no meter.
- Unchanged: the giant row (45 of 64), the speed climb, open speed, which keeps the last fish. Switched off, the game is step for step what it was before.
- Reach (`node share.js`): 286 waves for each of seven heroes at x1, x2, x2.6. Every next wave, mini boss and blocker can be reached from at least one of the ready fish. The widest gaps need the second jump from the earlier fish, only a slide from the last one: that is the reason to stay on.
- Difficulty, simulated players, 32 runs each: about the same as with the last fish (`players.js`, add `share` to the switches).

## Packed
`node shell/build.mjs lab/land <pictures> --test` puts it in the shell with the test corner; without `--test` there is no corner. Open speed sits beside Play.

## Checks
- `node deep.js 1`: every way through. `2`: the thumb and the feel. `HERO=bee node deep.js 3`: every shoal in reach. `4`: full speed on the long row. `5`: three landings beat the boss, on both sides. `6`: no fish skipped in any shape, and the beat kept.
- `node test.js 1` to `8`, `node idle.js`, `node cam.cjs`, `node contrast.cjs`, `node look.cjs down|up|fight|past|sea|trip`.
- `ALIVE=1 MINI=target MAX=100 node players.js 12 1 chain,flip,fast,last,speed,deep strong`: whole runs, with a line about what is in sight: no moment without ground, surface or fish.

Make-believe players, 12 runs each, so rough: 2 weak, 8 middling and 12 strong ones reach the water, after about 18 s, and stay 16 to 19 s.

Not tried on a real phone. The sounds were not heard.

# Before this: a run that picks up speed

`lab/speed` with another way of getting fast and another camera. `lab/heroes` (the game that is online) and `lab/speed` stay as they were. The shapes of the curve and of the camera follow well known runners: numbers and behaviour only, no code and no art.

## Speed
The clock runs up by itself while he is in a chain, which means off the ground. 
- Times 1.6 after 3 s, times 2 after 6 s, times 2.6 after 11.5 s, and never more, a clean wave's kick included. That is times 2.6 of each level's own speed, at most 555 px a second.
- Touching the ground ends the streak, so it also takes all of the speed back, in 0.3 s. So does losing the chain in any other way.
- It is the clock (`g.rate`), so jumps keep their shape. The thumb's moments stay the same in real time.
- The wait on the last fish is 0.22 s at every speed. `node idle.js` checks that he is not carried on to the next row by himself.
- `g.pace` is the way to the top speed, 0 to 1. Wind lines, trail, longer rows and rarer wide gaps grow with it until the top.
- A clean wave gives a short kick and a whoosh. Wind lines and a trail grow with speed, behind everything that is played with. Rows get longer and wide gaps rarer.

Numbers: `RUNUP` and `RUSH` in `engine.js`.

## Sound
The band has one tempo (138) and one pitch, whatever the speed of the game. It no longer leans towards the player's row, and a clean wave no longer lifts the key.
- Every fish pops at once. At speed the notes come one for each step of the band and on the step, so the climb stays a tune and does not rattle. The last fish has his note at once.
- The coins' notes are thinned the same way, and the flutter of the spin stays as it is.
- What sounds like speed is the air he runs into, louder and higher from times 1.25 on.

## Camera
No zoom with speed. The view slides ahead by up to 20% of the screen, most of it at first, and goes on sliding until the top speed. It follows the clock itself, so when the ground takes the speed the view comes back with it, in about a quarter of a second upright and a bit over a third on its side. The screen slows down for that but never stands still or goes back. He is never closer to the left edge than 9% of the width. A mini boss who waits further off may still open the view, by a tenth at most. `node cam.cjs` measures it.

## Mini boss: Off, Target, Blocker, Mixed
The big boss at the gate has his own part below.
- **Target**: a mini boss in the gap, blue and soft, with a striped cushion on his head. He stands past the spot where BolBol drops if the thumb does nothing, so he needs a jump of his own. The first three are in reach of the last three fish, the next four stand further off, after that it takes a slide or the second jump. From above: one fat pop, and BolBol is thrown on to the next wave with chain and speed. Missed: the ground, so the chain and half of the speed. Run into from the side: a life and the chain, as with the big boss.
- **Blocker**: dark iron, red spikes, arms crossed, at the end of a wave. Running on to the last fish means running into him, which costs a life and the chain. Leave the row two to four fish early, over him.
- Mixed: two targets first, then either.
- Nobody stands under a high road, so high roads come a little less often while this is on.

Numbers: `MINI` in `engine.js`. By link: `?mini=mixed`.

## The boss at the gate
One sign for the whole game: **rings are for landing on, red spikes are not.** He wears the mini boss's rings, bigger, and red spikes on his front and back. No text.
- **From above, on the rings**: he is hurt and cracks, and BolBol is thrown up and on. The boss is knocked ahead as well, towards the gate, so nobody ever stops or turns back. He always stops a little past the spot where BolBol comes down if the thumb does nothing: each landing takes a jump of its own. The first leap, off the last fish, comes down on the rings however late in the wait it is taken; a slide bends it as always.
- **Three landings** beat him. The last one happens right in front of the gate, and the gate bursts open with him. Between two landings the clock never runs faster than times 2; the chain keeps its speed for afterwards.
- **With the charge** (45 of 64 fish, as before) one landing is enough: from the last fish BolBol flies up by himself, comes down on the rings and drills straight through.
- **His front**: a life and the chain, as before. **Over him without a touch**: safe, no prize, as before.
- What changed: coming down on top without the charge used to cost a life. Now it hurts him. The old warning (he turned red once the charge was out of reach) is gone, because he can still be beaten then.
- `beaten(g)` in `engine.js` is the one place where he counts as beaten. Numbers: `FLIP.boss`.

## Checks
- `node test.js 3`: the boss, three landings for every hero, level and speed.
- `node test.js 8`: the curve in seconds, no fish skipped, the wait on the last fish, and the next row in reach from every last fish. `X=4 node test.js 8` for one speed.
- `HERO=comet QUICK=1 node test.js 7`: every mini boss and blocker in reach at full speed, for one hero.
- `CURVE=fast MINI=target MAX=200 CAM=1 node players.js 8 1 chain,flip,fast,last,speed middling`: whole runs by make-believe players.
- `SPEED=1 MINI=mixed LAST=1 node guide.js 5`: the coin lines at full speed.
- `node page.cjs target 1`: the real page, with pictures in `coast/`.

Make-believe players, eight runs each, so rough, with the ground taking all the speed: a middling one runs at times 1.5 on average and reaches 2.3, a strong one 1.9 and 3.3.

Not tried on a real phone. The sounds were not heard.

# Before this: every hero can do something

`lab/last` plus one power for each hero. `lab/last` stays as it was. The daily run has no powers, so its course is the same for everyone.

| Hero | Power |
|---|---|
| BolBol | the game as it is |
| Captain | a wind of his own on every level, always from behind: when he would come down short, it carries him on to the row |
| Chef | after ten pops he tosses up a fish with each of the next three; each counts |
| Bee | a thumb still down when he starts to fall makes him hover, 0.45 s in each flight. Second jump and steering stay as they are |
| Frost | the row he lands on freezes: the fish stand, urchins in it pop like fish, and the last fish holds him 0.12 s longer |
| Queen | every row is two fish longer, the two with crowns |
| Comet | falls harder and pops the nearest three fish at once, also those he flew past; steers less than half as well |

Numbers are in `POWER` in `engine.js`. Nothing is explained in words: each card in Heroes shows its hero doing it. On this page all heroes are open (`TRY_ALL` in `index.html`); without it they open with long chains as before. Switches: **Hero powers**, **Last fish**.

The coin lines are worked out with the hero's own movement. For the bee they work whether the thumb lets go or hangs on.

Checks: `test.js 6` for the powers, `HERO=bee LAST=1 node guide.js`, `HERO=bee node players.js 16 1 chain,flip,fast,last`.

# Before this: last fish

`lab/fall` with one change to the chain. `lab/fall` stays as it was, for comparison.

**The one decision on a row: leap now, or one more fish?** Same tap and slide as before.
- Before: `T.leap` was one number, so a leap was as strong from the first fish as from the last. Nothing the player chose made a difference.
- Now every fish popped makes the next leap a little stronger, and the last fish gives the biggest launch in the game. Wait too long and he drops off the end, chain at risk.
- The extra strength goes into height. He comes down where the old leap came down, so he does not fly past the next row.
- On the last fish he crouches and a tap counts for 0.22 s after the pop (0.15 s with a very long chain; before: 0.10 and 0.05). A tap up to 0.06 s too early waits for it.
- How long the thumb stays down no longer changes a leap from a fish. Slides aim it as before.
- On a long row with holes the fish before a hole is a last fish too.
- Felt, not told: each pop hits harder than the one before, he hops and spins more, a drum and a climbing synth join in. The launch stops the picture for 0.075 s and has its own sound.

All numbers are in `EDGE` in `engine.js`. The buttons **Old chain** and **Last fish** switch between runs; the old chain is step for step the one of `lab/fall`. `?off=last` starts with it.

## Checks
`test.js` (parts 1 to 5; 5 is this rule), `LAST=1 node guide.js` (thumbs that follow the coins), `reach.js` (which taps reach the next row, from every fish), `listen.js` (loudness).

# Before this: the boss hits, and the fall speeds up

`lab/layers` with two rule changes. `lab/layers` stays as it was, for comparison.

## The boss
Before: from the moment BolBol was over the boss's middle he counted as past him, so coming down on the back half cost nothing. While blinking after another hit, every touch was free. With a spare life the boss threw him through the gate onto a full row, fanfare and all.
Now:
- Every touch on any part of him, at any time, costs a life and the chain. Without a life left the run ends.
- Jumping clear over him is safe, without the prize. Full speed (45 of 64 pops) drills through.
- Warning: as soon as full speed is out of reach he turns red, puts his spines out and stamps twice as fast.
- Hit: the picture stops for 0.32 s and goes red at the edges, the lost hat falls off the display, he is thrown and lands on bare ground. No fanfare at the gate.

## The fall
`DIVE` in `engine.js`: `one: 1.10` after a single jump, `two: 1.30` after a double jump. Gravity and top speed on the way down are both multiplied. The way up and the hops along a row do not change, so the beat stays. To try other numbers without touching code: `?fall=15,40` (percent). The switch **Faster fall** goes back to the old fall.
Measured: a plain ground jump falls in 0.47 s instead of 0.50 and lands at 264 instead of 240; a double jump 0.65 s instead of 0.78, at 312.

## Checks
`test.js` (parts 1 to 4) and `guide.js`; `OLDFALL=1 node guide.js` runs the coin lines with the old fall.

# The coast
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
