import type { WeatherKind } from "../../lib/weather";
import { Painter } from "./painter";

export interface RoomLook {
  night: boolean;
  weather: WeatherKind;
  /** Pet has its bag packed. */
  bag?: boolean;
  /** Leaves out what `roomLife` draws on top. */
  live?: boolean;
}

/** Where things hang and stand, for a room of this size. */
const spots = (w: number, h: number) => ({ floor: h - 15, wx: Math.max(4, Math.round(w / 2 - 34)), wy: 6, rx: Math.min(w - 20, Math.round(w / 2 + 19)) });
/** The glass, inside the window frame. */
const GLASS = 17;
const BAR = 8;
const onBar = (x: number, y: number) => x === BAR || y === BAR;

/** The pet's room at any width, on the same pixel grid as the sprite. Floor line is 13px above the bottom. */
export function drawRoom(w: number, h: number, look: RoomLook): Painter {
  const p = new Painter(w, h);
  const n = look.night ? "-n" : "";
  const k = (key: string) => key + n;
  const { floor, wx, wy, rx } = spots(w, h);
  p.patch(p.rect(0, 0, w, h), k("wall"));
  for (let x = 4; x < w; x += 9) p.patch(p.rect(x, 0, 1, floor), k("wall-2"));
  p.patch(p.rect(0, floor - 3, w, 3), k("trim"));
  p.patch(p.rect(0, floor, w, h - floor), k("floor"));
  for (let y = floor + 4, i = 0; y < h; y += 5, i++) {
    p.patch(p.rect(0, y, w, 1), k("floor-2"));
    for (let x = i % 2 ? 6 : 15; x < w; x += 19) p.patch(p.rect(x, y - 4, 1, 4), k("floor-2"));
  }
  // Window, left of the pet.
  p.outline = k("frame-2");
  p.part(p.rect(wx, wy, 21, 21), k("frame"), { shade: false });
  drawSky(p, wx + 2, wy + 2, look, 0);
  p.dots(weatherDots(look, 0).map(([x, y]) => [wx + 2 + x, wy + 2 + y]), look.weather === "snow" ? "white" : "blue");
  drawBars(p, wx + 2, wy + 2, k("frame"));
  p.part(p.rect(wx - 1, wy + 21, 23, 1.9), k("frame"), { shade: false });
  // A framed race bib and a shelf with a plant, right of the pet.
  p.part(p.rect(rx, 7, 14, 11), k("frame"), { shade: false });
  p.patch(p.rect(rx + 1, 8, 12, 9), "white");
  p.patch(p.rect(rx + 1, 8, 12, 2), "red");
  p.stamp(rx + 3, 12, ["b..bbb", "b..b.b", "b..bbb"], { b: "ink" });
  p.part(p.rect(rx - 1, 30, 16, 1.9), k("frame"), { shade: false });
  p.outline = "ink";
  if (!look.live || lit(look)) drawPlant(p, rx + 1, 26, 0);
  p.part(p.ell(rx + 11, 28, 1.9, 1.9), "yellow", { shade: false });
  // Rug under the pet.
  const cx = w / 2;
  p.patch(p.ell(cx, h - 6, 25, 5), k("rug"));
  p.patch(p.minus(p.ell(cx, h - 6, 22.5, 4), p.ell(cx, h - 6, 21, 3.2)), k("rug-2"));
  if (look.bag) {
    p.part(p.rect(cx + 21, h - 16, 11, 8), "bark", { depth: 2 });
    p.part(p.rect(cx + 24.5, h - 19, 4, 2), "bark", { shade: false });
    p.patch(p.or(p.rect(cx + 23, h - 16, 1, 8), p.rect(cx + 29, h - 16, 1, 8)), "straw");
  }
  return p;
}

function drawPlant(p: Painter, x: number, y: number, sway: number) {
  p.part(p.ell(x + 0.4 + sway * 0.7, y - 2.5, 1.5, 2.4, 2, -30 + sway * 12), "green", { shade: false });
  p.part(p.ell(x + 3.6 + sway * 0.7, y - 2.5, 1.5, 2.4, 2, 30 + sway * 12), "green", { shade: false });
  p.part(p.rect(x, y, 4, 4), "orange");
}
const drawBars = (p: Painter, x: number, y: number, key: string) => p.patch(p.or(p.rect(x + BAR, y, 1, GLASS), p.rect(x, y + BAR, GLASS, 1)), key);

