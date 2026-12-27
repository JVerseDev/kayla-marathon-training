import { EGG_CROP, PET_CROP, PixelSprite, type SpeciesId, type StageId } from "../../design-system";
import { Tour, type TourPage } from "../../design-system/pocket";
import { POINTS, STAGES, STEP_GOAL, type World } from "../../lib/pet";
import { PLAN } from "../../lib/plan";
import { DEMO } from "../../lib/mode";
import { canPick, myId } from "../../state/pet";
import { PointsExample } from "./PetPoints";

/** When two people who mostly follow their plans get there (scripts/test-pet-year.mjs prints the weeks). */
const WHEN: Partial<Record<StageId, string>> = {
  baby: "It's here! From now on it needs food every day.",
  junior: "About a week after it hatches",
  adult: "After two or three months",
  champion: "After about half a year",
};

function pagesFor({ home, pet }: World): TourPage[] {
  const other = home.members.find((m) => m.id !== myId())?.name;
  // Whoever is about to join counts, too.
  const both = other ?? (DEMO ? undefined : PLAN.partner);
  const naming = canPick() ? "You get to name it when it hatches." : `${PLAN.partner} gets to name it when it hatches.`;
  const [, baby] = STAGES;
  return [
    {
      title: "The new egg is here!",
      art: <PixelSprite look={{ species: pet.species, stage: "egg" }} scale={5} crop={EGG_CROP} />,
      text: `Someone little is inside. ${other ? `You and ${other} keep the egg warm together.` : `Keep the egg warm.${DEMO ? "" : ` ${PLAN.partner} can help after joining with your invite code.`}`} ${naming}`,
    },
    {
      title: "How to hatch it",
      text: `It hatches at ${baby.xp} points and starts with ${POINTS.start}. ${both ? `You and ${both} each add to it:` : "Every day can add some:"}`,
      points: [
        { icon: "flame", title: "Do your workout", text: `${POINTS.workout + POINTS.full} points. A long run gives ${POINTS.long + POINTS.full}.` },
        { icon: "shoe", title: `Walk ${STEP_GOAL.toLocaleString()} steps`, text: `${POINTS.steps} points, on any day.` },
        { icon: "chest", title: both ? "Both meet your goal" : "Meet your goal", text: `${POINTS.together} more. A planned rest day meets it by itself.` },
      ],
      foot: "When the egg starts to shake, tap it!",
    },
    {
      title: "An example day",
      text: both
        ? `You and ${both} fill one total, for the same egg. Say you do your workout and walk ${STEP_GOAL.toLocaleString()} steps, and ${both} does a workout:`
        : `Say you do your workout and walk ${STEP_GOAL.toLocaleString()} steps:`,
      extra: <PointsExample other={both} />,
      foot: `${both ? "Three days like this and the egg is ready" : "A few days like this and the egg is ready"}. A steady week adds up to ${POINTS.steady * 100}% on top.`,
    },
    {
      title: "Then it grows up",
      text: "The same points take it through four stages:",
      points: STAGES.slice(1).map((s) => ({ icon: <Soon species={pet.species} stage={s.id} />, title: `${s.label} · ${s.xp.toLocaleString()} points`, text: WHEN[s.id]! })),
      foot: "A missed day never takes points away. The small “i” on this tab explains all of them.",
    },
  ];
}

/** Only its shape: what it looks like stays a surprise. */
const Soon = ({ species, stage }: { species: SpeciesId; stage: StageId }) => (
  <span className="pet-soon">
    <PixelSprite look={{ species, stage }} scale={1} still crop={PET_CROP} />
  </span>
);

/** What the egg is, how it hatches and what comes after. Opens by itself once for every new egg, on each phone. */
export function EggGuide({ world, onClose }: { world: World; onClose: () => void }) {
  return <Tour label="The new egg" pages={pagesFor(world)} done="Got it" onDone={onClose} onClose={onClose} />;
}
