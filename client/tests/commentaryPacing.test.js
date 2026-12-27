import { describe, expect, it } from 'vitest';
import { nextRevealedSeq } from '../src/utils/commentaryPacing';

const balls = (...seqs) => seqs.map((seq) => ({ seq }));

describe('nextRevealedSeq', () => {
  it('reveals one ball at a time, in order', () => {
    expect(nextRevealedSeq(balls(1, 2, 3), 1)).toBe(2);
  });
  it('stays put when nothing is waiting', () => {
    expect(nextRevealedSeq(balls(1, 2), 2)).toBe(2);
  });
  it('skips forward when far behind live', () => {
    expect(nextRevealedSeq(balls(1, 2, 3, 4, 5, 6, 7), 1)).toBe(6);
  });
});
