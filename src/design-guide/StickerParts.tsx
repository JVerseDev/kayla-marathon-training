import { useState } from "react";
import { PET_CROP, PixelItem, PixelStrip, poseStill, stickerStill } from "../design-system";
import { StickerPage, TrickRow } from "../design-system/pocket";
import { TRICKS, howTo, stickerById } from "../data/petGoals";
import { Demo, PAL } from "./kit";

const baby = { ...PAL, stage: "baby" as const, wear: undefined };
const Art = ({ id, look = PAL, metal = 1 }: { id: string; look?: Parameters<typeof stickerStill>[1]; metal?: number }) => <PixelStrip strip={stickerStill(id, look, metal)} scale={2} />;

/** The Sticker Book and tricks (plan 8). */
export function StickerParts() {
  const [on, setOn] = useState(0);
  const [note, setNote] = useState("Tap the loose one to stick it on.");
  const [did, setDid] = useState("");
  return (
    <>
      <h3 className="dg-h3">Stickers and tricks</h3>
      <div className="dg-grid" data-pk-volume="loud">
        <Demo
          name="StickerPage, Sticker"
          rule="Three to six stickers on a page. Each shows your own pet as it was that day, one small thing, and a rim in bronze, silver or gold. A place that's still empty says what to do; a secret one says nothing. Earned ones lie loose until somebody sticks them on. NEW: the other person already did."
        >
          <StickerPage
            title="An example page"
            onOpen={(id) => {
              if (id !== "longs") return setNote(`Opens the card of “${stickerById(id)!.name}”.`);
              setOn(on ? 0 : on + 1);
              setNote(on ? "Loose again: tap it once more." : "Stuck on. Tap it again to start over.");
            }}
            stickers={[
              { id: "miles", name: "Team miles", art: <Art id="miles" look={baby} metal={1} />, state: "on" },
              on ? { id: "longs", name: "Long haul", art: <Art id="longs" metal={2} />, state: "on", landing: on, reward: "+25" } : { id: "longs", name: "Long haul", art: <Art id="longs" metal={2} />, state: "loose" },
              { id: "race", name: "Race day", art: <Art id="race" metal={3} />, state: "on", isNew: true },
              { id: "ribbons", name: "Ribbon box", art: <PixelItem id="ribbon" scale={2} />, state: "empty", note: howTo(stickerById("ribbons")!, 3) },
              { id: "sleepy", name: "", art: null, state: "secret" },
            ]}
          />
          <p className="dg-note">{note}</p>
        </Demo>
        <Demo name="TrickRow" rule="What the pet has learned, on its page. Tap one and it does it in the room. The ones to come are shapes with their level: a promise, never a lock. When it's asleep or too hungry they rest, and a line says why.">
          <TrickRow
            onPick={(id) => setDid(TRICKS.find((t) => t.id === id)!.name)}
            tricks={TRICKS.map((t, i) => ({ id: t.id, name: t.name, later: i > 3 ? `Level ${t.level}` : undefined, art: <PixelStrip strip={poseStill(PAL, t.anim, t.still)} scale={1} crop={PET_CROP} /> }))}
          />
          <p className="dg-note">{did ? `It does “${did}” in the room.` : "Nothing asked for yet."}</p>
          <TrickRow disabled onPick={() => {}} tricks={TRICKS.slice(0, 3).map((t) => ({ id: t.id, name: t.name, art: <PixelStrip strip={poseStill(PAL, t.anim, t.still)} scale={1} crop={PET_CROP} /> }))} />
          <p className="dg-note">It's asleep. Ask again in the morning.</p>
        </Demo>
      </div>
    </>
  );
}
