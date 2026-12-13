import { describe, it, expect, vi, afterEach } from 'vitest';
import { describeError } from './errors';

afterEach(() => vi.useRealTimers());

const NOW = new Date('2026-12-12T12:00:00Z');
const secondsFromNow = (s) => String(Math.floor(NOW.getTime() / 1000) + s);

describe('describeError', () => {
  it('explains an invalid username', () => {
    expect(describeError({ status: 400 })).toMatchObject({
      title: "That username isn't valid", retryable: false,
    });
  });

  it('explains a missing user without offering a retry', () => {
    expect(describeError({ status: 404 })).toMatchObject({ title: 'User not found', retryable: false });
  });

  it('explains a rejected token', () => {
    expect(describeError({ status: 401 })).toMatchObject({
      title: 'GitHub rejected your token', retryable: false,
    });
  });

  describe('rate limit', () => {
    it('tells the visitor how long to wait', () => {
      vi.useFakeTimers();
      vi.setSystemTime(NOW);
      const error = {
        status: 429,
        rateLimit: { limit: '5000', remaining: '0', reset: secondsFromNow(600) },
      };
      const result = describeError(error);
      expect(result.title).toBe('GitHub rate limit reached');
      expect(result.hint).toContain('about 10 min');
      expect(result.retryable).toBe(false);
    });

    it('says so when the reset time has already passed', () => {
      vi.useFakeTimers();
      vi.setSystemTime(NOW);
      const error = { status: 429, rateLimit: { limit: '60', remaining: '0', reset: secondsFromNow(-60) } };
      expect(describeError(error).hint).toContain('just reset');
    });

    it('falls back to general wording without reset data', () => {
      expect(describeError({ status: 429 }).hint).toContain('little while');
    });
  });

  it.each([502, 504])('treats %i as a temporary GitHub problem and offers a retry', (status) => {
    expect(describeError({ status })).toMatchObject({
      title: "Can't reach GitHub right now", retryable: true,
    });
  });

  it.each([{}, null, undefined])('treats a missing status (%s) as the server being unreachable', (error) => {
    expect(describeError(error)).toMatchObject({ title: "Can't reach the server", retryable: true });
  });

  it('uses a generic message for anything else', () => {
    expect(describeError({ status: 500 })).toMatchObject({ title: 'Something went wrong', retryable: true });
  });

  it('never shows raw server text to the visitor', () => {
    const result = describeError({ status: 502, message: 'secret-internal-host refused' });
    expect(JSON.stringify(result)).not.toContain('secret-internal-host');
  });
});
