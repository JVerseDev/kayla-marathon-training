import { useState, type ReactNode } from "react";
import { PET_CROP, PixelSprite, type AnimId } from "../design-system";
import { DataTable, Panel, StatusPill } from "../design-system/pocket";
import { PAL } from "./kit";

/* The animation direction: what kinds of movement there are, how much each part of the app may use,
   and a map of what moves on every page and in the game, with the plan that builds it. */

const KINDS: string[][] = [
  ["Answer", "Something you touched responds: a lip squashes, a switch slides, a stamp lands", "Everywhere", "80 to 220 ms", "Smooth, no bounce"],
  ["Arrive and leave", "Something comes onto the screen or goes: a sheet, a toast, a new page", "Everywhere", "220 ms", "Smooth. It comes from where you tapped, and leaves the way it came"],
  ["Alive", "Pixel art moving by itself: the pet, friends, weather, lights", "Pixel art only", "Loops", "Whole frames, 6 to 12 pictures a second"],
  ["Celebrate", "An earned moment: coins, a ribbon, a finished week, a new friend", "Loud parts, or a win on a calm page", "0.4 to 1.5 s", "Bounce, a few flying pieces, one sound"],
];

const RULES: Array<[string, string]> = [
  ["Every movement has a job.", "It answers a touch, shows where something came from or went, shows that something is alive, or marks something earned. If it does none of these, it isn't animated."],
  ["Pixels step, the interface glides.", "Pixel art moves in whole frames and whole pixels. Buttons, sheets and bars move smoothly. Never the other way round."],
  ["Rewards fly home.", "Coins and ribbons travel to the wallet, a sticker to its page, a keepsake to the shelf. That's how you learn where things are kept."],
  ["One thing at a time.", "On a calm page only one thing moves at once. In the game there is one thing to look at, plus quiet life around it."],
  ["Nothing makes you wait.", "Anything longer than half a second can be skipped with a tap. A result you waited for shows first and celebrates after."],
  ["Gentle, always.", "No shaking screens, no flashing, no loops on calm pages except a loader. A “no” is a small head-shake, never red."],
];

const BUDGET: string[][] = [
  ["Longest movement", "220 ms (a bar may fill in 700 ms)", "420 ms pop. Celebrations up to 1.5 s. Full-screen scenes wait for a tap"],
  ["Bounce", "Only the press squash", "Yes"],
  ["Flying pieces", "None", "Up to 9"],
  ["Moving by itself", "Only pixel art, a loader, the save light", "Pixel art"],
  ["Sound", "None", "One soft sound per moment"],
  ["A win", "Borrows the loud column for that one moment, then the page is calm again", "—"],
];

const done = (text: string) => <StatusPill status="complete">{text}</StatusPill>;
const now = <StatusPill status="progress">In the app today</StatusPill>;
const plan = (n: number) => <StatusPill status="upcoming">Plan {n}</StatusPill>;

const APP: ReactNode[][] = [
  ["Everywhere", "A press squashes the lip. Switches slide, chips fill, the save light blinks and turns green", "Answer", done("In the components")],
  ["Everywhere", "Sheets rise from the bottom, dialogs pop, a toast rises and leaves by itself", "Arrive", done("In the components")],
  ["Tabs", "The new page fades up a few pixels. The tab's icon hops once. A new dot pops in once and then sits still", "Arrive", done("In the app")],
  ["Today", "Logging: the stamp drops onto the workout, the miles count up, the week's bar fills, then the pet hops by the bridge", "Answer, then celebrate", done("In the app")],
  ["Today", "The bay: water, clouds, rain and snow move by themselves, and the pet lives there quietly", "Alive", done("In the app")],
  ["Check-in", "Pips fill up to your pick from left to right", "Answer", done("In the app")],
  ["Week", "Finishing a week: the seven stamps land one after another, then the week's status flips", "Celebrate", done("In the app")],
  ["Week, Calendar", "The week or month slides in from the side you're going to", "Arrive", done("In the app")],
  ["Plan", "The pet's face walks along the season chart to this week when the page opens", "Alive", done("In the app")],
  ["Garden", "New flowers grow on the paper, and the bouquet celebration plays, both as they always did. The frame around the paper holds still", "Celebrate", done("In the app")],
  ["Feed", "A high-five claps once with a small burst", "Answer", plan(10)],
  ["Welcome guide", "Pages slide; the pixel art on each page is alive", "Arrive", plan(10)],
];

