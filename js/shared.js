/*
 * shared.js: the clock, the sound switch and the sound effects. Used on every page.
 * Sounds are made with the Web Audio API, so there are no audio files to load.
 */
(function () {
  "use strict";

  // ---------- clock ----------

  var clock = document.getElementById("clock");

  // Intl formats the time; h23 keeps the 24-hour HH:MM:SS look everywhere.
  var clockFormat = new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });

  function tickClock() {
    var now = new Date();
    clock.textContent = clockFormat.format(now);
    // Wake just after the next full second so the clock never skips one.
    setTimeout(tickClock, 1000 - now.getMilliseconds() + 5);
  }

  if (clock) { tickClock(); }

  // ---------- sound ----------

  var button = document.getElementById("soundToggle");
  var soundOn = Store.get("sound", true) !== false;
  var ctx = null;

  // Each effect is a list of notes: [frequency in Hz, start in s, length in s, wave]
  var EFFECTS = {
    error: [[170, 0, 0.14, "square"]],
    high: [[520, 0, 0.1, "triangle"], [390, 0.1, 0.16, "triangle"]],   // falls: go lower
    low: [[390, 0, 0.1, "triangle"], [520, 0.1, 0.16, "triangle"]],    // rises: go higher
    win: [[523, 0, 0.12, "triangle"], [659, 0.12, 0.12, "triangle"], [784, 0.24, 0.12, "triangle"], [1047, 0.36, 0.3, "triangle"]],
    lose: [[330, 0, 0.18, "triangle"], [262, 0.18, 0.18, "triangle"], [196, 0.36, 0.4, "triangle"]],
    flip: [[620, 0, 0.05, "sine"]],
    match: [[659, 0, 0.1, "sine"], [988, 0.1, 0.2, "sine"]],
    miss: [[240, 0, 0.12, "triangle"], [200, 0.12, 0.16, "triangle"]],
    start: [[440, 0, 0.08, "sine"], [660, 0.09, 0.12, "sine"]],
    overtime: [[740, 0, 0.1, "square"], [740, 0.18, 0.1, "square"]],
    badge: [[784, 0, 0.1, "sine"], [1175, 0.1, 0.1, "sine"], [1568, 0.2, 0.25, "sine"]]
  };

  function play(name, delay) {
    var notes = EFFECTS[name];
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!soundOn || !notes || !AudioCtx) { return; }
    try {
      // Browsers only allow audio after a click or key press, so create it lazily.
      ctx = ctx || new AudioCtx();
      if (ctx.state === "suspended") { ctx.resume(); }
      var t0 = ctx.currentTime + (delay || 0);
      notes.forEach(function (n) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = n[3];
        osc.frequency.value = n[0];
        gain.gain.setValueAtTime(n[3] === "square" ? 0.05 : 0.14, t0 + n[1]);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + n[1] + n[2]);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t0 + n[1]);
        osc.stop(t0 + n[1] + n[2]);
      });
    } catch (err) { /* sound is a bonus: never break the game over it */ }
  }

  function showSound() {
    button.textContent = "Sound " + (soundOn ? "On" : "Off");
    button.setAttribute("aria-label", "Sound is " + (soundOn ? "on. Turn it off" : "off. Turn it on"));
  }

  if (button) {
    showSound();
    button.addEventListener("click", function () {
      soundOn = !soundOn;
      Store.set("sound", soundOn);
      showSound();
      play("flip");
    });
  }

  window.Sound = { play: play };
})();
