import type { EngineInterface } from 'claude-code'

import type { Langue } from '../../types'

/** La langue affichée. Le français est l'original ; l'anglais vaut pour toutes les autres. */
export type Parlee = 'fr' | 'en'

/** « fr-FR », « fr_CA.UTF-8 » ou « fr » : du français. Pas de `\b` ici : « _ » compte comme une lettre. */
export const deLocale = (locale: string): Parlee => (/^fr(?![a-z])/i.test(locale) ? 'fr' : 'en')

/** La langue de l'ordinateur. */
export async function langueSysteme($: EngineInterface): Promise<Parlee> {
  const lang = (await $.env.get('LANG')) ?? ''

  if (/^[a-z]{2}[_-]/i.test(lang)) {
    return deLocale(lang)
  }

  try {
    if ((await $.env.get('OS')) === 'Windows_NT') {
      const { stdout } = await $.process.run(['reg.exe', 'query', 'HKCU\\Control Panel\\International', '/v', 'LocaleName'], { timeoutMs: 5000 })
      const locale = /LocaleName\s+REG_SZ\s+(\S+)/.exec(stdout)?.[1]

      if (locale !== undefined) {
        return deLocale(locale)
      }
    }

    return deLocale(Intl.DateTimeFormat().resolvedOptions().locale)
  } catch {
    return 'en'
  }
}

export const langueDe = (reglage: Langue, systeme: Parlee): Parlee => (reglage === 'auto' ? systeme : reglage)

/** Le texte dans la langue voulue, trous compris : les remplir après, avec `remplir`. Sans traduction, le français reste. */
const connus: Record<string, string> = {}

/** Ajoute des traductions. Les dessins vivants ne chargent l'anglais que s'il sert : voir `anglais.ts`. */
export const apprendre = (table: Readonly<Record<string, string>>) => {
  Object.assign(connus, table)
}

export const traduire = (langue: Parlee, fr: string): string => (langue === 'en' ? (connus[fr] ?? fr) : fr)

/** Met un mot à la place de chaque trou « {mot} ». */
export const remplir = (modele: string, mots: Readonly<Record<string, string | number>>): string => modele.replace(/\{(\w+)\}/g, (trou, mot: string) => (mots[mot] === undefined ? trou : String(mots[mot])))

type Traducteur = (fr: string, mots?: Readonly<Record<string, string | number>>) => string

const traducteurDe =
  (langue: Parlee): Traducteur =>
  (fr, mots) =>
    mots === undefined ? traduire(langue, fr) : remplir(traduire(langue, fr), mots)
const TRADUCTEURS: Record<Parlee, Traducteur> = { fr: traducteurDe('fr'), en: traducteurDe('en') }

/**
 * Le traducteur d'un panneau ou d'un dessin : `tr('Il reste {n} jours.', { n })`. Il sert à chaque image : sans trou à
 * remplir, c'est une simple lecture dans la table.
 */
export const traducteur = (langue: Parlee): Traducteur => TRADUCTEURS[langue]
