import { useCallback, useEffect, useState } from 'react';
import { HISTORY_KEY, addToHistory, parseHistory } from '../utils/history';

// localStorage can throw (private browsing, blocked cookies, full disk),
// so every access is wrapped. If it fails, history just works in memory.
function readStorage() {
  try {
    return parseHistory(window.localStorage.getItem(HISTORY_KEY));
  } catch {
    return [];
  }
}

export default function useSearchHistory() {
  // Passing the function itself (not calling it) means React reads storage only once.
  const [history, setHistory] = useState(readStorage);

  // Save whenever the list changes.
  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Storage unavailable: ignore; the list still works until the page closes.
    }
  }, [history]);

  const add = useCallback((username) => {
    setHistory((prev) => addToHistory(prev, username));
  }, []);

  const clear = useCallback(() => setHistory([]), []);

  return { history, add, clear };
}