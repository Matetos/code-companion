// Il n'a rien à faire, et il le fait bien.
import type { Variante } from '../attitudes'
import type { Pixel } from '../bot'
import { ACIER, arc, BLANC, BOIS, bond, borner, coeur, dessin, etoile, FONTE, GRIS, main, marche, monte, NOIR, onde, OR, pendant, pioche, placer, rond, ROSE, ROUGE, surLui, trait, VERT, VIF } from './outils'

const CHAT = dessin(['g...g...', 'ggggg...', 'gkgkg...', 'gggggggg', '.ggggggg', '.g.g.g.g'], { g: '#6b7482', k: '#d9f27a' })
const BONSAI = dessin(['...vvv..', '.vvvvvv.', 'vvv.vvvv', '..b..vv.', '..bb.b..', '...bbb..', 'nnnnnnnn', '.nnnnnn.'], { v: '#3f9b5c', b: BOIS, n: '#4f6fa8' })

const ETOILES = [[-0.4, -3.4], [3.6, -7.2], [8.2, -4.6], [12.8, -8.4], [16.6, -4.2], [20.6, -7.4], [23.4, -2.6]] as const
const CIEL_MS = 13_000

/** Le chemin du papillon : il arrive, tourne, se pose sur sa main, et repart. */
const PAPILLON_MS = 13_000
const papillon = (c: number) => {
  const pose = { x: 17, y: 5.4 }
  const libre = 1 - monte(c, 4300, 5000) + monte(c, 8600, 9400)
  const arrive = 1 - monte(c, 0, 4600)
  const part = monte(c, 8600, 12_400)

  return { x: pose.x + 9 * arrive - 19.5 * part + libre * 2.4 * onde(c, 1700), y: pose.y - 9 * arrive - 15 * part + libre * 1.6 * onde(c, 1100), libre }
}

/** La plante : elle pousse, elle fleurit, elle perd ses pétales. */
const PLANTE_MS = 15_000
const pousse = (c: number) => monte(c, 1200, 8200) * (1 - monte(c, 13_700, 14_800))

/** L'haltère : il tire, il tremble, il la tient, il la lâche. */
const haltere = (c: number) => 0.55 * monte(c, 1100, 1900) + 0.45 * monte(c, 2700, 3200) - monte(c, 4640, 4900)

