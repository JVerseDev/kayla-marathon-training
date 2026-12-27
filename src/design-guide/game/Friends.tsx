import { useState } from "react";
import { artCrop, PixelItem, PixelSprite, PixelStrip, PET_CROP, type AnimId } from "../../design-system";
import { BAG_H, LEAVE_H, WEAK_H } from "../../lib/pet";
import { Panel, Postcard, Segmented, Switch, VisitorCard } from "../../design-system/pocket";
import { PAL, Section } from "../kit";
import { GROUPS, GUESTS, TOYS } from "./data";
import { Friend, visitBook } from "./Home";
import { toyStrip } from "./sketches";

/** Head and shoulders, for the Guest Book's small frame. */
const HEAD = artCrop(2, 0, 36, 34);

/* The Guest Book, and what happens when the pet is neglected. */

export function Friends() {
  const book = visitBook.use();
  const [all, setAll] = useState(true);
  const met = GUESTS.filter((g) => book[g.id]).length;
  return (
    <Section id="g-friends" title="The Guest Book" lede="30 friends in three groups. All of them are in the app; the rare guests only come to the yard. Your own pet, the egg Kayla chose, is never one of them: friends visit it.">
      <div className="dg-row">
        <Switch checked={all} onChange={setAll}>
          Show everyone
        </Switch>
        <span className="dg-note">{all ? "Turn off to see it the way you will: silhouettes until you've met." : `Met ${met} of ${GUESTS.length} in the room above. Play there and they fill in here.`}</span>
      </div>
      {GROUPS.map((group) => (
        <div key={group.id} className="dg-col">
          <h3 className="dg-h3">
            {group.name} ({GUESTS.filter((g) => g.group === group.id).length})
          </h3>
          <p className="dg-note">{group.text}</p>
          <div className="dg-grid" data-pk-volume="loud">
            {GUESTS.filter((g) => g.group === group.id).map((g) => {
              const known = all || !!book[g.id];
              const likes = g.likes.filter((l) => TOYS.some((t) => t.id === l)).map((l) => <PixelStrip key={l} strip={toyStrip(l)} scale={1} style={{ zoom: 0.5 }} />);
              return (
                <div key={g.id} className="gp-guest">
                  <VisitorCard
                    name={g.name}
                    unknown={!known}
                    face={g.look ? <PixelSprite look={g.look} anim="idle" still={!known} scale={2} crop={HEAD} /> : <Friend guest={g} still={!known} />}
                    note={known ? g.note : `“${g.hint}”`}
                    likes={g.group === "rare" ? undefined : known ? [...likes, ...(g.food ? [<PixelItem key="food" id={g.food} scale={1} />] : [])] : [null, null, null]}
                    visits={book[g.id]}
                    color={g.color === "plum" ? "var(--pk-plum-500)" : `var(--pk-${g.color}-${g.color === "stone" || g.color === "gold" ? 300 : 100})`}
                  />
                  {known && g.group !== "rare" && <small className="dg-note">Likes: {g.likesText.toLowerCase()}</small>}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </Section>
  );
}

type Step = { at: string; name: string; text: string; anim: AnimId; away?: boolean; bag?: boolean };
const START: Step[] = [
  { at: "0h", name: "Empty tummy", text: "It asks for a meal, once.", anim: "hungry" },
  { at: `${WEAK_H}h`, name: "Weak", text: "It lies low and saves its energy.", anim: "weak" },
  { at: `${BAG_H}h`, name: "Bag packed", text: "Its little suitcase is by the door.", anim: "sad", bag: true },
];
const TODAY: Step[] = [...START, { at: `${LEAVE_H}h`, name: "Gone for good", text: "It leaves a letter, and Kayla picks a new egg.", anim: "sad", away: true }];
const NEXT: Step[] = [
  ...START,
  { at: `${LEAVE_H}h`, name: "Staying with a friend", text: "Somebody you've met takes it in, and it sends a postcard. Nobody visits meanwhile.", anim: "laze", away: true },
  { at: "Then", name: "Coming home", text: "Food and hugs bring it back: about a day of care from the two of you. Two friends walk it to the door. It keeps its stage, outfits and room.", anim: "victory" },
];

export function Away() {
  const [which, setWhich] = useState<"today" | "next">("next");
  const steps = which === "today" ? TODAY : NEXT;
  return (
    <Section id="g-away" title="If the pet is neglected" lede="It still leaves if nobody feeds it for three days. Since Home was built, it comes back.">
      <Segmented label="Which rule" value={which} onChange={setWhich} options={[{ id: "today", label: "Before" }, { id: "next", label: "Now" }]} />
      <div className="gp-steps" data-pk-volume="loud">
        {steps.map((s) => (
          <Panel key={s.name} size="sm" className={s.away ? "gp-step gp-step--away" : "gp-step"}>
            <span className="pk-label">{s.at}</span>
            <span className="gp-step__art">
              <PixelSprite look={PAL} anim={s.anim} scale={2} crop={PET_CROP} />
              {s.bag && <PixelItem id="bag" scale={2} />}
            </span>
            <b>{s.name}</b>
            <p>{s.text}</p>
          </Panel>
        ))}
      </div>
      {which === "next" && (
        <Postcard from="From Biscuit" view={<PixelSprite look={PAL} anim="laze" scale={2} crop={PET_CROP} />}>
          I got so hungry that I went to stay with Maple. Leave me some food and a hug, and I'll come running home!
        </Postcard>
      )}
      <p className="dg-note">Nothing gets worse while it's away. The pet sitter still pauses all of it. A pet that left under the old rule stays gone.</p>
    </Section>
  );
}
