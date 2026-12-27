import { describe, expect, it } from 'vitest';
import {
  deliveryLabelTone,
  formatOvers,
  formatTime,
  getErrorMessage,
  TOKEN_KEY,
} from '../src/utils/format';

describe('format utilities', () => {
  it('converts legal ball counts to overs notation', () => {
    expect(formatOvers(0)).toBe('0.0');
    expect(formatOvers(7)).toBe('1.1');
    expect(formatOvers(120)).toBe('20.0');
    expect(formatOvers(-3)).toBe('0.0');
    expect(formatOvers(undefined)).toBe('0.0');
  });

  it('maps delivery labels to tones', () => {
    expect(deliveryLabelTone('W')).toContain('rose');
    expect(deliveryLabelTone('4')).toContain('pitch');
    expect(deliveryLabelTone('6')).toContain('pitch');
    expect(deliveryLabelTone('Wd1')).toContain('amber');
    expect(deliveryLabelTone('0')).toContain('slate');
  });

  it('formats timestamps and extracts API error messages', () => {
    expect(formatTime(null)).toBe('');
    expect(formatTime('not-a-date')).toBe('');
    expect(formatTime('2026-01-01T12:00:00Z')).toMatch(/\d{1,2}:\d{2}/);
    expect(getErrorMessage({ response: { data: { error: 'Rate limited' } } })).toBe('Rate limited');
    expect(getErrorMessage(new Error('Network down'))).toBe('Network down');
    expect(getErrorMessage(null, 'Fallback')).toBe('Fallback');
    expect(TOKEN_KEY).toBe('krikbuzz_token');
  });
});
