# The copy for CrazyGames

Made from the released page at the root, which is only read. Nothing here goes on the public page.

```
node store/crazygames/pack.mjs                       # out/ and out.zip, not committed
node store/crazygames/check.cjs "" 907x510,390x780   # plays it in a frame on another address; no sizes = all twelve
node store/crazygames/rate.cjs                       # the same run on 60, 144 and 165 Hz
node store/crazygames/covers.cjs <folder>            # three covers
SEED=11 CUTS='[[5.2,11.2],[32.6,43.8]]' node store/crazygames/video.cjs landscape <covers> <folder>   # and portrait
```

What differs from the public page, all in `pack.mjs` and `wide.css`: no public address and link previews; copying works inside a frame; the older spellings of "no text selection"; on wide screens the missions no longer lie over the score and the pause sheet fits; a hairline in the sky where a see-through layer repeats is gone. Rules, controls, sound and timing are the same files.

Keep measuring scripts out of this copy. The videos are played by a make-believe thumb with its lives topped up.
