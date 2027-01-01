import type { Effort, Geste, Humeur, Temperament } from '../types'
import type { Allure, Pixel } from './bot'

/** Les rayons du menu. Sept objets au plus dans chacun : le plus petit menu en montre sept d'un coup. */
export const FAMILLES = {
  miam: { nom: 'Miam', signe: '🍽️' },
  sport: { nom: 'Sport', signe: '🏅' },
  scene: { nom: 'Scène', signe: '🎪' },
  atelier: { nom: 'Atelier', signe: '🔧' },
  dehors: { nom: 'Dehors', signe: '🌦️' },
  cosy: { nom: 'Cosy', signe: '🛋️' },
} as const
export type Famille = keyof typeof FAMILLES

/**
 * Un objet à lui donner. Il le sort, il s'en sert, et il y a une chute : au moins trois temps.
 * `d` compte depuis qu'il l'a en main. Le début et la fin sont adoucis pour tous : voir `gadgets.ts`.
 * À sa place, l'app coupe ce qui est à gauche de x = -1,4 ; ses paroles commencent vers x = 29, au-dessus de y = 8,7.
 */
export type Objet = {
  nom: string
  signe: string
  famille: Famille
  dureeMs: number
  /** Dans quelles humeurs il le sort tout seul ; vide, il attend qu'on le lui donne. */
  quand: readonly Humeur[]
  /** Au travail, seulement pendant ces gestes. */
  gestes?: readonly Geste[]
  /** Ce qui lui en donne bien plus envie : l'effort, son caractère, l'heure (de, à), un long travail. */
  efforts?: readonly Effort[]
  temperaments?: readonly Temperament[]
  heures?: readonly [number, number]
  apresMs?: number
  /** D'où l'objet sort et où il rentre, dans la grille ; sa main droite sinon. */
  ancre?: readonly [number, number]
  allure: (d: number) => Partial<Allure>
  devant: (d: number, a: Allure, peau: string) => Pixel[]
  derriere?: (d: number, a: Allure) => Pixel[]
}

/** L'attitude de repos, d'où tout part et où tout revient. */
export const CALME: Allure = {
  dx: 0, dy: 0, large: 1, haut: 1, rx: 0, ry: 0, yeux: 1, sourit: false, estSonne: false, gauche: 0, droit: 0, pattes: [0, 0, 0, 0],
}

export const NOIR = '#1a1210'
export const BLANC = '#ffffff'
export const GRIS = '#cfd6e4'
export const ACIER = '#8b97a8'
export const BOIS = '#8a5a3c'
export const ROUGE = '#e5484d'
export const JAUNE = '#ffd84d'
export const VIF = ['#ffc93c', '#35c46a', '#19c8ff', '#e052d8', '#ff9a2e'] as const

/** Pour trembler : 110 ou 130 ms, pas moins. À 12 images par seconde, une période de 80 ne bouge plus du tout. */
export const onde = (t: number, periode: number) => Math.sin((t / periode) * 2 * Math.PI)
export const bond = (t: number, periode: number) => Math.abs(Math.sin((t / periode) * Math.PI))
export const borner = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
/** Où on en est entre `a` et `b` : 0 avant, 1 après. */
export const part = (d: number, a: number, b: number) => borner((d - a) / (b - a), 0, 1)
export const doux = (p: number) => p * p * (3 - 2 * p)
export const entre = (a: number, b: number, p: number) => a + (b - a) * p
/** 0, puis 1 entre `a` et `b`, puis 0, avec des bords doux. */
export const pendant = (d: number, a: number, b: number, bord = 160) => borner(Math.min((d - a) / bord, (b - d) / bord), 0, 1)
export const marche = (t: number, periode: number, hauteur: number): Allure['pattes'] => {
  const a = Math.max(0, onde(t, periode)) * hauteur
  const b = Math.max(0, -onde(t, periode)) * hauteur

  return [a, b, a, b]
}

/** Le milieu de sa main droite, et de la gauche. */
export const droite = (a: Allure) => ({ x: 17 + a.dx, y: 9.6 - a.droit + a.dy })
export const gauche = (a: Allure) => ({ x: 3 + a.dx, y: 9.6 - a.gauche + a.dy })

/** Un voile de couleur sur tout son corps, qui s'étire avec lui. */
export const teinter = (a: Allure, c: string): Pixel[] =>
  ([[4, 5, 12, 8], [2, 8.6 - a.gauche, 2, 2.1], [16, 8.6 - a.droit, 2, 2.1], ...[4.9, 7.1, 11.6, 13.8].map((x, i): [number, number, number, number] => [x, 13, 1.3, 3 - (a.pattes[i] ?? 0)])] as const).map(([x, y, l, h]): Pixel => [10 + (x - 10) * a.large + a.dx, 16 + (y - 16) * a.haut + a.dy, l * a.large, h * a.haut, c])

