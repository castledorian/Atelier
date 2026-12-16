import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURVE_SHAPE, curveShare, rampedTarget, schoolMonths, schoolYearProgress, windowMiddle, yearToDateMiddle } from '../src/game/targetCurve';
import { START, TARGET, levelsCsv, summaryText, targetOf, verdictOf } from '../src/game/balanceView';
import { adviceOf } from '../src/game/statsView';
import type { BalanceLevel, GameStats, PeriodBalance } from '../src/server/admin';

const DIFFS = ['apprenti', 'standard', 'expert'] as const;
const rentree = new Date(2026, 8, 1);
const juillet = new Date(2027, 6, 4);
const mi_decembre = new Date(2026, 11, 16);

const lvl = (o: Partial<BalanceLevel> = {}): BalanceLevel => ({ game: 'math', level: 'cm1', difficulty: 'standard', version: 1, runs: 40, ok: 850, err: 150, success_pct: 85, finished_pct: 50, avg_score: 300, avg_duration: 100, ...o });
const bal = (o: Partial<PeriodBalance> = {}): PeriodBalance => ({ game: 'math', level: 'cm1', difficulty: 'standard', runs: 40, ok: 850, err: 150, success_pct: 85, finished_pct: 50, early_loss_pct: 0, dur_med: 100, wave_med: 6, ...o });
const stats = (o: Partial<GameStats>): GameStats => ({ days: 90, totals: { runs: 100, players: 30, classes: 3, schools: 1, session_runs: 10, drills: 2, minutes: 300 }, by_grade: [], by_class: [], weekly: [], hours: [], loyalty: [], cheats: [], balance: [], ...o });

test('Courbe : part de la rentrée et finit exactement à l’objectif de fin d’année', () => {
  for (const d of DIFFS) {
    assert.equal(rampedTarget(START[d], TARGET[d], rentree), START[d], `${d} à la rentrée`);
    assert.equal(rampedTarget(START[d], TARGET[d], juillet), TARGET[d], `${d} le 4 juillet`);
  }
  assert.equal(schoolYearProgress(rentree), 0);
  assert.equal(schoolYearProgress(juillet), 1);
  assert.equal(curveShare(0), 0);
  assert.equal(curveShare(1), 1);
});

test('Courbe : monte tous les mois sans jamais redescendre, de plus en plus doucement (plateau)', () => {
  for (const d of DIFFS) {
    const v = schoolMonths(2026).map((m) => rampedTarget(START[d], TARGET[d], m));
    for (let i = 1; i < v.length; i++) assert.ok(v[i] >= v[i - 1], `${d} : ${v.join(' ')}`);
    const gap = TARGET[d] - START[d];
    const firstHalf = v[5] - v[0];
    assert.ok(firstHalf > gap / 2, `${d} : au moins la moitié de la montée avant février (${v.join(' ')})`);
  }
});

test('Courbe : valeurs de référence au 16 décembre 2026 (Apprenti 90, Standard 75, Expert 53)', () => {
  assert.equal(rampedTarget(START.apprenti, TARGET.apprenti, mi_decembre), 90);
  assert.equal(rampedTarget(START.standard, TARGET.standard, mi_decembre), 75);
  assert.equal(rampedTarget(START.expert, TARGET.expert, mi_decembre), 53);
  assert.equal(CURVE_SHAPE, 1.5);
});

test('Courbe : hors année scolaire, l’objectif reste borné (août = rentrée, fin juillet = fin d’année)', () => {
  assert.equal(rampedTarget(65, 85, new Date(2026, 7, 15)), 65);
  assert.equal(rampedTarget(65, 85, new Date(2027, 6, 25)), 85);
  assert.equal(rampedTarget(65, 85, new Date(2025, 0, 1)), rampedTarget(65, 85, new Date(2026, 0, 1)), 'même point de l’année, année suivante');
});

