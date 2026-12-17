import { BackButton } from '../../components/BackButton';
import { APP_VERSION, hasUnreadNews } from '../../content/changelog';
import { Frame } from '../Frame';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

/** Pages d'information du site (hors jeux) : on passe de l'une à l'autre par le pied de page. */
export type InfoView = 'news' | 'about' | 'a11y' | 'privacy' | 'credits' | 'contact';

const LINKS: Array<{ id: InfoView; label: string }> = [
  { id: 'news', label: 'Nouveautés' },
  { id: 'about', label: 'À propos' },
  { id: 'a11y', label: 'Accessibilité' },
  { id: 'privacy', label: 'Confidentialité' },
  { id: 'credits', label: 'Crédits' },
  { id: 'contact', label: 'Contact' },
];

export const isInfoView = (v: string): v is InfoView => LINKS.some((l) => l.id === v);

/** Pied de page commun : accueil et pages d'information. */
export function SiteFooter({ current, onNav }: { current?: InfoView; onNav: (v: InfoView) => void }) {
  const unread = current !== 'news' && hasUnreadNews();
  return (
    <footer className="site-foot no-print">
      <nav aria-label="Informations sur le site">
        <ul className="site-foot-links">
          {LINKS.map((l) => (
            <li key={l.id}>
              <button type="button" className="foot-link" aria-current={current === l.id ? 'page' : undefined} onClick={() => onNav(l.id)}>
                {l.label}
                {l.id === 'news' && unread && (
                  <>
                    <span className="new-dot" aria-hidden="true" />
                    <span className="sr-only"> (nouveau)</span>
                  </>
                )}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <p className="site-foot-line">
        Atelier · version {APP_VERSION} · Pas de pub, pas de cookie.
      </p>
    </footer>
  );
}

export function Page({ id, eyebrow, title, intro, onBack, onNav, children }: { id: InfoView; eyebrow: string; title: string; intro?: string; onBack: () => void; onNav: (v: InfoView) => void; children: ReactNode }) {
  const main = useRef<HTMLDivElement>(null);
  const [plan, setPlan] = useState<Array<{ id: string; label: string }>>([]);
  useEffect(() => {
    const hs = Array.from(main.current?.querySelectorAll<HTMLElement>('h2[id]') ?? []);
    setPlan(hs.map((h) => ({ id: h.id, label: h.textContent?.trim() ?? '' })).filter((x) => x.label));
  }, [id]);
  const go = (to: string) => {
    const el = document.getElementById(to);
    if (!el) return;
    const d = el.closest('details');
    if (d) d.open = true;
    el.scrollIntoView({ behavior: document.documentElement.dataset.motion === 'off' ? 'auto' : 'smooth', block: 'start' });
  };
  return (
    <Frame wide>
      <header className="ad-head ip-head no-print">
        <BackButton onClick={onBack} label="Accueil" autoFocus />
        <div className="ad-titre">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="title-sm">{title}</h1>
          {intro && <p className="ip-intro">{intro}</p>}
        </div>
      </header>
      <div className="ip-corps">
        <div className="ip-main" ref={main}>
          {children}
        </div>
        <aside className="ip-aside no-print" aria-label="Repères">
          {plan.length > 1 && (
            <nav className="ad-carte ip-plan" aria-label="Sur cette page">
              <h2 className="ad-carte__t">Sur cette page</h2>
              <ul>
                {plan.map((x) => (
                  <li key={x.id}>
                    <button type="button" className="link" onClick={() => go(x.id)}>
                      {x.label}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <nav className="ad-carte ip-plan" aria-label="Autres pages d’information">
            <h2 className="ad-carte__t">Autres pages</h2>
            <ul>
              {LINKS.filter((l) => l.id !== id).map((l) => (
                <li key={l.id}>
                  <button type="button" className="link" onClick={() => onNav(l.id)}>
                    {l.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <p className="ip-note">Pas de publicité, pas de cookie, aucune donnée d’élève envoyée sans le choix de l’enseignant.</p>
        </aside>
      </div>
      <SiteFooter current={id} onNav={onNav} />
    </Frame>
  );
}

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="sec" aria-labelledby={id}>
      <h2 id={id} className="subhead mb-2">
        {title}
      </h2>
      <div className="space-y-2 text-[15px] leading-snug">{children}</div>
    </section>
  );
}

/** Section repliable : le titre reste un vrai titre (h2) pour les lecteurs d'écran, le contenu s'ouvre au clic ou à la touche Entrée. */
export function Fold({ id, title, open, children }: { id: string; title: string; open?: boolean; children: ReactNode }) {
  return (
    <details className="fold sec info-fold" open={open}>
      <summary>
        <h2 id={id} className="info-h">
          {title}
        </h2>
      </summary>
      <div className="info-in">{children}</div>
    </details>
  );
}

/** Trois repères chiffrés en tête de page : l'essentiel d'un coup d'œil. */
export function Facts({ items }: { items: Array<{ big: string; small: string }> }) {
  return (
    <ul className="facts">
      {items.map((f) => (
        <li key={f.small}>
          <span className="fact-big">{f.big}</span>
          <span className="fact-small">{f.small}</span>
        </li>
      ))}
    </ul>
  );
}

/** Ouvre ou ferme toutes les sections repliables de la page (impression, lecture d'un bloc). */
export function setAllFolds(open: boolean) {
  document.querySelectorAll<HTMLDetailsElement>('details.info-fold').forEach((d) => {
    d.open = open;
  });
}

export const ul = 'list-disc space-y-1 pl-5';

export interface PageProps {
  onBack: () => void;
  onNav: (v: InfoView) => void;
}
