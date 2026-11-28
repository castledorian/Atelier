import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * Bulle d'information : un petit « i » à côté d'un titre ou d'un chiffre. Le détail n'encombre pas la page :
 * il s'affiche au survol de la souris, au clavier (Tab) et d'un toucher sur tablette ; Échap ou un toucher ailleurs le ferme.
 *
 * Pourquoi elle est faite ainsi (le survol clignotait, et un clic pouvait la bloquer) :
 *  - la bulle est posée dans <body> : elle ne subit plus les transformations, le défilement ni le `container-type` d'un tableau ;
 *  - elle ne reçoit jamais la souris (pointer-events: none) : elle ne peut pas voler le survol au « i » et provoquer
 *    la boucle « ouvre, ferme, rouvre » ;
 *  - la fermeture au survol est retardée de quelques instants, pour qu'un petit tremblement de la main ne la ferme pas ;
 *  - à la souris, le survol suffit et le clic n'a aucun effet ; le clic ne remonte jamais à l'élément parent
 *    (titre de colonne triable, ligne cliquable) ; au toucher et au clavier, il ouvre et ferme la bulle ;
 *  - un clic de souris sur le « i » ne l'ouvre pas par le focus : seul le focus au clavier le fait.
 */
const CLOSE_DELAY = 140;

export function Tip({ children, label = 'Plus d’informations' }: { children: ReactNode; label?: string }) {
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const lastPointer = useRef<string>('');
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; below: boolean } | null>(null);
  const open = hover || focus || pinned;

  const closeAll = useCallback(() => {
    window.clearTimeout(timer.current);
    setHover(false);
    setFocus(false);
    setPinned(false);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // position : au-dessus du « i » si la place y est, sinon en dessous ; toujours à l'intérieur de l'écran
  useLayoutEffect(() => {
    if (!open || !btn.current || !box.current) return;
    const b = btn.current.getBoundingClientRect();
    const w = box.current.offsetWidth;
    const h = box.current.offsetHeight;
    const vw = document.documentElement.clientWidth;
    const left = Math.max(8, Math.min(vw - w - 8, b.left + b.width / 2 - w / 2));
    const below = b.top - h - 12 < 8;
    setPos({ left, top: below ? b.bottom + 10 : b.top - h - 10, below });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && closeAll();
    const away = (e: PointerEvent) => {
      if (btn.current?.contains(e.target as Node)) return;
      closeAll();
    };
    // le défilement déplace le « i » : la bulle se referme plutôt que de rester à l'ancienne place
    window.addEventListener('keydown', key);
    window.addEventListener('pointerdown', away);
    window.addEventListener('scroll', closeAll, true);
    window.addEventListener('resize', closeAll);
    return () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('pointerdown', away);
      window.removeEventListener('scroll', closeAll, true);
      window.removeEventListener('resize', closeAll);
    };
  }, [open, closeAll]);

  return (
    <>
      <button
        ref={btn}
        type="button"
        className="tip-i"
        aria-label={label}
        aria-describedby={open ? id : undefined}
        aria-expanded={open}
        onPointerDown={(e) => {
          lastPointer.current = e.pointerType;
        }}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'mouse') return;
          window.clearTimeout(timer.current);
          setHover(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'mouse') return;
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => setHover(false), CLOSE_DELAY);
        }}
        onFocus={(e) => {
          // au clavier seulement : un clic de souris donne aussi le focus, mais c'est le survol qui ouvre
          if (e.currentTarget.matches(':focus-visible')) setFocus(true);
        }}
        onBlur={() => setFocus(false)}
        onKeyDown={() => {
          lastPointer.current = 'key';
        }}
        onClick={(e) => {
          // le clic ne doit rien déclencher autour (tri d'une colonne, ouverture d'une fiche…)
          e.stopPropagation();
          e.preventDefault();
          if (lastPointer.current === 'mouse') return;
          setPinned((p) => !p);
          setFocus(false);
        }}
      >
        <span aria-hidden="true">i</span>
      </button>
      {open &&
        createPortal(
          <span
            ref={box}
            id={id}
            role="tooltip"
            className={`tip-box${pos?.below ? ' tip-below' : ''}`}
            style={pos ? { left: pos.left, top: pos.top } : { left: -9999, top: 0 }}
          >
            {children}
          </span>,
          document.body,
        )}
    </>
  );
}
