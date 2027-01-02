// Le jeu, côté moteur : ce qui vient d'arriver est compté, gardé pour toutes les discussions, et fêté quand ça ouvre
// quelque chose. Rien ne sort de l'ordinateur, et aucun message n'est gardé : seulement des nombres.
import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Aventure, Emplacement, Essai, Gardee, Ou } from '../types'
import { affaires, avancer, AVENTURE_VIDE, DEFIS, decrire, estAMoi, etapeDe, lireAventure, naitre, ouvertsDe, type Pas, reunir } from './aventure'
import { lireBilan } from './bilan'
import { auHasard, EMPLACEMENTS, estPorte, TENUES } from './cosmetiques'
import { COULEURS, DU_THEME } from './couleurs'
import { bruiter, cleActuelle, etages, famille, regler, reglagesVus, reglerIci, trActuel } from './etat'
import { estFinition } from './finitions'
import { estGadget } from './gadgets'
import { estJeu } from './jeux'
import { echanger } from './magasin'
import { DE_BASE, FORME_REGLAGES } from './reglages'
import { HEBDOS } from './semaine'

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const aventure = atom({ plugin: 'code-companion', key: 'aventure' } as const, AVENTURE_VIDE, { shape: 'aventure-2' })
const fete = atom({ plugin: 'code-companion', key: 'fete' } as const, { n: 0, objet: '' }, { shape: 'fete-1' })
const avis = atom({ plugin: 'code-companion', key: 'avis' } as const, { n: 0, texte: '' }, { shape: 'avis-1' })
const reglages = atom({ plugin: 'code-companion', key: 'reglages' } as const, DE_BASE, { shape: FORME_REGLAGES })
const effort = atom({ plugin: 'code-companion', key: 'effort' } as const, null)
const salle = atom({ plugin: 'code-companion', key: 'salle' } as const, null)
const essayees = atom({ plugin: 'code-companion', key: 'essayees' } as const, [], { shape: 'essayees-2' })

const CLE = 'aventure'
/** Le temps que l'app dessine le bot : ce qu'il dirait avant ne se verrait pas. */
const ARRIVEE_MS = 4000

const BRAVOS = [
  'Objectif rempli : « {nom} » ! Et voilà ton cadeau : {gains}.',
  '« {nom} », c’est fait ! On a gagné ça : {gains}. J’ai failli le garder pour moi.',
  'Roulement de tambour… « {nom} » est rempli ! À nous : {gains} !',
  'Tu as fini « {nom} » ! Je t’avais mis de côté : {gains}.',
  'Et un objectif de moins, « {nom} » ! Le colis vient d’arriver : {gains}.',
]
const PLUSIEURS = ['{n} objectifs d’un coup ! J’ai les bras chargés : {gains}.', 'Carton plein, {n} objectifs remplis ! Dans le paquet : {gains}.']

/** Compté ici, écrit d'un coup au prochain `progresser`. */
let enAttente: Pas = {}
export function compter(pas: Pas) {
  enAttente = reunir(enAttente, pas)
}

const SEMAINES = [
  'Défi de la semaine rempli : « {nom} » ! Encore {n}, et on est tranquilles jusqu’à lundi.',
  '« {nom} », coché ! Plus que {n} sur la liste de la semaine.',
  'Et hop, « {nom} » ! Il en reste {n}. Je dis ça, je ne dis rien.',
]
const SEMAINE_FINIE = ['Les trois défis de la semaine, pliés ! Je déclare le reste de la semaine : goûter.', 'Plus un seul défi à faire cette semaine. On est trop forts, ils vont devoir en inventer d’autres.']

/** Sa phrase, dans sa bulle ; en petit message de l'app s'il ne peut pas parler. */
export async function annoncer($: EngineInterface, texte: string) {
  const { bot, parole } = await read($, reglages)

  if (!bot || parole === 'muet' || (await famille($)).estMuet) {
    $.ui.toast(texte)
  } else {
    await update($, avis, a => ({ n: a.n + 1, texte, pose: 'fini' as const }))
  }
}

