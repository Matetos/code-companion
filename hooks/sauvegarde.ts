// Changer d'ordinateur : tout ce qui vaut pour toutes les discussions tient dans un fichier, et se reprend ailleurs. Rien
// n'est envoyé : la personne transporte son fichier. Reprendre n'enlève jamais un objectif ni un cadeau déjà gagné ici.
import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Themes } from '../types'
import { AVENTURE_VIDE, lireAventure, reunirAventures } from './aventure'
import { lireBilan, reunirBilans } from './bilan'
import { cleJour, dateLongue } from './chiffres'
import { langueActuelle, relireReglages, relireThemes, trActuel } from './etat'
import { estJeu } from './jeux'
import { echanger } from './magasin'
import { lireTableau } from './minuteur'
import { annoncer, suivreLeJeu } from './progres'
import { lireReglages } from './reglages'
import { relireBilan, relireTableau } from './suivi'

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const sauvegarde = atom({ plugin: 'code-companion', key: 'sauvegarde' } as const, { texte: '', fichier: '' }, { shape: 'sauvegarde-1' })

const MARQUE = 'code-companion'
const CLES = ['reglages', 'themes', 'aventure', 'bilan', 'records', 'tableau', 'derniers-objets'] as const
const NOM = /^code-companion-\d{4}-\d\d-\d\d.*\.json$/
/** Au-delà, ce n'est pas un fichier à nous. */
const MAX = 3_000_000
/** Où un fichier arrive d'habitude, du plus probable au moins probable. */
const DOSSIERS = ['Downloads', 'Téléchargements', 'Desktop', 'Documents'] as const

export type Paquet = { quand: number; donnees: Record<string, unknown> }
const objet = (v: unknown) => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
const textes = (v: unknown) => Object.fromEntries(Object.entries(objet(v)).filter((e): e is [string, string] => typeof e[1] === 'string'))

/** Le contenu d'un fichier ; `null` si ce n'est pas une sauvegarde à nous. Chaque partie est relue à part, comme le magasin. */
export function lirePaquet(texte: string): Paquet | null {
  try {
    const lu = objet(JSON.parse(texte))

    return lu.quoi === MARQUE && typeof lu.quand === 'number' ? { quand: lu.quand, donnees: objet(lu.donnees) } : null
  } catch {
    return null
  }
}

