import { Spinner } from "../design-system";
import { retryAll, useSyncSummary } from "../state/sync";

/** Header pill for writes without an inline status (list checks, Garden, theme). Hidden when all is saved. */
export function SyncIndicator() {
  const { pending, failed, offline } = useSyncSummary();
  if (failed && !offline)
    return (
      <button type="button" className="sync sync--error" onClick={retryAll} title="Some changes didn't save. Tap to try again.">
        <span className="sync__dot" aria-hidden="true" />
        <span>
          Not saved<span className="sync__long"> · Retry</span>
        </span>
      </button>
    );
  if ((pending || failed) && offline)
    return (
      <span className="sync sync--warn" role="status" title="You're offline. Changes will save when you reconnect.">
        <span className="sync__dot" aria-hidden="true" />
        Offline
      </span>
    );
  if (pending)
    return (
      <span className="sync" role="status" aria-label="Saving changes">
        <Spinner size={14} />
        <span className="sync__long">Saving…</span>
      </span>
    );
  return null;
}