/** Mélange une allure avec le repos : 0 au repos, 1 en entier. */
export function adoucir(a: Partial<Allure>, p: number): Partial<Allure> {
  if (p >= 1) {
    return a
  }
  const f = doux(borner(p, 0, 1))
  const b: Allure = { ...CALME, ...a }
  const m = (k: 'dx' | 'dy' | 'large' | 'haut' | 'rx' | 'ry' | 'yeux' | 'gauche' | 'droit') => entre(CALME[k], b[k], f)

  return {
    dx: m('dx'), dy: m('dy'), large: m('large'), haut: m('haut'), rx: m('rx'), ry: m('ry'), yeux: m('yeux'), gauche: m('gauche'), droit: m('droit'),
    sourit: f > 0.5 && b.sourit,
    estSonne: f > 0.5 && b.estSonne,
    pattes: [b.pattes[0] * f, b.pattes[1] * f, b.pattes[2] * f, b.pattes[3] * f],
  }
}

/** Un dessin à une autre échelle, autour d'un point. */
export const grandir = (dessin: readonly Pixel[], k: number, [cx, cy]: readonly [number, number]): Pixel[] =>
  k <= 0.02 ? [] : dessin.map(([x, y, l, h, c]): Pixel => [cx + (x - cx) * k, cy + (y - cy) * k, l * k, h * k, c])

/** Ne garde que ce qui est entre deux hauteurs. */
export const couper = (dessin: readonly Pixel[], de: number, a: number): Pixel[] =>
  dessin.flatMap(([x, y, l, h, c]): Pixel[] => {
    const haut = Math.max(y, de)
    const bas = Math.min(y + h, a)

    return bas - haut <= 0.01 ? [] : [[x, haut, l, bas - haut, c]]
  })

export const decaler = (dessin: readonly Pixel[], dx: number, dy: number): Pixel[] => dessin.map(([x, y, l, h, c]): Pixel => [x + dx, y + dy, l, h, c])

/** Un dessin en lettres : une couleur par lettre, un point pour le vide. Les carrés voisins sont réunis, pour rester léger. */
export type Modele = { l: number; h: number; dessin: readonly Pixel[] }
export function modele(lignes: readonly string[], teintes: Readonly<Record<string, string>>): Modele {
  const pris = new Set<string>()
  const lettre = (x: number, y: number) => (pris.has(`${x} ${y}`) ? '.' : (lignes[y]?.[x] ?? '.'))
  const l = Math.max(...lignes.map(s => s.length))
  const dessin: Pixel[] = []

  for (let y = 0; y < lignes.length; y++) {
    for (let x = 0; x < l; x++) {
      const c = lettre(x, y)
      const teinte = teintes[c]

      if (teinte === undefined) {
        continue
      }
      let large = 1
      let haut = 1
      while (lettre(x + large, y) === c) large += 1
      const estPleine = (r: number) => Array.from({ length: large }, (_, i) => lettre(x + i, r)).every(q => q === c)
      while (estPleine(y + haut)) haut += 1
      for (let i = 0; i < large; i++) for (let j = 0; j < haut; j++) pris.add(`${x + i} ${y + j}`)
      dessin.push([x, y, large, haut, teinte])
    }
  }

  return { l, h: lignes.length, dessin }
}

/** Le modèle posé là, `k` fois sa taille, tourné de `quarts` quarts de tour autour de son milieu. */
export const placer = ({ l, h, dessin }: Modele, x: number, y: number, k = 1, quarts = 0): Pixel[] =>
  dessin.map(([px, py, pl, ph, c]): Pixel => {
    const q = ((Math.round(quarts) % 4) + 4) % 4
    const [a, b, large, haut] = q === 0 ? [px, py, pl, ph] : q === 1 ? [h - py - ph, px, ph, pl] : q === 2 ? [l - px - pl, h - py - ph, pl, ph] : [py, l - px - pl, ph, pl]
    // Tourné d'un quart, il garde le même milieu.
    const ecart = q % 2 === 0 ? 0 : (l - h) / 2

    return [x + (a + ecart) * k, y + (b - ecart) * k, large * k, haut * k, c]
  })

/** Un trait de petits carrés, d'un point à un autre ; `creux` le fait pendre. */
export const trait = (x0: number, y0: number, x1: number, y1: number, e: number, c: string, creux = 0): Pixel[] => {
  const n = Math.max(1, Math.min(18, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (e * 1.15))))

  return Array.from({ length: n + 1 }, (_, i): Pixel => {
    const p = i / n

    return [entre(x0, x1, p) - e / 2, entre(y0, y1, p) + 4 * creux * p * (1 - p) - e / 2, e, e, c]
  })
}

