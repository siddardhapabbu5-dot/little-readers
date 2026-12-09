/**
 * Pure Matching board selection / progress / layout helpers.
 * Keeps Pressable UI free of duplicated state rules and enables node tests.
 */

/** Shared word/image row height so both columns stay horizontally aligned. */
export function matchingRowMetrics(screenWidth: number, screenHeight: number) {
  const horizontalPad = 36; // safe pad + content pad
  const colGap = 12;
  const boardWidth = Math.max(280, Math.min(screenWidth, 720) - horizontalPad);
  const cardWidth = (boardWidth - colGap) / 2;
  // Prefer fitting ~6 rows on taller phones; scroll on short screens.
  const chromeReserve = 280;
  const available = Math.max(320, screenHeight - chromeReserve);
  const fromHeight = Math.floor((available - 5 * 10) / 6);
  const fromWidth = Math.round(cardWidth * 0.72);
  const rowHeight = Math.max(84, Math.min(112, fromHeight, fromWidth));
  const visualSize = Math.max(56, Math.min(88, rowHeight - 24));
  return { boardWidth, cardWidth, colGap, rowHeight, visualSize };
}

export type BoardTile = {
  id: string;
  kind: "word" | "emoji";
  wordId: string;
};

export type SelectionOutcome =
  | { type: "ignore" }
  | { type: "select"; selected: BoardTile }
  | { type: "deselect" }
  | { type: "switch"; selected: BoardTile }
  | { type: "evaluate"; ok: boolean; wordId: string; selected: BoardTile; tile: BoardTile };

export function resolveTileTap(input: {
  saving: boolean;
  hasResults: boolean;
  matched: ReadonlySet<string>;
  selected: BoardTile | null;
  tile: BoardTile;
}): SelectionOutcome {
  const { saving, hasResults, matched, selected, tile } = input;
  if (saving || matched.has(tile.wordId) || hasResults) return { type: "ignore" };

  if (!selected) return { type: "select", selected: tile };

  if (selected.id === tile.id) return { type: "deselect" };

  if (selected.kind === tile.kind) return { type: "switch", selected: tile };

  return {
    type: "evaluate",
    ok: selected.wordId === tile.wordId,
    wordId: tile.wordId,
    selected,
    tile,
  };
}

/** Values bound to Matching ProgressBar after a successful new match. */
export function progressAfterCorrectMatch(matchedSizeBefore: number, total: number) {
  const value = matchedSizeBefore + 1;
  return {
    value,
    max: Math.max(total, 1),
    label: `${value}/${total}`,
    complete: value >= total,
  };
}
