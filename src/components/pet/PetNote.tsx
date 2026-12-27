import { PixelSprite, artCrop } from "../../design-system";
import { Pix } from "../../design-system/pocket";
import { usePet } from "../../state/pet";
import { lookOf } from "./look";
import { useHop } from "./useHop";

/** One line under a finished workout: what it meant to the pet, with a way there. When `cheer` goes up, it hops once. */
export function PetNote({ cheer = 0 }: { cheer?: number }) {
  const { world, state } = usePet();
  const here = world && state && !world.pet.departedAt && !state.departedAt && state.awayAt === undefined;
  const hop = useHop(cheer, here ? lookOf(world.pet, state) : null, state);
  if (!here) return null;
  const name = world.pet.name;
  const egg = state.stage === "egg";
  const [title, sub] = state.evolveReady
    ? [egg ? "The egg is moving!" : `Something's happening to ${name}!`, "Go and see"]
    : egg
      ? ["You warmed up the egg", "See how it's doing"]
      : state.muddy
        ? [`${name} came home muddy`, "Give it a bath"]
        : [`${name} grew a little`, "Say hi"];
  return (
    <a className="log__note" href="#pet">
      <PixelSprite look={lookOf(world.pet, state)} anim={hop ? "happy" : "idle"} scale={1} crop={artCrop(0, 4, 40, 40)} />
      <span>
        <b>{title}</b>
        <small>{sub}</small>
      </span>
      <Pix name="next" />
    </a>
  );
}
