import type { Pixel } from './bot'
import { anneau, BLANC, bond, borner, droite, entre, etoiles, gauche, marche, NOIR, type Objet, onde, part, pendant, poussiere, rond, trait } from './gadgets-outils'

/** Où en est le skate : il part vers la droite et revient, avec un saut au milieu. */
const glisse = (d: number) => 9 * (1 - Math.cos((borner(d, 0, 5200) / 5200) * 2 * Math.PI))
const saut = (d: number) => 4.6 * Math.sin(part(d, 2100, 3000) * Math.PI)

/** La corde : combien de tours elle a faits. Elle accélère, puis se prend dans ses pattes. */
const TRAME_MS = 3500
const tours = (d: number) => (d < 1900 ? d / 640 : 1900 / 640 + (Math.min(d, TRAME_MS) - 1900) / 400)
const sautille = (d: number) => Math.max(0, Math.cos((tours(d) - 0.5) * 2 * Math.PI)) ** 1.4

/** La hauteur de la barre au-dessus du sol : il force, elle bouge à peine ; puis il la lève, puis elle tombe. */
const barre = (d: number) => 0.9 * pendant(d, 900, 1900, 300) + 9.6 * part(d, 2200, 2700) ** 2 * (1 - part(d, 3600, 3800) ** 2)
/** Le yo-yo : deux allers-retours, le tour du monde, et il le reçoit sur la tête. */
const TOUR_DU_MONDE = [2100, 3300] as const

const CORDE = ['#ffc93c', '#e5484d'] as const

