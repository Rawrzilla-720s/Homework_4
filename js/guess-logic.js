// Part A rules. No DOM, so the tests can load it in Node.
(function (root) {
  "use strict";

  var MIN = 1;
  var MAX = 100;
  var LIMIT = 10;

  // 1 to 100, never the same number twice in a row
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

  // badInput: number fields report "" for unreadable text, so this tells it apart from blank
  function parseGuess(raw, badInput) {
    var text = String(raw === null || raw === undefined ? "" : raw).trim();
    if (badInput) { return { ok: false, message: "That is not a number. Enter a whole number from 1 to 100." }; }
    if (text === "") { return { ok: false, message: "Enter a whole number from 1 to 100." }; }
    if (!/^-?\d+$/.test(text)) { return { ok: false, message: "Use a whole number, like 42." }; }
    var value = Number(text);
    if (value < MIN || value > MAX) { return { ok: false, message: value + " is outside the range. Enter a number from 1 to 100." }; }
    return { ok: true, value: value };
  }

  // Invalid entries return early, so they never use up a guess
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
    // Check the win first so a correct 10th guess counts
    if (hint === "correct") { type = "win"; } else if (left === 0) { type = "lose"; }

    return { type: type, hint: hint, value: value, repeat: repeat, left: left, used: round.guesses.length };
  }

  root.GuessLogic = { MIN: MIN, MAX: MAX, LIMIT: LIMIT, pickSecret: pickSecret, newRound: newRound, parseGuess: parseGuess, play: play };
})(typeof window !== "undefined" ? window : globalThis);