export const REPOS: readonly Variante[] = [
  {
    // Ses étirements : en haut, à gauche, à droite, et en bas.
    cle: 'repos-etirements',
    pose: 'repos',
    boucleMs: 9600,
    allure: (_, d) => {
      const c = d % 9600
      const [haut, gauche, droite, bas] = [pendant(c, 400, 2400, 500), pendant(c, 2800, 4400, 450), pendant(c, 4700, 6300, 450), pendant(c, 6700, 8600, 450)]

      return {
        haut: 1 + 0.2 * haut - 0.28 * bas + 0.05 * (gauche + droite),
        large: 1 - 0.08 * haut + 0.12 * bas,
        dx: -1.9 * gauche + 1.9 * droite,
        rx: -1 * gauche + droite,
        ry: 0.8 * bas - 0.5 * haut,
        yeux: haut > 0.4 ? 0.2 : 1,
        gauche: 3.4 * haut - 1 * gauche + 4.6 * droite - 2.6 * bas,
        droit: 3.4 * haut + 4.6 * gauche - 1 * droite - 2.6 * bas,
        pattes: [0, 0, 1.1 * gauche, 1.1 * gauche].map((v, i) => v + (i < 2 ? 1.1 * droite : 0)) as [number, number, number, number],
      }
    },
    devant: (_, d, a) => {
      const c = d % 9600
      const crac = pendant(c, 1250, 1800, 250) + pendant(c, 3450, 4000, 250) + pendant(c, 5350, 5900, 250) + pendant(c, 7550, 8100, 250)

      return crac <= 0 ? [] : [...etoile(1.6 + a.dx, 5.2, 1.8 * crac, OR), ...etoile(18.8 + a.dx, 5.2, 1.8 * crac, OR)]
    },
  },
  {
    // Il arrose, ça pousse, ça fleurit, et il vient sentir.
    cle: 'repos-plante',
    pose: 'repos',
    boucleMs: PLANTE_MS,
    allure: (t, d) => {
      const c = d % PLANTE_MS
      const arrose = pendant(c, 600, 7600, 500)
      const sent = pendant(c, 9200, 12_600, 600)

      return { rx: 1.2, ry: 0.5 - 0.7 * pousse(c), droit: 1.1 * arrose + 0.15 * onde(t, 700) * arrose - 0.4 * sent, dx: 1.4 * sent, yeux: sent > 0.6 ? 0.1 : 1, sourit: c > 7800 && sent < 0.5, haut: 1 + 0.03 * sent * onde(d, 1700) }
    },
    devant: (t, d, a) => {
      const c = d % PLANTE_MS
      const arrose = pendant(c, 600, 7600, 500)
      const p = pousse(c)
      const fleur = monte(c, 7200, 8600) * (1 - monte(c, 13_200, 14_000))
      const haut = 13.2 - 6.4 * p
      const m = main(a, 'droit')
      const x = 21.8 + 0.25 * onde(t, 2400) * p

      return [
        [21.5, haut, 0.7, 13.4 - haut, '#3f9b5c'],
        ...[0.35, 0.7].flatMap((q, i): Pixel[] => (p > q ? [[i === 0 ? 19.9 : 22.1, 13.2 - 6.4 * q, 1.8 * (p - q + 0.3), 0.8, VERT]] : [])),
        ...(fleur > 0 ? [...rond(x - 2 * fleur, haut - 2 * fleur, 4 * fleur, ROSE), ...rond(x - 0.8 * fleur, haut - 0.8 * fleur, 1.6 * fleur, OR)] : []),
        [19.9, 13.2, 4, 0.9, '#c9673f'],
        [20.3, 14.1, 3.2, 1.9, '#b0562f'],
        ...(arrose > 0.05
          ? ([[m.x + 0.2, m.y - 1.9, 2.4, 2.3, '#4f8fe8'], [m.x - 0.6, m.y - 1.5, 0.6, 1.7, '#3a72c4'], [m.x + 2.4, m.y - 1.3, 1.5, 0.6, '#4f8fe8'], [m.x + 3.7, m.y - 1.8, 0.7, 1.5, '#3a72c4']] as Pixel[])
          : []),
        ...(arrose > 0.9
          ? [0, 1].map((i): Pixel => {
              const q = ((t + i * 450) % 900) / 900

              return [m.x + 4 + 0.9 * q, m.y - 0.6 + (13 - m.y) * q * q, 0.5, 0.9, '#7fd4ff']
            })
          : []),
      ]
    },
  },
  {
    // Un papillon passe, se pose sur sa main, et repart.
    cle: 'repos-papillon',
    pose: 'repos',
    boucleMs: PAPILLON_MS,
    allure: (t, d) => {
      const c = d % PAPILLON_MS
      const v = papillon(c)
      const pose = pendant(c, 4300, 8900, 500)

      return { rx: borner((v.x - 10) * 0.16, -1.5, 1.5), ry: borner((v.y - 8) * 0.12, -1.1, 0.8), droit: 2.9 * pendant(c, 3600, 9000, 700), gauche: -0.3, yeux: 1.1, sourit: pose > 0.8 && c > 5400 && c < 8000, haut: 1 + 0.012 * onde(t, 2600) * (1 - pose), pattes: [0, 0, 0, 0] }
    },
    devant: (t, d) => {
      const c = d % PAPILLON_MS
      const { x, y, libre } = papillon(c)
      // De loin, il est tout petit.
      const k = monte(c, 0, 900) * (1 - monte(c, 11_000, 12_200))
      const aile = k * (0.35 + 0.65 * bond(t, libre > 0.3 ? 560 : 1300))

      return k <= 0
        ? []
        : [[x - 0.2, y - k, 0.45 * k, 2.3 * k, NOIR], [x - 0.2 - 1.9 * aile, y - 1.5 * k, 1.9 * aile, 1.6 * k, '#b06bf0'], [x + 0.25 * k, y - 1.5 * k, 1.9 * aile, 1.6 * k, '#b06bf0'], [x - 0.2 - 1.4 * aile, y + 0.1 * k, 1.4 * aile, 1.1 * k, '#ff9ad5'], [x + 0.25 * k, y + 0.1 * k, 1.4 * aile, 1.1 * k, '#ff9ad5']]
    },
  },
  {
    // Il compte les étoiles ; la dernière file, et il faut tout recommencer.
    cle: 'repos-etoiles',
    pose: 'repos',
    boucleMs: CIEL_MS,
    allure: (_, d) => {
      const c = d % CIEL_MS
      const i = Math.min(6, Math.floor(Math.max(0, c - 600) / 1250))
      const [x, y] = ETOILES[i] ?? ETOILES[6]
      const compte = pendant(c, 400, 9800)
      const droite = x > 9

      return { rx: 1.5 * borner((x - 10) / 9, -1, 1) * compte, ry: -0.9 * compte + 0.02 * y, droit: compte * (droite ? 3 + 1.1 * bond(c - 600, 1250) : 0), gauche: compte * (droite ? 0 : 3 + 1.1 * bond(c - 600, 1250)), yeux: 1 + 0.4 * pendant(c, 9800, 11_400), haut: 1 + 0.03 * compte - 0.08 * pendant(c, 11_500, 12_700) }
    },
    devant: (t, d) => {
      const c = d % CIEL_MS
      const file = (c - 9900) / 1100
      const fin = 1 - monte(c, 11_600, 12_600)

      return [
        ...ETOILES.flatMap(([x, y], i) => {
          const compte = monte(c, 600 + i * 1250, 900 + i * 1250)
          const eclat = pendant(c, 600 + i * 1250, 1500 + i * 1250, 250)

          return i === 6 && file > 0 ? [] : etoile(x, y, 1 + 0.6 * compte * fin + 1.3 * eclat + 0.15 * onde(t + i * 410, 1500), compte * fin > 0.5 ? '#ffe066' : '#9fb0cc')
        }),
        ...(file > 0 && file < 1 ? [...trait(23.4 - 20 * file, -2.6 - 6 * file, 23.4 - 20 * file + 5 * (1 - file), -2.6 - 6 * file + 1.5 * (1 - file), 0.5, 'rgba(255,240,170,0.7)'), ...etoile(23.4 - 20 * file, -2.6 - 6 * file, 2.4, '#ffe066')] : []),
      ]
    },
  },
  {
    // Le yoga : sur une patte, sur l'autre, puis il s'élève… et ouvre un œil.
    cle: 'repos-yoga',
    pose: 'repos',
    boucleMs: 13_000,
    allure: (t, d) => {
      const c = d % 13_000
      const [gauche, droite, vole] = [pendant(c, 700, 3900, 600), pendant(c, 4500, 7600, 600), monte(c, 8400, 9800) * (1 - monte(c, 11_300, 11_600))]
      const tremble = 0.25 * onde(t, 720) * (gauche + droite)
      const bras = Math.max(gauche, droite)

      return {
        yeux: c > 11_000 && c < 12_400 ? 1.3 : 0.1,
        haut: 1 + 0.05 * bras - 0.14 * pendant(c, 11_540, 12_100, 260),
        dx: tremble + 0.5 * gauche - 0.5 * droite,
        dy: -4.6 * vole + 0.3 * onde(t, 1900) * vole,
        gauche: 4.8 * bras - 1.1 * vole,
        droit: 4.8 * bras - 1.1 * vole,
        pattes: [2.4 * gauche + 1.9 * vole, 2.4 * gauche + 1.9 * vole, 2.4 * droite + 1.9 * vole, 2.4 * droite + 1.9 * vole],
      }
    },
    derriere: (_, d) => {
      const c = d % 13_000
      const vole = monte(c, 8400, 9800) * (1 - monte(c, 11_300, 11_600))

      return [[0.4, 15.4, 19.2, 0.6, '#8a55d6'], [5 + 1.5 * vole, 15.4, 10 - 3 * vole, 0.4, `rgba(0,0,0,${(0.35 * vole).toFixed(2)})`]]
    },
    devant: (_, d) => {
      const c = d % 13_000
      const vole = pendant(c, 9000, 11_200, 500)

      return [0, 1, 2].map((i): Pixel => [3 + i * 6, 14.2 - 1.6 * (((c + i * 300) % 900) / 900), 1.6 * vole, 0.4 * vole, 'rgba(180,220,255,0.7)'])
    },
  },
  {
    // Il tire son antenne comme un élastique, et la lâche.
    cle: 'repos-antenne',
    pose: 'repos',
    boucleMs: 4800,
    allure: (_, d) => {
      const c = d % 4800
      const lache = c - 1950
      // Lâchée, elle se balance de moins en moins ; ses yeux la suivent.
      const balance = lache < 0 ? monte(c, 900, 1900) : Math.exp(-lache / 800) * Math.cos(lache / 110)

      return { antenne: 2.9 * balance, rx: 0.9 * (lache < 0 ? monte(c, 0, 300) : balance), ry: -1 * monte(c, 0, 300) * (1 - monte(c, 2900, 3300)), droit: 3.6 * pendant(c, 250, 2250, 350), gauche: -0.3, yeux: 1 + 0.3 * Math.max(0, balance), dx: 0.5 * balance, sourit: c > 2500 && c < 4400 }
    },
    devant: (_, d, a, peau) => {
      const c = d % 4800
      const tend = monte(c, 450, 800) * (1 - monte(c, 1930, 2200))
      const m = main(a, 'droit')
      const bout = { x: 11.4 + (a.antenne ?? 0) + a.dx, y: 2.1 }

      return tend < 0.05 ? [] : [...trait(m.x, m.y - 0.5, m.x + (bout.x + 1 - m.x) * tend, m.y + (bout.y - m.y) * tend, 1.6, peau)]
    },
  },
  {
    // Le cerf-volant ; une rafale, et c'est lui qui s'envole.
    cle: 'repos-cerf-volant',
    pose: 'repos',
    boucleMs: 10_000,
    allure: (t, d) => {
      const c = d % 10_000
      const rafale = pendant(c, 5600, 8000, 600)

      return { rx: 1.2, ry: -1, droit: 2.6 + 0.5 * onde(t, 1100) + 1.2 * rafale, gauche: 0.3 + 1.6 * rafale * onde(c, 640), dx: 0.6 * onde(t, 2200) + 1.6 * rafale, dy: -3.4 * rafale, yeux: 1 + 0.4 * rafale, pattes: marche(c, 840, 1.5 * rafale), sourit: c > 8400 }
    },
    devant: (t, d, a) => {
      const c = d % 10_000
      const rafale = pendant(c, 5600, 8000, 600)
      const m = main(a, 'droit')
      const x = 21.4 + 1.1 * onde(t, 2900) + 1.4 * rafale
      const y = -8.4 + 0.9 * onde(t, 1700) - 2.6 * rafale

      return [
        ...trait(m.x, m.y - 0.6, x, y + 2.6, 0.25, GRIS),
        ...[0, 1, 2, 3].map((i): Pixel => [x - 0.5 + 0.8 * onde(t + i * 260, 900), y + 3 + i * 1.3, 1.1, 0.6, pioche(VIF, i + 1, OR)]),
        [x - 0.9, y - 2.6, 1.8, 5.2, ROUGE],
        [x - 1.7, y - 1.7, 3.4, 3.2, ROUGE],
        [x - 2.5, y - 0.9, 5, 1.6, OR],
        [x - 0.2, y - 2.6, 0.4, 5.2, BLANC],
      ]
    },
  },
  {
    // Le calme taille son bonsaï, une feuille à la fois.
    cle: 'calme-bonsai',
    pose: 'repos',
    temperaments: ['calme'],
    poids: 2,
    boucleMs: 6000,
    allure: (_, d) => {
      const c = d % 6000
      const coupe = pendant(c, 1700, 2900)
      const recule = pendant(c, 3600, 5600, 500)

      return { rx: 1.3, ry: -0.1, yeux: 0.65 + 0.2 * coupe, droit: 1.3 + 0.8 * coupe - 1.9 * recule, dx: 0.9 * coupe - 0.9 * recule, gauche: -0.7, haut: 1 - 0.05 * bond(Math.max(0, c - 4200), 700) * recule }
    },
    devant: (_, d, a) => {
      const c = d % 6000
      const m = main(a, 'droit')
      const ferme = c > 1800 && c < 2900 && (c - 1800) % 540 < 270
      const chute = borner((c - 2300) / 1700, 0, 1)
      const range = pendant(c, 3600, 5600, 400)

      return [
        ...placer(BONSAI, 19.2, 6.2, 0.82),
        [18.2, 12.8, 8.6, 0.7, BOIS],
        [19.4, 13.5, 0.7, 2.5, '#6e4630'],
        [24.9, 13.5, 0.7, 2.5, '#6e4630'],
        ...(range > 0.9 ? [] : ([[m.x + 0.5, m.y - 1.2 - (ferme ? 0 : 0.5), 2, 0.45, GRIS], [m.x + 0.5, m.y - 0.7 + (ferme ? 0 : 0.5), 2, 0.45, GRIS], [m.x - 0.3, m.y - 1.3, 0.9, 1.3, ROUGE]] as Pixel[])),
        ...(chute > 0 && chute < 1 ? [[19 + 0.9 * onde(c, 800), 7.4 + 8 * chute, 0.9, 0.6, '#3f9b5c'] as Pixel] : []),
      ]
    },
  },
  {
    // Le rieur fait la roue, aller et retour.
    cle: 'rieur-roue',
    pose: 'repos',
    temperaments: ['rieur'],
    poids: 2,
    boucleMs: 6400,
    allure: (_, d) => {
      const c = d % 6400
      const va = borner((c - 700) / 1100, 0, 1)
      const vient = borner((c - 3500) / 1100, 0, 1)
      const p = va < 1 ? va : vient
      const roule = (va > 0 && va < 1) || (vient > 0 && vient < 1)

      return { tour: 4 * va - 4 * vient, dx: 5.4 * (va - vient), dy: -2.2 * arc(p) * (roule ? 1 : 0), gauche: roule ? 1.6 : 2.6 * pendant(c, 1900, 3200), droit: roule ? 1.6 : 2.6 * pendant(c, 4700, 6000), sourit: !roule && c > 1800, haut: 1 - 0.14 * (pendant(c, 260, 780, 250) + pendant(c, 1760, 2300, 250) + pendant(c, 3060, 3580, 250) + pendant(c, 4560, 5100, 250)) }
    },
    devant: (_, d, a) => {
      const c = d % 6400
      const p = c < 3300 ? (c - 1800) / 600 : (c - 4600) / 600

      return p > 0 && p < 1 ? [-1, 1].map((sens): Pixel => [10 + a.dx + sens * (6 + 3 * p) - 0.8, 14.8 - p, 1.6 * (1 - p), 1.2 * (1 - p), GRIS]) : []
    },
  },
  {
    // Le gentil a un chat sur sa droite, et le chat ronronne.
    cle: 'gentil-chat',
    pose: 'repos',
    temperaments: ['gentil'],
    poids: 2,
    allure: t => ({ rx: 1.2, ry: 0.7, sourit: t % 6200 > 1800, droit: -1.7 + 0.3 * onde(t, 1500), dx: 0.9 + 0.3 * onde(t, 1500), gauche: -0.5, haut: 0.96 + 0.012 * onde(t, 2600) }),
    devant: (t, _, a, peau) => {
      const ronron = 0.08 * onde(t, 800)
      const queue = 0.9 * onde(t, 1900)
      const m = main(a, 'droit')

      return [
        ...placer(CHAT, 18.9, 10.6 + ronron, 0.9),
        ...trait(25.6, 13.6, 26 + queue, 9.6, 0.9, '#6b7482'),
        ...(t % 3700 > 2500 ? ([[19.7, 12.5, 2.9, 0.9, '#6b7482'], [19.8, 12.9, 0.9, 0.35, NOIR], [21.6, 12.9, 0.9, 0.35, NOIR]] as Pixel[]) : []),
        ...trait(m.x, m.y - 0.3, 21.2 + 1.3 * onde(t, 1500), 10.2, 1.7, peau),
        ...[0, 1].flatMap((i): Pixel[] => {
          const p = ((t + i * 1500) % 3000) / 3000

          return p > 0.92 ? [] : coeur(22.4 + 1.2 * onde(t + i * 800, 2100), 8 - 8 * p, 1.9 * Math.min(1, p * 5, (0.95 - p) * 6), '#ff7a9c')
        }),
      ]
    },
  },
  {
    // Le violent soulève une haltère beaucoup trop lourde.
    cle: 'violent-haltere',
    pose: 'repos',
    temperaments: ['violent'],
    poids: 2,
    boucleMs: 6400,
    allure: (_, d) => {
      const c = d % 6400
      const h = haltere(c)
      const force = pendant(c, 900, 4700)
      const choc = pendant(c, 4800, 5400, 250)

      return { haut: 1 - 0.2 * pendant(c, 500, 2800, 400) + 0.08 * pendant(c, 3000, 4700) - 0.05 * choc, large: 1 + 0.08 * force, gauche: -3.6 * monte(c, 200, 700) * (1 - monte(c, 5300, 5900)) + 8.6 * h, droit: -3.6 * monte(c, 200, 700) * (1 - monte(c, 5300, 5900)) + 8.6 * h, dx: 0.25 * force * onde(c, 600), dy: -1.2 * arc((c - 4900) / 520), yeux: force > 0.5 ? 0.55 : 1, sourit: c > 3400 && c < 4600 }
    },
    devant: (_, d, a) => {
      const c = d % 6400
      const y = Math.min(13.4, main(a, 'droit').y) + -0.8 * arc((c - 4900) / 520)
      const plie = 0.5 * pendant(c, 1100, 4700)

      return [
        [1.4, y - 0.35, 17.2, 0.75, GRIS],
        ...[-1, 1].flatMap((sens): Pixel[] => {
          const x = sens < 0 ? 1.4 : 18.6

          return [[x - 0.7, y - 2.6 + plie, 1.4, 5.2, FONTE], [x + sens * 1.3 - 0.6, y - 2 + plie, 1.2, 4, ACIER]]
        }),
        ...(c > 4880 && c < 5400 ? [-1, 1].map((sens): Pixel => [10 + sens * (9.6 + (c - 4880) / 260) - 0.7, 15, 1.4, 0.9, 'rgba(207,214,228,0.8)']) : []),
        ...(c > 1300 && c < 4600 ? surLui(a, [[3, 4.6 - ((c % 600) / 600) * 2, 0.7, 1, '#7fd4ff'], [16.4, 5.6 - (((c + 300) % 600) / 600) * 2, 0.7, 1, '#7fd4ff']]) : []),
      ]
    },
  },
]
