# How Bo Pop grew: the video

15.5 seconds, 1080 x 1920, 60 pictures a second. One chain of pops through seven real builds; at every landing the next one opens in a circle from his tip. No game file is changed.

The builds are in `clips.json`: version 1, version 2, version 5 (beach), `lab/coast`, version 6 (autumn), version 7 (first bloom) and today's game.

1. `node growth/film.cjs scout <version> <seed> 12` for each line of `clips.json` (with `LEVEL=<level>`): plays and writes down what happened.
2. `bash growth/shoot.sh`: films every clip, each starting where the one before it landed.
3. `node growth/end.cjs`: the ending, the two labels and the sound.
4. `bash growth/make.sh`: joins it all to `$OUT/bo-pop-grew.mp4`.

`python3 growth/pick.py <json>...` lists other stretches that go from one landing to the next. `OUT` is `/tmp/growth` unless set.

Added for the film: the big number counts on from clip to clip, and it opens with "Version 1" and "Version 9". Versions 1 and 2 had no music, so the band comes in with the third world; the soft rush of each opening is new.
