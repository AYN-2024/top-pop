# BolBol Pop: open speed

`lab/deep` plus a second way to play, in which the game has no top speed. `lab/deep` stays as it was, and with the switch **Open speed** off this is step for step the same game.

## The rules
- He gets faster for as long as he stays off the ground: times 2 after 6 s, times 3 after 15 s as in the usual game, then .08 more in every second, without an end.
- One touch of the ground ends the run, and so does running into the side of a fish. A tap starts the next one; for the first 0.8 s it does not count, because a thumb at speed is still tapping.
- **The record is the pops.** The top speed stands under it. Speed only depends on how long a run lasts, so it says nothing the pops do not say, and the later he leaves a row, the more he pops.
- Nothing else is on the road: no bosses, mini bosses, sea, holes, high road, urchins, wind, coins or rocket landing. Hero powers are off too (two more fish in a row, or a hover, would make records that cannot be compared); the look stays. These chains open no heroes and count for no missions.
- Every row is in reach of a plain tap on its last fish. Slides still bend the jump, but nothing asks for one: at speed there is no time.
- The rows march on the spot and grow with the speed. A long row that walks turns round under him and ends elsewhere than it was laid for.
- At each whole step (x2, x3, ...) the coast changes its mood. From times 3 on the view opens up, by 60% at most. The shaking, the flashes and the held breath at a launch get smaller with speed. The music keeps its tempo.

Numbers: `OPEN` and `RUNUP.open` in `engine.js`; `openRun(g, on)` switches the rules.

## Where the limits are
`node open.js 1`, 210 rows at each speed. No fish skipped and every row in reach at all of them.

| Speed | Time for the tap on the last fish | With the rescue just above the ground | End of a row in sight before its last pop |
|---|---|---|---|
| x3 | 220 ms | 230 to 290 | 380 ms |
| x4 | 165 | 170 to 225 | 340 |
| x6 | 110 | 115 to 170 | 290 |
| x8 | 83 | 85 to 145 | 240 |
| x10 | 66 | 70 to 125 | 190 |
| x15 | 44 | 45 to 105 | 120 |

So the road never becomes impossible: a thumb without any error was still going at x17.6 after 200 s. People run out first. About a quarter of a second is what it takes to answer to something seen, so from about x8 on rows are played by rhythm.

`node open.js 2`, make-believe players whose errors are guesses, half of the runs are shorter: beginner 77 pops, x2.8, 16 s; middling 222, x4.1, 31 s (40 runs each); strong 1,441, x8.5, 86 s (14 runs).

`node open.js 3`: the rules, and that nothing changed with the switch off. In the packed game: `node shell/build.mjs lab/open <pictures>`, then `node shell/open.cjs`.

Not tried on a real phone. The sounds were not heard.

# Before this: the sea is the other half of the game

`lab/pace` with the sea as a level of its own. `lab/pace` and the game that is online stay as they were. The button **Sea level** turns it off; then it plays step for step like `lab/pace`.

## The road
- Levels take turns: 1 on land, 2 in the sea, 3 on land, and so on to 9. A sea level is laid by the same code as a land level (`grow`, `stages`, `runUp`), so rows, last fish, gaps, high road, lone urchins, mini bosses, blockers, long rows, boss, speed, rocket landing, coin lines and hero powers are all there. y counts away from the ground overhead.
- **The way down**: the gate boss is beaten, by three landings on his rings or by one with the charge from the giant row, and BolBol goes on straight down through the ground. Chain, speed and score go with him, and the shot ends on a full row by itself. The sea boss hangs from the ground upside down, same rules, and sends him up the same way.
- **Past the boss any other way** (over him without a touch, or hit with a life left): one more row, then the land ends and he drops in. So everyone who gets past the first boss is in the sea next, and level 2 is the sea for all.
- **Accidents**: a fall through a gap is a short trip to the other side, 20 pops or a miss brings him back. It works both ways: out of the sea he pops fish that float on the water.
- **No gaps in level 1** until a player has made the first dive (`seen.deep`, kept on the phone). In the daily run there are none in level 1 for anybody, so it stays the same road for everyone.
- From level 3 the giant row has a hole. The leap over it is a normal leap; only the leap off its very last fish is aimed at the boss (`press`).
- `descend(g, floor)` in `engine.js` is the one call that takes him from a beaten boss to the other side.

