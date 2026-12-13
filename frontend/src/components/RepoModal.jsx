import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import ReactMarkdown, { defaultUrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { X, Star, GitFork, CircleDot, Copy, Check, ExternalLink } from 'lucide-react';
import { fetchReadme } from '../services/api';
import { resolveReadmeUrl } from '../utils/markdown';
import { formatNumber, formatRelativeTime } from '../utils/format';

// react-markdown passes a `node` prop to every override; it must not reach the DOM
// element, so this helper copies the props without it.
function withoutNode(props) {
  const clean = { ...props };
  delete clean.node;
  return clean;
}

// Override how a few elements render.
const markdownComponents = {
  // README links open in a new tab, and can't reach back into our page.
  a: (props) => <a {...withoutNode(props)} target="_blank" rel="noopener noreferrer" />,
  img: (props) => <img {...withoutNode(props)} loading="lazy" />,
  // Wide tables scroll inside their own box instead of widening the modal.
  table: (props) => (
    <div className="overflow-x-auto">
      <table {...withoutNode(props)} />
    </div>
  ),
};

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
      <Icon size={16} aria-hidden="true" />
      <span className="font-semibold">{formatNumber(value)}</span>
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
    </div>
  );
}

/**
 * Detail modal for one repository.
 * @param {object} repo      a slimmed repo object from our backend
 * @param {() => void} onClose
 */
export default function RepoModal({ repo, onClose }) {
  const dialogRef = useRef(null);
  const [copied, setCopied] = useState(false);

  // full_name is "owner/name"; the README endpoint needs both parts.
  const [owner, name] = repo.full_name.split('/');

  const readme = useQuery({
    queryKey: ['readme', owner, name],
    queryFn: () => fetchReadme(owner, name),
  });

  // Open as a true modal (backdrop, focus trap, Esc to close) when mounted.
  // The `open` check matters: in development React mounts twice, and calling
  // showModal() on an already-open dialog throws an error.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  // Stop the page behind the modal from scrolling; restore it on close.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  async function copyCloneUrl() {
    try {
      await navigator.clipboard.writeText(repo.clone_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked by the browser: the URL is still visible to copy by hand.
    }
  }

  // Clicking the dark backdrop targets the <dialog> element itself.
  function handleBackdropClick(e) {
    if (e.target === e.currentTarget) onClose();
  }

  const updated = formatRelativeTime(repo.updated_at);
  const readmeData = readme.data?.data;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={handleBackdropClick}
      aria-labelledby="repo-modal-title"
      // m-auto: Tailwind's reset removes the browser's default centering margin.
      className="m-auto w-[calc(100%-2rem)] max-w-3xl rounded-2xl bg-white p-0 text-slate-900 shadow-xl backdrop:bg-black/60 dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="max-h-[85vh] overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="repo-modal-title" className="break-words text-2xl font-bold">
              {repo.name}
            </h2>
            <a
              href={repo.html_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1 text-sm text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View on GitHub <ExternalLink size={14} aria-hidden="true" />
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-slate-700 dark:text-slate-300">
          {repo.description || 'No description provided'}
        </p>

        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
          <Stat icon={Star} label="stars" value={repo.stargazers_count} />
          <Stat icon={GitFork} label="forks" value={repo.forks_count} />
          <Stat icon={CircleDot} label="open issues" value={repo.open_issues_count} />
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-slate-500 dark:text-slate-400">Language</dt>
            <dd>{repo.language || 'Plain Text / Other'}</dd>
          </div>
          <div>
            <dt className="text-slate-500 dark:text-slate-400">License</dt>
            <dd>{repo.license || 'No license'}</dd>
          </div>
          {updated && (
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Updated</dt>
              <dd>{updated}</dd>
            </div>
          )}
        </dl>

        {repo.topics.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {repo.topics.map((topic) => (
              <li
                key={topic}
                className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
              >
                {topic}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5">
          <p className="mb-1 text-sm text-slate-500 dark:text-slate-400">Clone URL</p>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 overflow-x-auto rounded-lg bg-slate-100 px-3 py-2 text-sm dark:bg-slate-800">
              {repo.clone_url}
            </code>
            <button
              type="button"
              onClick={copyCloneUrl}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <hr className="my-6 border-slate-200 dark:border-slate-800" />

        <h3 className="mb-3 text-lg font-semibold">README</h3>

        {readme.isLoading && (
          <div className="space-y-3" role="status" aria-busy="true">
            <span className="sr-only">Loading README…</span>
            <div className="h-5 w-1/2 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        )}

        {readme.error && (
          <p
            className={
              readme.error.status === 404
                ? 'rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-slate-700'
                : 'rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-700'
            }
          >
            {readme.error.message}
          </p>
        )}

        {readmeData && (
          <>
            {readmeData.truncated && (
              <p className="mb-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
                This README is very long, so only the beginning is shown. Open it on GitHub to read the rest.
              </p>
            )}
            <div className="prose prose-slate max-w-none break-words prose-img:max-w-full dark:prose-invert">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={markdownComponents}
                // Resolve relative links first, then let react-markdown's default
                // sanitizer block dangerous protocols such as javascript:.
                urlTransform={(url, key) =>
                  defaultUrlTransform(
                    resolveReadmeUrl(url, owner, name, key === 'src' ? 'image' : 'link')
                  )
                }
              >
                {readmeData.content}
              </ReactMarkdown>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}