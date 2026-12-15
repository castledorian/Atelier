import { centerBox, markSeen, planOf, zoomFor } from './notebook';

/**
 * Ouverture du cahier : le cahier choisi quitte l'étagère, vient au centre, sa couverture s'ouvre, les pages se tournent,
 * puis on entre dans la page, qui devient l'écran du jeu.
 *
 * Tout est fait avec le DOM et l'API d'animation du navigateur (aucune bibliothèque, aucune image) : léger pour les
 * ordinateurs d'école. L'animation vit hors de React : elle continue pendant que l'écran change derrière elle.
 * Un toucher, Entrée, Espace ou Échap la passe aussitôt. Les styles sont dans styles/cahier.css.
 */

let running = false;

export interface OpenOptions {
  /** la couverture du cahier choisi (l'élément `.nb-art`) */
  art: HTMLElement;
  mode: 'fast' | 'full';
  /** appelé une seule fois, quand la page remplit l'écran : c'est le moment de changer d'écran */
  onReady: () => void;
}

function el(tag: string, cls: string): HTMLElement {
  const e = document.createElement(tag);
  e.className = cls;
  return e;
}

export function openNotebook({ art, mode, onReady }: OpenOptions): void {
  const rect = art.getBoundingClientRect();
  if (running || typeof art.animate !== 'function' || rect.width < 24 || rect.height < 24) {
    if (!running) onReady();
    return;
  }
  running = true;
  markSeen();

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const plan = planOf(mode);
  const leaves = plan.leafStarts.length;
  const box = centerBox(vw, vh);
  const s = box.h / rect.height;
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const toCenter = `translate(${vw / 2 + box.shift - cx}px, ${vh / 2 - cy}px) scale(${s})`;
  const toFull = `translate(${vw / 2 - cx}px, ${vh / 2 - cy}px) scale(${zoomFor(vw, vh, rect.width, rect.height)})`;

  // ───── le décor : un voile, le cahier (pages dessous, couverture dessus), une phrase pour passer
  const root = el('div', 'nbo');
  root.setAttribute('aria-hidden', 'true');
  const veil = el('div', 'nbo-veil');
  const book = el('div', 'nbo-book');
  Object.assign(book.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
  book.appendChild(el('div', 'nbo-page'));
  const leafEls = Array.from({ length: leaves }, () => book.appendChild(el('div', 'nbo-leaf')));
  const cover = el('div', 'nbo-cover');
  const front = el('div', 'nbo-face nbo-front');
  const clone = art.cloneNode(true) as HTMLElement;
  clone.style.setProperty('--cover', getComputedStyle(art).getPropertyValue('--cover'));
  front.appendChild(clone);
  cover.append(front, el('div', 'nbo-face nbo-inside'));
  book.appendChild(cover);
  root.append(veil, book);
  if (mode === 'full') {
    const hint = el('p', 'nbo-hint');
    hint.textContent = 'Touche pour passer';
    root.appendChild(hint);
  }
  document.body.appendChild(root);

  // ───── les mouvements
  const anims: Animation[] = [];
  const total = plan.total;
  anims.push(veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: Math.min(220, total), fill: 'both' }));
  anims.push(
    book.animate(
      [
        { transform: 'translate(0px, 0px) scale(1)', offset: 0, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
        { transform: toCenter, offset: plan.moveEnd / total, easing: 'linear' },
        { transform: toCenter, offset: plan.zoomStart / total, easing: 'cubic-bezier(0.55, 0, 0.25, 1)' },
        { transform: toFull, offset: 1 },
      ],
      { duration: total, fill: 'both' },
    ),
  );
  anims.push(
    cover.animate([{ transform: `translateZ(${leaves + 1}px) rotateY(0deg)` }, { transform: `translateZ(${leaves + 1}px) rotateY(-172deg)` }], {
      delay: plan.coverStart,
      duration: plan.coverEnd - plan.coverStart,
      easing: 'cubic-bezier(0.45, 0.05, 0.3, 1)',
      fill: 'both',
    }),
  );
  // pendant que l'on entre dans la page, les pages déjà tournées s'effacent (elles resteraient sinon en bordure de l'écran)
  const fadeAway = { delay: plan.zoomStart, duration: total - plan.zoomStart, fill: 'both' as const };
  const gone = [{ opacity: 1 }, { opacity: 0 }];
  const leafDuration = plan.leafEnd - plan.leafStarts[leaves - 1];
  leafEls.forEach((leaf, i) => {
    const z = leaves - i; // la première page tournée est la plus haute
    anims.push(
      leaf.animate([{ transform: `translateZ(${z}px) rotateY(0deg)` }, { transform: `translateZ(${z}px) rotateY(-168deg)` }], {
        delay: plan.leafStarts[i],
        duration: leafDuration,
        easing: 'cubic-bezier(0.45, 0.05, 0.3, 1)',
        fill: 'both',
      }),
    );
  });

  anims.push(cover.animate(gone, fadeAway));
  leafEls.forEach((leaf) => anims.push(leaf.animate(gone, fadeAway)));

  // ───── la fin : changer d'écran sous le voile, puis le lever
  let ended = false;
  const t0 = performance.now();
  const stop = () => {
    window.removeEventListener('pointerdown', skip, true);
    window.removeEventListener('keydown', skip, true);
  };
  function ready() {
    if (ended) return;
    ended = true;
    stop();
    root.style.pointerEvents = 'none';
    onReady();
    // deux images pour laisser React afficher l'écran du jeu avant de lever le voile (sinon l'accueil clignote)
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const out = root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: mode === 'full' ? 240 : 150, easing: 'ease-out', fill: 'forwards' });
        const clean = () => {
          root.remove();
          running = false;
        };
        out.finished.then(clean, clean);
      }),
    );
  }
  function skip(e: Event) {
    if (performance.now() - t0 < 250) return; // le geste qui a ouvert le cahier ne doit pas aussi le passer
    if (e instanceof KeyboardEvent && e.key !== 'Escape' && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    anims.forEach((a) => {
      try {
        a.finish();
      } catch {
        /* animation déjà terminée */
      }
    });
  }
  window.addEventListener('pointerdown', skip, true);
  window.addEventListener('keydown', skip, true);

  const last = anims[1]; // le mouvement du cahier dure toute la séquence
  last.finished.then(ready, ready);
  window.setTimeout(ready, total + 900); // filet de sécurité : jamais bloqué sur le voile
}
