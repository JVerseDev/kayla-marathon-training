import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./design-system";
import "./app.css";
import { Boot } from "./components/Boot";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Boot />
  </StrictMode>,
);
