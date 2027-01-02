import type { Compagnon, Emplacement, Etat, Gardee, Ici, Lampes, Reglages, Taille } from '../types'

import { lireTenue } from './cosmetiques'
import { COULEURS, DU_THEME, LAMPES_DE_BASE, LUMIERES } from './couleurs'
import { estFinition } from './finitions'
import { estInfo, INFOS_DE_BASE } from './infos'
import { estMouvement } from './legerete'
import { estTemperament } from './temperaments'
import { estEffet, estForme } from './voyant'

export const TAILLES: Record<Taille, { nom: string; fois: number }> = {
  mini: { nom: 'Mini', fois: 0.65 },
  petite: { nom: 'Petite', fois: 0.82 },
  normale: { nom: 'Normale', fois: 1 },
  grande: { nom: 'Grande', fois: 1.25 },
  geante: { nom: 'Géante', fois: 1.55 },
}
const estTaille = (v: unknown): v is Taille => typeof v === 'string' && Object.hasOwn(TAILLES, v)

/** Qui peut vivre sur la barre, et sa couleur à lui. */
export const COMPAGNONS: Record<Compagnon, { nom: string; couleur: string }> = {
  claude: { nom: 'Claude', couleur: 'orange' },
  bidouf: { nom: 'Bidouf', couleur: 'violet' },
  maitre: { nom: 'Maître du jeu', couleur: 'nuit' },
  sac: { nom: 'Petit sac', couleur: 'chocolat' },
  guerrier: { nom: 'Guerrier', couleur: 'jaune' },
  cosmonaute: { nom: 'Cosmonaute', couleur: 'neige' },
}
/** Changer de compagnon. Une couleur choisie reste ; celle d'origine suit le compagnon. */
export const devenir = (r: Reglages, compagnon: Compagnon): Partial<Reglages> => ({ compagnon, ...(r.couleur === COMPAGNONS[r.compagnon].couleur && { couleur: COMPAGNONS[compagnon].couleur }) })

export const DE_BASE: Reglages = {
  taille: 'normale',
  taillePetits: 'normale',
  mouvement: 'equilibre',
  bot: true,
  petits: true,
  parole: 'normal',
  bruits: 'doux',
  style: true,
  couleur: 'orange',
  compagnon: 'claude',
  temperament: 'normal',
  langue: 'auto',
  tenue: {},
  lampes: LAMPES_DE_BASE,
  infos: [...INFOS_DE_BASE],
}
/** Change dès qu'un réglage s'ajoute : une discussion ouverte repart alors du neuf au lieu de garder en mémoire une fiche incomplète. */
export const FORME_REGLAGES = `reglages ${Object.keys(DE_BASE).sort().join(' ')}`

export const VOLUMES: Record<Reglages['bruits'], number> = { non: 0, doux: 0.45, fort: 1 }

function lireLampes(v: unknown): Lampes {
  const lu = typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {}
  const de = (e: Etat) => (typeof lu[e] === 'string' && Object.hasOwn(LUMIERES, lu[e] as string) ? (lu[e] as string) : LAMPES_DE_BASE[e])

  return { travail: de('travail'), attente: de('attente'), calme: de('calme'), souci: de('souci'), ...(estForme(lu.forme) && { forme: lu.forme }), ...(estEffet(lu.effet) && { effet: lu.effet }) }
}

const estCouleur = (v: unknown): v is string => typeof v === 'string' && (v === DU_THEME || Object.hasOwn(COULEURS, v) || estFinition(v))
/** Combien de tenues à lui il peut garder. Chacune pèse jusqu'à 4 000 lettres sur les 100 000 que l'application accepte pour une page. */
export const PENDERIE = 8

