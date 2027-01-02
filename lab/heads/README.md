# The big heads, on trial

`lab/grown` with other enemies: the types of every group chat, puffed up with air. Popping them lets the air out. Nobody dies. Nothing here is online. `engine.js` and `sound.js` are the files of `lab/sky`, byte for byte: rules, speed, jumps and sounds are the same.

- **Four heads, one huge sign each** (they are about 30 pixels wide on a phone): gold sunglasses, a lit phone at the mouth, pillow and sleep mask, a raised finger. Every group is a mix.
- **Types of behaviour only.** Never a real person, never a joke about a body, origin, religion or gender.
- **They react**: each taunts Bob in his own way as he comes near (no words), and panics just before the landing.
- **Popped**: for a blink flat and white hot, then the air bursts out, the empty skin flies off and the sign drops. The picture doesn't shake and nothing pauses for it.
- **The friend**: his score stands at the end of the bar from the first second, his name on his plate at the gate. Passing his score lets the air out of him in the bar. The end of a run says how much is missing. `Look.friend` is made up: no link, nothing is collected or sent. Not in the daily run or open speed.
- **Switch**: Look (New, Live) in the test corner.
- **Pieces**: drawn by GPT as sheets 6 to 8, cut by `cut-heads.py`, not in this repository.

```
python3 lab/heads/cut.py <sheets> <pictures>/grown        # the top, the gull, the gate
python3 lab/heads/cut-heads.py <sheets> <pictures>/grown
node shell/build.mjs lab/heads <pictures> --test
node lab/heads/shots.cjs new 2    # or old
node lab/heads/film.cjs           # frames of the heads in motion, the friend, the end of a run
node lab/heads/switch.cjs; node lab/heads/pace.cjs
```
