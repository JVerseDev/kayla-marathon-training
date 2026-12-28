import { useMemo } from "react";
import { commentItem, feedOf, newsFor, type Feed, type FeedEntry } from "../lib/feed";
import { myDay } from "../lib/pet";
import { clock, myId, petDo, worldOf, type PetView } from "./pet";
import { petStore } from "./petStore";
import { isNews, useSeenFeed } from "./seenFeed";
import { iso } from "../lib/dates";

/** The shared feed (rules in lib/feed.ts), and what's new in it on this phone. Null until there's a pet to share. */
export function useFeed({ data, world, state, today }: PetView): { feed: Feed | null; news: string[] } {
  const seen = useSeenFeed();
  const me = myId();
  const feed = useMemo(() => (world && state && me ? feedOf(world, state, data.pets, me, today, true) : null), [data, world, state, me, today]);
  const news = useMemo(() => (feed && me ? newsFor(feed, me, today).filter((x) => isNews(seen, x)).map((x) => x.id) : []), [feed, me, seen, today]);
  return { feed, news };
}

/** Once per entry, and never for yourself. The day's first one also cheers up the pet, like the button on the Pet tab. */
export function highFive(e: FeedEntry) {
  const me = myId();
  if (!me || e.who === me || e.fives.includes(me)) return;
  petDo("highfive", e.id);
  const world = worldOf(petStore.get());
  if (e.who && world && myDay(world, me, iso(clock())).cheer) petDo("cheer", e.who);
}
export function addComment(e: FeedEntry, text: string) {
  if (text.trim()) petDo("comment", commentItem(e.id, text));
}
export const removeComment = (id: string) => petDo("uncomment", id);
