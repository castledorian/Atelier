import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import Shell from "./Shell";
import { registerServiceWorker } from "./pwa";
import { startTheme } from "./game/theme";

startTheme();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Shell />
  </StrictMode>
);

registerServiceWorker();
