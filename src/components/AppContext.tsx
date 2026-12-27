import { createContext, useContext } from "react";

export interface AppCtx {
  today: Date;
  todayIdx: number;
  /** Open the day-detail sheet for a plan day index. */
  openDay: (i: number) => void;
  /** True while the day-detail sheet is open. */
  sheetOpen: boolean;
  /** The topic open in the athlete's tab (`fuel` in `#kayla/fuel`), or "". */
  topic: string;
}

export const AppContext = createContext<AppCtx>(null as unknown as AppCtx);
export const useApp = () => useContext(AppContext);
