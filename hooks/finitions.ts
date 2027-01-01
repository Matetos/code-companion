import type { Pixel } from './bot'
import { bond, borner, onde, voile } from './garde-robe/dessin'

/** Où est le corps dans l'image : tout se peint par rapport à lui, pour que les reflets sautent et s'écrasent avec lui. */
type Corps = { x: number; y: number; l: number; h: number }
/**
 * Une finition : une peau qui change doucement. `hex` est sa couleur de tous les jours, celle des carrés du panneau.
 * `teinte` donne la couleur d'un point, compté de 0 à 1 dans le corps, et un peu au-delà pour les bras, les pattes et
 * l'antenne. Le corps est découpé en `colonnes` × `rangees`. `reflets` se pose sur le corps, avant les habits.
 */
export type Finition = { nom: string; hex: string; colonnes?: number; rangees?: number; teinte: (t: number, x: number, y: number) => string; reflets?: (t: number, c: Corps) => Pixel[] }

const TOUR_MS = 14_000

/** Une teinte vive de la roue, `h` en tours. */
function arc(h: number, s = 0.72, l = 0.62): string {
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const k = (((n + h * 12) % 12) + 12) % 12

    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
  }

  return `rgb(${f(0)},${f(8)},${f(4)})`
}

const canaux = (hex: string) => [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16))
/** De la première couleur à la dernière, `p` allant de 0 à 1. */
function fondu(couleurs: readonly string[], p: number): string {
  const ou = borner(p, 0, 1) * (couleurs.length - 1)
  const i = Math.min(couleurs.length - 2, Math.floor(ou))
  const [a, b] = [canaux(couleurs[i] ?? '#000000'), canaux(couleurs[i + 1] ?? '#000000')]

  return `rgb(${a.map((v, n) => Math.round(v + ((b[n] ?? 0) - v) * (ou - i))).join(',')})`
}
const va = (v: number) => 0.5 - 0.5 * Math.cos(v * 2 * Math.PI)

/** Un métal : clair en haut, sombre en bas, et un reflet qui passe de temps en temps. */
const metal = (nom: string, hex: string, tons: readonly string[], eclat: string): Finition => ({
  nom,
  hex,
  rangees: 5,
  teinte: (_, __, y) => fondu(tons, y),
  reflets: (t, c) => {
    const p = (t % 6400) / 2000

    return p > 1
      ? []
      : [0, 1, 2, 3].flatMap((i): Pixel[] => {
          const g = c.x - 3.4 + (c.l + 5) * p - i * 0.7
          const de = borner(g, c.x, c.x + c.l)
          const a = borner(g + 1.7, c.x, c.x + c.l)

          return a - de < 0.05 ? [] : [[de, c.y + (i * c.h) / 4, a - de, c.h / 4, voile(eclat, 0.7)]]
        })
  },
})

const ETOILES = [[0.08, 0.14], [0.36, 0.08], [0.72, 0.09], [0.95, 0.3], [0.05, 0.6], [0.5, 0.5], [0.3, 0.86], [0.84, 0.8]] as const
const DANSE = ['#ff5f8f', '#ffc93c', '#35c98a', '#4aa8ff', '#b07cff', '#ff8c4a'] as const

