# Numbers & Pairs

CSC 4370 · Web Programming. Two JavaScript games with no libraries.

- **Part A**, `index.html`: guess a number from 1 to 100 in 10 guesses.
- **Part B**, `memory.html`: memorize the cards and find 8, 10 or 12 pairs.
- **Records**, `records.html`: top five scores and eight badges.

Open `index.html` in a browser. Nothing to install.

| File | What it holds |
| --- | --- |
| `js/guess-logic.js`, `js/memory-logic.js` | Game rules, no DOM |
| `js/guess.js`, `js/memory.js`, `js/records.js` | One per page: events and DOM updates |
| `js/leaderboard.js` | Top five, ties, name rules |
| `js/badges.js` | Extra feature: achievements |
| `js/storage.js` | Safe localStorage and sessionStorage |
| `js/shared.js` | Clock, sound switch, sound effects |
| `img/` | 12 fast food logos (trademarks of their owners) and the site icon |
| `tests/logic.test.js` | `node tests/logic.test.js` |
| `docs/DESIGN_NOTES.md` | Logic, decisions, tests, bug, reflection |
