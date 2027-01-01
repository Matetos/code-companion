import type { Flou } from '../types'
import type { ThemeSetArgs, ThemeStyle } from 'claude-code'

import { abysses, ble, caravane, chalet, cristaux, jardin, lucioles, orage, volcan } from './contrees'
import { ciel, rayons, taverne } from './decors'
import { colline, type Moment, momentDuJour, MOMENTS, type Saison, saisonDe, SAISONS, toits } from './heures'
import { lampe, lave } from './lampe'
import { bibliotheque, bornes, cabane, lanternes, neon, peintre, station } from './lieux'
import { makeColors } from './make-colors.js'
import { aurore, automne, cerisier, dunes, espace, ocean, papier, pluie, retro, terminal } from './paysages'
import { decorASoi, lireNomASoi, nomASoi, SOI_DE_BASE, TEINTES, type ThemeASoi } from './soi'
import { styleDe } from './styles'

/** La vitre devant le décor : même net, un voile de couleur garde le texte lisible. */
export const VITRES: Record<Flou, { nom: string; glass: { blur: number; opacity: number } }> = {
  net: { nom: 'Aucun', glass: { blur: 0, opacity: 0.6 } },
  leger: { nom: 'Léger', glass: { blur: 8, opacity: 0.6 } },
  moyen: { nom: 'Moyen', glass: { blur: 16, opacity: 0.65 } },
  fort: { nom: 'Fort', glass: { blur: 28, opacity: 0.7 } },
}
export const FLOU: Flou = 'leger'
export const estFlou = (v: unknown): v is Flou => typeof v === 'string' && Object.hasOwn(VITRES, v)

function hex(h: number, s: number, l: number) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100)
  const canal = (n: number) => {
    const k = (n + h / 30) % 12
    const v = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))

    return Math.round(v * 255)
      .toString(16)
      .padStart(2, '0')
  }

  return `#${canal(0)}${canal(8)}${canal(4)}`
}

/**
 * Le point « il y a du nouveau » d'une discussion veut dire quelque chose : il garde le bleu de l'app dans tous les thèmes.
 * Il partage cette teinte avec les boutons pleins et les interrupteurs, qui la gardent donc aussi.
 * Rouge, vert et jaune d'état ne sont pas cités dans les thèmes : ce sont ceux de l'app.
 */
const BLEU_DE_LAPP = { 450: '#257de0', 500: '#2370cd' } as const

export const GROUPES = { calme: 'Calme', heures: 'Au fil des heures', nature: 'Nature', nuit: 'Nuit', lieux: 'Refuges et villes', fantastique: 'Fantastique', retro: 'Rétro et jeux' } as const

export type Groupe = keyof typeof GROUPES

export type Ambiance = {
  nom: string
  detail: string
  groupe: Groupe
  estSombre: boolean
  /** Le fond des bulles et des jauges, et leur texte clair. */
  creux: string
  encre: string
  accent: `#${string}`
  /** Les couleurs de l'app : calculées au premier regard, car c'est long, et on ne porte qu'un thème à la fois. */
  readonly look?: ThemeSetArgs
  /** Le décor ; pour un thème qui vit avec l'heure, celui d'un jour d'été. */
  readonly scene?: string
  /** Un décor par moment, et par saison : voir `heures.ts`. */
  vivant?: Vivant
  style?: ThemeStyle
  readonly problems: readonly string[]
}

type Vivant = { peindre: (m: Moment, s: Saison) => string; aDesSaisons: boolean }

type Reglages = {
  groupe: Groupe
  /** 1 pour des surfaces bien teintées, 0 pour du gris. */
  force?: number
  creux?: string
  encre?: string
  /** Teinte des surfaces et des textes, de 0 à 360. */
  h: number
  accent: `#${string}`
  pro: string
  scene: (() => string) | Vivant
  /** Teinte du texte sur fond sombre, si ce n'est pas `h`. */
  texte?: number
  /** Un décor qui n'existe qu'en sombre. */
  estSombre?: true
}

