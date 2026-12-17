import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useRovingArrows } from './components/roving';
import { isFramed } from './server/framed';
import FramedNotice from './pages/FramedNotice';
import App from './App';
import BreakNotice from './components/BreakNotice';
import CheatNotice from './components/CheatNotice';
import { useInstall } from './install';
import Course from './games/Course';
import Facteur from './games/Facteur';
import Lexique from './games/Lexique';
import Memory from './games/Memory';
import Pliage from './games/Pliage';
import Carte from './games/Carte';
import Horloge from './games/Horloge';
import Robot from './games/Robot';
import Spelling from './games/Spelling';
import Admin from './pages/Admin';
import Cave from './pages/Cave';
import MaGoutte from './pages/MaGoutte';
import GainToast from './components/GainToast';
import { GOUTTE_ON, setGoutteOwner } from './game/goutte/store';
import { CAVE_ON } from './game/boss/state';
import Dashboard from './pages/Dashboard';
import Home from './pages/Home';
import AppLayout from './components/AppLayout';
import type { NavId } from './components/AppLayout';
import Login from './pages/Login';
import Sessions from './pages/Sessions';
import { About, Accessibility, Contact, Credits, News, isInfoView } from './pages/Info';
import { allowedView, historyStep, isGameView, readNavState, viewTitle } from './nav';
import type { NavState, View } from './nav';
import Privacy from './pages/Privacy';
import { armPageSound, turnPage } from './game/pageTurn';
import { inkBusy, inkRun } from './game/ink';
import { playUi } from './game/sound/ui';
import { isAdmin } from './server/admin';
import { serverEnabled } from './server/api';
import { loadStudent, saveStudent, studentLogout } from './server/student';
import { loadTeacher, saveTeacher, signOut, takeAuthHash } from './server/teacher';
import type { TeacherSession } from './server/teacher';
import type { SessionInfo, StudentAccount } from './server/types';
import { applyMotion } from './game/motion';

// Lien reçu par email (confirmation d'inscription / mot de passe oublié) : lu une seule fois, au chargement de la page.
const ARRIVAL = serverEnabled() ? takeAuthHash() : null;

/** Racine : accueil, connexion, espace enseignant et jeux. */
export default function Shell() {
  useRovingArrows();
  useEffect(() => applyMotion(), []);
  return (
    <>
      <Pages />
      <CheatNotice />
      {GOUTTE_ON && <GainToast />}
    </>
  );
}

