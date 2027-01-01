import type { Pixel } from './bot'
import { BLANC, bond, borner, doux, droite, entre, fumee, gerbe, JAUNE, modele, NOIR, type Objet, onde, part, pendant, placer, teinter } from './gadgets-outils'

const PIMENT = modele(['...vv', '..vv.', '.rrr.', '.rRr.', 'rRr..', 'rr...', 'r....'], { v: '#3f9b4a', r: '#e02f2a', R: '#ff6b57' })
const CORNET = modele(['ooooo', 'oOoOo', '.ooo.', '.oOo.', '..o..'], { o: '#d99a54', O: '#b87a3d' })
const SEAU = modele(['rwrwrw', 'rwrwrw', 'rwrwrw', '.wrwr.', '.wrwr.'], { r: '#e5484d', w: '#fff6e6' })
const BOIS_POELE = '#6b4630'
const MAIS = ['#fff6e6', '#ffe9b0'] as const

/** Les trois sauts de la crêpe : début, fin, hauteur. Le dernier finit sur sa tête. */
const SAUTS = [[500, 1200, 6], [1500, 2400, 9], [2800, 4000, 16]] as const

export const MIAM = {
  biscuit: {
    nom: 'Biscuit', signe: '🍪', famille: 'miam', dureeMs: 3600, quand: ['repos', 'fini', 'attente'], heures: [15, 18],
    allure: d => (d < 2700 ? { rx: 0.9, ry: 0.6, droit: -0.6 + 0.9 * bond(d, 420), gauche: -0.6, haut: 1 - 0.05 * bond(d, 210), yeux: 1.2 } : { sourit: true, haut: 1 + 0.03 * bond(d, 300), large: 1.04 }),
    devant: (d, a) => {
      if (d > 2700) {
        return [0, 1, 2].map((i): Pixel => [11 + i * 1.6, 15.5, 0.6, 0.5, '#b87a3d'])
      }
      // Une bouchée après l'autre, et des miettes.
      const c = 4.2 * (1 - Math.floor(d / 840) / 4)
      const x = 12.6 + a.dx
      const y = 9 - a.droit * 0.5
      const p = (d % 420) / 420

      return [
        [x + 0.5, y, Math.max(0.3, c - 1), c, '#c98a4b'],
        [x, y + 0.5, c, Math.max(0.3, c - 1), '#c98a4b'],
        ...([[0.9, 0.9], [2.4, 1.3], [1.3, 2.5], [2.7, 2.8]] as const).filter(([px, py]) => px < c - 0.8 && py < c - 0.8).map(([px, py]): Pixel => [x + px, y + py, 0.7, 0.7, '#5b3420']),
        ...[0, 1].map((i): Pixel => [x + i * 1.5 - 1.2 * p, y + c + (15.4 - y - c) * p * p, 0.5, 0.5, '#b87a3d']),
      ]
    },
  },

  // Une gorgée tranquille, puis il vibre de partout.
  cafe: {
    nom: 'Café', signe: '☕', famille: 'miam', dureeMs: 4200, quand: ['travail', 'repos', 'fini'], heures: [6, 11], apresMs: 240_000, efforts: ['high', 'xhigh', 'max'],
    allure: d =>
      d < 2300
        ? { rx: 0.9, droit: -0.4 + 1.2 * Math.max(0, onde(d, 1500)), yeux: 0.6, haut: 1 + 0.02 * onde(d, 1500) }
        : { yeux: 1.7, dx: 0.35 * onde(d, 110), gauche: 1.5 * onde(d, 130), droit: -1.5 * onde(d, 130), haut: 1.05, pattes: [bond(d, 120), bond(d + 60, 120), bond(d, 120), bond(d + 60, 120)] },
    devant: (d, a) => {
      const x = 14.4 + a.dx
      const y = 8.4 - a.droit

      return [[x, y, 3.6, 3.2, BLANC], [x + 3.6, y + 0.7, 0.9, 0.5, BLANC], [x + 4.1, y + 0.7, 0.5, 1.7, BLANC], [x + 3.6, y + 1.9, 0.9, 0.5, BLANC], [x + 0.3, y + 0.2, 3, 0.6, '#6a4026'], ...fumee(d, x + 1.5, y - 0.8)]
    },
  },

  // Une, deux, et la troisième lui retombe sur la tête.
  crepe: {
    nom: 'Crêpe', signe: '🥞', famille: 'miam', dureeMs: 5400, quand: ['repos', 'fini'], heures: [15, 20],
    allure: d => {
      const lance = SAUTS.reduce((n, [de]) => n + pendant(d, de - 160, de + 160, 120), 0)
      const enLair = SAUTS.some(([de, a]) => d > de && d < a)

      return d < 4000
        ? { rx: d > 2800 ? 0.4 : 1.1, ry: enLair ? -1 : 0.3, droit: -0.7 + 2.2 * lance, haut: 1 - 0.06 * lance, yeux: d > 2800 ? 1.35 : 1, sourit: d > 1300 && d < 1500 }
        : d < 4700
          ? { haut: 0.9 + 0.1 * part(d, 4000, 4250), large: 1.05, ry: -1, yeux: 0.6, droit: -0.9, gauche: -0.6 }
          : { sourit: true, haut: 1 + 0.04 * bond(d, 260), droit: -0.9, gauche: 1.4 }
    },
    devant: (d, a) => {
      const m = droite(a)
      const poele = { x: m.x + 2.2, y: m.y + 0.2 }
      const fond: Pixel[] = [[m.x + 0.6, poele.y, 2, 0.7, BOIS_POELE], [poele.x, poele.y, 5.6, 1, '#6b7385'], [poele.x - 0.4, poele.y - 0.6, 0.6, 0.9, '#6b7385'], [poele.x + 5.4, poele.y - 0.6, 0.6, 0.9, '#6b7385']]
      const saut = SAUTS.find(([de, fin]) => d >= de && d < fin)

      if (d >= 4000) {
        // Elle lui coiffe la tête, et pend de chaque côté.
        const y = 4.3 + 0.7 * (1 - a.haut) * 11
        const g = 0.5 * onde(d, 500) * (1 - part(d, 4000, 4800))

        return [...fond, [3.6 + a.dx, y, 12.8, 1.2, '#f0bf6b'], [3.2 + a.dx, y + 0.9, 1.9, 2.6 + g, '#f0bf6b'], [14.9 + a.dx, y + 0.9, 1.9, 2 - g, '#f0bf6b'], [6 + a.dx, y + 0.2, 1.8, 0.6, '#c98a3c'], [11 + a.dx, y + 0.3, 2.4, 0.6, '#c98a3c']]
      }
      const p = saut === undefined ? 0 : (d - saut[0]) / (saut[1] - saut[0])
      const estDernier = saut?.[0] === 2800
      const tour = Math.cos(p * Math.PI * 2 * (estDernier ? 2 : 1))
      const l = 1 + 4 * Math.abs(tour)
      const h = 0.7 + 3.2 * Math.sqrt(1 - tour * tour)
      const x = estDernier ? entre(poele.x + 2.8, 10, doux(p)) : poele.x + 2.8
      const y = entre(poele.y - 0.5, estDernier ? 4.6 : poele.y - 0.5, p) - (saut?.[2] ?? 0) * 4 * p * (1 - p) * (estDernier ? 0.7 : 1)

      return [...fond, [x - l / 2, y - h * 0.35, l, h * 0.7, '#f0bf6b'], [x - l * 0.35, y - h / 2, l * 0.7, h, '#f0bf6b'], [x - l * 0.25, y - h * 0.2, l * 0.4, h * 0.4, '#c98a3c']]
    },
  },

  // Il mâche, il attend, il rougit, il crache le feu.
  piment: {
    nom: 'Piment', signe: '🌶️', famille: 'miam', dureeMs: 5200, quand: ['repos', 'travail'], gestes: ['commande'], temperaments: ['violent', 'rieur'], efforts: ['xhigh', 'max'],
    allure: d =>
      d < 800
        ? { rx: 0.9, ry: 0.5, droit: -0.8 + 0.9 * part(d, 300, 800), yeux: 1.1 }
        : d < 1400
          ? { sourit: true, haut: 1 - 0.06 * bond(d, 200) }
          : d < 2100
            ? { yeux: 1 + 0.9 * part(d, 1400, 2000), haut: 1 + 0.05 * part(d, 1500, 2100), dx: 0.25 * onde(d, 130) * part(d, 1500, 2100) }
            : d < 3800
              ? { yeux: 1.8, rx: 1.2, dx: 0.35 * onde(d, 110), gauche: 3 + onde(d, 130), droit: 3 - onde(d, 130), pattes: [bond(d, 110), bond(d + 55, 110), bond(d, 110), bond(d + 55, 110)], haut: 1.04 }
              : { yeux: 0.5, ry: 0.5, gauche: -0.8, droit: -0.8, haut: 0.92 + 0.02 * onde(d, 500) },
    devant: (d, a) => {
      const rouge = 0.55 * part(d, 1400, 2200) * (1 - part(d, 3700, 4500))
      const teint: Pixel[] = rouge < 0.03 ? [] : teinter(a, `rgba(235,20,10,${rouge.toFixed(2)})`)

      if (d < 800) {
        const m = droite(a)

        return placer(PIMENT, m.x - 3.2 - 2 * part(d, 300, 800), m.y - 3, 0.85)
      }
      if (d < 2100) {
        return [...teint, ...(d > 1700 ? fumee(d * 2, 3.4, 4.5) : []), ...(d > 1700 ? fumee(d * 2 + 400, 16, 4.5) : [])]
      }
      if (d < 3800) {
        // La flamme part de sa bouche et s'élargit.
        const f = pendant(d, 2100, 3800, 220)
        const langue = (long: number, gros: number, c: string): Pixel[] =>
          [0, 1, 2, 3, 4, 5].map((i): Pixel => {
            const h = (0.8 + i * 0.62) * gros * (0.85 + 0.3 * bond(d + i * 70, 130))

            return [12.5 + a.dx + i * 1.75 * long * f, 11 - h / 2 + 0.3 * onde(d + i * 120, 240), 1.9 * long * f, h, c]
          })

        return [...teint, [11 + a.dx, 10.2, 2, 1.6, NOIR], ...langue(1, 1.5, '#f2542d'), ...langue(0.85, 1.05, '#ff9a2e'), ...langue(0.62, 0.6, '#ffe680'), ...fumee(d * 2, 3.2, 4), ...gerbe(5, (d % 500) / 500, 22, 10, 3, 2, [JAUNE, '#ff9a2e'], 0.6)]
      }

      return [...teint, [9.3 + a.dx, 10.6, 1.4, 1.1, NOIR], ...fumee(d, 11.5 + a.dx, 9.6, '120,125,135', 4)]
    },
  },

  // Une boule tombe. Il pleure, puis se console avec l'autre.
  glace: {
    nom: 'Glace', signe: '🍦', famille: 'miam', dureeMs: 5000, quand: ['repos', 'fini'], heures: [13, 19],
    allure: d =>
      d < 1700
        ? { rx: 1, ry: 0.3, droit: -0.5, dx: 0.7 * Math.max(0, onde(d, 560)), yeux: 0.8, haut: 1 + 0.02 * onde(d, 560) }
        : d < 2200
          ? { rx: 1.3, ry: 0.2 + 1 * part(d, 1800, 2200), droit: -0.5, yeux: 1.6 }
          : d < 3600
            ? { rx: 1.2, ry: 1.3, droit: -0.7, gauche: -0.9, yeux: 0.7, haut: 0.93 }
            : { sourit: true, rx: 0.8, droit: -0.3 + 0.5 * bond(d, 300), haut: 1 + 0.04 * bond(d, 300) },
    devant: (d, a) => {
      const m = droite(a)
      const x = m.x + 0.1
      const y = m.y - 1.4
      const penche = part(d, 1300, 1800)
      const p = part(d, 1800, 2200)
      const boule = (bx: number, by: number, c: string, clair: string): Pixel[] => [[bx - 1.9, by - 1, 3.8, 2.2, c], [bx - 1.4, by - 1.6, 2.8, 2.8, c], [bx - 0.9, by - 1.1, 0.8, 0.7, clair]]
      const tache = part(d, 2200, 2350)
      const larme = (d % 700) / 700

      return [
        ...placer(CORNET, x - 1.9, y + 0.2, 0.78),
        ...boule(x, y - 0.3, '#fff0c2', BLANC),
        ...(p < 1 ? boule(x + 1.6 * penche + 1.9 * p, y - 2.9 + 0.5 * penche + (15 - y + 2.4) * p * p, '#ff8fb8', '#ffd0e0') : []),
        ...(p >= 1 ? ([[x + 3.5 - 2.7 * tache, 15.2, 5.4 * tache, 0.8, '#ff8fb8'], [x + 3.5 - 1.5 * tache, 14.7, 3 * tache, 0.6, '#ff8fb8']] as Pixel[]) : []),
        ...(d > 2500 && d < 3600 ? ([[6.2 + a.dx, 9.6 + 4 * larme, 0.8, 1.1, '#7fd4ff'], [14.6 + a.dx, 9.6 + 4 * ((larme + 0.5) % 1), 0.8, 1.1, '#7fd4ff']] as Pixel[]) : []),
      ]
    },
  },

  // Il en mange un, puis un autre, puis tout saute.
  popcorn: {
    nom: 'Popcorn', signe: '🍿', famille: 'miam', dureeMs: 5200, quand: ['attente', 'repos', 'travail'], gestes: ['commande'], efforts: ['low'], temperaments: ['rieur'], ancre: [18.5, 16],
    allure: d =>
      d < 2800
        ? { rx: 0.5, ry: -0.3 + 0.7 * bond(d, 700), droit: -0.9 + 1 * bond(d, 700), gauche: -0.8, haut: 1 - 0.04 * bond(d, 175), yeux: 1.15 }
        : d < 3400
          ? { rx: 1.2, ry: 0.9, yeux: 1.5, dx: 0.3 * onde(d, 130), droit: -0.9, gauche: -0.8 }
          : d < 4300
            ? { dy: -1.6 * Math.sin(part(d, 3400, 3800) * Math.PI), yeux: 1.7, gauche: 2.6, droit: 2.6 }
            : { sourit: true, gauche: -0.4, droit: 0.4, haut: 1 + 0.03 * bond(d, 280) },
    devant: (d, a) => {
      const tremble = d > 2800 && d < 3400 ? 0.35 * onde(d, 130) : 0
      const sx = 15.6 + tremble
      const p = (d % 700) / 700
      const boum = part(d, 3400, 4700)
      const grain = (x: number, y: number, c: number, i: number): Pixel[] => [[x - c / 2, y - c * 0.3, c, c * 0.6, MAIS[i % 2] ?? BLANC], [x - c * 0.3, y - c / 2, c * 0.6, c, MAIS[i % 2] ?? BLANC]]

      return [
        ...(d < 3400 ? [0, 1, 2, 3].flatMap(i => grain(sx + 0.9 + i * 1.3, 10.1 - (i % 2) * 0.5 - (d > 2800 ? bond(d + i * 90, 160) : 0), 1.5, i)) : []),
        ...placer(SEAU, sx, 10.4, 1.05),
        ...(d < 2800 ? grain(entre(17.5, 10 + a.dx, p), entre(9.5, 10.4, p) - 20 * p * (1 - p), 1.3, 0) : []),
        ...gerbe(18, boum, 18.5, 10, 14, 11, [...MAIS, '#ffd98a'], 1.9),
        // Il en reste un sur l'antenne.
        ...(d > 4100 ? grain(10 + a.dx, borner(-4 + part(d, 4100, 4300) * 5, -4, 1), 1.7, 1) : []),
      ]
    },
  },
} satisfies Record<string, Objet>