/** Des morceaux qui partent d'un point, montent et retombent ; `p` va de 0 à 1. */
export const gerbe = (n: number, p: number, x: number, y: number, loin: number, haut: number, teintes: readonly string[], c = 0.9): Pixel[] =>
  p <= 0 || p >= 1
    ? []
    : Array.from({ length: n }, (_, i): Pixel => {
        const cote = n === 1 ? 0 : (2 * i) / (n - 1) - 1
        const elan = 0.6 + ((i * 7) % 5) / 8
        const taille = c * (1 - 0.6 * p)

        return [x + cote * loin * elan * Math.sqrt(p) - taille / 2, y - haut * elan * 4 * p * (1 - p) + 2 * p * p, taille, taille, teintes[i % teintes.length] ?? BLANC]
      })

/** De la poussière au sol, des deux côtés, à partir de `ecart`. */
export const poussiere = (p: number, x: number, loin: number, ecart = 2): Pixel[] =>
  p <= 0 || p >= 1
    ? []
    : [-1, -0.7, 0.7, 1].map((s): Pixel => {
        const c = 1.7 * (1 - p) * Math.min(1, 0.4 + 4 * p)

        return [x + s * (ecart + loin * p) - c / 2, 15.9 - c * 0.8 - 2 * p * Math.abs(s), c, c * 0.8, GRIS]
      })

export const note = (x: number, y: number, c: string): Pixel[] => [[x, y + 1.6, 1.1, 0.9, c], [x + 0.8, y, 0.35, 2, c], [x + 0.8, y, 1, 0.5, c]]
/** Des notes qui montent d'un point, l'une après l'autre. */
export const notes = (d: number, x: number, y: number, n = 3): Pixel[] =>
  Array.from({ length: n }, (_, i) => i).flatMap((i): Pixel[] => {
    const p = ((d + i * 700) % (n * 700)) / (n * 700)

    // Aucune n'est déjà en l'air quand il commence.
    return p > 0.9 || p * n * 700 > d ? [] : note(x + 4 * p + onde(d + i * 500, 900), y - 8 * p, VIF[i % VIF.length] ?? BLANC)
  })

export const etoile = (x: number, y: number, c = JAUNE, k = 1): Pixel[] => [[x - 0.9 * k, y - 0.3 * k, 1.8 * k, 0.6 * k, c], [x - 0.3 * k, y - 0.9 * k, 0.6 * k, 1.8 * k, c]]
/** Des étoiles qui tournent autour de sa tête. */
export const etoiles = (d: number, a: Allure): Pixel[] =>
  [0, 1, 2].flatMap(i => {
    const angle = d / 260 + (i * 2 * Math.PI) / 3

    return etoile(10 + a.dx + 7.4 * Math.cos(angle), 3.2 + a.dy + 1.5 * Math.sin(angle))
  })

/** Une fumée légère : de petits carrés qui montent et s'effacent. */
export const fumee = (d: number, x: number, y: number, teinte = '235,240,248', n = 3): Pixel[] =>
  Array.from({ length: n }, (_, i): Pixel => {
    const p = ((d + (i * 1200) / n) % 1200) / 1200

    return [x + i * 0.9 - 0.9 + 0.5 * onde(d + i * 300, 900), y - 3.6 * p, 0.7 + 0.9 * p, 0.7 + 0.9 * p, `rgba(${teinte},${(0.75 * (1 - p)).toFixed(2)})`]
  })

/** Un rond en trois bandes croisées. */
export const rond = (x: number, y: number, r: number, c: string): Pixel[] => [
  [x - r, y - r * 0.45, r * 2, r * 0.9, c],
  [x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6, c],
  [x - r * 0.45, y - r, r * 0.9, r * 2, c],
]

/** Un anneau de petits carrés ; `de` et `a` en tours, pour n'en dessiner qu'une partie. */
export const anneau = (x: number, y: number, rx: number, ry: number, e: number, c: string, n = 20, de = 0, a = 1): Pixel[] =>
  Array.from({ length: n }, (_, i): Pixel => {
    const angle = (de + ((a - de) * i) / (a - de >= 1 ? n : n - 1)) * 2 * Math.PI

    return [x + rx * Math.cos(angle) - e / 2, y + ry * Math.sin(angle) - e / 2, e, e, c]
  })

const TROIS = ['##.', '..#', '.#.', '..#', '##.'] as const
const CHIFFRES = { 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['##.', '..#', '.#.', '#..', '###'], 3: TROIS } as const
export const chiffre = (n: 1 | 2 | 3, x: number, y: number, k: number, c: string): Pixel[] => placer(modele(CHIFFRES[n], { '#': c }), x, y, k)
