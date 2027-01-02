// Ce que le mod sait d'une discussion, et ce qui se garde d'une fois sur l'autre.
import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Flou, Ici, NomJeu, Ou, Portee, Records, Reglages, Themes } from '../types'
import { ambianceDe, AMBIANCES, DEFAUT, estAmbiance, estFlou, FLOU, nomDeScene, VITRES } from './ambiances'
import type { Aspect } from './bot'
import { allumer, colorer, couleurPour, hexDe, robeDe } from './couleurs'
import { demanderMere } from './famille'
import { estFinition } from './finitions'
import { jouerSon } from './haut-parleur'
import { estJeu } from './jeux'
import { langueDe, traducteur } from './langues'
import { chargerPerso, type Perso } from './perso'
import { AUCUN, projetDe } from './projets'
import { DE_BASE, FORME_REGLAGES, lireIci, lireReglages, poser, VOLUMES } from './reglages'
import { lireSoi, type ThemeASoi } from './soi'

const choix = atom({ plugin: 'code-companion', key: 'choix' } as const, null)
const themes = atom({ plugin: 'code-companion', key: 'themes' } as const, { projets: {} }, { shape: 'themes-1' })
const reglages = atom({ plugin: 'code-companion', key: 'reglages' } as const, DE_BASE, { shape: FORME_REGLAGES })
const generaux = atom({ plugin: 'code-companion', key: 'generaux' } as const, DE_BASE, { shape: FORME_REGLAGES })
const dessous = atom({ plugin: 'code-companion', key: 'dessous' } as const, DE_BASE, { shape: FORME_REGLAGES })
const ici = atom({ plugin: 'code-companion', key: 'ici' } as const, {}, { shape: 'ici-1' })
const records = atom({ plugin: 'code-companion', key: 'records' } as const, {}, { shape: 'records-1' })
const nom = atom({ plugin: 'code-companion', key: 'nom' } as const, '')
const dossier = atom({ plugin: 'code-companion', key: 'dossier' } as const, '')
const petits = atom({ plugin: 'code-companion', key: 'petits' } as const, [], { shape: 'petits-1' })
const caches = atom({ plugin: 'code-companion', key: 'caches' } as const, [], { shape: 'caches-1' })
const salle = atom({ plugin: 'code-companion', key: 'salle' } as const, null)
const lignee = atom({ plugin: 'code-companion', key: 'lignee' } as const, { mere: null, couleur: '', estSue: false }, { shape: 'lignee-2' })
const systeme = atom({ plugin: 'code-companion', key: 'systeme' } as const, 'fr')

export async function cleSeance($: EngineInterface) {
  return `choix:${await $.session.id()}`
}


let perso: Perso = { projets: [], dictee: false }

/** Ce que la personne a écrit de ses projets, hors du mod. */
export async function relirePerso($: EngineInterface) {
  perso = await chargerPerso($)
}
export const persoActuel = () => perso

export async function projetActuel($: EngineInterface) {
  return projetDe(await read($, dossier), await read($, nom), perso.projets)
}


export async function langueActuelle($: EngineInterface) {
  return langueDe((await read($, reglages)).langue, await read($, systeme))
}

/** Le traducteur de cette discussion. */
export async function trActuel($: EngineInterface) {
  return traducteur(await langueActuelle($))
}


/** Le thème de cette discussion : le sien, sinon celui du projet, sinon celui choisi pour tout. */
export async function cleActuelle($: EngineInterface) {
  const sien = await read($, choix)

  return estAmbiance(sien) ? sien : cleSuivie($)
}

/** Le thème qu'a cette discussion tant qu'elle n'a pas choisi le sien. */
export async function cleSuivie($: EngineInterface) {
  const p = await projetActuel($)
  const t = await read($, themes)

  return [t.projets[p.cle], p.ambiance, t.defaut].find(estAmbiance) ?? DEFAUT
}

export async function themeActuel($: EngineInterface) {
  return ambianceDe(await cleActuelle($), await soiActuel($))
}

