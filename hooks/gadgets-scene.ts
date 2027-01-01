import type { Pixel } from './bot'
import { ACIER, BLANC, bond, BOIS, doux, droite, entre, etoile, etoiles, gauche, gerbe, JAUNE, marche, modele, NOIR, notes, type Objet, onde, part, pendant, placer, poussiere, rond, ROUGE, trait, VIF } from './gadgets-outils'

const TROMPETTE = modele(['.........oo', '.t.t.t..ooo', 'oooooooooOo', '.o....o.ooo', '.oooooo..oo'], { o: '#f2b632', O: '#b87a1c', t: '#fff0c2' })
const CHAUSSETTE = modele(['rrr.', 'www.', 'rrr.', 'rrrr', 'rrrr'], { r: '#e5484d', w: BLANC })
const LAPIN = modele(['b.g.b', 'p.g.p', 'bbbbb', 'bnbnb', 'bbpbb', '.bbb.'], { b: '#fff6f0', p: '#ff9db8', n: NOIR, g: '#35c46a' })
const POISSON = modele(['.bbb..b', 'bnbbbbb', 'bbbbbbb', '.bbb..b'], { b: '#4f8fe8', n: NOIR })
const MICRO = modele(['.gg.', 'gGgg', 'gggg', '.nn.', '.nn.', '.nn.', '.nn.'], { g: '#5d6878', G: BLANC, n: '#ffc93c' })

/** Le paquet s'ouvre à ce moment-là. */
const SURPRISE_MS = 1700
/** La fausse note. */
const AIGU = [2500, 3700] as const

