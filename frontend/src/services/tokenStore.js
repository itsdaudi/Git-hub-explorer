// The visitor's own GitHub token, kept in MEMORY ONLY: a plain variable inside this
// module. Never localStorage, sessionStorage, cookies or the URL. A page refresh
// clears it. Never log it.
let token = null;
const listeners = new Set();

function notify() {
  listeners.forEach((listener) => listener());
}

export function getToken() {
  return token;
}

// The UI only ever needs to know WHETHER a token is set, never what it is.
export function hasToken() {
  return token !== null;
}

export function setToken(next) {
  token = next || null;
  notify();
}

export function clearToken() {
  setToken(null);
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener); // React calls this to unsubscribe
}