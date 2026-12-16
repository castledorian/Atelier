import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Dialog } from './Dialog';
import { ICONS } from './SideNav';
import { Sfx } from '../game/audio';
import { loadSettings, saveSettings } from '../game/storage';
import type { Settings, TextSize } from '../game/storage';
import { loadSoundPrefs, onSoundPrefs, saveSoundPrefs } from '../game/sound/prefs';
import type { SoundPrefs } from '../game/sound/prefs';
import { playUi, previewTransition, setSoundOn } from '../game/sound/ui';
import { applyMotion } from '../game/motion';
import { NEXT_THEME, THEME_LABEL } from '../game/theme';

/**
 * Réglages du son, pour tout le site : interrupteur général, volume général, volume des bruitages de jeu, volume des sons du site,
 * musique d'ambiance (éteinte par défaut) et écoute de chaque groupe. Tout est gardé sur l'appareil.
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

function Volume({ id, label, hint, value, disabled, onChange, onListen }: { id: string; label: string; hint: string; value: number; disabled: boolean; onChange: (v: number) => void; onListen: () => void }) {
  const pct = Math.round(value * 100);
  return (
    <div className="sn-ligne">
      <label className="sn-nom" htmlFor={id}>
        {label}
        <small>{hint}</small>
      </label>
      <input id={id} className="sn-curseur" type="range" min={0} max={100} step={5} value={pct} aria-valuetext={`${pct} pour cent`} disabled={disabled} onChange={(e) => onChange(Number(e.target.value) / 100)} />
      <output className="sn-val" htmlFor={id}>
        {pct}&nbsp;%
      </output>
      <button type="button" className="at-btn at-btn--secondaire sn-ecoute" disabled={disabled} onClick={onListen}>
        Écouter
      </button>
    </div>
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

/** Lecture confortable et taille du texte : mêmes réglages que dans les menus de jeu, gardés sur l'appareil. */
function Reading() {
  const [s, setS] = useState<Settings>(() => loadSettings());
  const change = (p: Partial<Settings>) => {
    const next = { ...s, ...p };
    saveSettings(next);
    applyReading(next);
    setS(next);
  };
  return (
    <>
      <button type="button" role="switch" aria-checked={s.comfort} className="sn-general" onClick={() => change({ comfort: !s.comfort })}>
        <span className="sn-general__ico" aria-hidden="true">
          <strong>Aa</strong>
        </span>
        <span>
          <strong>Lecture confortable</strong>
          <small>Lettres plus espacées et lignes plus aérées.</small>
        </span>
      </button>
      <button type="button" role="switch" aria-checked={s.motion} className="sn-general" onClick={() => change({ motion: !s.motion })}>
        <span className="sn-general__ico" aria-hidden="true">
          <strong>~</strong>
        </span>
        <span>
          <strong>Animations et transitions</strong>
          <small>{s.motion ? 'Pages et jeux plus vivants. Décoche pour un affichage calme.' : 'Affichage calme : les pages changent sans animation.'}</small>
        </span>
      </button>
      <button type="button" className="sn-general" aria-label={`Thème : ${THEME_LABEL[s.theme]}. Changer.`} onClick={() => change({ theme: NEXT_THEME[s.theme] })}>
        <span className="sn-general__ico" aria-hidden="true">
          <strong>{s.theme === 'dark' ? 'N' : s.theme === 'light' ? 'J' : 'A'}</strong>
        </span>
        <span>
          <strong>Thème : {THEME_LABEL[s.theme]}</strong>
          <small>Clair, sombre (moins fatigant le soir) ou comme l'appareil. Touche pour changer.</small>
        </span>
      </button>
      <div className="sn-taille" role="group" aria-label="Taille du texte dans les jeux">
        <span className="sn-nom">
          Taille du texte
          <small>Dans les jeux</small>
        </span>
        <div className="sn-taille__choix">
          {TAILLES.map((t) => (
            <button key={t.id} type="button" className="at-btn at-btn--secondaire" aria-pressed={s.textSize === t.id} onClick={() => change({ textSize: t.id })}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

export default function SoundPanel({ onClose, reading = false }: { onClose: () => void; reading?: boolean }) {
  const on = useSoundOn();
  const prefs = useSoundPrefs();
  const game = useMemo(() => new Sfx('game'), []);
  useEffect(() => {
    game.unlock(); // l'ouverture de la fenêtre vient d'un clic : l'audio peut se débloquer
  }, [game]);
  const set = (p: Partial<SoundPrefs>) => saveSoundPrefs({ ...prefs, ...p });
  const listenGame = () => {
    game.unlock();
    game.enabled = true;
    window.setTimeout(() => game.play('correct'), 80);
  };
  return (
    <div className="sn-fond">
      <Dialog className="sn at-feuille" labelledBy="sn-titre" onEscape={onClose}>
        <h2 className="sn-titre" id="sn-titre">
          {reading ? 'Réglages' : 'Réglages du son'}
        </h2>
        {reading && <Reading />}
        <button type="button" role="switch" aria-checked={on} className="sn-general" onClick={() => setSoundOn(!on)}>
          <span className="sn-general__ico" aria-hidden="true">
            {on ? ICONS.son : ICONS.muet}
          </span>
          <span>
            <strong>{on ? 'Les sons sont activés' : 'Les sons sont coupés'}</strong>
            <small>{on ? 'Touche pour tout couper d’un coup.' : 'Touche pour les rétablir.'}</small>
          </span>
        </button>
        <Volume id="sn-m" label="Volume général" hint="Pour tous les sons" value={prefs.master} disabled={!on} onChange={(v) => set({ master: v })} onListen={listenGame} />
        <Volume id="sn-g" label="Bruitages des jeux" hint="Frappes, bonnes réponses, victoires" value={prefs.game} disabled={!on} onChange={(v) => set({ game: v })} onListen={listenGame} />
        <Volume id="sn-u" label="Sons du site" hint="Clics, goutte d’encre, ouverture d’un jeu" value={prefs.ui} disabled={!on} onChange={(v) => set({ ui: v })} onListen={() => playUi('inkdrop')} />
        <button type="button" role="switch" aria-checked={prefs.music} className="sn-musique" disabled={!on} onClick={() => set({ music: !prefs.music })}>
          <span aria-hidden="true" className="opt-box">
            {prefs.music ? 'x' : ' '}
          </span>
          Musique d’ambiance sur l’accueil
        </button>
        <div className="sn-pied">
          <button type="button" className="at-btn at-btn--secondaire" disabled={!on} onClick={previewTransition}>
            Écouter la transition d’encre
          </button>
          <button type="button" className="at-btn at-btn--principal" onClick={onClose}>
            Fermer
          </button>
        </div>
        <p className="sn-note">Aucun son ne démarre tout seul. Tes réglages restent sur cet appareil.</p>
      </Dialog>
    </div>
  );
}
