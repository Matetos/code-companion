import type { Allure, Pixel } from '../bot'

// De quoi dessiner les traits des caractères et leurs scènes. Rien que des types de `bot.ts` : il importe ce dossier.

export const NOIR = '#1a1210'
export const BLANC = '#ffffff'
export const ROSE = '#ff7a9c'
export const VIF = ['#ffc93c', '#35c46a', '#19c8ff', '#e052d8', '#ff9a2e'] as const

export const onde = (t: number, periode: number) => Math.sin((t / periode) * 2 * Math.PI)
export const bond = (t: number, periode: number) => Math.abs(Math.sin((t / periode) * Math.PI))
export const borner = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const doux = (p: number) => p * p * (3 - 2 * p)
/** 0, puis 1 entre `a` et `b`, puis 0, avec des bords doux. */
export const pendant = (t: number, a: number, b: number, bord = 180) => borner(Math.min((t - a) / bord, (b - t) / bord), 0, 1)
/** De 0 à 1 entre `a` et `b`. */
export const avance = (t: number, a: number, b: number) => borner((t - a) / (b - a), 0, 1)

/** Une valeur qui passe par ces points, `[instant, valeur]`, en douceur de l'un à l'autre. */
export function suite(t: number, ...points: readonly (readonly [number, number])[]): number {
  let [avant, de] = points[0] ?? [0, 0]

  for (const [quand, vers] of points) {
    if (t < quand) {
      return de + (vers - de) * doux(avance(t, avant, quand))
    }
    avant = quand
    de = vers
  }

  return de
}

/** Étiré et décalé avec le corps, comme ses propres pixels. */
export const colle = (a: Allure, dessin: readonly Pixel[]): Pixel[] =>
  dessin.map(([x, y, l, h, c]) => [10 + (x - 10) * a.large + a.dx, 16 + (y - 16) * a.haut + a.dy, l * a.large, h * a.haut, c])

/** Le même dessin, `s` fois plus grand autour de (cx, cy). */
export const grossir = (dessin: readonly Pixel[], s: number, cx: number, cy: number): Pixel[] =>
  s <= 0.02 ? [] : dessin.map(([x, y, l, h, c]) => [cx + (x - cx) * s, cy + (y - cy) * s, l * s, h * s, c])

/** Un cœur de largeur `c`. */
export const coeur = (x: number, y: number, c: number, teinte: string = ROSE): Pixel[] =>
  c <= 0.05 ? [] : [[x, y, c * 0.42, c * 0.45, teinte], [x + c * 0.58, y, c * 0.42, c * 0.45, teinte], [x, y + c * 0.25, c, c * 0.35, teinte], [x + c * 0.25, y + c * 0.55, c * 0.5, c * 0.35, teinte]]

/** Une étoile à quatre branches, de centre (x, y). */
export const etoile = (x: number, y: number, c: number, teinte = '#ffd84d'): Pixel[] =>
  c <= 0.05 ? [] : [[x - c / 2, y - c / 6, c, c / 3, teinte], [x - c / 6, y - c / 2, c / 3, c, teinte]]

// Des lettres de trois pixels sur cinq, ligne par ligne.
const LETTRES: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', E: '111100110100111', G: '011100101101011', H: '101101111101101', I: '111010010010111', N: '110101101101101',
  O: '111101101101111', P: '111101111100100', R: '110101110101101', S: '111100111001111', T: '111010010010010', X: '101101010101101', '!': '010010010000010',
}
export const sait = (mot: string) => [...mot.replace(/\s/g, '')].every(c => c in LETTRES)
export const largeurMot = (mot: string, c: number) => (mot.replace(/\s/g, '').length * 4 - 1) * c

/** Chaque lettre en le moins de rectangles possible, sans qu'ils se recouvrent : elle peut être translucide. */
const TRAITS: Readonly<Record<string, readonly (readonly [number, number, number, number])[]>> = Object.fromEntries(Object.entries(LETTRES).map(([lettre, points]) => [lettre, enTraits(points)]))

function enTraits(points: string) {
  const reste = new Set([...points].flatMap((p, i) => (p === '1' ? [i] : [])))
  const traits: [number, number, number, number][] = []

  while (reste.size > 0) {
    let mieux: [number, number, number, number] = [0, 0, 0, 0]

    for (const i of reste) {
      const x = i % 3
      const y = Math.floor(i / 3)
      let l = 0
      let h = 0
      while (x + l < 3 && reste.has(i + l)) l += 1
      while (y + h < 5 && reste.has(i + 3 * h)) h += 1

      if (Math.max(l, h) > mieux[2] * mieux[3]) {
        mieux = l > h ? [x, y, l, 1] : [x, y, 1, h]
      }
    }
    const [x, y, l, h] = mieux
    for (let n = 0; n < l * h; n++) reste.delete(l > 1 ? y * 3 + x + n : (y + n) * 3 + x)
    traits.push(mieux)
  }

  return traits
}

/** Un mot en pixels, de la taille de `c` par pixel. */
export const ecrire = (mot: string, x: number, y: number, c: number, teinte: string): Pixel[] =>
  [...mot.replace(/\s/g, '')].flatMap((lettre, i) => (TRAITS[lettre] ?? []).map(([px, py, l, h]): Pixel => [x + (i * 4 + px) * c, y + py * c, l * c, h * c, teinte]))
