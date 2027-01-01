# Bo Pop: notes for whoever works on it next

The game was called BolBol Pop until version 9, and the hero BolBol; now he is Bob, a plumb bob. Always two words, with a small o in the logo. In the code and in saved games his id stays `bolbol`; the older versions, test builds and the address keep their names.

- **The game's source** is `lab/sky` (online, and locked: nothing is added without the owner's word): `engine.js` (rules, no drawing, no sound), `game.js` (camera, thumb, effects), `art.js`, `coast.js`, `sea.js`, `sound.js`, `missions.js`. Its README has the rules, the numbers and the checks.
- **The shell** is `shell`: opening, home, daily run, heroes, settings, pause, share. Its README tells how to build, check and release. The game's name is only in `shell/name.json`.
- **The page players open** is made from those two by `node shell/release.mjs <pictures folder>`. Never edit the root's `index.html`, `game/`, `coast/` or `ayn/` by hand. The pictures folder can be `coast/` itself, copied elsewhere first.
- **`lab/speed`** is on trial, not online: `lab/heroes` with growing speed, a wider view and mini bosses between the waves.
- **`lab/pace`** is on trial, not online: `lab/speed` with a run-up that starts quickly and flattens, and a view that slides ahead instead of zooming.
- **`lab/deep`** is on trial, not online: `lab/pace` with the sea as a full level.
- **`lab/open`** is on trial, not online: `lab/deep` plus open speed, a way to play without a top speed. The shell shows its button by itself when the packed game has it.
- **`lab/craft`** is the version that was online before: no height that grows with the streak, no birds, speed up to x2.8. `lab/sky` was made from it. It stands in `versions/v9-march`.
- **`lab/land`** came before that, with long rows. It stands in `versions/v7-rows`.
- **`lab/`** also keeps every test build on the way here, each with a README. **`versions/`** has the nine earlier versions, playable. `versions/v8-leaps` carries one correction, the one in `missions.js`: without it a stuck list of missions kept the game from opening. The sea level is on hold in `lab/surf`; its code is switched off in `lab/craft` and `lab/sky` (`SEA.from`).
- `lab/land` and the other coast test builds have no pictures of their own in this repository; without them they show plain sky, sea and ground.
- **Testers** open the page with a letter at the end of the address (`#a`), and only then it counts their play and offers a form: `shell/watch/README.md`. Everybody else gets the page without it.

## Settled

- The chain of pops is the heart, and the longest chain is the record. Nothing may break its rhythm.
- The slide's direction shapes the jump. Neither the top nor the screen ever goes back.
- No text explains how to play, and nothing shows the jump or the thumb.
- Music feels international. The jump is heard, the spin stays quiet, the pops come first.
- Long chains open heroes, coins don't. No payments, no ads.
- The daily run is the same for everyone, so hero powers are off in it.
- Decoration stays behind the play. Use only original art, names and sounds.

Open: not tuned with many real players yet; "only enemies kill" began as a trial rule.
