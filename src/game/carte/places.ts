import type { Grade } from '../grade';
import type { SceneId } from './geo';

/**
 * « Le cartographe » — les lieux à placer, classe par classe.
 *
 * Repères tirés des programmes (cycle 2 « Questionner le monde : se situer dans l'espace », cycle 3 « Géographie ») :
 *  - CP-CE1 : la Terre (continents, océans), la France et ses mers, quelques grandes villes ;
 *  - CE2 : les grands repères de la France (fleuves, montagnes, pays voisins), premiers pays d'Europe et du monde ;
 *  - CM1 : la France (régions, villes, relief, fleuves) ;
 *  - CM2 : la France dans l'Europe et dans le monde (pays, capitales, grands ensembles du relief).
 *
 * Chaque lieu a un palier par classe [CP, CE1, CE2, CM1, CM2] : 0 = pas dans cette classe, 1 = dès la première carte,
 * 2 = à partir de la deuxième, 3 = à partir de la troisième. Les lieux du palier 1 sont les plus connus et les plus grands.
 */

export type Kind = 'continent' | 'ocean' | 'mer' | 'pays' | 'ville' | 'capitale' | 'fleuve' | 'massif' | 'desert' | 'region' | 'ile';

export interface Place {
  /** identifiant unique : scène + lieu */
  id: string;
  scene: SceneId;
  /** formes de geo.ts (sans le préfixe de la scène) ; un lieu peut en réunir plusieurs */
  feats: string[];
  /** nom affiché, avec son article */
  name: string;
  kind: Kind;
}

export const KIND_LABEL: Record<Kind, string> = {
  continent: 'continent',
  ocean: 'océan',
  mer: 'mer',
  pays: 'pays',
  ville: 'ville',
  capitale: 'capitale',
  fleuve: 'fleuve',
  massif: 'montagnes',
  desert: 'désert',
  region: 'région',
  ile: 'île',
};

/** Les étendues d'eau : un appui sur la terre n'y compte jamais (les formes des mers mordent un peu sur les côtes). */
export const isWater = (k: Kind) => k === 'ocean' || k === 'mer';

type Tiers = [number, number, number, number, number];
type Row = [fid: string, name: string, kind: Kind, tiers: Tiers, feats?: string[]];