/** « 🛹 Skate, 🎸 Guitare et 2 autres surprises ». */
async function nommer($: EngineInterface, gains: readonly string[]) {
  const tr = await trActuel($)
  const noms = gains.slice(0, 3).map(g => `${decrire(g).signe} ${tr(decrire(g).nom)}`)

  return gains.length > 3 ? tr('{noms} et {n} autres surprises', { noms: noms.slice(0, 2).join(', '), n: gains.length - 2 }) : noms.join(', ')
}

/** Il ouvre un paquet, joue avec ce qu'il y a dedans, et le dit une seule fois même si tout arrive ensemble. */
async function feter($: EngineInterface, faits: readonly string[], estLibre: boolean) {
  const etapes = faits.flatMap(id => etapeDe(id) ?? [])
  const gains = [...new Set(etapes.flatMap(e => e.gains))]
  const tr = await trActuel($)
  const nom = tr(DEFIS[etapes[0]?.defi ?? '']?.nom ?? '')
  const liste = etapes.length > 1 ? PLUSIEURS : BRAVOS
  const modele = liste[Math.floor(Math.random() * liste.length)] ?? BRAVOS[0] ?? ''
  const texte = estLibre ? tr('Objectif rempli : « {nom} » !', { nom }) : tr(modele, { nom, n: etapes.length, gains: await nommer($, gains) })
  await annoncer($, texte)
  await bruiter($, 'gagne')

  if (!estLibre) {
    await update($, fete, f => ({ n: f.n + 1, objet: gains.find(g => g.startsWith('objet:'))?.slice(6) ?? '' }))
  }
}

/** Un défi de la semaine rempli : il le dit, et c'est tout. Le cadeau vient avec l'objectif « Rendez-vous ». */
async function feterSemaine($: EngineInterface, remplis: readonly string[], restants: number) {
  const tr = await trActuel($)
  const liste = restants === 0 ? SEMAINE_FINIE : SEMAINES
  await annoncer($, tr(liste[Math.floor(Math.random() * liste.length)] ?? '', { nom: tr(HEBDOS[remplis[0] ?? '']?.nom ?? ''), n: restants }))
  await bruiter($, 'gagne')
}

async function changer($: EngineInterface, change: (a: Aventure) => Aventure) {
  try {
    const fait = await echanger($, CLE, v => lireAventure(v) ?? AVENTURE_VIDE, change)

    if (fait !== null && JSON.stringify(fait.apres) !== JSON.stringify(await read($, aventure))) {
      await update($, aventure, () => fait.apres)
    }

    return fait
  } catch (erreur) {
    // Un magasin qui refuse ne doit rien casser d'autre : on comptera mieux la prochaine fois.
    $.ui.log(String(erreur))

    return null
  }
}

/** Ajoute ce pas, et tout ce qui attendait. Le thème, le caractère et l'effort du moment comptent comme essayés. */
export async function progresser($: EngineInterface, pas: Pas = {}) {
  const niveau = await read($, effort)
  const total = reunir(reunir(enAttente, pas), { vus: { themes: [await cleActuelle($)], caracteres: [(await read($, reglages)).temperament], ...(niveau !== null && { efforts: [niveau] }) } })
  enAttente = {}
  const maintenant = await $.clock.now()
  const su = await read($, aventure)

  // Rien de neuf : on n'écrit pas.
  if (avancer(su, total, maintenant) === su) {
    return
  }
  const fait = await changer($, a => avancer(a, total, maintenant))

  if (fait === null) {
    return
  }
  const neufs = fait.apres.faits.filter(id => !fait.avant.faits.includes(id))

  if (neufs.length > 0) {
    await feter($, neufs, fait.apres.estLibre)

    return
  }
  const { semaine } = fait.apres
  const remplis = semaine.faits.filter(cle => fait.avant.semaine.lundi !== semaine.lundi || !fait.avant.semaine.faits.includes(cle))

  if (remplis.length > 0) {
    await feterSemaine($, remplis, semaine.defis.length - semaine.faits.length)
  }
}

