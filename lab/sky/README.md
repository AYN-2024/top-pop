# Heights and birds (the game that is online)

The version before (`lab/craft`) with one rule more, `g.on.sky`. With it off the engine is `lab/craft` step for step (checked). Everything below the line is the README of `lab/craft`.

Build: `node shell/build.mjs lab/sky coast --test`. Test corner: Heights and birds (New or Live), Heroes, play from a streak of 50, play from the first boss. The streak start is practice and sets no record.

## The rules
- **No top to the height.** A perfect leap rises `1 + streak / 50` times as high: twice at 50, three times at 100, and so on. The leap keeps its length in time at streak 0, so the start feels as it does now.
- **Gravity is never capped.** He falls faster the higher he comes from. The thumb's windows stay in real time.
- **Speed has no top.** The climb to x2.8 is the one from before (x1.3 after 10 s off the ground, x1.6 after 18, x2 after 28, x2.8 after 44), then it goes on by 0.2 every 4 seconds (`SKY.gain`). Only the ground puts it back. The music keeps its pace. In the fight with a boss who was not drilled the clock still holds at x2.
- **Nothing else slows him down.** Taken out: the top in pixels, which made every new level slower (x2.67, 2.55, 2.45); the half of the speed a mistimed leap cost; birds and near groups so close that he hung over them (`SKY.flow`, `SKY.leg`: forward speed in a flight of birds was 83% of the run, now 96%).
- **The road is laid for the streak**: gaps fit the leap he will have. If the streak breaks, the road not yet seen is laid again for short leaps, and birds out of reach fly off.
- **Birds** (`flock`): come after perfect leaps, one at first, two from a streak of 20, three from 45, each higher than the last. Landing on one from above is like landing on a last fish: a tap throws him 1.2 times as high again and gives the air jump back. A bird is not a pop. No tap, or a miss: a long fall. Under the fall wait 8 fish for each bird.
- **Momentum is kept** (`PUSH`, `carryOn`). He used to drop to 85% of his running speed on every group. Now he goes from fish to fish as fast as he flies (106%), a fall from high up pushes the clock by up to a quarter, wearing off over 3 seconds unless the next landing renews it, and on a group of six or more it also carries him along faster.
- **The fish have a clock of their own** (`MARCH`, `marches`, `parade`, `level` in `engine.js`). While the streak lasts the plan is kept: a group sets off so that it is in its place as he lands. Once he has missed, or stands at a wall, they walk on at 35 a second of real time, over the steps of the ground, past him, and new groups follow (about one a second at a wall). A group waits at the edge above him until he has stood there 1.1 seconds. The first fish he pops puts the plan back. Their feet run on real time too (`beat`, `game.js`).
- **Coins fill the gap between two groups** as long as they are outside the picture (`loosen`, `refill`, `late`; `g.sight` = where the picture ends, set by the view). In the picture a coin never moves. As in the public game, the coins of a jump that can't be made any more fade out.
- **Open speed says its one rule in words**: on its button, at the start of every run until the first pop, and at the end, where the picture holds for half a second and names what ended the run (`ENDS` in `game.js`: the ground, or the side of a fish). Nothing else in the game explains itself in text. The ground counts only after the first pop, as before.
- **On trial: his jump is his own** (`FREE`, `ownJump` in `engine.js`; `g.on.free`, switch Jumps). Live, every well timed tap is led onto the next group, however near or far it stands, so tapping is enough. With the switch a leap goes as far as a leap goes. Help is left only for groups close to where he comes down, half a leap off at the start, 11% at a streak of 30, 6% from 200; the rest is steering, the moment of the tap, or the second jump. Birds keep 22%. From a streak of 25 the coins show only the way up. Simulated, median best chain: (20 runs, same players with the switch off and on): perfect taps without steering 330 and 59, experienced 219 and 90, expert 330 and 118, a beginner's five tries 16 23 19 21 29 and 19 28 34 34 44, so beginners get a little further, not less. `camera.cjs` runs with the switch off, because it only taps; with it on, how often the landing is in the picture is not measured yet. `regress.cjs` plays with taps alone, so it asks for a streak of 8 there, not 16.
- **The camera holds still while the streak lasts** (`AIR`, `look` in `game.js`). It used to open and close on every leap, threefold at x3, and on a wide window the ground left the picture, because the sums used the phone's ground line. Now the lens opens for the leaps of this streak, stays, and lets go on the ground; for birds the picture goes up with him. Fast, it only moves when he or the ground would leave it. `node lab/sky/camera.cjs` measures it on a phone and a laptop, up to x6: run it after every change to camera, height or speed. Zoom a second at x4: phone 102% before, 8% now; laptop 234%, 1%.
- **Big screens**: at most 2.6 million points (`MOST`), coins are small pictures made once, the window is filled up to 2.1 times as wide as high, and a press beside the picture counts during a run. If the graphics chip drops the canvas, everything kept as a picture is made again (`contextrestored`).
- **A huge jump that lands on a fish** is celebrated (`SMACK`, `smack` in game.js and sound.js; picture and sound only, no points). It starts at a fall of 210, a little under the leap of a streak of 50, and grows with the height up to 1100: a boom, dust along the ground, the fish jump with fright, and from a fall of about 500 paper and a brass chord.
- **The picture** opens as he climbs, goes up with him, and leads him down. He and the birds are drawn up to 1.4 times bigger in the widest picture.

