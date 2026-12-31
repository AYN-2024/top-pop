# The AYN Beirut shell around the game

Opening, home, daily run, heroes, settings, pause and share, in this game's own look. The shell never touches the rules: it takes the game's files as they are and packs them.

```
node shell/build.mjs lab/layers <folder with the coast pictures>   # makes shell/out, which is not committed
node shell/pictures.cjs                                            # icon.png and preview.jpg, then build again
node shell/test.cjs 390 780                                        # plays it with real touches
```

- **A new version of the game** drops in by building again from its folder. The few places the shell holds on to are in `HOOKS` in `build.mjs`; if the game moved one, the build stops and names it.
- **The name** is only in `name.json`, with the title's two lines, the one-line description and the public address. While `url` is empty, sharing sends the words without a link.
- **Pictures** are not in this repository; the build copies them. `preview.jpg` shows them too, so it is left out as well.
- **Home**: the coast moves behind the title and the player's own top spins on the gold edge. A new visitor sees the first level's mood, after that another mood each day. The three missions, the daily run and the heroes are here.
- **Daily run**: one course a day for everybody, from midnight on the player's clock, as often as they like. Its best chain is kept apart.
- **Pause** also comes by itself when the phone goes to another app. Afterwards time picks up over a second. Leaving a run counts what was reached.
- Test switches, "Start near" and level buttons are not in the packed game. The rules stand as the test build starts them: chain first, coin guide and only enemies kill on; pale outline off.
- Progress is kept in the browser of one phone, under `bolbol.v1` and `bolbol.shell.v1`. Nothing is sent anywhere. The font is Lalezar (SIL Open Font License), served from here.
