import { PixelItem, PixelSprite, artCrop, type AnimId } from "../../design-system";
import { anchorsOf, frameOf } from "../../design-system/pixel/species";
import { myDay } from "../../lib/pet";
import { myId, type PetView } from "../../state/pet";
import { lookOf } from "./look";

/** The pet's live face for the middle tab. A paw stands in until there's a pet. */
export function PetFace({ view, scale = 2 }: { view: PetView; scale?: number }) {
  const { world, state } = view;
  // Gone for good (the old rule) or staying with a friend: nobody home.
  if (!world || !state || world.pet.departedAt || state.awayAt !== undefined) return <PixelItem id="paw" scale={scale} />;
  const look = lookOf(world.pet, state);
  if (state.stage === "egg") return <PixelSprite look={look} anim={state.evolveReady ? "hatching" : "idle"} scale={scale} crop={artCrop(8, 19, 24, 24)} />;
  const body = state.stage === "champion" ? "adult" : state.stage;
  const f = frameOf(look.species, body);
  const a = anchorsOf(look.species, body);
  const top = Math.max(-6, Math.min(20, Math.round((a.headTop + f.hy + f.hry) / 2) - 12));
  const anim: AnimId = state.mood === "asleep" ? "sleep" : ["hungry", "sad", "weak", "leaving"].includes(state.mood) ? "sad" : "idle";
  return <PixelSprite look={{ ...look, wear: { ...look.wear, back: undefined } }} anim={anim} scale={scale} crop={artCrop(8, top, 24, 24)} />;
}

/** Something is waiting in the Pet tab. */
export function petBadge({ data, world, state, today }: PetView): boolean {
  const me = myId();
  if (!world || !state || !me) return data.status === "none";
  if (world.pet.departedAt || state.awayAt !== undefined) return true;
  const can = myDay(world, me, today);
  const cheered = world.events.some((e) => e.kind === "cheer" && e.item === me && e.day === today) && can.cheer;
  return state.evolveReady || state.chests.length > 0 || state.muddy || can.gift || cheered || ["hungry", "weak", "leaving"].includes(state.mood) || (state.stage !== "egg" && state.tummy < 20);
}
