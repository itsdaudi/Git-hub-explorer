import { useQuery } from '@tanstack/react-query';
import { fetchSuggestions } from '../services/api';
import useDebouncedValue from './useDebouncedValue';

const MIN_CHARS = 3;
const PARTIAL_RE = /^[A-Za-z0-9-]+$/; // what the backend will accept

/**
 * Suggestions for a half-typed username.
 * @param {string} text      what the user has typed so far
 * @param {boolean} enabled  false when the dropdown shouldn't be active (e.g. after a search)
 */
export default function useUserSuggestions(text, enabled) {
  const typed = text.trim();
  const debounced = useDebouncedValue(typed, 300);

  // Ask only when: enabled, long enough NOW, and the settled text is valid.
  const usable =
    enabled &&
    typed.length >= MIN_CHARS &&
    debounced.length >= MIN_CHARS &&
    debounced.length <= 39 &&
    PARTIAL_RE.test(debounced);

  const query = useQuery({
    queryKey: ['suggest', debounced.toLowerCase()], // same prefix = cached, no new request
    queryFn: () => fetchSuggestions(debounced),
    enabled: usable,
    retry: false, // suggestions are optional: never retry, never show an error
    staleTime: 10 * 60 * 1000,
  });

  const suggestions = usable ? (query.data?.data?.users ?? []) : [];
  return { suggestions };
}