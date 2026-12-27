import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./design-system";
import "./design-system/pocket";
import "./app.css";
import { Boot } from "./components/Boot";
import App from "./App";
import { DEMO, PLAYGROUND } from "./lib/mode";
import { setPlan } from "./lib/plan";
import { loadDemo, profileStore } from "./state/log";
import { paintShell } from "./state/look";
import { loadPet } from "./state/pet";
import { petStore } from "./state/petStore";
import { openPlayground } from "./state/playground";
import { SpriteGallery } from "./components/pet/SpriteGallery";
import { DemoFrame } from "./components/DemoFrame";

// The public demo skips sign-in and Supabase: it reads progress from this browser and shows the app straight away.
if (DEMO) loadDemo();
// Development only: /demo/?plan=napa27 previews the other plan. The public demo is always the SF plan.
if (DEMO && import.meta.env.DEV) setPlan(new URLSearchParams(location.search).get("plan"));
if (DEMO) void loadPet();
// The shell color goes on before anything is drawn, from this device's last pick (the demo's own save in the demo).
paintShell(profileStore.get().shell);
if (PLAYGROUND) openPlayground(!petStore.get().boost);
// Development only: /demo/?sprites shows every pet, pose and accessory.
const gallery = import.meta.env.DEV && DEMO && new URLSearchParams(location.search).has("sprites");
// On a wide screen the demo shows the app inside a drawn iPhone (an iframe of this same page);
// on a phone, or inside that iframe, it's just the app.
const framed = DEMO && !PLAYGROUND && window.self === window.top && matchMedia("(min-width: 700px)").matches;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {gallery ? <SpriteGallery /> : framed ? <DemoFrame /> : DEMO ? <App /> : <Boot />}
  </StrictMode>,
);
