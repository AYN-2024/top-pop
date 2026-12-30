# Top Pop: notes for whoever works on it next

## What it is

You are a wooden spinning top that runs forward by itself. You tap to jump, steer with your thumb in the air, land on the first of a row of marching pufferfish, and skim over all of them: a pop about every tenth of a second, points climbing behind you like stairs. The game is that moment, and then linking it to the next row.

## Settled

- The name is Top Pop.
- The chain of pops is the heart. Nothing may break its rhythm: no pause on a hit, no high bounce.
- He is steered in the air, like the old platform games, with one more jump up there (asked for by Alaa after playing v3). The earlier versions stay playable.
- The screen never goes back, and neither does the top.
- No constant spin sound. The pops are the sound of the game.
- Music comes later.

Everything else is a proposal and can change: the look, the hazards, the spare lives, the gaps between rows, the numbers.

## Control in the air (v4)

- A tap jumps at once. Holding goes higher, letting go early goes lower.
- While the thumb is down, left and right change his speed for the whole flight, from 0.15 to 1.5 times running speed. He never goes backwards. Lifting the thumb keeps the speed he has.
- One more tap in the air is the second jump. One for each flight. Any head, or the ground, gives it back. The gold ring under him means he still has it.
- A tap just before a head counts as a leap from that head, and keeps the spare. A tap just above the ground uses the spare if a chain is going, because that saves the chain.
- Landing puts him back to running speed, so a row still pops every 108 ms.
- New gap, `wide`: about 1.7 times a plain leap, made for the second jump.

From flat ground at the starting speed: held 156 px far and 76 high, full forward 231, full back 33, with a second jump up to 425 far and 144 high.

The details above (the refill, the wide gap, the numbers) are design choices to try, not decisions by Alaa.

## Code

Plain JavaScript, no build, no libraries. The only thing from outside is the Lalezar font from Google Fonts.

- `engine.js`: rules and movement. No drawing, no sound. Every feel number is in the table `T` at the top; the air control is `fwd`, `slow`, `push`, `steer` and `air`.
- `game.js`: camera, thumb, effects, words on screen.
- `art.js`: all drawing. `sound.js`: all sounds. Both are made in code and are placeholders.
- `tools/test.js`: `node tools/test.js` checks the steering, the second jump, the row's rhythm, and that the next row can be reached.
- `versions/`: the three earlier versions, playable.
- `index.html?slow=0.2` runs it in slow motion.

Use only original art, names and sounds.

## Music directions (suggestions, none chosen)

A row pops every 108 ms at first, which is a sixteenth note at about 139 BPM, so music at that tempo makes the pops sit in the beat. The game speeds up later, so the music has to follow or the speed has to stay fixed. One tune, with a drum layer that comes in as the chain grows and drops out on the ground.

1. **Dabke arcade (first pick):** derbake and handclaps, a mijwiz-like lead on a cheap 8-bit synth.
2. **Island platformer:** steel drum, upright bass, brushed drums.
3. **Runaway ragtime:** fast stride piano and a tuba, like a silent film chase.

## Open

- Does the steering feel right in the hand? Tried only in a phone-size browser.
- Does a second jump on every flight make the chain too hard to lose? If so, first try giving it back only for clearing a whole row.
- How long a run should last. Not tuned with real players.
- Final art, sound and music.

## Playable pages (private to Alaa)

- v4, air control: https://claude.ai/artifact/M7TqdLEWdgQtSKbjJBSknw
- v3, the slide: https://claude.ai/artifact/XDEGq4vC11u3XSqu9hUEBc
- v2, tap and hold: https://claude.ai/artifact/BWMSUyfa1XGABDRP4kdrBn
