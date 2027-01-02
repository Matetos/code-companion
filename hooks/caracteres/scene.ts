import type { Temperament } from '../../types'
import type { Allure, Pixel, Role } from '../bot'
import { ECHELLE } from '../famille'
import { avance, BLANC, bond, colle, etoile, grossir, NOIR, onde, VIF } from './outils'

/**
 * Une petite scène entre le grand et un petit qui a fini son travail, avant que celui-ci s'en aille.
 * `t` compte depuis le début de la scène, en millisecondes. Les deux sont dessinés chacun dans sa grille, et chacun a
 * sa taille : le petit peut être cinq fois plus petit que le grand, ou aussi grand que lui. Par-dessus, il y a :
 * - `entre`, ce qui se passe chez le petit. On le dessine pour un petit de taille habituelle, qui commence en
 *   x = `loin` et touche le sol en y = 16 ; tout est ensuite mis à sa taille, autour de lui.
 * - `vole`, ce qui va de l'un à l'autre ou reste chez le grand, dans la grille du grand, en visant avec `La`.
 * Tout commence et finit à l'attitude de repos. Un petit qui finit plus loin qu'il n'a commencé repart de là.
 */
export type Scene = {
  cle: string
  /** Pour ces tempéraments seulement ; pour tous sinon. */
  temperaments?: readonly Temperament[]
  poids?: number
  dureeMs: number
  /** Le petit court d'abord au premier rang, à côté du grand : il y est à `VIENT_MS`, et `loin` vaut alors `PRES`. */
  vient?: true
  grand?: Role
  petit: Omit<Role, 'devant'> & {
    /** `r` dit combien de fois plus grand que d'habitude il est, pour ce qu'il prend des pattes du grand. */
    devant?: (t: number, a: Allure, r: number) => Pixel[]
    /** À partir de là on ne le voit plus, et il ne rentre pas à pied. */
    disparaitA?: number
    /** Ce qu'il garde sur lui en rentrant à pied. */
    emporte?: (t: number, a: Allure) => Pixel[]
  }
  /** `tr` traduit ce qui s'écrit. */
  entre?: (t: number, loin: number, tr?: (fr: string) => string) => Pixel[]
  vole?: (t: number, la: La) => Pixel[]
  sons?: readonly { t: number; son: string }[]
}
export type La = {
  /** Le milieu du petit, dans la grille du grand. */
  x: number
  /** Combien de fois plus grand que d'habitude. */
  r: number
  /** Un point chez le petit, compté depuis son milieu comme s'il avait la taille habituelle. */
  vers: (x: number, y: number) => { x: number; y: number }
  tr: (fr: string) => string
}

/** Le temps que met le petit à venir au premier rang. */
export const VIENT_MS = 800
/** Où il est alors, dans la grille du grand. */
export const PRES = 24
/** La place du petit qui vient, selon sa taille `k` par rapport au grand : sa patte gauche est toujours à portée. */
export const presDe = (k: number) => PRES + 2 * (ECHELLE - k)

/** Le rôle du petit à sa taille. Près du grand, ses pas et ses sauts se comptent chez le grand, pour que les gestes se touchent. */
export const roleDuPetit = (s: Scene, k = ECHELLE): Role => {
  const { allure, devant, derriere } = s.petit
  const r = k / ECHELLE

  return {
    cle: `petit:${s.cle}`,
    allure: t => {
      const a = allure(t)

      return s.vient === true ? { ...a, dx: (a.dx ?? 0) / r, dy: (a.dy ?? 0) / r } : a
    },
    ...(devant !== undefined && { devant: (t: number, a: Allure) => devant(t, a, r) }),
    ...(derriere !== undefined && { derriere }),
  }
}

/** Le rôle du grand, quand il en a un. */
export const roleDuGrand = (s: Scene | undefined): Role | undefined => s?.grand && { cle: `grand:${s.cle}`, ...s.grand }

/** Tout ce qui se dessine par-dessus les deux, dans la grille du grand ; `k` est la taille du petit par rapport à lui. */
export function entreEux(s: Scene, t: number, loin: number, k = ECHELLE, tr: La['tr'] = fr => fr): Pixel[] {
  const r = k / ECHELLE
  const x = loin + 10 * k
  const la: La = { x, r, vers: (dx, y) => ({ x: x + dx * r, y: 16 - (16 - y) * r }), tr }

  return [...(s.entre?.(t, loin, tr) ?? []).map(([px, py, l, h, c]): Pixel => [x + (px - milieu(loin)) * r, 16 - (16 - py) * r, l * r, h * r, c]), ...(s.vole?.(t, la) ?? [])]
}

