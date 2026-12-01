/*
 * leaderboard.js: the five best memory scores, kept in localStorage.
 *
 * Ties:   the score saved first ranks higher, so a new score that only ties
 *         fifth place does not push anyone off the board.
 * Names:  blank becomes "Anonymous". Cancelled (or Esc) saves nothing.
 */
(function (root) {
  "use strict";

  var KEY = "leaderboard";
  var SIZE = 5;
  var NAME_MAX = 16;

  function isEntry(e) {
    return !!e && typeof e.name === "string" && Number.isInteger(e.score) &&
           Number.isFinite(e.savedAt) && Number.isInteger(e.pairs);
  }

  // Highest score first, then earliest saved.
  function rank(list) {
    return list.slice().sort(function (a, b) {
      return b.score - a.score || a.savedAt - b.savedAt;
    }).slice(0, SIZE);
  }

  function load() {
    var raw = Store.get(KEY, []);
    return rank(Array.isArray(raw) ? raw.filter(isEntry) : []);
  }

  function qualifies(list, score) {
    return list.length < SIZE || score > list[list.length - 1].score;
  }

  // null means "cancelled". Array.from keeps emoji whole when cutting to length.
  function cleanName(raw) {
    if (raw === null || raw === undefined) { return null; }
    var name = Array.from(String(raw).replace(/\s+/g, " ").trim()).slice(0, NAME_MAX).join("").trim();
    return name === "" ? "Anonymous" : name;
  }

  function add(list, entry) { return rank(list.concat([entry])); }

  // Reads the board again right before writing, in case another tab saved a score.
  function save(entry) {
    var list = load();
    if (!qualifies(list, entry.score)) { return false; }
    return Store.set(KEY, add(list, entry));
  }

  function clear() { Store.remove(KEY); }

  // Fills a <tbody>. Names go in with textContent, so a name can never run as HTML.
  function render(tbody, highlight) {
    var list = load();
    tbody.textContent = "";
    for (var i = 0; i < SIZE; i++) {
      var e = list[i];
      var row = tbody.insertRow();
      row.insertCell().textContent = i + 1;
      row.insertCell().textContent = e ? e.name : "Open";
      row.insertCell().textContent = e ? e.pairs + " pairs" : "";
      row.insertCell().textContent = e ? e.score + " pts" : "";
      if (!e) { row.className = "empty"; }
      if (e && highlight && e.savedAt === highlight) { row.className = "mine"; }
    }
  }

  root.Leaderboard = { SIZE: SIZE, load: load, rank: rank, qualifies: qualifies, cleanName: cleanName, add: add, save: save, clear: clear, render: render };
})(typeof window !== "undefined" ? window : globalThis);