const MONDE: Row[] = [
  ['europe', 'l’Europe', 'continent', [1, 1, 1, 1, 1]],
  ['afrique', 'l’Afrique', 'continent', [1, 1, 1, 1, 1]],
  ['asie', 'l’Asie', 'continent', [1, 1, 1, 1, 1]],
  ['amerique', 'l’Amérique', 'continent', [1, 0, 0, 0, 0], ['amerique-nord', 'amerique-sud']],
  ['amerique-nord', 'l’Amérique du Nord', 'continent', [0, 1, 1, 1, 1]],
  ['amerique-sud', 'l’Amérique du Sud', 'continent', [0, 1, 1, 1, 1]],
  ['oceanie', 'l’Océanie', 'continent', [1, 1, 1, 1, 1]],
  ['antarctique', 'l’Antarctique', 'continent', [1, 1, 1, 1, 1]],
  ['atlantique', 'l’océan Atlantique', 'ocean', [2, 2, 1, 1, 1]],
  ['pacifique', 'l’océan Pacifique', 'ocean', [2, 2, 1, 1, 1]],
  ['indien', 'l’océan Indien', 'ocean', [0, 2, 2, 1, 1]],
  ['arctique', 'l’océan Arctique', 'ocean', [0, 3, 2, 1, 1]],
  ['austral', 'l’océan Austral', 'ocean', [0, 3, 2, 2, 1]],
  ['france', 'la France', 'pays', [2, 3, 2, 2, 1]],
  ['bresil', 'le Brésil', 'pays', [0, 0, 0, 2, 2]],
  ['etats-unis', 'les États-Unis', 'pays', [0, 0, 0, 2, 2]],
  ['chine', 'la Chine', 'pays', [0, 0, 0, 2, 2]],
  ['australie', 'l’Australie', 'pays', [0, 0, 0, 2, 2]],
  ['russie', 'la Russie', 'pays', [0, 0, 0, 2, 2]],
  ['groenland', 'le Groenland', 'ile', [0, 0, 0, 3, 3]],
  ['sahara', 'le Sahara', 'desert', [0, 0, 3, 3, 2]],
  ['inde', 'l’Inde', 'pays', [0, 0, 0, 2, 2]],
  ['canada', 'le Canada', 'pays', [0, 0, 0, 3, 2]],
  ['egypte', 'l’Égypte', 'pays', [0, 0, 0, 3, 2]],
  ['algerie', 'l’Algérie', 'pays', [0, 0, 0, 3, 3]],
  ['madagascar', 'Madagascar', 'ile', [0, 0, 0, 3, 3]],
  ['mexique', 'le Mexique', 'pays', [0, 0, 0, 3, 3]],
  ['argentine', 'l’Argentine', 'pays', [0, 0, 0, 3, 3]],
  ['japon', 'le Japon', 'pays', [0, 0, 0, 3, 3]],
  ['himalaya', 'l’Himalaya', 'massif', [0, 0, 0, 3, 2]],
  ['andes', 'la cordillère des Andes', 'massif', [0, 0, 0, 3, 2]],
  ['rocheuses', 'les montagnes Rocheuses', 'massif', [0, 0, 0, 3, 3]],
  ['nil', 'le Nil', 'fleuve', [0, 0, 0, 3, 2]],
  ['amazone', 'l’Amazone', 'fleuve', [0, 0, 0, 3, 2]],
  ['alpes', 'les Alpes', 'massif', [0, 0, 0, 0, 3]],
  ['mississippi', 'le Mississippi', 'fleuve', [0, 0, 0, 0, 3]],
  ['yangtse', 'le Yangtsé', 'fleuve', [0, 0, 0, 0, 3]],
  ['afrique-du-sud', 'l’Afrique du Sud', 'pays', [0, 0, 0, 0, 3]],
  ['maroc', 'le Maroc', 'pays', [0, 0, 0, 0, 3]],
  ['royaume-uni', 'le Royaume-Uni', 'pays', [0, 0, 0, 0, 3]],
  ['arabie-saoudite', 'l’Arabie saoudite', 'pays', [0, 0, 0, 0, 3]],
  ['indonesie', 'l’Indonésie', 'pays', [0, 0, 0, 0, 3]],
  ['chili', 'le Chili', 'pays', [0, 0, 0, 0, 3]],
  ['nigeria', 'le Nigeria', 'pays', [0, 0, 0, 0, 3]],
  ['perou', 'le Pérou', 'pays', [0, 0, 0, 0, 3]],
  ['kazakhstan', 'le Kazakhstan', 'pays', [0, 0, 0, 0, 3]],
];

