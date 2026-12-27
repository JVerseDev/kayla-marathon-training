import { APP_TABS } from "./ShellGuide";
import { useEffect, useState } from "react";
import { PET_CROP, PixelItem, PixelSprite } from "../design-system";
import { Button, Callout, CategoryTag, CheckStamp, DataTable, Divider, Meter, PIX_NAMES, Panel, Pix, ProgressTrack, Readout, SHELLS, SpeechBubble, TabBar, Wallet, type CatId } from "../design-system/pocket";
import { Demo, PAL, Section, copy } from "./kit";

/* Direction, color, type, shape, volume, shells and icons. */

const RULES: Array<[string, string]> = [
  ["The shell holds, the screen shows.", "Navigation and buttons are the shell: solid, in your shell color. Content sits on a warm cream screen in dark ink. Shell color means “you can press this”. Ink means “this is information”."],
  ["Pressable means chunky.", "Everything you can tap has a hard bottom lip that squashes when pressed. Nothing else has one, so you never have to guess."],
  ["Pixels are alive, UI is still.", "Only pixel art moves by itself. The interface moves only in answer to a touch."],
  ["Calm days, loud wins.", "Training screens are quiet and easy to read. The pet, the shop, games and rewards get darker frames, bounce and sound."],
  ["Effort is the only key.", "Everything is earned by the plan, steps and rest. Rest counts like running, nobody is compared, and nothing is lost for good."],
];

const REFS = [
  ["Neko Atsume", "Put things out, come back to see who came. A book of visitors and keepsakes. No pressure.", "Visitors that come at random. Nothing to do with your own effort."],
  ["Stardew Valley", "Warm, detailed pixel craft. Characters with likes and gifts. Seasons.", "Dense wooden menus. Long sessions."],
  ["Animal Crossing", "Soft rounded shapes. Real time, weather and seasons. Letters.", "Daily chores that punish you for being away."],
];

const PAGES = [
  ["Today", "The Start Line", "calm"],
  ["Week, Calendar, Plan", "The Route", "calm"],
  ["Pet", "Home", "loud"],
  ["Shop", "The Corner Shop", "loud"],
  ["Friends", "The Guest Book", "loud"],
  ["Road", "The Long Way Home", "loud"],
  ["Mini-games", "The Arcade", "loud"],
  ["Garden", "The Yard Notebook", "calm"],
  ["Kayla / Jan", "The Locker", "calm"],
];

export function Direction() {
  return (
    <Section id="direction" title="Direction">
      <div className="dg-hero">
        <div>
          <span className="pk-label">Pocket · design system and creative direction</span>
          <h1>A small, well-loved handheld.</h1>
          <p>You each carry one. Inside lives one pet and its home. Your training is what powers it. The app's frame is the device's shell, and everything you read is on its screen.</p>
        </div>
        <Panel volume="loud" className="dg-hero__pet">
          <SpeechBubble>Bloop! Ready when you are.</SpeechBubble>
          <PixelSprite look={PAL} anim="idle" scale={3} crop={PET_CROP} label="A capybara, the pet in these examples" />
          <Wallet coins={128} ribbons={3} />
        </Panel>
      </div>

      <h3 className="dg-h3">Five rules</h3>
      <div className="dg-grid dg-rules">
        {RULES.map(([title, text]) => (
          <Panel key={title} className="dg-rule">
            <h3>{title}</h3>
            <p>{text}</p>
          </Panel>
        ))}
      </div>

      <h3 className="dg-h3">Three voices</h3>
      <div className="dg-grid">
        <Panel className="dg-voice">
          <span className="pk-label">The manual · Nunito</span>
          <span style={{ font: "var(--pk-t-body-l)" }}>3.0 mi easy at a relaxed pace. Keep it conversational.</span>
          <span className="dg-note">Body text, instructions, anything longer than a line.</span>
        </Panel>
        <Panel className="dg-voice">
          <span className="pk-label">The readout · Fredoka</span>
          <Readout value="14.2" unit="mi" />
          <span className="dg-note">Numbers and calm headings. Every digit in the app.</span>
        </Panel>
        <Panel className="dg-voice" volume="loud">
          <span className="pk-label">The game talking · Pixelify Sans</span>
          <span style={{ font: "var(--pk-hud-l)" }}>A friend dropped by!</span>
          <span className="dg-note">The pet, the shop, loud titles and buttons. Its digits look alike, so numbers always fall back to the readout.</span>
        </Panel>
      </div>

      <h3 className="dg-h3">References</h3>
      <DataTable header={["Reference", "Taken", "Left out"]} rows={REFS} />

      <h3 className="dg-h3">A name for every page</h3>
      <DataTable header={["Page", "Concept", "Volume"]} rows={PAGES} />
      <p className="dg-note">Each page gets its own plan later. The concept name is what that plan designs toward.</p>
    </Section>
  );
}

