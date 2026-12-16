import { GOUTTE_ON, loadLastGame } from '../game/goutte/store';
import { GoutteArt } from '../components/GoutteArt';
import { defaultLook } from '../game/goutte/rules';
import { CarteJeu, GoutteInvite, GrotteCarte, Reprise } from '../components/HomeParts';
import InkField from '../components/InkField';
import { GameArt } from '../components/GameArt';
import SideNav, { ICONS } from '../components/SideNav';
import SoundPanel, { MuteButton, applyReading, useSoundOn, useSoundPrefs } from '../components/SoundPanel';
import type { NavItem } from '../components/SideNav';
import type { Card } from '../components/HomeParts';
import { pickResume } from '../game/resume';
import type { SessionInfo } from '../server/types';
import GoutteNook from '../components/GoutteNook';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { BetaBadge } from '../components/MenuParts';
import { SiteFooter } from './Info';
import type { InfoView } from './Info';
import { Tip } from '../components/Tip';
import type { PreviewGame } from '../components/Preview';
import PreviewWindow from '../components/PreviewWindow';
import type { InstallInfo } from '../components/Screens';
import { GAMES, JEU_THEME } from '../content/games';
import { serverEnabled } from '../server/api';
import { fetchSessionsInfo } from '../server/student';
import type { StudentAccount } from '../server/types';
import { loadCourseStamps } from '../game/course/scores';
import { isAvailable, loadClassGrade, loadClassGrades, loadGrade, loadPracticeGrade, saveClassGrade, saveGrade, savePracticeGrade } from '../game/grade';
import GradePicker from '../components/GradePicker';
import type { Grade } from '../game/grade';
import { loadSettings, loadTypingStamps } from '../game/storage';
import { Ambiance } from '../game/ambiance';
import { CAVE_ON, loadBoss, phaseOf } from '../game/boss/state';
import { formAt, formName, sceneStageOf } from '../game/boss/forms';
import type { TeacherSession } from '../server/teacher';
import { motionReduced } from '../game/motion';

interface HomeProps {
  student: StudentAccount | null;
  teacher: TeacherSession | null;
  onPlay: (game: 'typing' | 'math' | 'memory' | 'spelling' | 'lexique' | 'facteur' | 'pliage' | 'carte') => void;
  onSessions: () => void;
  onLogin: (tab: 'student' | 'teacher') => void;
  onDashboard: () => void;
  /** présent seulement pour l'administrateur du site */
  onAdmin?: () => void;
  onCave: () => void;
  /** ouvre « Ma goutte » */
  onGoutte: () => void;
  onInfo: (v: InfoView) => void;
  onLogout: () => void;
  install: InstallInfo;
}

type GameId = HomeProps['onPlay'] extends (g: infer G) => void ? G : never;

/** Les cartes de l'accueil, dans l'ordre d'affichage (seuls les jeux du niveau choisi apparaissent). */
const CARDS: Card[] = [
  { id: 'typing', tag: 'Clavier', name: 'Frappe\u00a0!', text: 'Tape les mots avant que l’encre n’atteigne la marge.', stamps: loadTypingStamps },
  { id: 'math', tag: 'Maths', name: 'Course à l’encre', text: 'Choisis la bonne réponse et fuis la tache d’encre !', stamps: loadCourseStamps },
  { id: 'spelling', tag: 'Orthographe', name: 'Chasse aux fautes', text: 'Trouve la faute dans la phrase, puis corrige-la.' },
  { id: 'facteur', tag: 'Lecture', name: 'Le facteur', text: 'Range chaque colis dans la boîte qui porte son mot.', beta: true },
  { id: 'lexique', tag: 'Vocabulaire', name: 'Mots en orbite', text: 'Relie le mot du centre à son synonyme, son contraire ou sa famille.' },
  { id: 'memory', tag: 'Mémoire', name: 'Mémoire d’encre', text: 'Retiens les taches qui s’allument, puis refais la suite.' },
  { id: 'pliage', tag: 'Géométrie', name: 'Pliage', text: 'Plie, tamponne, déplie : où sera l’encre ?', beta: true },
  { id: 'carte', tag: 'Géographie', name: 'Le cartographe', text: 'Pose ta goutte d’encre sur le bon endroit de la carte.', beta: true },
];

const nameOf = (g: GameId): string => CARDS.find((c) => c.id === g)?.name ?? g;

/** Vrai sur un écran de téléphone : l'accueil y remonte la goutte avant la liste des jeux. */
const PHONE_QUERY = '(max-width: 819px)';
function usePhone(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(PHONE_QUERY);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false,
  );
}

