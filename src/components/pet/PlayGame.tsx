import { useEffect, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { Button, Spinner } from "../../design-system";
import type { GameProps } from "./games/GameShell";

/** Opens a mini-game. The games are only downloaded when someone plays. */
export function PlayGame(props: GameProps) {
  const [Shell, setShell] = useState<ComponentType<GameProps>>();
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let here = true;
    setFailed(false);
    import("./games/GameShell").then(
      (m) => here && setShell(() => m.GameShell),
      () => here && setFailed(true),
    );
    return () => {
      here = false;
    };
  }, [tries]);
  if (Shell) return <Shell {...props} />;
  return createPortal(
    <div className="pet-game" role="dialog" aria-modal="true" aria-label={props.game.name}>
      <div className="pet-game__panel pet-game__panel--full" aria-live="polite">
        {failed ? (
          <>
            <h2>The game didn't load</h2>
            <p>Check your connection and try again. If it keeps happening, close the app and open it again.</p>
            <Button variant="primary" size="lg" block onClick={() => setTries(tries + 1)}>
              Try again
            </Button>
            <Button variant="ghost" size="lg" block onClick={props.onClose}>
              Not now
            </Button>
          </>
        ) : (
          <Spinner size={36} label={`Opening ${props.game.name}`} />
        )}
      </div>
    </div>,
    document.body,
  );
}
