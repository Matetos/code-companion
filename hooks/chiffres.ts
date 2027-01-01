// Les nombres, les durées et les dates, écrits dans la langue choisie.
import { apprendre, type Parlee, remplir, traduire } from './langues'
import { EN_CHIFFRES } from './langues/en-chiffres'

apprendre(EN_CHIFFRES)

const dire = (langue: Parlee, fr: string, mots: Readonly<Record<string, string | number>>) => remplir(traduire(langue, fr), mots)
const deux = (n: number) => String(n).padStart(2, '0')

export const pourcent = (n: number, langue: Parlee = 'fr') => (langue === 'en' ? `${n}%` : `${n} %`)

/** « 12 400 », ou « 12,400 » en anglais. */
export const entier = (n: number, langue: Parlee = 'fr') => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, langue === 'en' ? ',' : '\u00a0')

/** « 950 », « 9,4 k », « 12 k », « 1,2 M » : trois chiffres au plus. */
export function compact(n: number, langue: Parlee = 'fr'): string {
  // À la limite, l'arrondi fait changer d'unité : 999 600 est « 1 M », pas « 1000 k ».
  const [valeur, unite] = n < 999.5 ? [n, ''] : n < 999_500 ? [n / 1000, 'k'] : n < 999_500_000 ? [n / 1e6, 'M'] : [n / 1e9, traduire(langue, 'Md')]
  const court = unite === '' || valeur >= 9.95 ? String(Math.round(valeur)) : String(Math.round(valeur * 10) / 10)

  return unite === '' ? court : langue === 'en' ? `${court}${unite}` : `${court.replace('.', ',')} ${unite}`
}

export function dollars(n: number, langue: Parlee = 'fr') {
  const court = n >= 99.95 ? entier(n, langue) : n.toFixed(2)

  return langue === 'en' ? `$${court}` : `${court.replace('.', ',')} $`
}

/** « 3 j 5 h », « 1 h 05 », « 12 min ». */
export function duree(ms: number, langue: Parlee = 'fr') {
  const minutes = Math.max(1, Math.round(ms / 60_000))
  const j = Math.floor(minutes / 1440)
  const h = Math.floor((minutes % 1440) / 60)

  if (j > 0) {
    return dire(langue, '{j} j {h} h', { j, h })
  }

  return h > 0 ? dire(langue, '{h} h {m}', { h, m: deux(minutes % 60) }) : dire(langue, '{m} min', { m: minutes })
}

/** Pareil, mais à la seconde près sous une heure : « 42 s », « 3 min 07 ». */
export function dureeFine(ms: number, langue: Parlee = 'fr') {
  const secondes = Math.max(0, Math.round(ms / 1000))

  if (secondes >= 3600) {
    return duree(ms, langue)
  }

  return secondes < 60 ? dire(langue, '{s} s', { s: secondes }) : dire(langue, '{m} min {s}', { m: Math.floor(secondes / 60), s: deux(secondes % 60) })
}

/** « 4:07 », ou « 1:04:07 » passé une heure. */
export function chrono(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)

  return h > 0 ? `${h}:${deux(Math.floor((s % 3600) / 60))}:${deux(s % 60)}` : `${Math.floor(s / 60)}:${deux(s % 60)}`
}

export const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'] as const

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'] as const

/** « jeudi 31 décembre ». */
export const dateLongue = (t: number, langue: Parlee = 'fr') => {
  const d = new Date(t)

  return dire(langue, '{jour} {n} {mois}', { jour: traduire(langue, JOURS[d.getDay()] ?? ''), n: d.getDate(), mois: traduire(langue, MOIS[d.getMonth()] ?? '') })
}

export const heureDe = (t: number) => `${deux(new Date(t).getHours())}:${deux(new Date(t).getMinutes())}`

/** « à 14:30 » le jour même, « lundi à 09:00 » sinon. */
export function moment(t: number, maintenant: number, langue: Parlee = 'fr') {
  const d = new Date(t)
  const heure = heureDe(t)

  return d.toDateString() === new Date(maintenant).toDateString() ? dire(langue, 'à {heure}', { heure }) : dire(langue, '{jour} à {heure}', { jour: traduire(langue, JOURS[d.getDay()] ?? ''), heure })
}

/** La première lettre du jour, pour le pied d'une petite courbe. */
export const initiale = (t: number, langue: Parlee = 'fr') => traduire(langue, JOURS[new Date(t).getDay()] ?? '').slice(0, 1).toUpperCase()

/** La date d'un moment, à l'heure de l'ordinateur : « 2027-01-31 ». */
export const cleJour = (t: number) => `${new Date(t).getFullYear()}-${deux(new Date(t).getMonth() + 1)}-${deux(new Date(t).getDate())}`

/** Midi, `ecart` jours plus loin : à cette heure-là, le changement d'heure ne fait pas sauter de jour. */
export const midi = (t: number, ecart = 0) => {
  const d = new Date(t)

  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + ecart, 12).getTime()
}

/** « 2027-01-31 » redevient un moment, à midi ; `NaN` si ce n'est pas une date. */
export function deCleJour(cle: string) {
  const [a, m, j] = cle.split('-').map(Number)

  return /^\d{4}-\d\d-\d\d$/.test(cle) ? new Date(a ?? 0, (m ?? 1) - 1, j ?? 1, 12).getTime() : Number.NaN
}

const FAMILLE = /(?:^|[./])claude-([a-z]+)-(\d+)(?:[-.](\d{1,2}))?(?!\d)/
const ANCIENNE = /claude-(\d)(?:[-.](\d))?-([a-z]+)/

/** « claude-opus-5-6 » devient « Opus 5.6 » ; un nom inconnu reste tel quel. */
export function nomModele(id: string): { famille: string; nom: string } {
  const [, f, a, b] = FAMILLE.exec(id) ?? []
  const [, a2, b2, f2] = f === undefined ? (ANCIENNE.exec(id) ?? []) : []
  const famille = f ?? f2

  if (famille === undefined) {
    return { famille: id.slice(0, 8), nom: id }
  }
  const belle = famille.charAt(0).toUpperCase() + famille.slice(1)
  const numero = [a ?? a2, b ?? b2].filter(n => n !== undefined).join('.')

  return { famille: belle, nom: `${belle} ${numero}` }
}