/** Le thème composé dans le panneau. */
export async function soiActuel($: EngineInterface) {
  return lireSoi((await read($, themes)).soi)
}

export async function favorisActuels($: EngineInterface) {
  const { favoris } = await read($, themes)

  return Array.isArray(favoris) ? favoris.filter(estAmbiance) : []
}


/** Le dernier thème posé ici : le reposer ferait clignoter l'app pour rien. */
let pose: string | undefined
export const oublierTheme = () => {
  pose = undefined
}

export async function flouActuel($: EngineInterface) {
  const { flou } = await read($, ici)

  return estFlou(flou) ? flou : flouGeneral($)
}

export async function flouGeneral($: EngineInterface) {
  const { flou } = await read($, themes)

  return estFlou(flou) ? flou : FLOU
}

export async function habiller($: EngineInterface) {
  const cle = await cleActuelle($)
  const flou = await flouActuel($)
  const estStyle = (await read($, reglages)).style
  const soi = await soiActuel($)
  // Le nom de la scène change avec l'heure pour quelques thèmes : c'est lui qui fait redessiner le fond.
  const scene = nomDeScene(cle, new Date(AMBIANCES[cle]?.vivant === undefined ? 0 : await $.clock.now()), soi)
  const voulu = `${scene} ${cle === 'soi' ? soi.touche : ''} ${flou} ${estStyle}`

  if (voulu === pose) {
    return
  }
  const { look, style } = ambianceDe(cle, soi)
  pose = voulu

  if (look === undefined) {
    await $.theme.clear()
  } else {
    const habit = { ...look, backdrop: { scene, glass: VITRES[flou].glass } }

    try {
      await $.theme.set({ ...habit, ...(estStyle && style !== undefined && { style }) })
    } catch (erreur) {
      // Une version de l'app qui ne sait pas habiller les messages.
      $.ui.log(String(erreur))
      await $.theme.set(habit)
    }
  }
}

const estThemes = (v: unknown): v is Themes => typeof v === 'object' && v !== null && typeof (v as Themes).projets === 'object' && (v as Themes).projets !== null

/** Les thèmes des projets valent pour toutes les discussions : une autre a pu les changer. */
export async function relireThemes($: EngineInterface) {
  const lus = await $.store.get('themes')

  if (estThemes(lus) && JSON.stringify(lus) !== JSON.stringify(await read($, themes))) {
    await update($, themes, () => lus)
    await habiller($)
  }
}

/** Le numéro que l'app donne à cette discussion : ses petits le connaissent. */
async function cleIci($: EngineInterface) {
  return `ici:${(await $.env.get('CLAUDE_CODE_HOST_SESSION_ID')) ?? (await $.session.id())}`
}

/** Relit Général et ce que cette discussion a de propre : une autre a pu les changer. Un petit suit d'abord celle d'où il vient. */
export async function relireReglages($: EngineInterface, estAuDebut = false) {
  const general = lireReglages(await $.store.get('reglages'))
  const siens = lireIci(await $.store.get(await cleIci($)))
  const { mere } = await read($, lignee)
  const suivis = mere === null ? general : poser(general, lireIci(await $.store.get(`ici:${mere}`)))
  const vus = poser(suivis, siens)
  const autre = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b)
  let aChange = false

  if (autre(general, await read($, generaux))) {
    await update($, generaux, () => general)
  }

  if (autre(suivis, await read($, dessous))) {
    await update($, dessous, () => suivis)
  }

  if (autre(vus, await read($, reglages))) {
    await update($, reglages, () => vus)
    aChange = true
  }

  if (autre(siens, await read($, ici))) {
    await update($, ici, () => siens)
    aChange = true
  }

  // Au début, le thème n'est pas encore connu : le poser maintenant montrerait le mauvais un instant.
  if (aChange && !estAuDebut) {
    await habiller($)
  }
}

/** Les réglages tels qu'on les voit d'un côté du panneau. */
export async function reglagesVus($: EngineInterface, ou: Ou | 'auto') {
  return ou === 'general' ? read($, generaux) : read($, reglages)
}