/** La taille, chez le petit, de ce que le grand vient de lui donner à `quand` : la même au début, puis la sienne. */
export const recu = (t: number, quand: number, r: number) => 1 + (1 / r - 1) * (1 - avance(t, quand + 100, quand + 700))

/** La patte d'un petit pressé, quand il rentre en emportant quelque chose. */
export const auTrot = (t: number): Partial<Allure> => {
  const p = 2 * onde(t, 220)

  return { rx: -1.3, sourit: true, haut: 1 + 0.06 * bond(t, 110), gauche: 1.4 * onde(t, 220), pattes: [Math.max(0, p), Math.max(0, -p), Math.max(0, p), Math.max(0, -p)] }
}
/** La même patte, en marchant vers la droite ou la gauche d'un pas tranquille. */
export const auPas = (t: number): Allure['pattes'] => {
  const p = 1.6 * onde(t, 360)

  return [Math.max(0, p), Math.max(0, -p), Math.max(0, p), Math.max(0, -p)]
}

/** Le milieu du petit, dans la grille du grand. */
export const milieu = (loin: number) => loin + 10 * ECHELLE
/** De la grille du petit à celle du grand. */
export const dePetit = (loin: number, dessin: readonly Pixel[]): Pixel[] => dessin.map(([x, y, l, h, c]) => [loin + x * ECHELLE, 16 - (16 - y) * ECHELLE, l * ECHELLE, h * ECHELLE, c])
/** Le bout de la patte droite, qui suit le corps. */
export const mainDroite = (a: Allure) => ({ x: 10 + 7 * a.large + a.dx, y: 16 + (9.65 - a.droit - 16) * a.haut + a.dy })

/** Une bouffée qui grossit et s'efface, `p` de 0 à 1. */
export const fumee = (x: number, y: number, c: number, p: number, teinte = '214,218,228', n = 7): Pixel[] =>
  p <= 0 || p >= 1
    ? []
    : Array.from({ length: n }, (_, i): Pixel => {
        const angle = (i / n) * 2 * Math.PI + 0.5
        const loin = i === 0 ? 0 : c * (0.25 + 0.6 * Math.sqrt(p))
        const l = c * (i === 0 ? 1 : 0.68) * (1 - 0.45 * p)

        return [x + Math.cos(angle) * loin - l / 2, y + Math.sin(angle) * loin * 0.7 - l / 2 - c * 0.3 * p, l, l * 0.86, `rgba(${teinte},${(0.92 * (1 - p)).toFixed(2)})`]
      })

/** La poussière au ras du sol, des deux côtés. */
export const poussiere = (x: number, p: number, c = 1): Pixel[] =>
  p <= 0 || p >= 1 ? [] : [-1, 1].flatMap(s => [0, 1, 2].map((i): Pixel => [x + s * (1.5 + (3 + i * 1.6) * Math.sqrt(p)) * c - 0.6, 15 - i * 0.7 * p, 1.3 * (1 - p) * c, 1.1 * (1 - p) * c, 'rgba(214,218,228,0.85)']))

