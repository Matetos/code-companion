// De quoi dessiner et animer les attitudes : des rythmes, des formes simples, et des dessins écrits en lettres.
import type { Allure, Pixel } from '../bot'

export const BLANC = '#ffffff'
export const NOIR = '#1a1210'
export const SOMBRE = '#2a2f3a'
/** Un gris qui se voit sur un décor clair comme sur un décor sombre. */
export const FONTE = '#616d80'
export const ACIER = '#8b97a8'
export const GRIS = '#cfd6e4'
export const BOIS = '#8a5a3c'
export const OR = '#ffc93c'
export const ROUGE = '#e5484d'
export const VERT = '#35c46a'
export const BLEU = '#4f8fe8'
export const CIEL = '#7fd4ff'
export const ROSE = '#ff8fb8'
export const ORANGE = '#ff9a2e'
export const VIF = ['#ffc93c', '#35c46a', '#19c8ff', '#e052d8', '#ff9a2e'] as const

export const onde = (t: number, periode: number) => Math.sin((t / periode) * 2 * Math.PI)
export const bond = (t: number, periode: number) => Math.abs(Math.sin((t / periode) * Math.PI))
export const borner = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const doux = (p: number) => p * p * (3 - 2 * p)
/** De 0 à 1 entre `a` et `b`, en douceur. */
export const monte = (t: number, a: number, b: number) => doux(borner((t - a) / (b - a), 0, 1))
/** 0, puis 1 entre `a` et `b`, puis 0, avec des bords doux. */
export const pendant = (t: number, a: number, b: number, bord = 220) => doux(borner(Math.min((t - a) / bord, (b - t) / bord), 0, 1))
/** Un arc de 0 à 1 puis 0. */
export const arc = (p: number) => 4 * borner(p, 0, 1) * (1 - borner(p, 0, 1))
export const pioche = <T>(liste: readonly T[], i: number, sinon: T): T => liste[Math.floor(i) % liste.length] ?? sinon

export const marche = (t: number, periode: number, hauteur: number): Allure['pattes'] => {
  const a = Math.max(0, onde(t, periode)) * hauteur
  const b = Math.max(0, -onde(t, periode)) * hauteur

  return [a, b, a, b]
}

export const voile = (r: number, v: number, b: number, opacite: number) => `rgba(${r},${v},${b},${borner(opacite, 0, 1).toFixed(2)})`
export const fumee = (opacite: number) => voile(235, 240, 248, opacite)

/** Où est le milieu de sa main, une fois son corps bougé et étiré. */
export const main = (a: Allure, cote: 'gauche' | 'droit') => ({
  x: 10 + (cote === 'droit' ? 6.95 : -6.95) * a.large + a.dx,
  y: 16 + (9.65 - a[cote] - 16) * a.haut + a.dy,
})

/** Ce qui est posé sur lui, et suit son corps. */
export const surLui = (a: Allure, dessin: readonly Pixel[]): Pixel[] => dessin.map(([x, y, l, h, c]) => [10 + (x - 10) * a.large + a.dx, 16 + (y - 16) * a.haut + a.dy, l * a.large, h * a.haut, c])

/** Ce qui dépasse sous le sol est coupé. */
export const auSol = (dessin: readonly Pixel[]): Pixel[] => dessin.flatMap(([x, y, l, h, c]): Pixel[] => (y >= 16 ? [] : [[x, y, l, Math.min(h, 16 - y), c]]))

/** L'ombre qui détache une main de son corps, de la même couleur. */
export const OMBRE = 'rgba(70,25,12,0.32)'

/** Une ligne droite, en escalier quand elle penche ; `pas` est la taille d'une marche : plus elle est grande, plus c'est léger. */
export function trait(x0: number, y0: number, x1: number, y1: number, e: number, c: string, pas = Math.max(e, 0.5)): Pixel[] {
  const dx = x1 - x0
  const dy = y1 - y0
  const n = Math.round(Math.min(Math.abs(dx), Math.abs(dy)) / pas) + 1

  return Array.from({ length: n }, (_, i): Pixel => {
    const p = (i + 0.5) / n

    return Math.abs(dy) >= Math.abs(dx)
      ? [x0 + dx * p - e / 2, Math.min(y0 + (dy * i) / n, y0 + (dy * (i + 1)) / n), e, Math.abs(dy) / n, c]
      : [Math.min(x0 + (dx * i) / n, x0 + (dx * (i + 1)) / n), y0 + dy * p - e / 2, Math.abs(dx) / n, e, c]
  })
}

/** Un disque, par son coin et son diamètre. */
export const rond = (x: number, y: number, d: number, c: string): Pixel[] => [
  [x + d * 0.22, y, d * 0.56, d, c],
  [x, y + d * 0.22, d, d * 0.56, c],
]

