import { useEffect, useState } from "react";
import { Screen, Segmented, ShellBar, SHELLS, Switch, Toast, type Shell } from "../design-system/pocket";
import { useSounds } from "../state/sound";
import { Color, Direction, Icons, Shape, Shells, Type, VolumeSection } from "./Foundations";
import { Moments } from "./Moments";
import { Notes } from "./Notes";
import { PeopleParts } from "./PeopleParts";
import { Controls, Data, Game, Overlays } from "./Parts";
import { ShellGuide } from "./ShellGuide";
import { useCopied } from "./kit";
import { GAME_SECTIONS, GamePlan } from "./game/GamePlan";

const SECTIONS: Array<[string, string]> = [
  ["direction", "Direction"],
  ["color", "Color"],
  ["type", "Type"],
  ["shape", "Shape"],
  ["volume", "Volume"],
  ["shells", "Shells"],
  ["icons", "Icons"],
  ["shell", "App shell"],
  ["controls", "Controls"],
  ["overlays", "Sheets"],
  ["data", "Showing things"],
  ["people", "People"],
  ["game", "Game pieces"],
  ["moments", "Motion and sound"],
  ["pages", "Page notes"],
];

type Tab = "design" | "game";
/** The Game plan's sections all start with `g-`, so a link to one opens the right tab. */
const tabOf = (hash: string): Tab => (hash.startsWith("#g-") ? "game" : "design");

/**
 * Two tabs in the theme and shell picked at the top. Design guide: the direction, then every token and component.
 * Game plan: GAME.md drawn out, with sketches to play with.
 */
export function Guide() {
  const [dark, setDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  const [shell, setShell] = useState<Shell>("teal");
  const [speed, setSpeed] = useState("1");
  const [tab, setTab] = useState<Tab>(() => tabOf(location.hash));
  const copied = useCopied();
  useSounds();

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = dark ? "dark" : "light";
    root.dataset.pkShell = shell;
    root.style.setProperty("--pk-speed", speed);
  }, [dark, shell, speed]);

  useEffect(() => {
    const go = () => setTab(tabOf(location.hash));
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  // The other tab's sections aren't on the page until it's open, so go to the linked one once they are.
  useEffect(() => {
    const el = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (el) el.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [tab]);

  return (
    <Screen className="dg">
      <div className="dg-top">
        <ShellBar title="Pocket">
          <nav className="dg-tabs" aria-label="Parts of the guide">
            <a href="#direction" aria-current={tab === "design" ? "page" : undefined}>
              Design guide
            </a>
            <a href="#g-loop" aria-current={tab === "game" ? "page" : undefined}>
              Game plan
            </a>
          </nav>
        </ShellBar>
        <div className="dg-tools">
          <Switch checked={dark} onChange={setDark}>
            Night
          </Switch>
          <span>
            <span className="pk-label">Shell</span>
            <span className="dg-shells" role="group" aria-label="Shell color">
              {SHELLS.map((s) => (
                <button key={s} type="button" aria-pressed={s === shell} aria-label={s} title={s} style={{ background: `var(--pk-${s}-500)` }} onClick={() => setShell(s)} />
              ))}
            </span>
          </span>
          <span>
            <span className="pk-label">Speed</span>
            <Segmented label="Speed" value={speed} onChange={setSpeed} options={[{ id: "0.5", label: "½×" }, { id: "1", label: "1×" }, { id: "2", label: "2×" }]} />
          </span>
        </div>
        <nav className="dg-nav" aria-label="Sections of the guide">
          {(tab === "game" ? GAME_SECTIONS : SECTIONS).map(([id, label]) => (
            <a key={id} href={`#${id}`}>
              {label}
            </a>
          ))}
        </nav>
      </div>
      <main className="dg-main">
        {tab === "game" ? (
          <GamePlan />
        ) : (
          <>
            <Direction />
            <Color watch={`${dark} ${shell}`} />
            <Type />
            <Shape />
            <VolumeSection />
            <Shells />
            <Icons />
            <ShellGuide />
            <Controls />
            <Overlays />
            <Data />
            <PeopleParts />
            <Game />
            <Moments />
            <Notes />
          </>
        )}
      </main>
      {copied && (
        <div className="dg-copied">
          <Toast>Copied {copied}</Toast>
        </div>
      )}
    </Screen>
  );
}
