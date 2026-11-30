/**
 * Tiny change notifier. Repositories call `notifyDataChanged()` after every
 * write; `useQuery` subscribes and re-runs its query. Platform-agnostic.
 */
type Listener = () => void;

const listeners = new Set<Listener>();
let version = 0;

export function notifyDataChanged() {
  version += 1;
  listeners.forEach((l) => l());
}

export function subscribeDataChanged(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getDataVersion() {
  return version;
}
