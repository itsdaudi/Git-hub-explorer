import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown, { defaultUrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { resolveReadmeUrl } from './markdown';

// The same options RepoModal passes to react-markdown.
function render(markdown) {
  return renderToStaticMarkup(
    createElement(
      ReactMarkdown,
      {
        remarkPlugins: [remarkGfm],
        urlTransform: (url, key) =>
          defaultUrlTransform(resolveReadmeUrl(url, 'o', 'p', key === 'src' ? 'image' : 'link')),
      },
      markdown
    )
  );
}

describe('README rendering is safe', () => {
  it('does not turn raw script tags into elements', () => {
    expect(render("<script>alert('x')</script>")).not.toContain('<script');
  });

  it('does not turn raw HTML images with handlers into elements', () => {
    expect(render('<img src=x onerror="alert(1)">')).not.toContain('<img');
  });

  it.each([
    ['a javascript: link', '[click](javascript:alert(1))'],
    ['a javascript: image', '![x](javascript:alert(1))'],
    ['a data: link', '[click](data:text/html;base64,AAAA)'],
  ])('blocks %s', (_label, markdown) => {
    const html = render(markdown);
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('data:text');
  });

  it('rewrites relative links and images to GitHub', () => {
    const html = render('[doc](docs/setup.md) ![logo](img/logo.png)');
    expect(html).toContain('href="https://github.com/o/p/blob/HEAD/docs/setup.md"');
    expect(html).toContain('src="https://raw.githubusercontent.com/o/p/HEAD/img/logo.png"');
  });

  it('still renders normal Markdown', () => {
    expect(render('**bold**')).toContain('<strong>bold</strong>');
  });
});
