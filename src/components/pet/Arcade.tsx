import "../../arcade.css";
import { Suspense, lazy, useEffect, useMemo, useState, type ComponentType } from "react";
import { PixelItem, PixelStrip, tileStrip, type PetLook } from "../../design-system";
import { Button, Cabinet, IconButton, MachineButton, Pix, ProgressTrack, StarRow, TicketStub } from "../../design-system/pocket";
import { NEIGHBOR_LOOK } from "../../design-system/pixel/neighbors";
import { METALS } from "../../data/petCatalog";
import { FRIENDS } from "../../data/petFriends";
import { GAMES, gameById, type GameId } from "../../data/petGames";
import { STAR_TREATS, duetOn, lightsOf, starsOf, trophyId, twistOf } from "../../lib/arcade";
import { DOW, DOW_LONG } from "../../lib/dates";
import type { Twist } from "../../lib/games/core";
import { myDay, type PetState, type World } from "../../lib/pet";
import { bestOf, gameAfter, gameOn, played, roundItem } from "../../lib/petPlays";
import { seeded } from "../../lib/seeded";
import { petDo } from "../../state/pet";
import { usePlayground } from "../../state/playground";
import { PlayGame } from "./PlayGame";
import type { AttractProps } from "./games/Attract";
import type { Progress, RoundResult } from "./games/GameShell";
import { useLeave } from "./GuestBook";

// The games are only downloaded when someone comes here. Without a connection the screen shows the game's picture instead.
const Attract = lazy<ComponentType<AttractProps>>(() =>
  import("./games/Attract").then(
    (m) => ({ default: m.Attract }),
    () => ({ default: () => null }),
  ),
);

const TWIST_NAME: Record<Twist, string> = { plain: "Nothing special", wind: "Wind", gold: "Golden snacks", night: "Night" };
const colorOf = (id: GameId) => `var(--pk-${gameById(id)!.color}-500)`;

/** Who joins in on two of the machines today: a friend you've met, or a neighbor. Never one that looks like your own pet. */
function partnerOf(met: string[], look: PetLook, day: string) {
  const other = FRIENDS.filter((f) => NEIGHBOR_LOOK[f.id]?.species !== look.species);
  const known = other.filter((f) => met.includes(f.id));
  const from = known.length ? known : other.filter((f) => f.group === "neighbor");
  return from[Math.floor(seeded(`${day} joins in`) * from.length)].id;
}