const GAME: ReactNode[][] = [
  ["The pet", "Over thirty movements of its own, chosen by mood, time of day and weather", "Alive", now],
  ["The pet", "Eating, cuddles with hearts, a bath with bubbles", "Answer", now],
  ["The pet", "Six tricks, one after another as it grows. It does one when you ask, now and then by itself, and in place of a cuddle once today's are used up. A new one is shown off once on each phone", "Answer", done("In the app")],
  ["The room", "Light changes through the day, weather shows in the window, string lights twinkle", "Alive", done("In the app")],
  ["The room", "Placing a piece: free spots blink, the piece drops with a squash and a puff of dust", "Answer", done("In the app")],
  ["The room", "Feeding: the food lands in the bowl, the pet walks over, the meter fills one segment at a time", "Answer", done("In the app")],
  ["Friends", "Arriving: walks in from the side in whole steps, looks around, settles at the thing it likes", "Alive", done("In the app")],
  ["Friends", "Everyone stands, plays, rests and waves in its own way. In the box and the pool they sit behind the front edge; neighbors use a toy just like your pet does", "Alive", done("In the app")],
  ["Friends", "Leaving: it walks out, and leaves a pouch where it sat. One tap takes them all, and the coins fly", "Alive, then celebrate", done("In the app")],
  ["Friends", "Meeting someone new: the silhouette fills with color and the name is typed out", "Celebrate", done("In the app")],
  ["Guest Book", "Pages slide sideways under your thumb. The card of a friend rises like every sheet", "Arrive", done("In the app")],
  ["Corner Shop", "The keeper greets you once. A bought thing hops off the shelf, the wallet counts down, a “Yours” tag stamps on", "Answer", done("In the app")],
  ["Corner Shop", "Can't afford it yet: the price tag shakes its head, twice, small", "Answer", done("In the app")],
  ["Wallet", "Collecting rewards: coins fly out and the number counts up. Ribbons you earned drop into the room once on each phone and land with a squash", "Celebrate", done("In the app")],
  ["Toys", "The pet goes to its toys by itself: it bats the ball, sits in the box, splashes in the pool, naps on the cushion. Never while it's hungry, sad, weak or asleep", "Alive", done("In the app")],
  ["Rewards", "A chest opens and coins fly out. A sticker you earned lies loose on its page; a tap presses it on, a little crooked, and its coins fly. A finished quest pays with the same fan of coins", "Celebrate", done("In the app")],
  ["Road", "The pet walks the map from where it was when you last looked, three seconds at most, and a postcard turns over to its note", "Celebrate", done("In the app")],
  ["Arcade", "Ready, set, go. Treats pop as you catch them. At the end the stars land one by one, and a new light comes on. The machine in front plays itself while nobody does", "Celebrate", done("In the app")],
  ["Big scenes", "Growing up and the farewell stay as they are", "Celebrate", now],
  ["Big scenes", "Hatching: Kayla and Jan stand behind the egg, jump at every knock, cheer when it looks out and go down to it with open arms", "Celebrate", done("In the app")],
  ["New Year", "Three, two, one, then fireworks write the year over the yard. Kayla, Jan, the pet and its friends watch. A tap on the sky sets off another one", "Celebrate", done("In the app")],
  ["The finish line", "The runner comes through the ribbon and gets the medal, the one who cheered runs over for a hug. Confetti, the pet and its friends", "Celebrate", done("In the app")],
  ["Home from a friend's", "Kayla and Jan wait on both sides. The pet runs in, and they go down to it", "Celebrate", done("In the app")],
  ["Home", "Switching between the whole room and the close-up: the view steps in or out around the pet. In the close-up it follows the pet, one art pixel at a time", "Answer", done("In the app")],
  ["Big scenes", "Coming home after being away: the pet walks back in with its bag, once on each phone", "Celebrate", done("In the app")],
  ["Big scenes", "…and two friends walk it to the door: whoever it stayed with, and one more", "Celebrate", done("In the app")],
  ["The yard", "Stepping out and back in: the new picture wipes in from the side you're going to", "Arrive", done("In the app")],
  ["The yard", "Clouds drift, rain and fog pass over everything, the pond ripples, fireflies come out on clear nights", "Alive", done("In the app")],
  ["The yard", "The pet goes out and comes in by itself. Ask for a cuddle or a bath and it walks over to you first", "Alive, then answer", done("In the app")],
  ["The yard", "A flower for every finished week grows in the bed, one after another, once on each phone", "Celebrate", done("In the app")],
  ["Race week", "Every friend you've met walks in, one after another, under pixel confetti. A tap skips it", "Celebrate", done("In the app")],
];

