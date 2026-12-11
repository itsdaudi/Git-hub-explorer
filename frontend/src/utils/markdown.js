/**
 * Make a README's relative links and images work outside GitHub.
 *   "docs/setup.md" -> https://github.com/OWNER/REPO/blob/HEAD/docs/setup.md
 *   "img/logo.png"  -> https://raw.githubusercontent.com/OWNER/REPO/HEAD/img/logo.png
 * Absolute URLs, protocol-relative URLs and #anchors are returned unchanged;
 * react-markdown's own sanitizer handles those afterwards.
 */
export function resolveReadmeUrl(url, owner, repo, kind) {
  if (!url) return url;
  if (/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(url)) return url;

  const path = url.replace(/^\.?\//, ''); // drop a leading "./" or "/"
  const base =
    kind === 'image'
      ? `https://raw.githubusercontent.com/${owner}/${repo}/HEAD/`
      : `https://github.com/${owner}/${repo}/blob/HEAD/`;
  return base + path;
}