# The grown-up look, on trial

The game of `lab/sky` with a second look beside the live one. `engine.js` and `sound.js` are the same files, byte for byte; only painting differs. Nothing here is online.

Who it is for: adults of about 18 to 35, playing for two minutes in a break. The live look was read as a game for small children.

- **`grown.js`** holds the look: carved wood and old iron in flat facets, like the coast behind it. Tired eyes instead of round white ones, no black outline, darker colours.
- **Bob**: the wood is drawn, his face and the inlays are code, because they go round him. Half-shut eyes, crooked mouth. The tarboosh stays.
- **Fish**: bored until he is over them, then all teeth. Same four colours, darker.
- **Boss**: calm, furious once he has been hit, frightened when full speed is coming. One target for both bosses, painted on iron: land here.
- **Letters**: Barlow Condensed, heavy and leaning forward (`Barlow.woff2`, SIL Open Font License). A thin edge and a hard drop instead of the fat line. `grown.css` does the same for the shell.
- **In the air**: stars are embers, round puffs are chips of dust, confetti is bone, amber and red.
- **Switch**: Look (New, Live) in the test corner, kept on the phone under `bolbol.look`. First visit: New.
- **Pieces**: drawn by GPT as three sheets, cut and coloured by `cut.py`. They are not in this repository; the build takes them from `<pictures>/grown`.

```
python3 lab/grown/cut.py <sheets> <pictures>/grown
node shell/build.mjs lab/grown <pictures> --test
node lab/grown/shots.cjs new 2    # or old: pictures of every kind of moment
node lab/grown/switch.cjs         # the switch, both ways
node lab/grown/pace.cjs           # time to paint, both looks
```

When `lab/sky` moves on: copy its `engine.js`, `game.js` and the rest here again and put back the places in `game.js` that say `Look`.
