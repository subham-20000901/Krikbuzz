// If the screen falls this many balls behind, skip forward to stay close to live.
export const MAX_BACKLOG = 4;

/**
 * Decide which ball to reveal next.
 * items: balls sorted by seq (oldest first). revealedSeq: newest ball on screen.
 */
export function nextRevealedSeq(items, revealedSeq) {
  const waiting = items.filter((ball) => ball.seq > revealedSeq);
  if (waiting.length === 0) return revealedSeq;
  if (waiting.length > MAX_BACKLOG) return waiting[waiting.length - 2].seq;
  return waiting[0].seq;
}
