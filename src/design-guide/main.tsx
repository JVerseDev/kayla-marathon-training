import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// The pixel art brings its own colors (--px-*).
import "../design-system";
import "../design-system/pocket";
import "./guide.css";
import { Guide } from "./Guide";

// The Pocket design guide (`/design/` on the dev server, `npm run design` to build it). Never part of the real site.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Guide />
  </StrictMode>,
);