Numbers: `SKY` in engine.js, `AIR` in game.js.

## Checks
`node lab/sky/craft.cjs` rules. `node lab/sky/accept.cjs` make-believe players (`NOSKY=1` for the public rules). With Playwright, after a build with `--test`: `corner.cjs` the test corner, `sight.cjs` how long the next landing is in the picture, `look.cjs smooth` speed.

Median best chain of 20 runs each, this build / public: beginner tries 18 18 24 27 38 / 11 13 19 22 31, experienced 189 / 215, expert 334 / 401 (three minutes each).

How long the next group is in the picture before he lands, middle: 0.7 s up to x4, a quarter of a second from x5 on. The road itself stays possible at x12. `slow.cjs` shows where he is slower than he runs.

---

# Bo Pop: every jump is a decision

Online: this is the game at the root. Made from `lab/land`; with the switch **Rules** on "Today's" the engine is step for step that game. All numbers are in `CRAFT`, `engine.js`.

- **Groups of 1 to 3 fish**, spaced so that the next one is never reached without a leap. The first ten groups are laid by hand (`open`): one fish, two, two, three, a wide gap, three, a school of eight, and so on. They teach by where things stand; nothing is written.
- **A leap off the last fish** is perfect (0.07 s before to 0.10 s after), early or late. Perfect reaches every gap and keeps the speed. Early is low and short, late is shorter; both halve the speed gained. Late clears a near gap, sometimes a middle one, never a wide one. Without a tap he comes down and the chain ends.
- A plain tap is aimed at the next group, as far as the leap reaches. Any slide takes over from that.
- **Schools of eight** come after five perfect leaps without touching the ground (`lit`). 69% popped makes the leap ready, as before. All eight and a perfect leap = a perfect eight: celebration in the sky, behind the play, and the first of the next five.
- **The boss**: three schools before him. 17 of their 24 fish in one chain (69%) charge the drill. Otherwise three landings, as before.
- **Two jumps in one flight at most.** Any touch (a head, a mini boss, the ground) gives the one in the air back; nothing is stored. Before, the extra jump of chain 10 came on top of the normal one, which made three. Tapped on the way down it finds the next group; tapped while he still goes up it is a plain hop, otherwise hammering the screen made chains of 72.
- **Coins** fill an extra life: 100 for one, two in hand at most, nothing else gives one. At the top left stand three BolBols, the most there can be: the one he plays with is full, the other two are pale and empty and fill up from the tip, one after the other, as the coins fly in. They are four fifths of his size on the road. No coin counter. So the coin lines stay for good now.
- **Score**: a pop is worth its place in the chain (1, 2, 3 ...), the ground starts it at 1 again. A beaten boss pays ten pops. Kept as `score` in the save, apart from the old points in `best`.
- **On screen**: the score is the big number from the first step, each digit a wheel that rolls to the new value, no panel behind it (small kept pictures, so it costs a few stamps). The streak stands in the middle, 46 px (70% of the 66 it had).
- **The fish walk** towards the place where he meets them, all at one pace (a tenth of his own, `WALK` in `game.js`), the feet turning by the ground covered. Each is exactly in its place when he can touch it, so gaps, beat and aim stay as laid; the engine does not know about it. Frost's ice stops the feet. The same in Open speed; on Today's they step on the spot as before. Never over an edge (checked over 30 roads each).
- **The walk and the start of `lab/land`** (switch Walk and start, `on.march`; Live = as in `versions/v8-leaps`). A group sets off 130 before he lands on it and comes at 35 a second, its fish shoulder to shoulder, the feet by the clock and twice as fast once it walks (`parade`, `game.js`). Live they come at about 15 a second with feet half as fast. Drawn only, as before: at the landing the first fish is in its place, so rules, gaps and aim do not know about it. He starts at the running speed of `lab/land` (`CRAFT.full`, 5% quicker than live); from times 1.3 on the climb is the same. Over 24 roads: never over an edge, never into a mini boss, off by 0.2 at the pop (middle), 2.7 at worst. Make-believe players do as well as with the live start (`START=live node accept.cjs 30 new`): beginner 11 14 18 22 31, experienced 170, 94% of pairs.
- **One look, one meaning** round the hero: gold ring and star tail = perfect leap; gold glow = the big leap is ready; white ring = second jump; white streak = speed; dust = on the ground; fire = smashing through (the comet, or full speed before the boss); white puff and bits = that fish popped. Gone: the sparks that counted perfect leaps, stars in every pop, rings round coins, powers and waves, puffs for early and late, gold in the boss hits.
- **Camera** (`CAM`, `game.js`): one value moves his place and the lens together with the speed. First step: he stands at 38% of the width, 7% closer; top speed: 13%, the view as it was tuned there before. Back together when the ground takes the speed; the world never slides back. In a boss fight he stands nearly as far left as at top speed, so the boss is seen in time. Before, he was pulled left on every group. Measured at perfect play: a group is on screen at least 0.52 s before he lands on it, the same as before at top speed, more at every slower speed.
- **The boss goes down** (`MOMENT`, switch Boss moment): a hold of 0.09 s, 0.3 s at 30% speed with the view 7% closer, back to full speed over 0.22 s. Only picture and rules slow down, not the music; speed and chain stay. A tap in that moment is kept and counts right after it. The gate stands 70 further on (`CRAFT.door`), its doors swing open when he is beaten, and the paper flies when BolBol goes through. His flight and the school he lands on are the same; a tap at any time after the kill still ends on fish (24 roads, two heroes, both ways to beat him).
- **The end**: the score's digits spin and stop from left to right (1.3 s for five), then the longest streak. A tap stops them, AGAIN starts at once.
- Heroes open at chains of 10, 25, 45, 70, 100, 150, at that moment: a banner in the run, a line at the end. They wait in Heroes until the player picks one; before, the newest was put on by itself.
- **Along a group** he takes 16 ticks from fish to fish (`beat`, was 13: 19% slower), exact for every hero. He pops the whole group by himself, as always; each burst is now no wider than its fish. Comet still takes three at once, that is his power.
- **Pace**: Slower runs at 0.85 and climbs more gently. The first steps are 12% quicker (`start`), gone by times 1.3. Today's is the public game's.
- **Trails** won by missions wait in Heroes until the player picks one (`picked` in the save). Before, the newest was put on by itself and looked like fire from the first step; saves from then start plain once, with the trail still won.
- Off under the new rules: high road, fever, points, side wind, lone urchins, blockers. Open speed keeps its rules.
- At the gate only sky and sea are drawn twice, the old ones as one picture, and the next mood's picture loads four seconds later.

## Make-believe players, 30 runs each (3 for no thumb), median best chain
| | public rules | new rules |
|---|---|---|
| nobody touches | 0 | 0 |
| mashes the screen | 3 | 2 |
| only jumps at what is in the way | 77 | 7 |
| beginner, tries 1 to 5 | 83, 78, 75, 81, 82 | 11, 14, 18, 22, 22 |
| experienced | 87 | 174 |
| experienced beats a beginner's fifth try | 48% | 94% |

Median score, new rules: mashing 5, only jumps 225, beginner 135 to 514, experienced 39,383.

The beginner's better timing from try to try is put in by hand: the table shows that the game rewards it, not that people learn it.

## Checks
`node craft.cjs` (rules), `node accept.cjs 30 new` and `... today` (table), `node look.cjs pictures | smooth 4 | accept [player] [from, to]` (the packed page; first `node shell/build.mjs lab/craft <pictures> --test`).

Gate between levels, phone screen, processor slowed four times: slowest picture 84 ms, was 448 in the first version of this build. Not tried on a real phone; sounds not heard.
