import type { RoomView } from "../design-system/pocket";
import { createStore } from "./store";

/** How this phone looks at the pet's room: all of it, or close to the pet. Kept on the device: it's a matter of taste and of screen size. */
const KEY = "sfm27.home.view.v1";
const read = (): RoomView => {
  try {
    return localStorage.getItem(KEY) === "close" ? "close" : "whole";
  } catch {
    return "whole";
  }
};
const store = createStore<RoomView>(read());
export const useHomeView = () => store.use();
export function setHomeView(view: RoomView) {
  store.set(view);
  try {
    localStorage.setItem(KEY, view);
  } catch {
    /* storage blocked: the view goes back to the whole room next time */
  }
}
