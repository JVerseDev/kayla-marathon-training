import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./design-system";
import "./app.css";
import { Boot } from "./components/Boot";
import App from "./App";
import { DEMO } from "./lib/mode";
import { loadDemo } from "./state/log";
import { DemoFrame } from "./components/DemoFrame";

// The public demo skips sign-in and Supabase: it reads progress from this browser and shows the app straight away.
if (DEMO) loadDemo();
// On a wide screen the demo shows the app inside a drawn iPhone (an iframe of this same page);
// on a phone, or inside that iframe, it's just the app.
const framed = DEMO && window.self === window.top && matchMedia("(min-width: 700px)").matches;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {framed ? <DemoFrame /> : DEMO ? <App /> : <Boot />}
  </StrictMode>,
);
