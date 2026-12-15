# Accueil élève (phase B) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refaire l'accueil élève avec le système de design de la phase A (cahiers, reprise, goutte, grotte), sans toucher aux mécaniques.

**Architecture:** Les 22 feuilles actuelles passent dans une couche CSS `ancien` ; le nouveau système vit dans `src/styles/v2/` (jetons, composants, pages) dans des couches plus fortes. L'accueil n'utilise que des classes `at-*` (composants) et `ac-*` (mise en page de l'accueil).

**Tech Stack:** React 19, Vite 7, Tailwind 4 (couches CSS), TypeScript, node:test.

**Spec:** artefact « Atelier — système de design » + `claude/atelier-v1.61-phase-a-systeme-design.md` (projet).

## Global Constraints
- Jetons uniquement depuis `src/styles/v2/tokens.css` (copie du système publié) ; aucun nouveau jeton.
- Polices : Special Elite (titres), Andika 400/700 (texte), Courier Prime 700 (étiquettes, chiffres).
- Aucune donnée inventée : reprise = séance active réelle, sinon dernier jeu réellement joué (≥ 20 s), sinon rien.
- Sans compte : goutte endormie en pointillés + « J'ai un code » (seulement si le serveur est configuré) ; pas de grotte.
- Grotte : `CAVE_ON && (student || teacher)`, inchangé.
- Pas d'animation d'ouverture des cahiers ; respiration de la goutte coupée par `prefers-reduced-motion`.

## Review Focus
- Classe mixte sans niveau choisi : le choix du niveau reste visible et prioritaire.
- Séance active mais tous les essais utilisés : pas de « Reprendre » pour elle.
- Dernier jeu non disponible au niveau choisi (ex. Facteur hors CP) : pas de reprise de ce jeu.
- Tablette partagée : le dernier jeu est propre à chaque élève (clé par élève).
- Téléphone 390 px : aucun débordement horizontal, cahiers à plat.

---

### Task 1: Couches CSS et jetons
**Files:** Modify `src/index.css`, `package.json` ; Create `src/styles/v2/tokens.css`, `src/styles/v2/composants.css`.
- [ ] Ajouter `@fontsource/andika` ; déclarer `@layer theme, base, components, utilities, ancien, composants, pages;` ; importer les 22 feuilles avec `layer(ancien)`.
- [ ] Vérifier par captures que les pages non migrées (menu Frappe, Chasse, connexion, À propos) sont identiques avant/après.

### Task 2: Dernier jeu joué
**Files:** Modify `src/game/goutte/store.ts` ; Test `tests/last-game.test.ts`.
**Interfaces:** Produces `loadLastGame(): { game: GameId; at: number } | null`, écrit par `noteGame`.
- [ ] Test : après `noteGame('math', 'cm1-standard', 10, 30)`, `loadLastGame()` vaut `{ game: 'math', at }` ; partie < 20 s ignorée ; autre élève (`setGoutteOwner`) → `null`.

### Task 3: Accueil
**Files:** Modify `src/pages/Home.tsx`, `src/components/GoutteNook.tsx`, `src/components/GradePicker.tsx`, `src/content/games.ts` ; Create `src/components/HomeParts.tsx`, `src/styles/v2/accueil.css`.
**Interfaces:** `THEME_OF: Record<GameId, string>` (games.ts) ; `pickResume(sessions, last, available) → Resume | null` (HomeParts, testé dans `tests/resume.test.ts`).
- [ ] Test `pickResume` : séance active avec essais restants > dernier jeu ; séance épuisée ignorée ; dernier jeu indisponible au niveau ignoré ; rien → null.
- [ ] Mise en page : bandeau (logo, compte), feuille avec titre « Tes jeux » + niveau, cahiers, colonne (PC) ou rangée (tablette/téléphone) : reprise, goutte, grotte.
- [ ] Captures 1440×900, 820×1180, 390×844, sans compte / sans niveau / élève connecté (données simulées).
- [ ] `npm run check`, `npm run build`, commit.
