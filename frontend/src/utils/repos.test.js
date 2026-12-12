import { describe, it, expect } from 'vitest';
import { sortRepos, filterRepos, getLanguages, paginate, PAGE_SIZE } from './repos';

const repos = [
  { name: 'beta', description: 'A REST API', language: 'Python', topics: ['flask'],
    fork: false, stargazers_count: 5, forks_count: 1, updated_at: '2026-01-01T00:00:00Z' },
  { name: 'Alpha', description: null, language: 'JavaScript', topics: ['react', 'vite'],
    fork: false, stargazers_count: 50, forks_count: 0, updated_at: '2025-01-01T00:00:00Z' },
  { name: 'gamma', description: 'Fork of a tool', language: 'Python', topics: [],
    fork: true, stargazers_count: 5, forks_count: 9, updated_at: null },
  { name: 'notes', description: 'Plain notes', language: null, topics: null,
    fork: false, stargazers_count: 0, forks_count: 0, updated_at: '2024-01-01T00:00:00Z' },
];

const names = (list) => list.map((r) => r.name);

describe('sortRepos', () => {
  it('sorts by stars, breaking ties by name', () => {
    expect(names(sortRepos(repos, 'stars'))).toEqual(['Alpha', 'beta', 'gamma', 'notes']);
  });

  it('sorts by forks', () => {
    expect(names(sortRepos(repos, 'forks'))).toEqual(['gamma', 'beta', 'Alpha', 'notes']);
  });

  it('sorts by last update with missing dates last', () => {
    expect(names(sortRepos(repos, 'updated'))).toEqual(['beta', 'Alpha', 'notes', 'gamma']);
  });

  it('sorts by name ignoring case', () => {
    expect(names(sortRepos(repos, 'name'))).toEqual(['Alpha', 'beta', 'gamma', 'notes']);
  });

  it('falls back to "updated" for an unknown key', () => {
    expect(names(sortRepos(repos, 'bogus'))).toEqual(names(sortRepos(repos, 'updated')));
  });

  it('never changes the original array', () => {
    const before = names(repos);
    sortRepos(repos, 'stars');
    expect(names(repos)).toEqual(before);
  });
});

describe('filterRepos', () => {
  it('returns everything with no filters', () => {
    expect(filterRepos(repos)).toHaveLength(4);
    expect(filterRepos(repos, { keyword: '   ' })).toHaveLength(4);
  });

  it('matches name, description and topics, ignoring case', () => {
    expect(names(filterRepos(repos, { keyword: 'API' }))).toEqual(['beta']);
    expect(names(filterRepos(repos, { keyword: 'react' }))).toEqual(['Alpha']);
    expect(names(filterRepos(repos, { keyword: 'NOTES' }))).toEqual(['notes']);
  });

  it('filters by language', () => {
    expect(names(filterRepos(repos, { language: 'Python' }))).toEqual(['beta', 'gamma']);
  });

  it('hides forks when asked', () => {
    expect(names(filterRepos(repos, { includeForks: false }))).toEqual(['beta', 'Alpha', 'notes']);
  });

  it('combines filters', () => {
    expect(names(filterRepos(repos, { language: 'Python', includeForks: false }))).toEqual(['beta']);
  });

  it('returns an empty list when nothing matches', () => {
    expect(filterRepos(repos, { keyword: 'zzz' })).toEqual([]);
  });
});

describe('getLanguages', () => {
  it('lists distinct languages A-Z and skips missing ones', () => {
    expect(getLanguages(repos)).toEqual(['JavaScript', 'Python']);
  });
});

describe('paginate', () => {
  const list = Array.from({ length: 25 }, (_, i) => i + 1);

  it('uses a page size of 10', () => {
    expect(PAGE_SIZE).toBe(10);
  });

  it('slices a middle page and the short last page', () => {
    expect(paginate(list, 1)).toMatchObject({ page: 1, totalPages: 3 });
    expect(paginate(list, 1).items).toHaveLength(10);
    expect(paginate(list, 3).items).toEqual([21, 22, 23, 24, 25]);
  });

  it('clamps out-of-range pages', () => {
    expect(paginate(list, 99).page).toBe(3);
    expect(paginate(list, 0).page).toBe(1);
  });

  it('handles an empty list', () => {
    expect(paginate([], 1)).toEqual({ items: [], page: 1, totalPages: 1 });
  });
});
