/*
 * Logic tests for both games. Run from the project folder:
 *     node tests/logic.test.js
 * Uses the real game files; only storage is replaced with a small stand-in.
 */
"use strict";
const assert = require("node:assert");
const path = require("node:path");
const fs = require("node:fs");

const fake = new Map();
let blocked = false;
globalThis.localStorage = {
  getItem: k => { if (blocked) throw new Error("blocked"); return fake.has(k) ? fake.get(k) : null; },
  setItem: (k, v) => { if (blocked) throw new Error("blocked"); fake.set(k, v); },
  removeItem: k => fake.delete(k)
};
["storage", "guess-logic", "memory-logic", "leaderboard", "badges"].forEach(f => require(path.join(__dirname, "..", "js", f + ".js")));
const G = GuessLogic, M = MemoryLogic, LB = Leaderboard;

let passed = 0, failed = 0;
function test(name, fn) {
  fake.clear(); blocked = false;
  try { fn(); passed++; console.log("pass  " + name); }
  catch (e) { failed++; console.log("FAIL  " + name + "\n      " + e.message.split("\n").join("\n      ")); }
}
const round = secret => Object.assign(G.newRound(), { secret });
const entry = (name, score, savedAt) => ({ name, score, savedAt, pairs: 8 });

// ---------- Part A ----------
test("A1  secret covers exactly 1 to 100", () => {
  assert.equal(G.pickSecret(null, () => 0), 1);
  assert.equal(G.pickSecret(null, () => 0.9999999), 100);
  const seen = new Set();
  for (let i = 0; i < 20000; i++) seen.add(G.pickSecret());
  assert.equal(seen.size, 100);
  assert.equal(Math.min(...seen), 1); assert.equal(Math.max(...seen), 100);
});
test("A2  a new secret is never the last one", () => {
  for (let i = 0; i < 5000; i++) assert.notEqual(G.pickSecret(42), 42);
});
test("A3  boundary guesses 1 and 100 are accepted and can win", () => {
  assert.equal(G.play(round(1), "1").type, "win");
  assert.equal(G.play(round(100), "100").type, "win");
});
test("A4  0, 101 and -5 are refused and use no guess", () => {
  const r = round(50);
  for (const v of ["0", "101", "-5"]) assert.equal(G.play(r, v).type, "invalid");
  assert.equal(r.guesses.length, 0);
});
test("A5  blank, spaces, decimals, letters and 1e1 use no guess", () => {
  const r = round(50);
  for (const v of ["", "   ", "4.5", "50.0", "abc", "1e1", null, undefined]) assert.equal(G.play(r, v).type, "invalid");
  assert.equal(G.play(r, "", true).type, "invalid");
  assert.equal(r.guesses.length, 0);
});
test("A6  a repeated valid guess uses a guess", () => {
  const r = round(50);
  G.play(r, "20");
  const again = G.play(r, "20");
  assert.equal(again.repeat, true); assert.equal(again.left, 8);
});
test("A7  too high, too low, and the possible range", () => {
  const r = round(50);
  assert.equal(G.play(r, "75").type, "high");
  assert.equal(G.play(r, "25").type, "low");
  assert.deepEqual([r.low, r.high], [26, 74]);
  G.play(r, "90");
  assert.equal(r.high, 74, "a worse guess must not widen the range");
});
test("A8  right on guess 10 wins, wrong on guess 10 loses", () => {
  const w = round(50), l = round(50);
  for (let i = 1; i <= 9; i++) { G.play(w, String(i)); G.play(l, String(i)); }
  const win = G.play(w, "50");
  assert.equal(win.type, "win"); assert.equal(win.left, 0);
  assert.equal(G.play(l, "10").type, "lose");
});

// ---------- Part B ----------
function solve(g) {   // plays a perfect game
  M.beginPlay(g);
  g.deck.forEach((a, i) => { const j = g.deck.lastIndexOf(a); if (j > i) { M.flip(g, i); M.flip(g, j); } });
}
test("B1  8, 10 and 12 pairs: every picture exactly twice, right limits", () => {
  for (const [p, limit] of [[8, 120], [10, 150], [12, 180]]) {
    const g = M.newGame(p);
    assert.equal(g.deck.length, p * 2); assert.equal(g.limit, limit);
    assert.equal(new Set(g.deck).size, p);
    for (const a of g.deck) assert.equal(g.deck.filter(x => x === a).length, 2);
  }
});
test("B2  memorize times are 3, 5 and 8 seconds", () => {
  assert.deepEqual(Object.values(M.DIFFICULTY).map(d => d.seconds), [3, 5, 8]);
});
test("B3  clicks while memorizing are ignored", () => {
  const g = M.newGame(8);
  assert.equal(M.flip(g, 0).type, "ignored");
  assert.equal(g.open.length, 0);
});
test("B4  clicking the same card twice is not a match or a miss", () => {
  const g = M.newGame(8); M.beginPlay(g);
  assert.equal(M.flip(g, 3).type, "first");
  assert.equal(M.flip(g, 3).type, "ignored");
  assert.equal(g.matches + g.misses, 0);
});
test("B5  a third card is ignored while a miss is showing", () => {
  const g = M.newGame(8); M.beginPlay(g);
  const b = g.deck.findIndex(a => a !== g.deck[0]);
  const c = g.deck.findIndex((a, i) => i !== 0 && i !== b);
  M.flip(g, 0);
  assert.equal(M.flip(g, b).type, "miss");
  assert.equal(M.flip(g, c).type, "ignored");
  assert.equal(g.misses, 1);
  assert.deepEqual(M.hideMiss(g), [0, b]);
  assert.equal(M.flip(g, c).type, "first");
});
test("B6  matched cards cannot be clicked again", () => {
  const g = M.newGame(8); solve(g);
  assert.equal(g.phase, "done"); assert.equal(g.matches, 8);
  assert.equal(M.flip(g, 0).type, "ignored");
});
test("B7  time boundaries: only full overtime seconds count", () => {
  const at = ms => M.time(ms, 120);
  assert.deepEqual(at(0), { left: 120, overtime: 0, isOver: false });
  assert.deepEqual(at(119999), { left: 1, overtime: 0, isOver: false });
  assert.equal(at(120000).left, 0); assert.equal(at(120000).overtime, 0); assert.equal(at(120000).isOver, true);
  assert.equal(at(120999).overtime, 0);
  assert.equal(at(121000).overtime, 1);
  assert.equal(at(185500).overtime, 65);
});
test("B8  score: +10, -5, -1 and it may go below zero", () => {
  assert.equal(M.score({ matches: 8, misses: 0 }, 0), 80);
  assert.equal(M.score({ matches: 8, misses: 3 }, 12), 53);
  assert.equal(M.score({ matches: 0, misses: 2 }, 5), -15);
});

