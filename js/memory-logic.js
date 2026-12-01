/*
 * memory-logic.js: the rules of Part B. No DOM and no timers in this file.
 * The page tells it which card was clicked and how much time has passed.
 */
(function (root) {
  "use strict";

  // File in img/ -> the name shown and read aloud.
  var NAMES = {
    "mcdonalds": "McDonald’s", "taco-bell": "Taco Bell", "subway": "Subway", "dominos": "Domino’s",
    "kfc": "KFC", "chipotle": "Chipotle", "pizza-hut": "Pizza Hut", "chick-fil-a": "Chick-fil-A",
    "panda-express": "Panda Express", "sonic": "Sonic", "in-n-out": "In-N-Out", "little-caesars": "Little Caesars"
  };
  var PICTURES = Object.keys(NAMES);

  // Seconds to memorize the board, in the order the assignment page lists them.
  var DIFFICULTY = {
    easy: { label: "Easy", seconds: 3 },
    medium: { label: "Medium", seconds: 5 },
    hard: { label: "Hard", seconds: 8 }
  };

  // Pairs -> time limit in seconds
  var LIMITS = { 8: 120, 10: 150, 12: 180 };

  var POINTS = { match: 10, miss: -5, overtime: -1 };

  // Fisher-Yates: every ordering is equally likely.
  function shuffle(list, random) {
    var rnd = random || Math.random;
    var out = list.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var swap = out[i];
      out[i] = out[j];
      out[j] = swap;
    }
    return out;
  }

  function newGame(pairs, random) {
    var chosen = shuffle(PICTURES, random).slice(0, pairs);
    return {
      pairs: pairs,
      limit: LIMITS[pairs],
      deck: shuffle(chosen.concat(chosen), random),
      matched: [],      // indexes of matched cards
      open: [],         // indexes face up and not matched (0, 1 or 2)
      matches: 0,
      misses: 0,
      phase: "memorize" // memorize -> play <-> checking -> done
    };
  }

  function beginPlay(game) {
    if (game.phase === "memorize") { game.phase = "play"; }
  }

  /*
   * One card click. Anything that is not a legal move is "ignored":
   * clicks during memorizing, while two cards are being compared, on a card
   * already matched, or a second click on the same card.
   */
  function flip(game, index) {
    if (game.phase !== "play") { return { type: "ignored" }; }
    if (!(index >= 0 && index < game.deck.length)) { return { type: "ignored" }; }
    if (game.matched.indexOf(index) !== -1 || game.open.indexOf(index) !== -1) { return { type: "ignored" }; }

    game.open.push(index);
    if (game.open.length === 1) { return { type: "first" }; }

    var a = game.open[0];
    if (game.deck[a] === game.deck[index]) {
      game.matched.push(a, index);
      game.open = [];
      game.matches += 1;
      if (game.matches === game.pairs) { game.phase = "done"; }
      return { type: "match", cards: [a, index], done: game.phase === "done" };
    }

    game.misses += 1;
    game.phase = "checking";   // locks the board until the two cards turn back
    return { type: "miss", cards: [a, index] };
  }

  function hideMiss(game) {
    if (game.phase !== "checking") { return []; }
    var cards = game.open;
    game.open = [];
    game.phase = "play";
    return cards;
  }

  /*
   * left is rounded up (the display shows 1 until the limit is really reached).
   * overtime is rounded down, because only FULL seconds cost a point.
   */
  function time(elapsedMs, limitSeconds) {
    var over = elapsedMs - limitSeconds * 1000;
    return {
      left: Math.max(0, Math.ceil(-over / 1000)),
      overtime: Math.max(0, Math.floor(over / 1000)),
      isOver: over >= 0
    };
  }

  // The score is always worked out from the counts. Nothing is added up over
  // time, so a late or repeated timer tick can never charge a point twice.
  function score(game, overtimeSeconds) {
    return game.matches * POINTS.match + game.misses * POINTS.miss + overtimeSeconds * POINTS.overtime;
  }

  root.MemoryLogic = {
    PICTURES: PICTURES, NAMES: NAMES, DIFFICULTY: DIFFICULTY, LIMITS: LIMITS, POINTS: POINTS,
    shuffle: shuffle, newGame: newGame, beginPlay: beginPlay, flip: flip,
    hideMiss: hideMiss, time: time, score: score
  };
})(typeof window !== "undefined" ? window : globalThis);
