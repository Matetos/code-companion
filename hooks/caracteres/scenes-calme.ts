import type { Allure, Pixel } from '../bot'
import { avance, colle, grossir, onde, pendant, suite } from './outils'
import { confettis, dePetit, mainDroite, PRES, recu, type Scene } from './scene'

const temperaments = ['calme'] as const
const OR = '#f0cf6b'

/** Un diplôme roulé, avec son ruban, tenu par le milieu. */
const rouleau = (x: number, y: number): Pixel[] => [[x - 3, y - 0.9, 6, 1.8, '#fdf3d8'], [x - 3.3, y - 1.1, 0.7, 2.2, '#e6d4a6'], [x + 2.6, y - 1.1, 0.7, 2.2, '#e6d4a6'], [x - 0.6, y - 1.1, 1.2, 2.2, '#c8283c'], [x - 0.2, y + 1, 0.9, 1.3, '#c8283c']]
/** La toque des diplômés, l'antenne au travers. Dans la grille du petit ; `y` la fait descendre. */
const toque = (a: Allure, y = 0): Pixel[] => colle(a, [[5.2, 4 + y, 9.6, 2, '#4a3f78'], [1.8, 2.6 + y, 16.4, 1.7, '#6a5ca6'], [1.8, 2.6 + y, 16.4, 0.5, '#8d80c8'], [16.6, 3.8 + y, 0.9, 3, OR], [16.1, 6.4 + y, 1.9, 1.6, OR]])
const sousLeBras = (a: Allure): Pixel[] => {
  const x = 3.2 + a.dx
  const y = 10 - a.gauche + a.dy

  return [[x - 5, y - 1.6, 10, 3.2, '#fdf3d8'], [x - 1, y - 1.9, 2, 3.8, '#c8283c']]
}

const diplome: Scene = {
  cle: 'diplome',
  temperaments,
  vient: true,
  dureeMs: 4300,
  grand: {
    allure: t => {
      const serre = pendant(t, 1950, 2950, 200)

      return { dx: suite(t, [900, 0], [1300, 2.6], [1900, 4], [3000, 4], [3600, 0]), droit: suite(t, [850, 0], [1100, 0.6], [1700, -1], [1950, -2.2], [2950, -2.2], [3300, 0]) + 0.5 * serre * onde(t, 330), rx: 1 * pendant(t, 400, 4100, 300), ry: 0.5 * pendant(t, 900, 3900, 300), haut: 1 - 0.1 * pendant(t, 3200, 3900, 250) }
    },
    devant: (t, a) => {
      const { x, y } = mainDroite(a)

      return t < 1750 ? grossir(rouleau(x + 1, y), suite(t, [850, 0], [1100, 1]), x, y) : []
    },
  },
  petit: {
    allure: t => {
      const serre = pendant(t, 1950, 2950, 200)

      return { rx: -1.2, yeux: 1.15, dx: suite(t, [1700, 0], [1950, -1.6], [2950, -1.6], [3200, 0]), gauche: suite(t, [1300, 0], [1700, 3], [1950, 2.6], [2950, 2.6], [3300, 0]) + 1.1 * serre * onde(t, 330), haut: suite(t, [3000, 1], [3200, 0.94], [3400, 1.08], [4000, 1.05], [4300, 1]), sourit: t > 3150 }
    },
    devant: (t, a, r) => [...(t >= 1750 ? sousLeDroit(t, a, recu(t, 1750, r)) : []), ...(t > 3000 ? toque(a, suite(t, [3000, -16], [3250, 0])) : [])],
    emporte: (_, a) => [...sousLeBras(a), ...toque(a)],
  },
  entre: t => confettis(PRES + 4, 7, avance(t, 3250, 4200), 10, 7),
  sons: [{ t: 1700, son: 'point' }, { t: 3250, son: 'ding' }],
}
/** Le diplôme passe de l'autre patte, le temps de la poignée de main, puis sous le bras. */
function sousLeDroit(t: number, a: Allure, s: number): Pixel[] {
  const p = suite(t, [1750, 0], [1950, 1], [3300, 1], [3600, 0])
  const de = grossir(sousLeBras(a), s, 3.2 + a.dx, 10 - a.gauche + a.dy)

  return de.map(([x, y, l, h, c]) => [x + 14 * p, y + (a.gauche - a.droit) * p, l, h, c])
}