test("B9  12 different pictures, each with its own file and name", () => {
  assert.equal(new Set(M.PICTURES).size, 12);
  const files = M.PICTURES.map(n => fs.readFileSync(path.join(__dirname, "..", "img", n + ".webp"), "base64"));
  assert.equal(new Set(files).size, 12);
  assert.equal(new Set(Object.values(M.NAMES)).size, 12);
});

// ---------- leaderboard ----------
test("L1  keeps five, highest first", () => {
  let list = [];
  [10, 50, 30, 80, 20, 60].forEach((s, i) => { list = LB.add(list, entry("p" + i, s, i)); });
  assert.deepEqual(list.map(e => e.score), [80, 60, 50, 30, 20]);
});
test("L2  ties: earlier save ranks first, tying fifth does not qualify", () => {
  const list = LB.rank([entry("late", 50, 9), entry("early", 50, 1), entry("a", 90, 2), entry("b", 80, 3), entry("c", 70, 4)]);
  assert.deepEqual(list.map(e => e.name), ["a", "b", "c", "early", "late"]);
  assert.equal(LB.qualifies(list, 50), false);
  assert.equal(LB.qualifies(list, 51), true);
});
test("L3  names: blank is Anonymous, cancel saves nothing, long is cut", () => {
  assert.equal(LB.cleanName(""), "Anonymous");
  assert.equal(LB.cleanName("    "), "Anonymous");
  assert.equal(LB.cleanName(null), null);
  assert.equal(LB.cleanName("  Ana   Maria "), "Ana Maria");
  assert.equal(LB.cleanName("x".repeat(40)).length, 16);
});
test("L4  corrupt or edited storage gives a usable board", () => {
  const key = "numbersAndPairs.v1.leaderboard";
  for (const bad of ["not json", "null", "{}", "5", '[null,{"name":"x"},{"name":1,"score":"9"}]']) {
    fake.set(key, bad);
    assert.deepEqual(LB.load(), []);
  }
});
test("L5  blocked storage does not crash and reports failure", () => {
  blocked = true;
  assert.deepEqual(LB.load(), []);
  assert.equal(LB.save(entry("a", 10, 1)), false);
});
test("L6  saved scores come back after a reload", () => {
  assert.equal(LB.save(entry("Ana", 75, 1)), true);
  assert.deepEqual(LB.load(), [entry("Ana", 75, 1)]);
});

test("L7  a full board ignores a lower score", () => {
  [90, 80, 70, 60, 50].forEach((s, i) => LB.save(entry("p" + i, s, i)));
  const before = LB.load();
  assert.equal(LB.save(entry("low", 45, 9)), false);
  assert.equal(LB.save(entry("tie", 50, 9)), false);
  assert.deepEqual(LB.load(), before);
});

// ---------- badges ----------
const ids = list => list.map(b => b.id);
test("X1  first-try win earns Perfect Guess and Sharp, once", () => {
  assert.deepEqual(ids(Badges.report("guessWin", { used: 1, left: 9 })), ["perfectGuess", "sharp"]);
  assert.deepEqual(ids(Badges.report("guessWin", { used: 1, left: 9 })), []);
});
test("X2  Regular comes on the fifth win, not before", () => {
  for (let i = 0; i < 4; i++) assert.deepEqual(ids(Badges.report("guessWin", { used: 7, left: 3 })), []);
  assert.deepEqual(ids(Badges.report("guessWin", { used: 7, left: 3 })), ["regular"]);
});
test("X3  memory badges at their boundaries", () => {
  const done = o => ids(Badges.report("memoryDone", Object.assign({ misses: 1, pairs: 8, seconds: 100, limit: 120, score: 75 }, o)));
  assert.deepEqual(done({ seconds: 60.01 }), []);
  assert.deepEqual(done({ seconds: 60 }), ["speedDemon"]);
  assert.deepEqual(done({ seconds: 130, score: 0 }), []);
  assert.deepEqual(done({ seconds: 130, score: 1 }), ["nightOwl"]);
  assert.deepEqual(done({ pairs: 12, misses: 0 }), ["flawless", "fullTable"]);
});
test("X4  broken badge data does not crash", () => {
  for (const bad of ["null", "7", '{"earned":3,"totals":"x"}', '{"earned":null}']) {
    fake.set("numbersAndPairs.v1.badges", bad);
    assert.equal(Badges.report("guessWin", { used: 8, left: 2 }).length, 0);
  }
});

console.log("\n" + passed + " passed, " + failed + " failed");
process.exitCode = failed ? 1 : 0;