/** Ce que cette discussion suit, et ce qu'elle a de propre. */
export async function etages($: EngineInterface) {
  return { dessous: await read($, dessous), siens: await read($, ici) }
}

export type ChangeIci = { [K in keyof Ici]?: Ici[K] | undefined }

/** Règle cette discussion seulement. Une valeur `undefined` la remet comme Général. */
export async function reglerIci($: EngineInterface, change: ChangeIci) {
  const avant = lireIci(await $.store.get(await cleIci($)))
  const neufs = Object.fromEntries(Object.entries({ ...avant, ...change }).filter(([, v]) => v !== undefined))
  await (Object.keys(neufs).length === 0 ? $.store.delete(await cleIci($)) : $.store.set(await cleIci($), neufs))
  await relireReglages($)
}

/**
 * Change des réglages. Sans dire où, c'est là où le réglage se trouve déjà : chez cette discussion si elle a le sien, dans
 * Général sinon. Les tenues gardées sont à tout le monde.
 */
export async function regler($: EngineInterface, change: Partial<Reglages>, ou: Ou | 'auto' = 'auto') {
  await relireReglages($)
  const siens = await read($, ici)
  const estIci = (cle: string) => cle !== 'gardees' && (ou === 'auto' ? cle in siens || (cle === 'couleur' && siens.compagnon !== undefined) : ou === 'discussion')
  const [pourIci, pourTous] = [true, false].map(v => Object.fromEntries(Object.entries(change).filter(([cle]) => estIci(cle) === v)))

  if (pourTous !== undefined && Object.keys(pourTous).length > 0) {
    await $.store.set('reglages', { ...(await read($, generaux)), ...pourTous })
  }

  if (pourIci !== undefined && Object.keys(pourIci).length > 0) {
    await reglerIci($, pourIci)
  } else {
    await relireReglages($)
  }
}

/** Cette discussion n'a plus rien à elle : tout suit de nouveau Général. */
export async function toutSuivre($: EngineInterface) {
  await $.store.delete(await cleIci($))
  await $.store.delete(await cleSeance($))
  await update($, choix, () => null)
  await relireReglages($)
  await habiller($)
}

/** Un bruit peut manquer sans gêner : on ne l'attend pas, et un échec ne se voit que dans le journal. */
export async function bruiter($: EngineInterface, son: string) {
  const gain = VOLUMES[(await read($, reglages)).bruits]

  if (gain > 0) {
    void jouerSon($, son, gain).catch(erreur => $.ui.log(String(erreur)))
  }
}

/** Le panneau de côté. */
export const PANNEAU = 'ambiance'

/** La place qu'il faut à la salle de jeux, au-dessus de la barre. */
export const SALLE = { l: 46, h: 11, max: 68 }

const lireRecords = (v: unknown): Records =>
  typeof v === 'object' && v !== null ? Object.fromEntries(Object.entries(v).filter(([jeu, score]) => estJeu(jeu) && typeof score === 'number')) : {}

/** Garde un score s'il est le meilleur ; à Pong, on compte les victoires. */
export async function garderRecord($: EngineInterface, demande: unknown) {
  const { jeu, score } = (demande ?? {}) as { jeu?: unknown; score?: unknown }

  if (!estJeu(jeu) || typeof score !== 'number' || !Number.isFinite(score)) {
    return
  }
  const avant = lireRecords(await $.store.get('records'))
  const ancien = avant[jeu] ?? 0
  const neufs: Records = { ...avant, [jeu]: jeu === 'pong' ? ancien + 1 : Math.max(ancien, Math.round(score)) }
  await $.store.set('records', neufs)
  await update($, records, () => neufs)
}

export async function ouvrirSalle($: EngineInterface, jeu: NomJeu | 'menu' | null) {
  if (jeu !== null) {
    const lus = lireRecords(await $.store.get('records'))
    await update($, records, () => lus)
  }
  await update($, salle, () => jeu)
}