/** Garde le résultat : chaque dessin et chaque palette ne se font qu'une fois. */
function uneFois<T>(faire: () => T) {
  let fait: { v: T } | undefined

  return () => (fait ??= { v: faire() }).v
}

function ambiance(cle: string, nom: string, detail: string, { h, accent, pro, scene, texte = h, estSombre, groupe, force = 1, creux, encre }: Reglages): Ambiance {
  const couleurs = uneFois(() => makeColors({
    label: nom,
    ...(estSombre && { only: 'dark' as const }),
    roles: { accent: { seed: accent, stops: BLEU_DE_LAPP }, pro },
    ...(!estSombre && {
      light: {
        gray: {
          anchors: {
            'surface-0': hex(h, 50 * force, 92),
            'surface-1': hex(h, 55 * force, 95),
            'surface-2': hex(h, 60 * force, 98),
            'text-primary': hex(h, 45 * force, 12),
            'text-secondary': hex(h, 32 * force, 25),
            'text-muted': hex(h, 24 * force, 33),
          },
        },
      },
    }),
    dark: {
      gray: {
        anchors: {
          'surface-0': hex(h, 45 * force, 9),
          'surface-1': hex(h, 42 * force, 12),
          'surface-2': hex(h, 40 * force, 15),
          'surface-3': hex(h, 38 * force, 17),
          // Jamais blanc : la teinte du thème, en très clair.
          'text-primary': hex(texte, 62 * force, 88),
          'text-secondary': hex(texte, 38 * force, 78),
          'text-muted': hex(texte, 26 * force, 71),
        },
      },
    },
  }))
  const look = uneFois<ThemeSetArgs>(() => ({
    colors: couleurs().theme,
    backdrop: { scene: cle, glass: VITRES.leger.glass },
    ...(estSombre && { overrideColorScheme: 'dark' as const }),
  }))
  const dessin = uneFois(() => (typeof scene === 'function' ? scene() : scene.peindre('jour', 'ete')))

  return {
    nom,
    detail,
    groupe,
    estSombre: estSombre === true,
    creux: creux ?? hex(h, 55 * force, 14),
    encre: encre ?? hex(texte, 85 * force, 90),
    accent,
    ...(typeof scene !== 'function' && { vivant: scene }),
    style: styleDe(cle, accent),
    get look() {
      return look()
    },
    get scene() {
      return dessin()
    },
    get problems() {
      return couleurs().problems
    },
  }
}

const faireASoi = (soi: ThemeASoi) => {
  const { h, s } = TEINTES[soi.fond]

  return ambiance('soi', 'À moi', 'tes couleurs et ton décor', { groupe: 'calme', h, force: s < 20 ? 0.25 : 1, accent: TEINTES[soi.touche].hex, pro: TEINTES[soi.lumiere].hex, scene: () => decorASoi(soi) })
}

