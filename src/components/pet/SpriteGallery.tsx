import { PixelItem, PixelSprite, type AnimId, type StageId } from "../../design-system";
import { ITEM_ART } from "../../design-system/pixel/items";
import { ACCESSORIES, SPECIES } from "../../data/petCatalog";

const STAGES: StageId[] = ["egg", "baby", "junior", "adult", "champion"];
const ANIMS: AnimId[] = ["idle", "look", "happy", "sad", "weak", "sleep", "eat", "bath", "run", "jump"];

/** Development only (`/demo/?sprites`): every pet, pose, accessory and item on one page. */
export function SpriteGallery() {
  return (
    <main className="wrap pet-gallery">
      {SPECIES.map((s, n) => (
        <section key={s.id}>
          <h2>{s.name}</h2>
          <div>
            {STAGES.map((st) => (
              <PixelSprite key={st} look={{ species: s.id, stage: st }} scale={3} />
            ))}
            {ANIMS.map((a) => (
              <PixelSprite key={a} look={{ species: s.id, stage: "adult", mud: a === "bath" }} anim={a} scale={3} />
            ))}
            <PixelSprite look={{ species: s.id, stage: "adult", radiant: true }} scale={3} />
            {ACCESSORIES.map((x, i) => (
              <PixelSprite key={x.id} look={{ species: s.id, stage: (i + n) % 3 === 0 ? "baby" : (i + n) % 3 === 1 ? "junior" : "adult", wear: { [x.slot]: x.id } }} scale={2} />
            ))}
          </div>
        </section>
      ))}
      <section>
        <h2>Items</h2>
        <div>
          {Object.keys(ITEM_ART).map((id) => (
            <PixelItem key={id} id={id} scale={3} label={id} />
          ))}
        </div>
      </section>
    </main>
  );
}
