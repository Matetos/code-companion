import type { Pixel } from './bot'
import { ACIER, BLANC, bond, borner, BOIS, doux, droite, entre, etoiles, GRIS, modele, NOIR, type Objet, onde, part, pendant, placer, poussiere, trait } from './gadgets-outils'

const BOTTE = modele(['bbbb..', 'bBbb..', 'bbbb..', 'bbbb..', 'bbbbbb', 'bbbbbb', 'nnnnnn'], { b: '#7a5a3a', B: '#a5835c', n: '#3a2a1c' })
const ARROSOIR = modele(['..gggg....', '.g....g..g', 'g.gggggg.g', 'g.gggggggg', '.ggGggggg.', '..gGgggg..', '..gggggg..'], { g: '#4f8fe8', G: '#a9ccff' })
const FLEUR = modele(['.jj.jj.', 'jjjjjjj', 'jrrrrrj', 'jrnrnrj', 'jrrrrrj', 'jjjjjjj', '.jj.jj.'], { j: '#ffc93c', r: '#e8684a', n: NOIR })
const GUEULE = modele(['.jj.jj.', 'jjjjjjj', 'jnrrrnj', 'wrwrwrw', 'rrrrrrr', 'wrwrwrw', 'jjjjjjj'], { j: '#ffc93c', r: '#8f1d2c', n: NOIR, w: BLANC })

const bulle = (x: number, y: number, c: number, teinte: string): Pixel[] => [
  [x + c * 0.2, y, c * 0.6, c, teinte],
  [x, y + c * 0.2, c, c * 0.6, teinte],
  [x + c * 0.25, y + c * 0.22, c * 0.2, c * 0.2, BLANC],
]

/** Le coup de vent qui retourne le parapluie. */
const RAFALE_MS = 2900
/** Ça mord, il tire, et la prise arrive. */
const MORD_MS = 2300
const PRISE = [3200, 4000] as const