/** Steps after which the sky is back where it started. */
const SKY = 28;
const STARS: Array<[number, number]> = [[3, 3], [6, 6], [2, 10], [14, 11]];

/** The view outside at step `t` of `SKY`: clouds drift one pixel a step, stars twinkle, fog slides past the bridge. */
function drawSky(p: Painter, x: number, y: number, { night, weather }: RoomLook, t: number) {
  const sky = p.rect(x, y, GLASS, GLASS);
  const gray = weather === "cloudy" || weather === "rain" || weather === "storm" || weather === "fog" || weather === "snow";
  /** Something drifting right: hidden at both ends of its trip. */
  const drift = (from: number, size: number) => x - size + ((from + size + t) % SKY);
  p.patch(sky, night ? "sky-n" : gray ? "sky-g" : "sky");
  if (night) {
    if (!gray) {
      p.patch(p.ell(x + 12.5, y + 4.5, 2.8, 2.8), "moon", sky);
      p.patch(p.ell(x + 13.8, y + 3.8, 2.3, 2.3), "sky-n", sky);
    }
    STARS.forEach(([sx, sy], i) => p.dot(x + sx, y + sy, (t + i * 5) % 14 > 11 ? "cloud-n" : "moon"));
  } else if (weather === "clear" || weather === "partly") {
    p.patch(p.ell(x + 12.5, y + 4.5, 3, 3), "yellow", sky);
    // The sun glints now and then.
    if (t % 14 > 10) p.dots([[x + 8, y + 1], [x + 16, y + 8], [x + 8, y + 7], [x + 16, y + 1]], "yellow");
  }
  // Hills and the bridge, very small. Its towers blink at night.
  p.patch(p.or(p.ell(x + 3, y + 18, 7, 5), p.ell(x + 14, y + 18, 7, 4)), night ? "hill-n" : "hill", sky);
  p.patch(p.or(p.rect(x + 5, y + 7, 1, 8), p.rect(x + 12, y + 7, 1, 8), p.rect(x, y + 12, GLASS, 1)), night ? "red-2" : "red", sky);
  if (night && t % 4 > 1) p.dots([[x + 5, y + 6], [x + 12, y + 6]], "red");
  if (weather !== "clear") {
    const c = night ? "cloud-n" : "white";
    const a = drift(4, 8);
    p.patch(p.or(p.ell(a, y + 5, 3, 1.6), p.ell(a + 2.4, y + 4.4, 2.4, 1.9)), c, sky);
    const b = drift(13, 8);
    if (gray) p.patch(p.or(p.ell(b, y + 4, 3.4, 1.7), p.ell(b - 2.4, y + 3.6, 2.2, 1.6)), c, sky);
  }
  if (weather === "fog") {
    const back = x - 11 + ((5 + 11 - t + SKY) % SKY);
    p.patch(p.or(p.rect(drift(0, 11), y + 8, 11, 1), p.rect(back, y + 10, 11, 1), p.rect(drift(2, 11), y + 14, 11, 1)), night ? "cloud-n" : "white", sky);
  }
}

const DROPS: Array<[number, number]> = [[2, 3], [4, 8], [6, 0], [9, 6], [11, 10], [13, 2], [15, 7]];
const RAIN = 6;
const SNOW = 24;
/** Rain and snow as pixels on the glass, at step `t`. Nothing falls in front of the window frame. */
function weatherDots({ weather }: RoomLook, t: number): Array<[number, number]> {
  const list: Array<[number, number]> =
    weather === "rain" || weather === "storm"
      ? DROPS.flatMap(([x, y0], i): Array<[number, number]> => {
          const y = 5 + ((y0 + t * 2) % 12);
          return i % 2 || weather === "storm" ? [[x, y], [x, y + 1]] : [[x, y]];
        })
      : weather === "snow"
        ? DROPS.map(([x, y0], i): [number, number] => [x + ((t + i * 5) % 12 > 5 ? 1 : 0), 5 + ((y0 + Math.floor(t / 2)) % 12)])
        : [];
  return list.filter(([x, y]) => !onBar(x, y) && x < GLASS && y < GLASS);
}

/** Clear weather: light falls in and the plant holds still. Otherwise the plant sways. Never both. */
const lit = (look: RoomLook) => look.weather === "clear";

