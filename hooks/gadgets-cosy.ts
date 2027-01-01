import type { Allure, Pixel } from './bot'
import { ACIER, anneau, BLANC, bond, chiffre, doux, droite, entre, etoiles, fumee, gerbe, GRIS, JAUNE, modele, NOIR, notes, type Objet, onde, part, pendant, placer, poussiere, rond, teinter, trait } from './gadgets-outils'

const MOUTON = modele(['..wwww...', '.wwwwwwnn', 'wwwwwwnbn', 'wwwwwwwnn', '.wwwwww..', '..n..n...'], { w: '#f6f3ec', n: '#8a6f62', b: NOIR })
const AS = modele(['www', 'wrw', 'www', 'wrw', 'www'], { w: '#fdf8ee', r: '#e5484d' })
const LAINE = ['#e5484d', '#fff0c2', '#35a0c4'] as const

/** L'eau devient glacée. */
const GLACE_MS = 3000
/** Il plane, il s'en rend compte, il tombe. */
const LEVITE = [900, 3900, 4150] as const
/** Le château de cartes : d'un point à un autre, et quand il la pose. Deux tentes, un plancher, une tente, et l'éternuement. */
const ETERNUE_MS = 3700
const CARTES = [
  { de: [18.6, 15.6], vers: [20.4, 11.2], a: 400 }, { de: [22.6, 15.6], vers: [20.9, 11.2], a: 750 },
  { de: [23.6, 15.6], vers: [25.4, 11.2], a: 1150 }, { de: [27.6, 15.6], vers: [25.9, 11.2], a: 1500 },
  { de: [19.8, 10.3], vers: [26.5, 10.3], a: 1950 },
  { de: [21, 9.4], vers: [22.8, 5.2], a: 2400 }, { de: [25, 9.4], vers: [23.3, 5.2], a: 2800 },
] as const

const z = (d: number, x: number, y: number): Pixel[] =>
  [0, 1].flatMap((i): Pixel[] => {
    const p = ((d + i * 700) % 1400) / 1400
    const c = 0.8 + 1.1 * p
    const a = x + 3 * p
    const b = y - 5 * p

    return p > 0.9 ? [] : [[a, b, c, 0.35, GRIS], [a + c * 0.35, b + c * 0.42, c * 0.35, 0.35, GRIS], [a, b + c * 0.84, c, 0.35, GRIS]]
  })

/** L'écharpe s'enroule : une bande de plus à chaque tour. */
const BANDES = [12.2, 10.3, 5.2, 3.6] as const
const bande = (i: number, large: number, a: Allure): Pixel[] =>
  Array.from({ length: 6 }, (_, k): Pixel => [3.4 + a.dx + k * 2.2, BANDES[i] ?? 0, Math.max(0, Math.min(2.25, large * 13.2 - k * 2.2)), 2, LAINE[(k + i) % 3] ?? BLANC])

