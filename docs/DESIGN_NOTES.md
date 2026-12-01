# Design notes

CSC 4370 · Suryaprakash Murugavvel · Undergraduate track
Core games, scoring and leaderboard, plus one extra feature: achievement badges.

> Sections marked **MINE** are for me to write in my own words before submitting.

## 1. Part A logic

**Range check.** The form has `novalidate`, so the script does all the checking, in this order:

1. The browser says it could not read the field (`validity.badInput`): not a number.
2. The text is empty after trimming.
3. The text is not only digits with an optional minus sign. This rejects `4.5`, `50.0` and `1e1`.
4. The value is below 1 or above 100.

The first failed check returns before the round is touched. That is why an invalid entry cannot use up a guess.

**Feedback.** The value is compared with the secret: above is "too high", below is "too low", equal is "correct". Each result also narrows the possible range, which the page draws as a bar. A repeated number is a valid guess, so it is counted, and the message says so.

**Restart.** "Correct" is checked before "out of guesses", so a right tenth guess wins. Both endings add one to Rounds, show the secret, and make a new round with ten guesses and a different secret. The finished round stays visible as "Last round".

## 2. Part B logic

```
memorize --(3, 5 or 8 s)--> play --(two different cards)--> checking --(0.9 s)--> play
                             |
                             +--(last pair)--> done
```

- `flip()` only accepts a click in the `play` phase, on a card that is not matched and not already open. Every other click is ignored, so a third card or a double click cannot change the score.
- The memorize countdown starts after all pictures have loaded.
- A picture is in the HTML only while its card is face up, so answers cannot be read with the inspector.

**Timer.** Time is `performance.now()` minus the start time. It is not a counter that goes down, because browsers slow `setInterval` in background tabs. The final time is read once, when the last pair is matched.

**Score.** `10 × matches − 5 × misses − full overtime seconds`, worked out fresh each time. Nothing is subtracted as time passes, so a late or repeated tick cannot charge a point twice. Scores may be negative.

## 3. Decisions

| Question | Decision | Why |
| --- | --- | --- |
| Tied scores | Saved first ranks higher | The first player to reach a score keeps the place. Tying fifth does not push anyone off. |
| Blank name | Saved as "Anonymous" | The player chose to save. |
| When is the name asked? | At the end of every game | The assignment prompts at game end and saves only qualifying scores. A low score is told why it was not saved. |
| Cancelled name or Esc | Not saved | The player chose not to. |
| Which difficulty is 3 s? | Easy 3, Medium 5, Hard 8 | Follows the "Easy (3 seconds)" option on the assignment page. |
| Leaderboard, badges, sound | `localStorage` | Should survive closing the browser. |
| Part A wins and rounds | `sessionStorage` | Kept when moving between Part A and Part B, reset in a new tab. |
| Storage keys | Prefixed `numbersAndPairs.v1.` | Every student page on codd.cs.gsu.edu shares one localStorage. |
| Difficulty and pairs | Kept in the address (`?difficulty=hard&pairs=12`) | A reload or a shared link opens the same setup. |
| Quit, Restart, closing the tab mid-game | Asks first, once a move has been made | A game in progress cannot be lost by one wrong click. |
| Look | One dark table, one green accent | The interface stays neutral, so the only strong colours are the cards. |
| Card pictures | 12 fast food logos instead of the sample animals | The four sample images are examples only. Logos are made to be recognized fast, which suits a 3-second memorize time. Cropped to equal squares, colours unchanged, with a note that the brands are not involved. |
| Labels | Title Case | Matches the labels on the assignment page. |
| Names on the page | `textContent` | A name like `<b>Ana` is shown as text and never run as HTML. |
| File layout | Logic files have no DOM code | The same rules run in the page and in the Node tests. |

**Play improvement.** The number line shows what is still possible after each guess. Ten guesses are enough for any number with halving (at most seven), so the line teaches the strategy instead of giving the answer.

## 4. Tests

Run `node tests/logic.test.js`. Result: **28 passed, 0 failed**.

| Test | Input | Expected | Result |
| --- | --- | --- | --- |
| A3 | Secret 1, guess 1. Secret 100, guess 100 | Win | Pass |
| A4 | 0, 101, -5 | Refused, still 10 guesses | Pass |
| A5 | blank, spaces, 4.5, 50.0, abc, 1e1 | Refused, still 10 guesses | Pass |
| A6 | 20, then 20 again | Counts twice, 8 left | Pass |
| A8 | Right and wrong tenth guess | Win, then loss | Pass |
| B4 | Same card clicked twice | Not a match or a miss | Pass |
| B5 | Third card during a miss | Ignored, one miss only | Pass |
| B7 | 120.000 s, 120.999 s, 121.000 s on a 120 s game | 0, 0, 1 points lost | Pass |
| L2 | Tie for fourth, tie with fifth | Earlier first, does not qualify | Pass |
| L3 | Blank name, cancelled name | Anonymous, not saved | Pass |
| L7 | Score below a full board, score equal to fifth | Not saved, board unchanged | Pass |
| B9 | All 12 pictures | 12 different files and names | Pass |
| L4, L5 | Corrupt storage, blocked storage | Empty board, no crash | Pass |

Also checked in the browser: full games with 8, 10 and 12 pairs, memorize times measured at 5.0 s and 8.0 s, a full game played past a real 120 seconds, Esc on the name prompt, the name `<b>Ana`, Restart during a miss, Quit, ten guesses lost, and 24 cards at 375 px wide with no sideways scroll.

### MINE: two edge cases I made up and ran myself

| What I tried | What I expected | What happened |
| --- | --- | --- |
| | | |
| | | |

## 5. Bug: a new game could start under the name prompt

**How to see it.** Match the last pair, then press Start Game within 0.7 seconds, before the name prompt appears.

| | Behavior |
| --- | --- |
| Before | The new game started, then the prompt opened on top of it. The memorize time ran out behind the prompt and the clock was at 1:59 before the cards could be reached. |
| After | Start stays disabled until the prompt is open. The finished game and its score stay on screen. |

**Cause.** The prompt waits 0.7 s so the last pair can be seen, but the game was already marked as finished, so Start worked again.

**Fix.** In `askName()` in `js/memory.js`, `startBtn.disabled = true` before the wait and `false` right before `showModal()`.

## 6. Reflection

**One limitation:** Scores and badges are only saved in the browser you play in. If you switch to another device or clear your browser data, they're gone, so the leaderboard only compares people who played on the same computer.

**One next improvement:** I'd like to let friends compare scores across devices. Right now you're mostly playing against yourself, and having someone else's score to beat would give people a better reason to play again. It would mean moving the scores from localStorage to a server.

**What I changed after testing, and why:** If you clicked Start Game right after matching the last pair, a new game started and then the name prompt opened on top of it. The timers kept running behind the prompt, so you lost your memorize time before you could even see the cards. I disabled the Start Game button until the prompt opens, so the two can't overlap anymore.