export const AMBIANCES: Record<string, Ambiance> = {
  bordeaux: ambiance('bordeaux', 'Bordeaux', 'sombre et reposant', {
    groupe: 'calme', h: 345, texte: 352, accent: '#c4506a', pro: '#c98a5a', scene: () => lampe({ h: 342, h2: 350, s: 48, estCalme: true }), estSombre: true, creux: '#33101a', encre: '#ffdfe3',
  }),
  minuit: ambiance('minuit', 'Minuit', 'presque noir, très discret', {
    groupe: 'calme', h: 228, force: 0.3, accent: '#7d8cc4', pro: '#9a86b8', scene: () => lampe({ h: 228, h2: 236, s: 14, estCalme: true }), estSombre: true,
  }),
  lave: ambiance('lave', 'Lampe à lave', 'cire bleue qui monte, fond et redescend', { groupe: 'calme', h: 220, accent: '#3f82ee', pro: '#8a6ae8', scene: lave }),
  papier: ambiance('papier', 'Papier', 'carnet à points et taches d’encre', { groupe: 'calme', h: 38, force: 0.5, accent: '#4f7a94', pro: '#a0703f', scene: papier }),
  peintre: ambiance('peintre', 'Atelier de peintre', 'lavis qui s’étalent et tableau qui se peint', { groupe: 'calme', h: 30, force: 0.45, accent: '#c8603f', pro: '#4f7fae', scene: peintre }),
  lagon: ambiance('lagon', 'Lagon', 'bleu clair et turquoise', { groupe: 'calme', h: 208, accent: '#1787c9', pro: '#4a7fd4', scene: () => lampe({ h: 208, h2: 186, s: 68 }) }),
  foret: ambiance('foret', 'Forêt', 'vert mousse et vert tendre', { groupe: 'calme', h: 146, accent: '#2f8f57', pro: '#6a8f2f', scene: () => lampe({ h: 146, h2: 112, s: 42 }) }),
  corail: ambiance('corail', 'Corail', 'rouge doux et orangé', { groupe: 'calme', h: 6, accent: '#d95a3c', pro: '#c74f7a', scene: () => lampe({ h: 6, h2: 22, s: 62 }) }),
  ambre: ambiance('ambre', 'Ambre', 'miel et doré', { groupe: 'calme', h: 38, accent: '#b07a12', pro: '#a0662c', scene: () => lampe({ h: 38, h2: 48, s: 62 }) }),
  prune: ambiance('prune', 'Prune', 'violet et rose', { groupe: 'calme', h: 272, accent: '#8a55d6', pro: '#c24fa8', scene: () => lampe({ h: 272, h2: 308, s: 48 }) }),
  colline: ambiance('colline', 'Colline', 'un arbre qui suit le jour et les saisons', { groupe: 'heures', h: 200, force: 0.8, accent: '#3f8f7a', pro: '#c9743f', scene: { peindre: colline, aDesSaisons: true } }),
  toits: ambiance('toits', 'Vieille ville', 'toits, fenêtres et chat, à l’heure qu’il est', { groupe: 'heures', h: 226, force: 0.8, accent: '#c8704a', pro: '#5f7fc4', scene: { peindre: toits, aDesSaisons: false } }),
  nuages: ambiance('nuages', 'Nuages', 'ciel pastel, vent et neige', { groupe: 'nature', h: 228, accent: '#5a78d8', pro: '#b0609c', scene: ciel, creux: '#324a8a', encre: '#ffffff' }),
  ble: ambiance('ble', 'Champ de blé', 'rafales dans les épis, au couchant', { groupe: 'nature', h: 28, texte: 34, accent: '#c8782a', pro: '#a8507a', scene: ble }),
  jardin: ambiance('jardin', 'Jardin japonais', 'bambou qui bascule et carpes au fond de l’eau', { groupe: 'nature', h: 158, force: 0.6, accent: '#3f8a6a', pro: '#c8643f', scene: jardin }),
  cerisier: ambiance('cerisier', 'Cerisier', 'branche en fleur et pétales au vent', { groupe: 'nature', h: 336, accent: '#d1588a', pro: '#8f6ad0', scene: cerisier }),
  automne: ambiance('automne', 'Automne', 'collines rousses et feuilles qui tombent', { groupe: 'nature', h: 24, accent: '#cf5f28', pro: '#a8761c', scene: automne }),
  dunes: ambiance('dunes', 'Dunes', 'désert de jour, lune la nuit', { groupe: 'nature', h: 30, accent: '#c07a2c', pro: '#7f68c0', scene: dunes }),
  ocean: ambiance('ocean', 'Océan', 'rayons, bulles et petits poissons', { groupe: 'nature', h: 198, accent: '#2fb0c8', pro: '#e07fb0', scene: ocean, estSombre: true }),
  orage: ambiance('orage', 'Phare dans l’orage', 'mer creusée, pluie et éclairs au loin', { groupe: 'nature', h: 206, force: 0.7, texte: 204, accent: '#d8a83c', pro: '#5fa0d0', scene: orage, estSombre: true }),
  aurore: ambiance('aurore', 'Aurore', 'aurores boréales sur la montagne', { groupe: 'nuit', h: 204, texte: 168, accent: '#35c48a', pro: '#a070e0', scene: aurore, estSombre: true }),
  lucioles: ambiance('lucioles', 'Lucioles', 'forêt noire et petites lumières qui se cherchent', { groupe: 'nuit', h: 168, texte: 120, accent: '#a8c83c', pro: '#3fc0a0', scene: lucioles, estSombre: true }),
  caravane: ambiance('caravane', 'Caravane', 'ciel qui tourne, feu de camp et chameaux', { groupe: 'nuit', h: 256, texte: 30, accent: '#e0853c', pro: '#9a80e0', scene: caravane, estSombre: true }),
  lanternes: ambiance('lanternes', 'Lanternes', 'elles montent ensemble au-dessus du lac', { groupe: 'nuit', h: 262, texte: 28, accent: '#e8823c', pro: '#d070b0', scene: lanternes, estSombre: true }),
  chalet: ambiance('chalet', 'Chalet', 'neige, bourrasques et fenêtres allumées', { groupe: 'nuit', h: 222, accent: '#c8643c', pro: '#5a7ad0', scene: chalet }),
  espace: ambiance('espace', 'Espace', 'nébuleuses, planète et étoiles filantes', { groupe: 'nuit', h: 246, accent: '#8a78f0', pro: '#e08a6a', scene: espace, estSombre: true }),
  station: ambiance('station', 'Station spatiale', 'la Terre dessous, quelqu’un au bout du câble', { groupe: 'nuit', h: 216, accent: '#4f9ae0', pro: '#e0a04f', scene: station, estSombre: true }),
  taverne: ambiance('taverne', 'Taverne', 'magie violette et lueur des lanternes', {
    groupe: 'lieux', h: 274, accent: '#a070e8', pro: '#e08a3c', scene: taverne, estSombre: true, creux: '#26113f', encre: '#ffcf9a',
  }),
  bibliotheque: ambiance('bibliotheque', 'Bibliothèque', 'la nuit, une lampe, un chat et un livre ouvert', { groupe: 'lieux', h: 20, force: 0.8, texte: 36, accent: '#c8863c', pro: '#4fa88a', scene: bibliotheque, estSombre: true }),
  cabane: ambiance('cabane', 'Cabane', 'pluie sur la vitre et feu dans la cheminée', { groupe: 'lieux', h: 22, force: 0.7, texte: 30, accent: '#d8743c', pro: '#6fa8b0', scene: cabane, estSombre: true }),
  pluie: ambiance('pluie', 'Pluie en ville', 'immeubles allumés sous l’averse', { groupe: 'lieux', h: 220, texte: 214, accent: '#4f9be8', pro: '#e59a4a', scene: pluie, estSombre: true }),
  neon: ambiance('neon', 'Ville néon', 'enseignes, phares et baleine de lumière', { groupe: 'lieux', h: 278, texte: 300, accent: '#f04f9e', pro: '#2fc4e8', scene: neon, estSombre: true }),
  cristaux: ambiance('cristaux', 'Grotte de cristaux', 'une lueur passe, une goutte tombe', { groupe: 'fantastique', h: 236, texte: 220, accent: '#5fa8f0', pro: '#d070d8', scene: cristaux, estSombre: true }),
  abysses: ambiance('abysses', 'Abysses', 'méduses de lumière dans le noir', { groupe: 'fantastique', h: 210, texte: 196, accent: '#e070b8', pro: '#4fc0e8', scene: abysses, estSombre: true }),
  volcan: ambiance('volcan', 'Volcan', 'lave lente, fumée et braises', { groupe: 'fantastique', h: 352, texte: 18, accent: '#f0642c', pro: '#d8a04a', scene: volcan, estSombre: true }),
  arcade: ambiance('arcade', 'Arcade', 'rayons colorés et objets qui flottent', {
    groupe: 'retro', h: 222, texte: 208, accent: '#f5a81c', pro: '#a56be8', scene: rayons, estSombre: true, creux: '#0b2f80', encre: '#ffe28a',
  }),
  bornes: ambiance('bornes', 'Salle de bornes', 'vieux jeux allumés, tout bouge par crans', { groupe: 'retro', h: 262, texte: 190, accent: '#35c8e8', pro: '#f05aa8', scene: bornes, estSombre: true }),
  retro: ambiance('retro', 'Rétro', 'soleil couchant et grille au néon', { groupe: 'retro', h: 282, texte: 306, accent: '#f04fb4', pro: '#35c8e8', scene: retro, estSombre: true }),
  terminal: ambiance('terminal', 'Terminal', 'pluie de code verte sur fond noir', { groupe: 'retro', h: 150, accent: '#2fbf78', pro: '#8fbf3f', scene: terminal, estSombre: true }),
  soi: faireASoi(SOI_DE_BASE),
  normal: { nom: 'Normal', detail: "l'apparence d'origine de l'app", groupe: 'calme', estSombre: false, creux: '#2b2b33', encre: '#f2f2f6', accent: '#d97757', problems: [] },
}

