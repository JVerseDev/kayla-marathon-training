import { useEffect, useMemo, useRef, useState } from "react";
import { PixelItem, PixelStrip, STICKER_ART, stickerStill, type PetLook } from "../../design-system";
import { Button, IconButton, Meter, Pager, Pix, PriceTag, QuestCard, RewardBurst, Sheet, StickerPage, type StickerProps } from "../../design-system/pocket";
import { PAGES, QUEST_ALL_COINS, QUEST_COINS, TIER_NAME, howTo, metalOf, tierCoins } from "../../data/petGoals";
import type { Who } from "../../data/petSounds";
import { fmtShort, parseISO } from "../../lib/dates";
import { STAGES, type PetRow, type PetState, type World } from "../../lib/pet";
import { basket, questsFor, stickerBook, stickerPet, type QuestPlace, type StickerPet, type StickerState } from "../../lib/petGoals";
import { mondayOf } from "../../lib/petRoad";
import { petDo } from "../../state/pet";
import { markStickers, shownStickers, usePetSeen } from "../../state/seenPet";
import { play } from "../../state/sound";
import { useLeave } from "./GuestBook";

export interface StickerBookProps {
  world: World;
  state: PetState;
  /** Everyone who ever lived here, newest first: a sticker keeps the pet it was earned with. */
  pets: PetRow[];
  today: string;
  who: Who;
  onBack: () => void;
  /** Off to where a quest is done. Leave a place out and its quest can't be tapped. */
  onGo: (place: QuestPlace) => void;
  places: QuestPlace[];
}
const claimOf = (s: StickerState, step: number) => `sticker:${s.sticker.id}:${step}`;
/** Collected so far, unlike `tier`, which also counts what's still lying loose. */
const stuckOn = (s: StickerState) => s.sticker.at.filter((_, i) => i < s.tier && !s.waiting.includes(i)).length;
const lookOf = ({ species, stage, radiant }: Pick<StickerPet, "species" | "stage" | "radiant">): PetLook => ({ species, stage, radiant });