export const SCENE = {
  guitare: {
    nom: 'Guitare', signe: '🎸', famille: 'scene', dureeMs: 6000, quand: ['fini', 'repos'],
    allure: d => ({ sourit: d % 2400 > 700, dx: 0.9 * onde(d, 1200), droit: -1.8 + 1.1 * onde(d, 200), gauche: -0.2, haut: 1 - 0.05 * bond(d, 300), pattes: [1.1 * bond(d, 600), 0, 0, 1.1 * bond(d + 300, 600)] }),
    devant: (d, a) => {
      const x = 5.6 + a.dx

      return [
        [x, 9.6, 4, 3.8, '#c0392b'],
        [x + 3.2, 10, 2.6, 3, '#c0392b'],
        [x + 1.7, 10.8, 1.3, 1.3, NOIR],
        [x + 5.6, 11, 6.4, 0.9, '#7a4a2b'],
        [x + 11.8, 10.6, 1.9, 1.7, '#4b2d1a'],
        [x + 1, 11.2 + 0.1 * onde(d, 130), 11, 0.2, '#f5e6c8'],
        ...notes(d + 700, 16, 5),
      ]
    },
  },

  // Il s'emballe, une baguette s'envole, et retombe pile sur la cymbale.
  tambour: {
    nom: 'Tambour', signe: '🥁', famille: 'scene', dureeMs: 5600, quand: ['fini', 'repos'], temperaments: ['rieur', 'violent'], ancre: [11, 16],
    allure: d => {
      const vite = d < 1800 ? 360 : 180

      return d < 3300
        ? { gauche: -0.6 + 2.4 * bond(d, vite), droit: -0.6 + 2.4 * bond(d + vite / 2, vite), sourit: d > 600 && d < 1800, yeux: d > 1800 ? 0.4 : 1, haut: 1 - 0.05 * bond(d, vite), dx: d > 1800 ? 0.5 * onde(d, 240) : 0 }
        : d < 4500
          ? { ry: -1, rx: 1, yeux: 1.5, gauche: -0.8, droit: 1.2, haut: 1 }
          : { sourit: true, gauche: 1.6, droit: 2.6, haut: 1 + 0.03 * bond(d, 260) }
    },
    devant: (d, a) => {
      const g = gauche(a)
      const m = droite(a)
      const p = part(d, 3300, 4500)
      const coup = pendant(d, 4480, 5000, 60)
      const frappe = d < 3300 ? bond(d, 360) * 0.25 : 0
      const cy = 7.4 + coup * 0.4 * onde(d, 130)
      const baguette = (x: number, y: number, sens: number): Pixel[] => trait(x, y, x + 2.6 * sens, y + 1.9, 0.5, '#f0cf9a')

      return [
        [20.6, 7.6, 0.5, 8.4, ACIER], [19.5, 15.4, 2.7, 0.6, ACIER],
        [17.6, cy, 6.4, 0.6, '#f2b632'], [20.2, cy - 0.4, 1.3, 0.5, '#b87a1c'],
        [5.6, 11.4 + frappe, 8.8, 4.2 - frappe, '#c8283c'], [5.3, 11 + frappe, 9.4, 0.9, '#fff6e6'], [5.3, 15, 9.4, 0.7, '#cfd6e4'],
        ...[6.6, 9, 11.4, 13.2].map((x): Pixel => [x, 12, 0.45, 3, '#f2b632']),
        ...baguette(g.x + 0.8, g.y, 1),
        ...(p <= 0 ? baguette(m.x - 0.8, m.y, -1) : p < 1 ? trait(entre(m.x, 21, p) - 1.3 * Math.cos(d / 70), entre(m.y, cy - 1, p) - 44 * p * (1 - p) - 1.3 * Math.sin(d / 70), entre(m.x, 21, p) + 1.3 * Math.cos(d / 70), entre(m.y, cy - 1, p) - 44 * p * (1 - p) + 1.3 * Math.sin(d / 70), 0.5, '#f0cf9a') : []),
        ...(p >= 1 ? trait(21 + 3 * part(d, 4500, 4900), entre(6.4, 15.4, part(d, 4500, 4900) ** 2), 23.6 + 3 * part(d, 4500, 4900), entre(6.4, 15.4, part(d, 4500, 4900) ** 2), 0.5, '#f0cf9a') : []),
        ...(coup > 0 ? [...etoile(18, 5.6, JAUNE, coup), ...etoile(24, 5.2, BLANC, coup), ...etoile(21, 3.6, JAUNE, 0.8 * coup)] : []),
      ]
    },
  },

  // Rien ne sort. Il souffle plus fort : une chaussette.
  trompette: {
    nom: 'Pouêt', signe: '🎺', famille: 'scene', dureeMs: 5200, quand: ['fini', 'repos'],
    allure: d => {
      const souffle = Math.max(pendant(d, 500, 1300, 250), 1.7 * pendant(d, 2100, 3000, 500))

      return d < 1500 || (d > 2000 && d < 3050)
        ? { large: 1 + 0.1 * souffle, haut: 1 - 0.03 * souffle, yeux: souffle > 0.4 ? 0.2 : 1, droit: -0.3, gauche: -0.6, rx: 1, dx: souffle > 1.2 ? 0.25 * onde(d, 130) : 0 }
        : d < 2000
          ? { rx: 1.3, ry: 0.5, yeux: 1.25, droit: -0.3, gauche: 0.6, dx: 0.5 }
          : d < 3700
            ? { yeux: 1.7, rx: 1.3, droit: -0.3, dx: -0.9 * (1 - part(d, 3050, 3500)) }
            : { sourit: true, rx: 0.9, droit: -0.3 + 0.5 * bond(d, 240), haut: 1 - 0.05 * bond(d, 240), pattes: marche(d, 480, 0.8) }
    },
    devant: (d, a) => {
      const leve = d > 3700 ? 0.5 * bond(d, 240) : 0
      const x = 13.4 + a.dx
      const y = 8 - leve
      const gonfle = pendant(d, 2100, 3100, 400)
      const p = part(d, 3000, 3800)
      const pouf = part(d, 700, 1400)

      return [
        ...placer(TROMPETTE, x, y, 0.95),
        ...(gonfle > 0 ? ([[x + 8.4, y - 0.8 * gonfle, 2.4, 4.8 + 1.6 * gonfle, '#f2b632']] as Pixel[]) : []),
        ...(pouf > 0 && pouf < 1 ? ([[24 + 2 * pouf, y + 1.4 - pouf, 1.4, 1, `rgba(235,240,248,${(0.8 * (1 - pouf)).toFixed(2)})`]] as Pixel[]) : []),
        ...(p > 0 ? placer(CHAUSSETTE, entre(22, 26, p), entre(8, 12.2, p) - 26 * p * (1 - p), 0.8, p < 1 ? Math.floor(p * 6) : 0) : []),
        ...gerbe(6, part(d, 3000, 3600), 24, 9, 3, 3, VIF, 0.8),
        ...(d > 3700 ? notes(d, 21, 5) : []),
      ]
    },
  },

  // La fièvre du mardi soir.
  disco: {
    nom: 'Disco', signe: '🪩', famille: 'scene', dureeMs: 6000, quand: ['fini', 'repos'], heures: [18, 24], ancre: [18, 16],
    allure: d => {
      const estAGauche = Math.floor(d / 480) % 2 === 0

      return d < 4300
        ? { dx: 1.2 * onde(d, 960), haut: 1 - 0.07 * bond(d, 240), gauche: estAGauche ? 3.6 : -0.8, droit: estAGauche ? -0.8 : 3.6, rx: estAGauche ? -1 : 1, sourit: true, pattes: marche(d, 480, 1.3) }
        : d < 5000
          ? { yeux: 1.8, rx: 1.3, ry: 0.8 * part(d, 4400, 4700), droit: 3.6 * (1 - part(d, 4600, 4900)), gauche: -0.8 }
          : { rx: -1.2, yeux: 1, gauche: -0.3, droit: -0.3, ry: -0.4, haut: 1 + 0.02 * onde(d, 300) }
    },
    devant: (d, a) => {
      const chute = part(d, 4300, 4650) ** 2
      const y = entre(-9, -1.4, doux(part(d, 0, 700))) + 15.4 * chute
      const boule: Pixel[] = chute >= 1 ? [] : [
        ...(chute > 0 ? [] : ([[20.3, -30, 0.3, 30 + y - 2, '#8b97a8']] as Pixel[])),
        ...rond(20.5, y, 2.7, '#b9c6d8'),
        ...[0, 1, 2, 3, 4, 5, 6].map((i): Pixel => [18.6 + ((i * 1.7 + d / 220) % 3.6), y - 1.7 + (i % 4) * 1, 0.8, 0.7, (i + Math.floor(d / 160)) % 3 === 0 ? BLANC : (VIF[i % VIF.length] ?? BLANC)]),
      ]
      // Des taches de lumière qui glissent partout.
      const taches = d > 500 && chute === 0
        ? [0, 1, 2, 3, 4, 5, 6, 7].map((i): Pixel => {
            const u = (d / 2600 + i / 8) % 1

            return [-1 + 24 * u, 3 + ((i * 5) % 12) + 1.5 * onde(d + i * 300, 1900), 1.8, 1.3, `${VIF[i % VIF.length] ?? BLANC}88`]
          })
        : []
      const lunettes: Pixel[] = d > 200 && d < 4300 ? [[4.6 + a.dx + a.rx, 7.2, 10.8, 0.6, NOIR], [5 + a.dx + a.rx, 7.2, 4, 3.2, NOIR], [11 + a.dx + a.rx, 7.2, 4, 3.2, NOIR], [5.6 + a.dx + a.rx, 7.7, 1.2, 0.5, '#e052d8'], [11.6 + a.dx + a.rx, 7.7, 1.2, 0.5, '#e052d8']] : []

      return [...taches, ...boule, ...lunettes, ...gerbe(12, part(d, 4650, 5500), 20.5, 14, 5, 4, ['#b9c6d8', BLANC, '#19c8ff', '#e052d8'], 1.1), ...(chute >= 1 ? [0, 1, 2, 3, 4].map((i): Pixel => [17.6 + i * 1.3, 15.4 - (i % 2) * 0.3, 0.9, 0.6, i % 2 === 0 ? '#b9c6d8' : BLANC]) : [])]
    },
  },

  // Une belle voix. Trop belle pour ce verre.
  micro: {
    nom: 'Karaoké', signe: '🎤', famille: 'scene', dureeMs: 5600, quand: ['fini', 'repos'], temperaments: ['rieur'], ancre: [18, 16],
    allure: d => {
      const [de, fin] = AIGU

      return d < de
        ? { sourit: d % 1200 < 700, dx: 0.8 * onde(d, 1200), droit: 0.5, gauche: 0.6 + 1.4 * onde(d, 1200), haut: 1 + 0.03 * onde(d, 600) }
        : d < fin
          ? { yeux: 0.2, droit: 0.7, gauche: 2.8 + 0.4 * onde(d, 110), haut: 1 + 0.14 * part(d, de, de + 500), large: 1 - 0.05 * part(d, de, de + 500), dx: 0.15 * onde(d, 130) }
          : d < 4400
            ? { yeux: 1.8, rx: 1.2, ry: 0.7, droit: 0.5, gauche: 0.4 }
            : { rx: -1.4, ry: -0.9, yeux: 0.9, droit: -1, gauche: -0.9, haut: 0.98 + 0.02 * onde(d, 260) }
    },
    devant: (d, a) => {
      const [de, fin] = AIGU
      const m = droite(a)
      const chante = d > de && d < fin
      const bouche = d < de ? 0.7 + 0.9 * bond(d, 300) : chante ? 2.4 : 0
      const tremble = chante ? 0.35 * onde(d, 130) * part(d, de, fin) : 0
      const fele = part(d, de + 300, fin)

      return [
        ...(bouche > 0 ? ([[9 + a.dx, 10.4 - 0.1 * bouche, 2, bouche, NOIR]] as Pixel[]) : []),
        // Il le cache dans son dos, après coup.
        ...(d < 4300 ? placer(MICRO, entre(11.4, m.x - 1, part(d, fin, 4300)) + a.dx, entre(9.3, 9.6, part(d, fin, 4300)) + a.dy, 0.95) : []),
        ...(d < de ? notes(d, 16, 3.5) : []),
        ...(chante ? [0, 1, 2].map((i): Pixel => {
          const p = ((d + i * 200) % 600) / 600

          return [13.5 + 7 * p, 10.4 - (1 + 2.2 * p), 0.5, 2 + 4.4 * p, `rgba(255,216,77,${(0.9 * (1 - p)).toFixed(2)})`]
        }) : []),
        ...(d < fin
          ? ([[20 + tremble, 10.6, 4, 3, 'rgba(170,225,255,0.75)'], [20.3 + tremble, 11.8, 3.4, 1.8, '#c8283c'], [21.7 + tremble, 13.6, 0.6, 1.8, 'rgba(170,225,255,0.9)'], [20.6 + tremble, 15.4, 2.8, 0.6, 'rgba(170,225,255,0.9)'], ...(fele > 0.3 ? trait(21.4, 10.8, 21.4 + 1.4 * fele, 10.8 + 2.6 * fele, 0.3, BLANC) : [])] as Pixel[])
          : [...gerbe(12, part(d, fin, fin + 800), 22, 12, 5, 4, ['#aae1ff', BLANC, '#c8283c'], 1), [19.6, 15.5, 5, 0.5, '#c8283c'] as Pixel, [20.6, 15.1, 0.8, 0.6, '#aae1ff'] as Pixel, [23, 15, 0.7, 0.7, '#aae1ff'] as Pixel]),
      ]
    },
  },

  // Un coup de baguette : un poisson. Encore un : un lapin. Le lapin n'est pas content.
  magie: {
    nom: 'Magie', signe: '🎩', famille: 'scene', dureeMs: 6000, quand: ['repos', 'fini', 'travail'], gestes: ['pense'], temperaments: ['rieur'], ancre: [21, 16],
    allure: d => {
      const coup = pendant(d, 500, 1200, 200) + pendant(d, 2700, 3400, 200)

      return d > 1300 && d < 2500
        ? { ry: d < 1900 ? -1 : 0.6, rx: 1.1, yeux: 1.5, droit: 1, gauche: -0.4, haut: 0.97 }
        : d > 3500 && d < 4600
          ? { rx: 1.3, ry: 0.5, sourit: true, droit: 2.6, gauche: 2.6, haut: 1 + 0.05 * bond(d, 250) }
          : d >= 4600
            ? { rx: 1.3, ry: 0.5, yeux: 1.5, droit: 0.4, gauche: 1.4, haut: 0.96 }
            : { rx: 1.2, ry: 0.5, droit: 0.6 + coup * (1 + 0.9 * onde(d, 230)), gauche: -0.5 }
    },
    devant: (d, a) => {
      const m = droite(a)
      const hx = 19
      const poisson = part(d, 1300, 2400)
      const lapin = doux(part(d, 3500, 3900)) * (1 - doux(part(d, 5250, 5600)))
      const baton = d < 1300 || (d > 2500 && d < 3500)
      const eclat = (de: number): Pixel[] => gerbe(9, part(d, de, de + 600), hx + 3.5, 9.8, 4, 4, [JAUNE, '#e052d8', BLANC], 0.9)

      return [
        ...(poisson > 0 && poisson < 1 ? placer(POISSON, entre(hx + 1, hx + 5.5, poisson), entre(9.6, 14, poisson) - 34 * poisson * (1 - poisson), 0.75, Math.floor(poisson * 7)) : []),
        ...(d >= 2400 ? placer(POISSON, hx + 5.5 + 0.1 * onde(d, 120), 13.3, 0.75, d % 500 < 250 ? 0 : 2) : []),
        // Il sort du chapeau, il regarde, il rentre.
        ...(lapin > 0 ? placer(LAPIN, hx + 1.2, 10.8 - 5.6 * lapin, 0.95).filter(([, y]) => y < 10.8) : []),
        ...(lapin > 0.9 && d > 4500 ? trait(hx + 1.6, 7.1, hx + 2.9, 7.7, 0.4, NOIR).concat(trait(hx + 5.2, 7.1, hx + 3.9, 7.7, 0.4, NOIR)) : []),
        [hx - 0.6, 10.6, 8.2, 0.9, '#24202e'], [hx + 0.6, 11.4, 5.8, 4.6, '#24202e'], [hx + 0.6, 11.8, 5.8, 1, '#8a55d6'],
        ...(baton ? [...trait(m.x + 0.4, m.y, m.x + 3, m.y - 2.2, 0.5, NOIR), [m.x + 2.7, m.y - 2.8, 0.9, 0.9, BLANC] as Pixel, ...etoile(m.x + 3.2, m.y - 2.4, JAUNE, 0.5 + 0.4 * bond(d, 160))] : []),
        ...eclat(1150), ...eclat(3350),
      ]
    },
  },

  cadeau: {
    nom: 'Cadeau', signe: '🎁', famille: 'scene', dureeMs: 4600, quand: [], ancre: [10, 16],
    allure: d => (d < SURPRISE_MS ? { ry: 1.2, yeux: 1.25, dx: 0.3 * onde(d, 300), gauche: -0.8, droit: -0.8 } : { dy: -2.6 * bond(d - SURPRISE_MS, 560), yeux: 1.5, sourit: d > SURPRISE_MS + 900, gauche: 2.6, droit: 2.6 }),
    devant: d => {
      const ouvert = d >= SURPRISE_MS
      const tremble = ouvert ? 0 : 0.3 * onde(d, 110) * (d / SURPRISE_MS)
      const p = Math.max(0, d - SURPRISE_MS) / (4600 - SURPRISE_MS)
      const x = 6.6 + tremble
      const confettis = ouvert
        ? Array.from({ length: 16 }, (_, i): Pixel => {
            const angle = -Math.PI * (0.12 + (0.76 * i) / 15)
            const loin = 6 + ((i * 5) % 7)

            return [10 + Math.cos(angle) * loin * Math.sqrt(p) * 1.5, 11 + Math.sin(angle) * loin * Math.sqrt(p) * 1.6 + 12 * p * p, 0.9 * (1 - 0.6 * p), 0.9, VIF[i % VIF.length] ?? BLANC]
          }).filter(([, y]) => y < 15)
        : []
      const couvercle = ouvert ? -9 * Math.sin(Math.min(1, p * 2) * Math.PI) : -0.2 - 0.3 * bond(d, 220)

      return [
        [x, 11.6, 6.8, 4.4, '#8a55d6'],
        [x + 2.9, 11.6, 1, 4.4, '#ffc93c'],
        [x - 0.4 + (ouvert ? 7 * Math.min(1, p * 2) : 0), 10.5 + couvercle + (ouvert ? 4.6 * Math.min(1, p * 2) : 0), 7.6, 1.2, '#a070e0'],
        ...(ouvert ? [] : ([[x + 1.7, 9.4 + couvercle, 1.5, 1.1, '#ffc93c'], [x + 3.6, 9.4 + couvercle, 1.5, 1.1, '#ffc93c']] as Pixel[])),
        ...confettis,
      ]
    },
  },
} satisfies Record<string, Objet>
