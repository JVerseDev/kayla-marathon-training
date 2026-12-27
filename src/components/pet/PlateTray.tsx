import { PixelItem } from "../../design-system";
import { Button, Callout, ItemTile, Pix, Sheet } from "../../design-system/pocket";
import { KIBBLE, foodById, type Food } from "../../data/petCatalog";
import { friendById } from "../../data/petFriends";
import { joinNames } from "../../lib/words";
import type { PetState } from "../../lib/pet";

/** What goes on the plate for friends: free kibble, or something from the pantry. Whose favorite it is shows once you know. */
export function PlateTray({ open, onClose, state, onPick, onShop }: { open: boolean; onClose: () => void; state: PetState; onPick: (f: Food) => void; onShop: () => void }) {
  const { plate, plates, ate } = state.guests;
  const pantry = Object.entries(state.pantry).filter(([, n]) => n > 0);
  const on = plate && foodById(plate.food);
  // Favorites you've found out, of what's in the pantry.
  const loved = pantry.flatMap(([id]) => {
    const who = [...ate].map((x) => friendById(x)!).filter((f) => f.food === id).map((f) => f.short);
    return who.length ? [`${foodById(id)!.name}: ${joinNames(who)}`] : [];
  });
  // Real food stays until tomorrow; kibble can still be swapped for something better.
  const full = !!on && on.id !== KIBBLE.id;
  return (
    <Sheet open={open} onClose={onClose} eyebrow="For visiting friends" title={full ? `${on.name} for everyone` : "Fill the plate"} volume="loud">
      {!plates.length && (
        <Callout icon={<Pix name="paw" />}>
          Put some food out and friends drop by: in the morning, the afternoon and the evening. Things in the room they like bring more of them.
        </Callout>
      )}
      {full ? (
        <>
          <div className="plate-now">
            <PixelItem id={on.id} scale={4} />
          </div>
          <p className="home-note">It stays out until tomorrow morning. Then you can fill the plate again.</p>
          <Button block onClick={onClose}>
            Okay
          </Button>
        </>
      ) : (
        <>
          <div className="home-grid">
            <ItemTile name="Kibble" art={<PixelItem id="kibble" scale={3} />} state={on ? "on" : "owned"} note={on ? undefined : "Free today"} onPick={on ? undefined : () => onPick(KIBBLE)} />
            {pantry.map(([id, n]) => {
              const f = foodById(id)!;
              return <ItemTile key={id} name={f.name} art={<PixelItem id={id} scale={3} />} state="owned" note={`${n} left`} onPick={() => onPick(f)} />;
            })}
          </div>
          {loved.length > 0 && (
            <p className="home-note">
              <b>Favorites you know.</b> {loved.join(" · ")}
            </p>
          )}
          <p className="home-note">{on ? "Something better brings more friends, and nicer gifts." : "It lasts until tomorrow morning. An empty plate costs nothing: it's just a quiet day."}</p>
          <Button block onClick={onShop}>
            Get more food
          </Button>
        </>
      )}
    </Sheet>
  );
}
