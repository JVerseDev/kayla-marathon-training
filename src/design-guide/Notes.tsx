import { Panel } from "../design-system/pocket";
import { Section } from "./kit";

/* What each page is about. */

const NOTES: Array<[string, string, string]> = [
  ["The Start Line", "Today", "One question answered at a glance: what do I do today? The big readout, one primary button, and the pet out by the bridge. Built."],
  ["The Route", "Week, Calendar, Plan", "The season as a road you can see the end of. Stamps for done days, phase colors as stretches of the road. Built."],
  ["Home", "Pet", "The room fills the screen. Your pet lives there and, once you have it, in the yard next door; friends come and go. Meters and care sit under the room. Built."],
  ["The Corner Shop", "Shop", "A place with a keeper, not a list. Shelves by kind, a daily special, a ribbon shelf that grows each month. Built."],
  ["The Guest Book", "Friends", "Who has visited, what they like, what they left. Silhouettes for the ones still to meet. Built."],
  ["The Long Way Home", "Road", "Your miles as a loop around California, one postcard per stop, ending back in San Francisco on race day. Built."],
  ["The Arcade", "Mini-games", "One machine a day pays, all seven can be played. Lights for how good you are, stars for the day, trophies for the shelf. Built."],
  ["The Sticker Book", "Stickers, quests", "An album of your pet growing up: every sticker keeps it as it was that day. The week's three team quests on top. Built."],
  ["The Yard Notebook", "Garden", "The hand-drawn notebook, unchanged, inside a Pocket frame. Every finished week also plants a flower in the yard and fills the vase on the shelf. Built."],
  ["The Party", "Birthdays", "The pet brings a cake, your friends come in, and the other one's card opens. Then the day stays dressed up: balloons, hats, and the yard's gate open. Built."],
  ["Kayla and Jan", "Pet", "You two as pixel people, at special moments only: behind the egg when it hatches, under the fireworks of the new year, at birthday parties, around both races, at the finish line, and when the pet comes home. Built."],
  ["The Locker", "Kayla / Jan", "The race on top, then one card per topic that opens as a sheet, so nothing scrolls sideways. Under it: account, birthdays and the backup. Built."],
];

export function Notes() {
  return (
    <>
      <Section id="pages" title="Page notes" lede="The idea behind each page, in two sentences.">
        <Panel variant="inset" title="Phone first, on every page">
          <p style={{ margin: 0 }}>
            Design at 375px wide first and make it good there. A wider screen is the same design with more room. Main actions sit in the lower half, within thumb reach. Touch targets are 44px or more. Nothing depends on hover. Leave room for the notch and the home bar, and check each page as an iPhone Home Screen app, with the keyboard open where there's a field.
          </p>
        </Panel>
        <div className="dg-grid">
          {NOTES.map(([concept, page, note]) => (
            <Panel key={concept}>
              <span className="pk-label">{page}</span>
              <h3 className="pk-panel__title">{concept}</h3>
              <p style={{ margin: 0 }} className="pk-second">
                {note}
              </p>
            </Panel>
          ))}
        </div>
        <p className="dg-note">
          The game itself (friends, the room, the shop, ribbons, mini-games) is described in <code>GAME.md</code>.
        </p>
      </Section>
    </>
  );
}