/* ---------- color ---------- */

const RAMPS: Array<[string, string[]]> = [
  ["cream", ["50", "100", "200", "300", "400"]],
  ["ink", ["300", "500", "600", "800", "900"]],
  ["plum", ["300", "500", "600", "700", "800", "900"]],
  ...["teal", "berry", "butter", "sky", "grape", "peach", "leaf", "coral", "gold", "stone"].map((r): [string, string[]] => [r, ["100", "300", "500", "700", "900"]]),
];
const ROLES: Array<[string, string]> = [
  ["--pk-screen", "The page: the handheld's lit screen"],
  ["--pk-panel", "Cards, sheets, dialogs"],
  ["--pk-inset", "Wells: inputs, tracks, panels inside a panel"],
  ["--pk-edge", "The calm frame around a panel"],
  ["--pk-outline", "Frames of pressable and loud things"],
  ["--pk-ink", "Text"],
  ["--pk-ink-2", "Secondary text"],
  ["--pk-ink-3", "Captions and labels"],
  ["--pk-shell", "Primary button, selected tab, progress"],
  ["--pk-shell-lip", "The lip under anything in shell color"],
  ["--pk-shell-soft", "Selected rows, soft buttons"],
  ["--pk-shell-text", "Links and numbers in shell color"],
  ["--pk-good", "Done, saved"],
  ["--pk-miss", "Missed, failed, destructive"],
  ["--pk-coin", "Coins: the everyday currency"],
  ["--pk-ribbon", "Ribbons: earned only by training"],
  ["--pk-new", "“Something new” dots and tags"],
];
const CATS: CatId[] = ["easy", "long", "quality", "recovery", "pilates", "rest", "race"];

/** Reads any CSS color the browser can work out, as numbers. */
function rgbOf(value: string): [number, number, number] {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = value;
  g.fillRect(0, 0, 1, 1);
  const d = g.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}
