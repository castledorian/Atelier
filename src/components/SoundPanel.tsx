import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Dialog } from './Dialog';
import { ICONS } from './SideNav';
import { Sfx } from '../game/audio';
import { loadSettings, saveSettings } from '../game/storage';
import type { Settings, TextSize } from '../game/storage';
import { loadSoundPrefs, onSoundPrefs, saveSoundPrefs } from '../game/sound/prefs';
import type { SoundPrefs } from '../game/sound/prefs';
import { playUi, previewTransition, setSoundOn } from '../game/sound/ui';
import { applyMotion } from '../game/motion';
import { THEME_LABEL } from '../game/theme';
import type { ThemePref } from '../game/theme';
import { Choix, Goutte, Groupe, Jauge, Switch } from './Controls';

/**
 * Réglages, pour tout le site, en deux rubriques : « Affichage » (lecture, animations, thème, taille du texte) et « Son » (interrupteur général,
 * trois jauges, musique d'ambiance éteinte par défaut, écoute). Les menus de jeu n'ouvrent que la rubrique « Son ». Tout est gardé sur l'appareil.
 * Les commandes (interrupteur, jauge, choix) sont dans Controls.tsx, leurs styles dans styles/v2/reglages.css.
 */

export const useSoundOn = (): boolean => useSyncExternalStore(onSoundPrefs, () => loadSettings().sound);
export const useSoundPrefs = (): SoundPrefs => useSyncExternalStore(onSoundPrefs, loadSoundPrefs);

/** Bouton « couper / rétablir tous les sons », à portée de main sur l'accueil. */
export function MuteButton({ className = '' }: { className?: string }) {
  const on = useSoundOn();
  return (
    <button type="button" className={`ac-muet ${className}`.trim()} aria-pressed={!on} onClick={() => setSoundOn(!on)} data-silent="">
      <span className="ac-muet__ico" aria-hidden="true">
        {on ? ICONS.son : ICONS.muet}
      </span>
      <span className="sr-only">{on ? 'Couper tous les sons' : 'Rétablir les sons'}</span>
      <span aria-hidden="true" className="ac-muet__txt">
        {on ? 'Son' : 'Muet'}
      </span>
    </button>
  );
}

const TAILLES: Array<{ id: TextSize; label: string }> = [
  { id: 'normal', label: 'Normal' },
  { id: 'large', label: 'Grand' },
  { id: 'xlarge', label: 'Très grand' },
];

/** Applique tout de suite les réglages de lecture à la page (les jeux les relisent à leur ouverture). */
export function applyReading(s: Pick<Settings, 'comfort' | 'textSize' | 'motion'>) {
  document.documentElement.dataset.comfort = s.comfort ? 'on' : 'off';
  document.documentElement.dataset.text = s.textSize;
  applyMotion(s.motion);
}

const THEMES: ThemePref[] = ['light', 'dark', 'auto'];

/** Section « Affichage » : lecture, animations, thème, taille du texte. Mêmes réglages que dans les menus de jeu, gardés sur l'appareil. */
function Affichage() {
  const [s, setS] = useState<Settings>(() => loadSettings());
  const change = (p: Partial<Settings>) => {
    const next = { ...s, ...p };
    saveSettings(next);
    applyReading(next);
    setS(next);
  };
  return (
    <>
      <Groupe titre="Confort de lecture">
        <Switch checked={s.comfort} onChange={(v) => change({ comfort: v })} label="Lecture confortable" hint="Lettres plus espacées, lignes plus aérées." />
        <Choix label="Taille du texte" hint="Dans les jeux" value={s.textSize} options={TAILLES.map((t, i) => ({ id: t.id, label: t.label, apercu: <span style={{ fontSize: `${0.95 + i * 0.22}rem` }}>Aa</span> }))} onChange={(v) => change({ textSize: v })} />
      </Groupe>
      <Groupe titre="Ambiance">
        <Switch checked={s.motion} onChange={(v) => change({ motion: v })} label="Animations et transitions" hint={s.motion ? 'Pages et jeux plus vivants.' : 'Affichage calme : les pages changent sans animation.'} />
        <Choix label="Thème" hint="Le sombre fatigue moins le soir." value={s.theme} options={THEMES.map((t) => ({ id: t, label: THEME_LABEL[t] }))} onChange={(v) => change({ theme: v })} />
      </Groupe>
    </>
  );
}