## The thumb down there
Down is away from the row. A slide up or down at the start of a jump both mean "high", as before. The rocket landing is a hard swipe towards the ground, so up. It only counts after the first quarter of a second of a jump, so a slide that aims a jump never sets it off.

## The picture
The sea is the land's own drawing turned upside down: ground at 36% of the height from the top, room below. Gaps show daylight from above. The backdrop is the level's mood in the mirror, tinted blue. Fish reach 1.8 to 3.4 against it by colour alone (land: 1.6 to 3.1).
Sea levels use summer and winter only, because of the order of the moods.

## Checks
- `node deep.js 1`: every way through at every level, slow and at top speed, trips both ways, no gaps before the first dive, the daily run. `2`: the swipes. `HERO=bee node deep.js 3`: every row, mini boss and blocker in reach. `5`: three landings beat the boss and lead through the ground, on both sides. `4`: full speed on the long row.
- `node look.cjs down|up|sea|trip|hard`: pictures from the real page, needs the pictures in `coast/`.
- `MINI=target MAX=260 node players.js 12 1 chain,flip,fast,last,speed,deep middling`: whole runs, with a line about the sea.

Make-believe players, 12 runs each, so rough: the sea is reached by 2 weak, 6 middling and 12 strong ones, after about 17 s, and lasts about 15 s. Best chains are close to those without it.

Not tried on a real phone. The sounds were measured, not heard.

# Before this: a run that picks up speed

`lab/speed` with another way of getting fast and another camera. `lab/heroes` (the game that is online) and `lab/speed` stay as they were. The shapes of the curve and of the camera follow well known runners: numbers and behaviour only, no code and no art.

## Speed
The clock runs up by itself while he is in a chain, which means off the ground. 
- Times 1.6 after 3 s, times 2 after 6 s, times 3 after 15 s, and never more, a clean wave's kick included. That is times 3 of each level's own speed, at most 640 px a second.
- Touching the ground ends the streak, so it also takes all of the speed back, in 0.3 s. So does losing the chain in any other way.
- It is the clock (`g.rate`), so jumps keep their shape. The thumb's moments stay the same in real time.
- The wait on the last fish is 0.22 s at every speed. `node idle.js` checks that he is not carried on to the next row by himself.
- `g.pace` is the way to the top speed, 0 to 1. Wind lines, trail, longer rows and rarer wide gaps grow with it until times 3.
- A clean wave gives a short kick and a whoosh. Wind lines and a trail grow with speed, behind everything that is played with. Rows get longer and wide gaps rarer.

Numbers: `RUNUP` and `RUSH` in `engine.js`.

## Sound
The band has one tempo (138) and one pitch, whatever the speed of the game. It no longer leans towards the player's row, and a clean wave no longer lifts the key.
- Every fish pops at once. At speed the notes come one for each step of the band and on the step, so the climb stays a tune and does not rattle. The last fish has his note at once.
- The coins' notes are thinned the same way, and the flutter of the spin stays as it is.
- What sounds like speed is the air he runs into, louder and higher from times 1.25 on.

## Camera
No zoom with speed. The view slides ahead by up to 22% of the screen, most of it at first, and goes on sliding until times 3. It follows the clock itself, so when the ground takes the speed the view comes back with it, in about a quarter of a second upright and a bit over a third on its side. The screen slows down for that but never stands still or goes back. He is never closer to the left edge than 9% of the width. A mini boss who waits further off may still open the view, by a tenth at most. `node cam.cjs` measures it.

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