export interface RoomLayer {
  id: string;
  /** Where it goes in the room, in art pixels. */
  x: number;
  y: number;
  ms: number;
  frames: () => Painter[];
}

/**
 * What moves in the room, as small pictures on top of the still one. Keep it quiet: the window plus one thing inside,
 * paler and slower than the pet. The first frame of each matches the still room.
 */
export function roomLife(w: number, h: number, look: RoomLook): RoomLayer[] {
  const { wx, wy, rx, floor } = spots(w, h);
  const { night, weather } = look;
  const strip = (n: number, pw: number, ph: number, draw: (p: Painter, t: number) => void) => () =>
    Array.from({ length: n }, (_, t) => {
      const p = new Painter(pw, ph);
      draw(p, t);
      return p;
    });
  const glass = { x: wx + 2, y: wy + 2 };
  const layers: RoomLayer[] = [
    {
      id: "sky",
      ...glass,
      ms: weather === "clear" ? 600 : weather === "rain" || weather === "storm" ? 900 : 1300,
      frames: strip(SKY, GLASS, GLASS, (p, t) => {
        drawSky(p, 0, 0, look, t);
        drawBars(p, 0, 0, night ? "frame-n" : "frame");
      }),
    },
  ];
  if (weather === "rain" || weather === "storm") layers.push({ id: "rain", ...glass, ms: weather === "storm" ? 85 : 120, frames: strip(RAIN, GLASS, GLASS, (p, t) => p.dots(weatherDots(look, t), "blue")) });
  if (weather === "snow") layers.push({ id: "snow", ...glass, ms: 260, frames: strip(SNOW, GLASS, GLASS, (p, t) => p.dots(weatherDots(look, t), "white")) });
  if (lit(look)) {
    // Light from the window: down through the room and onto the floor. By day, dust floats in it.
    const top = wy + 23;
    layers.push({
      id: "light",
      x: wx + 4,
      y: top,
      ms: 420,
      frames: strip(night ? 1 : 24, 36, h - top - 1, (p, t) => {
        const beam = p.poly([[0, 0], [17, 0], [34, p.h], [11, p.h]]);
        p.patch(beam, night ? "beam-n" : "beam");
        p.patch(p.and(beam, p.rect(0, floor - top, 36, 20)), night ? "beam-2-n" : "beam-2");
        if (!night)
          ([[7, 4, 0], [13, 12, 7], [17, 20, 12], [11, 24, 18], [22, 27, 4]] as const).forEach(([x, y, from], i) => {
            const age = (t + from) % 24;
            // Each speck rises a little, then is gone for a while.
            if (age < 17) p.dot(x + (Math.floor((age + i) / 5) % 2), y - Math.floor(age / 4) + 2, "mote");
          });
      }),
    });
  } else layers.push({ id: "plant", x: rx - 2, y: 18, ms: 520, frames: strip(12, 12, 13, (p, t) => drawPlant(p, 3, 8, [0, 0, 1, 1, 1, 0, 0, 0, -1, -1, 0, 0][t])) });
  return layers;
}

/** Now and then something passes the window: a gull by day, a shooting star by night. Only when the sky is open. */
export function passerBy(w: number, h: number, { night, weather }: RoomLook): RoomLayer | undefined {
  if (weather !== "clear" && weather !== "partly" && weather !== "cloudy") return;
  const { wx, wy } = spots(w, h);
  const n = night ? 12 : 23;
  return {
    id: "passer",
    x: wx + 2,
    y: wy + 2,
    ms: night ? 70 : 130,
    frames: () =>
      Array.from({ length: n }, (_, t) => {
        const p = new Painter(GLASS, GLASS);
        const px = (x: number, y: number, key: string) => !onBar(x, y) && p.dot(x, y, key);
        if (night) {
          // Falls to the left, with a tail; the last frames are empty.
          for (let i = 0; i < 4; i++) if (t - i >= 0 && t - i < 8) px(14 - (t - i) * 2, 1 + (t - i), i ? "cloud-n" : "moon");
        } else {
          const x = GLASS - t;
          const y = 6 - Math.round(Math.sin((t / n) * Math.PI) * 2);
          const up = t % 4 < 2;
          ([[0, up ? -1 : 1], [1, 0], [2, 0], [3, 0], [4, up ? -1 : 1]] as const).forEach(([dx, dy], i) => px(x + dx, y + dy, i === 0 || i === 4 ? "ink" : "white"));
        }
        return p;
      }),
  };
}
