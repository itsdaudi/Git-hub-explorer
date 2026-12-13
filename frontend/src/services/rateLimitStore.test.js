import { describe, it, expect, vi, beforeEach } from 'vitest';

const quota = (remaining, reset = '1796664073') => ({ limit: '5000', remaining: String(remaining), reset });

let store;
beforeEach(async () => {
  vi.resetModules(); // fresh module state for every test
  store = await import('./rateLimitStore');
});

describe('rateLimitStore', () => {
  it('starts empty', () => {
    expect(store.getRateLimit()).toBeNull();
  });

  it('ignores empty or invalid data', () => {
    store.updateRateLimit({});
    store.updateRateLimit(null);
    expect(store.getRateLimit()).toBeNull();
  });

  it('stores a valid snapshot as numbers', () => {
    store.updateRateLimit(quota(4974));
    expect(store.getRateLimit()).toEqual({ limit: 5000, remaining: 4974, reset: 1796664073 });
  });

  it('accepts a lower count in the same window', () => {
    store.updateRateLimit(quota(4000));
    store.updateRateLimit(quota(3999));
    expect(store.getRateLimit().remaining).toBe(3999);
  });

  it('ignores a late response with a higher count in the same window', () => {
    store.updateRateLimit(quota(4000));
    store.updateRateLimit(quota(4500));
    expect(store.getRateLimit().remaining).toBe(4000);
  });

  it('accepts a higher count once a new window has started', () => {
    store.updateRateLimit(quota(10, '1796664073'));
    store.updateRateLimit(quota(5000, '1796667673'));
    expect(store.getRateLimit().remaining).toBe(5000);
  });

  it('setRateLimit replaces the snapshot unconditionally (for a changed token)', () => {
    store.updateRateLimit(quota(10));
    store.setRateLimit(quota(5000));
    expect(store.getRateLimit().remaining).toBe(5000);
  });

  it('notifies subscribers only when something changed', () => {
    const listener = vi.fn();
    store.subscribe(listener);
    store.updateRateLimit(quota(4000));
    store.updateRateLimit(quota(4000)); // identical: no notification
    store.updateRateLimit(quota(3999));
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
