import { foodById, nameOf } from "../data/petCatalog";
import { gameById } from "../data/petGames";
import { bought, isNamed, type PetEvent, type PetRow, type World } from "./pet";
import { played } from "./petPlays";

/**
 * Everything the two of you did with the pet, from the day the first egg came home: "Lately" on the pet's page, and its full history. Pure, and
 * worked out from the saved events. Training and the pet's news are in the feed (lib/feed.ts); this is the care, games and shopping.
 */
export interface Moment {
  id: string;
  day: string;
  at: string;
  /** A picture from pixel/items. */
  icon: string;
  text: string;
}

const ICON: Partial<Record<PetEvent["kind"], string>> = { pet: "heart", bath: "soap", play: "ball", arcade: "ball", gift: "gift", chest: "chest", cheer: "hand", sitter: "sitter", evolve: "glow", equip: "hanger" };


function sentence(e: PetEvent, w: World, me: string, n: number): string | null {
  const who = e.userId === me ? "You" : (w.home.members.find((m) => m.id === e.userId)?.name ?? "Someone");
  const pet = isNamed(w.pet) ? w.pet.name : "the pet";
  switch (e.kind) {
    case "feed":
      return `${who} gave ${pet} ${foodById(e.item ?? "")?.name.toLowerCase() ?? "a snack"}`;
    case "pet":
      return `${who} cuddled ${pet}${n > 1 ? ` ×${n}` : ""}`;
    case "bath":
      return `${who} gave ${pet} a bath`;
    case "play":
    case "arcade":
      return `${who} ${gameById(played(e)?.game ?? "dash")!.did}${e.amount ? ` and won ${e.amount} coins` : ""}`;
    case "buy":
    case "trade": {
      const { id } = bought(e);
      if (foodById(id)) return null;
      const name = nameOf(id);
      return name ? `${who} ${e.kind === "trade" ? "traded ribbons for" : "bought"} the ${name.toLowerCase()}` : null;
    }
    case "chest":
      return `${who} opened a ${w.home.members.length > 1 ? "team" : "goal"} chest`;
    case "cheer":
      return `${who} sent ${e.item === me ? "you" : (w.home.members.find((m) => m.id === e.item)?.name ?? "a teammate")} a high-five`;
    case "sitter":
      return `${who} booked the pet sitter`;
    case "evolve":
      return e.item?.startsWith("baby") ? `${isNamed(w.pet) ? w.pet.name : "The egg"} hatched!` : `${isNamed(w.pet) ? w.pet.name : "It"} became ${e.item?.startsWith("adult") ? "an" : "a"} ${e.item?.split(":")[0]}!`;
    default:
      return null;
  }
}

/** Newest first. `world` as this phone may see it (`usePet`), or it gives away the hatching. `pets`: also the ones from before. */
export function historyOf(world: World, pets: PetRow[], me: string): Moment[] {
  const worlds = new Map([...pets, world.pet].map((pet) => [pet.id, { ...world, pet }]));
  const rows: Array<{ e: PetEvent; w: World; n: number }> = [];
  [...world.events]
    .sort((a, b) => (a.day === b.day ? (a.at < b.at ? 1 : a.at > b.at ? -1 : a.id < b.id ? -1 : 1) : a.day < b.day ? 1 : -1))
    .forEach((e) => {
      const w = worlds.get(e.petId);
      if (!w || !sentence(e, w, me, 1)) return;
      const last = rows[rows.length - 1];
      // Ten cuddles in a row are one line.
      if (last && e.kind === "pet" && last.e.kind === "pet" && last.e.petId === e.petId && last.e.userId === e.userId && last.e.day === e.day) last.n++;
      else rows.push({ e, w, n: 1 });
    });
  return rows.map(({ e, w, n }) => ({
    id: e.id,
    day: e.day,
    at: e.at,
    icon: e.kind === "feed" ? (e.item ?? "kibble") : e.kind === "buy" || e.kind === "trade" ? "shop" : (ICON[e.kind] ?? "heart"),
    text: sentence(e, w, me, n)!,
  }));
}