/** The Arcade: a page of the Pet tab. Today's machine in front, the other six for fun, and the bar you two fill on Sundays. */
export function Arcade({ world, state, today, me, look, name, paused, onBack }: { world: World; state: PetState; today: string; me: string; look: PetLook; name: string; paused?: boolean; onBack: () => void }) {
  const test = usePlayground()?.arcade;
  const live = (test?.today && gameById(test.today)) || gameOn(today);
  const [picked, setPicked] = useState<GameId>();
  /** The round being played keeps its machine, also over midnight. */
  const [playing, setPlaying] = useState<{ id: GameId; fun: boolean } | null>(null);
  useLeave(() => !playing && onBack());
  const game = gameById(playing?.id ?? picked ?? live.id)!;
  const fun = playing?.fun ?? game.id !== live.id;
  const twist = test?.twist ?? twistOf(today);
  const can = myDay(world, me, today);
  const tickets = test?.today ? undefined : can.tickets;
  const lights = useMemo(() => new Map(GAMES.map((g) => [g.id, lightsOf(world.events, g.id, me)])), [world.events, me]);
  const on = (id: GameId) => test?.light ?? lights.get(id)!.on;
  const trophy = state.trophies.find((t) => t.game === game.id)!;
  const progress: Progress = { lights: on(game.id), stars: starsOf(world.events, game.id, me, today), best: bestOf(world.events, game.id, me, on(game.id)), metal: trophy.metal };
  const duet = duetOn(world, today);
  const both = world.home.members.length > 1;
  const singer = (id: string) => (id === me ? "you" : (world.home.members.find((m) => m.id === id)?.name ?? "the other phone"));
  const missing = duet?.voices.filter((v) => !v.in).map((v) => singer(v.id)).join(" and ");
  const { stars, best, strong, waits } = { ...progress, ...lights.get(game.id)! };
  const met = state.guests.met.join();
  const friend = useMemo(() => partnerOf(met.split(","), look, today), [met, look.species, today]); // eslint-disable-line react-hooks/exhaustive-deps
  // The same pet all along, so the show on the screen doesn't start over each time something changes.
  const key = JSON.stringify(look);
  const still = useMemo<PetLook>(() => JSON.parse(key), [key]);
  const week = [...GAMES].sort((a, b) => ((a.day - live.day + 7) % 7) - ((b.day - live.day + 7) % 7));
  useEffect(() => setPicked(undefined), [live.id]);

  const onFinish = (r: RoundResult) => petDo(r.fun ? "arcade" : "play", roundItem(r.game, r.treats, r.light, r.feat), r.coins);
  const none = tickets === 0;
  const next =
    test?.light ? "Set in the playground"
    : on(game.id) >= 5 ? "Every light is on!"
    : waits ? "The next light comes on with a strong round on another day"
    : strong ? `${3 - strong} more strong ${strong === 2 ? "round" : "rounds"} for the next light`
    : "";

  const note =
    none ? (can.stepsToTicket ? `${can.stepsToTicket.toLocaleString()} more steps for another ticket.` : `That was a lot of games! Tomorrow: ${gameAfter(today).name}.`)
    : fun || can.paidGames ? undefined
    : "Today's coins are won. Stars and lights still count.";

  return (
    <div className="home__main leaf arcade" data-pk-volume="loud">
      <div className="shop__top">
        <IconButton label="Back to the room" onClick={onBack}>
          <Pix name="prev" />
        </IconButton>
        <h1>The Arcade</h1>
        {tickets !== undefined && <TicketStub count={tickets} />}
      </div>
      <div className="leaf__page arcade__page">
        <Cabinet name={game.name} color={colorOf(game.id)} tag={fun ? "Just for fun" : "Today"} live={!fun} lights={on(game.id)} score={best > 0 && <>Best <b>{best}</b></>}>
          <span className="arcade__still" aria-hidden="true">
            <PixelItem id={game.icon} scale={3} />
          </span>
          <Suspense>
            <Attract key={game.id} game={game.id} day={today} setup={{ light: on(game.id), twist }} look={still} friend={friend} paused={!!playing || paused} />
          </Suspense>
        </Cabinet>
        <p className="arcade__how">
          <b>{game.how}</b> {on(game.id) >= 3 ? game.third : game.more}
        </p>
        <div className="arcade__week">
          <p>
            <small>This week</small>
            <b>{TWIST_NAME[twist]}</b>
            <span>{twist === "plain" ? "The game as you know it" : game.twist[twist]}</span>
          </p>
          <p>
            <small>Trophy</small>
            <span className="arcade__cup" data-none={!trophy.metal || undefined}>
              <PixelStrip strip={tileStrip(trophyId(game.id, Math.max(1, trophy.metal)))} scale={1} />
              <b>{trophy.next ? `${trophy.stars}/${trophy.next}` : trophy.stars}</b>
              <Pix name="goldstar" />
            </span>
            <span>{trophy.next ? `for ${METALS[trophy.metal]}${both ? ", together" : ""}` : "Solid gold!"}</span>
          </p>
        </div>
        {fun ? (
          <p className="arcade__fun">
            No coins, stars or lights on this one today. It pays on <b>{DOW_LONG[game.day]}s</b>.
          </p>
        ) : (
          <>
            <StarRow stars={[`${STAR_TREATS} treats`, game.feat, "A strong round: 8 coins or more"].map((label, i) => ({ label, on: stars[i] }))} />
            {next && <p className="arcade__next">{next}</p>}
            {duet && (
              <div className="arcade__duet">
                <p>
                  <b>Sunday duet</b>
                  <span>{duet.full ? "Full! A gift waits in the wallet." : duet.waits ? `Enough treats! Now one round from ${missing}.` : `${duet.total} of ${duet.goal} treats${both ? ", together" : ""}`}</span>
                </p>
                <ProgressTrack value={Math.min(1, duet.total / duet.goal)} color="var(--pk-grape-500)" label={`Sunday duet: ${duet.total} of ${duet.goal} treats`} />
                {duet.voices.length > 1 && (
                  <ul className="arcade__voices" aria-label="Who has played today">
                    {duet.voices.map((v) => (
                      <li key={v.id} data-in={v.in || undefined}>
                        <i>{v.in && <Pix name="check" />}</i>
                        {v.id === me ? "You" : singer(v.id)}
                        <small>{v.in ? "played" : "not yet"}</small>
                      </li>
                    ))}
                  </ul>
                )}
                <PixelItem id={duet.full ? "chestopen" : "chest"} scale={1} />
              </div>
            )}
          </>
        )}
        <div className="arcade__row" role="group" aria-label="All seven machines">
          {week.map((g) => (
            <MachineButton
              key={g.id}
              name={g.name}
              day={DOW[g.day]}
              color={colorOf(g.id)}
              art={<PixelItem id={g.icon} scale={2} />}
              lights={on(g.id)}
              live={g.id === live.id}
              current={g.id === game.id}
              onPick={() => setPicked(g.id === live.id ? undefined : g.id)}
            />
          ))}
        </div>
      </div>
      <div className="arcade__go">
        {note && <p>{note}</p>}
        <Button variant="primary" size="lg" block disabled={none} icon={!none && <PixelItem id="ticket" scale={1} />} onClick={() => setPlaying({ id: game.id, fun })}>
          {none ? "No tickets left" : fun ? "Play for fun" : "Play"}
        </Button>
      </div>
      {playing && (
        <PlayGame
          game={game}
          day={today}
          look={still}
          name={name}
          friend={friend}
          twist={twist}
          fun={fun}
          plays={world.events.filter((e) => e.userId === me && e.day === today && played(e)?.game === game.id).length}
          progress={progress}
          duet={duet && (duet.full ? "The Sunday bar is full. A gift waits in the wallet!" : duet.waits ? `The Sunday bar has enough treats. Now one round from ${missing}!` : `The Sunday bar: ${duet.total} of ${duet.goal} treats.`)}
          tickets={tickets}
          paid={can.paidGames}
          onFinish={onFinish}
          onClose={() => setPlaying(null)}
        />
      )}
    </div>
  );
}
