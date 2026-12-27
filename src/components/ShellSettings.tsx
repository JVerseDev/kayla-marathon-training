import { FREE_SHELLS, Label, SaveLight, Segmented, SHELL_NAMES, Sheet, ShellPicker } from "../design-system/pocket";
import { GOLD_SHELL } from "../data/petRibbons";
import { DEMO } from "../lib/mode";
import { PROFILE_KEY, shellSaves } from "../state/log";
import { usePet } from "../state/pet";
import { retryAll, useSaveStatus } from "../state/sync";
import { useLook } from "../state/useTheme";

/** "Your Pocket": how the app looks for this person. The shell color and light or night. */
export function ShellSettings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { shell, setShell, mode, setMode } = useLook();
  // Gold is bought with ribbons in the Corner Shop, for both people at once. Picked once, it stays pickable.
  const gold = !!usePet().state?.owned.has(GOLD_SHELL) || shell === "gold";
  const status = useSaveStatus(PROFILE_KEY);
  return (
    <Sheet open={open} onClose={onClose} eyebrow="Settings" title="Your Pocket">
      <div className="pocket-set">
        <section>
          <Label>Shell color</Label>
          <ShellPicker value={shell} onChange={setShell} shells={gold ? [...FREE_SHELLS, "gold"] : FREE_SHELLS} />
          <p className="pk-second">{SHELL_NAMES[shell]}. Only you see your color.</p>
        </section>
        <section>
          <Label>Screen</Label>
          <Segmented
            label="Screen"
            value={mode ?? "auto"}
            onChange={(m) => setMode(m === "auto" ? null : m)}
            options={[
              { id: "auto", label: "Auto" },
              { id: "light", label: "Light" },
              { id: "dark", label: "Night" },
            ]}
          />
          <p className="pk-second">Auto follows your phone.</p>
        </section>
        {DEMO ? (
          <p className="pk-second">Kept in this browser.</p>
        ) : (
          <SaveLight state={status.state} idleText={shellSaves() ? "Saved with your account, on every phone" : "The color is kept on this phone for now"} onRetry={retryAll} />
        )}
      </div>
    </Sheet>
  );
}
