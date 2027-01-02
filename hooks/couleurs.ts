import type { Compagnon, Etat, Lampes } from '../types'
import { FINITIONS } from './finitions'
import { FORME, FORMES } from './voyant'

export const BLANC = '#ffffff'
export const VERT = '#35c46a'
export const ORANGE = '#ff9a2e'
export const ROUGE = '#e5484d'

export const COULEURS: Record<string, { nom: string; hex: string }> = {
  orange: { nom: 'Orange Claude', hex: '#d97757' },
  rouge: { nom: 'Rouge', hex: '#dd4b4b' },
  jaune: { nom: 'Jaune', hex: '#e8b52e' },
  vert: { nom: 'Vert', hex: '#43b86a' },
  turquoise: { nom: 'Turquoise', hex: '#2fb8b0' },
  bleu: { nom: 'Bleu', hex: '#4f8fe8' },
  violet: { nom: 'Violet', hex: '#9a6bea' },
  rose: { nom: 'Rose', hex: '#ec6fa8' },
  gris: { nom: 'Gris', hex: '#8d98aa' },
  creme: { nom: 'Crème', hex: '#efe3cc' },
  peche: { nom: 'Abricot', hex: '#f4b58c' },
  framboise: { nom: 'Framboise', hex: '#d1447a' },
  citron: { nom: 'Citron', hex: '#eee04e' },
  olive: { nom: 'Olive', hex: '#9faa4c' },
  menthe: { nom: 'Menthe', hex: '#86dcb0' },
  ciel: { nom: 'Ciel', hex: '#80c9f2' },
  indigo: { nom: 'Indigo', hex: '#6a70e0' },
  nuit: { nom: 'Améthyste', hex: '#5f3fae' },
  lavande: { nom: 'Lavande', hex: '#bda8f0' },
  chocolat: { nom: 'Chocolat', hex: '#a06c4a' },
  ardoise: { nom: 'Ardoise', hex: '#6f7d99' },
  neige: { nom: 'Neige', hex: '#f5f7fb' },
}
/** La couleur du thème en cours, au lieu d'une couleur fixe. */
export const DU_THEME = 'theme'

/** Les couleurs du voyant, plus vives que celles du corps. Elles ne suivent aucun thème. */
export const LUMIERES: Record<string, { nom: string; hex: string }> = {
  blanc: { nom: 'Blanc', hex: BLANC },
  vert: { nom: 'Vert', hex: VERT },
  orange: { nom: 'Orange', hex: ORANGE },
  rouge: { nom: 'Rouge', hex: ROUGE },
  jaune: { nom: 'Jaune', hex: '#ffd84d' },
  turquoise: { nom: 'Turquoise', hex: '#2fd8cc' },
  bleu: { nom: 'Bleu', hex: '#4aa8ff' },
  violet: { nom: 'Violet', hex: '#b07cff' },
  rose: { nom: 'Rose', hex: '#ff7ac0' },
  citron: { nom: 'Citron vert', hex: '#b8f23c' },
  menthe: { nom: 'Menthe', hex: '#a6efc4' },
  ciel: { nom: 'Ciel', hex: '#a9dcff' },
  outremer: { nom: 'Outremer', hex: '#2f5bff' },
  lavande: { nom: 'Lavande', hex: '#d3c2ff' },
  magenta: { nom: 'Magenta', hex: '#ff3df0' },
  corail: { nom: 'Corail', hex: '#ff8f7a' },
  peche: { nom: 'Abricot', hex: '#ffcf9e' },
  cyan: { nom: 'Cyan', hex: '#21f0ff' },
  ambre: { nom: 'Ambre', hex: '#ffb000' },
  vermillon: { nom: 'Vermillon', hex: '#e0531f' },
}
export const ETATS: Record<Etat, string> = { travail: 'Il travaille', attente: 'Il t’attend', calme: 'Il a fini, ou il se repose', souci: 'Un souci' }
export const LAMPES_DE_BASE: Lampes = { travail: 'blanc', attente: 'orange', calme: 'vert', souci: 'rouge' }

/** Des jeux de quatre couleurs, à poser d'un clic. Certains ont aussi leur forme ; les autres gardent celle d'avant. */
export const JEUX_DE_LAMPES: Record<string, { nom: string; lampes: Lampes }> = {
  classique: { nom: 'Classique', lampes: { ...LAMPES_DE_BASE, forme: FORME } },
  pastel: { nom: 'Pastel', lampes: { travail: 'lavande', attente: 'peche', calme: 'menthe', souci: 'corail' } },
  neon: { nom: 'Néon', lampes: { travail: 'cyan', attente: 'jaune', calme: 'citron', souci: 'magenta' } },
  // Clair, jaune, bleu et rouge sombre : elles restent distinctes pour les daltonismes les plus courants, et la forme aide.
  daltonien: { nom: 'Daltonien', lampes: { travail: 'blanc', attente: 'ambre', calme: 'outremer', souci: 'vermillon', forme: 'parlante' } },
  bonbon: { nom: 'Bonbon', lampes: { travail: 'violet', attente: 'jaune', calme: 'turquoise', souci: 'rose' } },
  ocean: { nom: 'Océan', lampes: { travail: 'ciel', attente: 'corail', calme: 'turquoise', souci: 'outremer' } },
  arcade: { nom: 'Arcade', lampes: { travail: 'bleu', attente: 'jaune', calme: 'citron', souci: 'vermillon' } },
  espace: { nom: 'Espace', lampes: { travail: 'violet', attente: 'ambre', calme: 'cyan', souci: 'magenta' } },
}