/** Un cercle vide, par son centre et son rayon. */
export const anneau = (x: number, y: number, r: number, e: number, c: string): Pixel[] => [
  [x - r * 0.5, y - r, r, e, c],
  [x - r * 0.5, y + r - e, r, e, c],
  [x - r, y - r * 0.5, e, r, c],
  [x + r - e, y - r * 0.5, e, r, c],
  ...([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([sx, sy]): Pixel => [x + sx * r * 0.66 - e * 0.6, y + sy * r * 0.66 - e * 0.6, e * 1.2, e * 1.2, c]),
]

/** Une étincelle à quatre branches, par son centre. */
export const etoile = (x: number, y: number, c: number, teinte: string): Pixel[] => [
  [x - c / 2, y - c / 6, c, c / 3, teinte],
  [x - c / 6, y - c / 2, c / 3, c, teinte],
]

/** Un cœur, large de `c`, par son milieu et son haut. */
export const coeur = (x: number, y: number, c: number, teinte: string): Pixel[] => [
  [x - c / 2, y, c * 0.42, c * 0.45, teinte],
  [x + c * 0.08, y, c * 0.42, c * 0.45, teinte],
  [x - c / 2, y + c * 0.2, c, c * 0.28, teinte],
  [x - c * 0.32, y + c * 0.46, c * 0.64, c * 0.2, teinte],
  [x - c * 0.13, y + c * 0.64, c * 0.26, c * 0.2, teinte],
]

/** Des bouffées qui montent et s'effacent, `n` à la fois. */
export const bouffees = (t: number, x: number, y: number, n: number, periode: number, hauteur: number, c = 1): Pixel[] =>
  Array.from({ length: n }, (_, i): Pixel => {
    const p = ((t + (i * periode) / n) % periode) / periode
    const d = c * (0.6 + 0.9 * p)

    return [x + 0.6 * onde(t + i * 500, 1300) * p - d / 2, y - hauteur * p - d, d, d, fumee(0.8 * (1 - p))]
  })

/** Ce qui saute de tous les côtés depuis un point, et retombe ; `p` va de 0 à 1. */
export const gerbe = (p: number, x: number, y: number, n: number, loin: number, teintes: readonly string[], c = 0.9): Pixel[] =>
  p <= 0 || p >= 1
    ? []
    : Array.from({ length: n }, (_, i): Pixel => {
        const angle = -Math.PI * (0.08 + (0.84 * ((i * 5) % n)) / Math.max(1, n - 1))
        const r = loin * (0.6 + 0.4 * ((i * 3) % 4) / 3) * Math.sqrt(p)
        const d = c * (1 - 0.7 * p)

        return [x + Math.cos(angle) * r - d / 2, Math.min(15.6 - d, y + Math.sin(angle) * r + loin * 0.9 * p * p), d, d, pioche(teintes, i, BLANC)]
      })

/** Une petite fenêtre d'ordinateur. */
export const fenetre = (x: number, y: number, c: string, l = 3.6, h = 2.9): Pixel[] => [
  [x, y, l, h, '#f4f6fa'],
  [x, y, l, 0.8, c],
  [x + 0.5, y + 1.25, l * 0.6, 0.4, ACIER],
  [x + 0.5, y + 2, l * 0.4, 0.4, GRIS],
]

/**
 * Un dessin écrit en lettres, une par carré, un point pour le vide. Les carrés voisins d'une même couleur n'en font
 * qu'un : à préparer une fois pour toutes, puis à poser avec `placer`.
 */
export function dessin(lignes: readonly string[], teintes: Record<string, string>): readonly Pixel[] {
  const pris = new Set<string>()
  const lettre = (x: number, y: number) => (pris.has(`${x},${y}`) ? '.' : (lignes[y]?.[x] ?? '.'))

  return lignes.flatMap((ligne, y) =>
    [...ligne].flatMap((_, x): Pixel[] => {
      const k = lettre(x, y)

      if (k === '.') {
        return []
      }
      let l = 1
      let h = 1
      while (lettre(x + l, y) === k) l += 1
      const estPleine = (r: number) => Array.from({ length: l }, (_, i) => lettre(x + i, r)).every(c => c === k)
      while (estPleine(y + h)) h += 1
      for (let i = 0; i < l; i += 1) for (let r = 0; r < h; r += 1) pris.add(`${x + i},${y + r}`)

      return [[x, y, l, h, teintes[k] ?? BLANC]]
    }),
  )
}

/** Un dessin à sa place : son coin en haut à gauche, et la taille d'un carré. `l` le retourne s'il est donné. */
export const placer = (d: readonly Pixel[], x: number, y: number, c: number, l?: number): Pixel[] => d.map(([px, py, pl, ph, k]) => [x + (l === undefined ? px : l - px - pl) * c, y + py * c, pl * c, ph * c, k])

/** Un point d'interrogation, haut de sept carrés. */
export const question = (x: number, y: number, c: number, teinte: string): Pixel[] => [
  [x + c, y, 2 * c, c, teinte],
  [x, y + c, c, c, teinte],
  [x + 3 * c, y + c, c, 2 * c, teinte],
  [x + 2 * c, y + 3 * c, c, c, teinte],
  [x + 1.5 * c, y + 4 * c, c, c, teinte],
  [x + 1.5 * c, y + 6 * c, c, c, teinte],
]
