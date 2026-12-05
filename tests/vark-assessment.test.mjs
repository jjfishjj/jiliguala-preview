import test from "node:test";
import assert from "node:assert/strict";
import {
  QUESTIONS,
  dominantModalityKeys,
  isValidScores,
  parseSharedScores,
  scoreAnswers
} from "../vark/assessment.mjs";

test("VARK assessment has twelve questions with one choice per modality", () => {
  assert.equal(QUESTIONS.length, 12);
  for (const question of QUESTIONS) {
    assert.equal(question.options.length, 4);
    assert.deepEqual(new Set(question.options.map(option => option.modality)), new Set(["visual", "auditory", "readWrite", "kinesthetic"]));
  }
});

test("scoreAnswers returns four counts summing to the answer count", () => {
  const scores = scoreAnswers(["visual", "visual", "auditory", "readWrite", "kinesthetic", "visual", "auditory", "readWrite", "kinesthetic", "visual", "auditory", "readWrite"]);
  assert.deepEqual(scores, { visual: 4, auditory: 3, readWrite: 3, kinesthetic: 2 });
  assert.equal(Object.values(scores).reduce((sum, score) => sum + score, 0), 12);
});

test("all-equal answers are reported as a tie", () => {
  const scores = scoreAnswers(["visual", "auditory", "readWrite", "kinesthetic", "visual", "auditory", "readWrite", "kinesthetic", "visual", "auditory", "readWrite", "kinesthetic"]);
  assert.deepEqual(dominantModalityKeys(scores), ["visual", "auditory", "readWrite", "kinesthetic"]);
});

test("shared results accept only four valid scores summing to twelve", () => {
  assert.deepEqual(parseSharedScores("4-3-3-2"), { visual: 4, auditory: 3, readWrite: 3, kinesthetic: 2 });
  assert.deepEqual(parseSharedScores("12-0-0-0"), { visual: 12, auditory: 0, readWrite: 0, kinesthetic: 0 });
  assert.equal(parseSharedScores("13-0-0-0"), null);
  assert.equal(parseSharedScores("4-3-2"), null);
  assert.equal(parseSharedScores("4-3-2-3-extra"), null);
  assert.equal(isValidScores({ visual: 4, auditory: 3, readWrite: 2, kinesthetic: 3, email: "x" }), false);
});

test("scoreAnswers rejects incomplete and unknown answers", () => {
  assert.throws(() => scoreAnswers(["visual"]), RangeError);
  assert.throws(() => scoreAnswers(Array(12).fill("unknown")), TypeError);
});