const lum = ([r, g, b]: number[]) => {
  const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
function contrast(el: HTMLElement, text: string, back: string) {
  el.style.color = `var(${text})`;
  el.style.backgroundColor = `var(${back})`;
  const s = getComputedStyle(el);
  const [a, b] = [lum(rgbOf(s.color)), lum(rgbOf(s.backgroundColor))];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
const PAIRS: Array<[string, string, string, number]> = [
  ["Text on the screen", "--pk-ink", "--pk-screen", 4.5],
  ["Secondary text on a panel", "--pk-ink-2", "--pk-panel", 4.5],
  ["Captions on a panel", "--pk-ink-3", "--pk-panel", 4.5],
  ["Captions in a well", "--pk-ink-3", "--pk-inset", 4.5],
  ["Text on the shell color", "--pk-on-shell", "--pk-shell", 4.5],
  ["Shell-colored text on the screen", "--pk-shell-text", "--pk-screen", 4.5],
  ["Shell-colored text on its soft fill", "--pk-shell-text", "--pk-shell-soft", 4.5],
  ["Text on a danger button", "--pk-on-shell", "--pk-miss", 4.5],
  ["Error text on its fill", "--pk-miss-ink", "--pk-miss-soft", 4.5],
  ["Done text on its fill", "--pk-good-ink", "--pk-good-soft", 4.5],
  ...CATS.map((c): [string, string, string, number] => [`Workout tag: ${c}`, `--pk-cat-${c}-ink`, `--pk-cat-${c}-soft`, 4.5]),
  ["A frame against the screen", "--pk-outline", "--pk-screen", 3],
];

/** Text contrast for the theme and shell picked at the top. `watch` changes when either does. */
function Contrast({ watch }: { watch: string }) {
  const [rows, setRows] = useState<Array<[string, number, number]>>([]);
  useEffect(() => {
    const probe = document.createElement("span");
    document.querySelector(".dg")!.appendChild(probe);
    setRows(PAIRS.map(([name, text, back, need]) => [name, contrast(probe, text, back), need]));
    probe.remove();
  }, [watch]);
  return (
    <DataTable
      header={["Pair", "Contrast", "Needs", ""]}
      numeric={[1, 2]}
      rows={rows.map(([name, got, need]) => [name, got.toFixed(1), `${need}`, got >= need ? <span className="dg-pass">Pass</span> : <span className="dg-fail">Too low</span>])}
    />
  );
}

export function Color({ watch }: { watch: string }) {
  return (
    <Section id="color" title="Color" lede="One set of warm ramps for the interface and the pixel art, so a button and the pet finally look like they belong together. Tap a swatch to copy its token.">
      <h3 className="dg-h3">Palette</h3>
      <div className="dg-col">
        {RAMPS.map(([ramp, steps]) => (
          <div className="dg-ramp" key={ramp}>
            <span>{ramp}</span>
            {steps.map((s) => {
              const token = `--pk-${ramp}-${s}`;
              const dark = (ramp === "plum" && s !== "300") || (ramp !== "cream" && Number(s) >= 700) || (ramp === "ink" && Number(s) >= 500);
              return (
                <button key={s} type="button" className="dg-sw" style={{ background: `var(${token})`, color: dark ? "var(--pk-cream-50)" : "var(--pk-ink-900)" }} onClick={() => copy(`var(${token})`)} title={token}>
                  {s}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p className="dg-note">
        Steps: <b>100</b> tint, <b>300</b> soft, <b>500</b> base, <b>700</b> deep (lips), <b>900</b> ink (text in that color). Views never use a ramp directly: they use a role.
      </p>

      <h3 className="dg-h3">Roles</h3>
      <div className="dg-grid">
        {ROLES.map(([token, use]) => (
          <div className="dg-role" key={token}>
            <i style={{ background: `var(${token})` }} />
            <div>
              <b>{token}</b>
              <span>{use}</span>
            </div>
          </div>
        ))}
      </div>

      <h3 className="dg-h3">Workout colors</h3>
      <div className="dg-row">
        {CATS.map((c) => (
          <CategoryTag key={c} cat={c} />
        ))}
      </div>
      <p className="dg-note">
        Same meanings as today (speed shares quality's color, strength shares Pilates'), now taken from the shared palette. A workout color is never used for decoration. Each has three tokens: <code>--pk-cat-easy</code>, <code>-soft</code>, <code>-ink</code>.
      </p>

      <h3 className="dg-h3">Contrast, for the theme and shell picked above</h3>
      <Contrast watch={watch} />
      <p className="dg-note">Text on a shell color is always dark ink, never white, so every shell stays readable.</p>
    </Section>
  );
}

/* ---------- type ---------- */

const PAGE_TYPE: Array<[string, string]> = [
  ["--pk-t-hero", "Easy Run"],
  ["--pk-t-title-l", "This week"],
  ["--pk-t-title-m", "Fuel for today"],
  ["--pk-t-title-s", "Long Base Run"],
  ["--pk-t-body-l", "Smooth and steady. Walk the hills if you need to."],
  ["--pk-t-body", "Smooth and steady. Walk the hills if you need to."],
  ["--pk-t-small", "Saved a moment ago"],
];
const HUD_TYPE: Array<[string, string]> = [
  ["--pk-hud-l", "The Corner Shop"],
  ["--pk-hud-m", "A friend dropped by!"],
  ["--pk-hud-s", "Junior · day 12"],
];

export function Type() {
  return (
    <Section id="type" title="Type" lede="Two scales. The page scale is for reading. The HUD scale is for the shell, the room and games.">
      <div className="dg-grid dg-grid--2">
        <Panel title="Page scale">
          <div className="dg-type">
            {PAGE_TYPE.map(([token, text]) => (
              <FragmentRow key={token} token={token} text={text} />
            ))}
            <code>--pk-t-num</code>
            <div>
              <Readout value="5.0" unit="mi" />
            </div>
            <code>--pk-t-label</code>
            <div className="pk-label">This week · Dec 21 – 27</div>
          </div>
        </Panel>
        <Panel title="HUD scale" volume="loud">
          <div className="dg-type">
            {HUD_TYPE.map(([token, text]) => (
              <FragmentRow key={token} token={token} text={text} />
            ))}
          </div>
          <Divider />
          <p className="dg-note">
            Type tokens are whole <code>font</code> values: <code>font: var(--pk-t-title-m)</code>. Numbers line up in columns everywhere (<code>tabular-nums</code>). The pixel font is never smaller than 13px.
          </p>
        </Panel>
      </div>
    </Section>
  );
}
function FragmentRow({ token, text }: { token: string; text: string }) {
  return (
    <>
      <code>{token}</code>
      <div style={{ font: `var(${token})` }}>{text}</div>
    </>
  );
}

/* ---------- shape and depth ---------- */

export function Shape() {
  return (
    <Section id="shape" title="Shape and depth" lede="Soft corners, clear frames, and hard lips in place of blurry shadows. The only soft shadow is under things that float over the screen.">
      <div className="dg-grid">
        <Demo name="Corners" rule="Small for chips and wells, medium for buttons and tiles, large for panels, extra large for sheets and the tab bar.">
          <div className="dg-row">
            {[
              ["s · 8", "var(--pk-r-s)"],
              ["m · 14", "var(--pk-r-m)"],
              ["l · 20", "var(--pk-r-l)"],
              ["xl · 28", "var(--pk-r-xl)"],
            ].map(([name, r]) => (
              <span key={name} className="dg-box" style={{ borderRadius: r }}>
                {name}
              </span>
            ))}
          </div>
        </Demo>
        <Demo name="Lips" rule="A lip says “press me”. Small on chips, medium on calm buttons, large on loud ones. It collapses when pressed.">
          <div className="dg-row dg-row--end">
            {[
              ["s · 2", "2px"],
              ["m · 3", "3px"],
              ["l · 5", "5px"],
            ].map(([name, l]) => (
              <span key={name} className="dg-box" style={{ borderRadius: "var(--pk-r-m)", boxShadow: `0 ${l} 0 0 var(--pk-outline)`, marginBottom: l }}>
                {name}
              </span>
            ))}
          </div>
        </Demo>
        <Demo name="Stepped corners" volume="loud" rule="Pixel corners, for the game speaking: speech bubbles and scene panels. Never on training screens.">
          <div className="dg-row">
            <SpeechBubble>Nom nom!</SpeechBubble>
            <Panel stepped size="sm">
              <span className="pk-game">A stepped panel</span>
            </Panel>
          </div>
        </Demo>
        <Demo name="Frames and rules" rule="Calm panels have a soft frame and lie flat. A dotted rule separates rows inside a panel.">
          <Panel size="sm">
            <span>Calm panel</span>
            <Divider />
            <span className="pk-muted">Second row</span>
          </Panel>
        </Demo>
      </div>
    </Section>
  );
}

/* ---------- volume ---------- */

function MiniScreen({ loud }: { loud?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <div className="dg-phone" data-pk-volume={loud ? "loud" : "calm"}>
      <span className="pk-label">{loud ? "Loud: the pet, shop, games, rewards" : "Calm: Today, Week, Calendar, Plan"}</span>
      <Panel title={loud ? "Yuzu is hungry" : "Easy Run"}>
        {loud ? (
          <Meter icon={<PixelItem id="tummy" scale={1} />} label="Tummy" value={30} color="var(--pk-peach-500)" />
        ) : (
          <>
            <div className="dg-row">
              <CheckStamp state={done ? "done" : "todo"} color="var(--pk-cat-easy)" onToggle={() => setDone(!done)} label="Mark complete" />
              <CategoryTag cat="easy" />
              <span className="pk-muted">3.0 mi</span>
            </div>
            <ProgressTrack value={0.4} label="Week mileage" />
          </>
        )}
        <div className="dg-row">
          <Button variant="primary">{loud ? "Feed" : "Log it"}</Button>
          <Button variant="quiet">{loud ? "Shop" : "Details"}</Button>
        </div>
      </Panel>
      {loud && <Callout tone="win" icon={<PixelItem id="gift" scale={1} />}>A gift is waiting!</Callout>}
    </div>
  );
}

export function VolumeSection() {
  return (
    <Section id="volume" title="Volume" lede="One world at two volumes. The same components get darker frames, a lip, bigger bounce and the game's own font when a part of the screen is loud.">
      <div className="dg-grid dg-grid--2">
        <MiniScreen />
        <MiniScreen loud />
      </div>
      <p className="dg-note">
        Set <code>data-pk-volume="loud"</code> on a container (<code>Screen</code>, <code>Panel</code> and <code>Sheet</code> take a <code>volume</code> prop). It changes frame color and width, lip depth, how far things pop, and the title and button fonts. Never style a component louder by hand.
      </p>
    </Section>
  );
}

/* ---------- shells ---------- */

const SHELL_NOTE: Record<string, string> = { teal: "Default", berry: "Pick", butter: "Pick", sky: "Pick", grape: "Pick", gold: "Earned: Champion" };

export function Shells() {
  return (
    <Section id="shells" title="Shells" lede="The handheld's color. Each of you picks your own, in light or dark. A few are earned in the game, like collecting console colors.">
      <div className="dg-grid">
        {SHELLS.map((s) => (
          <div key={s} className="dg-phone" data-pk-shell={s}>
            <div className="dg-row" style={{ justifyContent: "space-between" }}>
              <b style={{ font: "var(--pk-t-title-s)", textTransform: "capitalize" }}>{s}</b>
              <span className="pk-label">{SHELL_NOTE[s]}</span>
            </div>
            <div className="dg-row">
              <Button variant="primary">Log it</Button>
              <Button variant="soft">Details</Button>
              <span style={{ color: "var(--pk-shell-text)", font: "var(--pk-t-title-m)" }}>14.2</span>
            </div>
            <ProgressTrack value={0.6} label="Progress" />
          </div>
        ))}
      </div>
      <p className="dg-note">
        Set <code>data-pk-shell</code> on <code>&lt;html&gt;</code>. Only the five <code>--pk-shell-*</code> steps change; workout colors, coins, ribbons and the pet never do. More earned shells can come later, one per finished race.
      </p>
    </Section>
  );
}

/* ---------- icons ---------- */

const ITEMS = ["coin", "heart", "tummy", "glow", "flame", "shoe", "ticket", "gift", "chest", "chestopen", "soap", "shop", "hanger", "ball", "bag", "letter", "sitter", "bell", "paw"];

export function Icons() {
  return (
    <Section id="icons" title="Icons" lede="Three sets, each with one job. Tap one to copy its name.">
      <h3 className="dg-h3">Pixel icons: navigation and anything loud</h3>
      <div className="dg-icons">
        {PIX_NAMES.map((n) => (
          <button key={n} type="button" className="dg-icon" onClick={() => copy(`<Pix name="${n}" />`)}>
            <Pix name={n} scale={2} />
            {n}
          </button>
        ))}
      </div>
      <p className="dg-note">16×16, one color (the text color around them), whole-number scale only. The ribbon and gold star keep their own colors, like the coin.</p>
      <Demo name="TabBar" rule="The handheld's button row. Five tabs at most on a phone, one of them raised: the pet. Nothing may sit behind the raised button: whatever is pinned above the bar starts at --pk-dock. See it in place under “The app shell”.">
        <div style={{ maxWidth: 400, paddingTop: 30 }}>
          <TabBar current="today" onPick={() => {}} items={APP_TABS} />
        </div>
      </Demo>

      <h3 className="dg-h3">Pixel items: things in the game</h3>
      <div className="dg-icons">
        {ITEMS.map((id) => (
          <button key={id} type="button" className="dg-icon" onClick={() => copy(`<PixelItem id="${id}" />`)}>
            <PixelItem id={id} scale={2} />
            {id}
          </button>
        ))}
      </div>
      <p className="dg-note">Full color, drawn in code (<code>pixel/items.ts</code>). Food, outfits and room pieces are drawn the same way.</p>
    </Section>
  );
}
