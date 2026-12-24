import { BackButton } from '../components/BackButton';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Frame, Notice } from './Frame';
import { GoutteArt } from '../components/GoutteArt';
import { defaultLook } from '../game/goutte/rules';
import { Tip } from '../components/Tip';
import { explain } from '../server/api';
import { studentLogin } from '../server/student';
import type { StudentAccount } from '../server/types';
import { recover, signIn, signUp, updatePassword, freshToken } from '../server/teacher';
import type { TeacherSession } from '../server/teacher';

interface LoginProps {
  initialTab: 'student' | 'teacher';
  /** arrivée par le lien « mot de passe oublié » reçu par email */
  recovery: boolean;
  onStudent: (a: StudentAccount) => void;
  onTeacher: (s: TeacherSession | null) => void;
  onBack: () => void;
  onPrivacy: () => void;
}

export default function Login({ initialTab, recovery, onStudent, onTeacher, onBack, onPrivacy }: LoginProps) {
  const [tab, setTab] = useState<'student' | 'teacher'>(recovery ? 'teacher' : initialTab);
  const eleve = tab === 'student';
  return (
    <Frame wide>
      <div className="card-top">
        <BackButton onClick={onBack} />
      </div>
      <div className="cx">
        <aside className="cx-volet">
          <div className="cx-goutte" aria-hidden="true">
            <GoutteArt look={defaultLook()} stage={3} mood="happy" className="at-respire" />
          </div>
          <h1 className="cx-titre">{eleve ? 'Qui joue\u00a0?' : 'Espace enseignant'}</h1>
          <p className="cx-texte">
            {eleve ? 'Avec ton code, tu retrouves tes scores, tes séances et ta goutte.' : 'Créez vos classes, préparez des séances et suivez les progrès de chaque élève.'}
          </p>
        </aside>

        <div className="cx-form">
          {!recovery && (
            <div className="seg cx-onglets" role="tablist" aria-label="Type de compte">
              <button type="button" role="tab" aria-selected={eleve} className="seg-b" onClick={() => setTab('student')}>
                Élève
              </button>
              <button type="button" role="tab" aria-selected={!eleve} className="seg-b" onClick={() => setTab('teacher')}>
                Enseignant
              </button>
            </div>
          )}

          {eleve ? <StudentForm onDone={onStudent} /> : <TeacherForm recovery={recovery} onDone={onTeacher} />}
          <p className="cx-note">
            {eleve ? 'Ton enseignant voit ton prénom et tes résultats.' : 'Aucune adresse e-mail d’élève n’est demandée.'}{' '}
            <button type="button" className="link" onClick={onPrivacy}>
              Confidentialité
            </button>
          </p>
        </div>
      </div>
    </Frame>
  );
}

function StudentForm({ onDone }: { onDone: (a: StudentAccount) => void }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (clean.length !== 8 || busy) return;
    setBusy(true);
    setErr('');
    try {
      onDone(await studentLogin(clean));
    } catch (x) {
      setErr(explain(x));
      setBusy(false);
    }
  };

  return (
    <form className="form" onSubmit={submit} aria-label="Connexion élève">
      <label className="subhead" htmlFor="s-code">
        Ton code
      </label>
      <input
        id="s-code"
        aria-describedby="s-code-aide"
        className="field code-input"
        value={code}
        maxLength={11}
        inputMode="text"
        autoComplete="off"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        autoFocus
        placeholder="ABCD 2345"
        onChange={(e) => setCode(e.target.value.toUpperCase())}
      />
      <p className="cx-aide" id="s-code-aide">
        Les 8 lettres et chiffres donnés par ton enseignant.
      </p>
      {err && <Notice kind="error">{err}</Notice>}
      <button type="submit" className="btn btn-primary cx-entrer" disabled={clean.length !== 8 || busy}>
        {busy ? 'Connexion…' : 'Entrer'}
      </button>
    </form>
  );
}

type Mode = 'login' | 'signup' | 'recover' | 'newpass';

function TeacherForm({ recovery, onDone }: { recovery: boolean; onDone: (s: TeacherSession | null) => void }) {
  const [mode, setMode] = useState<Mode>(recovery ? 'newpass' : 'login');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setErr('');
    setInfo('');
    if (mode !== 'recover' && pw.length < 8) {
      setErr('Le mot de passe doit faire au moins 8 caractères.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') {
        onDone(await signIn(email.trim(), pw));
        return;
      }
      if (mode === 'signup') {
        const s = await signUp(email.trim(), pw);
        if (s) {
          onDone(s);
          return;
        }
        setInfo('Compte créé. Un e-mail de confirmation vient de vous être envoyé : cliquez sur le lien qu’il contient, puis revenez vous connecter ici.');
        setMode('login');
      } else if (mode === 'recover') {
        await recover(email.trim());
        setInfo('Si cette adresse a un compte, un e-mail vient de partir avec un lien pour choisir un nouveau mot de passe.');
        setMode('login');
      } else {
        await updatePassword(await freshToken(), pw);
        onDone(null); // la session issue du lien est déjà enregistrée
        return;
      }
    } catch (x) {
      setErr(explain(x));
    }
    setBusy(false);
  };

  const title = { login: 'Connexion enseignant', signup: 'Créer un compte enseignant', recover: 'Mot de passe oublié', newpass: 'Choisissez un nouveau mot de passe' }[mode];

  return (
    <form className="form" onSubmit={submit} aria-label={title}>
      {mode !== 'login' && <h2 className="cx-sous-titre">{title}</h2>}
      {mode !== 'newpass' && (
        <>
          <label className="subhead" htmlFor="t-mail">
            E-mail
          </label>
          <input id="t-mail" className="field" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </>
      )}
      {mode !== 'recover' && (
        <>
          <label className="subhead" htmlFor="t-pw">
            {mode === 'newpass' ? 'Nouveau mot de passe' : 'Mot de passe'}
            {mode !== 'login' && <Tip label="Règle du mot de passe">8 caractères au minimum.</Tip>}
          </label>
          <input
            id="t-pw"
            className="field"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            required
          />
        </>
      )}
      {info && <Notice kind="ok">{info}</Notice>}
      {err && <Notice kind="error">{err}</Notice>}
      <div>
        <button type="submit" className="btn btn-primary cx-entrer" disabled={busy}>
          {busy ? 'Un instant…' : { login: 'Me connecter', signup: 'Créer mon compte', recover: 'Envoyer le lien', newpass: 'Enregistrer' }[mode]}
        </button>
      </div>
      {mode !== 'newpass' && (
        <div className="form-links">
          {mode !== 'login' && (
            <button type="button" className="link" onClick={() => setMode('login')}>
              J’ai déjà un compte
            </button>
          )}
          {mode !== 'signup' && (
            <button type="button" className="link" onClick={() => setMode('signup')}>
              Créer un compte
            </button>
          )}
          {mode === 'login' && (
            <button type="button" className="link" onClick={() => setMode('recover')}>
              Mot de passe oublié
            </button>
          )}
        </div>
      )}
    </form>
  );
}
