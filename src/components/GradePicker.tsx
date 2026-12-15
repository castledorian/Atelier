import { useEffect, useRef } from 'react';
import { GRADES, gradeLabel, gradeSide } from '../game/grade';
import type { Grade } from '../game/grade';

/**
 * Le niveau des jeux, dans un volet repliable (l'accueil reste dégagé).
 * Élève connecté : le ou les niveaux de sa classe (fixés par l'enseignant) sont marqués d'un point ; une classe mixte (ex. CM1 et CM2)
 * en a plusieurs et l'élève choisit le sien. Il peut aussi descendre pour réviser ou monter pour prendre de l'avance,
 * puis revenir à sa classe d'un geste. Les séances de l'enseignant ne sont pas touchées : elles gardent leur propre réglage.
 * `ask` : classe mixte dont l'élève n'a pas encore choisi son niveau, le volet s'ouvre.
 * Une fois le niveau choisi, le volet devient un petit panneau posé sur la page (rien ne bouge en dessous) ;
 * il se ferme au choix, au clic ailleurs ou avec Échap.
 */
export default function GradePicker({ grade, homes, ask = false, onPick }: { grade: Grade | null; homes: Grade[]; ask?: boolean; onPick: (g: Grade | null) => void }) {
  const side = grade ? gradeSide(grade, homes) : 0;
  const note = side < 0 ? 'révision' : side > 0 ? 'en avance' : homes.length > 0 && grade ? 'ma classe' : '';
  const single = homes.length === 1 ? homes[0] : null;
  const inline = grade === null || ask;
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (inline) return;
    const el = ref.current;
    if (!el) return;
    const away = (e: Event) => {
      if (el.open && !(e.target instanceof Node && el.contains(e.target))) el.open = false;
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !el.open) return;
      el.open = false;
      el.querySelector('summary')?.focus();
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [inline]);
  const choose = (g: Grade | null) => {
    onPick(g);
    if (!inline && ref.current) ref.current.open = false;
  };
  return (
    <details ref={ref} className="ac-niveau" data-inline={inline ? 'yes' : 'no'} open={inline}>
      <summary className="ac-niveau__resume">
        Niveau{grade ? <strong className="ac-niveau__val">{gradeLabel(grade)}</strong> : null}
        {note && (
          <span className="ac-niveau__note" data-shift={side < 0 ? 'down' : side > 0 ? 'up' : 'home'}>
            {note}
          </span>
        )}
      </summary>
      <div className="ac-niveau__panneau">
        <div className="ac-niveau__choix" role="radiogroup" aria-label="Niveau des jeux">
          {GRADES.map((g) => (
            <button key={g.id} type="button" role="radio" aria-checked={grade === g.id} className="ac-niveau__b" onClick={() => choose(g.id === single ? null : g.id)}>
              {g.label}
              {homes.includes(g.id) && (
                <>
                  <span className="ac-niveau__point" aria-hidden="true">
                    •
                  </span>
                  <span className="sr-only"> (ma classe)</span>
                </>
              )}
            </button>
          ))}
        </div>
        {homes.length > 0 && side !== 0 && (
          <button type="button" className="at-lien ac-niveau__retour" onClick={() => choose(null)}>
            Revenir à ma classe ({homes.map(gradeLabel).join(' ou ')})
          </button>
        )}
      </div>
    </details>
  );
}
