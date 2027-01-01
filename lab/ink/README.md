# Ink on paper, a second look on trial

The game of `lab/craft` (Bo Pop, as released), with a second look beside the coast. Rules, timing, controls and sound are the same files or untouched lines; only painting differs. Nothing here is online.

- **`ink.js`** holds the look. Drawn pieces stand in for the fish, both bosses, the hero, his hats, the hills, the ledge and the splashes. Every colour the rest of the game asks for goes through one function that gives back ink, paper or the one red. `ink.css` does the same for the shell.
- **Red means his**: hats, coins, where to land, perfect, a record, PLAY. Danger is black.
- **A pop** is one ink splash, no wider than the fish, gone in 0.4 s. A beaten boss is one big one. The small stars, white puffs and the boss's key are left out.
- **Five moods** are five lands on the horizon: hills, islands, bare trees in the wind, mountains with snow and a moon, trees in blossom.
- **Switch**: Look (Ink, Coast) in the test corner, kept on the phone under `bolbol.look`. First visit: Ink.
- **Pieces**: drawn by GPT as four pictures, cut by `ink/cut.py`. They are not in this repository; the build takes them from `<pictures>/ink`.

```
python3 lab/ink/ink/cut.py <sheets> <pictures>/ink
node shell/build.mjs lab/ink <pictures> --test
node lab/ink/look.cjs ink 2      # pictures of every kind of moment
node lab/ink/switch.cjs          # the switch, both ways
node lab/ink/pace.cjs            # time to paint, both looks
```
