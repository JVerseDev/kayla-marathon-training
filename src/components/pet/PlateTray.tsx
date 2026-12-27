import { PixelItem } from "../../design-system";
import { Button, Callout, ItemTile, Pix, Sheet } from "../../design-system/pocket";
import { foodById, type Food } from "../../data/petCatalog";
import type { PetState } from "../../lib/pet";
import { guestFor, type PlateTime } from "../../lib/visits";

const PART = { m: "morning", a: "afternoon", e: "evening" };
const ENDS = { m: "noon", a: "5pm", e: "10pm" };
const forWhen = ({ day, time }: PlateTime, today: string) => (!time ? "today" : `${day > today ? "tomorrow" : "this"} ${PART[time]}`);

/**
 * What goes on the plate for friends, one dish for each visiting time. Only food that brings somebody is offered: who, you
 * know once you've met. What would bring nobody right now stays gray and says why.
 */
export function PlateTray({ open, onClose, state, today, onPick, onShop }: { open: boolean; onClose: () => void; state: PetState; today: string; onPick: (f: Food) => void; onShop: () => void }) {
  const { plate, plates, plateFor } = state.guests;
  const on = plate && foodById(plate.food);
  const nameOf = (food: string) => {
    const g = guestFor(food, state);
    return g?.met ? g.friends.map((f) => f.short).join(" and ") : undefined;
  };
  const dishes = Object.entries(state.pantry)
    .flatMap(([id, n]) => {
      const guest = n > 0 && guestFor(id, state);
      return guest ? [{ id, n, guest }] : [];
    })
    .sort((a, b) => Number(!!a.guest.not) - Number(!!b.guest.not));
  const when = forWhen(plateFor, today);
  return (
    <Sheet open={open} onClose={onClose} eyebrow={`For friends, ${when}`} title={on ? `${on.name} for ${nameOf(on.id) ?? "a friend"}` : "Fill the plate"} volume="loud">
      {on ? (
        <>
          <div className="plate-now">
            <PixelItem id={on.id} scale={4} />
          </div>
          <p className="home-note">{plateFor.time ? `It stays out until ${plateFor.day > today ? "tomorrow at " : ""}${ENDS[plateFor.time]}. Then you can put out something else.` : "It stays out until tomorrow morning. Then you can fill the plate again."}</p>
          <Button block onClick={onClose}>
            Okay
          </Button>
        </>
      ) : (
        <>
          {!plates.length && <Callout icon={<Pix name="paw" />}>Every friend has a food of its own. Put it out and that friend comes by, for certain. Who it is stays a surprise the first time.</Callout>}
          {dishes.length > 0 ? (
            <div className="home-grid">
              {dishes.map(({ id, n, guest }) => (
                <ItemTile
                  key={id}
                  name={foodById(id)!.name}
                  art={<PixelItem id={id} scale={3} />}
                  state={guest.not ? "wait" : "owned"}
                  note={guest.not ?? (guest.met ? `For ${guest.friends.map((f) => f.short).join(" & ")}` : "Who comes?")}
                  tag={n > 1 ? `×${n}` : undefined}
                  onPick={() => onPick(foodById(id)!)}
                />
              ))}
            </div>
          ) : (
            <p className="home-note">
              <b>Nothing in the pantry that a friend would come for.</b> The shop's Pantry has a shelf for them, under “Brings friends”.
            </p>
          )}
          <p className="home-note">One food for each morning, afternoon and evening. Some friends also drop by just to play with something they like.</p>
          <Button variant={dishes.length ? undefined : "primary"} block onClick={onShop}>
            Get food for friends
          </Button>
        </>
      )}
    </Sheet>
  );
}
