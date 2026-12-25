import { startReplayKey } from "./game/replayKey";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import Shell from "./Shell";
import { registerServiceWorker } from "./pwa";
import { startTheme } from "./game/theme";

startTheme();
startReplayKey();

/** Lien d'évitement (premier élément atteint au clavier) : envoie le focus sur le contenu principal de l'écran affiché. */
document.getElementById("lien-evitement")?.addEventListener("click", (e) => {
  e.preventDefault();
  const cible = document.querySelector<HTMLElement>("main, [role='main'], h1");
  if (!cible) return;
  if (!cible.hasAttribute("tabindex")) cible.setAttribute("tabindex", "-1");
  cible.focus();
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Shell />
  </StrictMode>
);

registerServiceWorker();
