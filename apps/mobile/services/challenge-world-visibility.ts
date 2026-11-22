/**
 * Challenge World (/challenges/*) is Parent/User-only.
 * Students must not be offered navigation into Challenge World from kids tabs.
 */
export function canOpenChallengeWorld(role: string | null | undefined): boolean {
  if (!role) return false;
  return role !== "STUDENT";
}
