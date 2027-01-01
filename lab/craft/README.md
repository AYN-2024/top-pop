# BolBol Pop: every jump is a decision

On trial, not online. Made from `lab/land`; with the switch **Rules** on "Today's" the engine is step for step that game. All numbers are in `CRAFT`, `engine.js`.

- **Groups of 1 to 3 fish**, spaced so that the next one is never reached without a leap. The first ten groups are laid by hand (`open`): one fish, two, two, three, a wide gap, three, a school of eight, and so on. They teach by where things stand; nothing is written.
- **A leap off the last fish** is perfect (0.07 s before to 0.10 s after), early or late. Perfect reaches every gap, keeps the speed and gives the second jump back. Early is low and short, late is shorter; both halve the speed gained. Late clears a near gap, sometimes a middle one, never a wide one. Without a tap he comes down and the chain ends.
- A plain tap is aimed at the next group, as far as the leap reaches. Any slide takes over from that.
- **Schools of eight** come after five perfect leaps without touching the ground (`lit`). 69% popped makes the leap ready, as before. All eight and a perfect leap = a perfect eight: celebration in the sky, behind the play, and the first of the next five.
- **The boss**: three schools before him. 17 of their 24 fish in one chain (69%) charge the drill. Otherwise three landings, as before.
- **Rewards in a run**: chain 10 gives an extra jump; 25, 50, 100, 150 ... an extra life, two held at most. Only what was really given is announced. Heroes open at 10, 25, 45, 70, 100, 150, at that moment.
- **Pace**: Slower runs at 0.85 and climbs more gently. Today's is the public game's.
- Off under the new rules: high road, fever, points, side wind, lone urchins, blockers. Open speed is unchanged.
- At the gate only sky and sea are drawn twice, the old ones as one picture, and the next mood's picture loads four seconds later.

## Make-believe players, 30 runs each (3 for no thumb), median best chain
| | public rules | new rules |
|---|---|---|
| nobody touches | 0 | 0 |
| mashes the screen | 3 | 5 |
| only jumps at what is in the way | 77 | 6 |
| beginner, tries 1 to 5 | 83, 78, 75, 81, 82 | 11, 15, 18, 21, 30 |
| experienced | 87 | 193 |
| experienced beats a beginner's fifth try | 48% | 97% |

The beginner's better timing from try to try is put in by hand: the table shows that the game rewards it, not that people learn it.

## Checks
`node craft.cjs` (rules), `node accept.cjs 30 new` and `... today` (table), `node look.cjs pictures | smooth 4 | accept [player] [from, to]` (the packed page; first `node shell/build.mjs lab/craft <pictures> --test`).

Gate between levels, phone screen, processor slowed four times: slowest picture 84 ms, was 448 in the first version of this build. Not tried on a real phone; sounds not heard.
