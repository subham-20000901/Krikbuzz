import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { nextRevealedSeq } from '../utils/commentaryPacing';

/**
 * Releases balls to the screen one at a time, so each line stays readable.
 * History that was already bowled when the page opened is shown immediately.
 */
export default function useCommentaryFeed() {
  const items = useSelector((state) => state.balls.items);
  const dwellMs = useSelector((state) => state.app.commentaryDisplayMs);
  const [revealedSeq, setRevealedSeq] = useState(0);
  const [paused, setPaused] = useState(false);
  const shownAt = useRef(0);
  const latestSeq = items.length ? items[items.length - 1].seq : 0;

  useEffect(() => {
    // First load, or the feed was reset for another match.
    if (revealedSeq === 0 || latestSeq < revealedSeq) {
      if (latestSeq !== revealedSeq) {
        shownAt.current = Date.now();
        setRevealedSeq(latestSeq);
      }
      return undefined;
    }
    if (paused || latestSeq === revealedSeq) return undefined;

    const wait = Math.max(0, dwellMs - (Date.now() - shownAt.current));
    const timer = setTimeout(() => {
      shownAt.current = Date.now();
      setRevealedSeq(nextRevealedSeq(items, revealedSeq));
    }, wait);
    return () => clearTimeout(timer);
  }, [items, latestSeq, revealedSeq, paused, dwellMs]);

  const visible = items.filter((ball) => ball.seq <= revealedSeq);

  return {
    deliveries: visible.reverse(),
    waiting: items.length - visible.length,
    paused,
    togglePause: () => setPaused((value) => !value),
    jumpToLive: () => {
      shownAt.current = Date.now();
      setRevealedSeq(latestSeq);
      setPaused(false);
    },
  };
}
