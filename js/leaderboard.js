// Top 5 memory scores in localStorage.
// Ties: earlier save ranks higher. Blank name: "Anonymous". Cancel: not saved.
(function (root) {
  "use strict";

  var KEY = "leaderboard";
  var SIZE = 5;
  var NAME_MAX = 16;

  function isEntry(e) {
    return !!e && typeof e.name === "string" && Number.isInteger(e.score) &&
           Number.isFinite(e.savedAt) && Number.isInteger(e.pairs);
  }

  // Highest score, then earliest save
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

  // null = cancelled. Array.from avoids cutting an emoji in half.
  function cleanName(raw) {
    if (raw === null || raw === undefined) { return null; }
    var name = Array.from(String(raw).replace(/\s+/g, " ").trim()).slice(0, NAME_MAX).join("").trim();
    return name === "" ? "Anonymous" : name;
  }

  function add(list, entry) { return rank(list.concat([entry])); }

  // Reload first in case another tab saved a score
  function save(entry) {
    var list = load();
    if (!qualifies(list, entry.score)) { return false; }
    return Store.set(KEY, add(list, entry));
  }

  function clear() { Store.remove(KEY); }

  // textContent, so names cannot inject HTML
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
