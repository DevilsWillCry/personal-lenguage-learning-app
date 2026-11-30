import { useIsOffline } from "../api/connectivity";

export function OfflineBanner() {
  if (!useIsOffline()) return null;
  return (
    <div
      role="status"
      className="sticky top-0 z-50 bg-amber-100 px-4 py-2 text-center text-sm text-amber-900"
    >
      You're offline — changes won't be saved until you reconnect
    </div>
  );
}