const reverence: Scene = {
  cle: 'reverence',
  temperaments,
  dureeMs: 4200,
  grand: {
    allure: t => {
      const b = Math.max(pendant(t, 400, 1250, 260), 1.35 * pendant(t, 1800, 2850, 280), 0.4 * pendant(t, 3500, 3900, 160))

      return { haut: 1 - 0.2 * b, large: 1 + 0.05 * b, ry: 1.4 * Math.min(1, b), rx: 0.9 * pendant(t, 100, 4100, 250), gauche: -0.9 * b, droit: -0.9 * b }
    },
  },
  petit: {
    // Il s'incline toujours un peu plus bas, et manque de tomber.
    allure: t => {
      const b = Math.max(pendant(t, 950, 1700, 240), 1.9 * pendant(t, 2150, 3250, 260))

      return { haut: 1 - 0.27 * b, large: 1 + 0.08 * b, ry: 1.4 * Math.min(1, b), rx: -1.1, gauche: -0.9 * b, droit: -0.9 * b, dx: 0.4 * onde(t, 150) * pendant(t, 2500, 3150, 150), sourit: t > 3450 }
    },
  },
  vole: (t, { x: c }) => {
    const p = avance(t, 100, 4100)

    // Des pétales de cerisier, sans se presser.
    return [0, 1, 2, 3, 4, 5, 6].flatMap((i): Pixel[] => {
      const q = p * 1.5 - ((i * 3) % 7) * 0.08
      const x = c + 11 - i * 4.4 - 6 * q + 1.3 * onde(t + i * 500, 1700)

      return q <= 0 || q >= 1 ? [] : [[x, -3 + 18 * q, 1.2, 0.8, i % 2 === 0 ? '#ffb7cf' : '#ff94b8'], [x + 0.4, -3.3 + 18 * q, 0.6, 1.4, '#ffd3e0']]
    })
  },
  sons: [{ t: 400, son: 'gong' }],
}

const TIROIR = 1250
const DEDANS = 2250
const COUP = 2950
/** Un meuble à tiroirs qui sort de la barre, dans la grille du petit ; `p` est sa hauteur. */
const meuble = (p: number): Pixel[] =>
  p <= 0.02
    ? []
    : ([[-3, 24, 26, 24, '#66728a'], [-2, 23, 24, 7, '#8e9ab0'], [-2, 15, 24, 7, '#8e9ab0'], [-2, 7.2, 24, 7.2, '#2a3040'], [7, 21.4, 6, 1.6, '#4b5568'], [7, 13.4, 6, 1.6, '#4b5568'], [2, 20.6, 3.4, 2.6, '#fdf3d8'], [2, 12.6, 3.4, 2.6, '#fdf3d8']] as const).map(([x, y, l, h, c]): Pixel => [x, 16 - y * p, l, h * p, c])
