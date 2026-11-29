import { loadSettings } from './storage';

/**
 * Effets partagés des jeux sans canevas (Pliage, Le facteur, Chasse aux fautes) : tremblement de l'écran et éclaboussures d'encre.
 * Seulement des transformations et de l'opacité (animées par le navigateur, sans recalcul de la page) : fluide même sur un vieux poste.
 * Le tremblement suit le réglage « Secousses » de chaque jeu ; tout est réduit si le système demande moins d'animations.
 */

const reduced = (): boolean => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

/** Secoue un élément : fort pour une erreur, léger (« thump ») pour une réussite. */
export function shakeEl(el: Element | null, strong = true) {
  if (!el || reduced() || !loadSettings().shake) return;
  el.classList.remove('fx-shake', 'fx-thump');
  void (el as HTMLElement).offsetWidth;
  el.classList.add(strong ? 'fx-shake' : 'fx-thump');
  window.setTimeout(() => el.classList.remove('fx-shake', 'fx-thump'), 420);
}

/** Éclaboussure d'encre autour d'un point (coordonnées de la fenêtre), dessinée dans `host`. */
export function inkBurst(host: Element | null, x: number, y: number, opts: { n?: number; red?: boolean } = {}) {
  if (!host) return;
  const box = host.getBoundingClientRect();
  let layer = host.querySelector(':scope > .fx-layer') as HTMLElement | null;
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'fx-layer';
    layer.setAttribute('aria-hidden', 'true');
    host.appendChild(layer);
  }
  const n = reduced() ? 4 : (opts.n ?? 14);
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i');
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.6;
    const r = 30 + Math.random() * 46;
    const s = 4 + Math.random() * 7;
    d.className = opts.red && i % 3 === 0 ? 'fx-drop fx-red' : 'fx-drop';
    d.style.left = `${x - box.left}px`;
    d.style.top = `${y - box.top}px`;
    d.style.width = d.style.height = `${s}px`;
    d.style.setProperty('--dx', `${Math.cos(a) * r}px`);
    d.style.setProperty('--dy', `${Math.sin(a) * r}px`);
    layer.appendChild(d);
    const done = () => d.remove();
    d.addEventListener('animationend', done, { once: true });
    window.setTimeout(done, 900);
  }
}

/** Éclaboussure au centre d'un élément. */
export function inkBurstOn(host: Element | null, target: Element | null, opts?: { n?: number; red?: boolean }) {
  if (!host || !target) return;
  const r = target.getBoundingClientRect();
  inkBurst(host, r.left + r.width / 2, r.top + r.height / 2, opts);
}
