import type { Compagnon, Emplacement, Lampes, Tenue } from '../types'
import { type Aspect, type Pixel, pixels } from './bot'
import { COSMETIQUES } from './cosmetiques'
import { FINITIONS } from './finitions'
import { voyant } from './voyant'

// Les petites images du panneau : le même dessin que le bot, immobile, en SVG.

/** Ce qu'on montre de la grille : un coin et une largeur. Toutes les vignettes sont une fois et demie plus larges que hautes. */
type Cadrage = readonly [number, number, number]
const PROPORTION = 1.5
const ENTIER: Cadrage = [-4.5, -3.2, 29]
/** Chaque emplacement est vu de près. */
const PRES: Record<Emplacement, Cadrage> = { tete: [-0.7, -3.4, 21.4], yeux: [1.6, 2, 17.4], cou: [1.6, 5.1, 16.8], dos: [-2, 0.9, 24], main: [-4.6, -1.8, 25.8], pieds: [2, 6, 16], motif: [2.6, 3.9, 14.8] }

/** Le Bidouf a la tête plus haut, et le ventre plus bas. */
const PRES_BIDOUF: Record<Emplacement, Cadrage> = { ...PRES, tete: [-0.7, -5.4, 21.4], yeux: [1.6, -1.4, 17.4], cou: [1.6, 3.4, 16.8], dos: [-2, 0.4, 24], motif: [2.6, 5.9, 14.8] }

type Trace = { c: string; d: string; zones: (readonly [number, number, number, number])[] }

/**
 * Un dessin en SVG, compté en dixièmes, sans virgule : toute une page du panneau doit tenir en 100 000 lettres. Les
 * rectangles de même teinte partagent un tracé, quand rien de ce qui a été peint entre-temps n'est dessous.
 */
function svg(dessin: readonly Pixel[], [x, y, large]: Cadrage): string {
  const traces: Trace[] = []

  for (const [px, py, l, h, c] of dessin) {
    // On arrondit les bords plutôt que les tailles : deux voisins se touchent toujours.
    const [x0, y0, x1, y1] = [px, py, px + l, py + h].map(v => Math.round(v * 10)) as [number, number, number, number]

    if (x1 <= x0 || y1 <= y0) {
      continue
    }
    const d = `M${x0} ${y0}h${x1 - x0}v${y1 - y0}h${x0 - x1}`
    const couvre = (t: Trace) => t.zones.some(([a, b, e, f]) => a < x1 && e > x0 && b < y1 && f > y0)
    let rang = traces.length - 1

    while (rang >= 0 && traces[rang]?.c !== c && !couvre(traces[rang] as Trace)) {
      rang -= 1
    }
    const meme = traces[rang]

    // Deux voiles l'un sur l'autre se verraient deux fois : ceux-là restent séparés.
    if (meme?.c === c && !(c.startsWith('rgba') && couvre(meme))) {
      meme.d += d
      meme.zones.push([x0, y0, x1, y1])
    } else {
      traces.push({ c, d, zones: [[x0, y0, x1, y1]] })
    }
  }
  const cadre = [x, y, large, large / PROPORTION].map(v => Math.round(v * 10)).join(' ')

  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${cadre}' shape-rendering='crispEdges'>${traces.map(({ c, d }) => `<path fill='${c}' d='${d}'/>`).join('')}</svg>`
}

/** Sa peau, sans ses habits. */
export type Peau = Pick<Aspect, 'couleur' | 'finition' | 'compagnon'>
// Ni clin d'œil ni regard de côté à cet instant-là.
const INSTANT = 600
const portrait = (aspect: Aspect, heure = INSTANT) => pixels({ pose: 'repos', t: INSTANT, heure }, aspect)

/** Un cosmétique porté, vu de près ; sans clé, ce qu'il a là quand il ne porte rien. */
export const vignetteDe = (peau: Peau, e: Emplacement, cle = ''): string => svg(portrait({ ...peau, tenue: cle === '' ? {} : { [e]: cle } }, COSMETIQUES[e][cle]?.instant), ((peau.compagnon ?? 'claude') === 'claude' ? PRES : PRES_BIDOUF)[e])

/** Une tenue complète, sur une peau unie : une finition cacherait les habits, et alourdirait toute la page. */
export const vignetteTenue = (couleur: string, tenue: Tenue, compagnon: Compagnon = 'claude'): string => svg(portrait({ couleur, tenue, compagnon }, COSMETIQUES.tete[tenue.tete ?? '']?.instant), ENTIER)

/** Lui tout nu, dans cette couleur ou cette finition. */
export const vignettePeau = (couleur: string, finition?: string, compagnon: Compagnon = 'claude'): string =>
  svg(portrait({ compagnon, ...(finition === undefined ? { couleur } : { couleur: FINITIONS[finition]?.hex ?? couleur, finition }) }), compagnon === 'claude' ? [0.5, 0.4, 19] : compagnon === 'bidouf' ? [-3.6, -1.6, 27.2] : [-5.5, -4, 31])

const ETATS = ['travail', 'attente', 'calme', 'souci'] as const
/** Les quatre voyants côte à côte. `lampes` donne de vraies couleurs. */
export const vignetteLampes = (lampes: Lampes): string => svg(ETATS.flatMap((e, i) => voyant({ ...lampes, effet: 'fixe' }, e, 0, 2 + i * 3.4, 4.7)), [0, 0, 14.1])

/** Une seule petite lumière. */
export const vignetteLampe = (lampes: Lampes): string => svg(voyant({ ...lampes, effet: 'fixe' }, 'calme', 0, 2.4, 1.6), [0, 0, 4.8])