export const DEHORS = {
  savon: {
    nom: 'Bulles', signe: '🫧', famille: 'dehors', dureeMs: 5600, quand: ['repos', 'attente'], temperaments: ['calme', 'gentil'],
    allure: d => ({ rx: 1.1, ry: -0.5, droit: 1.4 + 0.5 * onde(d, 1100), yeux: 1.2, haut: 1 + 0.05 * onde(d, 1100) }),
    devant: (d, a) => {
      const x = 17.6 + a.dx
      const y = 6.4 - a.droit
      const baguette: Pixel[] = [[x + 0.6, y + 2, 0.5, 3.6, '#e052d8'], [x, y, 1.7, 0.5, '#e052d8'], [x, y + 1.7, 1.7, 0.5, '#e052d8'], [x, y, 0.5, 2.2, '#e052d8'], [x + 1.3, y, 0.5, 2.2, '#e052d8']]
      const bulles = [0, 1, 2, 3, 4, 5].flatMap(i => {
        const p = ((d + i * 470) % 2820) / 2820
        const c = 1.2 + ((i * 7) % 5) * 0.45

        return p * 2820 > d || p > 0.93 ? [] : bulle(x + 2 + 13 * p + onde(d + i * 600, 1700), y - 9 * p + onde(d + i * 350, 1300), c * Math.min(1, p * 6), 'rgba(160,220,255,0.45)')
      })

      return [...baguette, ...bulles]
    },
  },

  neige: {
    nom: 'Neige', signe: '⛄', famille: 'dehors', dureeMs: 3200, quand: [], ancre: [26, 6],
    allure: d => (d < 420 ? { rx: 1.4, yeux: 1.5 } : d < 700 ? { yeux: 0.2, dx: -1.6 * (1 - (d - 420) / 280), large: 0.9 } : { yeux: 1.3, rx: -0.2, dx: 0.3 * onde(d, 130), gauche: -0.9, droit: -0.9, haut: 0.97 }),
    devant: (d, a) => {
      if (d < 420) {
        const p = d / 420

        return [[30 - 14 * p, 6 - 4 * Math.sin(p * Math.PI), 2.6, 2.6, BLANC], [33.5 - 14 * p, 7 - 4 * Math.sin(p * Math.PI), 0.8, 0.8, '#dceafa']]
      }
      const p = Math.min(1, (d - 420) / 700)
      const fonte = borner((d - 1800) / 1200, 0, 1)
      const eclats = [0, 1, 2, 3, 4, 5].map((i): Pixel => {
        const angle = (i / 6) * 2 * Math.PI

        return [15 + Math.cos(angle) * 6 * p, 6 + Math.sin(angle) * 4 * p + 7 * p * p, 0.9 * (1 - p), 0.9 * (1 - p), BLANC]
      })

      // Le reste lui fond sur la tête.
      return [...eclats, [5 + a.dx, 4.3 + 0.8 * fonte, 10, 1.3 * (1 - fonte), BLANC], [13 + a.dx, 5.2, 2.4, 2.4 * (1 - fonte), BLANC]]
    },
  },

  // Un nuage rien que pour lui. Le parapluie tient… puis ne tient plus.
  parapluie: {
    nom: 'Pluie', signe: '☔', famille: 'dehors', dureeMs: 6000, quand: ['repos', 'attente'], ancre: [10, 16],
    allure: d =>
      d < 900
        ? { ry: -1.1, yeux: 0.7, haut: 0.95, gauche: 1.2 * part(d, 300, 600), droit: 1.2 * part(d, 300, 600) }
        : d < RAFALE_MS
          ? { sourit: true, droit: 0.8, gauche: -0.3, haut: 1 + 0.02 * onde(d, 700) }
          : d < 3500
            ? { yeux: 1.7, rx: -1, droit: 1.8 + 0.5 * onde(d, 130), dx: 1.3 * part(d, RAFALE_MS, 3200), large: 0.95 }
            : d < 5000
              ? { yeux: 0.4, ry: 0.5, droit: 0.4, gauche: -0.9, haut: 0.92, dx: 0.9 }
              : { dx: 1.3 * onde(d, 110), yeux: 0.2, gauche: 1.2 * onde(d, 110), droit: -1.2 * onde(d, 110) },
    devant: (d, a) => {
      const m = droite(a)
      const va = doux(part(d, 4700, 5600))
      const nx = 3.4 - 20 * (1 - doux(part(d, 0, 520))) + 26 * va
      const ny = -9 + 0.4 * onde(d, 1700)
      const ouvre = part(d, 900, 1150)
      const retourne = d >= RAFALE_MS
      const abri = ouvre > 0.6 && !retourne
      const pluie = d > 350 && d < 5000 ? Array.from({ length: 13 }, (_, i): Pixel => {
        const p = ((d * 1.7 + i * 173) % 900) / 900
        const x = nx + 0.8 + ((i * 7) % 13)
        const y = ny + 4 + (15.6 - ny - 4) * p
        const cache = abri && x > -0.6 && x < 21.4 ? y > -2.4 : y > 4.6 && x > 4 && x < 16

        return [x, y, 0.5, cache ? 0 : 1.5, '#7fc4ff']
      }).filter(([, , , h]) => h > 0) : []
      const manche: Pixel[] = d > 900 && d < 5000 ? [[m.x - 0.2, retourne ? 1 : -1.6, 0.5, m.y - (retourne ? 1 : -1.6), BOIS]] : []
      const c = m.x
      const l = 9.6 * ouvre
      const toile: Pixel[] = d < 900 || d > 5000 ? [] : retourne
        // Retourné comme un gant.
        ? [[c - 5.6, -4.6 + 0.4 * onde(d, 130), 2.2, 2.6, '#e5484d'], [c - 3.8, -2.6, 2.6, 2.2, '#fff6e6'], [c - 1.6, -1, 3.2, 1.9, '#e5484d'], [c + 1.2, -2.6, 2.6, 2.2, '#fff6e6'], [c + 3.4, -4.6 - 0.4 * onde(d, 130), 2.2, 2.6, '#e5484d']]
        : [[c - 6 - l / 2 + 1, -3.4, l, 1.3, '#e5484d'], [c - 6 - l, -2.2, 2 * l, 1.2, '#e5484d'], ...[-0.72, -0.1, 0.52].map((k): Pixel => [c - 6 + l * k, -2.2, l * 0.28, 1.2, '#fff6e6'])]
      const vent = d > RAFALE_MS - 300 && d < 3600 ? [0, 1, 2, 3].map((i): Pixel => [-1 + ((d / 22 + i * 9) % 27), -3 + i * 4.6, 4, 0.4, 'rgba(235,240,248,0.6)']) : []
      const goutte = (d % 600) / 600

      return [
        ...pluie, ...manche, ...toile, ...vent,
        [nx + 1, ny + 1.6, 12, 2.6, '#8d99ab'], [nx + 2.6, ny + 0.2, 4.6, 3, '#9daabb'], [nx + 6, ny - 0.8, 5, 3.6, '#9daabb'], [nx, ny + 2.4, 14, 1.4, '#7d8899'],
        ...(d > 3500 && d < 5600 ? ([[5 + a.dx, 9 + 6 * goutte, 0.8, 1.1, '#7fc4ff'], [14.4 + a.dx, 9 + 6 * ((goutte + 0.4) % 1), 0.8, 1.1, '#7fc4ff']] as Pixel[]) : []),
        ...(d > 3800 ? ([[3, 15.6, 14, 0.6, '#5aa9e6']] as Pixel[]) : []),
      ]
    },
  },

  // Elle grandit, elle fleurit, elle a faim.
  arrosoir: {
    nom: 'Jardin', signe: '🌻', famille: 'dehors', dureeMs: 6000, quand: ['repos', 'fini', 'travail'], gestes: ['commande'], efforts: ['low', 'medium'], temperaments: ['gentil', 'calme'], heures: [7, 20], ancre: [20, 16],
    allure: d =>
      d < 3100
        ? { rx: 1.3, ry: d < 1600 ? 0.8 : 0.1, droit: 0.5 + 0.2 * onde(d, 700), gauche: -0.5, sourit: d > 2100, haut: 1 + 0.02 * onde(d, 900) }
        : d < 3700
          ? { rx: 1.3, ry: -0.3, sourit: true, droit: 0.3, haut: 1 + 0.03 * bond(d, 250) }
          : d < 4900
            ? { rx: 1.3, ry: -0.2, yeux: 1.9, dx: -1, droit: 2.2, gauche: 1.6, large: 0.95 }
            : { rx: 1.1, yeux: 1.2, dx: -1, droit: -0.9, gauche: -0.9, haut: 0.95, sourit: d > 5300 },
    devant: (d, a) => {
      const m = droite(a)
      const pousse = doux(part(d, 900, 2900))
      const h = 1 + 7.2 * pousse
      const x = 23.8 + 0.25 * onde(d, 800)
      // Elle se penche, elle croque, elle mâche.
      const croque = pendant(d, 3700, 4200, 150)
      const mache = d > 4200 && d < 5100 ? bond(d, 200) : 0
      const fx = x - 2.4 - 3.4 * croque
      const fy = 15 - h - 3.6 + 1.6 * croque
      const k = 0.85 * part(d, 2500, 3000) * (1 + 0.12 * mache)

      return [
        [22, 14.9, 4.4, 1.1, '#8a5a3c'],
        ...trait(23.9, 15, fx + 2.6, 15 - h, 0.7, '#35a04a'),
        ...(pousse > 0.25 ? ([[24.1, 14.6 - h * 0.4, 2 * pousse, 0.9, '#35c46a'], [23.7 - 2 * pousse, 14.6 - h * 0.6, 2 * pousse, 0.9, '#35c46a']] as Pixel[]) : []),
        ...(k > 0 ? placer(croque > 0.1 && d < 4150 ? GUEULE : FLEUR, fx + 2.6 - 3.5 * k, fy + 3 - 3.5 * k, k) : []),
        ...(d < 4000 ? placer(ARROSOIR, m.x - 1.4, m.y - 3.4, 0.62) : []),
        ...(d > 500 && d < 2900 ? [0, 1, 2, 3].map((i): Pixel => {
          const p = ((d + i * 140) % 560) / 560

          return [m.x + 4.4 + 1.9 * p, m.y - 2.6 + (17 - m.y) * p * p, 0.5, 0.9, '#7fc4ff']
        }) : []),
        ...(d > 5100 && d < 5700 ? ([[22.4, 3.6 - 2 * part(d, 5100, 5700), 1.3, 1.1, 'rgba(235,240,248,0.7)']] as Pixel[]) : []),
      ]
    },
  },

  // Ça mord ! C'est gros ! C'est… une botte.
  peche: {
    nom: 'Pêcheur', signe: '🎣', famille: 'dehors', dureeMs: 6000, quand: ['attente', 'repos', 'travail'], gestes: ['cherche', 'commande'], efforts: ['low'], temperaments: ['calme'],
    allure: d =>
      d < 700
        ? { rx: 1.2, droit: 2.6 * pendant(d, 150, 560, 150), dx: 0.4 }
        : d < MORD_MS
          ? { rx: 1.2, ry: 0.7, yeux: d > 1400 ? 0.5 : 0.9, droit: 0.2, haut: 1 + 0.03 * onde(d, 1400), pattes: [0, 0, 0, 0.9 * bond(d, 300)] }
          : d < PRISE[0]
            ? { rx: 1.2, ry: 0.6, yeux: 1.6, droit: 1 + 0.6 * onde(d, 120), gauche: 0.6, dx: -1 + 0.5 * onde(d, 110), large: 0.96 }
            : d < PRISE[1]
              ? { ry: -1.1, rx: 0.6, sourit: true, droit: 2.4, gauche: 2.4 }
              : { haut: 0.84 + 0.14 * part(d, 4000, 4500), yeux: 0.5, rx: d > 4700 ? 0 : 0.6, droit: -0.5, gauche: -0.5, sourit: d > 5200 },
    devant: (d, a) => {
      const m = droite(a)
      const tire = pendant(d, MORD_MS, PRISE[0], 120)
      const bout = { x: m.x + 5.4, y: m.y - 6.4 + 2.4 * tire }
      const p = part(d, PRISE[0], PRISE[1])
      const eau = d < PRISE[0] + 500
      const fx = 24.2 + 0.4 * tire * onde(d, 130)
      const fy = 14 + 0.3 * onde(d, 900) + 0.9 * tire
      const q = p * p * (3 - 2 * p)
      const bx = entre(22, 7, q)
      const by = entre(13, 16 - 11 * a.haut - 4.4, q) - 34 * p * (1 - p)
      const splash = part(d, PRISE[0], PRISE[0] + 500)

      return [
        ...trait(m.x - 0.4, m.y + 0.8, bout.x, bout.y, 0.55, BOIS, -0.5 * tire - 0.15),
        ...(eau ? ([[20.8, 14.9, 7, 1.1, '#3f8fd6'], [21.6, 15, 2.4, 0.35, '#9fd0f5']] as Pixel[]) : []),
        ...(d > 500 && p <= 0 ? [...trait(bout.x, bout.y, fx, fy, 0.25, GRIS), [fx - 0.6, fy - 0.4, 1.2, 0.8, '#e5484d'] as Pixel, [fx - 0.6, fy + 0.3, 1.2, 0.5, BLANC] as Pixel] : []),
        ...(p > 0 && p < 1 ? [...trait(bout.x, bout.y, bx + 2, by, 0.25, GRIS), ...placer(BOTTE, bx, by, 0.85, Math.floor(p * 5))] : []),
        ...(p >= 1 ? placer(BOTTE, 7.2 + a.dx, 16 - 11 * a.haut - 5.4, 0.85) : []),
        ...(splash > 0 && splash < 1 ? [-1, -0.5, 0, 0.5, 1].map((s): Pixel => [24 + s * 5 * splash, 14.6 - 14 * splash * (1 - splash), 0.8, 0.9, '#9fd0f5']) : []),
        ...(d > PRISE[1] && d < 5000 ? ([[4.6 + a.dx, 6 + 8 * part(d, 4000, 4600) ** 2, 0.7, 1, '#9fd0f5'], [15 + a.dx, 6 + 8 * part(d, 4200, 4900) ** 2, 0.7, 1, '#9fd0f5']] as Pixel[]) : []),
      ]
    },
  },
} satisfies Record<string, Objet>
