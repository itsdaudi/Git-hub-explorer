import { describeError } from '../utils/errors';

/**
 * Friendly error panel.
 * @param {Error} error             an Error from api.js (has .status and .rateLimit)
 * @param {() => void} [onRetry]    if given, a "Try again" button shows for retryable errors
 * @param {boolean} [isRetrying]    true while a retry is in flight (disables the button)
 */
export default function ErrorMessage({ error, onRetry, isRetrying = false }) {
  const { title, hint, retryable } = describeError(error);

  return (
    // role="alert" makes screen readers announce it as soon as it appears.
    <div
      role="alert"
      className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
    >
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm">{hint}</p>

      {retryable && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          className="mt-3 rounded-lg border border-red-400 px-3 py-1.5 text-sm font-medium transition hover:bg-red-100 disabled:opacity-50 dark:border-red-800 dark:hover:bg-red-900"
        >
          {isRetrying ? 'Retrying…' : 'Try again'}
        </button>
      )}
    </div>
  );
}