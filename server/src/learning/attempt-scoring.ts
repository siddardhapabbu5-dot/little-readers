/**
 * Server-authoritative attempt grading (T-SEC-07).
 * Client-supplied isCorrect / pointsAwarded must never decide outcomes.
 */

export type ScorableWord = {
  id: string;
  text: string;
  firstLetter: string;
};

export type AttemptRound =
  | "LISTEN"
  | "SPELL"
  | "LETTER"
  | "MATCHING"
  | "QUIZ"
  | "REVISION";

export function normalizeVocabAnswer(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Decide correctness from the vocabulary word row + submitted answer.
 * LISTEN: selected option must be the target word id (or its spelling) —
 * shuffled A–D keys are not trusted (they are not stored server-side).
 */
export function evaluateAttemptCorrectness(input: {
  round: AttemptRound | string;
  word: ScorableWord;
  answerGiven?: string | null;
}): boolean {
  const answer = (input.answerGiven ?? "").trim();
  if (!answer) return false;

  const text = input.word.text.trim();
  const first = (
    input.word.firstLetter?.trim() ||
    text.charAt(0) ||
    ""
  ).toUpperCase();

  switch (input.round) {
    case "LISTEN":
      return (
        answer === input.word.id ||
        normalizeVocabAnswer(answer) === normalizeVocabAnswer(text)
      );
    case "LETTER":
      return answer.charAt(0).toUpperCase() === first;
    case "SPELL":
    case "MATCHING":
    case "QUIZ":
    case "REVISION":
      return normalizeVocabAnswer(answer) === normalizeVocabAnswer(text);
    default:
      return false;
  }
}

/** Fixed award schedule previously used when client omitted pointsAwarded. */
export function calculateAttemptPoints(input: {
  isCorrect: boolean;
  round: AttemptRound | string;
  usedClue?: boolean;
}): number {
  if (!input.isCorrect) return 0;
  if (input.usedClue) return 5;
  if (input.round === "LISTEN") return 10;
  if (input.round === "LETTER") return 6;
  if (input.round === "SPELL") return 8;
  if (
    input.round === "MATCHING" ||
    input.round === "QUIZ" ||
    input.round === "REVISION"
  ) {
    return 8;
  }
  return 8;
}
