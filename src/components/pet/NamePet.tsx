import { useId, useState } from "react";
import { Button, Chip, Field } from "../../design-system/pocket";
import { speciesInfo } from "../../data/petCatalog";
import { cleanName, isNamed, type PetRow } from "../../lib/pet";
import { renamePet } from "../../state/pet";

/** Gives a new pet its name: any name you type, or one of three ideas. An older name is filled in, to keep or change. */
export function NamePet({ pet, onNamed }: { pet: PetRow; onNamed: (name: string) => void }) {
  const info = speciesInfo(pet.species);
  const [text, setText] = useState(isNamed(pet) ? pet.name : "");
  const name = cleanName(text);
  const ideas = useId();
  return (
    <form
      className="pet-naming"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name) return;
        renamePet(name);
        onNamed(name);
      }}
    >
      <Field label={`Name your ${info.name.toLowerCase()}`} value={text} maxLength={16} placeholder="Type any name you like" autoComplete="off" enterKeyHint="done" onChange={(e) => setText(e.target.value)} />
      <div role="group" aria-labelledby={ideas}>
        <p className="pet-naming__ideas" id={ideas}>
          Or tap an idea
        </p>
        <div className="pet-row">
          {info.names.map((n) => (
            <Chip key={n} selected={n === name} onClick={() => setText(n)}>
              {n}
            </Chip>
          ))}
        </div>
      </div>
      <Button type="submit" variant="primary" size="lg" block disabled={!name}>
        {name ? `Hi, ${name}!` : "Give it a name"}
      </Button>
    </form>
  );
}
