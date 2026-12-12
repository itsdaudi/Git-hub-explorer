import { describe, it, expect } from 'vitest';
import { isValidToken, canSendToken } from './token';

// Fake tokens are built at run time so no token-shaped text sits in this file.
const classic = 'ghp_' + 'a'.repeat(36);
const fineGrained = 'github_pat_' + 'A1_'.repeat(10);

describe('isValidToken', () => {
  it('accepts classic and fine-grained shapes', () => {
    expect(isValidToken(classic)).toBe(true);
    expect(isValidToken(fineGrained)).toBe(true);
  });

  it.each([
    ['too short', 'ghp_' + 'a'.repeat(10)],
    ['a space inside', 'ghp_ ' + 'a'.repeat(36)],
    ['a trailing newline', classic + '\n'],
    ['the wrong prefix', 'abc_' + 'a'.repeat(36)],
    ['empty text', ''],
    ['null', null],
  ])('rejects a token that is %s', (_label, value) => {
    expect(isValidToken(value)).toBe(false);
  });
});

describe('canSendToken', () => {
  it('allows https', () => {
    expect(canSendToken('https://api.example.com/api')).toBe(true);
  });

  it.each(['http://localhost:5000/api', 'http://127.0.0.1:5000/api'])('allows %s', (url) => {
    expect(canSendToken(url)).toBe(true);
  });

  it('refuses plain http to a real server', () => {
    expect(canSendToken('http://example.com/api')).toBe(false);
  });

  it('resolves a relative URL against the page origin', () => {
    expect(canSendToken('/api', 'https://site.example')).toBe(true);
    expect(canSendToken('/api', 'http://site.example')).toBe(false);
    expect(canSendToken('/api', 'http://localhost:5173')).toBe(true);
  });
});
