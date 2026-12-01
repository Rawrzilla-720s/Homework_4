/*
 * guess.js: the Part A page. Listens for the form's submit event, asks
 * guess-logic.js what happened, then updates the DOM.
 */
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

  // Wins and rounds last for this tab, so a trip to Part B and back keeps them.
  var saved = Store.getSession("guessStats", {}) || {};
  var stats = { wins: saved.wins || 0, rounds: saved.rounds || 0 };
  var round = L.newRound();

  // ---------- drawing ----------

  function say(text, kind) {
    feedback.textContent = text;
    feedback.className = "feedback " + kind;
  }

  function plural(n, word) { return n + " " + word + (n === 1 ? "" : "es"); }

  // Where a number starts on the 1 to 100 line, as a percentage.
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

    // Number line: the bar is the range that is still possible.
    // Moved with transform only, which is cheap to animate.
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

  // ---------- events ----------

  function finishRound(won, result) {
    var secret = round.secret;
    var tried = round.guesses.map(function (g) { return g.value; }).join(", ");

    stats.rounds += 1;
    if (won) { stats.wins += 1; }
    Store.setSession("guessStats", stats);

    $("lastRound").textContent = "Last round: the number was " + secret + ". You guessed " + tried + ".";
    $("lastRound").hidden = false;

    round = L.newRound(secret);   // new game, new secret number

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

  // Put the cursor in the field on a computer, but do not pop up a phone keyboard.
  if (window.matchMedia("(pointer: fine)").matches) { input.focus(); }
  draw();
})();
