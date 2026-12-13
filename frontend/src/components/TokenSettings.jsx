import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { fetchRateLimit } from '../services/api';
import { setToken, clearToken } from '../services/tokenStore';
import { setRateLimit } from '../services/rateLimitStore';
import useOwnToken from '../hooks/useOwnToken';
import { isValidToken } from '../utils/token';
import { describeError } from '../utils/errors';

// Fixed wording for the failures a visitor can act on; everything else falls
// back to the general error text.
function messageFor(err) {
  if (err.notSent) {
    return 'This connection is not secure, so your token was not sent. Use the https version of the site.';
  }
  if (err.status === 401) return 'GitHub rejected that token. It may be expired or revoked.';
  if (err.status === 400) return "That doesn't look like a valid GitHub token.";
  return describeError(err).title;
}

export default function TokenSettings() {
  const hasOwnToken = useOwnToken();
  const queryClient = useQueryClient();
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'ok' | 'error', text }

  // Retry anything that failed under the old token (for example a
  // "rate limit reached" panel that has no Try again button of its own).
  function retryFailedQueries() {
    queryClient.invalidateQueries({ predicate: (q) => q.state.status === 'error' });
  }

  async function handleSave(e) {
    e.preventDefault();
    const candidate = value.trim();

    if (!isValidToken(candidate)) {
      setMessage({
        type: 'error',
        text: "That doesn't look like a GitHub token. Fine-grained tokens start with github_pat_ and classic ones with ghp_.",
      });
      return;
    }

    setBusy(true);
    setMessage(null);
    try {
      // Test the token BEFORE saving it, using the free quota check.
      const res = await fetchRateLimit(candidate);
      if (!res.data?.using_own_token) {
        // The server answered, but our token wasn't the one used (for example the
        // browser refused to send it over an insecure connection).
        throw Object.assign(new Error('token not sent'), { notSent: true });
      }
      setToken(candidate);
      setRateLimit(res.rate_limit); // the badge switches to the new quota right away
      setValue(''); // clear the input so the token doesn't sit in the page
      retryFailedQueries();
      setMessage({
        type: 'ok',
        text: 'Token saved for this visit. It disappears when you refresh the page.',
      });
    } catch (err) {
      setMessage({ type: 'error', text: messageFor(err) });
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    clearToken();
    setValue('');
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetchRateLimit(); // free; shows the site's quota again
      setRateLimit(res.rate_limit);
    } catch {
      // The badge keeps its last value; the next normal request will refresh it.
    } finally {
      setBusy(false);
    }
    retryFailedQueries();
  }

  return (
    <details className="w-full min-w-0 max-w-xl break-words rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
      <summary className="cursor-pointer font-medium text-slate-700 dark:text-slate-200">
        Use your own GitHub token (optional)
        {hasOwnToken && (
          <span className="ml-2 font-normal text-emerald-700 dark:text-emerald-400">· in use</span>
        )}
      </summary>

      <div className="mt-3 space-y-3 text-slate-600 dark:text-slate-300">
        <p>
          The site shares one GitHub allowance (5,000 requests per hour) between all visitors.
          Your own token gives you a separate 5,000. It is optional.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Your token is sent to this site&rsquo;s server with each request, used only for that
            request, and never stored there.
          </li>
          <li>It is kept in this tab&rsquo;s memory only, so refreshing the page removes it.</li>
          <li>
            Create a <strong>fine-grained</strong> token with &ldquo;Public repositories
            (read-only)&rdquo; and no other permissions at{' '}
            <a
              href="https://github.com/settings/personal-access-tokens/new"
              target="_blank"
              rel="noopener noreferrer"
              className="break-all text-indigo-600 hover:underline dark:text-indigo-400"
            >
              github.com/settings/personal-access-tokens/new
            </a>
            .
          </li>
        </ul>

        {hasOwnToken ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-medium text-emerald-700 dark:text-emerald-400">
              Using your own token
            </span>
            <button
              type="button"
              onClick={handleRemove}
              disabled={busy}
              className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              {busy ? 'Removing…' : 'Remove token'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSave} className="flex flex-wrap gap-2">
            <label htmlFor="own-token" className="sr-only">
              GitHub personal access token
            </label>
            <input
              id="own-token"
              type="password" // hides the characters on screen
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="github_pat_…"
              className="min-w-[12rem] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={busy || !value.trim()}
              className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              {busy ? 'Checking…' : 'Save token'}
            </button>
          </form>
        )}

        {message && (
          <p
            role={message.type === 'error' ? 'alert' : 'status'}
            className={message.type === 'error' ? 'text-red-700 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}
          >
            {message.text}
          </p>
        )}
      </div>
    </details>
  );
}