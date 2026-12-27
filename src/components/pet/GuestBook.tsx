import { useEffect, useRef, useState } from "react";
import { PixelItem, PixelStrip, guestStill, guestStrip, tileStrip } from "../../design-system";
import { NEIGHBOR_LOOK } from "../../design-system/pixel/neighbors";
import { BookPage, Button, Dialog, IconButton, Meter, NewFriend, Pager, Pix, Sheet } from "../../design-system/pocket";
import { decorById, foodById } from "../../data/petCatalog";
import { FRIENDS, friendById, pairOf, talksOf, visitsFor, type Friend } from "../../data/petFriends";
import type { PetSound, Who } from "../../data/petSounds";
import type { PetState } from "../../lib/pet";
import { markFriend, newsOf, usePetSeen } from "../../state/seenPet";
import { play } from "../../state/sound";

const PAGE = 4;
const group = (g: Friend["group"]) => FRIENDS.filter((f) => f.group === g);
const cut = (title: string, all: Friend[]) => Array.from({ length: Math.ceil(all.length / PAGE) }, (_, i) => ({ title, all, friends: all.slice(i * PAGE, i * PAGE + PAGE) }));
const PAGES = [...cut("Neighbors", group("neighbor")), ...cut("From the road", group("road")), ...cut("Rare guests", group("rare"))];

/** Its own small voice; neighbors sound like the animal they are. */
export function voiceOf(id: string) {
  const look = NEIGHBOR_LOOK[id];
  const who: Who = { species: look?.species ?? "golden", stage: "adult" };
  play(look ? "voice" : (`f-${id}` as PetSound), { who });
}
const Face = ({ id, scale = 2 }: { id: string; scale?: number }) => (
  <span className="book-face">
    <PixelStrip strip={guestStill(id)} scale={scale} />
  </span>
);

/** The first time this phone sees somebody: a shape that fills with color, and its name. */
export function Meet({ id, onClose }: { id: string; onClose: () => void }) {
  const all = pairOf(id);
  const [f, other] = all;
  const what = (x: Friend) => (x.name === x.short ? "A rare guest" : x.name.replace(`${x.short} the `, "The "));
  const gone = () => {
    all.forEach((x) => markFriend(x.id));
    onClose();
  };
  return (
    <Dialog open onClose={gone} label={`Meet ${all.map((x) => x.name).join(" and ")}`} sticky>
      <NewFriend
        name={all.map((x) => x.short).join(" and ")}
        what={other ? `${what(f)} and ${what(other).replace(/^T/, "t")}` : what(f)}
        art={other ? <span className="book-pair">{all.map((x) => <Face key={x.id} id={x.id} />)}</span> : <Face id={f.id} scale={3} />}
        line={other ? talksOf(f.id).find(([[who]]) => who === f.id)!.map(([, text]) => text) : f.hello}
        action={
          <Button
            variant="primary"
            block
            onClick={() => {
              voiceOf(id);
              gone();
            }}
          >
            Say hello
          </Button>
        }
      />
    </Dialog>
  );
}

/**
 * The Guest Book: a page of the Pet tab. Everyone who may come by, four to a page. What a friend likes is never told,
 * only shown once you've seen it; its food you know as soon as you've met. A rare guest has a moment instead, and waits outside.
 */