/** The Sticker Book: a page of the Pet tab. The week's three quests, and the stickers you have and could have. */
export function StickerBook({ world, state, pets, today, who, onBack, onGo, places }: StickerBookProps) {
  const egg = state.stage === "egg";
  const book = useMemo(() => stickerBook(world, state, today), [world, state, today]);
  const pages = useMemo(() => PAGES.map((p) => ({ ...p, list: book.filter((s) => s.sticker.page === p.id) })).filter((p) => p.list.length), [book]);
  useLeave(onBack);

  /* what's new: stuck on by the other person, or by the wallet, since this phone last showed that page */
  const seen = usePetSeen();
  const mine = useRef(new Set<string>());
  const all = book.flatMap((s) => s.sticker.at.map((_, i) => `${s.sticker.id}:${i}`).filter((k) => state.claimed.has("sticker:" + k)));
  const [before] = useState(() => shownStickers(seen) ?? new Set(all));
  const isNew = (s: StickerState) => {
    const top = `${s.sticker.id}:${stuckOn(s) - 1}`;
    return stuckOn(s) > 0 && !before.has(top) && !mine.current.has(top);
  };
  const loose = (s: StickerState) => !egg && s.waiting.length > 0;

  const [at, setAt] = useState(() => Math.max(0, [loose, isNew].map((test) => pages.findIndex((p) => p.list.some(test))).find((i) => i >= 0) ?? 0));
  const page = pages[Math.min(at, pages.length - 1)];
  const shown = page.list.flatMap((s) => all.filter((k) => k.startsWith(s.sticker.id + ":"))).join(" ");
  const first = useRef(shownStickers(seen) === undefined);
  useEffect(() => {
    markStickers(first.current ? all : shown.split(" ").filter(Boolean));
    first.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  const [landed, setLanded] = useState({ id: "", n: 0, coins: 0 });
  const [card, setCard] = useState<string | null>(null);
  const open = (id: string) => {
    const s = book.find((x) => x.sticker.id === id)!;
    if (!loose(s)) return setCard(id);
    s.waiting.forEach((i) => {
      mine.current.add(`${id}:${i}`);
      petDo("claim", claimOf(s, i));
    });
    play("peel", { who });
    setLanded((l) => ({ id, n: l.n + 1, coins: s.waiting.reduce((t, i) => t + tierCoins(s.sticker, i), 0) }));
  };
  const pictureOf = (s: StickerState, steps: number) => {
    const pet = stickerPet(world, pets, claimOf(s, steps - 1));
    return stickerStill(s.sticker.id, pet ? lookOf(pet) : { species: world.pet.species, stage: state.stage, radiant: state.radiant }, metalOf(s.sticker, steps));
  };
  const tile = (s: StickerState): Omit<StickerProps, "tilt" | "onOpen"> & { id: string } => {
    const { sticker } = s;
    const steps = stuckOn(s);
    const now = { id: sticker.id, name: sticker.name };
    if (loose(s)) return { ...now, state: "loose", art: <PixelStrip strip={pictureOf(s, s.tier)} scale={2} /> };
    if (steps)
      return {
        ...now,
        state: "on",
        art: <PixelStrip strip={pictureOf(s, steps)} scale={2} />,
        isNew: isNew(s),
        landing: landed.id === sticker.id ? landed.n : undefined,
        reward: `+${landed.coins}`,
      };
    if (sticker.page === "secret") return { ...now, state: "secret", art: null };
    return { ...now, state: "empty", art: <PixelItem id={STICKER_ART[sticker.id].thing} scale={2} />, note: s.waiting.length ? "Ready when it hatches" : howTo(sticker, sticker.at[0]) };
  };
  const have = book.filter((s) => stuckOn(s) > 0).length;
  const next = pages.findIndex((p, i) => i !== at && p.list.some(loose));

  return (
    <div className="home__main leaf">
      <div className="shop__top">
        <IconButton label="Back to the room" onClick={onBack}>
          <Pix name="prev" />
        </IconButton>
        <h1>Sticker Book</h1>
        <span className="home-chip">
          {have} of {book.length}
        </span>
      </div>
      <div className="leaf__page stickers">
        <Quests world={world} state={state} today={today} who={who} onGo={onGo} places={places} />
        <Pager title={page.name} note={`${page.list.filter((s) => stuckOn(s) > 0).length} of ${page.list.length}`} at={at} count={pages.length} onGo={setAt} unit="page">
          <StickerPage title={page.name} stickers={page.list.map(tile)} onOpen={open} />
        </Pager>
        <div className="leaf__foot">
          {next >= 0 ? (
            <Button onClick={() => setAt(next)}>More to stick on: {pages[next].name}</Button>
          ) : (
            <p className="home-note">{egg ? "Everything you do already counts. You can stick them on once the egg has hatched." : page.id === "secret" ? "Nobody tells you what these are for. You'll know when it happens." : "Tap a sticker to see how it's earned."}</p>
          )}
        </div>
      </div>
      <Card egg={egg} s={book.find((s) => s.sticker.id === card)} open={!!card} onClose={() => setCard(null)} pictureOf={pictureOf} petOf={(s, i) => stickerPet(world, pets, claimOf(s, i))} />
    </div>
  );
}

/** Three things to do together, new every Monday. Says how far you both are, never who did how much. */
function Quests({ world, state, today, who, onGo, places }: Pick<StickerBookProps, "world" | "state" | "today" | "who" | "onGo" | "places">) {
  const egg = state.stage === "egg";
  const monday = mondayOf(today);
  const quests = questsFor(world, monday, today);
  const [got, setGot] = useState({ id: "", n: 0, coins: 0 });
  if (!quests.length) return null;
  const collect = (id: string, items: string[], coins: number) => () => {
    items.forEach((i) => petDo("claim", i));
    play("quest", { who });
    setGot((g) => ({ id, n: g.n + 1, coins }));
  };
  const has = (id: string) => state.claimed.has("quest:" + id);
  const burst = (id: string) => got.id === id && <RewardBurst take={got.n} text={`+${got.coins}`} />;
  const taken = (id: string) => (
    <span className="stickers__got">
      <Pix name="check" label="Collected" />
      {burst(id)}
    </span>
  );
  const button = (id: string, what: string, items: string[], coins: number) => (
    <Button size="sm" variant="coin" icon={<PixelItem id="coin" scale={1} />} aria-label={`Collect ${coins} coins: ${what}`} onClick={collect(id, items, coins)}>
      +{coins}
    </Button>
  );
  const done = quests.filter((q) => q.done).length;
  const every = `${monday}:all`;
  // Earned in a week before this one and never collected.
  const old = basket(world, state, today).filter((r) => r.item.startsWith("quest:") && !r.item.startsWith("quest:" + monday));
  const oldCoins = old.reduce((t, r) => t + r.coins, 0);
  return (
    <section className="stickers__week" aria-labelledby="quests">
      <header>
        <h2 id="quests">This week{world.home.members.length > 1 ? ", together" : ""}</h2>
        <small>New ones on Monday</small>
      </header>
      {quests.map((q) => (
        <QuestCard
          key={q.id}
          icon={<PixelItem id={egg && q.go === "feed" ? "kibble" : q.icon} scale={2} />}
          title={q.label}
          step={q.have}
          of={q.need}
          reward={<PriceTag price={QUEST_COINS} />}
          action={has(q.id) ? taken(q.id) : egg ? undefined : button(q.id, q.label, ["quest:" + q.id], QUEST_COINS)}
          onOpen={q.go && places.includes(q.go) ? () => onGo(q.go!) : undefined}
        />
      ))}
      <p className="stickers__all" data-done={done === quests.length || undefined}>
        <PixelItem id="chest" scale={1} />
        <span>
          All three <b>{done} of {quests.length}</b>
        </span>
        {has(every) ? taken(every) : done === quests.length && !egg ? button(every, "all three", ["quest:" + every], QUEST_ALL_COINS) : <PriceTag price={QUEST_ALL_COINS} />}
      </p>
      {(old.length > 0 || got.id === "old") && (
        <p className="stickers__all" data-done>
          <PixelItem id="gift" scale={1} />
          <span>From earlier weeks</span>
          {old.length ? button("old", "from earlier weeks", old.map((r) => r.item), oldCoins) : taken("old")}
        </p>
      )}
    </section>
  );
}

/** Everything about one sticker: each step with its own picture, so it shows the pet growing up. */
function Card({ s: now, egg, open, onClose, pictureOf, petOf }: { s?: StickerState; egg: boolean; open: boolean; onClose: () => void; pictureOf: (s: StickerState, steps: number) => ReturnType<typeof stickerStill>; petOf: (s: StickerState, step: number) => StickerPet | undefined }) {
  // Keeps its content while the sheet slides away.
  const last = useRef(now);
  if (now) last.current = now;
  const s = last.current;
  if (!s) return null;
  const { sticker, value, next } = s;
  const steps = stuckOn(s);
  return (
    <Sheet open={open} onClose={onClose} eyebrow={PAGES.find((p) => p.id === sticker.page)!.name} title={sticker.name} volume="loud">
      <div className="sticker-card">
        <div className="sticker-card__stage">{steps ? <PixelStrip strip={pictureOf(s, steps)} scale={4} /> : <PixelItem id={STICKER_ART[sticker.id].thing} scale={5} className="is-shape" />}</div>
        <ol>
          {sticker.at.map((n, i) => {
            const pet = i < steps ? petOf(s, i) : undefined;
            return (
              <li key={n} data-on={i < steps || undefined}>
                <span className="sticker-card__step">{i < steps ? <PixelStrip strip={pictureOf(s, i + 1)} scale={1} /> : <i />}</span>
                <span>
                  <b>{howTo(sticker, n)}</b>
                  <small>{pet ? `${fmtShort(parseISO(pet.day))} · ${pet.stage === "baby" ? "still a baby" : `as ${pet.stage === "adult" ? "an" : "a"} ${STAGES.find((x) => x.id === pet.stage)!.label.toLowerCase()}`}` : egg && value >= n ? "Ready when it hatches" : sticker.at.length > 1 ? TIER_NAME[metalOf(sticker, i + 1) - 1] : "Not yet"}</small>
                </span>
                {i >= steps && <PriceTag price={tierCoins(sticker, i)} />}
              </li>
            );
          })}
        </ol>
        {next !== undefined && next > 1 && (
          <div className="sticker-card__far">
            <Meter size="sm" label="So far" value={(value / next) * 100} color="var(--pk-shell)" />
            <p className="home-note">
              {Math.floor(value).toLocaleString()} of {next.toLocaleString()} so far
            </p>
          </div>
        )}
      </div>
    </Sheet>
  );
}