export default function Home({ student, teacher, onPlay, onSessions, onLogin, onDashboard, onAdmin, onCave, onGoutte, onInfo, onLogout, install }: HomeProps) {
  const boss = loadBoss();
  const bossPhase = phaseOf(boss);
  const online = serverEnabled();
  /** jeu dont l'extrait est ouvert (le « i » d'une carte) */
  const [preview, setPreview] = useState<PreviewGame | null>(null);
  const [soundOpen, setSoundOpen] = useState(false);
  const soundOn = useSoundOn();
  const musicOn = useSoundPrefs().music;
  // lecture confortable et taille du texte choisies sur cet appareil : appliquées aussi à l'accueil
  useEffect(() => applyReading(loadSettings()), []);
  /** ambiance musicale de l'accueil : sans bouton, seulement sur cette page (jamais pendant un jeu) */
  useEffect(() => {
    if (preview || soundOpen) return; // les fenêtres d'extrait et de réglages ont leurs propres sons : on laisse la place
    if (!soundOn) return; // le réglage « Son » coupé dans un jeu vaut aussi pour l'accueil
    if (!musicOn) return; // la musique est un choix (réglages du son) : rien ne démarre tout seul
    const m = new Ambiance();
    if (!m.start()) return;
    const wake = () => m.resume(); // le navigateur n'autorise le son qu'après un premier toucher
    const vis = () => (document.hidden ? m.suspend() : m.resume());
    window.addEventListener('pointerdown', wake);
    window.addEventListener('keydown', wake);
    document.addEventListener('visibilitychange', vis);
    return () => {
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
      document.removeEventListener('visibilitychange', vis);
      m.stop();
    };
  }, [preview, soundOpen, soundOn, musicOn]);
  const [ownGrade, setGrade] = useState<Grade | null>(loadGrade);
  const studentId = student?.student.id ?? null;
  /** niveau fixé par l'enseignant pour la classe de l'élève connecté */
  const [classGrade, setClassGradeState] = useState<Grade | null>(() => loadClassGrade(studentId));
  /** tous les niveaux de sa classe (plusieurs si la classe est mixte) */
  const [classGrades, setClassGradesState] = useState<Grade[]>(() => loadClassGrades(studentId));
  /** niveau d'entraînement choisi par l'élève (révision ou avance) ; null = celui de sa classe */
  const [practice, setPractice] = useState<Grade | null>(() => loadPracticeGrade(studentId));
  const grade = (classGrade ? practice : null) ?? classGrade ?? ownGrade;
  useEffect(() => {
    setClassGradeState(loadClassGrade(studentId));
    setClassGradesState(loadClassGrades(studentId));
    setPractice(loadPracticeGrade(studentId));
  }, [studentId]);
  const pick = (g: Grade | null) => {
    if (classGrade && studentId) {
      // classe mixte : le choix est toujours gardé (même le niveau par défaut), pour ne pas redemander
      const kept = classGrades.length > 1 ? (g ?? classGrade) : g;
      savePracticeGrade(studentId, kept);
      setPractice(kept);
      return;
    }
    if (!g) return;
    saveGrade(g);
    setGrade(g);
  };
  const [sessions, setSessions] = useState<SessionInfo[] | null>(null);
  const todo = sessions ? sessions.filter((s) => s.active && s.attempts_used < s.max_attempts).length : null;
  const token = student?.token ?? null;
  useEffect(() => {
    if (!token) return;
    let alive = true;
    fetchSessionsInfo(token)
      .then((r) => {
        if (!alive) return;
        setSessions(r.sessions);
        if (studentId) saveClassGrade(studentId, r.grade, r.grades);
        setClassGradeState(r.grade);
        setClassGradesState(r.grades);
      })
      .catch(() => alive && setSessions(null));
    return () => {
      alive = false;
    };
  }, [token, studentId]);
  const shelf = grade === null ? [] : CARDS.filter((c) => isAvailable(c.id, grade));
  const asking = grade === null || (classGrades.length > 1 && practice === null);
  const resume = grade === null ? null : pickResume(sessions, student || !teacher ? loadLastGame() : null, (g) => isAvailable(g, grade));
  const showCave = CAVE_ON && (student || teacher);
  const showGoutte = GOUTTE_ON && !!student;
  const showInvite = GOUTTE_ON && !student && !teacher && online;
  const phone = usePhone();
  const form = formAt().form;
  const logo = `${import.meta.env.BASE_URL}favicon.svg`;
  const compagnon = (
    <>
      {showGoutte && <GoutteNook token={token} onOpen={onGoutte} />}
      {showInvite && <GoutteInvite art={<GoutteArt look={defaultLook()} stage={2} mood="sleep" size={120} />} onCode={() => onLogin('student')} />}
    </>
  );
  const connected = !!student || !!teacher;
  const toGames = () => {
    const el = document.getElementById('ac-jeux');
    const calm = !motionReduced();
    el?.scrollIntoView({ behavior: calm ? 'smooth' : 'auto', block: 'start' });
  };
  const toTop = () => window.scrollTo({ top: 0, behavior: motionReduced() ? 'auto' : 'smooth' });
  const nav: NavItem[] = [
    { id: 'accueil', label: 'Accueil', icon: ICONS.accueil, onClick: toTop, current: true, phone: true },
    ...(student ? [{ id: 'seances', label: 'Mes séances', icon: ICONS.seances, onClick: onSessions, badge: todo, phone: true }] : []),
    ...(showGoutte ? [{ id: 'goutte', label: 'Ma goutte', icon: ICONS.goutte, onClick: onGoutte, phone: true }] : []),
    ...(showCave ? [{ id: 'grotte', label: 'La grotte', icon: ICONS.grotte, onClick: onCave, phone: !showGoutte && !(teacher && onAdmin) }] : []),
    ...(teacher ? [{ id: 'ecole', label: 'Mon espace école', icon: ICONS.ecole, onClick: onDashboard, phone: true }] : []),
    ...(teacher && onAdmin ? [{ id: 'admin', label: 'Administration', court: 'Admin', icon: ICONS.admin, onClick: onAdmin, phone: true }] : []),
    ...(!connected && online ? [{ id: 'code', label: 'J’ai un code', icon: ICONS.code, onClick: () => onLogin('student'), phone: true }] : []),
    { id: 'son', label: 'Réglages', icon: ICONS.reglages, onClick: () => setSoundOpen(true), phone: true },
    { id: 'aide', label: 'Aide et contact', icon: ICONS.aide, onClick: () => onInfo('contact'), phone: !(teacher && onAdmin) },
  ];
  return (
    <div className="ac-app" data-ds="eleve" data-theme="pro">
      <SideNav items={nav} logo={logo} />
      <div className="ac-colonne">
        <header className="ac-tete">
          <div className="ac-marque ac-marque--tel">
            <img className="ac-logo" src={logo} alt="" width={40} height={40} />
            <p className="ac-nom">Atelier</p>
          </div>
          <MuteButton />
          {student ? (
            <div className="ac-compte" role="group" aria-label="Compte élève">
              <p className="ac-qui">
                <span className="ac-qui__bonjour">Bonjour, </span>
                <strong>{student.student.name}</strong>
                <span className="ac-qui__classe">
                  {student.class.name} · {student.school.name}
                </span>
              </p>
              <button type="button" className="at-btn at-btn--secondaire ac-sortir" onClick={onLogout}>
                Changer d’élève
              </button>
            </div>
          ) : teacher ? (
            <div className="ac-compte" role="group" aria-label="Compte enseignant">
              <button type="button" className="at-btn at-btn--principal" onClick={onDashboard}>
                Mon espace école
              </button>
              {onAdmin && (
                <button type="button" className="at-btn at-btn--secondaire" onClick={onAdmin}>
                  Administration
                </button>
              )}
              <button type="button" className="at-btn at-btn--secondaire ac-sortir" onClick={onLogout} title={teacher.email || undefined}>
                Se déconnecter
              </button>
            </div>
          ) : (
            online && (
              <nav className="ac-compte" aria-label="Connexion">
                <button type="button" className="at-btn at-btn--secondaire" aria-label="Connexion élève" onClick={() => onLogin('student')}>
                  Élève
                </button>
                <button type="button" className="at-btn at-btn--secondaire" aria-label="Connexion enseignant" onClick={() => onLogin('teacher')}>
                  Enseignant
                </button>
              </nav>
            )
          )}
        </header>

        <main className="ac-main">
          <section className="ac-hero" aria-labelledby="ac-h1">
            <div className="ac-hero__txt">
              <h1 className="ac-titre" id="ac-h1">
                Les jeux de l’Atelier
              </h1>
              <p className="ac-accroche">Apprends en t’amusant et bats les vilains d’encre&nbsp;!</p>
              {resume ? (
                <Reprise r={resume} name={nameOf(resume.game)} onOpen={() => (resume.kind === 'session' ? onSessions() : onPlay(resume.game))} />
              ) : (
                <button
                  type="button"
                  className="at-btn at-btn--principal at-btn--large ac-jouer"
                  onClick={() => (shelf.length > 0 ? onPlay(shelf[0].id) : toGames())}
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
                    <path d="M8 5v14l11-7Z" />
                  </svg>
                  Jouer maintenant
                </button>
              )}
            </div>
            <div className="ac-hero__scene">
              <InkField />
              <span className="ac-hero__goutte" aria-hidden="true">
                <GoutteArt look={defaultLook()} stage={3} mood="happy" size={132} />
              </span>
            </div>
          </section>

          {phone && (showGoutte || showInvite) && (
            <section className="ac-compagnons ac-compagnons--haut" aria-label="Ton compagnon">
              {compagnon}
            </section>
          )}

          <section className="ac-section" id="ac-jeux" aria-labelledby="ac-h2">
            <div className="ac-haut">
              <h2 className="ac-sous-titre" id="ac-h2">
                {asking ? 'Quel est ton niveau ?' : teacher ? 'Les jeux' : 'Mes jeux'}
              </h2>
              <div className="ac-outils">{!asking && <GradePicker grade={grade} homes={classGrades} ask={false} onPick={pick} />}</div>
            </div>
            {asking && (
              <div className="ac-choix-niveau">
                <GradePicker grade={grade} homes={classGrades} ask onPick={pick} />
                {!student && !teacher && !online && <p className="ac-note">Tes scores restent sur cet appareil.</p>}
              </div>
            )}
            {grade === null ? (
              <ul className="ac-apercu" aria-label="Les jeux d’Atelier">
                {GAMES.map((g) => (
                  <li key={g.id} className="ac-jeu ac-jeu--apercu" data-jeu={JEU_THEME[g.id]}>
                    <div className="ac-jeu__bouton">
                      <span className="ac-jeu__visuel" aria-hidden="true">
                        <GameArt id={g.id} />
                      </span>
                      <span className="ac-jeu__corps">
                        <span className="ac-jeu__matiere">
                          {g.tag}
                          {g.beta && <BetaBadge className="at-beta" />}
                        </span>
                        <span className="ac-jeu__nom">{g.name}</span>
                        <span className="ac-jeu__texte">{g.short}</span>
                        <span className="ac-jeu__niveaux">{g.grades}</span>
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <ul key={grade} className="ac-jeux" aria-label="Les jeux">
                {shelf.map((c) => (
                  <CarteJeu key={c.id} c={c} dernier={resume?.kind === 'last' && resume.game === c.id} onPlay={() => onPlay(c.id)} onPreview={() => setPreview(c.id)} />
                ))}
              </ul>
            )}
          </section>

          {(showCave || (!phone && (showGoutte || showInvite))) && (
            <section className="ac-compagnons" aria-label="Ton compagnon">
              {!phone && compagnon}
              {showCave && <GrotteCarte phase={bossPhase} formName={formName(form)} size={sceneStageOf(form)} onOpen={onCave} />}
            </section>
          )}

          {(install.mode === 'prompt' || install.mode === 'ios') && (
            <section className="ac-installer" aria-label="Installer l’application">
              {install.mode === 'prompt' ? (
                <>
                  <button type="button" className="at-btn at-btn--secondaire" onClick={install.onInstall}>
                    Installer l’application
                  </button>
                  <Tip label="À propos de l’installation">Les jeux s’ouvrent ensuite comme une application, même sans internet.</Tip>
                </>
              ) : (
                <p className="ac-note">
                  Pour installer sur iPhone / iPad&nbsp;: touche <strong>Partager</strong> puis <strong>Sur l’écran d’accueil</strong>.
                </p>
              )}
            </section>
          )}
          <p className="ac-devise" aria-hidden="true">
            <span>Apprendre</span>
            <i />
            <span>Jouer</span>
            <i />
            <span>Progresser</span>
          </p>
          <SiteFooter onNav={onInfo} />
        </main>
      </div>
      {soundOpen && <SoundPanel reading onClose={() => setSoundOpen(false)} />}
      {preview && (
        <PreviewWindow
          game={preview}
          grade={grade}
          onClose={() => setPreview(null)}
          onPlay={() => {
            const g = preview;
            setPreview(null);
            onPlay(g);
          }}
        />
      )}
    </div>
  );
}
