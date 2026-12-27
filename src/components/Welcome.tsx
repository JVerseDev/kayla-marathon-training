import { EGG_CROP, PET_CROP, PixelSprite } from "../design-system";
import { Tour, type TourPage } from "../design-system/pocket";
import { PLAN } from "../lib/plan";
import type { PetView } from "../state/pet";
import { closeWelcome } from "../state/welcome";
import { isNamed } from "../lib/pet";
import { PetLineup } from "./pet/AdoptPet";
import { lookOf } from "./pet/look";

/** Five short pages about the app and the pet. Kayla's ends at choosing the pet, Jan's at joining it. */
function pagesFor({ world, state }: PetView): TourPage[] {
  const { athlete, partner, picksPet } = PLAN;
  const pet = world && state && !world.pet.departedAt ? world.pet : null;
  return [
    {
      title: `Hi ${athlete}!`,
      art: <PixelSprite look={{ species: "bunny", stage: "egg" }} scale={5} crop={EGG_CROP} />,
      text: `Your workout for the day is always on the Today tab. Route has the week, the calendar and the whole plan, and the ${athlete} tab has everything to look up. In the middle of the bar lives a pixel pet that you and ${partner} raise together.`,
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
        { icon: "ribbon", title: "Win ribbons", text: "Full weeks, long runs and races earn them. They buy the rarest things." },
      ],
      foot: "Steady beats perfect. A missed day never shrinks your pet.",
    },
    {
      title: "Stop by every day",
      text: "A minute is plenty:",
      points: [
        { icon: "kibble", title: "Feed and cuddle it", text: "There's free kibble every day. Tap your pet for a cuddle." },
        { icon: "plate", title: "Fill the little plate", text: "Friends drop by for it, and leave coins behind." },
        { icon: "bag", title: "Going away?", text: "Book the pet sitter in the shop for a week." },
      ],
      foot: "After about four days without food it goes to stay with a friend. Food and hugs bring it home.",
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
  const living = pet.world && !pet.world.pet.departedAt ? pet.world.pet : null;
  const finish = () => {
    closeWelcome();
    location.hash = "pet";
  };
  return (
    <Tour
      label="Welcome guide"
      pages={pagesFor(pet)}
      done={living ? `Visit ${isNamed(living) ? living.name : "the little one"}` : PLAN.picksPet ? "Choose the pet" : "Go to the Pet tab"}
      onDone={finish}
      onClose={closeWelcome}
    />
  );
}
