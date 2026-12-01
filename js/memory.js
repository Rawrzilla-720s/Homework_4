// Part B page: card table, timers and events
(function () {
  "use strict";

  var M = MemoryLogic;
  var $ = function (id) { return document.getElementById(id); };

  var MISS_MS = 900;    // how long a miss stays visible

  var setup = $("setup");
  var startBtn = $("start");
  var quitBtn = $("quit");
  var board = $("board");
  var status = $("status");
  var dialog = $("nameDialog");

  var game = null;       // null = no game
  var settings = null;   // { seconds, pairs }
  var startedAt = 0;     // performance.now() at countdown start
  var wasOver = false;
  var ticker = null;     // countdown interval
  var pending = null;    // memorize interval or miss timeout

  // --- drawing ---

  function label(name) { return M.NAMES[name]; }

  function picture(name) {
    var img = document.createElement("img");
    img.src = "img/" + name + ".webp";
    img.alt = "";
    img.width = img.height = 200;
    img.draggable = false;
    return img;
  }

  function mmss(total) {
    return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
  }

  function cardAt(i) { return board.querySelector('button[data-index="' + i + '"]'); }

  // Image is only in the DOM while face up, so you cannot inspect the answers
  function drawCard(i) {
    var btn = cardAt(i);
    var isMatched = game.matched.indexOf(i) !== -1;
    var up = isMatched || game.phase === "memorize" || game.open.indexOf(i) !== -1;
    var name = game.deck[i];

    btn.className = "card" + (up ? " up" : "") + (isMatched ? " matched" : "");
    btn.textContent = "";
    if (up) {
      btn.appendChild(picture(name));
    } else {
      btn.textContent = i + 1;
    }
    btn.setAttribute("aria-label", "Card " + (i + 1) + ", " +
      (up ? label(name) + (isMatched ? ", matched" : "") : "face down"));
    btn.setAttribute("aria-disabled", String(isMatched || game.phase === "memorize"));
  }

  function drawAll() { game.deck.forEach(function (_, i) { drawCard(i); }); }

  // Builds the table, fill(i) returns each cell
  function layTable(total, fill) {
    // 4 rows on desktop, 4 columns on phones
    var cols = window.matchMedia("(max-width: 640px)").matches ? 4 : total / 4;
    board.textContent = "";
    board.style.setProperty("--cols", cols);
    board.style.setProperty("--rows", total / cols);
    var body = board.createTBody();
    for (var i = 0; i < total; i++) {
      var row = i % cols === 0 ? body.insertRow() : body.rows[body.rows.length - 1];
      row.insertCell().appendChild(fill(i, cols));
    }
  }

  function buildTable() {
    layTable(game.deck.length, function (i) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.index = i;
      return btn;
    });
    board.className = "board";
    board.removeAttribute("aria-hidden");
    drawAll();
  }

  // Shown before a game. Spans, so nothing is clickable.
  function previewTable() {
    layTable(Number($("pairs").value) * 2, function (i, cols) {
      var card = document.createElement("span");
      card.className = "card";
      var r = Math.floor(i / cols);
      if (r < 4 && i % cols === r) {
        card.className += " up";
        card.appendChild(picture(M.PICTURES[r]));
      } else {
        card.textContent = i + 1;
      }
      return card;
    });
    board.className = "board preview";
    board.setAttribute("aria-hidden", "true");
  }

  function sayReady() {
    var level = M.DIFFICULTY[$("difficulty").value];
    var pairs = Number($("pairs").value);
    status.textContent = "You get " + level.seconds + " seconds to memorize " + pairs * 2 + " cards, then " +
      M.LIMITS[pairs] + " seconds to match them. After that the game goes on in overtime.";
  }

  function now() { return M.time(performance.now() - startedAt, game.limit); }

  function drawNumbers(overtime) {
    $("score").textContent = M.score(game, overtime);
    $("pairsFound").textContent = game.matches + " / " + game.pairs;
    $("misses").textContent = game.misses;
  }

  function showTime(label, value, kind) {
    $("timeLabel").textContent = label;
    $("time").textContent = value;
    $("timeBox").className = "stat " + (kind || "");
  }

  function drawTime(t) {
    if (t.isOver) {
      showTime("Overtime", "+" + mmss(t.overtime), "over");
    } else {
      showTime("Time Left", mmss(t.left), t.left <= 10 ? "soon" : "");
    }
  }

  // --- timers ---

  function stopTimers() {
    clearInterval(ticker);
    clearInterval(pending);
    clearTimeout(pending);
    ticker = pending = null;
  }

  function onTick() {
    var t = now();
    if (t.isOver && !wasOver) {
      wasOver = true;
      Sound.play("overtime");
      status.textContent = "Time is up. Keep going: each full second now costs 1 point.";
    }
    drawTime(t);
    drawNumbers(t.overtime);
  }

  // --- game flow: start -> memorize -> play -> finish ---

  function preload(names) {
    return Promise.all(names.map(function (name) {
      return new Promise(function (done) {
        var img = new Image();
        img.onload = img.onerror = done;   // do not block on a missing image
        img.src = "img/" + name + ".webp";
      });
    }));
  }

  function setPlaying(on) {
    $("options").hidden = on;
    startBtn.textContent = on ? "Restart Game" : "Start Game";
    quitBtn.hidden = !on;
    $("hud").hidden = !game;
  }

  function start() {
    stopTimers();
    var level = M.DIFFICULTY[$("difficulty").value];
    settings = { seconds: level.seconds, pairs: Number($("pairs").value) };
    game = M.newGame(settings.pairs);
    wasOver = false;
    setPlaying(true);
    drawNumbers(0);
    showTime("Memorize", settings.seconds, "soon");

    var mine = game;
    status.textContent = "Loading the cards…";
    // Load images before the memorize timer starts
    preload(game.deck).then(function () {
      if (mine === game) { memorize(); }   // skip if restarted or quit
    });
  }

  function memorize() {
    var left = settings.seconds;
    buildTable();
    drawNumbers(0);
    showTime("Memorize", left, "soon");
    status.textContent = "Memorize the cards.";
    Sound.play("start");
    // Cards sit below the controls on small screens
    if (window.matchMedia("(max-width: 1023px)").matches) { $("hud").scrollIntoView(); }

    pending = setInterval(function () {
      left -= 1;
      if (left > 0) {
        showTime("Memorize", left, "soon");
        Sound.play("flip");
      } else {
        clearInterval(pending);
        pending = null;
        beginPlay();
      }
    }, 1000);
  }

  function beginPlay() {
    M.beginPlay(game);
    startedAt = performance.now();
    drawAll();
    status.textContent = "Find the pairs.";
    onTick();
    ticker = setInterval(onTick, 200);
  }

  function onCard(index) {
    if (!game) { return; }
    var result = M.flip(game, index);
    if (result.type === "ignored") { return; }

    if (result.type === "first") {
      drawCard(index);
      Sound.play("flip");
    } else if (result.type === "match") {
      result.cards.forEach(drawCard);
      Sound.play("match");
      status.textContent = "Match: " + label(game.deck[index]) + ". Plus 10.";
      if (result.done) { finish(); return; }
    } else {
      result.cards.forEach(drawCard);
      Sound.play("miss");
      status.textContent = "Not a match. Minus 5.";
      pending = setTimeout(function () {
        pending = null;
        M.hideMiss(game).forEach(drawCard);
      }, MISS_MS);
    }
    onTick();
  }

  function finish() {
    // Final time, read once
    var elapsed = performance.now() - startedAt;
    var t = M.time(elapsed, game.limit);
    stopTimers();

    var score = M.score(game, t.overtime);
    drawTime(t);
    drawNumbers(t.overtime);
    setPlaying(false);
    Sound.play("win", 0.2);

    var done = game;
    status.textContent = "Finished in " + mmss(Math.floor(elapsed / 1000)) + ". Final score " + score +
      ": " + (done.matches * 10) + " for matches, " + (done.misses ? "minus " + done.misses * 5 : "0") + " for misses, " +
      (t.overtime ? "minus " + t.overtime : "0") + " for overtime.";

    Badges.report("memoryDone", { misses: done.misses, pairs: done.pairs, seconds: elapsed / 1000, limit: done.limit, score: score });

    askName(score, done.pairs);
  }

  // Confirm only once a move was made
  function mayLeave(question) {
    var started = game && game.phase !== "done" && game.matches + game.misses > 0;
    return !started || window.confirm(question);
  }

  function quit() {
    if (!mayLeave("Quit this game? Your score will be lost.")) { return; }
    stopTimers();
    game = null;
    setPlaying(false);
    previewTable();
    status.textContent = "Game stopped. Nothing was saved.";
    startBtn.focus();
  }

  // --- name prompt ---

  function need(list) { return list[list.length - 1].score + 1; }

  // Asks after every game, saves only top 5 scores
  function askName(score, pairs) {
    var list = Leaderboard.load();
    var qualifies = Leaderboard.qualifies(list, score);
    $("dialogScore").textContent = score + " points. " +
      (qualifies ? "That is a top 5 score." : "That is not a top 5 score.");
    $("nameNote").textContent = qualifies ? "Leave it blank to be listed as Anonymous."
      : "Only top 5 scores are saved. You need " + need(list) + " or more.";
    $("saveName").textContent = qualifies ? "Save Score" : "Done";
    $("skipName").hidden = !qualifies;
    $("playerName").value = "";
    // Reset, or Esc would reuse the last value and save
    dialog.returnValue = "";
    dialog.onclose = function () {
      var raw = dialog.returnValue === "save" ? $("playerName").value : null;
      saveScore(Leaderboard.cleanName(raw), score, pairs);
    };
    // Short delay to show the last pair. Start is off so a new game cannot begin.
    startBtn.disabled = true;
    setTimeout(function () {
      startBtn.disabled = false;
      dialog.showModal();
    }, 700);
  }

  function saveScore(name, score, pairs) {
    if (name === null) {
      status.textContent = "Score not saved. Final score " + score + ".";
      return;
    }
    var list = Leaderboard.load();
    if (!Leaderboard.qualifies(list, score)) {
      status.textContent = name + ", " + score + " points did not make the top 5. You need " + need(list) + " or more.";
      return;
    }
    var at = Date.now();
    var ok = Leaderboard.save({ name: name, score: score, pairs: pairs, savedAt: at });
    status.textContent = ok ? "Saved " + score + " points for " + name + "."
                            : "This browser would not save the score. Final score " + score + ".";
    Leaderboard.render($("leaders"), at);
  }

  // --- events ---

  setup.addEventListener("submit", function (e) {
    e.preventDefault();
    if (mayLeave("Restart? Your score in this game will be lost.")) { start(); }
  });
  quitBtn.addEventListener("click", quit);
  $("skipName").addEventListener("click", function () { dialog.close("skip"); });

  // One listener for all cards
  board.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-index]");
    if (btn) { onCard(Number(btn.dataset.index)); }
  });

  // Arrow keys move between cards
  board.addEventListener("keydown", function (e) {
    var btn = e.target.closest("button[data-index]");
    if (!btn) { return; }
    var cols = Number(board.style.getPropertyValue("--cols"));
    var step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
    var next = step && cardAt(Number(btn.dataset.index) + step);
    if (next) { e.preventDefault(); next.focus(); }
  });

  // Update if another tab saves a score
  window.addEventListener("storage", function () { Leaderboard.render($("leaders")); });

  // Options live in the URL: ?difficulty=hard&pairs=12
  function readAddress() {
    var q = new URLSearchParams(location.search);
    if (Object.hasOwn(M.DIFFICULTY, q.get("difficulty") || "")) { $("difficulty").value = q.get("difficulty"); }
    if (Object.hasOwn(M.LIMITS, q.get("pairs") || "")) { $("pairs").value = q.get("pairs"); }
  }

  $("options").addEventListener("change", function () {
    history.replaceState(null, "", "?difficulty=" + $("difficulty").value + "&pairs=" + $("pairs").value);
    game = null;
    setPlaying(false);
    previewTable();
    sayReady();
  });

  // Warn before closing mid-game
  window.addEventListener("beforeunload", function (e) {
    if (game && game.phase !== "done" && game.matches + game.misses > 0) { e.preventDefault(); }
  });

  readAddress();
  previewTable();
  sayReady();
  Leaderboard.render($("leaders"));
})();