async function maison($: EngineInterface) {
  return (await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME')) ?? ''
}
const joindre = (...bouts: string[]) => bouts.join(bouts[0]?.includes('\\') === true ? '\\' : '/')

/** Ce qu'il y a dans un dossier ; rien s'il n'existe pas ou ne se laisse pas lire. */
async function contenuDe($: EngineInterface, dossier: string) {
  try {
    return await $.fs.list(dossier)
  } catch {
    return null
  }
}

async function dire($: EngineInterface, texte: string, fichier = '') {
  await update($, sauvegarde, () => ({ texte, fichier }))

  return texte
}

/** Écrit tout dans un fichier, dans Téléchargements. */
export async function sauvegarder($: EngineInterface): Promise<string> {
  const tr = await trActuel($)
  const maintenant = await $.clock.now()
  const chez = await maison($)
  const donnees: Record<string, unknown> = {}
  for (const cle of CLES) {
    const v = await $.store.get(cle)
    if (v !== undefined) donnees[cle] = v
  }
  let dossier = chez
  for (const d of DOSSIERS.slice(0, 2)) {
    if (dossier === chez && (await contenuDe($, joindre(chez, d))) !== null) dossier = joindre(chez, d)
  }
  // Celle du même jour vient peut-être d'un autre ordinateur : on n'écrase jamais un fichier.
  const pris = new Set((await contenuDe($, dossier))?.map(f => f.name))
  const nom = `code-companion-${cleJour(maintenant)}`
  let n = 1
  while (pris.has(n === 1 ? `${nom}.json` : `${nom}-${n}.json`)) n++
  const fichier = joindre(dossier, n === 1 ? `${nom}.json` : `${nom}-${n}.json`)

  try {
    await $.fs.write(fichier, JSON.stringify({ quoi: MARQUE, quand: maintenant, donnees }))
  } catch (erreur) {
    return dire($, tr('Je n’ai pas pu écrire le fichier : {raison}', { raison: String(erreur).slice(0, 160) }))
  }

  return dire($, tr('C’est gardé : {fichier}. Il contient le nom de tes projets, alors garde-le pour toi.', { fichier }))
}

/** La sauvegarde la plus récente, là où les fichiers arrivent d'habitude. */
async function trouver($: EngineInterface): Promise<{ fichier: string; paquet: Paquet } | null> {
  const chez = await maison($)
  const trouves = []
  for (const dossier of [...DOSSIERS.map(d => joindre(chez, d)), chez]) {
    trouves.push(...((await contenuDe($, dossier)) ?? []).filter(f => f.kind === 'file' && NOM.test(f.name) && f.size < MAX).map(f => ({ fichier: joindre(dossier, f.name), quand: f.mtimeMs })))
  }
  const bons = []
  // Un fichier recopié change d'heure : c'est la date écrite dedans qui compte.
  for (const { fichier } of trouves.sort((a, b) => b.quand - a.quand).slice(0, 12)) {
    const paquet = await lireFichier($, fichier)
    if (paquet !== null) bons.push({ fichier, paquet })
  }

  return bons.sort((a, b) => b.paquet.quand - a.paquet.quand)[0] ?? null
}

async function lireFichier($: EngineInterface, fichier: string) {
  try {
    return lirePaquet(await $.fs.read(fichier))
  } catch {
    return null
  }
}

/** Cherche un fichier et dit ce qu'il contient, sans rien changer. */
export async function chercher($: EngineInterface): Promise<string> {
  const tr = await trActuel($)
  const trouve = await trouver($)

  if (trouve === null) {
    return dire($, tr('Je ne trouve pas de sauvegarde. Mets le fichier « code-companion-… » dans ton dossier Téléchargements, puis réessaie.'))
  }
  const jour = dateLongue(trouve.paquet.quand, await langueActuelle($))
  const n = lireAventure(trouve.paquet.donnees.aventure)?.faits.length ?? 0

  return dire($, tr('Trouvée : celle du {jour}, avec {n} objectifs remplis. Ses réglages remplaceront ceux d’ici, et tes objectifs s’ajouteront. On la reprend ?', { jour, n }), trouve.fichier)
}

/** Oublie le fichier trouvé. */
export async function renoncer($: EngineInterface) {
  await dire($, '')
}

/** Remet tout en place. Les réglages et les thèmes viennent du fichier ; les objectifs, les records et le bilan se complètent. */
export async function reprendre($: EngineInterface, voulu?: string): Promise<string> {
  const tr = await trActuel($)
  const trouve = voulu === undefined ? await trouver($) : { fichier: voulu, paquet: await lireFichier($, voulu) }

  if (trouve === null || trouve.paquet === null) {
    return dire($, tr('Je ne trouve pas de sauvegarde. Mets le fichier « code-companion-… » dans ton dossier Téléchargements, puis réessaie.'))
  }
  const { donnees } = trouve.paquet
  const aventure = lireAventure(donnees.aventure)

  if (donnees.reglages !== undefined) {
    await $.store.set('reglages', lireReglages(donnees.reglages))
  }

  if (donnees.themes !== undefined) {
    const la = objet(donnees.themes)
    await echanger($, 'themes', objet, ici => ({ ...ici, ...la, projets: { ...textes(ici.projets), ...textes(la.projets) } }) satisfies Record<string, unknown> & Pick<Themes, 'projets'>)
  }

  if (aventure !== null) {
    await echanger($, 'aventure', v => lireAventure(v) ?? AVENTURE_VIDE, ici => reunirAventures(ici, aventure))
  }

  if (donnees.bilan !== undefined) {
    await echanger($, 'bilan', lireBilan, ici => reunirBilans(ici, lireBilan(donnees.bilan)))
  }

  if (donnees.records !== undefined) {
    const la = Object.entries(objet(donnees.records)).filter((r): r is [string, number] => estJeu(r[0]) && typeof r[1] === 'number' && Number.isFinite(r[1]))
    await echanger($, 'records', objet, ici => ({ ...ici, ...Object.fromEntries(la.map(([jeu, n]) => [jeu, Math.max(n, typeof ici[jeu] === 'number' ? (ici[jeu] as number) : 0)])) }))
  }

  if (donnees.tableau !== undefined) {
    const la = lireTableau(donnees.tableau)
    // Le minuteur d'ici continue de tourner, et une liste déjà commencée ne s'efface pas.
    await echanger($, 'tableau', lireTableau, ici => ({ ...la, minuteur: ici.minuteur, objectifs: ici.objectifs.liste.length > 0 ? ici.objectifs : la.objectifs }))
  }

  if (Array.isArray(donnees['derniers-objets'])) {
    await $.store.set('derniers-objets', donnees['derniers-objets'].filter(o => typeof o === 'string').slice(0, 8))
  }
  await relireReglages($)
  await relireThemes($)
  await relireTableau($)
  await relireBilan($)
  await suivreLeJeu($)
  await annoncer($, (await trActuel($))('Me revoilà, avec toutes mes affaires ! Le voyage dans un fichier, c’est étroit, mais on s’y fait.'))

  return dire($, (await trActuel($))('C’est repris. Les autres discussions ouvertes suivent dans la minute.'))
}

export async function etatSauvegarde($: EngineInterface) {
  return read($, sauvegarde)
}
