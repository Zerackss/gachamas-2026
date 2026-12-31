// Run with: node --test
const test = require("node:test"), assert = require("node:assert");
const { validate, pick, buildReel } = require("../js/logic.js");
const gifts = rates => rates.map((rate, i) => ({ image: `g${i}.png`, rate }));

test("draws follow the configured rates", () => {
  const cfg = { mode: "random", gifts: gifts([5, 15, 20, 30, 30]) }, n = 200000, hits = [0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++) hits[pick(cfg)]++;
  cfg.gifts.forEach((g, i) => assert.ok(Math.abs(hits[i] / n * 100 - g.rate) < 0.6, `${i}: ${hits[i] / n}`));
});
test("rate 0 never wins, even at the edges of the draw", () => {
  const cfg = { mode: "random", gifts: gifts([0, 1, 0]) };
  for (const r of [0, 0.5, 0.9999999999, 1]) assert.equal(pick(cfg, () => r), 1);
});
test("fixed mode always wins", () => {
  const cfg = { mode: "fixed", fixedGift: 3, gifts: gifts([100, 100, 0]) };
  for (let i = 0; i < 50; i++) assert.equal(pick(cfg), 2);
});
test("reel ends on the winner, shows every gift, never repeats back to back, slows down", () => {
  for (let count = 2; count <= 10; count++) for (let winner = 0; winner < count; winner++) {
    const reel = buildReel(count, winner, 8);
    assert.equal(reel.at(-1).gift, winner);
    assert.ok(Math.abs(reel.at(-1).at - 8) < 1e-6);
    assert.equal(new Set(reel.map(s => s.gift)).size, count);
    const gaps = reel.slice(1).map((s, i) => s.at - reel[i].at);
    reel.slice(1).forEach((s, i) => assert.notEqual(s.gift, reel[i].gift));
    gaps.slice(1).forEach((g, i) => assert.ok(g >= gaps[i] - 1e-9));
  }
});
test("config mistakes are reported", () => {
  assert.equal(validate({ mode: "random", gifts: gifts([1, 1]) }).length, 0);
  assert.equal(validate({ mode: "random", gifts: gifts([1]) }).length, 1);
  assert.equal(validate({ mode: "random", gifts: gifts(Array(11).fill(1)) }).length, 1);
  assert.equal(validate({ mode: "random", gifts: gifts([0, 0]) }).length, 1);
  assert.equal(validate({ mode: "fixed", fixedGift: 9, gifts: gifts([1, 1]) }).length, 1);
  assert.equal(validate({ mode: "oops", gifts: gifts([1, 1]) }).length, 1);
});