const FRANCE: Row[] = [
  ['paris', 'Paris', 'ville', [0, 0, 1, 1, 1]],
  ['mediterranee', 'la mer Méditerranée', 'mer', [0, 0, 1, 1, 1]],
  ['atlantique', 'l’océan Atlantique', 'ocean', [0, 0, 1, 1, 1]],
  ['manche', 'la Manche', 'mer', [0, 0, 1, 1, 1]],
  ['corse', 'la Corse', 'ile', [0, 0, 1, 1, 1]],
  ['mer-du-nord', 'la mer du Nord', 'mer', [0, 0, 1, 1, 1]],
  ['marseille', 'Marseille', 'ville', [0, 0, 1, 1, 1]],
  ['lyon', 'Lyon', 'ville', [0, 0, 1, 1, 1]],
  ['lille', 'Lille', 'ville', [0, 0, 1, 1, 1]],
  ['bordeaux', 'Bordeaux', 'ville', [0, 0, 0, 1, 1]],
  ['toulouse', 'Toulouse', 'ville', [0, 0, 2, 1, 1]],
  ['strasbourg', 'Strasbourg', 'ville', [0, 0, 0, 1, 1]],
  ['nantes', 'Nantes', 'ville', [0, 0, 0, 1, 1]],
  ['nice', 'Nice', 'ville', [0, 0, 0, 1, 1]],
  ['brest', 'Brest', 'ville', [0, 0, 0, 2, 1]],
  ['alpes', 'les Alpes', 'massif', [0, 0, 2, 1, 1]],
  ['pyrenees', 'les Pyrénées', 'massif', [0, 0, 2, 1, 1]],
  ['seine', 'la Seine', 'fleuve', [0, 0, 2, 1, 1]],
  ['loire', 'la Loire', 'fleuve', [0, 0, 2, 1, 1]],
  ['espagne', 'l’Espagne', 'pays', [0, 0, 0, 1, 1]],
  ['italie', 'l’Italie', 'pays', [0, 0, 0, 1, 1]],
  ['allemagne', 'l’Allemagne', 'pays', [0, 0, 0, 2, 1]],
  ['royaume-uni', 'le Royaume-Uni', 'pays', [0, 0, 0, 2, 2]],
  ['belgique', 'la Belgique', 'pays', [0, 0, 0, 2, 1]],
  ['rhone', 'le Rhône', 'fleuve', [0, 0, 2, 1, 1]],
  ['garonne', 'la Garonne', 'fleuve', [0, 0, 3, 1, 1]],
  ['rhin', 'le Rhin', 'fleuve', [0, 0, 0, 2, 1]],
  ['massif-central', 'le Massif central', 'massif', [0, 0, 3, 2, 1]],
  ['jura', 'le Jura', 'massif', [0, 0, 3, 2, 2]],
  ['vosges', 'les Vosges', 'massif', [0, 0, 3, 2, 2]],
  ['suisse', 'la Suisse', 'pays', [0, 0, 0, 2, 1]],
  ['luxembourg', 'le Luxembourg', 'pays', [0, 0, 0, 3, 2]],
  ['calais', 'Calais', 'ville', [0, 0, 0, 3, 3]],
  ['montpellier', 'Montpellier', 'ville', [0, 0, 0, 2, 2]],
  ['rennes', 'Rennes', 'ville', [0, 0, 0, 2, 2]],
  ['grenoble', 'Grenoble', 'ville', [0, 0, 0, 2, 2]],
  ['le-havre', 'Le Havre', 'ville', [0, 0, 0, 2, 2]],
  ['idf', 'l’Île-de-France', 'region', [0, 0, 0, 2, 2]],
  ['bretagne', 'la Bretagne', 'region', [0, 0, 0, 2, 2]],
  ['normandie', 'la Normandie', 'region', [0, 0, 0, 3, 2]],
  ['hdf', 'les Hauts-de-France', 'region', [0, 0, 0, 3, 2]],
  ['grand-est', 'le Grand Est', 'region', [0, 0, 0, 3, 2]],
  ['pdl', 'les Pays de la Loire', 'region', [0, 0, 0, 3, 2]],
  ['cvl', 'le Centre-Val de Loire', 'region', [0, 0, 0, 3, 2]],
  ['bfc', 'la Bourgogne-Franche-Comté', 'region', [0, 0, 0, 3, 2]],
  ['naq', 'la Nouvelle-Aquitaine', 'region', [0, 0, 0, 3, 2]],
  ['occitanie', 'l’Occitanie', 'region', [0, 0, 0, 3, 2]],
  ['ara', 'l’Auvergne-Rhône-Alpes', 'region', [0, 0, 0, 3, 2]],
  ['paca', 'Provence-Alpes-Côte d’Azur', 'region', [0, 0, 0, 3, 2]],
  ['andorre', 'l’Andorre', 'pays', [0, 0, 0, 3, 2]],
  ['rouen', 'Rouen', 'ville', [0, 0, 0, 3, 2]],
  ['dijon', 'Dijon', 'ville', [0, 0, 0, 3, 2]],
  ['clermont', 'Clermont-Ferrand', 'ville', [0, 0, 0, 3, 2]],
  ['orleans', 'Orléans', 'ville', [0, 0, 0, 3, 2]],
  ['metz', 'Metz', 'ville', [0, 0, 0, 3, 3]],
  ['ajaccio', 'Ajaccio', 'ville', [0, 0, 0, 3, 3]],
  ['limoges', 'Limoges', 'ville', [0, 0, 0, 3, 3]],
  ['caen', 'Caen', 'ville', [0, 0, 0, 3, 3]],
  ['dordogne', 'la Dordogne', 'fleuve', [0, 0, 0, 0, 3]],
  ['tours', 'Tours', 'ville', [0, 0, 0, 0, 3]],
  ['perpignan', 'Perpignan', 'ville', [0, 0, 0, 0, 3]],
  ['reims', 'Reims', 'ville', [0, 0, 0, 0, 3]],
  ['besancon', 'Besançon', 'ville', [0, 0, 0, 0, 3]],
  ['la-rochelle', 'La Rochelle', 'ville', [0, 0, 0, 0, 3]],
  ['toulon', 'Toulon', 'ville', [0, 0, 0, 0, 3]],
  ['bayonne', 'Bayonne', 'ville', [0, 0, 0, 0, 3]],
];

