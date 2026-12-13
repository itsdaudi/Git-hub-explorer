import { describe, it, expect } from 'vitest';
import { parseRateLimit, getRateLevel, formatCountdown } from './rateLimit';

describe('parseRateLimit', () => {
  it('turns the backend strings into numbers', () => {
    expect(parseRateLimit({ limit: '5000', remaining: '4974', reset: '1796664073' })).toEqual({
      limit: 5000, remaining: 4974, reset: 1796664073,
    });
  });

  it.each([
    ['an empty object', {}],
    ['null', null],
    ['a non-numeric value', { limit: '5000', remaining: 'abc', reset: '1' }],
    ['a zero limit', { limit: '0', remaining: '0', reset: '1' }],
    ['a negative remaining count', { limit: '5000', remaining: '-1', reset: '1' }],
  ])('returns null for %s', (_label, raw) => {
    expect(parseRateLimit(raw)).toBeNull();
  });
});

describe('getRateLevel', () => {
  it('is ok above 20 percent', () => {
    expect(getRateLevel({ limit: 5000, remaining: 4974 })).toBe('ok');
    expect(getRateLevel({ limit: 5000, remaining: 1001 })).toBe('ok');
  });

  it('is low at 20 percent or less', () => {
    expect(getRateLevel({ limit: 5000, remaining: 1000 })).toBe('low');
  });

  it('is empty at zero', () => {
    expect(getRateLevel({ limit: 5000, remaining: 0 })).toBe('empty');
  });
});

describe('formatCountdown', () => {
  it.each([
    [0, 'now'],
    [-5000, 'now'],
    [30_000, 'less than a minute'],
    [90_000, '2 min'],
    [42 * 60_000, '42 min'],
    [65 * 60_000, '1 h 5 min'],
  ])('formats %i ms as "%s"', (ms, expected) => {
    expect(formatCountdown(ms)).toBe(expected);
  });
});
