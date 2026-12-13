import { describe, it, expect } from 'vitest';
import { resolveReadmeUrl } from './markdown';

describe('resolveReadmeUrl', () => {
  it('points relative links at the file on GitHub', () => {
    expect(resolveReadmeUrl('docs/setup.md', 'o', 'p', 'link')).toBe(
      'https://github.com/o/p/blob/HEAD/docs/setup.md'
    );
  });

  it('points relative images at the raw file', () => {
    expect(resolveReadmeUrl('./img/logo.png', 'o', 'p', 'image')).toBe(
      'https://raw.githubusercontent.com/o/p/HEAD/img/logo.png'
    );
  });

  it('drops a leading slash', () => {
    expect(resolveReadmeUrl('/docs/a.md', 'o', 'p', 'link')).toBe(
      'https://github.com/o/p/blob/HEAD/docs/a.md'
    );
  });

  it.each([
    'https://example.com/a',
    '//cdn.example.com/a.png',
    '#install',
    'mailto:a@b.co',
    'javascript:alert(1)', // left for react-markdown's own sanitizer to block
  ])('leaves %s unchanged', (url) => {
    expect(resolveReadmeUrl(url, 'o', 'p', 'link')).toBe(url);
  });

  it.each([null, undefined, ''])('passes %s straight through', (url) => {
    expect(resolveReadmeUrl(url, 'o', 'p', 'link')).toBe(url);
  });
});
