/** Les trois étoiles de fin de partie, dessinées (pleines ou vides), partagées par les jeux. Jamais un caractère de texte. */
export function StarRow({ n }: { n: number }) {
  return (
    <p className="star-row" role="img" aria-label={`${n} étoile${n > 1 ? 's' : ''} sur 3`}>
      {[0, 1, 2].map((i) => (
        <svg key={i} className={i < n ? 'star is-on is-new' : 'star'} style={{ animationDelay: `${0.15 + i * 0.32}s` }} viewBox="0 0 48 46" aria-hidden="true" focusable="false">
          <path d="M24 3.5l5.9 12.2 13.4 1.8-9.8 9.3 2.5 13.3L24 33.5 11.9 40.1l2.5-13.3-9.8-9.3 13.4-1.8z" />
        </svg>
      ))}
    </p>
  );
}

/** Flèche de commande (gauche ou droite), au même trait que les autres pictogrammes. */
export function Chevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg className="chevron" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false">
      <path d={dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Coche, pour « Valider ». */
export function Check() {
  return (
    <svg className="check-ico" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false">
      <path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