export const FINITIONS: Record<string, Finition> = {
  arcenciel: { nom: 'Arc-en-ciel', hex: '#ee6fb0', colonnes: 8, teinte: (t, x, y) => arc(x * 0.62 + y * 0.12 - t / TOUR_MS) },
  cameleon: { nom: 'Caméléon', hex: '#62c98f', teinte: t => arc(t / 40_000, 0.55, 0.6) },
  or: metal('Or', '#e6ac30', ['#ffe08a', '#f2bd45', '#e6ac30', '#cf9322', '#b57c18'], '#fff8dc'),
  argent: metal('Argent', '#aeb9c9', ['#eef2f8', '#cdd6e2', '#b3bece', '#9ba7b9', '#8592a6'], '#ffffff'),
  galaxie: {
    nom: 'Galaxie',
    hex: '#7a5fd0',
    rangees: 5,
    teinte: (t, x, y) => fondu(['#5c6fe0', '#7a5fd0', '#a85cc8', '#7a5fd0'], va(y * 0.45 + x * 0.15 + t / 22_000)),
    reflets: (t, c) => [
      ...ETOILES.map(([x, y], i): Pixel => {
        const e = i % 3 === 0 ? 0.6 : 0.4

        return [c.x + x * (c.l - e), c.y + y * (c.h - e), e, e, voile('#fff8e0', 0.5 + 0.48 * onde(t + i * 830, 2600 + i * 170))]
      }),
      // De temps en temps, une étoile filante.
      ...(t % 9000 < 1200 ? [[c.x + (c.l - 2.6) * ((t % 9000) / 1200), c.y + 0.7 + 2.2 * ((t % 9000) / 1200), 2.4, 0.35, voile('#ffffff', 0.85 * bond(t % 9000, 1200))] as Pixel] : []),
    ],
  },
  aurore: { nom: 'Aurore', hex: '#4fc0a8', colonnes: 7, teinte: (t, x, y) => fondu(['#4fd69a', '#45b8d8', '#8f86ea', '#d981cf'], va(0.5 * x + 0.1 * y + t / 16_000 + 0.06 * onde(t + x * 2400, 7000))) },
  disco: {
    nom: 'Disco',
    hex: '#ff8ab0',
    colonnes: 5,
    rangees: 3,
    teinte: (t, x, y) => {
      const n = Math.floor(x * 5) * 3 + Math.floor(y * 3) * 5
      const pas = t / 2200 + n * 0.37
      const i = Math.floor(pas) + n

      return fondu([DANSE[((i % 6) + 6) % 6] ?? '#ff5f8f', DANSE[(((i + 1) % 6) + 6) % 6] ?? '#ffc93c'], borner((pas % 1) * 2, 0, 1))
    },
  },
  // --- Les trois des défis de la semaine.
  bonbon: { nom: 'Sucre d’orge', hex: '#ff8fb8', colonnes: 7, rangees: 3, teinte: (t, x, y) => fondu(['#ff7dae', '#ffe6ef'], va(x * 1.5 + y * 0.5 - t / 12_000)) },
  givre: {
    nom: 'Givre',
    hex: '#9fd6ef',
    rangees: 5,
    teinte: (t, _, y) => fondu(['#e6f8ff', '#b4e2f6', '#8ec9ea', '#a9d4f4'], borner(y + 0.08 * onde(t, 6400), 0, 1)),
    reflets: (t, c) =>
      ETOILES.map(([x, y], i): Pixel => {
        const e = i % 2 === 0 ? 0.5 : 0.8

        return [c.x + (1 - x) * (c.l - e), c.y + y * (c.h - 0.4), e, 0.4, voile('#ffffff', 0.4 + 0.5 * onde(t + i * 1210, 3400 + i * 210))]
      }),
  },
  braise: {
    nom: 'Braise',
    hex: '#e0632c',
    colonnes: 4,
    rangees: 4,
    teinte: (t, x, y) => fondu(['#a8331f', '#dd5526', '#ff8f33', '#ffc457'], borner(0.12 + 0.62 * y + 0.24 * onde(t + x * 5200 + y * 1900, 5200), 0, 1)),
    // Des étincelles qui montent.
    reflets: (t, c) =>
      [0.16, 0.46, 0.8].map((x, i): Pixel => {
        const p = ((t + i * 1300) % 3900) / 3900

        return [c.x + x * (c.l - 0.5), c.y + (1 - p) * (c.h - 0.5), 0.5, 0.5, voile('#ffe9a8', 0.9 * (1 - p))]
      }),
  },
  fantome: { nom: 'Fantôme', hex: '#cfdcf8', rangees: 3, teinte: (t, _, y) => voile('#cfdcf8', 0.68 + 0.12 * onde(t, 5200) - 0.18 * y) },
}

export const estFinition = (v: unknown): v is string => typeof v === 'string' && Object.hasOwn(FINITIONS, v)

/** Repeint tout ce qui est de la couleur de sa peau : le corps en bandes ou en carreaux, le reste d'une seule teinte. */
export function peindre(cle: string, dessin: readonly Pixel[], peau: string, t: number): Pixel[] {
  const f = FINITIONS[cle]
  const i = dessin.findIndex(([, , l, h, c]) => c === peau && l > 6 && h > 4)
  const grand = dessin[i]

  if (f === undefined || grand === undefined) {
    return [...dessin]
  }
  const c: Corps = { x: grand[0], y: grand[1], l: grand[2], h: grand[3] }
  const { colonnes = 1, rangees = 1 } = f
  const bandes = Array.from({ length: colonnes * rangees }, (_, n): Pixel => {
    const [k, r] = [n % colonnes, Math.floor(n / colonnes)]

    return [c.x + (k * c.l) / colonnes, c.y + (r * c.h) / rangees, c.l / colonnes, c.h / rangees, f.teinte(t, (k + 0.5) / colonnes, (r + 0.5) / rangees)]
  })

  return dessin.flatMap((p, n): readonly Pixel[] => {
    if (n === i) {
      return [...bandes, ...(f.reflets?.(t, c) ?? [])]
    }

    if (p[4] !== peau) {
      return [p]
    }
    const [x, y, l, h] = p
    // Il déborde un peu sous le corps : rogné, pour ne pas se voir deux fois à travers une peau transparente.
    const touche = x + l > c.x && x < c.x + c.l && y + h > c.y && y < c.y + c.h
    const aGauche = x < c.x ? c.x - x : 0
    const aDroite = x + l > c.x + c.l ? x + l - c.x - c.l : 0
    const dessous = y + h - c.y - c.h
    // Les bras et l'antenne gardent leur place dans le dessin : ils remuent sans changer de teinte à chaque geste.
    const [u, v] = y + h / 2 < c.y ? [0.5, -0.1] : aGauche > 0 ? [-0.08, 0.45] : aDroite > 0 ? [1.08, 0.45] : [(x + l / 2 - c.x) / c.l, (y + h / 2 - c.y) / c.h]
    const teinte = f.teinte(t, u, v)

    return !touche ? [[x, y, l, h, teinte]] : aGauche > 0 ? [[x, y, aGauche, h, teinte]] : aDroite > 0 ? [[c.x + c.l, y, aDroite, h, teinte]] : y < c.y ? [[x, y, l, c.y - y, teinte]] : dessous > 1 ? [[x, c.y + c.h, l, dessous, teinte]] : [[x, y, l, h, teinte]]
  })
}
