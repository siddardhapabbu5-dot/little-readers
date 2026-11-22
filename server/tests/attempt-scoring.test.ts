import { describe, expect, it } from "vitest";
import {
  calculateAttemptPoints,
  evaluateAttemptCorrectness,
  normalizeVocabAnswer,
} from "../src/learning/attempt-scoring.js";

const word = {
  id: "word_cat_1",
  text: "Cat",
  firstLetter: "C",
};

describe("attempt-scoring (T-SEC-07)", () => {
  it("normalizes spelling answers", () => {
    expect(normalizeVocabAnswer("  Cat  ")).toBe("cat");
  });

  it("LISTEN accepts word id or spelling, not A–D keys alone", () => {
    expect(
      evaluateAttemptCorrectness({ round: "LISTEN", word, answerGiven: word.id })
    ).toBe(true);
    expect(
      evaluateAttemptCorrectness({ round: "LISTEN", word, answerGiven: "cat" })
    ).toBe(true);
    expect(
      evaluateAttemptCorrectness({ round: "LISTEN", word, answerGiven: "A" })
    ).toBe(false);
    expect(
      evaluateAttemptCorrectness({ round: "LISTEN", word, answerGiven: "wrong_id" })
    ).toBe(false);
  });

  it("LETTER / SPELL / QUIZ grade from vocabulary text", () => {
    expect(
      evaluateAttemptCorrectness({ round: "LETTER", word, answerGiven: "c" })
    ).toBe(true);
    expect(
      evaluateAttemptCorrectness({ round: "LETTER", word, answerGiven: "X" })
    ).toBe(false);
    expect(
      evaluateAttemptCorrectness({ round: "SPELL", word, answerGiven: "CAT" })
    ).toBe(true);
    expect(
      evaluateAttemptCorrectness({ round: "SPELL", word, answerGiven: "dog" })
    ).toBe(false);
    expect(
      evaluateAttemptCorrectness({ round: "QUIZ", word, answerGiven: "Cat" })
    ).toBe(true);
  });

  it("missing answer is incorrect", () => {
    expect(evaluateAttemptCorrectness({ round: "LISTEN", word, answerGiven: "" })).toBe(
      false
    );
    expect(evaluateAttemptCorrectness({ round: "SPELL", word })).toBe(false);
  });

  it("points schedule ignores client intent", () => {
    expect(calculateAttemptPoints({ isCorrect: false, round: "LISTEN" })).toBe(0);
    expect(calculateAttemptPoints({ isCorrect: true, round: "LISTEN" })).toBe(10);
    expect(
      calculateAttemptPoints({ isCorrect: true, round: "LISTEN", usedClue: true })
    ).toBe(5);
    expect(calculateAttemptPoints({ isCorrect: true, round: "LETTER" })).toBe(6);
    expect(calculateAttemptPoints({ isCorrect: true, round: "SPELL" })).toBe(8);
    expect(calculateAttemptPoints({ isCorrect: true, round: "MATCHING" })).toBe(8);
  });
});