const canaux = (hex: string) => /^#[0-9a-f]{6}$/i.test(hex) ? [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16)) : null

/** À quel point deux couleurs se ressemblent à l'œil : 0 pour la même, et moins de 100 quand on hésite. */
export function ecart(a: string, b: string): number {
  const [x, y] = [canaux(a), canaux(b)]

  if (x === null || y === null) {
    return a === b ? 0 : 999
  }
  const [dr, dv, db] = [0, 1, 2].map(i => (x[i] ?? 0) - (y[i] ?? 0)) as [number, number, number]
  const rouge = ((x[0] ?? 0) + (y[0] ?? 0)) / 2

  return Math.sqrt((2 + rouge / 256) * dr * dr + 4 * dv * dv + (2 + (255 - rouge) / 256) * db * db)
}
const HESITE = 100

/** Les états qu'on pourrait confondre, deux par deux. Une forme différente par état suffit à les reconnaître. */
export function confondus(l: Lampes): (readonly [Etat, Etat])[] {
  const vraies = allumer(l)
  const tous = Object.keys(ETATS) as Etat[]
  const forme = FORMES[l.forme ?? '']

  return tous.flatMap((a, i) => tous.slice(i + 1).filter(b => ecart(vraies[a], vraies[b]) < HESITE && (forme === undefined || forme.traits(a) === forme.traits(b))).map(b => [a, b] as const))
}

/** La vraie couleur de chaque voyant. */
export const allumer = (l: Lampes): Lampes => {
  const de = (e: Etat) => LUMIERES[l[e]]?.hex ?? LUMIERES[LAMPES_DE_BASE[e]]?.hex ?? BLANC

  return { ...l, travail: de('travail'), attente: de('attente'), calme: de('calme'), souci: de('souci') }
}

export const hexDe = (couleur: string, accent: string) => (couleur === DU_THEME ? accent : (COULEURS[couleur] ?? FINITIONS[couleur])?.hex ?? '#d97757')

/** Donne sa couleur à chaque petit, et la lui garde ; il n'en change que si le grand prend la même, ou presque. */
export function colorer(couleurs: Map<string, string>, ids: readonly string[], grand: string) {
  for (const id of ids) {
    if (!couleurs.has(id) || ecart(couleurs.get(id) ?? '', grand) < JUMELLES) {
      couleurs.set(id, couleurPour(id, [grand, ...ids.flatMap(x => (x === id ? [] : (couleurs.get(x) ?? [])))]))
    }
  }
}

/** Les couleurs des petits : unies, et peu nombreuses, pour qu'on les reconnaisse d'un coup d'œil. */
const PALETTE = ['#d97757', '#dd4b4b', '#e8b52e', '#43b86a', '#2fb8b0', '#4f8fe8', '#9a6bea', '#ec6fa8', '#8d98aa', '#efe3cc', '#c9743a', '#7fc8f0', '#b5d14a', '#c58be8']
/** En dessous, un petit aurait l'air d'avoir la couleur d'un autre. */
const JUMELLES = 70

/** Son rang dans la palette ; une couleur venue d'ailleurs en a un aussi, toujours le même. */
export const rangDe = (couleur: string) => {
  const i = PALETTE.indexOf(couleur)

  return i >= 0 ? i : [...couleur].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTE.length
}
/** De la crème au marron : une laine par couleur de la palette. */
export const LAINES = ['#c9945f', '#8a5a3a', '#efd9b0', '#d8b384', '#f7ecd6', '#704630', '#b98556', '#e3c79c', '#d9a878', '#a87a52', '#94704f', '#7d5238', '#f0e0c4', '#c7a17a']

/** Ce que sa couleur devient selon le compagnon : des laines pour le sac, et le portrait du grand pour le guerrier. */
export const robeDe = (compagnon: Compagnon, couleur: string, grand: string) => (compagnon === 'sac' ? (LAINES[rangDe(couleur)] ?? couleur) : compagnon === 'guerrier' ? grand : couleur)

/** Une couleur au hasard pour chaque petit, toujours la même pour lui, et différente de celles déjà prises. */
export function couleurPour(id: string, prises: readonly string[]): string {
  let n = 7
  for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0
  const libres = [JUMELLES, 1].map(proche => PALETTE.filter(c => prises.every(p => ecart(p, c) >= proche))).find(l => l.length > 0)
  const choix = libres ?? PALETTE

  return choix[n % choix.length] ?? '#d97757'
}
