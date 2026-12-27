import { SaveLight } from "../design-system/pocket";
import { retryAll, useSyncSummary } from "../state/sync";

/** The save light in the header, for writes without their own status (list checks, Garden, settings). Hidden when all is saved. */
export function SyncIndicator() {
  const { pending, failed, offline } = useSyncSummary();
  if (failed && !offline) return <SaveLight pill state="error" onRetry={retryAll} />;
  if ((pending || failed) && offline) return <SaveLight pill state="offline" />;
  if (pending) return <SaveLight pill state="saving" />;
  return null;
}
