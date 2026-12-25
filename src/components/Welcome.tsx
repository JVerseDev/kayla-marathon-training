import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Dialog, EGG_CROP, PET_CROP, PixelItem, PixelSprite, StepDots } from "../design-system";
import { PLAN } from "../lib/plan";
import type { PetView } from "../state/pet";
import { closeWelcome } from "../state/welcome";
import { isNamed } from "../lib/pet";
import { PetLineup } from "./pet/AdoptPet";
import { lookOf } from "./pet/PetCards";

interface Step {
  title: string;
  art?: ReactNode;
  text: ReactNode;
  points?: Array<{ icon: string; title: string; text: string }>;
  foot?: string;
}

/** Five short pages about the app and the pet. Kayla's ends at choosing the pet, Jan's at joining it. */
function stepsFor({ world, state }: PetView): Step[] {
  const { athlete, partner, picksPet } = PLAN;
  const pet = world && state && !world.pet.departedAt ? world.pet : null;
  return [
    {
      title: `Hi ${athlete}!`,
      art: <PixelSprite look={{ species: "bunny", stage: "egg" }} scale={5} crop={EGG_CROP} />,
      text: `Your workout for the day is always on the Today tab. And there's someone new: a pixel pet that you and ${partner} raise together. Find it in the middle of the bar.`,
    },
    pet
      ? {
          title: isNamed(pet) ? `This is ${pet.name}` : "Say hi to the little one",
          art: state!.stage === "egg" ? <PixelSprite look={lookOf(pet, state!)} scale={5} crop={EGG_CROP} /> : <PixelSprite look={lookOf(pet, state!)} scale={4} crop={PET_CROP} />,
          text: `${picksPet ? "You" : partner} chose ${isNamed(pet) ? pet.name : "it"}, and the two of you look after it together.${isNamed(pet) || state!.stage !== "egg" ? "" : ` When it hatches, ${picksPet ? "you get" : `${partner} gets`} to name it.`}`,
        }
      : picksPet
        ? {
            title: "You choose the pet",
            art: <PetLineup />,
            text: `Pick one of eight eggs. The choice is all yours, and so is its name when it hatches. Then you'll get an invite code, so ${partner} can join.`,
          }
        : {
            title: `${partner} chooses the pet`,
            art: <PetLineup />,
            text: `The choice is ${partner}'s. Once the egg is picked, ${partner} gets an invite code. Type it in on your Pet tab to join.`,
          },
    {
      title: "It grows when you train",
      text: "Both of your days help the same pet:",
      points: [
        { icon: "flame", title: "Do your workout", text: "Log it on Today, like always." },
        { icon: "glow", title: "Take your rest day", text: "It counts by itself. Nothing to log." },
        { icon: "shoe", title: "Walk 10,000 steps", text: "Counts on any day, even without a workout." },
      ],
      foot: "Steady beats perfect. A missed day never shrinks your pet.",
    },
    {
      title: "Stop by every day",
      text: "A minute is plenty:",
      points: [
        { icon: "kibble", title: "Feed it", text: "There's free kibble every day. Snacks cost coins." },
        { icon: "heart", title: "Cuddle it", text: "Tap your pet. It never gets old." },
        { icon: "bag", title: "Going away?", text: "Book the pet sitter in the shop for a week." },
      ],
      foot: "Careful: after about four days without food, it leaves for good.",
    },
    {
      title: "Set up your phone",
      text: "Two small things, whenever you like:",
      points: [
        { icon: "sitter", title: "Add the app to your Home Screen", text: "On iPhone: Share, then Add to Home Screen. Reminders need it." },
        { icon: "bell", title: "Turn on reminders and steps", text: "On the Pet tab, tap the pet's name. At most one reminder a day, never at night." },
      ],
      foot: `Want to see this again? ${athlete} tab, under Account.`,
    },
  ];
}

export function Welcome({ pet }: { pet: PetView }) {
  const [n, setN] = useState(0);
  const title = useRef<HTMLHeadingElement>(null);
  const steps = stepsFor(pet);
  const step = steps[n];
  const last = n === steps.length - 1;
  const living = pet.world && !pet.world.pet.departedAt ? pet.world.pet : null;
  // Screen readers hear each new page, and a scrolled page starts at the top.
  useEffect(() => {
    if (n) title.current?.focus();
  }, [n]);

  const finish = () => {
    closeWelcome();
    location.hash = "pet";
  };
  return (
    <Dialog
      open
      sticky
      onClose={closeWelcome}
      label="Welcome guide"
      footer={
        <>
          {n ? (
            <Button variant="ghost" onClick={() => setN(n - 1)}>
              Back
            </Button>
          ) : (
            <Button variant="ghost" onClick={closeWelcome}>
              Skip
            </Button>
          )}
          <Button variant="primary" onClick={last ? finish : () => setN(n + 1)}>
            {!last ? "Next" : living ? `Visit ${isNamed(living) ? living.name : "the little one"}` : PLAN.picksPet ? "Choose the pet" : "Go to the Pet tab"}
          </Button>
        </>
      }
    >
      <div className="welcome">
        <h2 className="welcome__title" ref={title} tabIndex={-1}>
          {step.title}
        </h2>
        {step.art && <div className="welcome__art">{step.art}</div>}
        <p className="t-secondary">{step.text}</p>
        {step.points && (
          <ul className="welcome__points">
            {step.points.map((p) => (
              <li key={p.title}>
                <PixelItem id={p.icon} scale={2} />
                <span>
                  <b>{p.title}</b>
                  {p.text}
                </span>
              </li>
            ))}
          </ul>
        )}
        {step.foot && <p className="t-secondary">{step.foot}</p>}
        <StepDots step={n} count={steps.length} />
      </div>
    </Dialog>
  );
}