const hauteurMeuble = (t: number) => suite(t, [300, 0], [850, 1.04], [1000, 1], [3450, 1], [4000, 0])
const classeur: Scene = {
  cle: 'classeur',
  temperaments,
  dureeMs: 4300,
  grand: {
    allure: t => ({ rx: 1.1 * pendant(t, 200, 4000, 250), ry: 0.6 * pendant(t, 2600, 3500, 200), droit: 0.6 * pendant(t, 200, 3900, 250) + 0.4 * onde(t, 200) * pendant(t, COUP, COUP + 500, 80), haut: 1 - 0.1 * pendant(t, 3550, 4000, 180) }),
    devant: (t, a) => {
      const { x, y } = mainDroite(a)
      const coche: Pixel[] = t > COUP ? [[x + 1.1, y - 2.2, 0.8, 0.8, '#1f9d55'], [x + 1.8, y - 1.5, 0.8, 0.8, '#1f9d55'], [x + 2.5, y - 2.4, 0.8, 1, '#1f9d55'], [x + 3.2, y - 3.3, 0.8, 1, '#1f9d55']] : []

      // Son bloc-notes, où il coche la dernière ligne.
      return grossir([[x - 0.6, y - 5, 5.4, 6.4, '#8a5232'], [x - 0.1, y - 4.4, 4.4, 5.3, '#fdf6e6'], [x + 1.2, y - 5.5, 1.8, 0.9, '#a9b5c9'], [x + 0.4, y - 3.7, 3.2, 0.4, '#9aa4b5'], [x + 0.4, y - 2.8, t > COUP ? 0.5 : 2.6, 0.4, '#9aa4b5'], ...coche], pendant(t, 250, 3900, 220), x, y)
    },
  },
  petit: {
    disparaitA: DEDANS,
    derriere: t => meuble(hauteurMeuble(t)),
    allure: t =>
      t < TIROIR
        ? { rx: -1, ry: -0.8 * pendant(t, 400, 1100, 200), yeux: 1 + 0.35 * pendant(t, 350, 1100, 200) }
        : // Un bond dans le tiroir, un petit salut, et il s'y glisse.
          { dy: -7 * Math.sin(Math.PI * avance(t, TIROIR + 100, 1650)), rx: -1, droit: 3 * pendant(t, 1600, 2050, 120) + onde(t, 240) * pendant(t, 1650, 2050, 100), sourit: t > 1600, haut: suite(t, [1950, 1], [DEDANS, 0.3]), large: suite(t, [1950, 1], [DEDANS, 0.9]) },
  },
  entre: (t, loin) => {
    const sorti = suite(t, [TIROIR, 0], [TIROIR + 200, 1], [DEDANS + 50, 1], [2600, 0])
    const p = hauteurMeuble(t)
    const y = 16 - 7.2 * p
    // La façade du tiroir du bas, plus grande quand il est ouvert vers nous.
    const facade: Pixel[] = p <= 0.02 ? [] : [[-2 - 2.4 * sorti, y + 0.2 * sorti, 24 + 4.8 * sorti, 7.2 * p, sorti > 0 ? '#a9b5c9' : '#8e9ab0'], [7, y + 1.8 * p, 6, 1.6 * p, '#4b5568'], [1 - 1.6 * sorti, y + 2 * p, 4, 2.8 * p, '#fdf3d8']]
    const visible = t >= TIROIR
    const q = avance(t, COUP - 250, COUP)
    const tampon: Pixel[] = t > COUP - 250 && t < COUP + 350 ? [[13.2, y - 9 + 9 * q * q - 5 * avance(t, COUP + 80, COUP + 350), 6.6, 5, '#8a5232'], [12, y - 4.2 + 9 * q * q - 5 * avance(t, COUP + 80, COUP + 350) - 1, 9, 2, '#c8283c']] : []
    const marque: Pixel[] = t >= COUP && p > 0.02 ? [[13, y + 0.5 * p, 8.4, 6.2 * p, '#fdf3d8'], [13.6, y + 2.8 * p, 2, 2 * p, '#149a4c'], [15.2, y + 4.3 * p, 2, 2 * p, '#149a4c'], [16.9, y + 2.5 * p, 2, 2.1 * p, '#149a4c'], [18.6, y + 0.8 * p, 2, 2.1 * p, '#149a4c']] : []

    return dePetit(loin, [...(t >= DEDANS ? meuble(p) : []), ...(visible ? facade : []), ...marque, ...tampon])
  },
  sons: [{ t: TIROIR, son: 'glisse' }, { t: 2580, son: 'clic' }, { t: COUP, son: 'tape' }],
}

const PORTES = 1950
/** La cabine qui sort de la barre, dans la grille du petit. */
const cabine = (p: number): Pixel[] => (p <= 0.02 ? [] : ([[-4, 25, 28, 25, '#4b5568'], [-1.5, 21, 23, 21, '#f7e9c4'], [-1.5, 21, 23, 1.4, '#fffbe8'], [-1.5, 6.4, 23, 1, '#c9b08a']] as const).map(([x, y, l, h, c]): Pixel => [x, 16 - y * p, l, h * p, c]))
const hauteurCabine = (t: number) => suite(t, [350, 0], [950, 1.03], [1100, 1], [2600, 1], [3500, 0])
const ascenseur: Scene = {
  cle: 'ascenseur',
  temperaments,
  dureeMs: 4100,
  grand: {
    allure: t => ({ droit: suite(t, [80, 0], [280, 1.4], [400, 1.4], [700, 0]) + 2 * pendant(t, 1250, 2000, 220), rx: 1.1 * pendant(t, 150, 3800, 250), ry: suite(t, [2600, 0], [3300, 1.1], [3600, 1.1], [4000, 0]), haut: 1 - 0.16 * pendant(t, 2700, 3600, 300), gauche: -0.8 * pendant(t, 2700, 3600, 300) }),
    devant: (t, a) => {
      const { x, y } = mainDroite(a)
      const allume = t > 330

      // Le bouton d'appel.
      return grossir([[x + 0.6, y - 2.2, 2.8, 4.4, '#566176'], [x + 1.2, y - 1.5, 1.6, 1.6, allume ? '#ffd84d' : '#2d3340'], [x + 1.2, y + 0.5, 1.6, 1, '#2d3340']], pendant(t, 60, 900, 140), x + 2, y)
    },
  },
  petit: {
    disparaitA: PORTES,
    derriere: t => cabine(hauteurCabine(t)),
    allure: t => ({ rx: suite(t, [300, 0], [500, 1], [900, 1], [1150, -0.9]), ry: -0.7 * pendant(t, 350, 1000, 150), droit: pendant(t, 1200, 1900, 150) * (2.8 + 1.1 * onde(t, 320)), haut: 1 + 0.03 * pendant(t, 1100, 1900, 200) }),
  },
  entre: (t, loin) => {
    const p = hauteurCabine(t)

    if (p <= 0.02) {
      return []
    }
    const ferme = suite(t, [1500, 0], [PORTES, 1])
    const haut = (y: number, h: number): readonly [number, number] => [16 - y * p, h * p]
    const [yp, hp] = haut(20, 20)
    const [ye, he] = haut(24, 2.4)
    const l = 11.5 * ferme
    const portes: Pixel[] = ferme > 0 ? [[-1.5, yp, l, hp, '#a9b5c9'], [21.5 - l, yp, l, hp, '#a9b5c9'], ...(ferme > 0.95 ? ([[9.8, yp, 0.5, hp, '#566176'], [3.4, yp + 2 * p, 1, hp * 0.8, '#c3cddc'], [15.6, yp + 2 * p, 1, hp * 0.8, '#c3cddc']] as Pixel[]) : [])] : []
    const fleche = t > PORTES && t % 420 < 230 ? '#ffd84d' : '#35c46a'

    return dePetit(loin, [...(t >= PORTES ? cabine(p) : []), ...portes, [-4, 16 - 25 * p, 2.7, 25 * p, '#566176'], [21.3, 16 - 25 * p, 2.7, 25 * p, '#566176'], [7, ye, 6, he, '#20242e'], [8.3, ye + 0.4 * p, 3.4, he * 0.35, fleche], [9.3, ye + 1.2 * p, 1.4, he * 0.35, fleche]])
  },
  sons: [{ t: 330, son: 'clic' }, { t: 1050, son: 'ding' }, { t: 1500, son: 'glisse' }, { t: 2600, son: 'chute' }],
}