export const COSY = {
  // Il lit, il rit, il dort dessous.
  livre: {
    nom: 'Livre', signe: '📖', famille: 'cosy', dureeMs: 6000, quand: ['travail', 'repos', 'attente'], gestes: ['cherche'], temperaments: ['calme', 'gentil'], heures: [19, 24], ancre: [10, 15],
    allure: d =>
      d < 2700
        ? { ry: 1.2, rx: 1.1 * onde(d, 900), gauche: -2, droit: -2 + 1.6 * (pendant(d, 1000, 1300, 100) + pendant(d, 2100, 2400, 100)), yeux: 0.9 }
        : d < 3700
          ? { sourit: true, haut: 1 - 0.07 * bond(d, 170), gauche: -2, droit: -2, dx: 0.3 * onde(d, 340) }
          : { ry: 1.2, yeux: d < 4300 ? 0.6 * (1 - part(d, 3700, 4300)) : 0, haut: 0.9 + 0.03 * onde(d, 1700), gauche: -1.6 - part(d, 4300, 4600), droit: -1.6 - part(d, 4300, 4600), large: 1.03 },
    devant: (d, a) => {
      // À la fin, il lui tombe sur le nez.
      const nez = doux(part(d, 4300, 4650))
      const y = entre(10.4, 6.2, nez) + 0.3 * onde(d, 1700) * nez
      const page = Math.max(part(d, 1000, 1400) < 1 ? part(d, 1000, 1400) : 0, part(d, 2100, 2500) < 1 ? part(d, 2100, 2500) : 0)
      const x = 10 + a.dx
      const vole = Math.cos(page * Math.PI)

      return [
        [x - 6.6, y - 0.4, 13.2, 5.4, '#8a3b6a'],
        ...(nez > 0.5
          ? ([[x - 0.4, y - 0.4, 0.8, 5.4, '#6a2b50'], [x + 1.6, y + 0.9, 3.4, 0.5, '#f2b632'], [x + 2.2, y + 1.9, 2.2, 0.5, '#f2b632']] as Pixel[])
          : ([[x - 6, y - 0.9, 5.8, 5, '#fdf8ee'], [x + 0.2, y - 0.9, 5.8, 5, '#fdf8ee'], [x - 0.2, y - 0.5, 0.4, 5, '#d8cdb8'], ...[0.3, 1.5, 2.7].flatMap((l, i): Pixel[] => [[x - 5.2, y + l, 4 - (i % 2), 0.4, '#a79c8c'], [x + 1, y + l, 4 - ((i + 1) % 2), 0.4, '#a79c8c']])] as Pixel[])),
        ...(page > 0 && page < 1 ? ([[vole > 0 ? x : x + 5.8 * vole, y - 0.9 - 2 * Math.sin(page * Math.PI), 5.8 * Math.abs(vole), 5, '#fffdf6']] as Pixel[]) : []),
        ...(d > 4600 ? z(d, 15, 3.5) : []),
      ]
    },
  },

  // L'écharpe avance bien. Trop bien.
  tricot: {
    nom: 'Tricot', signe: '🧶', famille: 'cosy', dureeMs: 6000, quand: ['repos', 'attente'], temperaments: ['calme', 'gentil'], heures: [18, 24],
    allure: d =>
      d < 2400
        ? { ry: 1, gauche: -1.4 + 0.6 * onde(d, 240), droit: -1.4 - 0.6 * onde(d, 240), sourit: d % 1600 > 900, haut: 1 + 0.015 * onde(d, 240) }
        : d < 4300
          ? { rx: 1.3 * onde(d, 500), dx: 0.6 * onde(d, 250), yeux: 1.3, gauche: -1.4, droit: -1.4 }
          : { yeux: d % 900 < 200 ? 0.2 : 1.5, rx: 1.1 * onde(d, 1100), gauche: -1.4, droit: -1.4, haut: 0.97 },
    devant: (d, a) => {
      const long = part(d, 300, 2400)
      const clic = 0.4 * onde(d, 240)
      const tours = part(d, 2400, 4200) * 4
      const aiguilles = d < 2400 ? [...trait(7.2, 10 + clic, 11.6, 12.8, 0.45, '#c9d2de'), ...trait(12.8, 10 - clic, 8.4, 12.8, 0.45, '#c9d2de'), [6.8, 9.5 + clic, 0.9, 0.9, '#ffc93c'] as Pixel, [12.4, 9.5 - clic, 0.9, 0.9, '#ffc93c'] as Pixel] : []
      const pelote = d < 4200 ? [...rond(21.5 - 0.3 * onde(d, 300), 14, 2 - 1.4 * part(d, 300, 4200), '#e5484d'), [20.6, 13.4, 1.6, 0.3, '#ff9da0'] as Pixel] : []

      return [
        ...pelote,
        ...(d < 2400 ? [...Array.from({ length: 5 }, (_, i): Pixel => [7.4, 12.8 + i * 0.7, 5.2, Math.max(0, Math.min(0.72, long * 3.5 - i * 0.7)), LAINE[i % 3] ?? BLANC]), ...trait(12, 13, 20, 14.6, 0.3, '#e5484d', 0.5)] : []),
        ...[0, 1, 2, 3].flatMap(i => (tours > i ? bande(i, Math.min(1, tours - i), a) : [])),
        ...(tours >= 4 ? Array.from({ length: 4 }, (_, i): Pixel => [16.6 + a.dx, 11 + i * 1.1, 2, 1.15, LAINE[i % 3] ?? BLANC]) : []),
        ...aiguilles,
      ]
    },
  },

  // Il chante sous l'eau chaude. Il y avait de l'eau chaude.
  douche: {
    nom: 'Douche', signe: '🚿', famille: 'cosy', dureeMs: 5800, quand: ['repos', 'fini'], heures: [6, 10], apresMs: 600_000, ancre: [19, 16],
    allure: d =>
      d < GLACE_MS
        ? { sourit: true, dx: 0.6 * onde(d, 900), gauche: 1.2 + onde(d, 300), droit: 1.2 - onde(d, 300), haut: 1 + 0.03 * onde(d, 450) }
        : d < 3900
          ? { dy: -3.4 * Math.sin(part(d, GLACE_MS, 3500) * Math.PI), yeux: 1.9, gauche: 3, droit: 3, haut: 1.08 }
          : { yeux: 0.9, rx: 0.2 * onde(d, 130), dx: 0.35 * onde(d, 110), gauche: -1, droit: -1, haut: 0.93 },
    devant: (d, a) => {
      const chaud = d < GLACE_MS
      const coule = d > 350 && d < 4700
      const gouttes = coule ? Array.from({ length: 12 }, (_, i): Pixel => {
        const p = ((d * 1.5 + i * 211) % 700) / 700
        const x = 4.4 + ((i * 5) % 12) + 0.2
        // Elles rebondissent sur lui.
        const fin = x > 3.6 && x < 16 ? 4.4 : 15.4

        return [x, -3 + (fin + 3) * p, 0.55, 1.5, chaud ? '#8fd4ff' : '#dff3ff']
      }) : []
      const tete = 16 - 11 * a.haut + a.dy
      const mousse: Pixel[] = chaud ? [[4.6 + a.dx, tete - 1.3, 3.6, 2, BLANC], [7.6 + a.dx, tete - 0.8, 4.8, 1.5, '#eef6fc'], [11.6 + a.dx, tete - 1.5, 3.6, 2.2, BLANC], [15 + a.dx, tete + 1.4, 1.5, 1.5, BLANC], [3.6 + a.dx, tete + 2.2, 1.4, 1.4, '#eef6fc']] : []
      const froid = part(d, 3200, 3900) * (1 - part(d, 5100, 5600))
      const glacons: Pixel[] = froid > 0.3 ? [5, 7.6, 11, 14].map((x, i): Pixel => [x + a.dx, 16 - 3.2 * a.haut, 0.8, (1.2 + (i % 2)) * froid, '#dff3ff']) : []

      return [
        ...(froid > 0.02 ? teinter(a, `rgba(90,170,255,${(0.45 * froid).toFixed(2)})`) : []),
        ...gouttes, ...mousse, ...glacons,
        [18.9, -4.6, 0.8, 20.6, ACIER], [9.4, -4.6, 10, 0.8, ACIER], [6.4, -4.2, 7.2, 1.1, '#c9d2de'], [7.6, -4.9, 4.8, 0.8, '#c9d2de'],
        [18.3, 9.4, 2, 1.4, chaud ? '#e5484d' : '#4f8fe8'],
        ...(chaud ? [...fumee(d, 3, 6), ...notes(d, 19.5, 5, 2)] : []),
        [3.4, 15.5, 13.6, 0.7, '#7fc4ff'],
      ]
    },
  },

  // Masque au concombre. Le masque est bon.
  spa: {
    nom: 'Spa', signe: '🥒', famille: 'cosy', dureeMs: 6000, quand: ['fini', 'repos'], apresMs: 300_000, temperaments: ['calme'],
    allure: d => {
      const croque = pendant(d, 3000, 3900, 100) + pendant(d, 4500, 5300, 100)

      return { yeux: d > 2400 ? 1 : 0.2, haut: 0.9 + 0.025 * onde(d, 1900) - 0.04 * croque * bond(d, 200), large: 1.05, droit: d > 2300 && d < 3100 ? 1.2 : d > 3900 && d < 4600 ? 0.8 : -0.8, gauche: -0.8, sourit: d > 5200, ry: croque > 0 ? 0.6 : 0, rx: d > 4000 && d < 4500 ? 0.8 : 0 }
    },
    devant: (d, a) => {
      const h = 16 - 11 * a.haut
      const oeil = 16 - 7.7 * a.haut
      const rondelle = (x: number, y: number, k: number): Pixel[] => (k <= 0.05 ? [] : [...rond(x, y, 1.95 * k, '#4d9e4a'), [x - 1.3 * k, y - 1.3 * k, 2.6 * k, 2.6 * k, '#c9ecae'], [x - 0.6 * k, y - 0.7 * k, 0.5 * k, 0.5 * k, '#8fca78'], [x + 0.2 * k, y + 0.2 * k, 0.5 * k, 0.5 * k, '#8fca78']])
      // La droite, puis la gauche : de l'œil à la bouche.
      const va = (de: number, x: number) => {
        const p = doux(part(d, de, de + 500))
        const mange = part(d, de + 600, de + 1400)

        return rondelle(entre(x + a.dx, 10 + a.dx, p), entre(oeil, oeil + 3.2, p), 1 - Math.floor(mange * 3.99) / 4)
      }

      return [
        [3.6 + a.dx, h - 0.9, 12.8, 2, '#fdf8ee'], [5 + a.dx, h - 2.2, 4, 1.5, '#fdf8ee'], [11.2 + a.dx, h - 2, 4, 1.4, '#fdf8ee'], [3.6 + a.dx, h + 0.7, 12.8, 0.4, '#ff9db8'],
        ...va(2500, 13), ...va(4000, 7),
        ...fumee(d, 2.6, 7, '235,240,248', 3), ...fumee(d + 500, 17.4, 7, '235,240,248', 3),
      ]
    },
  },

  // Zen. Très zen. Trop haut.
  yoga: {
    nom: 'Yoga', signe: '🧘', famille: 'cosy', dureeMs: 6000, quand: ['repos', 'attente', 'travail'], gestes: ['pense'], apresMs: 300_000, temperaments: ['calme'], ancre: [10, 16],
    allure: d => {
      const [monte, voit, tombe] = LEVITE
      const haut = doux(part(d, monte, 2400)) * 6.4 + 0.5 * onde(d, 1300) * part(d, 2000, 2500)

      return d < voit
        ? { dy: -haut, yeux: d > 3300 ? 1.2 : 0, ry: d > 3500 ? 1.2 : 0, gauche: -0.8 + 1.6 * part(d, 500, 1100), droit: -0.8 + 1.6 * part(d, 500, 1100), pattes: [1.8, 1.2, 1.2, 1.8] }
        : d < tombe
          ? { dy: -haut * (1 - part(d, voit + 50, tombe) ** 2), yeux: 1.9, ry: 1, gauche: 3, droit: 3, pattes: [bond(d, 130), bond(d + 65, 130), bond(d, 130), bond(d + 65, 130)] }
          : { haut: 0.72 + 0.28 * part(d, tombe, 4700), large: 1.14 - 0.14 * part(d, tombe, 4700), estSonne: d < 5300, gauche: -0.6, droit: -0.6, dx: 0.4 * onde(d, 700) }
    },
    devant: (d, a) => [
      [0.4, 15.4, 19.2, 0.8, '#8a55d6'], [0.4, 15.4, 1.4, 0.8, '#b48cf0'],
      ...poussiere(part(d, LEVITE[2], LEVITE[2] + 500), 10, 4, 7),
      ...(d > LEVITE[2] && d < 5300 ? etoiles(d, a) : []),
    ],
    derriere: (d, a) => {
      const aura = pendant(d, 1300, LEVITE[1], 400)

      return aura <= 0 ? [] : [
        ...rond(10, 9 + a.dy, 9.6 + 0.5 * onde(d, 1300), `rgba(255,216,77,${(0.14 * aura).toFixed(2)})`),
        ...anneau(10, 8.6 + a.dy, 11, 9.4, 0.9, JAUNE, 12, d / 9000, 1 + d / 9000).map(([x, y, l, h, c]): Pixel => [x, y, l * aura, h * aura, c]),
      ]
    },
  },

  // Un mouton, deux moutons, et le troisième qui n'avait pas envie.
  moutons: {
    nom: 'Moutons', signe: '🐑', famille: 'cosy', dureeMs: 6400, quand: ['dodo'],
    allure: d => {
      const choc = part(d, 4300, 4500)

      return { haut: 0.84 + 0.035 * onde(d, 4200) - 0.1 * pendant(d, 4300, 4700, 100), large: 1.05, yeux: choc > 0 && d < 5200 ? 0.45 : 0, ry: choc > 0 ? -1 : 0, gauche: -0.8, droit: -0.8 }
    },
    devant: (d, a) => {
      const tete = 16 - 11 * a.haut
      const saut = (i: number): Pixel[] => {
        const p = part(d, 100 + i * 1450, 1700 + i * 1450)
        const y = (q: number) => 11 - 15 * Math.sin(Math.max(0, Math.min(1, (q - 0.12) / 0.76)) * Math.PI) ** 0.8

        return p <= 0 || p >= 1 ? [] : placer(MOUTON, -11 + 40 * p, y(p) + (p < 0.12 || p > 0.88 ? 0.5 * bond(d, 120) : 0), 0.85)
      }
      const p = part(d, 3000, 4300)
      const dernier = p < 1 ? (p > 0 ? placer(MOUTON, -9 + 15.2 * p, entre(11, tete - 4.9, p) - 26 * p * (1 - p), 0.85) : []) : placer(MOUTON, 6.2 + a.dx, tete - 4.9, 0.85)
      const compte = ([1, 2, 3] as const).flatMap(n => {
        const de = [1350, 2800, 4300][n - 1] ?? 0
        const q = part(d, de, de + 1000)

        return q <= 0 || q >= 1 ? [] : chiffre(n, 19 + 2 * q, 5 - 4 * q, 0.75 * Math.min(1, 4 * q, 4 * (1 - q)), JAUNE)
      })

      return [...saut(0), ...saut(1), ...dernier, ...compte, ...(d > 5000 ? z(d, 17, 1) : [])]
    },
  },

  // La dernière carte… la toute dernière… atchoum.
  cartes: {
    nom: 'Cartes', signe: '🃏', famille: 'cosy', dureeMs: 6000, quand: ['attente', 'repos', 'travail'], gestes: ['commande', 'pense'], efforts: ['low', 'medium'], ancre: [21, 16],
    allure: d => {
      const pose = CARTES.reduce((n, c) => n + pendant(d, c.a - 260, c.a, 110), 0)

      return d < 2900
        ? { rx: 1.3, ry: d < 1600 ? 0.6 : -0.1, droit: -0.6 + 1.5 * pose + (d > 1500 ? 0.8 : 0), dx: 0.5 * pose, yeux: 1.1, gauche: -0.6 }
        : d < ETERNUE_MS
          ? { rx: 1, yeux: 1 - 0.85 * part(d, 3000, 3500), haut: 1 + 0.14 * part(d, 3000, 3650), large: 1 - 0.05 * part(d, 3000, 3650), dx: -0.9 * part(d, 3000, 3650), droit: 0.8, gauche: 0.6 }
          : d < 4100
            ? { dx: 1.4 * (1 - part(d, 3900, 4100)), yeux: 0.2, haut: 0.84, large: 1.08, gauche: -1, droit: -1 }
            : d < 5200
              ? { rx: 1.1, yeux: 1.8, droit: 0.6, gauche: 0.6, ry: 0.4 }
              : { rx: -1.3, ry: -0.6, yeux: 0.9, gauche: -0.6, droit: -0.6 }
    },
    devant: (d, a) => {
      const vole = part(d, ETERNUE_MS + 60, 4700)
      const m = droite(a)
      const enMain = d < ETERNUE_MS && !CARTES.some(c => d > c.a - 20 && d < c.a + 90)

      return [
        ...CARTES.flatMap((c, i) => {
          const pose = part(d, c.a - 20, c.a + 120)

          const [x0, y0] = c.de
          const [x1, y1] = c.vers

          return pose <= 0 ? [] : vole > 0
            ? placer(AS, entre(x0, 17.4 + i * 1.7, vole), Math.min(13.9, entre(y1, 14.6, vole * vole) - (16 + (i % 3) * 8) * vole * (1 - vole)), 0.8, vole >= 1 ? 1 : Math.floor(vole * 7) + i)
            // Une carte penchée, rouge d'un côté.
            : [...trait(x0, y0 - 1 + pose, x1, y1 - 1 + pose, 0.85, '#fdf8ee'), ...trait(entre(x0, x1, 0.3), entre(y0, y1, 0.3) - 1 + pose, entre(x0, x1, 0.7), entre(y0, y1, 0.7) - 1 + pose, 0.5, '#e5484d')]
        }),
        ...(enMain ? placer(AS, m.x + 0.6, m.y - 2.6, 0.95) : []),
        ...(d >= ETERNUE_MS && d < 4200 ? gerbe(8, part(d, ETERNUE_MS, 4200), 15, 10.5, 5, 1.6, ['#dff3ff', BLANC], 0.8) : []),
        ...(d >= ETERNUE_MS && d < 4000 ? ([[10 + a.dx, 10.6, 2.6, 2, NOIR]] as Pixel[]) : []),
        // Une carte lui retombe sur la tête.
        ...(d > 4500 ? placer(AS, 11.4 + a.dx, entre(-9, 16 - 11 * a.haut - 2.4, part(d, 4500, 5000)), 0.95, 1) : []),
      ]
    },
  },
} satisfies Record<string, Objet>
