import { useCallback, useEffect, useMemo, useState, type ComponentType } from "react";
import { Icon, IconButton, TabBar, type TabItem } from "./design-system";
import { AppContext } from "./components/AppContext";
import { DaySheet } from "./components/DaySheet";
import { SyncIndicator } from "./components/SyncIndicator";
import { UpdatesDialog } from "./components/UpdatesDialog";
import { DEMO } from "./lib/mode";
import { TodayView } from "./views/TodayView";
import { WeekView } from "./views/WeekView";
import { CalendarView } from "./views/CalendarView";
import { PlanView } from "./views/PlanView";
import { KaylaView } from "./views/KaylaView";
import { GardenView } from "./views/GardenView";
import { useToday } from "./state/useToday";
import { useTheme } from "./state/useTheme";
import { clampIdx, dayIndexOf } from "./lib/plan";
import logo from "./assets/logo.png";

const TABS: TabItem[] = [
  { id: "today", label: "Today", icon: <Icon.Sun /> },
  { id: "week", label: "Week", icon: <Icon.Week /> },
  { id: "calendar", label: "Calendar", icon: <Icon.Calendar /> },
  { id: "plan", label: "Plan", icon: <Icon.Map /> },
  { id: "garden", label: "Garden", icon: <Icon.Flower /> },
  { id: "kayla", label: "Kayla", icon: <Icon.User /> },
];
const VIEWS: Record<string, ComponentType> = {
  today: TodayView,
  week: WeekView,
  calendar: CalendarView,
  plan: PlanView,
  garden: GardenView,
  kayla: KaylaView,
};
const routeOf = () => {
  const h = location.hash.slice(1);
  return VIEWS[h] ? h : "today";
};

export default function App() {
  const today = useToday();
  const { theme, toggle } = useTheme();
  const [route, setRoute] = useState(routeOf);
  const [sheet, setSheet] = useState<number | null>(null);

  useEffect(() => {
    const on = () => {
      setRoute(routeOf());
      setSheet(null);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  const openDay = useCallback((i: number) => setSheet(clampIdx(i)), []);
  const ctx = useMemo(() => ({ today, todayIdx: dayIndexOf(today), openDay, sheetOpen: sheet !== null }), [today, openDay, sheet]);
  const View = VIEWS[route];

  return (
    <AppContext.Provider value={ctx}>
      <header className="top">
        <div className="wrap top__in">
          <a className="brand" href="#today">
            <img className="brand__mark" src={logo} alt="" width={40} height={40} />
            <span>
              <b>Road to SF</b>
              <small>4:45–5:00 · Jul 25, 2027</small>
            </span>
          </a>
          <TabBar items={TABS} current={route} />
          <SyncIndicator />
          <IconButton label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} onClick={toggle}>
            {theme === "dark" ? <Icon.Sun /> : <Icon.Moon />}
          </IconButton>
        </div>
      </header>
      <main className="wrap main">
        {/* key by date so "today" views reset at midnight */}
        <View key={route + ctx.todayIdx} />
      </main>
      <DaySheet index={sheet} onChange={openDay} onClose={() => setSheet(null)} />
      {!DEMO && <UpdatesDialog route={route} />}
    </AppContext.Provider>
  );
}