/** Une tasse de thé vert qui fume ; elle tourne son anse vers l'extérieur. */
const tasse = (x: number, y: number, t: number, plein: number): Pixel[] => [
  [x, y, 4, 2.9, '#f4f1ea'],
  [x + 0.5, y + 2.7, 3, 0.7, '#d8d2c4'],
  [x + 0.4, y + 0.2, 3.2, 0.5, plein > 0 ? '#8fbf5a' : '#d8d2c4'],
  [x + 0.7, y + 1.4, 2.6, 0.5, '#5aa0c8'],
  ...(plein > 0
    ? [0, 1].map((i): Pixel => {
        const p = ((t + i * 700) % 1400) / 1400

        return [x + 1 + i * 1.3 + 0.5 * onde(t + i * 400, 1100), y - 0.8 - 2.8 * p, 0.7, 1, `rgba(236,240,248,${(0.75 * plein * (1 - p)).toFixed(2)})`]
      })
    : []),
]
const gorgee = (t: number) => Math.max(pendant(t, 1050, 1750, 260), pendant(t, 2350, 3000, 260))
const savoure = (t: number) => Math.max(pendant(t, 1650, 2250, 160), pendant(t, 2900, 3400, 160))
const the: Scene = {
  cle: 'the',
  temperaments,
  dureeMs: 4200,
  grand: {
    // De la patte gauche : à droite, il y a déjà le monocle.
    allure: t => ({ gauche: -0.6 * pendant(t, 250, 3900, 250) + 1.5 * gorgee(t) + 0.8 * pendant(t, 700, 1000, 120), rx: 0.9 * pendant(t, 150, 1100, 200) - 0.5 * gorgee(t), ry: 0.5 * gorgee(t), yeux: savoure(t) > 0.5 ? 0 : 1, haut: 1 + 0.05 * savoure(t) - 0.08 * pendant(t, 3550, 4000, 180) }),
    devant: (t, a) => grossir(tasse(1.6 + a.dx, 9.4 - a.gauche, t, t < 3000 ? 1 : 0), 1.1 * pendant(t, 250, 3850, 220), 4, 11),
  },
  petit: {
    // Le même thé, le petit doigt en l'air : il imite tout avec un temps de retard.
    allure: t => {
      const u = t - 130

      return { gauche: -0.6 * pendant(t, 250, 3900, 250) + 1.5 * gorgee(u) + 0.8 * pendant(u, 700, 1000, 120), rx: -1 * pendant(t, 150, 1100, 200) - 0.5 * gorgee(u), ry: 0.5 * gorgee(u), yeux: savoure(u) > 0.5 ? 0 : 1.1, haut: 1 + 0.07 * savoure(u) - 0.1 * pendant(u, 3550, 3950, 170), droit: 1.6 * gorgee(u) }
    },
    devant: (t, a) => grossir(tasse(3 + a.dx, 9.6 - a.gauche, t, t < 3000 ? 1 : 0), 1.15 * pendant(t, 300, 3850, 220), 5, 11),
  },
  sons: [{ t: 900, son: 'ding' }],
}

export const SCENES_CALME: readonly Scene[] = [diplome, reverence, classeur, ascenseur, the]