const EUROPE: Row[] = [
  ['france', 'la France', 'pays', [0, 0, 1, 1, 1]],
  ['espagne', 'l’Espagne', 'pays', [0, 0, 1, 1, 1]],
  ['italie', 'l’Italie', 'pays', [0, 0, 1, 1, 1]],
  ['allemagne', 'l’Allemagne', 'pays', [0, 0, 1, 1, 1]],
  ['royaume-uni', 'le Royaume-Uni', 'pays', [0, 0, 1, 1, 1]],
  ['mediterranee', 'la mer Méditerranée', 'mer', [0, 0, 1, 1, 1]],
  ['atlantique', 'l’océan Atlantique', 'ocean', [0, 0, 1, 1, 1]],
  ['portugal', 'le Portugal', 'pays', [0, 0, 2, 1, 1]],
  ['russie', 'la Russie', 'pays', [0, 0, 2, 2, 1]],
  ['belgique', 'la Belgique', 'pays', [0, 0, 2, 2, 1]],
  ['suisse', 'la Suisse', 'pays', [0, 0, 2, 2, 1]],
  ['mer-du-nord', 'la mer du Nord', 'mer', [0, 0, 2, 2, 1]],
  ['manche', 'la Manche', 'mer', [0, 0, 2, 2, 2]],
  ['alpes', 'les Alpes', 'massif', [0, 0, 2, 2, 1]],
  ['pays-bas', 'les Pays-Bas', 'pays', [0, 0, 3, 2, 1]],
  ['grece', 'la Grèce', 'pays', [0, 0, 3, 2, 1]],
  ['pologne', 'la Pologne', 'pays', [0, 0, 3, 2, 1]],
  ['irlande', 'l’Irlande', 'pays', [0, 0, 3, 2, 2]],
  ['norvege', 'la Norvège', 'pays', [0, 0, 3, 2, 2]],
  ['suede', 'la Suède', 'pays', [0, 0, 3, 2, 2]],
  ['baltique', 'la mer Baltique', 'mer', [0, 0, 3, 2, 1]],
  ['mer-noire', 'la mer Noire', 'mer', [0, 0, 3, 2, 1]],
  ['pyrenees', 'les Pyrénées', 'massif', [0, 0, 3, 2, 2]],
  ['finlande', 'la Finlande', 'pays', [0, 0, 0, 2, 2]],
  ['danemark', 'le Danemark', 'pays', [0, 0, 0, 2, 2]],
  ['paris', 'Paris', 'capitale', [0, 0, 0, 2, 1]],
  ['autriche', 'l’Autriche', 'pays', [0, 0, 0, 3, 2]],
  ['islande', 'l’Islande', 'pays', [0, 0, 0, 3, 2]],
  ['ukraine', 'l’Ukraine', 'pays', [0, 0, 0, 3, 2]],
  ['turquie', 'la Turquie', 'pays', [0, 0, 0, 3, 2]],
  ['roumanie', 'la Roumanie', 'pays', [0, 0, 0, 3, 2]],
  ['oural', 'l’Oural', 'massif', [0, 0, 0, 3, 2]],
  ['danube', 'le Danube', 'fleuve', [0, 0, 0, 3, 2]],
  ['rhin', 'le Rhin', 'fleuve', [0, 0, 0, 3, 2]],
  ['londres', 'Londres', 'capitale', [0, 0, 0, 3, 1]],
  ['berlin', 'Berlin', 'capitale', [0, 0, 0, 3, 1]],
  ['madrid', 'Madrid', 'capitale', [0, 0, 0, 3, 1]],
  ['rome', 'Rome', 'capitale', [0, 0, 0, 3, 1]],
  ['hongrie', 'la Hongrie', 'pays', [0, 0, 0, 3, 3]],
  ['tchequie', 'la Tchéquie', 'pays', [0, 0, 0, 3, 3]],
  ['luxembourg', 'le Luxembourg', 'pays', [0, 0, 0, 3, 3]],
  ['bruxelles', 'Bruxelles', 'capitale', [0, 0, 0, 0, 2]],
  ['lisbonne', 'Lisbonne', 'capitale', [0, 0, 0, 0, 2]],
  ['amsterdam', 'Amsterdam', 'capitale', [0, 0, 0, 0, 2]],
  ['athenes', 'Athènes', 'capitale', [0, 0, 0, 0, 2]],
  ['vienne', 'Vienne', 'capitale', [0, 0, 0, 0, 3]],
  ['varsovie', 'Varsovie', 'capitale', [0, 0, 0, 0, 3]],
  ['berne', 'Berne', 'capitale', [0, 0, 0, 0, 3]],
  ['dublin', 'Dublin', 'capitale', [0, 0, 0, 0, 3]],
  ['stockholm', 'Stockholm', 'capitale', [0, 0, 0, 0, 3]],
  ['oslo', 'Oslo', 'capitale', [0, 0, 0, 0, 3]],
  ['copenhague', 'Copenhague', 'capitale', [0, 0, 0, 0, 3]],
  ['helsinki', 'Helsinki', 'capitale', [0, 0, 0, 0, 3]],
  ['prague', 'Prague', 'capitale', [0, 0, 0, 0, 3]],
  ['budapest', 'Budapest', 'capitale', [0, 0, 0, 0, 3]],
  ['bucarest', 'Bucarest', 'capitale', [0, 0, 0, 0, 3]],
  ['moscou', 'Moscou', 'capitale', [0, 0, 0, 0, 3]],
  ['kiev', 'Kyiv', 'capitale', [0, 0, 0, 0, 3]],
  ['reykjavik', 'Reykjavik', 'capitale', [0, 0, 0, 0, 3]],
  ['carpates', 'les Carpates', 'massif', [0, 0, 0, 0, 3]],
  ['volga', 'la Volga', 'fleuve', [0, 0, 0, 0, 3]],
  ['croatie', 'la Croatie', 'pays', [0, 0, 0, 0, 3]],
  ['bulgarie', 'la Bulgarie', 'pays', [0, 0, 0, 0, 3]],
  ['slovaquie', 'la Slovaquie', 'pays', [0, 0, 0, 0, 3]],
  ['slovenie', 'la Slovénie', 'pays', [0, 0, 0, 0, 3]],
  ['estonie', 'l’Estonie', 'pays', [0, 0, 0, 0, 3]],
  ['lettonie', 'la Lettonie', 'pays', [0, 0, 0, 0, 3]],
  ['lituanie', 'la Lituanie', 'pays', [0, 0, 0, 0, 3]],
  ['serbie', 'la Serbie', 'pays', [0, 0, 0, 0, 3]],
];

