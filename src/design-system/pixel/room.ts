import type { WeatherKind } from "../../lib/weather";
import { Painter } from "./painter";

export interface RoomLook {
  night: boolean;
  weather: WeatherKind;
  /** Pet has its bag packed. */
  bag?: boolean;
  /** Sleeping: lights down. */
  dark?: boolean;
}

/** The pet's room at any width, on the same pixel grid as the sprite. Floor line is 13px above the bottom. */
export function drawRoom(w: number, h: number, look: RoomLook): Painter {
  const p = new Painter(w, h);
  const n = look.night ? "-n" : "";
  const k = (key: string) => key + n;
  const floor = h - 15;
  p.patch(p.rect(0, 0, w, h), k("wall"));
  for (let x = 4; x < w; x += 9) p.patch(p.rect(x, 0, 1, floor), k("wall-2"));
  p.patch(p.rect(0, floor - 3, w, 3), k("trim"));
  p.patch(p.rect(0, floor, w, h - floor), k("floor"));
  for (let y = floor + 4, i = 0; y < h; y += 5, i++) {
    p.patch(p.rect(0, y, w, 1), k("floor-2"));
    for (let x = i % 2 ? 6 : 15; x < w; x += 19) p.patch(p.rect(x, y - 4, 1, 4), k("floor-2"));
  }
  // Window, left of the pet.
  const wx = Math.max(4, Math.round(w / 2 - 34));
  const wy = 6;
  const sky = p.rect(wx + 2, wy + 2, 17, 17);
  p.outline = k("frame-2");
  p.part(p.rect(wx, wy, 21, 21), k("frame"), { shade: false });
  drawSky(p, sky, wx + 2, wy + 2, look);
  p.patch(p.or(p.rect(wx + 10, wy + 2, 1, 17), p.rect(wx + 2, wy + 10, 17, 1)), k("frame"));
  p.part(p.rect(wx - 1, wy + 21, 23, 1.9), k("frame"), { shade: false });
  // A framed race bib and a shelf with a plant, right of the pet.
  const rx = Math.min(w - 20, Math.round(w / 2 + 19));
  p.part(p.rect(rx, 7, 14, 11), k("frame"), { shade: false });
  p.patch(p.rect(rx + 1, 8, 12, 9), "white");
  p.patch(p.rect(rx + 1, 8, 12, 2), "red");
  p.stamp(rx + 3, 12, ["b..bbb", "b..b.b", "b..bbb"], { b: "ink" });
  p.part(p.rect(rx - 1, 30, 16, 1.9), k("frame"), { shade: false });
  p.outline = "ink";
  p.part(p.rect(rx + 1, 26, 4, 4), "orange");
  p.part(p.ell(rx + 1.4, 23.5, 1.5, 2.4, 2, -30), "green", { shade: false });
  p.part(p.ell(rx + 4.6, 23.5, 1.5, 2.4, 2, 30), "green", { shade: false });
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

function drawSky(p: Painter, sky: Uint8Array, x: number, y: number, { night, weather }: RoomLook) {
  const gray = weather === "cloudy" || weather === "rain" || weather === "storm" || weather === "fog" || weather === "snow";
  p.patch(sky, night ? "sky-n" : gray ? "sky-g" : "sky");
  if (night) {
    if (!gray) {
      p.patch(p.ell(x + 12.5, y + 4.5, 2.8, 2.8), "moon", sky);
      p.patch(p.ell(x + 13.8, y + 3.8, 2.3, 2.3), "sky-n", sky);
    }
    p.dots([[x + 3, y + 3], [x + 6, y + 6], [x + 2, y + 10], [x + 14, y + 11]], "moon");
  } else if (weather === "clear" || weather === "partly") p.patch(p.ell(x + 12.5, y + 4.5, 3, 3), "yellow", sky);
  // Hills and the bridge, very small.
  p.patch(p.or(p.ell(x + 3, y + 18, 7, 5), p.ell(x + 14, y + 18, 7, 4)), night ? "hill-n" : "hill", sky);
  p.patch(p.or(p.rect(x + 5, y + 7, 1, 8), p.rect(x + 12, y + 7, 1, 8), p.rect(x, y + 12, 17, 1)), night ? "red-2" : "red", sky);
  if (weather !== "clear") {
    const c = night ? "cloud-n" : "white";
    p.patch(p.or(p.ell(x + 4, y + 5, 3, 1.6), p.ell(x + 6.4, y + 4.4, 2.4, 1.9)), c, sky);
    if (gray) p.patch(p.or(p.ell(x + 13, y + 4, 3.4, 1.7), p.ell(x + 10.6, y + 3.6, 2.2, 1.6)), c, sky);
  }
  if (weather === "rain" || weather === "storm") p.dots([[x + 2, y + 9], [x + 4, y + 12], [x + 7, y + 8], [x + 9, y + 11], [x + 13, y + 9], [x + 15, y + 12], [x + 11, y + 14]], "blue");
  if (weather === "storm") p.dots([[x + 8, y + 6], [x + 7, y + 7], [x + 8, y + 8], [x + 7, y + 9]], "yellow");
  if (weather === "snow") p.dots([[x + 2, y + 9], [x + 5, y + 12], [x + 8, y + 8], [x + 10, y + 13], [x + 14, y + 9]], "white");
  if (weather === "fog") p.patch(p.or(p.rect(x, y + 8, 12, 1), p.rect(x + 5, y + 10, 12, 1), p.rect(x, y + 14, 14, 1)), night ? "cloud-n" : "white", sky);
}
