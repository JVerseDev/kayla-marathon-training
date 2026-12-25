import { Icon, IconButton } from "../../design-system";
import { play, setSound, useSoundOn } from "../../state/sound";
import type { Who } from "../../data/petSounds";

/** Turns the pet's sounds on or off on this phone. Turning them on, the pet says hello. */
export function SoundButton({ who, onDone }: { who: Who; onDone?: () => void }) {
  const on = useSoundOn();
  return (
    <IconButton
      className="pet-sound"
      label={on ? "Turn the sound off" : "Turn the sound on"}
      onClick={() => {
        setSound(!on);
        if (!on) play(who.stage === "egg" ? "knock" : "voice", { who });
        onDone?.();
      }}
    >
      {on ? <Icon.Sound /> : <Icon.SoundOff />}
    </IconButton>
  );
}