export function GuestBook({ state, onBack, onSee }: { state: PetState; onBack: () => void; /** Shows a keepsake in the room. */ onSee?: (id: string) => void }) {
  const { guests } = state;
  const seen = usePetSeen();
  const news = newsOf(seen, state);
  const [at, setAt] = useState(() => Math.max(0, PAGES.findIndex((p) => p.friends.some((f) => news.has(f.id)))));
  const [card, setCard] = useState<string | null>(null);
  const [meet, setMeet] = useState<string | null>(null);
  useLeave(onBack);
  const page = PAGES[at];
  const metOf = (all: Friend[]) => all.filter((f) => guests.met.includes(f.id)).length;
  const open = (id: string) => {
    if (news.has(id) && !news.get(id)!.keepsake) return setMeet(id);
    voiceOf(id);
    markFriend(id, state.keepsakes.includes(id));
    setCard(id);
  };
  return (
    <div className="home__main leaf">
      <div className="shop__top">
        <IconButton label="Back to the room" onClick={onBack}>
          <Pix name="prev" />
        </IconButton>
        <h1>The Guest Book</h1>
        <span className="home-chip">
          {guests.met.length} of {FRIENDS.length}
        </span>
      </div>
      <div className="leaf__page">
        <Pager title={page.title} note={`${metOf(page.all)} of ${page.all.length} met`} at={at} count={PAGES.length} onGo={setAt} unit="page">
          <BookPage title={page.title} friends={page.friends.map((f) => ({ id: f.id, name: f.short, hint: f.hint, art: <Face id={f.id} />, met: guests.met.includes(f.id), visits: guests.count[f.id] ?? 0, here: guests.here.some((v) => v.friend === f.id), isNew: news.has(f.id) }))} onOpen={open} />
        </Pager>
        <p className="home-note leaf__foot">{page.title === "Rare guests" ? (state.yard.mine ? "They only come to the yard: some for a dish, the others only at their own moment." : "They only come to the yard.") : guests.met.length ? "Tap a friend to see what you know about it." : "Every friend has a food of its own. Put one on the plate in the room, and see who comes."}</p>
      </div>
      <FriendCard id={card} state={state} onClose={() => setCard(null)} onSee={onSee} />
      {meet && (
        <Meet
          id={meet}
          onClose={() => {
            setMeet(null);
            setCard(meet);
          }}
        />
      )}
    </div>
  );
}

function FriendCard({ id, state, onClose, onSee }: { id: string | null; state: PetState; onClose: () => void; onSee?: (id: string) => void }) {
  const { guests, room } = state;
  // Keeps its content while the sheet slides away.
  const last = useRef(id);
  if (id) last.current = id;
  const f = last.current ? friendById(last.current) : undefined;
  if (!f) return null;
  const n = guests.count[f.id] ?? 0;
  const used = guests.used[f.id] ?? [];
  const needs = visitsFor(f);
  const left = Math.max(0, needs - n);
  const mine = state.keepsakes.includes(f.id);
  const gift = decorById(f.keepsake)!;
  const placed = Object.values(room).includes(f.keepsake);
  return (
    <Sheet open={!!id} onClose={onClose} eyebrow={f.with ? `Comes with ${friendById(f.with)!.short}` : f.group === "rare" ? "A rare guest" : f.group === "road" ? "A friend from the road" : "A neighbor"} title={f.name} volume="loud">
      <div className="book-card">
        <div className="book-card__stage">
          <PixelStrip strip={guestStrip(f.id, "stand")} scale={3} />
        </div>
        <p className="book-card__says">“{f.hello}”</p>
        <ul className="book-card__likes" aria-label="What it likes">
          {f.when && (
            <li data-known data-wide>
              <span>
                <Pix name="star" />
              </span>
              <small>{f.when}</small>
            </li>
          )}
          {f.likes.map((l) => (
            <li key={l} data-known={used.includes(l) || undefined}>
              <span>{used.includes(l) ? <PixelStrip strip={tileStrip(l)} scale={2} /> : "?"}</span>
              <small>{used.includes(l) ? decorById(l)!.name : "Still a secret"}</small>
            </li>
          ))}
          {f.food && (
            <li data-known>
              <span>
                <PixelItem id={f.food} scale={2} />
              </span>
              <small>Comes for {foodById(f.food)!.name.toLowerCase()}</small>
            </li>
          )}
        </ul>
        {mine ? (
          <div className="book-card__gift">
            <PixelStrip strip={tileStrip(f.keepsake)} scale={2} />
            <p>
              <b>{gift.name}</b>
              <small>{placed ? "It's at home with you." : `${f.short} left this for you.`}</small>
            </p>
            {onSee && !placed && <Button onClick={() => onSee(f.keepsake)}>Put it up</Button>}
          </div>
        ) : (
          <div>
            <Meter label="Visits" value={(n / needs) * 100} color="var(--px-pink)" />
            <p className="home-note">
              {n === 1 ? "1 visit" : `${n} visits`} so far. {left === 1 ? "One more" : `${left} more`} and {f.short} leaves something to remember it by.
            </p>
          </div>
        )}
      </div>
    </Sheet>
  );
}

/** Tapping the Pet tab from a page of it goes back to the room, like leaving a shop. */
export function useLeave(onBack: () => void) {
  const back = useRef(onBack);
  back.current = onBack;
  useEffect(() => {
    const go = (e: MouseEvent) => (e.target as Element).closest?.('a[href="#pet"]') && back.current();
    document.addEventListener("click", go);
    return () => document.removeEventListener("click", go);
  }, []);
}
