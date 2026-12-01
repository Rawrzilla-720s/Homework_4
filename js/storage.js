// Safe wrapper for localStorage and sessionStorage (blocked, full or bad JSON).
// Prefixed because all student sites on codd share one localStorage.
(function (root) {
  "use strict";

  var PREFIX = "numbersAndPairs.v1.";

  function read(area, key, fallback) {
    try {
      var text = root[area].getItem(PREFIX + key);
      return text === null ? fallback : JSON.parse(text);
    } catch (err) {
      return fallback;
    }
  }

  function write(area, key, value) {
    try {
      root[area].setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false;
    }
  }

  function remove(area, key) {
    try { root[area].removeItem(PREFIX + key); } catch (err) { /* nothing to remove */ }
  }

  root.Store = {
    // localStorage: leaderboard, badges, sound
    get: function (key, fallback) { return read("localStorage", key, fallback); },
    set: function (key, value) { return write("localStorage", key, value); },
    remove: function (key) { remove("localStorage", key); },
    // sessionStorage: Part A wins and rounds
    getSession: function (key, fallback) { return read("sessionStorage", key, fallback); },
    setSession: function (key, value) { return write("sessionStorage", key, value); }
  };
})(typeof window !== "undefined" ? window : globalThis);