/** Ce qu'une autre discussion a fait avancer, et ce qui attend ici. Appelé par la minuterie commune. */
export async function suivreLeJeu($: EngineInterface) {
  const lu = lireAventure(await $.store.get(CLE))

  if (lu !== null && JSON.stringify(lu) !== JSON.stringify(await read($, aventure))) {
    await update($, aventure, () => lu)
  }
  await progresser($)
}

/** À l'ouverture. La toute première fois, ce qui a été fait avant le jeu compte, et il l'explique en une phrase. */
export async function commencerJeu($: EngineInterface, estNouveau = false) {
  const lu = lireAventure(await $.store.get(CLE))

  if (lu !== null) {
    await update($, aventure, () => lu)
    // Un lundi est peut-être passé : ses défis doivent être là dès l'ouverture.
    await progresser($)

    return
  }
  const [records, objets] = [await $.store.get('records'), await $.store.get('derniers-objets')]
  const passe = {
    bilan: lireBilan(await $.store.get('bilan')),
    records: Object.fromEntries(Object.entries(typeof records === 'object' && records !== null ? records : {}).filter(([jeu, score]) => estJeu(jeu) && typeof score === 'number')),
    reglages: await read($, reglages),
    objets: Array.isArray(objets) ? objets.filter(estGadget) : [],
  }
  const maintenant = await $.clock.now()
  const fait = await changer($, a => (a === AVENTURE_VIDE ? naitre(passe, maintenant) : a))

  if (fait === null || fait.avant !== AVENTURE_VIDE) {
    return
  }
  const n = fait.apres.faits.length

  // L'accueil dira tout ça mieux que lui.
  if (estNouveau) {
    return
  }
  $.clock.after(ARRIVEE_MS, async () => {
    const tr = await trActuel($)
    await annoncer($, n === 0 ? tr('Bienvenue ! J’ai plein d’affaires sous clé : plus on passe de temps ensemble, plus j’en sors. Clic droit sur moi pour voir.') : tr('Surprise, on joue ! J’ai tout recompté : {n} objectifs sont déjà remplis. Clic droit sur moi pour voir la suite.', { n }))
  })
}

/** Ces gains ont été essayés ou vus : ils ne sont plus nouveaux. Sans rien, tous. */
export async function rangerNeufs($: EngineInterface, gains?: readonly string[]) {
  await changer($, a => (a.neufs.length === 0 ? a : { ...a, neufs: gains === undefined ? [] : a.neufs.filter(g => !gains.includes(g)) }))
}

/** Pour qui ne veut pas du jeu : tout est ouvert, et ses progrès l'attendent s'il change d'avis. */
export async function liberer($: EngineInterface, estLibre: boolean) {
  await changer($, a => ({ ...a, estLibre }))
}

/** Tout à refaire. Il garde quand même ce qu'il porte et ce qui est dans sa penderie. */
export async function recommencer($: EngineInterface) {
  enAttente = {}
  // Ce qu'il porte ici et ce qu'il porte ailleurs.
  const gagnes = [...new Set([...affaires(await read($, reglages)), ...affaires(await reglagesVus($, 'general'))])]
  await changer($, () => ({ ...AVENTURE_VIDE, gagnes }))
}

export async function ouvertsActuels($: EngineInterface) {
  return ouvertsDe(await read($, aventure))
}

/** Ce qu'il portait avant reste à portée d'un clic, pour pouvoir fouiller sans rien perdre. */
const SOUVENIRS = 20

