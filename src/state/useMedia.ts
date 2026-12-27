import { useSyncExternalStore } from "react";

/** Does this media query match right now? Follows the window as it changes. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (f) => {
      const mq = matchMedia(query);
      mq.addEventListener("change", f);
      return () => mq.removeEventListener("change", f);
    },
    () => matchMedia(query).matches,
  );
}