const couleursPetits = new Map<string, string>()

/** À quoi il ressemble ici, et les petits à montrer avec leur couleur. */
export async function famille($: EngineInterface) {
  const r = await read($, reglages)
  const { mere, couleur: sienne, estSue } = await read($, lignee)
  // Né d'une autre discussion, c'est un petit : il garde la couleur qu'il a là-bas, et n'a pas encore de garde-robe.
  const estPetit = mere !== null
  const choisie = hexDe(r.couleur, (await themeActuel($)).accent)
  const couleur = estPetit ? robeDe(r.compagnon, sienne, choisie) : choisie
  const tous = r.petits ? await read($, petits) : []
  colorer(couleursPetits, tous.map(p => p.id), couleur)
  const aspect: Aspect = { couleur, ...(!estPetit && estFinition(r.couleur) && { finition: r.couleur }), tenue: estPetit ? {} : r.tenue, lampes: allumer(r.lampes), temperament: r.temperament, compagnon: r.compagnon }

  // Un petit ne parle pas. Tant qu'on ne sait pas si c'en est un, il se tait aussi.
  return { aspect, estPetit, estMuet: estPetit || !estSue, tous: tous.map(p => ({ ...p, couleur: robeDe(r.compagnon, couleursPetits.get(p.id) ?? couleur, choisie) })) }
}

/** Les couleurs des petits, pour que chacun garde la sienne dans sa propre discussion. */
const COULEURS_PETITS = 'petits-couleurs'
const lireCouleurs = (v: unknown) => Object.fromEntries(Object.entries(typeof v === 'object' && v !== null ? v : {}).filter((c): c is [string, string] => typeof c[1] === 'string'))

export async function partagerCouleurs($: EngineInterface) {
  // La sienne, d'avant le compagnon : en changer ne la lui fait pas perdre.
  const tous = (await famille($)).tous.map(p => ({ id: p.id, couleur: couleursPetits.get(p.id) ?? p.couleur }))
  const avant = lireCouleurs(await $.store.get(COULEURS_PETITS))

  if (tous.some(p => avant[p.id] !== p.couleur)) {
    await $.store.set(COULEURS_PETITS, Object.fromEntries([...Object.entries(avant).filter(([id]) => tous.every(p => p.id !== id)), ...tous.map(p => [p.id, p.couleur])].slice(-40)))
  }
}

async function cleMere($: EngineInterface) {
  return `mere:${await $.session.id()}`
}


/** Cette discussion est-elle née d'une autre ? La réponse est gardée, pour ne pas montrer le grand un instant. */
export async function relireLignee($: EngineInterface, estAuDebut = false) {
  const gardee = await $.store.get(await cleMere($))
  const avant = typeof gardee === 'string' ? gardee : null
  const demandee = estAuDebut ? undefined : await demanderMere($)
  const mere = demandee === undefined ? avant : demandee

  if (mere !== avant) {
    await (mere === null ? $.store.delete(await cleMere($)) : $.store.set(await cleMere($), mere))
  }
  const moi = (await $.env.get('CLAUDE_CODE_HOST_SESSION_ID')) ?? ''
  const couleur = mere === null ? '' : (lireCouleurs(await $.store.get(COULEURS_PETITS))[moi] ?? couleurPour(moi, []))
  const su = await read($, lignee)

  const estSue = su.estSue || !estAuDebut

  if (su.mere !== mere || su.couleur !== couleur || su.estSue !== estSue) {
    await update($, lignee, () => ({ mere, couleur, estSue }))

    if (su.mere !== mere) {
      await relireReglages($, estAuDebut)
    }
  }
}

export const estPortee = (v: string): v is Portee => v === 'discussion' || v === 'projet' || v === 'tous'

/** À donner à `mettre` pour un thème au hasard. */
export const SURPRISE = 'surprise'