/** Remet une tenue entière, avec sa couleur : elle vient de sa penderie, il l'a donc déjà. */
export async function remettre($: EngineInterface, neuve: Partial<Gardee>, ou: Ou | 'auto' = 'auto') {
  // Pour une seule discussion, on retient aussi ce qu'elle ne réglait pas : y revenir, c'est suivre Général.
  const { tenue, couleur } = ou === 'discussion' ? (await etages($)).siens : await reglagesVus($, ou)
  await update($, essayees, avant => [...avant, { ou, ...(tenue !== undefined && { tenue }), ...(couleur !== undefined && { couleur }) }].slice(-SOUVENIRS))
  await regler($, neuve, ou)
}

/** La dernière tenue essayée de ce côté-là : là où l'on est, ou depuis le menu du clic droit. */
export const derniereDe = (essais: readonly Essai[], ou: Ou) => essais.findLastIndex(e => e.ou === ou || e.ou === 'auto')

export async function revenir($: EngineInterface, ou: Ou) {
  const essais = await read($, essayees)
  const i = derniereDe(essais, ou)
  const e = essais[i]

  if (e === undefined) {
    return
  }
  await update($, essayees, avant => avant.filter((_, n) => n !== i))

  if (e.ou === 'discussion') {
    await reglerIci($, { tenue: e.tenue, couleur: e.couleur })
  } else {
    await regler($, { ...(e.tenue !== undefined && { tenue: e.tenue }), ...(e.couleur !== undefined && { couleur: e.couleur }) }, e.ou)
  }
}

/**
 * L'habille, d'après la clé d'une serrure : « tete:casquette », « tenue:pirate », « couleur:or ». Sans rien après les deux
 * points, il l'enlève ; « tenue:hasard » en tire une au sort. Ce qui est encore fermé ne bouge pas.
 */
export async function porterSur($: EngineInterface, cle: string, ou: Ou | 'auto' = 'auto') {
  const [genre = '', quoi = ''] = cle.split(':')
  const { tenue } = await reglagesVus($, ou)
  const ouverts = new Set(await ouvertsActuels($))
  const permis = (c: string) => ouverts.has(c)
  const { [genre as Emplacement]: _, ...reste } = tenue
  const change =
    cle === 'tenue:'
      ? { tenue: {} }
      : cle === 'tenue:hasard'
        ? { tenue: auHasard(Math.random, permis) }
        : genre === 'tenue' && TENUES[quoi] !== undefined && estAMoi(ouverts, cle)
          ? { tenue: TENUES[quoi].tenue }
          : genre === 'couleur' && (quoi === DU_THEME || Object.hasOwn(COULEURS, quoi) || (estFinition(quoi) && permis(cle)))
            ? { couleur: quoi }
            : Object.hasOwn(EMPLACEMENTS, genre) && quoi === ''
              ? { tenue: reste }
              : Object.hasOwn(EMPLACEMENTS, genre) && estPorte(genre as Emplacement, quoi) && permis(cle)
                ? { tenue: { ...tenue, [genre]: quoi } }
                : null

  if (change !== null) {
    await remettre($, change, ou)
    await rangerNeufs($, [cle])
  }
}

/** Essaie tout de suite ce qu'on vient de gagner : il le porte, il joue avec, ou la partie s'ouvre. */
export async function essayerGain($: EngineInterface, cle: string) {
  const [genre = '', quoi = ''] = cle.split(':')

  if (!estAMoi(new Set(await ouvertsActuels($)), cle)) {
    return
  }

  if (genre === 'objet') {
    await update($, fete, f => ({ n: f.n + 1, objet: quoi }))
  } else if (genre === 'jeu' && estJeu(quoi)) {
    await update($, salle, () => quoi)
  } else if (genre === 'forme' || genre === 'effet') {
    await regler($, { lampes: { ...(await read($, reglages)).lampes, [genre]: quoi } })
  } else {
    await porterSur($, cle)
  }
  await rangerNeufs($, [cle])
}
