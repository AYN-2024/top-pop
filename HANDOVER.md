# Top Pop: notes for whoever works on it next

## What it is

You are BolBol, a small drone shaped like a spinning top, running forward by yourself. You tap to jump, steer with your thumb in the air, land on the first of a row of marching pufferfish, and skim over all of them: a pop about every tenth of a second, points climbing behind you like stairs. The game is that moment, and then linking it to the next row.

## Settled

- The name is Top Pop.
- The chain of pops is the heart. Nothing may break its rhythm: no pause on a hit, no high bounce.
- The slide aims the jump at launch, with version 3's power. In the air the thumb steers only lightly: Alaa played stronger steering, called it too much control and asked for half. One more jump in the air. The earlier versions stay playable.
- The screen never goes back, and neither does the top.
- The music has to feel international. Alaa rejected a dabke track.
- The game has music, a jump you can hear, and the spin, with Holy Roly (repo AYN-2024/ROLY) as the reference for quality. The spin stays quiet: in version 2 it was much too loud.

Everything else is a proposal and can change: the look, the hazards, the spare lives, the gaps between rows, the numbers.

## Control (v4)

- A tap jumps at once. A slide in the first 0.26 s aims that jump: forward far, up high, back short. This is version 3's launch, and `tools/test.js` checks that it matches exactly.
- After that, left and right steer lightly: full forward adds 0.25 of running speed, full back takes away 0.425. That is half of what the first build of version 4 had. He never goes backwards.
- One more tap in the air is the second jump. One for each flight. Any head, or the ground, gives it back. The gold ring under him means he still has it.
- A tap just before a head counts as a leap from that head, and keeps the spare. A tap just above the ground uses the spare if a chain is going, because that saves the chain.
- Landing puts him back to running speed. A row pops every 108 ms at every running speed.
- New gap, `wide`: about 1.7 times a plain leap, made for the second jump.

The refill, the wide gap and the numbers are design choices to try, not decisions by Alaa.

## The hero

Alaa asked for a modern drone with a drill, or a bolbol (the Lebanese word for a spinning top), and floated BolBol as his name. The two are one character here: a violet drone in the shape of a top, with a propeller (the steering and the second jump), a drill tip (the pop), and motor lights that go out once the second jump is spent.

- The design is Claude's proposal and still a placeholder drawing. The name was a "maybe". Both live in `HEROES` in `art.js`; the page description in `index.html` also names him.
- The wooden top in a tarboosh is still there. The button at the top left switches between them on the title and between runs, for comparing.
- Before the first run he hovers large under the title. The first tap starts at once.
- Same height and same tip as the old hero. The engine knows nothing about who is playing.

## Sound

All made in `sound.js`, in code, nothing sampled. One key (D major) and one clock: a pop is a sixteenth note, 138.5 beats a minute.

- **Band:** an original 32-bar platform-game tune: slap bass, clean guitar, kick, snare and hat, a marimba hook, and a synth that sings the chorus. A first take that Alaa has not heard yet. To use another tune, change `HOOK`, `CHORUS`, `CHORDS`, `BASS` and `play`, or play a Suno track cut to 138.46 beats a minute through `musicBus`.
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
- Does Alaa like the platform-game tune, and is the balance right on a phone speaker? Measured, never listened to by its maker.
- Does a second jump on every flight make the chain too hard to lose? If so, first try giving it back only for clearing a whole row.
- How long a run should last. Not tuned with real players.
- Does Alaa like BolBol, and the name? Then remove the switch.
- Final art.

## Playable pages (private to Alaa)

- v4, air control: https://claude.ai/artifact/M7TqdLEWdgQtSKbjJBSknw
- v3, the slide: https://claude.ai/artifact/XDEGq4vC11u3XSqu9hUEBc
- v2, tap and hold: https://claude.ai/artifact/BWMSUyfa1XGABDRP4kdrBn