test('Courbe : la date de comparaison d’une période est son milieu ; celle des cumuls, le milieu de « rentrée → maintenant »', () => {
  const now = new Date(2026, 11, 16, 22, 0);
  assert.equal(windowMiddle(90, now).getTime(), now.getTime() - 45 * 86_400_000);
  const ytd = yearToDateMiddle(now);
  assert.equal(ytd.getTime(), rentree.getTime() + (now.getTime() - rentree.getTime()) / 2);
  assert.ok(ytd.getTime() > rentree.getTime() && ytd.getTime() < now.getTime());
  assert.equal(yearToDateMiddle(new Date(2026, 7, 10)).getTime(), rentree.getTime(), 'avant la rentrée : le point de départ');
});

test('Objectif : sans date, c’est toujours l’objectif de fin d’année ; avec une date, celui du moment (Le facteur suit le Standard)', () => {
  assert.equal(targetOf('math', 'standard'), 85);
  assert.equal(targetOf('math', 'standard', mi_decembre), 75);
  assert.equal(targetOf('math', 'cm1-expert', mi_decembre), 53);
  assert.equal(targetOf('lexique', 'famille-apprenti', mi_decembre), 90);
  assert.equal(targetOf('facteur', 'n2'), 85);
  assert.equal(targetOf('facteur', 'n2', mi_decembre), targetOf('math', 'standard', mi_decembre));
  assert.equal(targetOf('typing', 'standard', mi_decembre), undefined, 'Frappe ! ne se règle pas ainsi');
});

test('Verdict : 75 % en Standard est « trop difficile » en juillet mais « bien réglé » en décembre', () => {
  const l = lvl({ success_pct: 75, ok: 750, err: 250 });
  assert.equal(verdictOf(l).verdict, 'hard');
  const dec = verdictOf(l, mi_decembre);
  assert.equal(dec.verdict, 'ok');
  assert.equal(dec.gap, 0);
  assert.equal(verdictOf(lvl({ success_pct: 66, ok: 660, err: 340 }), mi_decembre).verdict, 'hard');
  assert.equal(verdictOf(lvl({ success_pct: 86, ok: 860, err: 140 }), mi_decembre).verdict, 'easy', '86 % en décembre : déjà au niveau de juillet, donc trop facile');
});

test('Conseils : le texte donne l’objectif de la période et celui de fin d’année', () => {
  const g = stats({ balance: [bal({ success_pct: 55, ok: 550, err: 450 })] });
  const dec = adviceOf(g, mi_decembre);
  assert.equal(dec.length, 1);
  assert.match(dec[0].fact, /75 % visés à cette période \(85 % en fin d’année\)/);
  assert.equal(dec[0].priority, 1, '20 points sous la courbe : à régler d’abord');
  const fin = adviceOf(g);
  assert.match(fin[0].fact, /85 % visés \(/);
  assert.doesNotMatch(fin[0].fact, /fin d’année/);
});

test('Exports : le bilan texte et le CSV portent les deux objectifs', () => {
  const text = summaryText([lvl({ success_pct: 75, ok: 750, err: 250 })], [], [], '16 décembre 2026', mi_decembre);
  assert.match(text, /FIN D’ANNÉE/);
  assert.match(text, /Apprenti ≈ 90 %, Standard ≈ 75 %, Expert ≈ 53 %/);
  assert.match(text, /Bien réglé \(pile sur l’objectif ; objectif de la période : 75 %\)/);
  const csv = levelsCsv([lvl({ success_pct: 75, ok: 750, err: 250 })], mi_decembre);
  assert.match(csv, /Objectif %;Objectif fin d’année %;Verdict/);
  assert.match(csv, /;75;75;85;Bien réglé;0;/);
  assert.doesNotMatch(levelsCsv([lvl()]), /fin d’année/, 'sans date : format historique inchangé');
  assert.doesNotMatch(summaryText([lvl()], [], [], 'x'), /courbe de progression/);
});