export const SPORT = {
  balle: {
    nom: 'Ballon', signe: '⚽', famille: 'sport', dureeMs: 5600, quand: ['repos', 'attente'],
    allure: d => ({ ry: -0.8 + 0.8 * (1 - bond(d, 700)), rx: 0.6 * onde(d, 1400), dy: -1.2 * (1 - bond(d, 700)), haut: 1 - 0.1 * Math.max(0, 1 - 4 * bond(d, 700)), gauche: 1 + onde(d, 700), droit: 1 - onde(d, 700) }),
    devant: d => {
      // Il jongle de la tête, et finit par la laisser filer.
      const fuite = Math.max(0, d - 4900) / 700
      const x = 8 + 2.4 * onde(d, 1400) + 16 * fuite
      const y = fuite > 0 ? -3 + 15 * fuite : -3.4 - 5 * bond(d, 700)

      return [[x + 0.7, y, 2.6, 4, BLANC], [x, y + 0.7, 4, 2.6, BLANC], [x + 1.4, y + 1.4, 1.2, 1.2, NOIR], [x + (bond(d, 300) > 0.5 ? 0.1 : 2.9), y + 0.9, 0.9, 0.8, NOIR], [x + 1.6, y + 3.2, 0.9, 0.7, NOIR]]
    },
  },

  skate: {
    nom: 'Skate', signe: '🛹', famille: 'sport', dureeMs: 5200, quand: ['repos', 'fini'], ancre: [10, 16],
    allure: d => ({ dx: glisse(d), dy: -1.4 - saut(d), rx: d < 2600 ? 1.2 : -1.2, sourit: saut(d) > 1, gauche: 1.6 + onde(d, 500), droit: 1.6 - onde(d, 500), haut: 0.94 + 0.02 * saut(d) }),
    devant: (d, a) => {
      const x = 2.6 + a.dx
      const h = saut(d)
      const y = 14.6 - h
      const vole = h > 0.4 ? 0.5 * onde(d, 260) : 0
      const vitesse = Math.abs(Math.sin((d / 5200) * 2 * Math.PI))
      const sens = d < 2600 ? -1 : 1

      return [
        [x, y + vole, 15, 0.7, '#35c48a'],
        [x - 0.7, y - 0.4 + vole, 1, 0.6, '#35c48a'],
        [x + 14.7, y - 0.4 - vole, 1, 0.6, '#35c48a'],
        [x + 2, y + 0.7 + vole, 1.3, 0.7, '#f2f2f6'],
        [x + 11.7, y + 0.7 - vole, 1.3, 0.7, '#f2f2f6'],
        ...(vitesse > 0.5 ? [8, 10, 12].map((ly, i): Pixel => [sens < 0 ? x - 3 - i : x + 16 + i, ly - h, 2.4, 0.35, 'rgba(235,240,248,0.5)']) : []),
      ]
    },
  },

  // Il tremble, il tremble, il y arrive… et tout retombe.
  haltere: {
    nom: 'Muscu', signe: '🏋️', famille: 'sport', dureeMs: 5400, quand: ['repos', 'travail'], gestes: ['commande'], efforts: ['high', 'xhigh', 'max'], temperaments: ['violent'], ancre: [10, 16],
    allure: d => {
      const bras = -3.4 + barre(d)

      return d < 2200
        ? { gauche: bras, droit: bras, haut: 0.88 - 0.05 * pendant(d, 900, 1900, 300), large: 1.06, yeux: d > 900 && d < 1900 ? 0.2 : 1, dx: d > 900 && d < 1900 ? 0.3 * onde(d, 130) : 0, ry: 1 }
        : d < 3600
          ? { gauche: Math.min(4.4, bras), droit: Math.min(4.4, bras), sourit: d > 2750, dx: 0.35 * onde(d, 130), haut: 1.05, pattes: [0, 0.5 * bond(d, 120), 0.5 * bond(d + 60, 120), 0] }
          : { yeux: 1.7, dy: -4 * Math.sin(part(d, 3800, 4250) * Math.PI), gauche: d < 3800 ? 4 : 1.5 * (1 - part(d, 4300, 4700)), droit: d < 3800 ? 4 : 1.5 * (1 - part(d, 4300, 4700)), ry: 0.9, rx: d > 4400 ? 1.1 * onde(d, 900) : 0, haut: 1 - 0.1 * pendant(d, 4200, 4450, 90) }
    },
    devant: (d, a) => {
      const y = 13 - barre(d)
      const plie = barre(d) > 2 ? 0.5 : 0
      const poids = (x: number, sens: number): Pixel[] => [[x, y - 2.6, 1.5, 5.6, '#4b5462'], [x + sens * 1.3, y - 1.9, 1.2, 4.2, '#6a7486'], [x + 0.3, y - 2.1, 0.5, 4.6, '#7d8798']]
      const gouttes = d > 900 && d < 3600 ? [0, 1, 2].map((i): Pixel => {
        const p = ((d + i * 260) % 780) / 780

        return [i % 2 === 0 ? 2.6 - 2 * p + a.dx : 16.6 + 2 * p + a.dx, 5 - 2 * p + 7 * p * p, 0.7, 1.1 * (1 - 0.5 * p), '#7fd4ff']
      }) : []

      return [[3, y + plie, 14, 0.7, '#c9d2de'], [1, y + plie * 0.5, 2, 0.7, '#c9d2de'], [17, y + plie * 0.5, 2, 0.7, '#c9d2de'], ...poids(0.2, -1), ...poids(18.3, 1), ...gouttes, ...poussiere(part(d, 3800, 4400), 2, 3), ...poussiere(part(d, 3800, 4400), 18, 3)]
    },
  },

  // De plus en plus vite, jusqu'au nœud.
  corde: {
    nom: 'Corde', signe: '🪢', famille: 'sport', dureeMs: 5200, quand: ['repos', 'attente'], ancre: [10, 9],
    allure: d =>
      d < TRAME_MS
        ? { dy: -3.4 * sautille(d), haut: 1 - 0.07 * (1 - sautille(d)) + 0.05 * sautille(d), gauche: -0.2 + 0.5 * Math.cos(tours(d) * 2 * Math.PI), droit: -0.2 + 0.5 * Math.cos(tours(d) * 2 * Math.PI), sourit: d > 700 && d < 1900, yeux: d > 1900 ? 1.4 : 1 }
        : { yeux: d < 4300 ? 1.6 : 0.6, gauche: -1, droit: -1, dx: 1.1 * onde(d - TRAME_MS, 420) * (1 - part(d, TRAME_MS, 4400)), rx: d > 4300 ? 1.2 : 0, large: 0.95 },
    devant: (d, a) => (d < TRAME_MS ? (Math.sin(tours(d) * 2 * Math.PI) >= 0 ? corde(d, a) : []) : ligote(d, a.dx)),
    derriere: (d, a) => (d < TRAME_MS && Math.sin(tours(d) * 2 * Math.PI) < 0 ? corde(d, a) : []),
  },

  // Il perd le rythme ; le cerceau monte, et finit sur l'antenne.
  cerceau: {
    nom: 'Cerceau', signe: '⭕', famille: 'sport', dureeMs: 5400, quand: ['repos', 'fini'], ancre: [10, 12],
    allure: d => {
      const fort = d < 2000 ? 1 : d < 3000 ? 1.5 : 1

      return d < 3700
        ? { dx: 1.5 * fort * onde(d, d < 2000 ? 620 : 420), gauche: 2.4, droit: 2.4, sourit: d < 2000, yeux: d > 2000 ? 1.5 : 1, ry: d > 2000 && d < 3000 ? 1.1 : 0, pattes: marche(d, 620, 0.5) }
        : { ry: -1.1, yeux: 1.3, sourit: d > 4500, gauche: -0.4, droit: -0.4 + 2 * part(d, 4300, 4700), dx: 0.3 * onde(d, 420) }
    },
    devant: (d, a) => cerceau(d, a.dx, true),
    derriere: (d, a) => cerceau(d, a.dx, false),
  },

  // Deux allers-retours, le tour du monde, et paf, sur la tête.
  yoyo: {
    nom: 'Yo-yo', signe: '🪀', famille: 'sport', dureeMs: 5000, quand: ['attente', 'repos', 'travail'], gestes: ['pense', 'commande'], efforts: ['low', 'medium'],
    allure: d => {
      const [de, a] = TOUR_DU_MONDE

      return d < de
        ? { rx: 1.2, ry: 0.2 + 0.9 * bond(d, 700), droit: 0.6 + 0.9 * (1 - bond(d, 700)) }
        : d < a
          ? { rx: 1.2 * Math.cos(part(d, de, a) * 2 * Math.PI), ry: 0.9 * Math.cos(part(d, de, a) * 2 * Math.PI), droit: 1.6, sourit: true, haut: 1.03 }
          : d < a + 300
            ? { yeux: 1.6, ry: -1, droit: 2.2 }
            : { estSonne: d < 4500, haut: 0.86 + 0.14 * part(d, a + 300, a + 700), large: 1.05, droit: -0.6, gauche: -0.6, dx: 0.4 * onde(d, 700) }
    },
    devant: (d, a) => {
      const m = droite(a)
      const [de, fin] = TOUR_DU_MONDE
      const yoyo = (x: number, y: number): Pixel[] => [...rond(x, y, 1.9, '#8a55d6'), [x - 0.5, y - 0.5, 1, 1, '#ffc93c']]

      if (d < de) {
        const y = m.y + 0.8 + (14 - m.y - 0.8) * bond(d, 700)

        return [...trait(m.x + 0.7, m.y, m.x + 0.7, y, 0.3, BLANC), ...yoyo(m.x + 0.7, y)]
      }
      if (d < fin) {
        const angle = Math.PI / 2 - part(d, de, fin) * 4 * Math.PI
        const r = 5.4 * pendant(d, de - 200, fin + 200, 260)
        const x = m.x + 0.6 + r * 0.95 * Math.cos(angle)
        const y = m.y - 0.6 + r * Math.sin(angle)

        return [...trait(m.x, m.y, x, y, 0.3, BLANC), ...yoyo(x, y)]
      }
      const p = part(d, fin, fin + 300)
      const tete = 3.6 + (1 - a.haut) * 11

      return d < fin + 300
        ? [...trait(m.x, m.y, entre(m.x, 12, p), entre(m.y + 5, tete, p) - 20 * p * (1 - p), 0.3, BLANC), ...yoyo(entre(m.x, 12, p), entre(m.y + 5, tete, p) - 20 * p * (1 - p))]
        : [[4 + a.dx, 7 + (1 - a.haut) * 9, 12, 0.35, BLANC], [4 + a.dx, 10.4, 12, 0.35, BLANC], ...trait(m.x, m.y, 15.6 + a.dx, 10.5, 0.3, BLANC), ...yoyo(12.5 + a.dx, tete), ...(d < 4500 ? etoiles(d, a) : [])]
    },
  },
} satisfies Record<string, Objet>