export const DEFAUT = 'bordeaux'

/** Des thèmes ont changé de clé ; un choix gardé d'avant reste valable. */
const RENOMMES: Record<string, string> = { ancien: 'arcade' }
export const cleDuJour = (cle: unknown) => (typeof cle === 'string' ? (RENOMMES[cle] ?? cle) : cle)

export const estAmbiance = (cle: unknown): cle is string => typeof cle === 'string' && Object.hasOwn(AMBIANCES, cle)

/** Le dernier thème à soi dessiné : il ne change que dans le panneau. */
let aSoi: { recette: string; a: Ambiance } | undefined

/** Le thème de cette clé ; celui qu'on a composé, pour « soi ». */
export function ambianceDe(cle: string, soi: ThemeASoi): Ambiance {
  if (cle === 'soi') {
    const recette = JSON.stringify(soi)

    if (aSoi?.recette !== recette) aSoi = { recette, a: faireASoi(soi) }

    return aSoi.a
  }

  return AMBIANCES[cle] ?? (AMBIANCES[DEFAUT] as Ambiance)
}

const nomVivant = (cle: string, v: Vivant, m: Moment, s: Saison) => (v.aDesSaisons ? `${cle}-${m}-${s}` : `${cle}-${m}`)

/** La scène à montrer maintenant. Son nom change avec l'heure, donc l'app ne la redemande que quand il le faut. */
export function nomDeScene(cle: string, maintenant: Date, soi: ThemeASoi) {
  const v = AMBIANCES[cle]?.vivant

  return cle === 'soi' ? nomASoi(soi) : v === undefined ? cle : nomVivant(cle, v, momentDuJour(maintenant), saisonDe(maintenant))
}

