# Top Pop: notes for whoever works on it next

## What it is

You are BolBol, a wooden spinning top that runs forward by itself. You tap to jump, steer with your thumb in the air, land on the first of a row of marching pufferfish, and skim over all of them: a pop about every tenth of a second, points climbing behind you like stairs. The game is that moment, and then linking it to the next row.

## Settled

- The name is Top Pop.
- The chain of pops is the heart. Nothing may break its rhythm: no pause on a hit, no high bounce.
- The slide aims the jump at launch, with version 3's power. In the air the thumb steers only lightly: stronger steering was tried and was too much control. One more jump in the air. The earlier versions stay playable.
- The screen never goes back, and neither does the top.
- The hero is the wooden top in a tarboosh, and his name is BolBol. The game does not introduce him by name yet; that will come in another way. A drone version was tried and dropped.
- No indicators in the air: no path, no landing mark, no arrow, no thumb mark, no ring for the second jump. Only his shadow stays.
- No how-to text anywhere in the game. The player finds the moves alone.
- The music has to feel international. A dabke track was tried and dropped.
- The game has music, a jump you can hear, and the spin, with Holy Roly (repo AYN-2024/ROLY) as the reference for quality. The spin stays quiet: in version 2 it was much too loud.

Everything else is a proposal and can change: the look, the hazards, the spare lives, the gaps between rows, the numbers.

## Control (v4)

- A tap jumps at once. A slide in the first 0.26 s aims that jump: forward far, up high, back short. This is version 3's launch, and `tools/test.js` checks that it matches exactly.
- After that, left and right steer lightly: full forward adds 0.25 of running speed, full back takes away 0.425. That is half of what the first build of version 4 had. He never goes backwards.
- One more tap in the air is the second jump. One for each flight. Any head, or the ground, gives it back.
- A tap just before a head counts as a leap from that head, and keeps the spare. A tap just above the ground uses the spare if a chain is going, because that saves the chain.
- Landing puts him back to running speed. A row pops every 108 ms at every running speed.
- New gap, `wide`: about 1.7 times a plain leap, made for the second jump.

The refill, the wide gap and the numbers are design choices to try, not settled.

## Sound

All made in `sound.js`, in code, nothing sampled. One key (D major) and one clock: a pop is a sixteenth note, 138.5 beats a minute.

- **Band:** an original 32-bar platform-game tune: slap bass, clean guitar, kick, snare and hat, a marimba hook, and a synth that sings the chorus. A first take, not settled. To use another tune, change `HOOK`, `CHORUS`, `CHORDS`, `BASS` and `play`, or play a Suno track cut to 138.46 beats a minute through `musicBus`.
- **Chain:** bongos from the first pop, claps from the third, a shaker and a second lead from the eighth. The layers cool one step a bar after the chain ends.
- **Pops on the beat:** when a row starts between two beats, the band slides over to it, and a pop waits up to 30 ms for its beat. Each row of eight climbs one octave.
- **Jump:** a rising whip with a flutter. Higher off a head, higher still with two bells for the second jump.
- **Spin:** a hum tuned to the band's D, about 7 dB below version 2's in the air.
- **End of a run:** the band goes dull behind a filter, and the hook, bass and drums play on until the next run.
- Levels are in `LEVEL`. `node tools/listen.js folder` plays a scripted run and writes WAV files, whole and in parts. Measured: whole -15 LUFS, music -19, effects -16, spin -35, no clipping.
- Taken from Holy Roly: instruments worked out once and replayed at any pitch, one key for band and effects, layers that fill out, an echo in time, separate levels for music and effects.

## Code

Plain JavaScript, no build, no libraries. The only thing from outside is the Lalezar font from Google Fonts.

- `engine.js`: rules and movement. No drawing, no sound. Every feel number is in the table `T` at the top; the launch is `T.aim`, the steering `more`, `less` and `push`, the second jump `air`.
- `game.js`: camera, thumb, effects, words on screen.
- `art.js`: all drawing. `sound.js`: all sounds. Both are made in code and are placeholders.
- `tools/test.js`: `node tools/test.js` checks the steering, the second jump, the row's rhythm, and that the next row can be reached.
- `versions/`: the three earlier versions, playable.
- `index.html?slow=0.2` runs it in slow motion.

Use only original art, names and sounds.

## Other music directions

Island platformer (steel drum, upright bass, brushed drums) or runaway ragtime (fast stride piano and tuba).

## Open

- Does half the steering feel right in the hand? Tried only in a phone-size browser.
- Is the platform-game tune right, and is the balance right on a phone speaker? The sound was measured, not judged by ear.
- Does a second jump on every flight make the chain too hard to lose? If so, first try giving it back only for clearing a whole row.
- How long a run should last. Not tuned with real players.
- Final art.

## Play

- This version: https://ayn-2024.github.io/top-pop/
- Earlier ones: [v3, the slide](https://ayn-2024.github.io/top-pop/versions/v3-slide/), [v2, the row](https://ayn-2024.github.io/top-pop/versions/v2-row/), [v1, the sea](https://ayn-2024.github.io/top-pop/versions/v1-sea/)
