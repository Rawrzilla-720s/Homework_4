/*
 * badges.js: the extra feature. Achievements for both games, kept in localStorage.
 * A game reports what happened with Badges.report(event, details). This file
 * updates the running totals, checks every locked badge and announces new ones.
 */
(function (root) {
  "use strict";

  var KEY = "badges";

  // seal = what is printed on the badge. test gets (event, details, totals).
  var BADGES = [
    { id: "perfectGuess", game: "Guessing", seal: "1", name: "Perfect Guess", how: "Find the number on your first try.",
      test: function (e, d) { return e === "guessWin" && d.used === 1; } },
    { id: "sharp", game: "Guessing", seal: "5", name: "Sharp", how: "Find the number in 5 guesses or fewer.",
      test: function (e, d) { return e === "guessWin" && d.used <= 5; } },
    { id: "lastGuess", game: "Guessing", seal: "10", name: "Last Guess", how: "Win with your very last guess.",
      test: function (e, d) { return e === "guessWin" && d.left === 0; } },
    { id: "regular", game: "Guessing", seal: "×5", name: "Regular", how: "Win 5 guessing rounds.", goal: 5, total: "guessWins",
      test: function (e, d, t) { return t.guessWins >= 5; } },
    { id: "flawless", game: "Memory", seal: "0", name: "Flawless", how: "Match every pair without a miss.",
      test: function (e, d) { return e === "memoryDone" && d.misses === 0; } },
    { id: "speedDemon", game: "Memory", seal: "½", name: "Speed Demon", how: "Finish with at least half the time left.",
      test: function (e, d) { return e === "memoryDone" && d.seconds <= d.limit / 2; } },
    { id: "fullTable", game: "Memory", seal: "12", name: "Full Table", how: "Finish a game with 12 pairs.",
      test: function (e, d) { return e === "memoryDone" && d.pairs === 12; } },
    { id: "nightOwl", game: "Memory", seal: "+", name: "Stayed Late", how: "Finish in overtime with a score above zero.",
      test: function (e, d) { return e === "memoryDone" && d.seconds > d.limit && d.score > 0; } }
  ];

  function count(n) { return Number.isInteger(n) && n > 0 ? n : 0; }

  function load() {
    var raw = Store.get(KEY, {}) || {};
    var t = raw.totals || {};
    return {
      earned: raw.earned && typeof raw.earned === "object" ? raw.earned : {},
      totals: { guessWins: count(t.guessWins), memoryGames: count(t.memoryGames) }
    };
  }

  function report(event, details) {
    var data = load();
    if (event === "guessWin") { data.totals.guessWins += 1; }
    if (event === "memoryDone") { data.totals.memoryGames += 1; }

    var fresh = BADGES.filter(function (b) {
      return !data.earned[b.id] && b.test(event, details, data.totals);
    });
    fresh.forEach(function (b) { data.earned[b.id] = Date.now(); });
    Store.set(KEY, data);
    if (fresh.length) { announce(fresh); }
    return fresh;
  }

  function announce(list) {
    if (typeof document === "undefined") { return; }
    var box = document.getElementById("toasts");
    if (!box) { return; }
    if (root.Sound) { root.Sound.play("badge", 0.5); }
    list.forEach(function (b) {
      var p = document.createElement("p");
      p.className = "toast";
      p.appendChild(seal(b));
      var text = document.createElement("span");
      text.textContent = "Badge earned: " + b.name;
      p.appendChild(text);
      box.appendChild(p);
      setTimeout(function () { p.remove(); }, 6000);
    });
  }

  function seal(b) {
    var s = document.createElement("span");
    s.className = "seal";
    s.setAttribute("aria-hidden", "true");
    s.textContent = b.seal;
    return s;
  }

  function render(list) {
    var data = load();
    list.textContent = "";
    BADGES.forEach(function (b) {
      var at = data.earned[b.id];
      var li = document.createElement("li");
      li.className = at ? "badge earned" : "badge";
      li.appendChild(seal(b));

      var body = document.createElement("div");
      var name = document.createElement("h3");
      name.textContent = b.name;
      var how = document.createElement("p");
      how.textContent = b.how;
      var state = document.createElement("p");
      state.className = "badge-state";
      if (at) {
        state.textContent = "Earned " + new Intl.DateTimeFormat().format(new Date(at));
      } else {
        state.textContent = b.goal ? data.totals[b.total] + " of " + b.goal : "Not earned yet";
      }
      body.append(name, how);
      li.append(body, state);
      list.appendChild(li);
    });
  }

  root.Badges = { ALL: BADGES, load: load, report: report, render: render, clear: function () { Store.remove(KEY); } };
})(typeof window !== "undefined" ? window : globalThis);