/** Toutes les scènes qu'un thème peut montrer. */
export function scenesDe(cle: string): string[] {
  const v = AMBIANCES[cle]?.vivant

  return cle === 'soi' ? [nomASoi(SOI_DE_BASE)] : v === undefined ? [cle] : MOMENTS.flatMap(m => (v.aDesSaisons ? SAISONS : (['ete'] as const)).map(s => nomVivant(cle, v, m, s)))
}

/** La dernière scène de chaque sorte qui change, pour ne pas la redessiner à chaque regard. */
let derniere: { nom: string; source: string } | undefined

/** Le dessin d'une scène, retrouvé par son nom. */
export function sceneDe(nom: string): { nom: string; source: string } | undefined {
  const fixe = AMBIANCES[nom]

  if (fixe !== undefined) return fixe.scene === undefined ? undefined : { nom: fixe.nom, source: fixe.scene }
  const [cle = '', m, s] = nom.split('-')
  const a = AMBIANCES[cle]
  const soi = lireNomASoi(nom)
  const moment = MOMENTS.find(x => x === m)

  if (a === undefined || (soi === undefined && (a.vivant === undefined || moment === undefined))) return undefined

  if (derniere?.nom !== nom) derniere = { nom, source: soi !== undefined ? decorASoi(soi) : (a.vivant?.peindre(moment ?? 'jour', SAISONS.find(x => x === s) ?? 'ete') ?? '') }

  return { nom: a.nom, source: derniere.source }
}