const MOVES: Array<[string, AnimId[]]> = [
  ["By itself", ["idle", "yawn", "stretch", "look", "laze", "window"]],
  ["Answering you", ["happy", "cuddle", "eat", "bath", "spin"]],
  ["Getting around", ["walk", "run", "jump"]],
  ["Tricks", ["wave", "twirl", "bow", "dance", "dead", "moonwalk"]],
  ["Earned moments", ["warmup", "victory", "proud", "signature"]],
];

function PetMoves() {
  const [take, setTake] = useState<Record<string, number>>({});
  return (
    <>
      {MOVES.map(([group, anims]) => (
        <div key={group} className="dg-col">
          <span className="pk-label">{group}</span>
          <div className="dg-icons">
            {anims.map((a) => (
              <button key={a} type="button" className="dg-icon dg-icon--move" onClick={() => setTake({ ...take, [a]: (take[a] ?? 0) + 1 })} aria-label={`Play “${a}” again`}>
                <PixelSprite look={PAL} anim={a} take={take[a]} scale={2} crop={PET_CROP} />
                {a}
              </button>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

export function MotionDirection() {
  return (
    <>
      <h3 className="dg-h3">Four kinds of movement</h3>
      <DataTable header={["Kind", "What it is", "Where", "How long", "How it moves"]} rows={KINDS} />

      <h3 className="dg-h3">Six rules</h3>
      <div className="dg-grid dg-rules">
        {RULES.map(([title, text]) => (
          <Panel key={title} className="dg-rule">
            <h3>{title}</h3>
            <p>{text}</p>
          </Panel>
        ))}
      </div>

      <h3 className="dg-h3">How much each volume may move</h3>
      <DataTable header={["", "Calm", "Loud"]} rows={BUDGET} />
      <p className="dg-note">With “reduce motion” on: things arrive already in place, flying pieces are left out, pixel art shows its first frame, and full-screen scenes jump to their last step. A press still squashes, because that's feedback.</p>
    </>
  );
}

export function MotionMap() {
  return (
    <>
      <h3 className="dg-h3">What moves in the app</h3>
      <DataTable header={["Where", "What moves", "Kind", "Built"]} rows={APP} />

      <h3 className="dg-h3">What moves in the game</h3>
      <DataTable header={["Where", "What moves", "Kind", "Built"]} rows={GAME} />
      <p className="dg-note">
        This is the direction, not finished work. Each row is built in the page plan named beside it, with its timing added to the tokens above. Rows marked “In the app today” already exist and keep their timing.
      </p>

      <h3 className="dg-h3">The pet's movements today</h3>
      <p className="dg-note">
        A sample of what's already drawn for all eight animals (<code>pixel/motion.ts</code>). Tap one to play it again. Friends that share a pet's body get all of these for free; the ten road friends have their own standing, walking, playing, resting and waving.
      </p>
      <PetMoves />
    </>
  );
}
