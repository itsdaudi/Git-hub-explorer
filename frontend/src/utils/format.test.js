import { describe, it, expect, vi, afterEach } from 'vitest';
import { formatNumber, formatDate, normalizeUrl, formatRelativeTime } from './format';

afterEach(() => vi.useRealTimers());

describe('formatNumber', () => {
  it('adds thousands separators', () => {
    expect(formatNumber(25565)).toBe('25,565');
    expect(formatNumber(1000000)).toBe('1,000,000');
  });

  it('leaves small numbers alone', () => {
    expect(formatNumber(8)).toBe('8');
  });

  it.each([null, undefined, 'abc', NaN])('shows %s as 0', (value) => {
    expect(formatNumber(value)).toBe('0');
  });
});

describe('formatDate', () => {
  it('formats an ISO date', () => {
    expect(formatDate('2011-01-25T18:44:36Z')).toBe('January 25, 2011');
  });

  it('uses UTC so late-evening times do not slip to the next day', () => {
    expect(formatDate('2020-12-31T23:30:00Z')).toBe('December 31, 2020');
  });

  it.each([null, undefined, '', 'garbage'])('returns null for %s', (value) => {
    expect(formatDate(value)).toBeNull();
  });
});

describe('normalizeUrl', () => {
  it('keeps a full https URL', () => {
    expect(normalizeUrl('https://github.blog')).toBe('https://github.blog/');
  });

  it('adds https:// when the protocol is missing', () => {
    expect(normalizeUrl('example.com')).toBe('https://example.com/');
  });

  it('allows http', () => {
    expect(normalizeUrl('http://a.dev')).toBe('http://a.dev/');
  });

  it.each([null, undefined, '', '   '])('returns null for empty input %s', (value) => {
    expect(normalizeUrl(value)).toBeNull();
  });

  it.each([
    'javascript:alert(1)',
    'javascript://example.com/%0aalert(1)',
    'data:text/html,hi',
    'ftp://example.com',
  ])('rejects the unsafe or unsupported link %s', (value) => {
    expect(normalizeUrl(value)).toBeNull();
  });
});

describe('formatRelativeTime', () => {
  function at(now) {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(now));
  }

  it('describes days, hours and years', () => {
    at('2026-12-12T12:00:00Z');
    expect(formatRelativeTime('2026-12-09T12:00:00Z')).toBe('3 days ago');
    expect(formatRelativeTime('2026-12-11T12:00:00Z')).toBe('yesterday');
    expect(formatRelativeTime('2026-12-12T11:00:00Z')).toBe('1 hour ago');
    expect(formatRelativeTime('2025-10-01T12:00:00Z')).toBe('last year');
  });

  it('says "just now" under a minute', () => {
    at('2026-12-12T12:00:00Z');
    expect(formatRelativeTime('2026-12-12T11:59:30Z')).toBe('just now');
  });

  it.each([null, undefined, '', 'garbage'])('returns null for %s', (value) => {
    expect(formatRelativeTime(value)).toBeNull();
  });
});
