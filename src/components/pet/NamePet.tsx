import { useState } from "react";
import { Button, Chip, Field } from "../../design-system/pocket";
import { speciesInfo } from "../../data/petCatalog";
import { cleanName, isNamed, type PetRow } from "../../lib/pet";
import { renamePet } from "../../state/pet";

/** Gives a new pet its name: type one or tap a suggestion. An older name is filled in, to keep or change. */
export function NamePet({ pet, onNamed }: { pet: PetRow; onNamed: (name: string) => void }) {
  const info = speciesInfo(pet.species);
  const [text, setText] = useState(isNamed(pet) ? pet.name : "");
  const name = cleanName(text);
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
      <Field label={`Name your ${info.name.toLowerCase()}`} value={text} maxLength={16} placeholder={info.names[0]} autoComplete="off" enterKeyHint="done" onChange={(e) => setText(e.target.value)} />
      <div className="pet-row">
        {info.names.map((n) => (
          <Chip key={n} selected={n === name} onClick={() => setText(n)}>
            {n}
          </Chip>
        ))}
      </div>
      <Button type="submit" variant="primary" size="lg" block disabled={!name}>
        {name ? `Hi, ${name}!` : "Pick a name"}
      </Button>
    </form>
  );
}
