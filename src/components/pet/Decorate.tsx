import { useEffect, useRef, type CSSProperties } from "react";
import { PixelItem, PixelStrip, isDrawn, partyPhotoId, tileStrip, vaseId, type HomeLayout } from "../../design-system";
import { fmtShort, parseISO } from "../../lib/dates";
import { BuyButton, Button, ItemTile, Pix, SpotMarker, type RoomPieces, type RoomSize } from "../../design-system/pocket";
import { DECOR, PLACE_LABEL, VASE, placesIn, sceneOf, THEMES, decorById, isFree, isPartyPhoto, partyPhoto, groupOf, keepsPlace, spotOf, themeById, themePieces, type Decor, type DecorGroup, type Place, type RoomPlaces, type SceneId } from "../../data/petCatalog";
import { ribbonThing } from "../../data/petRibbons";
import type { PetState } from "../../lib/pet";
import { forSale, goodOf, missingFor } from "../../lib/shop";
import { buyThing, petDo, tradeFor } from "../../state/pet";
import { play } from "../../state/sound";
import type { Who } from "../../data/petSounds";
import { PieceArt } from "./GoodArt";

/** Arranging the room: the place that's picked, and what is being tried there (or as a whole theme) before it's chosen. */
export interface Decorating {
  place?: Place;
  trying?: string;
  theme?: string;
  /** Looking through photos, keepsakes or finds. */
  group?: DecorGroup;
  /** Choosing which week's flowers stand in the vase. */
  vase?: boolean;
}
const GROUP_NAME: Record<DecorGroup, string> = { photos: "Photos", keepsakes: "Keepsakes", finds: "Finds", trophies: "Trophies" };

/** A piece without a drawing is never offered. */
const drawn = (d: Decor) => isDrawn(d.id);
const owns = (state: PetState, d: Decor) => isFree(d) || state.owned.has(d.id);
/** What was made for outside stays outside. */
const fits = (d: Decor, place: Place) => !d.outdoor || sceneOf(place) === "yard";
const placeOfTheme = (d: Decor): Place => d.spot as Place;

/** Where a piece goes when you don't say: where it is already, else a free place on the screen you're on, else the first there. */
export function placeFor(room: RoomPlaces, d: Decor, on: SceneId = "room", yard = false): Place {
  const scenes: SceneId[] = d.outdoor ? ["yard"] : !yard ? ["room"] : on === "yard" ? ["yard", "room"] : ["room", "yard"];
  const places = scenes.flatMap((s) => placesIn(s).filter((p) => spotOf(p) === d.spot));
  return places.find((p) => room[p] === d.id) ?? places.find((p) => !room[p]) ?? places[0];
}
/** Puts a whole theme in the room. */
export const layTheme = (id: string) => themePieces(id).filter(drawn).forEach((p) => petDo("place", `${placeOfTheme(p)}:${p.id}`));

/** The room as it would look with what's being tried. Nothing is saved. */
export function previewOf(room: RoomPlaces, d: Decorating | null): RoomPieces {
  const out: RoomPlaces = { ...room };
  const put = (place: Place, id: string) => {
    (Object.keys(out) as Place[]).forEach((p) => out[p] === id && delete out[p]);
    out[place] = id;
  };
  if (d?.theme) themePieces(d.theme).filter(drawn).forEach((p) => put(placeOfTheme(p), p.id));
  if (d?.place && d.trying) put(d.place, d.trying);
  return out;
}

/** The picture of a piece as it really looks: the vase with the flowers of its week, a birthday photo with who's on it. */
export function pictureOf(id: string, { vase, photos }: Pick<PetState, "vase" | "photos">): string {
  if (id === VASE && vase) return vaseId(vase.kinds, vase.gold);
  const photo = isPartyPhoto(id) && photos.find((p) => p.id === id);
  return photo ? partyPhotoId(id, photo.look) : id;
}
export const asTheyLook = (pieces: RoomPieces, state: Pick<PetState, "vase" | "photos">) => Object.fromEntries(Object.entries(pieces).map(([p, id]) => [p, pictureOf(id, state)])) as RoomPieces;

/**
 * Where each place shows itself while arranging, in art pixels. Wallpaper and floor are two samples in the top corners,
 * where the tray never covers them; the lights hang between them. `up`: how far the room slid up for the tray.
 */
function boxOf(l: HomeLayout, place: Place, up: number) {
  if (place === "wallpaper") return { x: 4, y: up + 4, w: 22, h: 22 };
  if (place === "floor") return { x: l.w - 26, y: up + 4, w: 22, h: 22 };
  if (place === "lights") return { x: l.w / 2 - 30, y: up + 4, w: 60, h: 22 };
  const b = l.places[place]!;
  // Shelf places touch, so three fit side by side at full size.
  return place.startsWith("shelf") ? { x: b.x - 2, y: b.y - 2, w: b.w + 4, h: b.h + 4 } : b;
}

