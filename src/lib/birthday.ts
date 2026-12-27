import { addDays, diffDays, iso, parseISO } from "./dates";
import type { Home, PetEvent } from "./pet";
import { homeDay } from "./homeTime";
import { seeded } from "./seeded";
import type { PetLook } from "../design-system/pixel/compose";

/**
 * Birthdays of the people in the home. Pure, and the same on both phones. The dates are typed in once and kept with the
 * home (event `birthday`, private to the two of you): only the day and the month, so nobody's age is anywhere. They never
 * belong in this code, in a test or in a text: this project is public.
 *
 * What's written down, besides the dates: the card (`wish`) and, once a year for each person, the gift (`claim bday:…`).
 */

/** From this many days before, the other person can write a card. */
export const SOON_DAYS = 3;
/** For this many days after, a party nobody saw yet still plays. */
export const LATE_DAYS = 3;
export const WISH_MAX = 120;
/** For the two of you, on top of the photo. */
export const BIRTHDAY_COINS = 100;
/** Friends at the party. */
export const PARTY_SIZE = 8;

export interface Card {
  /** The event that holds it: a changed card has another one. */
  id: string;
  by: string;
  text: string;
  day: string;
}
/** One birthday of one person. */
export interface Birthday {
  /** `2027:1a2b3c4d`: saved with the gift and the card, never change how it's built. */
  key: string;
  who: string;
  name: string;
  year: number;
  date: string;
  /** Days from today: 0 on the day, 2 when it's in two days, −1 the day after. */
  in: number;
  card?: Card;
}
export interface Birthdays {
  /** Everybody's day as `MM-DD`. */
  dates: Record<string, string>;
  /** Every birthday since the home started, up to the ones coming in a few days. Oldest first. */
  all: Birthday[];
  /** Whose day it is. */
  today: Birthday[];
  /** Coming in the next few days. */
  soon: Birthday[];
  /** With a party to watch: today, or just missed. */
  party: Birthday[];
}

const short = (id: string) => id.slice(0, 8);
const isDay = (md: string) => /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(md);
/** The day in a certain year. Somebody born on February 29 has their party on the 28th in other years. */
export function dayIn(year: number, md: string): string {
  const [m, d] = md.split("-").map(Number);
  return iso(new Date(year, m - 1, Math.min(d, new Date(year, m, 0).getDate())));
}
export const birthdayItem = (who: string, md: string) => `${short(who)}:${md}`;
export const wishItem = (b: Pick<Birthday, "key">, text: string) => `${b.key}|${text.trim().slice(0, WISH_MAX)}`;

export function birthdaysOf(home: Home, events: PetEvent[], today: string): Birthdays {
  const sorted = events.filter((e) => e.kind === "birthday" || e.kind === "wish").sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime() || (a.id < b.id ? -1 : 1));
  const dates: Record<string, string> = {};
  /** Since when a person's day has been known: a year nobody knew about it has no party to catch up on. */
  const known: Record<string, string> = {};
  const cards = new Map<string, Card[]>();
  sorted.forEach((e) => {
    if (e.kind === "wish") {
      const cut = e.item?.indexOf("|") ?? -1;
      if (cut < 0) return;
      const key = e.item!.slice(0, cut);
      const text = e.item!.slice(cut + 1).trim();
      // Nobody writes their own card, and an empty one takes it back.
      if (key.split(":")[1] === short(e.userId)) return;
      cards.set(key, [...(cards.get(key) ?? []), { id: e.id, by: e.userId, text, day: homeDay(home.tz, new Date(e.at).getTime()) }]);
      return;
    }
    const [who, md] = (e.item ?? "").split(":");
    const m = home.members.find((x) => short(x.id) === who);
    if (!m) return;
    if (!md) delete dates[m.id];
    else if (isDay(md)) {
      dates[m.id] = md;
      known[m.id] ??= e.day;
    }
  });
  /** The latest one written by midnight of the day. */
  const cardFor = (key: string, date: string) => {
    const last = (cards.get(key) ?? []).filter((c) => c.day <= date).pop();
    return last?.text ? last : undefined;
  };
  const now = parseISO(today);
  const last = addDays(now, SOON_DAYS);
  const all: Birthday[] = home.members
    .filter((m) => dates[m.id])
    .flatMap((m) => {
      const out: Birthday[] = [];
      for (let year = parseISO(home.startedOn).getFullYear(); year <= last.getFullYear(); year++) {
        const date = dayIn(year, dates[m.id]);
        if (date < home.startedOn || date > iso(last) || known[m.id] > iso(addDays(parseISO(date), LATE_DAYS))) continue;
        const key = `${year}:${short(m.id)}`;
        out.push({ key, who: m.id, name: m.name, year, date, in: diffDays(parseISO(date), now), card: cardFor(key, date) });
      }
      return out;
    })
    .sort((a, b) => (a.date === b.date ? (a.key < b.key ? -1 : 1) : a.date < b.date ? -1 : 1));
  return { dates, all, today: all.filter((b) => b.in === 0), soon: all.filter((b) => b.in > 0), party: all.filter((b) => b.in <= 0 && b.in >= -LATE_DAYS) };
}

/** Friends you've met come first; neighbors you haven't fill the room, without counting as met. */
export function partyGuests(b: Pick<Birthday, "key">, met: string[], neighbors: string[], first?: string): string[] {
  const mix = (ids: string[]) => [...ids].sort((x, y) => seeded(`party ${b.key} ${x}`) - seeded(`party ${b.key} ${y}`));
  return [...new Set([...(first ? [first] : []), ...mix(met), ...mix(neighbors.filter((id) => !met.includes(id)))])].slice(0, PARTY_SIZE);
}

/* ---------- the gift: a framed photo of the pet on that day ---------- */

export interface PartyPhoto {
  /** The piece for the wall (`bp-2027-1a2b3c4d`). */
  id: string;
  name: string;
  look: Pick<PetLook, "species" | "stage" | "radiant">;
}
/** Who's on it is written down with the gift, so the photo stays the same whatever happens to the pet. */
export const giftOf = (b: Pick<Birthday, "key">, look: PartyPhoto["look"]) => `bday:${b.key}:${look.species}.${look.stage}${look.radiant ? ".radiant" : ""}`;
/** What's collected once: the same for both phones, whoever is on their photo. */
export const giftKey = (item: string) => item.split(":").slice(0, 3).join(":");
export const photoId = (b: Pick<Birthday, "key">) => "bp-" + b.key.replace(":", "-");
export function photoOf(item: string, home: Home): PartyPhoto | undefined {
  const [, year, who, look] = item.split(":");
  const [species, stage, radiant] = (look ?? "").split(".");
  if (!year || !who || !species || !stage) return;
  const m = home.members.find((x) => short(x.id) === who);
  return { id: `bp-${year}-${who}`, name: m && m.name !== "You" ? `${m.name}, ${year}` : `Birthday ${year}`, look: { species, stage, radiant: !!radiant } as PartyPhoto["look"] };
}
/** Before this phone has seen the egg hatch, its photos show the egg. */
export const asEgg = (item: string) => `${giftKey(item)}:${item.split(":")[3]?.split(".")[0]}.egg`;