function corde(d: number, a: Parameters<Objet['devant']>[1]): Pixel[] {
  const g = gauche(a)
  const m = droite(a)
  // Elle passe sous ses pattes, puis au-dessus de sa tête.
  const milieu = 7 - 9.4 * Math.cos(tours(d) * 2 * Math.PI)

  return Array.from({ length: 17 }, (_, i): Pixel => {
    const u = i / 16
    const forme = Math.sin(u * Math.PI) ** 0.55
    const y = entre(entre(g.y, m.y, u), milieu, forme)

    return [entre(g.x - 0.6, m.x + 0.6, u) - 0.45, Math.min(15.5, y), 0.95, 0.6, CORDE[i % 2] ?? BLANC]
  })
}

/** Ficelé comme un rôti. */
const ligote = (d: number, dx: number): Pixel[] => {
  const p = part(d, TRAME_MS, TRAME_MS + 350)

  return [7.1, 9.6, 12.2].flatMap((y, i): Pixel[] =>
    p * 3 < i ? [] : Array.from({ length: 11 }, (_, k): Pixel => [3.4 + dx + k * 1.2, y + 0.45 * Math.sin(k * 0.6 + i), 1.2, 0.8, CORDE[(k + i) % 2] ?? BLANC]),
  ).concat([[15.6 + dx, 12.6, 0.7, 2.6, '#ffc93c'], [16.4 + dx, 12.4, 0.7, 1.8, '#e5484d']])
}

/** La moitié de devant ou de derrière d'un cerceau qui tourne. */
function cerceau(d: number, dx: number, estDevant: boolean): Pixel[] {
  const monte = part(d, 3000, 3700)
  const y = monte > 0 ? entre(13.4, 1.9, monte) : 10.4 + 3 * part(d, 2000, 2900) + 0.5 * onde(d, 310)
  const tourne = (d / (monte >= 1 ? 300 : 420)) * 2 * Math.PI
  const rx = entre(8.6, 4.4, part(d, 3300, 3800))
  const ry = entre(1.9, 1, part(d, 3300, 3800))

  return anneau(10 + dx * (monte >= 1 ? 1 : 0.2) + 1.1 * Math.cos(tourne), y + 0.35 * Math.sin(tourne), rx, ry, 1, '#e052d8', 14, estDevant ? 0 : 0.5, estDevant ? 0.5 : 1).map(([x, py, l, h, c], i): Pixel => [x, py, l, h, (i + Math.floor(d / 90)) % 4 === 0 ? '#ffd0fa' : c])
}