/** Section « Son » : interrupteur général, trois jauges, musique, écoute de la transition. */
function Son({ listenGame }: { listenGame: () => void }) {
  const on = useSoundOn();
  const prefs = useSoundPrefs();
  const set = (p: Partial<SoundPrefs>) => saveSoundPrefs({ ...prefs, ...p });
  return (
    <>
      <Groupe titre="Sons du site">
        <Switch checked={on} onChange={setSoundOn} label={on ? 'Les sons sont activés' : 'Les sons sont coupés'} hint="Un seul bouton pour tout couper d'un coup." />
        <Switch checked={prefs.music} onChange={(v) => set({ music: v })} disabled={!on} label="Musique d'ambiance" hint="Sur l'accueil. Elle ne démarre jamais toute seule." />
      </Groupe>
      <Groupe titre="Volumes">
        <Jauge id="sn-m" label="Volume général" hint="Pour tous les sons" value={prefs.master} disabled={!on} onChange={(v) => set({ master: v })} onListen={listenGame} />
        <Jauge id="sn-g" label="Bruitages des jeux" hint="Frappes, bonnes réponses, victoires" value={prefs.game} disabled={!on} onChange={(v) => set({ game: v })} onListen={listenGame} />
        <Jauge id="sn-u" label="Sons du site" hint="Clics, goutte d'encre, ouverture d'un jeu" value={prefs.ui} disabled={!on} onChange={(v) => set({ ui: v })} onListen={() => playUi('inkdrop')} />
        <div className="rg-ligne rg-action">
          <span className="rg-texte">
            <span className="rg-nom">Transition d'encre</span>
            <span className="rg-aide">Le son quand on change de page.</span>
          </span>
          <button type="button" className="at-btn at-btn--secondaire rg-essai" disabled={!on} onClick={previewTransition}>
            Écouter
          </button>
        </div>
      </Groupe>
    </>
  );
}

type Onglet = 'affichage' | 'son';
const ONGLETS: Array<{ id: Onglet; label: string }> = [
  { id: 'affichage', label: 'Affichage' },
  { id: 'son', label: 'Son' },
];

export default function SoundPanel({ onClose, reading = false }: { onClose: () => void; reading?: boolean }) {
  const game = useMemo(() => new Sfx('game'), []);
  const [onglet, setOnglet] = useState<Onglet>(reading ? 'affichage' : 'son');
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  useEffect(() => {
    game.unlock(); // l'ouverture de la fenêtre vient d'un clic : l'audio peut se débloquer
  }, [game]);
  const listenGame = () => {
    game.unlock();
    game.enabled = true;
    window.setTimeout(() => game.play('correct'), 80);
  };
  /** Flèches gauche/droite entre les onglets (modèle WAI-ARIA « tabs »). */
  const keys = (e: React.KeyboardEvent, i: number) => {
    const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? ONGLETS.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    const k = (to + ONGLETS.length) % ONGLETS.length;
    setOnglet(ONGLETS[k].id);
    tabs.current[k]?.focus();
  };
  return (
    <div className="sn-fond">
      <Dialog className="sn at-feuille" labelledBy="sn-titre" onEscape={onClose}>
        <header className="rg-tete">
          <span className="rg-badge" aria-hidden="true">
            <Goutte />
          </span>
          <div className="rg-tete__texte">
            <h2 className="rg-titre" id="sn-titre">
              {reading ? 'Réglages' : 'Réglages du son'}
            </h2>
            <p className="rg-sous">Gardés sur cet appareil.</p>
          </div>
          <button type="button" className="rg-fermer" onClick={onClose} aria-label="Fermer les réglages">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        {reading && (
          <div className="rg-onglets" role="tablist" aria-label="Rubriques des réglages">
            {ONGLETS.map((o, i) => (
              <button key={o.id} ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={`rg-t-${o.id}`} aria-selected={onglet === o.id} aria-controls="rg-corps" tabIndex={onglet === o.id ? 0 : -1} className="rg-onglet" onClick={() => setOnglet(o.id)} onKeyDown={(e) => keys(e, i)}>
                {o.label}
              </button>
            ))}
          </div>
        )}
        <div className="rg-corps" id="rg-corps" role={reading ? 'tabpanel' : undefined} aria-labelledby={reading ? `rg-t-${onglet}` : undefined}>
          {onglet === 'affichage' ? <Affichage /> : <Son listenGame={listenGame} />}
        </div>
        <footer className="rg-pied">
          <p className="rg-note">Aucun son ne démarre tout seul.</p>
          <button type="button" className="at-btn at-btn--principal" onClick={onClose}>
            Terminé
          </button>
        </footer>
      </Dialog>
    </div>
  );
}
