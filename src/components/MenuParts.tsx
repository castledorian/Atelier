import { Fragment, useState } from 'react';
import SoundPanel from './SoundPanel';
import { Check } from './Screens';
import type { Settings, TextSize } from '../game/storage';
import { NEXT_THEME, THEME_LABEL } from '../game/theme';

/** Éléments communs aux menus des jeux. */

const TEXT_LABEL: Record<TextSize, string> = { normal: 'normal', large: 'grand', xlarge: 'très grand' };
const NEXT_SIZE: Record<TextSize, TextSize> = { normal: 'large', large: 'xlarge', xlarge: 'normal' };

/**
 * Prénom affiché dans les meilleurs scores de cet appareil (sans compte élève seulement).
 * Il n'est plus demandé dans le menu pour lancer une partie : on le règle ici, une fois, pour tous les jeux.
 */
export function PlayerName({ settings, onChange }: { settings: Settings; onChange: (p: Partial<Settings>) => void }) {
  return (
    <div className="mt-[var(--sp)] flex flex-wrap items-center gap-x-3 gap-y-1">
      <label className="subhead" htmlFor="player-name">
        Prénom pour les scores
      </label>
      <input
        id="player-name"
        className="field"
        value={settings.name}
        maxLength={12}
        size={12}
        placeholder="TON PRÉNOM"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        enterKeyHint="done"
        onChange={(e) => onChange({ name: e.target.value.toUpperCase() })}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === 'Escape') {
            e.preventDefault();
            e.currentTarget.blur();
          }
        }}
      />
    </div>
  );
}

/** Rubrique « Réglages » : son, lecture confortable, taille du texte (et secousses quand le jeu en a) ; `askName` : prénom des scores (sans compte). */
export function SettingsRow({ settings, onChange, shake = false, askName = false }: { settings: Settings; onChange: (p: Partial<Settings>) => void; shake?: boolean; askName?: boolean }) {
  const [soundOpen, setSoundOpen] = useState(false);
  return (
    <>
    {soundOpen && <SoundPanel onClose={() => setSoundOpen(false)} />}
    <div className="flex flex-wrap gap-x-2 gap-y-1" role="group" aria-label="Options">
      <Check on={settings.sound} onClick={() => onChange({ sound: !settings.sound })}>
        Son
      </Check>
      <button type="button" className="opt" onClick={() => setSoundOpen(true)}>
        Volume…
      </button>
      {shake && (
        <Check on={settings.shake} onClick={() => onChange({ shake: !settings.shake })}>
          Secousses
        </Check>
      )}
      <Check on={settings.comfort} onClick={() => onChange({ comfort: !settings.comfort })}>
        Lecture confortable
      </Check>
      <Check on={settings.motion} onClick={() => onChange({ motion: !settings.motion })}>
        Animations
      </Check>
      <button
        type="button"
        className="opt"
        aria-label={`Thème : ${THEME_LABEL[settings.theme]}. Changer.`}
        onClick={() => onChange({ theme: NEXT_THEME[settings.theme] })}
      >
        Thème&nbsp;: <strong className="text-ribbon">{THEME_LABEL[settings.theme]}</strong>
      </button>
      <button
        type="button"
        className="opt"
        aria-label={`Taille du texte : ${TEXT_LABEL[settings.textSize]}. Changer.`}
        onClick={() => onChange({ textSize: NEXT_SIZE[settings.textSize] })}
      >
        Texte&nbsp;: <strong className="text-ribbon">{TEXT_LABEL[settings.textSize]}</strong>
      </button>
    </div>
    {askName && <PlayerName settings={settings} onChange={onChange} />}
    </>
  );
}

/** Un titre animé : chaque lettre est « tamponnée » l'une après l'autre (les lettres sont cachées aux lecteurs d'écran, `label` les remplace). */
/** Pastille « Bêta » : le jeu est jouable mais pas terminé. */
export function BetaBadge({ className = '' }: { className?: string }) {
  return (
    <span className={`beta-badge ${className}`.trim()} title="Jeu en cours de finition">
      Bêta
    </span>
  );
}

export function StampTitle({ id, label, lines, beta }: { id: string; label: string; lines: Array<{ text: string; ribbon?: string }>; beta?: boolean }) {
  let at = 80;
  return (
    <>
    <h1 id={id} className="title title-2l" aria-label={beta ? `${label} (bêta)` : label}>
      {lines.map((line, li) => (
        <Fragment key={li}>
          <span className="tl" aria-hidden="true">
            {line.ribbon && (
              <>
                <span className="text-ribbon" style={{ animationDelay: `${(at += 70)}ms` }}>
                  {line.ribbon}
                </span>
                {' '}
              </>
            )}
            {line.text.split('').map((ch, i) => (
              <span key={i} style={{ animationDelay: `${(at += 70)}ms` }}>
                {ch}
              </span>
            ))}
          </span>{' '}
        </Fragment>
      ))}
      {beta && <BetaBadge className="beta-title" />}
    </h1>
    {beta && <p className="beta-note">Version bêta : le jeu est jouable, mais encore en cours de finition.</p>}
    </>
  );
}
