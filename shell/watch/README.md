# How testers play

For testers who know that their play is counted. It runs only when the public page is opened with a letter at the end of the address: `#a` to `#h` for testers, `#z` for trying it out (shown, not counted). Everybody else gets the page as it is, and never downloads `watch.js`.

- `#a` counts the play of tester A. After the third run the end screen also offers a short form. `#a-form` opens the form at once, for somebody who stopped earlier.
- **watch.js** listens to the events the game sends to its sound. No file of the game is changed. It reports the whole visit at every end of a run, after every answer, and when the page is left, so a lost report is made up for by the next.
- **What is sent**: the letter, a number made up for the visit, android, iphone or computer, seconds on the page, and for each run: first jump, first pop, leaps (perfect, early, late), chains, score, level, length, what ended it, hero. And the answers to the form. No cookies, nothing is stored on the phone. Google carries the reports and so sees the address they come from, as with any website; the script is never told and can't write it down.
- **collect.gs** belongs to a Google Sheet of the owner and is deployed as a web app (run as the owner, anyone may call it). It writes the tabs Results (one column, for a phone), Runs and Raw. Its address goes into `TO` in `watch.js`; it is no secret. Whoever finds it can send made-up reports, but only in the exact form of a real one, 400 visits at most.
- The questions stand in both files and must be the same; the test checks it.
- **Only `release.mjs` adds it**, so a build for another site (`build.mjs`) never has it.

`node shell/watch/test.cjs` plays the page at the root with and without a letter. To take it out again: empty `TO`, or remove the two lines in `release.mjs`, and release.
