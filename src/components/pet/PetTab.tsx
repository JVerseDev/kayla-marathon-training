import { PetPortrait, PixelItem, PixelSprite, artCrop, type AnimId } from "../../design-system";
import { anchorsOf, frameOf } from "../../design-system/pixel/species";
import { myDay } from "../../lib/pet";
import { myId, type PetView } from "../../state/pet";
import { lookOf } from "./look";

/** The pet as it is right now, all of it, for the middle tab. A paw stands in until there's a pet. `tight`: only its face, for a very small mark. */
export function PetFace({ view, size = 56, tight }: { view: PetView; size?: number; tight?: boolean }) {
  const { world, state } = view;
  // Gone for good (the old rule) or staying with a friend: nobody home.
  if (!world || !state || world.pet.departedAt || state.awayAt !== undefined) return <PixelItem id="paw" scale={tight ? 1 : 2} />;
  const look = lookOf(world.pet, state);
  const bare = { ...look, wear: { ...look.wear, back: undefined } };
  const anim: AnimId = state.stage === "egg" ? (state.evolveReady ? "hatching" : "idle") : state.mood === "asleep" ? "sleep" : ["hungry", "sad", "weak", "leaving"].includes(state.mood) ? "sad" : "idle";
  if (!tight) return <PetPortrait look={bare} anim={anim} size={size} />;
  if (state.stage === "egg") return <PixelSprite look={look} anim={anim} scale={1} crop={artCrop(8, 18, 24, 24)} />;
  const body = state.stage === "champion" ? "adult" : state.stage;
  const f = frameOf(look.species, body);
  const top = Math.max(-6, Math.min(20, Math.round((anchorsOf(look.species, body).headTop + f.hy + f.hry) / 2) - 12));
  return <PixelSprite look={bare} anim={anim} scale={1} crop={artCrop(8, top, 24, 24)} />;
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