function Pages() {
  const [student, setStudent] = useState<StudentAccount | null>(() => (serverEnabled() ? loadStudent() : null));
  // chaque élève a sa goutte, même sur une tablette partagée
  setGoutteOwner(student?.student.id ?? null);
  const [teacher, setTeacher] = useState<TeacherSession | null>(() => (serverEnabled() ? loadTeacher() : null));
  const [recovery, setRecovery] = useState(ARRIVAL?.type === 'recovery');
  const [tab, setTab] = useState<'student' | 'teacher'>('student');
  const [view, setViewRaw] = useState<View>(ARRIVAL ? (ARRIVAL.type === 'recovery' ? 'login' : 'dashboard') : 'home');
  /** Changement d'écran demandé par un clic : il passe par la transition d'encre (sans animation si la personne l'a réduite). */
  const setView = useCallback((v: View) => inkRun(() => setViewRaw(v)), []);

  /** le compte enseignant est aussi administrateur du site (réponse du serveur) */
  const [admin, setAdmin] = useState(false);
  const teacherId = teacher?.email ?? '';
  useEffect(() => {
    let live = true;
    if (!teacherId) setAdmin(false);
    else void isAdmin().then((ok) => live && setAdmin(ok));
    return () => {
      live = false;
    };
  }, [teacherId]);

  /** séance de classe en cours de jeu (null = jeu libre) */
  const [active, setActive] = useState<SessionInfo | null>(null);

  // bruit de page à chaque changement d'écran (pas au premier affichage)
  const lastView = useRef(view);
  useEffect(() => {
    armPageSound();
    if (lastView.current === view) return;
    lastView.current = view;
    turnPage();
    // un jeu qui s'ouvre : « bloup » et trois notes douces, calés sur le retrait de l'encre quand il y en a un
    if (isGameView(view)) playUi('launch', inkBusy() ? 380 : 0);
  }, [view]);

  // Historique du navigateur : un écran = une entrée, pour que « Retour » (navigateur, geste d'Android) revienne à l'écran
  // précédent au lieu de quitter le site (règles et tests dans nav.ts).
  const who = { teacher: teacher !== null, student: student !== null, admin };
  const whoRef = useRef(who);
  whoRef.current = who;
  const historyBooted = useRef(false);
  useEffect(() => {
    const step = historyStep(!historyBooted.current, history.state, view);
    historyBooted.current = true;
    const entry: NavState = { atelier: true, view };
    if (step === 'replace') history.replaceState(entry, '');
    else if (step === 'push') history.pushState(entry, '');
  }, [view]);
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const next = allowedView(readNavState(e.state) ?? 'home', whoRef.current);
      if (!isGameView(next)) setActive(null);
      setViewRaw(next); // « Retour » du navigateur : changement immédiat, sans transition
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Titre de l'onglet propre à chaque écran (la grotte gère le sien : son titre change avec la partie).
  const shownView = allowedView(view, who);
  useEffect(() => {
    if (shownView !== 'cave') document.title = viewTitle(shownView);
  }, [shownView]);

  // À chaque changement d'écran, le focus va sur le titre : un lecteur d'écran l'annonce, le clavier repart d'en haut
  // (sans voler le focus d'un bouton que l'écran a déjà pris, comme « Commencer », et sans rien faire au premier affichage).
  const focusReady = useRef(false);
  useEffect(() => {
    if (!focusReady.current) {
      focusReady.current = true;
      return;
    }
    const id = window.requestAnimationFrame(() => {
      const now = document.activeElement;
      if (now && now !== document.body && now !== document.documentElement) return;
      const title = document.querySelector<HTMLElement>('main h1, h1');
      if (!title) return;
      if (!title.hasAttribute('tabindex')) title.setAttribute('tabindex', '-1');
      title.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(id);
  }, [view]);

  const install = useInstall();
  const home = useCallback(() => {
    setActive(null);
    setView('home');
  }, []);
  const toSessions = useCallback(() => {
    setActive(null);
    setView('sessions');
  }, []);

  const logout = useCallback(() => {
    if (student) {
      void studentLogout(student.token);
      saveStudent(null);
      setStudent(null);
    }
    if (teacher) {
      void signOut(teacher);
      setTeacher(null);
    }
    setView('home');
  }, [student, teacher]);

  /** Session d'élève expirée : on repasse par la connexion. */
  const sessionLost = useCallback(() => {
    saveStudent(null);
    setStudent(null);
    setActive(null);
    setTab('student');
    setView('login');
  }, []);

  /** Déconnexion de l'enseignant quand sa session n'est plus valable. */
  const teacherLost = useCallback(() => {
    setTeacher(null);
    setTab('teacher');
    setView('login');
  }, []);

  /** Menu commun des pages hors jeu (barre latérale marine, comme l'accueil). */
  const inLayout = (current: NavId | null, page: ReactNode) => (
    <AppLayout
      current={current}
      who={{ student: student !== null, teacher: teacher !== null, online: serverEnabled(), goutteOn: GOUTTE_ON, caveOn: CAVE_ON }}
      go={{
        home,
        sessions: toSessions,
        goutte: () => GOUTTE_ON && student && setView('goutte'),
        cave: () => CAVE_ON && (student || teacher) && setView('cave'),
        dashboard: () => setView('dashboard'),
        admin: admin ? () => setView('admin') : undefined,
        login: () => {
          setTab('student');
          setView('login');
        },
        info: setView,
      }}
    >
      {page}
    </AppLayout>
  );

  if (view === 'privacy') return inLayout(null, <Privacy onBack={home} onNav={setView} />);
  if (isInfoView(view)) {
    const page = { onBack: home, onNav: setView };
    if (view === 'news') return inLayout(null, <News {...page} />);
    if (view === 'about') return inLayout(null, <About {...page} />);
    if (view === 'a11y') return inLayout(null, <Accessibility {...page} />);
    if (view === 'credits') return inLayout(null, <Credits {...page} />);
    if (view === 'contact') return inLayout('aide', <Contact {...page} />);
  }

  // les espaces connectés ne s'ouvrent pas dans une page intégrée (voir server/framed.ts)
  if ((view === 'login' || view === 'dashboard' || view === 'admin') && isFramed()) return <FramedNotice onBack={home} />;

  if (view === 'login') {
    return inLayout('code',
      (
      <Login
        onPrivacy={() => setView('privacy')}
        initialTab={tab}
        recovery={recovery}
        onBack={() => {
          setRecovery(false);
          home();
        }}
        onStudent={(a) => {
          saveStudent(a);
          setStudent(a);
          setTeacher(null);
          setView('home');
        }}
        onTeacher={(s) => {
          setRecovery(false);
          setTeacher(s ?? loadTeacher());
          saveStudent(null);
          setStudent(null);
          setView('dashboard');
        }}
      />
      ),
    );
  }

  if (view === 'dashboard' && teacher) {
    return inLayout('ecole',
      (
      <Dashboard
        email={teacher.email}
        onHome={home}
        onSignOut={teacherLost}
        onAccountDeleted={() => {
          saveTeacher(null);
          setTeacher(null);
          setView('home');
        }}
      />
      ),
    );
  }

  if (view === 'admin' && teacher && admin) {
    return inLayout('admin', <Admin email={teacher.email} onHome={home} onSignOut={teacherLost} />);
  }

  if (view === 'goutte' && GOUTTE_ON && student && !teacher) return inLayout('goutte', <MaGoutte token={student?.token ?? null} onBack={home} />);
  if (view === 'cave' && CAVE_ON && (student || teacher)) return inLayout('grotte', <Cave onBack={home} studentName={student?.student.name ?? null} isTeacher={teacher !== null} token={student?.token ?? null} />);

  if (view === 'sessions' && student) {
    return inLayout('seances',
      (
      <Sessions
        account={student}
        onBack={home}
        onSessionLost={sessionLost}
        onPlay={(s) => {
          setActive(s);
          setView(s.game);
        }}
      />
      ),
    );
  }

  if (view === 'typing' || view === 'math' || view === 'memory' || view === 'spelling' || view === 'lexique' || view === 'facteur' || view === 'pliage' || view === 'carte' || view === 'horloge' || view === 'robot') {
    const props = { key: active?.id ?? 'free', account: student, onHome: home, onSessionLost: sessionLost, session: active, onSessions: toSessions };
    const { key, ...rest } = props;
    return (
      <>
        {view === 'typing' && <App key={key} {...rest} install={install} />}
        {view === 'math' && <Course key={key} {...rest} />}
        {view === 'memory' && <Memory key={key} {...rest} />}
        {view === 'spelling' && <Spelling key={key} {...rest} />}
        {view === 'lexique' && <Lexique key={key} {...rest} />}
        {view === 'facteur' && <Facteur key={key} {...rest} />}
        {view === 'pliage' && <Pliage key={key} {...rest} />}
        {view === 'carte' && <Carte key={key} {...rest} />}
        {view === 'horloge' && <Horloge key={key} {...rest} />}
        {view === 'robot' && <Robot key={key} {...rest} />}
        {active === null && <BreakNotice key={view} />}
      </>
    );
  }

  return (
    <Home
      student={student}
      teacher={teacher}
      onPlay={(g) => {
        setActive(null);
        setView(g);
      }}
      onSessions={() => setView('sessions')}
      onLogin={(t) => {
        setTab(t);
        setView('login');
      }}
      onDashboard={() => setView('dashboard')}
      onAdmin={admin ? () => setView('admin') : undefined}
      onCave={() => CAVE_ON && (student || teacher) && setView('cave')}
      onGoutte={() => GOUTTE_ON && student && setView('goutte')}
      onInfo={setView}
      onLogout={logout}
      install={install}
    />
  );
}