/** L'éclat d'un choc ou d'un coup de feu : blanc, jaune, orange. */
export const eclat = (x: number, y: number, c: number, p: number): Pixel[] => {
  const s = p <= 0 || p >= 1 ? 0 : Math.sin(Math.PI * Math.min(1, 0.25 + p))
  const carre = (l: number, teinte: string): Pixel => [x - l / 2, y - l / 2, l, l, teinte]

  return s <= 0
    ? []
    : [
        ...etoile(x, y, c * 1.5 * s, '#ff7a2e'),
        carre(c * 0.85 * s, '#ff7a2e'),
        ...([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([sx, sy]): Pixel => [x + sx * c * 0.52 * s - c * 0.11 * s, y + sy * c * 0.52 * s - c * 0.11 * s, c * 0.22 * s, c * 0.22 * s, '#ffc93c']),
        ...etoile(x, y, c * 1.05 * s, '#ffd84d'),
        carre(c * 0.4 * s, BLANC),
      ]
}

/** L'étoile qui brille quand quelqu'un a disparu tout au loin. */
export const scintille = (x: number, y: number, p: number): Pixel[] => {
  const s = p <= 0 || p >= 1 ? 0 : Math.sin(p * Math.PI)

  return s === 0 ? [] : [[x - 3.2 * s, y - 0.2, 6.4 * s, 0.4, BLANC], [x - 0.2, y - 3.2 * s, 0.4, 6.4 * s, BLANC], ...etoile(x, y, 2.4 * s, '#fff3b0')]
}

/** Des confettis partis de là, qui retombent. */
export const confettis = (x: number, y: number, p: number, n = 14, portee = 9): Pixel[] =>
  p <= 0 || p >= 1
    ? []
    : Array.from({ length: n }, (_, i): Pixel => {
        const angle = -Math.PI * (0.08 + (0.84 * i) / (n - 1))
        const loin = portee * (0.55 + 0.09 * ((i * 5) % 7))
        const l = 0.95 * (1 - 0.7 * p)

        return [x + Math.cos(angle) * loin * Math.sqrt(p), y + Math.sin(angle) * loin * Math.sqrt(p) + portee * 1.1 * p * p, l, l, VIF[i % VIF.length] ?? BLANC]
      }).filter(([, py]) => py < 15.6)

/** Tout noir, ahuri, l'antenne en tire-bouchon : deux yeux ronds dans la suie. Dans la grille du petit. */
export const noirci = (t: number, a: Allure): Pixel[] => {
  const SUIE = '#2c2725'
  const cligne = t % 900 < 120 || (t > 300 && t < 420)
  const yeux = cligne ? [[5.6, 8.1, 3, 0.7, BLANC] as Pixel, [11.4, 8.1, 3, 0.7, BLANC] as Pixel] : ([[5.4, 6.4, 3.4, 3.6, BLANC], [11.2, 6.4, 3.4, 3.6, BLANC], [6.7, 7.8, 0.9, 1, NOIR], [12.5, 7.8, 0.9, 1, NOIR]] as Pixel[])

  return colle(a, [
    [3.8, 4.8, 12.4, 8.3, SUIE],
    [1.9, 8.5 - a.gauche, 2.2, 2.3, SUIE],
    [15.9, 8.5 - a.droit, 2.2, 2.3, SUIE],
    ...[4.8, 7, 11.5, 13.7].map((x): Pixel => [x, 12.8, 1.5, 3.2, SUIE]),
    [9, 2.6, 2, 2.4, SUIE],
    [7.4, -0.2, 5.2, 3.3, SUIE],
    [4.6, 11.4, 2, 1, '#4d4542'],
    [12.6, 5.4, 2.4, 1, '#4d4542'],
    ...yeux,
  ])
}

/** Les étoiles qui tournent autour de sa tête. Dans la grille du petit. */
export const sonnailles = (t: number, a: Allure): Pixel[] =>
  [0, 1, 2].flatMap(i => {
    const angle = t / 200 + (i * 2 * Math.PI) / 3

    return etoile(10 + a.dx + 8.5 * Math.cos(angle), 16 - 14 * a.haut + 2 * Math.sin(angle), 2.6)
  })

/** Un pistolet de dessin animé au bout de sa patte ; `p` le fait sortir de nulle part. Son canon finit 6,7 plus loin. */
export const pistolet = (a: Allure, p: number): Pixel[] => {
  const { x, y } = mainDroite(a)

  return grossir(
    [
      [x - 0.7, y - 0.6, 1.7, 2.8, '#8a5232'],
      [x - 0.9, y - 1.8, 3.8, 1.7, '#566176'],
      [x + 2.6, y - 1.8, 4, 1.2, '#566176'],
      [x + 0.5, y - 2.1, 1.9, 2.3, '#8490a6'],
      [x + 2.7, y - 1.7, 3.6, 0.35, '#a9b5c9'],
      [x + 6.1, y - 2, 0.7, 1.6, '#2d3340'],
      [x - 1.3, y - 2.3, 0.9, 0.8, '#2d3340'],
      [x + 1.2, y + 0.2, 1.3, 0.4, '#2d3340'],
    ],
    p,
    x,
    y,
  )
}