const ROWS: Record<SceneId, Row[]> = { monde: MONDE, france: FRANCE, europe: EUROPE };
const GI: Record<Grade, number> = { cp: 0, ce1: 1, ce2: 2, cm1: 3, cm2: 4 };

export interface Tiered extends Place {
  tier: number;
}

/** Les lieux d'une carte pour une classe, avec leur palier (1 à 3). */
export function placesFor(scene: SceneId, grade: Grade): Tiered[] {
  return ROWS[scene]
    .filter((r) => r[3][GI[grade]] > 0)
    .map(([fid, name, kind, tiers, feats]) => ({ id: `${scene}:${fid}`, scene, feats: feats ?? [fid], name, kind, tier: tiers[GI[grade]] }));
}

/** Tous les lieux d'une carte (toutes classes) : sert aux tests et à l'écran d'accueil. */
export function allPlaces(scene: SceneId): Place[] {
  return ROWS[scene].map(([fid, name, kind, , feats]) => ({ id: `${scene}:${fid}`, scene, feats: feats ?? [fid], name, kind }));
}

/**
 * Cartes proposées à une classe (repères cartographiques Éduscol, cycle 2 et 3) : CP et CE1, le planisphère (continents, océans, la France) ;
 * CE2, la carte de France (cinq premières agglomérations, grands fleuves, principaux massifs) et le planisphère ; l'Europe et les pays du monde dès le CM1.
 */
export function scenesFor(grade: Grade): SceneId[] {
  if (grade === 'cp' || grade === 'ce1') return ['monde'];
  return grade === 'ce2' ? ['france', 'monde'] : ['france', 'europe', 'monde'];
}

export const SCENE_INFO: Record<SceneId, { label: string; hint: string }> = {
  france: { label: 'La France', hint: 'Villes, mers, fleuves, montagnes et régions.' },
  europe: { label: 'L’Europe', hint: 'Pays, capitales, mers et grands fleuves.' },
  monde: { label: 'Le monde', hint: 'Continents, océans et grands pays.' },
};
