import { useSyncExternalStore } from 'react';
import { subscribe, getRateLimit } from '../services/rateLimitStore';

// React's built-in way to read a value that lives outside React.
// It re-renders the component whenever the store notifies its listeners.
export default function useRateLimit() {
  return useSyncExternalStore(subscribe, getRateLimit);
}