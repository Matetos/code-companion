import type { Allure, Pixel } from '../bot'

/** De quoi dessiner un cosmétique. `t` est l'heure vraie, en millisecondes : elle avance toujours au même rythme. */
export type Dessin = (t: number, a: Allure) => readonly Pixel[]
/** `devant` passe sur le corps, `derriere` passe derrière ; `instant` est l'heure montrée dans sa vignette. */
export type Cosmetique = { nom: string; devant?: Dessin; derriere?: Dessin; instant?: number }

export const BLANC = '#ffffff'
export const NOIR = '#1a1210'

export const onde = (t: number, periode: number) => Math.sin((t / periode) * 2 * Math.PI)
export const bond = (t: number, periode: number) => Math.abs(Math.sin((t / periode) * Math.PI))
export const borner = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
/** De 0 à 1 entre `a` et `b`, en partant et en arrivant doucement. */
export const doux = (v: number, a: number, b: number) => {
  const p = borner((v - a) / (b - a), 0, 1)

  return p * p * (3 - 2 * p)
}

/** Une couleur `#rrggbb`, plus ou moins transparente. */
export const voile = (hex: string, alpha: number) => `rgba(${[1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16)).join(',')},${borner(alpha, 0, 1).toFixed(2)})`

/** Une lueur arrondie : trois bandes croisées plutôt qu'un carré. */
export const lueur = (x: number, y: number, r: number, hex: string, alpha: number): Pixel[] => [[x - r, y - r * 0.45, 2 * r, 0.9 * r, voile(hex, alpha)], [x - r * 0.45, y - r, 0.9 * r, 2 * r, voile(hex, alpha)], [x - r * 0.75, y - r * 0.75, 1.5 * r, 1.5 * r, voile(hex, alpha)]]

export const decaler = (dessin: readonly Pixel[], dx: number, dy: number): Pixel[] => dessin.map(([x, y, l, h, c]) => [x + dx, y + dy, l, h, c])

type Plaque = { i: number; r: number; l: number; h: number; lettre: string }
const plaques = new Map<string, readonly Plaque[]>()

/**
 * Le moins de rectangles possible pour un dessin en lettres, comme on le peindrait : les grands aplats d'abord, les
 * détails par-dessus. On part de la fin : la lettre la plus rare est posée la dernière, et ses cases deviennent libres
 * pour les aplats du dessous.
 */
function decouper(lignes: readonly string[]): readonly Plaque[] {
  const cases = lignes.map(l => [...l].map(c => (c === ' ' ? '.' : c)))
  const combien = new Map<string, number>()
  cases.flat().forEach(c => c !== '.' && combien.set(c, (combien.get(c) ?? 0) + 1))
  const posees: Plaque[] = []

  for (const [lettre] of [...combien].sort((a, b) => a[1] - b[1])) {
    for (;;) {
      let mieux: Plaque | undefined
      let gagne = 0

      cases.forEach((ligne, r) =>
        ligne.forEach((_, i) => {
          let large = ligne.length - i
          let neuves = 0

          for (let h = 1; r + h <= cases.length; h += 1) {
            const rang = cases[r + h - 1] ?? []
            let l = 0
            while (l < large && (rang[i + l] === lettre || rang[i + l] === '*')) l += 1

            if (l === 0) {
              break
            }

            if (l < large) {
              large = l
              neuves = 0
              for (let k = 0; k < h - 1; k += 1) for (let n = 0; n < l; n += 1) neuves += cases[r + k]?.[i + n] === lettre ? 1 : 0
            }
            for (let n = 0; n < large; n += 1) neuves += rang[i + n] === lettre ? 1 : 0

            if (neuves > gagne) {
              gagne = neuves
              mieux = { i, r, l: large, h, lettre }
            }
          }
        }),
      )

      if (mieux === undefined) {
        break
      }
      const { i, r, l, h } = mieux
      posees.push(mieux)
      for (let k = r; k < r + h; k += 1) cases[k]?.fill('*', i, i + l)
    }
  }

  return posees.reverse()
}

/** Un dessin en lettres : chacune a sa teinte, le point est vide. `x` et `y` donnent le coin, `c` la taille d'un carreau. Les teintes sont pleines. */
export function art(x: number, y: number, c: number, teintes: Readonly<Record<string, string>>, lignes: readonly string[]): readonly Pixel[] {
  const cle = lignes.join('/')
  const faits = plaques.get(cle) ?? decouper(lignes)
  plaques.set(cle, faits)

  return faits.map(({ i, r, l, h, lettre }): Pixel => [x + i * c, y + r * c, l * c, h * c, teintes[lettre] ?? BLANC])
}

/** Un cosmétique qui ne bouge pas. */
export const fixe = (dessin: readonly Pixel[]): Dessin => () => dessin
