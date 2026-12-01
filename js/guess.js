// Part A page: form events and DOM updates
(function () {
  "use strict";

  var L = GuessLogic;
  var $ = function (id) { return document.getElementById(id); };

  var form = $("guessForm");
  var input = $("guess");
  var feedback = $("feedback");
  var list = $("guessList");
  var line = $("line");
  var windowBar = $("lineWindow");

  // Kept per tab, so visiting Part B does not reset them
  var saved = Store.getSession("guessStats", {}) || {};
  var stats = { wins: saved.wins || 0, rounds: saved.rounds || 0 };
  var round = L.newRound();

  // --- drawing ---

  function say(text, kind) {
    feedback.textContent = text;
    feedback.className = "feedback " + kind;
  }

  function plural(n, word) { return n + " " + word + (n === 1 ? "" : "es"); }

  // Position on the number line, in %
  function place(n) { return (n - L.MIN) / (L.MAX - L.MIN + 1) * 100; }

  function drawPips(left) {
    var box = $("pips");
    box.textContent = "";
    for (var i = 0; i < L.LIMIT; i++) {
      var pip = document.createElement("span");
      pip.className = i < left ? "" : "used";
      box.appendChild(pip);
    }
  }

  function draw() {
    var left = L.LIMIT - round.guesses.length;
    $("left").textContent = left;
    $("wins").textContent = stats.wins;
    $("rounds").textContent = stats.rounds;
    drawPips(left);

    // Bar = numbers still possible
    windowBar.style.transform = "translateX(" + place(round.low) + "%) scaleX(" + (round.high - round.low + 1) / 100 + ")";
    $("rangeText").textContent = round.low === round.high
      ? "Only " + round.low + " is left"
      : "Still possible: " + round.low + " to " + round.high;

    line.querySelectorAll(".tick").forEach(function (t) { t.remove(); });
    list.textContent = "";
    round.guesses.forEach(function (g) {
      var tick = document.createElement("span");
      tick.className = "tick";
      tick.style.left = (place(g.value) + 0.5) + "%";
      line.appendChild(tick);

      var li = document.createElement("li");
      var b = document.createElement("b");
      b.textContent = g.value;
      li.append(b, g.hint === "high" ? " too high" : " too low");
      list.appendChild(li);
    });
    $("noGuesses").hidden = round.guesses.length > 0;
  }

  // --- events ---

  function finishRound(won, result) {
    var secret = round.secret;
    var tried = round.guesses.map(function (g) { return g.value; }).join(", ");

    stats.rounds += 1;
    if (won) { stats.wins += 1; }
    Store.setSession("guessStats", stats);

    $("lastRound").textContent = "Last round: the number was " + secret + ". You guessed " + tried + ".";
    $("lastRound").hidden = false;

    round = L.newRound(secret);

    if (won) {
      say("Correct! " + secret + " in " + plural(result.used, "guess") + ". New game: you have " + L.LIMIT + " guesses.", "win");
      Sound.play("win");
      Badges.report("guessWin", { used: result.used, left: result.left });
    } else {
      say("Out of guesses. The number was " + secret + ". New game: you have " + L.LIMIT + " guesses.", "lose");
      Sound.play("lose");
    }
  }

  function onSubmit(event) {
    event.preventDefault();
    var result = L.play(round, input.value, input.validity.badInput);

    if (result.type === "invalid") {
      say(result.message + " No guess used, " + result.left + " left.", "error");
      input.setAttribute("aria-invalid", "true");
      Sound.play("error");
      input.select();
      return;
    }

    if (result.type === "win" || result.type === "lose") {
      finishRound(result.type === "win", result);
    } else {
      say(result.value + " is too " + result.type + ". " + plural(result.left, "guess") + " left." +
          (result.repeat ? " You already tried " + result.value + ", and repeats count." : ""), result.type);
      Sound.play(result.type);
    }

    input.removeAttribute("aria-invalid");
    input.value = "";
    draw();
    input.focus();
  }

  form.addEventListener("submit", onSubmit);
  input.addEventListener("input", function () { input.removeAttribute("aria-invalid"); });

  // Skip autofocus on touch so the keyboard does not pop up
  if (window.matchMedia("(pointer: fine)").matches) { input.focus(); }
  draw();
})();
