import type { CSSProperties, ReactNode } from 'react';

/**
 * Commandes des réglages, façon menu de jeu : interrupteur à glissière (le bouton est une goutte d'encre),
 * jauge de volume (l'encre monte dans la rainure) et choix en pastilles. Chaque pièce est un vrai contrôle accessible :
 * interrupteur = `role="switch"`, jauge = `<input type="range">`, choix = boutons `aria-pressed`. Les couleurs viennent des jetons du site.
 */

/** Goutte d'encre (même tracé partout : bouton d'interrupteur, jauge, en-tête). */
export function Goutte({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 2.6c-.4 0-6.6 7.2-6.6 11.6a6.6 6.6 0 0 0 13.2 0C18.6 9.8 12.4 2.6 12 2.6Z" fill="currentColor" />
    </svg>
  );
}

/** Interrupteur : toute la ligne se touche (cible large pour le tableau interactif et les doigts d'enfant). */
export function Switch({ checked, onChange, label, hint, disabled = false }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} className="rg-ligne rg-inter" onClick={() => onChange(!checked)}>
      <span className="rg-texte">
        <span className="rg-nom">{label}</span>
        {hint && <span className="rg-aide">{hint}</span>}
      </span>
      <span className="rg-piste" aria-hidden="true">
        <span className="rg-bouton">
          <Goutte />
        </span>
      </span>
    </button>
  );
}

/** Jauge de volume de 0 à 100, par pas de 5 ; `onListen` joue un échantillon. */
export function Jauge({ id, label, hint, value, disabled = false, onChange, onListen }: { id: string; label: string; hint: string; value: number; disabled?: boolean; onChange: (v: number) => void; onListen?: () => void }) {
  const pct = Math.round(value * 100);
  const style = { '--p': `${pct}%` } as CSSProperties;
  return (
    <div className="rg-ligne rg-jauge" data-off={disabled ? 'oui' : undefined}>
      <label className="rg-texte" htmlFor={id}>
        <span className="rg-nom">{label}</span>
        <span className="rg-aide">{hint}</span>
      </label>
      <output className="rg-val" htmlFor={id}>
        {pct}&nbsp;%
      </output>
      <input id={id} className="rg-curseur" style={style} type="range" min={0} max={100} step={5} value={pct} aria-valuetext={`${pct} pour cent`} disabled={disabled} onChange={(e) => onChange(Number(e.target.value) / 100)} />
      {onListen && (
        <button type="button" className="rg-ecoute" disabled={disabled} onClick={onListen} aria-label={`Écouter : ${label}`}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M8 5.5v13l11-6.5Z" fill="currentColor" />
          </svg>
        </button>
      )}
    </div>
  );
}

/** Choix parmi quelques valeurs, en pastilles qui se touchent ; la valeur choisie est marquée par son fond, pas seulement par sa couleur. */
export function Choix<T extends string>({ label, hint, value, options, onChange }: { label: string; hint?: string; value: T; options: Array<{ id: T; label: string; apercu?: ReactNode }>; onChange: (v: T) => void }) {
  return (
    <div className="rg-ligne rg-choix" role="group" aria-label={label}>
      <span className="rg-texte">
        <span className="rg-nom">{label}</span>
        {hint && <span className="rg-aide">{hint}</span>}
      </span>
      <span className="rg-pastilles">
        {options.map((o) => (
          <button key={o.id} type="button" className="rg-pastille" aria-pressed={value === o.id} onClick={() => onChange(o.id)}>
            {o.apercu && <span className="rg-apercu" aria-hidden="true">{o.apercu}</span>}
            <span>{o.label}</span>
          </button>
        ))}
      </span>
    </div>
  );
}

/** Groupe de lignes sous un titre court, comme une section de menu de jeu. */
export function Groupe({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="rg-groupe">
      <h3 className="rg-groupe__titre">{titre}</h3>
      <div className="rg-groupe__corps">{children}</div>
    </section>
  );
}
