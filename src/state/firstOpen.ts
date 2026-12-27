import { TOUR_COVERS } from "../data/tour";
import { UPDATES } from "../data/updates";
import { DEMO } from "../lib/mode";
import { markUpdatesSeen } from "./seenUpdates";
import { createStore } from "./store";
import { useEffect, useState } from "react";

/**
 * What opens by itself, and when. In this order, and never two on one visit to a page:
 * the birthday party (on the Pet tab), the welcome guide, the tour of the new look, a new developer note.
 */

/* ---------- one at a time ---------- */
const spent = createStore(false);
/** Something was just closed: the next one waits for another page. */
export const spendPopup = () => spent.set(true);
/** You went to another page. */
export const freshPage = () => spent.set(false);
export const usePopupSpent = () => spent.use();

/** A beat after the app appears, so nothing pops up on a page that's still arriving. */
export function useSettled() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 700);
    return () => window.clearTimeout(t);
  }, []);
  return ready;
}

/* ---------- the tour ---------- */
/** Per device, like the notes. Kept as soon as it's decided whether this phone gets one. */
const KEY = "sfm27.tour.v1";
const keep = (v: "seen" | "new") => {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* storage blocked: it'll come up again next time, which is harmless */
  }
};
/** Was the app used on this phone before? Then it has left something here: what was seen, or a sign-in. The demo's own save doesn't count. */
function usedBefore() {
  return Object.keys(localStorage).some((k) => /^sfm27\.(?!demo|playground|tour)/.test(k) || /^sb-.+-auth-token/.test(k));
}
/** Asked once, when the app starts, before anything new is written. A phone that's new gets no tour and no old notes, only what comes from now on. */
function dueNow() {
  if (DEMO) return false;
  try {
    if (localStorage.getItem(KEY)) return false;
    if (usedBefore()) return true;
    keep("new");
    markUpdatesSeen(UPDATES.map((u) => u.id));
  } catch {
    /* storage blocked */
  }
  return false;
}
const due = createStore(dueNow());
const replay = createStore(false);
export const replayTour = () => replay.set(true);

export function closeTour() {
  replay.set(false);
  spendPopup();
  if (!due.get()) return;
  due.set(false);
  keep("seen");
  markUpdatesSeen(TOUR_COVERS);
}

/** `pending`: still to be shown, so a note waits its turn. */
export function useTour(route: string, sheetOpen: boolean, hold: boolean): { open: boolean; pending: boolean } {
  const replaying = replay.use();
  const waiting = due.use();
  const settled = useSettled();
  const used = usePopupSpent();
  return { open: replaying || (waiting && settled && !used && !hold && !sheetOpen && route !== "garden" && route !== "pet"), pending: replaying || waiting };
}