/** Every place in the room as a button. They blink until one is picked. */
export function DecorMarkers({ room, l, pieces, picked, covered = 0, onPick }: { room: RoomSize; /** How much the tray covers, in screen pixels. */ covered?: number; l: HomeLayout; /** The room as shown, for the two samples. */ pieces: RoomPieces; picked?: Place; onPick: (p: Place) => void }) {
  const s = room.scale;
  return (
    <>
      {placesIn(l.scene).map((place) => {
        const b = boxOf(l, place, covered / s);
        const style: CSSProperties = { position: "absolute", left: Math.round(b.x * s), top: Math.round(b.y * s), width: Math.round(b.w * s), height: Math.round(b.h * s) };
        return (
          <SpotMarker key={place} size="fit" label={PLACE_LABEL[place]} picked={picked === place} blink={!picked} onPick={() => onPick(place)} style={style}>
            {place === "wallpaper" || place === "floor" ? <PixelStrip strip={tileStrip(pieces[place] ?? (place === "floor" ? "fl-home" : "wp-home"))} scale={1} /> : <i />}
          </SpotMarker>
        );
      })}
    </>
  );
}

/**
 * The tray under the room while arranging. With no place picked: the themes. With one: what you own for it, then what
 * you could buy. Owned pieces go straight in; anything else is tried in the room first, and the price is always shown.
 */
