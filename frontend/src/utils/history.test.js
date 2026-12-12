import { describe, it, expect } from 'vitest';
import { addToHistory, parseHistory, isValidUsername, MAX_HISTORY } from './history';

describe('isValidUsername', () => {
  it.each(['octocat', 'a', 'a-b', 'A1', 'a'.repeat(39)])('accepts %s', (name) => {
    expect(isValidUsername(name)).toBe(true);
  });

  it.each(['', 'octocat-', '-octocat', 'a--b', 'bad name', 'bad?name', 'a'.repeat(40), null, 42])(
    'rejects %s',
    (name) => {
      expect(isValidUsername(name)).toBe(false);
    }
  );
});

describe('addToHistory', () => {
  it('puts the newest search first', () => {
    expect(addToHistory(['a1', 'b2'], 'c3')).toEqual(['c3', 'a1', 'b2']);
  });

  it('moves a repeat to the front without duplicating, ignoring case', () => {
    expect(addToHistory(['a1', 'b2', 'c3'], 'B2')).toEqual(['B2', 'a1', 'c3']);
  });

  it('ignores blank and invalid names', () => {
    const list = ['a1'];
    expect(addToHistory(list, '   ')).toEqual(['a1']);
    expect(addToHistory(list, 'bad?name')).toEqual(['a1']);
  });

  it('keeps only the newest entries', () => {
    const many = Array.from({ length: MAX_HISTORY }, (_, i) => 'u' + i);
    const result = addToHistory(many, 'fresh');
    expect(result).toHaveLength(MAX_HISTORY);
    expect(result[0]).toBe('fresh');
  });

  it('never changes the original list', () => {
    const list = ['a1'];
    addToHistory(list, 'b2');
    expect(list).toEqual(['a1']);
  });
});

describe('parseHistory', () => {
  it('keeps valid names and drops tampered entries', () => {
    expect(parseHistory('["octocat","bad name","torvalds",42]')).toEqual(['octocat', 'torvalds']);
  });

  it.each([null, '', 'not json', '{"a":1}', '"text"'])('returns an empty list for %s', (raw) => {
    expect(parseHistory(raw)).toEqual([]);
  });
});
