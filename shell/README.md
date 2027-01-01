# The AYN Beirut shell around the game

Opening, home, daily run, heroes, settings, pause and share, in this game's own look. The shell never touches the rules: it takes the game's files as they are and packs them.

```
node shell/build.mjs lab/land <folder with the coast pictures>   # makes shell/out, which is not committed
node shell/pictures.cjs                                            # icon.png and preview.jpg, then build again
node shell/test.cjs 390 780                                        # plays it with real touches
```

- **A new version of the game** drops in by building again from its folder. The few places the shell holds on to are in `HOOKS` in `build.mjs`; if the game moved one, the build stops and names it.
- **The name** is only in `name.json`, with the title's two lines, the one-line description and the public address. The link is shared only from the public address itself.
- **Pictures** are not in this repository; the build copies them. `preview.jpg` shows them too, so it is left out as well. A release is the one place where they are added.
- **Home**: the coast moves behind the title and the player's own top spins on the gold edge. A new visitor sees the first level's mood, after that another mood each day. The three missions, the daily run and the heroes are here.
- **Daily run**: one course a day for everybody, from midnight on the player's clock, as often as they like. Its best chain is kept apart.
- **Pause** also comes by itself when the phone goes to another app. Afterwards time picks up over a second. Leaving a run counts what was reached.
- **Test corner**: `--test` adds one small button on home with the switches being compared (`corner.html`). Releases are built without it. Check: `node shell/corner.cjs 390 780`.
- Test switches, "Start near" and level buttons are not in the packed game. The rules are the final ones: chain first, coin guide, only enemies kill, faster fall, last fish and hero powers.
- Progress is kept in the browser of one phone, under `bolbol.v1` and `bolbol.shell.v1`. Nothing is sent anywhere, except by testers who open the page through a link of their own: see `watch/README.md`. The font is Lalezar (SIL Open Font License), served from here.

## Release

`node shell/upgrade.cjs <folder with the version online now>` checks that a player's heroes, records and settings survive the update.

`node shell/regress.cjs 390 780` checks what the others leave out: the fish on many roads, the first step, minis, the boss with every hero, lives, the tab in the background, the names.

`node shell/whole.cjs` checks the packed game as a whole: every hero, the boss, the sea and back, the daily run, sound, sharpness, loading. Then, on a branch made for it, `node shell/release.mjs <pictures folder>` puts the packed game at the root, moves the version that stood there to `versions/` (change the `keep` line for it first; `v9-march` is the last one) and lists them all. In a release the test links (`?level=` and the like) do nothing.

What the heroes can do is said in a few words on their cards; the words are in `name.json`.
