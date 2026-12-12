import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const FAKE_TOKEN = 'ghp_' + 'a'.repeat(36); // built at run time, never a real token

// The store keeps state in a module-level variable, so each test loads a fresh copy.
let store;
beforeEach(async () => {
  vi.resetModules();
  store = await import('./tokenStore');
});
afterEach(() => vi.unstubAllGlobals());

describe('tokenStore', () => {
  it('starts empty', () => {
    expect(store.getToken()).toBeNull();
    expect(store.hasToken()).toBe(false);
  });

  it('holds a token and clears it again', () => {
    store.setToken(FAKE_TOKEN);
    expect(store.hasToken()).toBe(true);
    expect(store.getToken()).toBe(FAKE_TOKEN);
    store.clearToken();
    expect(store.hasToken()).toBe(false);
  });

  it('treats an empty value as "no token"', () => {
    store.setToken('');
    expect(store.hasToken()).toBe(false);
  });

  it('tells subscribers about changes until they unsubscribe', () => {
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.setToken(FAKE_TOKEN);
    store.clearToken();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    store.setToken(FAKE_TOKEN);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('never writes the token to browser storage', () => {
    const storage = { setItem: vi.fn(), getItem: vi.fn(), removeItem: vi.fn() };
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('sessionStorage', storage);
    store.setToken(FAKE_TOKEN);
    expect(storage.setItem).not.toHaveBeenCalled();
  });
});
