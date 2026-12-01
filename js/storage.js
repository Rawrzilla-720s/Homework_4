/*
 * storage.js: one safe door to the browser's storage.
 * Every read and write is wrapped, because storage can be blocked (private
 * windows), full, or hold text that is not valid JSON.
 *
 * The prefix matters: localStorage is shared by every page on the same domain,
 * and all students publish under codd.cs.gsu.edu.
 */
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
    // localStorage: kept until cleared (leaderboard, badges, sound setting)
    get: function (key, fallback) { return read("localStorage", key, fallback); },
    set: function (key, value) { return write("localStorage", key, value); },
    remove: function (key) { remove("localStorage", key); },
    // sessionStorage: kept for this tab only (Part A wins and rounds)
    getSession: function (key, fallback) { return read("sessionStorage", key, fallback); },
    setSession: function (key, value) { return write("sessionStorage", key, value); }
  };
})(typeof window !== "undefined" ? window : globalThis);
