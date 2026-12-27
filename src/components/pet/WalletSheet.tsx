import { useMemo, useState } from "react";
import { PixelItem } from "../../design-system";
import { Button, Panel, Pix, RewardBurst, Sheet } from "../../design-system/pocket";
import { FREE_WEEK, RIBBONS } from "../../data/petRibbons";
import type { Who } from "../../data/petSounds";
import { parseISO } from "../../lib/dates";
import type { PetState, World } from "../../lib/pet";
import { basket } from "../../lib/petGoals";
import { friendById } from "../../data/petFriends";
import { giftItem } from "../../lib/visits";
import { ribbonsOf, type Ribbon } from "../../lib/ribbons";
import { petDo } from "../../state/pet";
import { play } from "../../state/sound";

export const WHY: Record<Ribbon["why"], string> = { week: "A full week", long: "A long run", race: "A race" };
const ROWS = 5;

/**
 * The wallet: what you have, what's ready to collect, and where it all comes from. One purse for both of you, so it
 * says what a ribbon was for and never who has more.
 */
export function WalletSheet({ open, onClose, world, state, today, who }: { open: boolean; onClose: () => void; world: World; state: PetState; today: string; who: Who }) {
  // Friends' gifts first, one row for each friend however often it came.
  const waiting = useMemo(() => {
    if (!open) return [];
    const gifts = new Map<string, { item: string; label: string; coins: number }>();
    state.guests.gifts.forEach((v) => {
      const had = gifts.get(v.friend);
      gifts.set(v.friend, { item: "from:" + v.friend, label: `A gift from ${friendById(v.friend)!.short}`, coins: (had?.coins ?? 0) + v.coins });
    });
    return [...gifts.values(), ...basket(world, state, today)];
  }, [open, world, state, today]);
  const ribbons = useMemo(() => (open ? ribbonsOf(world.home, world.activity, today).reverse() : []), [open, world, today]);
  const [got, setGot] = useState({ n: 0, coins: 0 });
  const total = waiting.reduce((s, r) => s + r.coins, 0);
  const collect = () => {
    state.guests.gifts.forEach((v) => petDo("claim", giftItem(v), v.coins));
    basket(world, state, today).forEach((r) => petDo("claim", r.item));
    play("gift", { who });
    setGot((g) => ({ n: g.n + 1, coins: total }));
  };
  return (
    <Sheet open={open} onClose={onClose} eyebrow="You share one" title="The wallet" volume="loud">
      <div className="purse">
        <div className="purse__have">
          <span>
            <PixelItem id="coin" scale={2} />
            <b>{state.coins.toLocaleString()}</b>
            {state.coins === 1 ? "coin" : "coins"}
          </span>
          <span>
            <Pix name="ribbon" scale={2} />
            <b>{state.ribbons}</b>
            {state.ribbons === 1 ? "ribbon" : "ribbons"}
          </span>
          <RewardBurst take={got.n} text={`+${got.coins}`} />
        </div>

        {waiting.length > 0 && (
          <Panel title="Waiting for you">
            <ul className="purse__list">
              {waiting.slice(0, ROWS).map((r) => (
                <li key={r.item}>
                  <span>{r.label}</span>
                  <b>+{r.coins}</b>
                </li>
              ))}
              {waiting.length > ROWS && (
                <li>
                  <span>And {waiting.length - ROWS} more</span>
                  <b>+{waiting.slice(ROWS).reduce((s, r) => s + r.coins, 0)}</b>
                </li>
              )}
            </ul>
            <Button variant="primary" block icon={<PixelItem id="coin" scale={1} />} onClick={collect}>
              Collect {total.toLocaleString()} coins
            </Button>
          </Panel>
        )}

        <Panel title="Ribbons">
          <p className="home-note">They come from training only, and buy what coins can't.</p>
          <ul className="purse__list">
            <li>
              <span>A week with every planned workout done, for each of you</span>
              <b>{RIBBONS.week}</b>
            </li>
            <li>
              <span>A week without a plan: {FREE_WEEK} workouts</span>
              <b>{RIBBONS.week}</b>
            </li>
            <li>
              <span>A long run</span>
              <b>{RIBBONS.long}</b>
            </li>
            <li>
              <span>A race</span>
              <b>{RIBBONS.race}</b>
            </li>
          </ul>
          {ribbons.length > 0 && (
            <>
              <h3 className="pk-label">Lately</h3>
              <ul className="purse__list purse__list--lately">
                {ribbons.slice(0, ROWS).map((r) => (
                  <li key={r.key}>
                    <span>{WHY[r.why]}</span>
                    <small>{parseISO(r.day).toLocaleDateString([], { month: "short", day: "numeric" })}</small>
                    <b>+{r.n}</b>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>

        <Panel title="Coins">
          <p className="home-note">For almost everything else in the shop.</p>
          <ul className="purse__list purse__list--plain">
            <li>Workouts, honored rest days and 10,000-step days</li>
            <li>The daily gift, and the chest when everyone met their goal</li>
            <li>Mini-games</li>
            <li>Friends who dropped by: they leave a few on the floor</li>
            <li>New levels, team quests, stickers and the Sunday duet: they wait until you collect them. Quests and stickers wait in the Sticker Book too</li>
          </ul>
        </Panel>
      </div>
    </Sheet>
  );
}