/** Les tenues mises de côté, sans les vides : il n'y a rien à remettre. */
function lireGardees(v: unknown): Gardee[] {
  return (Array.isArray(v) ? v : [])
    .map((g: unknown) => (typeof g === 'object' && g !== null ? (g as Record<string, unknown>) : {}))
    .map(g => ({ tenue: lireTenue(g.tenue), couleur: estCouleur(g.couleur) ? g.couleur : DE_BASE.couleur }))
    .filter(g => Object.keys(g.tenue).length > 0)
    .slice(0, PENDERIE)
}

/** Ce qui est gardé, complété et débarrassé de ce qu'on ne connaît pas. */
export function lireReglages(v: unknown): Reglages {
  const lu = typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {}
  const oui = (cle: 'bot' | 'petits' | 'style') => (typeof lu[cle] === 'boolean' ? (lu[cle] as boolean) : DE_BASE[cle])
  // Avant la garde-robe, il n'y avait qu'un chapeau ; avant les infos, des jauges ou rien.
  const ancienne: { [e in Emplacement]?: unknown } = { tete: lu.chapeau }
  const gardees = lireGardees(lu.gardees)

  return {
    taille: estTaille(lu.taille) ? lu.taille : DE_BASE.taille,
    taillePetits: estTaille(lu.taillePetits) ? lu.taillePetits : DE_BASE.taillePetits,
    mouvement: estMouvement(lu.mouvement) ? lu.mouvement : DE_BASE.mouvement,
    bot: oui('bot'),
    petits: oui('petits'),
    style: oui('style'),
    parole: lu.parole === 'muet' || lu.parole === 'discret' || lu.parole === 'bavard' ? lu.parole : DE_BASE.parole,
    bruits: lu.bruits === 'non' || lu.bruits === 'fort' ? lu.bruits : DE_BASE.bruits,
    couleur: estCouleur(lu.couleur) ? lu.couleur : DE_BASE.couleur,
    compagnon: typeof lu.compagnon === 'string' && Object.hasOwn(COMPAGNONS, lu.compagnon) ? (lu.compagnon as Compagnon) : DE_BASE.compagnon,
    temperament: estTemperament(lu.temperament) ? lu.temperament : DE_BASE.temperament,
    langue: lu.langue === 'fr' || lu.langue === 'en' ? lu.langue : DE_BASE.langue,
    tenue: lireTenue(lu.tenue ?? ancienne),
    ...(gardees.length > 0 && { gardees }),
    lampes: lireLampes(lu.lampes),
    infos: Array.isArray(lu.infos) ? [...new Set(lu.infos.filter(estInfo))] : lu.jauges === false ? [] : [...DE_BASE.infos],
  }
}

const estObjet = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Ce qu'une discussion a de propre, sans ce qu'on ne connaît pas : ce qui est abîmé suit Général. */
export function lireIci(v: unknown): Ici {
  const lu = estObjet(v) ? v : {}
  const propres = Object.entries(lireReglages(lu)).filter(([cle, x]) => cle !== 'gardees' && lu[cle] !== undefined && (x === lu[cle] || (typeof x === 'object' && typeof lu[cle] === 'object')))

  return {
    ...(Object.fromEntries(propres) as Ici),
    ...(typeof lu.flou === 'string' && { flou: lu.flou as NonNullable<Ici['flou']> }),
    ...((lu.tailleInfos === 'petite' || lu.tailleInfos === 'normale') && { tailleInfos: lu.tailleInfos }),
    ...(estObjet(lu.formes) && { formes: lu.formes as NonNullable<Ici['formes']> }),
  }
}

/** Pose ce qu'une discussion a de propre sur ce qu'elle suit. Son compagnon garde sa couleur d'origine si aucune n'a été choisie. */
export function poser(dessous: Reglages, ici: Ici): Reglages {
  const { flou: _, tailleInfos: _t, formes: _f, ...siens } = ici
  const estDOrigine = siens.compagnon !== undefined && siens.couleur === undefined && dessous.couleur === COMPAGNONS[dessous.compagnon].couleur

  return { ...dessous, ...siens, ...(estDOrigine && { couleur: COMPAGNONS[siens.compagnon as Compagnon].couleur }) }
}
