import { Suspense, lazy, useCallback, useEffect, useMemo, useState, type ComponentType } from "react";
import { Icon, IconButton, TabBar, type TabItem } from "./design-system";
import { AppContext } from "./components/AppContext";
import { DaySheet } from "./components/DaySheet";
import { FeedSheet } from "./components/FeedSheet";
import { SyncIndicator } from "./components/SyncIndicator";
import { UpdatesDialog } from "./components/UpdatesDialog";
import { Welcome } from "./components/Welcome";
import { DEMO, PLAYGROUND } from "./lib/mode";
import { TodayView } from "./views/TodayView";
import { WeekView } from "./views/WeekView";
import { CalendarView } from "./views/CalendarView";
import { PlanView } from "./views/PlanView";
import { KaylaView } from "./views/KaylaView";
import { JanView } from "./views/JanView";
import { GardenView } from "./views/GardenView";
import { PetView } from "./views/PetView";
import { PetFace, petBadge } from "./components/pet/PetTab";
import { usePet, usePetKeeper, type PetView as PetInfo } from "./state/pet";
import { useFeed } from "./state/feed";
import { useHatchCall } from "./state/hatchCall";
import { useToday } from "./state/useToday";
import { useTheme } from "./state/useTheme";
import { useWelcome } from "./state/welcome";
import { PLAN, clampIdx, dayIndexOf } from "./lib/plan";
import logo from "./assets/logo.png";

/** Left out of the real site: the condition is false there when it's built. */
const Playground = import.meta.env.DEV || import.meta.env.VITE_PLAYGROUND ? lazy(() => import("./components/pet/Playground")) : null;

/** The last tab belongs to the athlete: #kayla or #jan, depending on the account's plan. */
const athleteTab = (): TabItem => ({ id: PLAN.tab, label: PLAN.athlete, icon: <Icon.User /> });
const viewOf = (h: string): ComponentType | undefined => (h === PLAN.tab ? (PLAN.id === "napa27" ? JanView : KaylaView) : VIEWS[h]);
const TABS: TabItem[] = [
  { id: "today", label: "Today", icon: <Icon.Sun /> },
  { id: "week", label: "Week", icon: <Icon.Week /> },
  { id: "calendar", label: "Calendar", icon: <Icon.Calendar /> },
  { id: "plan", label: "Plan", icon: <Icon.Map /> },
  { id: "garden", label: "Garden", icon: <Icon.Flower /> },
];
/** The pet sits in the middle of the bar, with its live face. */
const petTab = (pet: PetInfo): TabItem => ({
  id: "pet",
  label: pet.world && !pet.world.pet.departedAt ? pet.world.pet.name : "Pet",
  icon: <PetFace view={pet} />,
  raised: true,
  badge: petBadge(pet),
});
const VIEWS: Record<string, ComponentType> = {
  today: TodayView,
  week: WeekView,
  calendar: CalendarView,
  pet: PetView,
  plan: PlanView,
  garden: GardenView,
};
/** Where a phone reminder about a comment points: the feed, over Today. */
const FEED_HASH = "#feed";
const routeOf = () => {
  const h = location.hash.slice(1);
  return viewOf(h) ? h : "today";
};

export default function App() {
  const today = useToday();
  const { theme, toggle } = useTheme();
  const [route, setRoute] = useState(routeOf);
  const [sheet, setSheet] = useState<number | null>(null);
  const [feedOpen, setFeedOpen] = useState(location.hash === FEED_HASH);
  const closeFeed = useCallback(() => setFeedOpen(false), []);
  const pet = usePet();
  usePetKeeper(pet);
  const { feed, news } = useFeed(pet);
  const sheetOpen = sheet !== null || feedOpen;
  const welcome = useWelcome(pet, route, sheetOpen);
  useHatchCall(pet, route, welcome.pending || sheetOpen);

  useEffect(() => {
    // Swapped for the page behind it, so reloading doesn't open the feed again.
    const tidy = () => location.hash === FEED_HASH && history.replaceState(null, "", "#today");
    const on = () => {
      setRoute(routeOf());
      setSheet(null);
      setFeedOpen(location.hash === FEED_HASH);
      tidy();
      window.scrollTo(0, 0);
    };
    tidy();
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  useEffect(() => {
    if (DEMO) return;
    const prev = document.title;
    document.title = PLAN.docTitle;
    return () => {
      document.title = prev;
    };
  }, []);

  const openDay = useCallback((i: number) => setSheet(clampIdx(i)), []);
  const ctx = useMemo(() => ({ today, todayIdx: dayIndexOf(today), openDay, sheetOpen }), [today, openDay, sheetOpen]);
  const View = viewOf(route) ?? TodayView;

  return (
    <AppContext.Provider value={ctx}>
      <header className="top">
        <div className="wrap top__in">
          <a className="brand" href="#today" aria-label={`${PLAN.title}, today`}>
            <img className="brand__mark" src={logo} alt="" width={40} height={40} />
            <span>
              <b>{PLAN.title}</b>
              <small>{PLAN.subtitle}</small>
            </span>
          </a>
          <TabBar items={[...TABS.slice(0, 3), petTab(pet), ...TABS.slice(3), athleteTab()]} current={route} />
          <SyncIndicator />
          <IconButton label="Activity" badge={news.length > 0 && !feedOpen} onClick={() => setFeedOpen(true)}>
            <Icon.Bell />
          </IconButton>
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
      <FeedSheet open={feedOpen} onClose={closeFeed} pet={pet} feed={feed} news={news} />
      {welcome.open && <Welcome pet={pet} />}
      {PLAYGROUND && Playground && (
        <Suspense>
          <Playground />
        </Suspense>
      )}
      {!DEMO && PLAN.devNotes && <UpdatesDialog route={route} hold={welcome.pending} />}
    </AppContext.Provider>
  );
}
