/*
 * guess-logic.js: the rules of Part A. No DOM in this file, so the same code
 * runs in the page and in the Node tests.
 */
(function (root) {
  "use strict";

  var MIN = 1;
  var MAX = 100;
  var LIMIT = 10;

  // Math.random() is in [0, 1), so floor(r * 100) is 0..99 and + 1 makes 1..100.
  // A new game never repeats the number that was just played.
  function pickSecret(previous, random) {
    var rnd = random || Math.random;
    var secret;
    do {
      secret = Math.floor(rnd() * (MAX - MIN + 1)) + MIN;
    } while (secret === previous);
    return secret;
  }

  function newRound(previous, random) {
    return { secret: pickSecret(previous, random), guesses: [], low: MIN, high: MAX };
  }

  /*
   * Turns the raw text into a whole number in range, or says why it cannot.
   * badInput is the browser's flag for text a number field could not read
   * (its value is "" in that case, which looks the same as an empty field).
   */
  function parseGuess(raw, badInput) {
    var text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (badInput) { return { ok: false, message: "That is not a number. Enter a whole number from 1 to 100." }; }
    if (text === "") { return { ok: false, message: "Enter a whole number from 1 to 100." }; }
    if (!/^-?\d+$/.test(text)) { return { ok: false, message: "Use a whole number, like 42." }; }
    var value = Number(text);
    if (value < MIN || value > MAX) { return { ok: false, message: value + " is outside the range. Enter a number from 1 to 100." }; }
    return { ok: true, value: value };
  }

  /*
   * Plays one guess. An invalid entry returns before the round is touched,
   * which is what keeps it from using up a guess.
   */
  function play(round, raw, badInput) {
    var parsed = parseGuess(raw, badInput);
    if (!parsed.ok) {
      return { type: "invalid", message: parsed.message, left: LIMIT - round.guesses.length };
    }

    var value = parsed.value;
    var repeat = round.guesses.some(function (g) { return g.value === value; });
    var hint = value === round.secret ? "correct" : (value > round.secret ? "high" : "low");

    round.guesses.push({ value: value, hint: hint });
    if (hint === "high") { round.high = Math.min(round.high, value - 1); }
    if (hint === "low") { round.low = Math.max(round.low, value + 1); }

    var left = LIMIT - round.guesses.length;
    var type = hint;
    // Check "correct" before "out of guesses": a right 10th guess is a win.
    if (hint === "correct") { type = "win"; } else if (left === 0) { type = "lose"; }

    return { type: type, hint: hint, value: value, repeat: repeat, left: left, used: round.guesses.length };
  }

  root.GuessLogic = { MIN: MIN, MAX: MAX, LIMIT: LIMIT, pickSecret: pickSecret, newRound: newRound, parseGuess: parseGuess, play: play };
})(typeof window !== "undefined" ? window : globalThis);
