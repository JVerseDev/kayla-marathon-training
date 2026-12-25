import { PixelSprite, artCrop } from "../../design-system";
import { usePet } from "../../state/pet";
import { lookOf } from "./PetCards";

/** One line under a finished workout: what it meant to the pet, with a way there. */
export function PetNote() {
  const { world, state } = usePet();
  if (!world || !state || world.pet.departedAt || state.departedAt) return null;
  const name = world.pet.name;
  const egg = state.stage === "egg";
  const [title, sub] = state.evolveReady
    ? [egg ? "The egg is moving!" : `Something's happening to ${name}!`, "Go and see →"]
    : egg
      ? ["You warmed up the egg", "See how it's doing →"]
      : state.muddy
        ? [`${name} came home muddy`, "Give it a bath →"]
        : [`${name} grew a little`, "Say hi →"];
  return (
    <a className="pet-note" href="#pet">
      <PixelSprite look={lookOf(world.pet, state)} scale={1} crop={artCrop(0, 4, 40, 40)} />
      <span>
        <b>{title}</b>
        <small>{sub}</small>
      </span>
    </a>
  );
}
