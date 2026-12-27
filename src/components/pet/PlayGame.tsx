import { useEffect, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { Button, Loader } from "../../design-system/pocket";
import type { GameProps } from "./games/GameShell";

/** Opens a round. The games are only downloaded when someone goes to the Arcade. */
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
    <div className="arcade-round pk-screen" data-pk-volume="loud" role="dialog" aria-modal="true" aria-label={props.game.name}>
      <div className="arcade-round__wait" aria-live="polite">
        {failed ? (
          <>
            <h2>The game didn't load</h2>
            <p>Check your connection and try again. If it keeps happening, close the app and open it again.</p>
            <Button variant="primary" size="lg" block onClick={() => setTries(tries + 1)}>
              Try again
            </Button>
            <Button size="lg" block onClick={props.onClose}>
              Not now
            </Button>
          </>
        ) : (
          <Loader size={8} label={`Opening ${props.game.name}`} />
        )}
      </div>
    </div>,
    document.body,
  );
}
