import { PixelItem, type SpeciesId } from "../../design-system";
import { Button, ItemTile, Sheet } from "../../design-system/pocket";
import { KIBBLE, foodById, speciesInfo, type Food } from "../../data/petCatalog";
import type { PetState } from "../../lib/pet";

/** The pantry: free kibble once a day, and whatever was bought. Picking one feeds it (or leaves it out, while the pet's away). */
export function FoodTray({ open, onClose, title, state, species, kibble, onFeed, onShop }: { open: boolean; onClose: () => void; title: string; state: PetState; species: SpeciesId; kibble: boolean; onFeed: (f: Food) => void; onShop?: () => void }) {
  const fav = speciesInfo(species).favorite;
  const pantry = Object.entries(state.pantry).filter(([, n]) => n > 0);
  return (
    <Sheet open={open} onClose={onClose} eyebrow="Snack time" title={title} volume="loud">
      <div className="home-grid">
        <ItemTile name="Kibble" art={<PixelItem id="kibble" scale={3} />} state="owned" note={kibble ? "Free today" : "Back tomorrow"} onPick={kibble ? () => onFeed(KIBBLE) : undefined} />
        {pantry.map(([id, n]) => {
          const f = foodById(id)!;
          return <ItemTile key={id} name={f.name} art={<PixelItem id={id} scale={3} />} state="owned" isNew={false} note={`${n} left${id === fav ? " · favorite" : ""}`} onPick={() => onFeed(f)} />;
        })}
      </div>
      {!pantry.length && <p className="home-note">The pantry is empty. Workouts and steps earn coins for snacks.</p>}
      {onShop && (
        <Button block onClick={onShop}>
          Get more food
        </Button>
      )}
    </Sheet>
  );
}