export function DecorTray({ state, today, decor, onChange, onPlaced, onDone, who, scene = "room" }: { /** The screen you're on. */ scene?: SceneId; state: PetState; today: string; decor: Decorating; onChange: (d: Decorating) => void; onPlaced: (place: Place) => void; onDone: () => void; who: Who }) {
  // The same things at the same prices as in the shop.
  const good = (id: string) => goodOf(id, state, today, who.species);
  const priceOf = (id: string) => good(id)?.price ?? 0;
  const short = (id: string) => missingFor(good(id)!, state) > 0;
  const { place, trying, theme, group, vase } = decor;
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    row.current?.scrollTo({ left: 0 });
    row.current?.querySelector(".pk-item--on")?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [place, group, vase]);
  // What's being tried stays in view.
  useEffect(() => {
    row.current?.querySelector(".pk-item--trying")?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [trying, theme]);

  const set = (p: Place, id: string) => {
    petDo("place", `${p}:${id}`);
    if (id) onPlaced(p);
    play(id ? "wear" : "takeOff", { who });
  };
  const putOnTheme = (id: string) => {
    layTheme(id);
    onPlaced("corner");
    play("wear", { who });
    onChange({});
  };

  const tried = place && trying ? decorById(trying) : undefined;
  const pickedTheme = theme ? themeById(theme) : undefined;
  const buying = tried ?? pickedTheme;
  const deal = buying && good(buying.id);
  const missing = deal ? missingFor(deal, state) : 0;
  const ownsTheme = !!pickedTheme && state.owned.has(pickedTheme.id);

  // What friends left and walks brought home: behind one tile each, so the tray stays short.
  const small = place ? [...state.photos.map((p) => partyPhoto(p.id, p.name)).reverse(), ...DECOR].filter((d) => d.spot === spotOf(place) && groupOf(d.id) && owns(state, d)) : [];
  const groups = [...new Set(small.map((d) => groupOf(d.id)!))].map((id) => ({ id, all: small.filter((d) => groupOf(d.id) === id) }));
  const pieces = group
    ? small.filter((d) => groupOf(d.id) === group)
    : place
    ? DECOR.filter((d) => d.spot === spotOf(place) && drawn(d) && fits(d, place) && !groupOf(d.id) && (owns(state, d) || forSale(d.id, today))).sort(
        (a, b) => Number(owns(state, b)) - Number(owns(state, a)) || Number(!!b.price) - Number(!!a.price) || priceOf(a.id) - priceOf(b.id),
      )
    : scene === "yard"
      ? DECOR.filter((d) => d.outdoor && drawn(d)).sort((a, b) => Number(owns(state, b)) - Number(owns(state, a)) || priceOf(a.id) - priceOf(b.id))
      : [];

  const buy = () => {
    if (!buying || !deal) return;
    if (deal.currency === "ribbon") tradeFor(deal.id);
    else buyThing(deal.id, deal.price);
    play("buy", { who });
    if (tried) {
      petDo("place", `${place}:${tried.id}`);
      onPlaced(place!);
      onChange({ place });
    } else putOnTheme(buying.id);
  };
  const label = vase ? "The vase" : group ? GROUP_NAME[group] : place ? PLACE_LABEL[place] : pickedTheme ? "Theme" : scene === "yard" ? "The yard" : "Decorate";
  const title = vase ? "From which week?" : buying && !ownsTheme ? (missing ? `${missing.toLocaleString()} more ${deal!.currency === "coin" ? "coins" : missing === 1 ? "ribbon" : "ribbons"}` : buying.name) : pickedTheme ? pickedTheme.name : place ? "Pick one, or try one" : "Tap a blinking place";

  const secrets = place ? DECOR.filter((d) => d.spot === spotOf(place) && drawn(d) && d.id !== VASE && d.earn && !groupOf(d.id) && !d.theme && !ribbonThing(d.id) && !owns(state, d)).length : 0;
  return (
    <section className="home-tray pk-screen" data-pk-volume="loud" aria-label={scene === "yard" ? "Decorate the yard" : "Decorate the room"}>
      <header className="home-tray__head">
        <div>
          <span className="pk-label">{label}</span>
          <h2 aria-live="polite">{title}</h2>
        </div>
        {buying && !ownsTheme ? (
          <BuyButton size="sm" price={deal!.price} currency={deal!.currency} full={deal!.full} missing={missing} onBuy={buy} onShort={() => play("nope", { who })} />
        ) : pickedTheme ? (
          <Button variant="primary" size="sm" onClick={() => putOnTheme(pickedTheme.id)}>
            Use it
          </Button>
        ) : (
          <span className="home-tray__coins" aria-label={`${state.coins} coins`}>
            <PixelItem id="coin" scale={1} /> {state.coins.toLocaleString()}
          </span>
        )}
        <Button size="sm" onClick={onDone}>
          Done
        </Button>
      </header>
      <div className="home-tray__row" ref={row}>
        {!place && scene === "room" && (
          <>
            {[...THEMES]
              .sort((a, b) => Number(state.owned.has(b.id)) - Number(state.owned.has(a.id)))
              .map((t) => {
                const mine = state.owned.has(t.id);
                return (
                  <ItemTile key={t.id} name={t.name} art={<PieceArt id={"wp-" + t.id.slice(3)} />} price={priceOf(t.id)} tag={good(t.id)?.full && !mine ? "−25%" : undefined} state={mine ? "owned" : short(t.id) ? "short" : "shop"} trying={theme === t.id} onPick={() => onChange(theme === t.id ? {} : { theme: t.id })} />
                );
              })}
          </>
        )}
        {group && <ItemTile name="Back" art={<Pix name="prev" scale={2} />} state="owned" note="All of it" onPick={() => onChange({ place })} />}
        {vase && (
          <>
            <ItemTile name="Back" art={<Pix name="prev" scale={2} />} state="owned" note="All of it" onPick={() => onChange({ place })} />
            {[...state.flowers.weeks].reverse().map((w) => (
              <ItemTile key={w.monday} name={fmtShort(parseISO(w.monday))} art={<PieceArt id={vaseId(w.kinds, w.gold)} />} state={state.vase?.monday === w.monday ? "on" : "owned"} note={w.gold ? "Golden" : `${w.kinds.length} ${w.kinds.length === 1 ? "flower" : "flowers"}`} onPick={() => (petDo("vase", w.monday), onPlaced(place!), play("wear", { who }))} />
            ))}
          </>
        )}
        {place && !group && !vase && !keepsPlace(place) && (
          <ItemTile name="Nothing" art={<Pix name="close" scale={2} />} state={state.room[place] ? "owned" : "on"} note="Empty" onPick={() => (set(place, ""), onChange({ place }))} />
        )}
        {!vase && place && !group && state.room[place] === VASE && state.flowers.weeks.length > 1 && (
          <ItemTile name="Other flowers" art={<Pix name="flower" scale={2} />} state="owned" note="Pick a week" onPick={() => onChange({ place, vase: true })} />
        )}
        {!vase && pieces.map((d) => {
          const mine = owns(state, d);
          const at = place ?? placeFor(state.room, d, scene, state.yard.mine);
          const here = state.room[at] === d.id;
          return (
            <ItemTile
              key={d.id}
              name={d.name}
              art={<PieceArt id={pictureOf(d.id, state)} />}
              price={priceOf(d.id)}
              currency={good(d.id)?.currency}
              tag={!mine && good(d.id)?.full ? "−25%" : undefined}
              state={here ? "on" : mine ? "owned" : short(d.id) ? "short" : "shop"}
              trying={trying === d.id}
              onPick={() => {
                if (mine) {
                  if (!here) set(at, d.id);
                  onChange({ place: at, group });
                } else onChange({ place: at, trying: trying === d.id ? undefined : d.id });
              }}
            />
          );
        })}
        {!group && !vase &&
          groups.map((g) => {
            const here = g.all.find((d) => state.room[place!] === d.id);
            return <ItemTile key={g.id} name={GROUP_NAME[g.id]} art={<PieceArt id={pictureOf((here ?? g.all[0]).id, state)} />} state={here ? "on" : "owned"} note={`${g.all.length} to pick from`} onPick={() => onChange({ place, group: g.id })} />;
          })}
        {/* Souvenirs still out on the Road: one tile for all of them, and no peeking. */}
        {secrets > 0 && !group && !vase && (
          <ItemTile
            name="???"
            art={
              <span className="home-tray__more">
                <Pix name="lock" scale={2} /> ×{secrets}
              </span>
            }
            state="locked"
            hint="On the Road"
          />
        )}
      </div>
    </section>
  );
}
