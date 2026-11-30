import { useSyncExternalStore } from "react";

// Offline when the browser says so (online/offline events) or when a fetch failed at the network level.
let browserOffline = typeof navigator !== "undefined" && navigator.onLine === false;
let networkFailed = false;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export function reportNetworkFailure() {
  if (networkFailed) return;
  networkFailed = true;
  emit();
}

export function reportNetworkSuccess() {
  // A completed request proves we are online, whatever the browser flag says.
  if (!networkFailed && !browserOffline) return;
  networkFailed = false;
  browserOffline = false;
  emit();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onOffline = () => {
    browserOffline = true;
    emit();
  };
  const onOnline = () => {
    browserOffline = false;
    networkFailed = false;
    emit();
  };
  window.addEventListener("offline", onOffline);
  window.addEventListener("online", onOnline);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("offline", onOffline);
    window.removeEventListener("online", onOnline);
  };
}

const snapshot = () => browserOffline || networkFailed;

export function useIsOffline(): boolean {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
