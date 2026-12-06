import test from "node:test";
import assert from "node:assert/strict";
import { aggregateVarkResults } from "../admin/vark-statistics.mjs";

const now = new Date("2026-12-05T12:00:00+08:00");

test("aggregateVarkResults returns only aggregate scores and counts", () => {
  const result = aggregateVarkResults([
    { scores: { visual: 6, auditory: 3, readWrite: 2, kinesthetic: 1 }, createdAt: new Date("2026-12-05T10:00:00+08:00") },
    { scores: { visual: 2, auditory: 5, readWrite: 4, kinesthetic: 1 }, createdAt: new Date("2026-12-04T10:00:00+08:00") },
    { scores: { visual: 3, auditory: 3, readWrite: 3, kinesthetic: 3 }, createdAt: new Date("2026-12-03T10:00:00+08:00") },
    { scores: { visual: 99, auditory: 0, readWrite: 0, kinesthetic: 0 }, createdAt: now }
  ], now);
  assert.equal(result.total, 3);
  assert.equal(result.ties, 1);
  assert.deepEqual(result.averages, { visual: 3.67, auditory: 3.67, readWrite: 3, kinesthetic: 1.67 });
  assert.deepEqual(result.dominantCounts, { visual: 1, auditory: 1, readWrite: 0, kinesthetic: 0 });
  assert.equal(result.lastSevenDays.find(day => day.date === "2026-12-05").count, 1);
  assert.equal(Object.hasOwn(result, "email"), false);
});

test("empty input produces safe zeroed aggregates and a seven-day series", () => {
  const result = aggregateVarkResults([], now);
  assert.equal(result.total, 0);
  assert.equal(result.lastSevenDays.length, 7);
  assert.ok(Object.values(result.averages).every(value => value === 0));
});
