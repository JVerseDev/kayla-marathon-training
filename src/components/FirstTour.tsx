import type { ReactNode } from "react";
import { PixelItem, PixelSprite, PixelStrip, guestStill, guestStrip, stickerStill, type PetLook } from "../design-system";
import { FREE_SHELLS, KEEPER, RoomArt, ShellPicker, Tour, YardArt, type RoomSize } from "../design-system/pocket";
import { TOUR, type TourArt } from "../data/tour";
import type { PetView } from "../state/pet";
import { closeTour } from "../state/firstOpen";
import { useLook } from "../state/useTheme";
import { lookOf } from "./pet/look";

const DAY = { night: false, weather: "clear" } as const;
/** A piece of the room or the yard, seen through the little screen: as wide as the widest dialog, and cut off around it. */
const VIEW: RoomSize = { w: 210, h: 176, scale: 2, view: "whole" };
const Window = ({ up, children }: { up: number; children: ReactNode }) => (
  <div className="tour__view" style={{ width: VIEW.w * VIEW.scale, height: VIEW.h * VIEW.scale, top: -up * VIEW.scale }}>
    {children}
  </div>
);
const at = (x: number, feet: number, scale = VIEW.scale) => ({ position: "absolute" as const, left: x * scale, bottom: (VIEW.h - feet) * scale });

function Art({ id, look }: { id: TourArt; look: PetLook }) {
  switch (id) {
    case "look":
      return <PixelSprite look={look} anim="happy" scale={3} />;
    case "room":
      return (
        <Window up={72}>
          <RoomArt room={VIEW} pieces={{ rug: "rg-home", corner: "co-plant", shelf1: "sh-books", shelf2: "sh-fish", wall: "wa-poster", toy1: "ty-ball" }} look={DAY}>
            <span style={at(78, 158)}>
              <PixelSprite look={look} scale={2} />
            </span>
          </RoomArt>
        </Window>
      );
    case "friends":
      return (
        <span className="tour__row">
          {["quail", "raccoon", "slug"].map((f, i) => (
            <PixelStrip key={f} strip={guestStrip(f, i === 1 ? "wave" : "stand")} scale={2} />
          ))}
        </span>
      );
    case "shop":
      return (
        <span className="tour__row">
          <PixelSprite look={KEEPER} anim="wave" scale={3} />
          <PixelItem id="ribbon" scale={3} />
        </span>
      );
    case "arcade":
      return (
        <span className="tour__row">
          {["cheers", "race", "rests"].map((s) => (
            <PixelStrip key={s} strip={stickerStill(s, look, 0)} scale={2} />
          ))}
        </span>
      );
    case "yard":
      return (
        <Window up={60}>
          <YardArt room={VIEW} pieces={{}} look={DAY}>
            <span style={at(78, 150)}>
              <PixelSprite look={look} scale={2} />
            </span>
          </YardArt>
        </Window>
      );
    case "rare":
      // Only their shapes: who they are is for the two of you to find out.
      return (
        <span className="tour__row tour__shapes">
          {["baek", "horang", "nacho"].map((f) => (
            <span key={f}>
              <PixelStrip strip={guestStill(f)} scale={2} />
              <b>?</b>
            </span>
          ))}
        </span>
      );
  }
}

/** Seven pages about everything that's new, once on each phone that used the app before. */
export function FirstTour({ pet: { world, state } }: { pet: PetView }) {
  const { shell, setShell } = useLook();
  const living = world && state && !world.pet.departedAt;
  const look: PetLook = living ? { ...lookOf(world.pet, state), mud: false } : { species: "capybara", stage: "adult" };
  return (
    <Tour
      label="What's new"
      done={living ? "Visit the room" : "Go to the Pet tab"}
      onClose={closeTour}
      onDone={() => {
        closeTour();
        location.hash = "pet";
      }}
      pages={TOUR.map((p) => ({ ...p, art: <Art id={p.art} look={look} />, extra: p.art === "look" && <ShellPicker value={shell} onChange={setShell} shells={shell === "gold" ? [...FREE_SHELLS, "gold"] : FREE_SHELLS} /> }))}
    />
  );
}
