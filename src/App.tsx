import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { IconButton, Pix, Segmented, ShellBar, TabBar, type TabItem } from "./design-system/pocket";
import { AppContext } from "./components/AppContext";
import { DaySheet } from "./components/DaySheet";
import { FirstTour } from "./components/FirstTour";
import { FeedSheet } from "./components/FeedSheet";
import { ShellSettings } from "./components/ShellSettings";
import { SyncIndicator } from "./components/SyncIndicator";
import { UpdatesDialog } from "./components/UpdatesDialog";
import { SHOW_UPDATES } from "./data/updates";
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
import { freshPage, useTour } from "./state/firstOpen";
import { useHatchCall } from "./state/hatchCall";
import { useProfile } from "./state/log";
import { useToday } from "./state/useToday";
import { useMedia } from "./state/useMedia";
import { useTheme } from "./state/useTheme";
import { useWelcome } from "./state/welcome";
import { PLAN, clampIdx, dayIndexOf } from "./lib/plan";
import logo from "./assets/logo.png";

/** Left out of the real site: the condition is false there when it's built. */
const Playground = import.meta.env.DEV || import.meta.env.VITE_PLAYGROUND ? lazy(() => import("./components/pet/Playground")) : null;

/** The last tab belongs to the athlete: #kayla or #jan, depending on the account's plan. */
const athleteTab = (): TabItem => ({ id: PLAN.tab, label: PLAN.athlete, icon: <Pix name="person" /> });
const viewOf = (h: string): ComponentType | undefined => (h === PLAN.tab ? (PLAN.id === "napa27" ? JanView : KaylaView) : VIEWS[h]);
/**
 * Five tabs. "Route" holds three pages (the road ahead: this week, the calendar, the whole plan), each still at its own address,
 * so every old link keeps working.
 */
const ROUTE_PAGES = [
  { id: "week", label: "Week" },
  { id: "calendar", label: "Calendar" },
  { id: "plan", label: "Plan" },
] as const;
type RoutePage = (typeof ROUTE_PAGES)[number]["id"];
const isRoutePage = (h: string): h is RoutePage => ROUTE_PAGES.some((p) => p.id === h);
/** The tab a page belongs to. */
const tabOf = (route: string) => (isRoutePage(route) ? "route" : route);
/** Tapping the tab you're on goes back to the top of the page. */
const toTop = () => window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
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
  const h = location.hash.slice(1).split("/")[0];
  return viewOf(h) ? h : "today";
};
/** Topics of the athlete's tab have addresses of their own: `#kayla/fuel`. */
const topicOf = () => (routeOf() === PLAN.tab ? (location.hash.split("/")[1] ?? "") : "");

export default function App() {
  const today = useToday();
  useTheme("shell");
  // A wide window has room for the tabs inside the header. A phone gets them at the bottom, by the thumb.
  const wide = useMedia("(min-width: 761px)");
  const [route, setRoute] = useState(routeOf);
  const page = useRef(route);
  const [topic, setTopic] = useState(topicOf);
  // The Route tab opens the page used last (Week when the app starts: the next seven days come first).
  const [routePage, setRoutePage] = useState<RoutePage>(() => (isRoutePage(route) ? route : "week"));
  const [settings, setSettings] = useState(false);
  const closeSettings = useCallback(() => setSettings(false), []);
  const [sheet, setSheet] = useState<number | null>(null);
  const [feedOpen, setFeedOpen] = useState(location.hash === FEED_HASH);
  const closeFeed = useCallback(() => setFeedOpen(false), []);
  const pet = usePet();
  usePetKeeper(pet);
  const { feed, news } = useFeed(pet);
  const sheetOpen = sheet !== null || feedOpen || settings || !!topic;
  const { welcomeSeen } = useProfile();
  const party = useHatchCall(pet, route, sheetOpen, welcomeSeen === false);
  const welcome = useWelcome(pet, route, sheetOpen || party);
  const tour = useTour(route, sheetOpen, party || welcome.pending);

  useEffect(() => {
    // Swapped for the page behind it, so reloading doesn't open the feed again.
    const tidy = () => location.hash === FEED_HASH && history.replaceState(null, "", "#today");
    const on = () => {
      const next = routeOf();
      setRoute(next);
      if (isRoutePage(next)) setRoutePage(next);
      setSheet(null);
      setSettings(false);
      setFeedOpen(location.hash === FEED_HASH);
      setTopic(topicOf());
      tidy();
      // A topic opens over its page, which stays where it was.
      if (next !== page.current) {
        window.scrollTo(0, 0);
        freshPage();
      }
      page.current = next;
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
  const ctx = useMemo(() => ({ today, todayIdx: dayIndexOf(today), openDay, sheetOpen, topic }), [today, openDay, sheetOpen, topic]);
  const View = viewOf(route) ?? TodayView;
  const tabs: TabItem[] = [
    { id: "today", label: "Today", icon: <Pix name="sun" /> },
    { id: "route", label: "Route", icon: <Pix name="signpost" />, href: `#${routePage}` },
    petTab(pet),
    { id: "garden", label: "Garden", icon: <Pix name="flower" /> },
    athleteTab(),
  ];
  const tabBar = <TabBar className="pk-scope" items={tabs} current={tabOf(route)} variant={wide ? "bar" : "row"} dock={!wide} onAgain={toTop} />;

  return (
    <AppContext.Provider value={ctx}>
      <ShellBar
        sticky
        className="pk-scope app-top"
        title={PLAN.title}
        mark={<img src={logo} alt="" width={32} height={32} />}
        href="#today"
        hrefLabel={`${PLAN.title}, today`}
        below={
          isRoutePage(route) && (
            <Segmented label="Pages of the Route tab" value={route} onChange={(p) => (location.hash = p)} options={ROUTE_PAGES.map((p) => ({ id: p.id, label: p.label }))} />
          )
        }
      >
        {wide && tabBar}
        <SyncIndicator />
        <IconButton label="Activity" badge={news.length > 0 && !feedOpen} onClick={() => setFeedOpen(true)}>
          <Pix name="bell" />
        </IconButton>
        <IconButton label="Your Pocket: color and screen" onClick={() => setSettings(true)}>
          <Pix name="pocket" />
        </IconButton>
      </ShellBar>
      {/* keyed by page, so each one arrives with the small fade */}
      <main className="wrap main pk-arrive pk-screen" key={route}>
        {/* key by date so "today" views reset at midnight */}
        <View key={route + ctx.todayIdx} />
      </main>
      {!wide && tabBar}
      <DaySheet index={sheet} onChange={openDay} onClose={() => setSheet(null)} />
      <FeedSheet open={feedOpen} onClose={closeFeed} pet={pet} feed={feed} news={news} />
      <ShellSettings open={settings} onClose={closeSettings} />
      {welcome.open && <Welcome pet={pet} />}
      {tour.open && !welcome.open && <FirstTour pet={pet} />}
      {PLAYGROUND && Playground && (
        <Suspense>
          <Playground />
        </Suspense>
      )}
      {SHOW_UPDATES && !DEMO && PLAN.devNotes && <UpdatesDialog route={route} hold={party || welcome.pending || tour.pending} />}
    </AppContext.Provider>
  );
}
