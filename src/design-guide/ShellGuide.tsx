import { useState } from "react";
import { artCrop, PixelSprite } from "../design-system";
import { DataTable, IconButton, Pix, SaveLight, Segmented, SHELL_NAMES, ShellBar, ShellPicker, TabBar, type SaveState, type Shell, type TabItem } from "../design-system/pocket";
import logo from "../assets/logo.png";
import { Demo, PAL, Section } from "./kit";

/* The app shell: what holds every page. Built in plan 1. */

/** Head and shoulders, as the app shows the real pet in the tab. */
const face = <PixelSprite look={PAL} anim="idle" scale={2} crop={artCrop(8, 8, 24, 24)} />;
export const APP_TABS: TabItem[] = [
  { id: "today", label: "Today", icon: <Pix name="sun" /> },
  { id: "route", label: "Route", icon: <Pix name="signpost" /> },
  { id: "pet", label: "Mochi", icon: face, raised: true, badge: true },
  { id: "garden", label: "Garden", icon: <Pix name="flower" /> },
  { id: "kayla", label: "Kayla", icon: <Pix name="person" /> },
];
const PAGES = ["week", "calendar", "plan"] as const;
const SAVES: SaveState[] = ["saving", "offline", "error"];

export function ShellGuide() {
  const [tab, setTab] = useState("route");
  const [page, setPage] = useState<(typeof PAGES)[number]>("week");
  const [save, setSave] = useState<SaveState | "none">("saving");
  const [shell, setShell] = useState<Shell>("teal");
  return (
    <Section id="shell" title="The app shell" lede="What holds every page: the header, the tab bar, the settings. Designed for a phone first; a wide screen is the same thing with more room.">
      <div className="dg-shell">
        <div className="dg-shell__phone" data-pk-shell={shell}>
          <ShellBar
            title="Road to SF"
            mark={<img src={logo} alt="" />}
            below={tab === "route" && <Segmented label="Pages of the Route tab" value={page} onChange={setPage} options={PAGES.map((p) => ({ id: p, label: p[0].toUpperCase() + p.slice(1) }))} />}
          >
            {save !== "none" && <SaveLight pill state={save} onRetry={() => setSave("saving")} />}
            <IconButton label="Activity" badge>
              <Pix name="bell" />
            </IconButton>
            <IconButton label="Your Pocket">
              <Pix name="pocket" />
            </IconButton>
          </ShellBar>
          <div className="dg-shell__page">
            <span className="pk-label">The page</span>
            <b>{tab === "route" ? page : tab}</b>
          </div>
          <TabBar items={APP_TABS} current={tab} onPick={setTab} />
        </div>
        <div className="dg-col">
          <DataTable
            header={["Part", "On a phone"]}
            rows={[
              ["Header", "The nameplate, then at most three things: the save light (only when there's something to say), the bell, settings. The color runs up under the notch."],
              ["Second row", "Only on a tab that holds a few pages. Route holds Week, Calendar and Plan."],
              ["Tab bar", "Five tabs at most, 44px or taller, pinned above the home bar. It steps aside while the keyboard is open. Tapping the tab you're on scrolls to the top."],
              ["Wide screen", "The tabs move into the header as a compact bar. Nothing else changes."],
            ]}
          />
          <div className="dg-row">
            <span className="pk-label">Save light</span>
            <Segmented label="Save light" value={save} onChange={setSave} options={[{ id: "none", label: "Quiet" }, ...SAVES.map((s) => ({ id: s, label: s[0].toUpperCase() + s.slice(1) }))]} />
          </div>
        </div>
      </div>

      <div className="dg-grid">
        <Demo name="ShellPicker" rule="Each of you picks a shell in Your Pocket (the settings button). It's saved with your account. Gold isn't offered: it's earned with ribbons.">
          <ShellPicker value={shell} onChange={setShell} />
          <span className="pk-second">{SHELL_NAMES[shell]}</span>
        </Demo>
        <Demo name="TabBar, as a bar" rule="Inside the shell bar on a wide screen: words beside small pictures, nothing raised.">
          <div className="dg-shell__bar">
            <TabBar variant="bar" items={APP_TABS} current={tab} onPick={setTab} />
          </div>
        </Demo>
        <Demo name="SaveLight, as a pill" rule="In the shell bar. Hidden when everything is saved. On a phone it's only the light, except “Retry”, which is a button.">
          <div className="dg-shell__bar dg-row">
            {SAVES.map((s) => (
              <SaveLight key={s} pill state={s} onRetry={() => {}} />
            ))}
          </div>
        </Demo>
      </div>
      <p className="dg-note">
        Every page is a <code>Screen</code>. The header and tab bar carry <code>pk-scope</code> (Pocket's font and focus ring, no background).
      </p>
    </Section>
  );
}