/** `voulu` vide : retour au choix automatique. Sinon une clé, ou le nom du thème traduit, en un mot : « rainy-city ». */
export async function mettre($: EngineInterface, voulu: string, pour: Portee) {
  const p = await projetActuel($)
  const tr = await trActuel($)
  const ici = await cleActuelle($)
  const autres = Object.keys(AMBIANCES).filter(c => c !== ici && c !== 'normal' && c !== 'soi')
  const noms = Object.entries(AMBIANCES).map(([c, { nom: n }]) => [c, tr(n) === n ? c : tr(n).toLowerCase().replace(/ /g, '-')] as const)
  const choisi = estAmbiance(voulu) ? voulu : (noms.find(([, n]) => n === voulu)?.[0] ?? voulu)
  const cle = voulu === SURPRISE ? (autres[Math.floor(Math.random() * autres.length)] ?? DEFAUT) : choisi

  if (cle !== '' && !estAmbiance(cle)) {
    return tr('Thème inconnu. Au choix : {themes}.', { themes: noms.map(([, n]) => n).join(', ') })
  }

  if (pour === 'projet' && p.cle === AUCUN.cle) {
    return tr('Cette discussion n’est dans aucun dossier de projet.')
  }

  if (pour === 'discussion') {
    await update($, choix, () => (cle === '' ? null : cle))
    await (cle === '' ? $.store.delete(await cleSeance($)) : $.store.set(await cleSeance($), cle))
  } else {
    await relireThemes($)
    const { defaut, ...reste } = await read($, themes)
    const { [p.cle]: _, ...ailleurs } = reste.projets
    const neufs: Themes =
      pour === 'tous'
        ? { ...reste, ...(cle !== '' && { defaut: cle }) }
        : { ...reste, projets: cle === '' ? ailleurs : { ...ailleurs, [p.cle]: cle }, ...(defaut !== undefined && { defaut }) }
    await update($, themes, () => neufs)
    await $.store.set('themes', neufs)
  }
  await habiller($)
  const ou = pour === 'discussion' ? tr('cette discussion') : pour === 'projet' ? tr('le projet {nom}', { nom: p.nom }) : tr('toutes les discussions sans thème à elles')

  const fait = cle === '' ? tr('Thème automatique pour {ou}.', { ou }) : tr('Thème {nom} pour {ou}.', { nom: tr(AMBIANCES[cle]?.nom ?? cle), ou })

  return pour !== 'discussion' && (await read($, choix)) !== null ? `${fait} ${tr('Cette discussion garde le sien.')}` : fait
}

/** Change ce qui vaut partout, sans toucher aux thèmes choisis. */
async function reglerThemes($: EngineInterface, change: Partial<Themes>) {
  await relireThemes($)
  const neufs: Themes = { ...(await read($, themes)), ...change }
  await update($, themes, () => neufs)
  await $.store.set('themes', neufs)
  await habiller($)
}

export async function mettreFlou($: EngineInterface, flou: Flou) {
  await reglerThemes($, { flou })
}

export async function basculerFavori($: EngineInterface, cle: string) {
  await relireThemes($)
  const favoris = await favorisActuels($)
  await reglerThemes($, { favoris: favoris.includes(cle) ? favoris.filter(c => c !== cle) : [...favoris, cle] })
}

export async function composer($: EngineInterface, change: Partial<ThemeASoi>) {
  await relireThemes($)
  await reglerThemes($, { soi: { ...(await soiActuel($)), ...change } })
}

async function cleCaches($: EngineInterface) {
  return `petits-caches:${await $.session.id()}`
}

/** Renvoie des petits, ou les rappelle tous ; ça se garde d'une ouverture à l'autre. */
export async function cacher($: EngineInterface, ids: string[]) {
  await update($, caches, () => ids)
  await (ids.length === 0 ? $.store.delete(await cleCaches($)) : $.store.set(await cleCaches($), ids))
}

export async function relireCaches($: EngineInterface) {
  const gardes = await $.store.get(await cleCaches($))
  await update($, caches, () => (Array.isArray(gardes) ? gardes.filter(id => typeof id === 'string') : []))
}
