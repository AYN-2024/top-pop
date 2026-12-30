# Top Pop: notes for whoever works on it next

## What it is

You are a wooden spinning top that runs forward by itself. You slide your thumb to jump, land on the first of a row of marching pufferfish, and skim over all of them: a pop about every tenth of a second, points climbing behind you like stairs. The game is that moment, and then linking it to the next row.

## Settled

- The name is Top Pop.
- The chain of pops is the heart. Nothing may break its rhythm: no pause on a hit, no high bounce.
- The slide's direction shapes the jump, in proportion: back is short, up is high, forward is far.
- The screen never goes back, and neither does the top.
- No constant spin sound. The pops are the sound of the game.
- Music comes later.

Everything else is a proposal and can change: the look, the hazards, the spare lives, the gaps between rows, the numbers.

## The aimed jump

He leaves the ground the instant the thumb lands, so nothing feels late. The slide then bends that same jump during its first 0.26 s. Any landing puts him back to running speed, so a row pops every 108 ms at the starting speed after every kind of slide.

Measured from flat ground at the starting speed:

| Slide | How far | How high |
|---|---|---|
| Back | 31 px | 31 px |
| Back and up | 48 px | 71 px |
| Up | 65 px | 94 px |
| Tap, held | 151 px | 71 px |
| Up and forward | 203 px | 87 px |
| Forward | 232 px | 72 px |

## Code

Plain JavaScript, no build, no libraries. The only thing from outside is the Lalezar font from Google Fonts.

- `engine.js`: rules and movement. No drawing, no sound. Every feel number is in the table `T` at the top; the slide is `T.aim`.
- `game.js`: camera, thumb, effects, words on screen.
- `art.js`: all drawing. `sound.js`: all sounds. Both are made in code and are placeholders.
- `tools/test.js`: `node tools/test.js` checks the order of the slides, that a row pops the same after each one, and that the next row can be reached.
- `versions/`: the two earlier versions, playable.
- `index.html?slow=0.2` runs it in slow motion.

Use only original art, names and sounds.

## Music directions (suggestions, none chosen)

A row pops every 108 ms at first, which is a sixteenth note at about 139 BPM, so music at that tempo makes the pops sit in the beat. The game speeds up later, so the music has to follow or the speed has to stay fixed. One tune, with a drum layer that comes in as the chain grows and drops out on the ground.

1. **Dabke arcade (first pick):** derbake and handclaps, a mijwiz-like lead on a cheap 8-bit synth.
2. **Island platformer:** steel drum, upright bass, brushed drums.
3. **Runaway ragtime:** fast stride piano and a tuba, like a silent film chase.

## Open

- Does the aimed jump feel right in the hand?
- The back slide is a short save in front of a row, and almost never the way to the next one. Give it a reason, or leave it as a save.
- How long a run should last. Not tuned with real players.
- Final art, sound and music.
