import { useSyncExternalStore } from 'react';
import { subscribe, hasToken } from '../services/tokenStore';

// Returns true while the visitor has their own token set. It returns a boolean,
// not the token, so components can't accidentally render or log it.
export default function useOwnToken() {
  return useSyncExternalStore(subscribe, hasToken);
}