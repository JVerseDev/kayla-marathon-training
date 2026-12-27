import { artCrop, PixelItem, PixelStrip, petStill, tileStrip, yardLayoutOf, yardSkyStrip, yardStrip, type PetLook } from "../../design-system";
import { Pix } from "../../design-system/pocket";
import { accessoryById } from "../../data/petCatalog";
import type { Good } from "../../lib/shop";

/** A piece of the room as a small picture: twice its size when there's room for it. */
export const PieceArt = ({ id }: { id: string }) => {
  const strip = tileStrip(id);
  return <PixelStrip strip={strip} scale={strip.w <= 26 && strip.h <= 26 ? 2 : 1} />;
};

/** The part of the pet that wears it: the head with room for a tall hat, or everything from the chin down to the paws. */
const HEAD_CROP = artCrop(0, -5, 40, 38);
const BODY_CROP = artCrop(0, 7, 40, 38);
/** An outfit on the pet itself. An egg tries things on as the junior it will be. */
export function OutfitArt({ id, look, scale = 2 }: { id: string; look: PetLook; scale?: number }) {
  const { slot } = accessoryById(id)!;
  const stage = look.stage === "egg" ? "junior" : look.stage;
  return <PixelStrip strip={petStill({ species: look.species, stage, radiant: look.radiant, wear: { [slot]: id } })} scale={scale} crop={slot === "head" || slot === "face" ? HEAD_CROP : BODY_CROP} />;
}

/** A corner of the yard on a sunny day: the tree, the fence and some sky. */
const YARD_AT = { w: 150, h: 200 };
export function YardPicture({ scale = 1 }: { scale?: number }) {
  const { w, h } = YARD_AT;
  const look = { night: false, weather: "clear" } as const;
  const crop = { x: 0, y: yardLayoutOf(w, h).floor - 40, w: 66, h: 58 };
  return (
    <span className="shop__yard" style={{ width: crop.w * scale, height: crop.h * scale }}>
      <PixelStrip strip={yardSkyStrip(w, h, look)} crop={crop} scale={scale} still />
      <PixelStrip strip={yardStrip(w, h, look, undefined, true)} crop={crop} scale={scale} still />
    </span>
  );
}

/** The picture of anything the shop sells. */
export function GoodArt({ good, look }: { good: Good; look: PetLook }) {
  switch (good.kind) {
    case "food":
    case "sitter":
      return <PixelItem id={good.id} scale={3} />;
    case "outfit":
      return <OutfitArt id={good.id} look={look} />;
    case "theme":
      return <PieceArt id={"wp-" + good.id.slice(3)} />;
    case "yard":
      return <YardPicture />;
    case "shell":
      return (
        <span className="shop__shell" data-pk-shell="gold">
          <Pix name="pocket" scale={3} />
        </span>
      );
    default:
      return <PieceArt id={good.id} />;
  }
}
