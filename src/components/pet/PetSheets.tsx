import { useState } from "react";
import { Button, Field, Pix } from "../../design-system/pocket";
import { renamePet } from "../../state/pet";

/* ---------- settings ---------- */

export function RenameForm({ name, onSaved }: { name: string; onSaved: () => void }) {
  const [v, setV] = useState(name);
  const changed = v.trim() && v.trim() !== name;
  return (
    <form
      className="pet-inline"
      onSubmit={(e) => {
        e.preventDefault();
        if (!changed) return;
        renamePet(v);
        onSaved();
      }}
    >
      <Field label="Pet's name" value={v} maxLength={16} onChange={(e) => setV(e.target.value)} />
      <Button type="submit" variant="secondary" disabled={!changed} icon={changed ? null : <Pix name="check" />}>
        {changed ? "Save" : "Saved"}
      </Button>
    </form>
  );
}
