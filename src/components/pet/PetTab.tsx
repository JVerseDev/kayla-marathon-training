import { Icon, PixelSprite, type AnimId } from "../../design-system";
import { anchorsOf, frameOf, SPRITE_TOP } from "../../design-system/pixel/species";
import { myDay } from "../../lib/pet";
import { myId, type PetView } from "../../state/pet";
import { lookOf } from "./PetCards";

/** The pet's live face for the middle tab. A paw stands in until there's a pet. */
export function PetFace({ view, scale = 2 }: { view: PetView; scale?: number }) {
  const { world, state } = view;
  if (!world || !state || world.pet.departedAt) return <Icon.Paw />;
  const look = lookOf(world.pet, state);
  if (state.stage === "egg") return <PixelSprite look={look} anim="idle" scale={scale} crop={{ x: 8, y: 25, w: 24, h: 24 }} />;
  const body = state.stage === "champion" ? "adult" : state.stage;
  const f = frameOf(look.species, body);
  const a = anchorsOf(look.species, body);
  const top = Math.max(0, Math.min(26, Math.round((a.headTop + f.hy + f.hry) / 2) + SPRITE_TOP - 12));
  const anim: AnimId = state.mood === "asleep" ? "sleep" : ["hungry", "sad", "weak", "leaving"].includes(state.mood) ? "sad" : "idle";
  return <PixelSprite look={{ ...look, wear: { ...look.wear, back: undefined } }} anim={anim} scale={scale} crop={{ x: 8, y: top, w: 24, h: 24 }} />;
}

/** Something is waiting in the Pet tab. */
export function petBadge({ data, world, state, today }: PetView): boolean {
  const me = myId();
  if (!world || !state || !me) return data.status === "none";
  if (world.pet.departedAt) return true;
  const can = myDay(world, me, today);
  const cheered = world.events.some((e) => e.kind === "cheer" && e.item === me && e.day === today) && can.cheer;
  return state.evolveReady || state.chests.length > 0 || state.muddy || can.gift || cheered || ["hungry", "weak", "leaving"].includes(state.mood) || (state.stage !== "egg" && state.tummy < 20);
}
