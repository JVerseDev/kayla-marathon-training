import type { AnimId } from "../design-system/pixel/motion";

/**
 * What the pet does with the things in its room, all by itself. `components/pet/usePetLife.ts` walks it there and plays
 * the moves (pixel/motion.ts); `lib/petLife.ts` decides when.
 */
export interface Toy {
  /**
   * `in`: it jumps in, and the front of the toy covers its legs. `on`: it stands or lies on it. `beside`: it stands next to
   * it and looks at it. `with`: the same, but the toy itself is in the move, so the one in the room is hidden meanwhile.
   */
  how: "in" | "on" | "beside" | "with";
  moves: AnimId[];
  /** How far above the bottom edge of the toy its feet are, in art pixels. */
  up?: number;
  /** For `in`: the row of the picture where its front starts. */
  front?: number;
  /** For `beside`: how far its middle is from the middle of the toy. Left out: as close as they fit. */
  away?: number;
  /** For `on`: this far left (−) or right of the middle. */
  dx?: number;
  /** Too much for the evening, and for a rest day. */
  wild?: boolean;
}

export const TOYS: Record<string, Toy> = {
  "ty-box": { how: "in", moves: ["peek"], up: 4, front: 6 },
  "ty-ball": { how: "with", moves: ["bat"], away: 20, wild: true },
  "ty-yarn": { how: "with", moves: ["yarn"], away: 20 },
  "ty-fern": { how: "beside", moves: ["sniff"] },
  "ty-pot": { how: "beside", moves: ["sniff"] },
  "ty-cushion": { how: "on", moves: ["nap"], up: 3 },
  "yd-hammock": { how: "on", moves: ["nap"], up: 11 },
  "yd-sandbox": { how: "in", moves: ["pit"], up: 5, front: 9 },
  "yd-pinwheel": { how: "beside", moves: ["admire"] },
  "yd-gnome": { how: "beside", moves: ["sniff"] },
  "yd-can": { how: "beside", moves: ["sniff"] },
  "yd-birdbath": { how: "beside", moves: ["look"] },
  "rb-umbrella": { how: "beside", moves: ["sniff"] },
  "rb-lantern": { how: "beside", moves: ["admire"] },
  "rb-picnic": { how: "beside", moves: ["sniff", "happy"] },
  "si-chime": { how: "beside", moves: ["window"], away: 16 },
  "si-feeder": { how: "beside", moves: ["window"], away: 16 },
  "co-pool": { how: "in", moves: ["splash"], up: 5, front: 8 },
  "co-ballpit": { how: "in", moves: ["pit"], up: 6, front: 11, wild: true },
  "co-beanbag": { how: "on", moves: ["nap"], up: 8 },
  "co-treadmill": { how: "on", moves: ["jog"], up: 9, dx: -4, wild: true },
  "co-bookcase": { how: "beside", moves: ["admire"] },
  "rb-trophy": { how: "beside", moves: ["admire", "proud"] },
  "rb-arch": { how: "on", moves: ["victory"], up: 0 },
};
