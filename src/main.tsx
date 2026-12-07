import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./design-system";
import "./app.css";
import { Boot } from "./components/Boot";
import App from "./App";
import { DEMO } from "./lib/mode";
import { loadDemo } from "./state/log";

// The public demo skips sign-in and Supabase: it reads progress from this browser and shows the app straight away.
if (DEMO) loadDemo();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {DEMO ? <App /> : <Boot />}
  </StrictMode>,
);
