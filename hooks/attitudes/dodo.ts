// Il dort. Partout, et dans toutes les positions.
import type { Variante } from '../attitudes'
import type { Pixel } from '../bot'
import { ACIER, arc, BLANC, BOIS, bond, borner, dessin, etoile, fumee, gerbe, GRIS, main, monte, NOIR, onde, OR, ORANGE, pendant, pioche, placer, rond, ROSE, ROUGE, SOMBRE, surLui, trait, VERT } from './outils'

/** Des Z qui montent, depuis ce point. */
const ronfle = (t: number, x: number, y: number): Pixel[] =>
  [0, 1, 2].flatMap((i): Pixel[] => {
    const p = ((t + i * 1500) % 4500) / 4500
    const c = 0.8 + 1.1 * p
    const zx = x + 3 * p + 0.5 * onde(t + i * 700, 2200)
    const zy = y - 6 * p
    const teinte = `rgba(207,214,228,${(Math.min(1, p * 6) * Math.min(1, (1 - p) * 5)).toFixed(2)})`

    return [[zx, zy, c, 0.35, teinte], [zx + c * 0.35, zy + c * 0.42, c * 0.35, 0.35, teinte], [zx, zy + c * 0.84, c, 0.35, teinte]]
  })

const souffle = (t: number) => onde(t, 4400)
const ENDORMI = { yeux: 0, gauche: -0.8, droit: -0.8 }

/** Ses rêves, l'un après l'autre. */
const REVES = [
  dessin(['...o...', '...r...', '.ppppp.', '.wpwpw.', 'bbbbbbb', 'bcccccb', 'bbbbbbb'], { o: ORANGE, r: BLANC, p: ROSE, w: BLANC, b: '#b9814e', c: '#f4d9a8' }),
  dessin(['..yyy..', '.yyyyy.', 'aayyyaa', '.yaaay.', '..yyy..'], { y: '#f0a85a', a: '#8ac6ff' }),
  dessin(['.o.o.o.', '.ooooo.', '..yyy..', '.yykyoo', 'y.yyy..', 'yyyyyy.', '.yyyy..'], { o: OR, y: '#ffe066', k: NOIR }),
  dessin(['...b...', '.ccccc.', '.ckckc.', 'ccccccc', '.ccccc.', '..o.o..', '...y...'], { b: VERT, c: '#d97757', k: NOIR, o: ORANGE, y: OR }),
] as const
const REVE_MS = 4200

const OURSON = dessin(['bb..bb', 'bbbbbb', 'bkbbkb', 'bbwwbb', '.bbbb.', 'bbwwbb', 'bbwwbb', '.b..b.'], { b: '#a8733f', k: NOIR, w: '#e8cda0' })
const REVEIL = dessin(['oo...oo', 'oorrroo', '.rwwwr.', 'rwwkwwr', 'rwwkkwr', 'rwwwwwr', '.rwwwr.', '..rrr..', '.r...r.'], { r: ROUGE, o: OR, w: '#fffdf5', k: NOIR })

export const DODO: readonly Variante[] = [
  {
    // Un bonnet de nuit qui pend, et une bulle au bout du nez.
    cle: 'dodo-bonnet',
    pose: 'dodo',
    allure: t => ({ haut: 0.8 + 0.04 * onde(t, 4600), large: 1.08, yeux: 0, gauche: -0.9, droit: -0.9, dx: 0.3 * onde(t, 9200) }),
    devant: (t, _, a) => {
      const c = 1.3 + 0.9 * onde(t, 2300)

      return [[4.4 + a.dx, 5.6, 11, 1.6, '#4f8fe8'], [3 + a.dx, 6.4, 2, 2.6, '#4f8fe8'], [2.6 + a.dx, 8.8, 1.8, 1.5, BLANC], [10.6 + a.dx, 10.4 - c / 2, c, c, 'rgba(160,220,255,0.6)'], ...ronfle(t, 15.5, 4.5)]
    },
  },
  {
    // Le hamac se balance doucement.
    cle: 'dodo-hamac',
    pose: 'dodo',
    allure: t => ({ ...ENDORMI, haut: 0.86 + 0.02 * souffle(t), dx: 1.1 * onde(t, 5200), dy: -3.2 - 0.3 * Math.abs(onde(t, 5200)), gauche: 0.6, droit: -2.2, pattes: [2, 2, 2, 0.6] }),
    derriere: () => [[-1.2, 3, 1.1, 13, BOIS], [21.6, 3, 1.1, 13, BOIS], [-1.4, 15.3, 1.9, 0.7, '#6e4630'], [21, 15.3, 2.3, 0.7, '#6e4630']],
    devant: (t, _, a) => {
      const x = a.dx

      return [
        ...trait(-0.5, 5.2, 2.6 + x, 9.2, 0.4, GRIS),
        ...trait(22, 5.2, 17.6 + x, 9.2, 0.4, GRIS),
        ...[0, 1, 2, 3, 4, 5].map((i): Pixel => [2 + i * 2.68 + x, 9 + 1.9 * arc((i + 0.5) / 6) + a.dy * 0.1, 2.7, 3.1 - 0.4 * arc((i + 0.5) / 6), i % 2 === 0 ? '#e4572e' : '#fff3e0']),
        ...ronfle(t, 15.5 + x, 2),
      ]
    },
  },
  {
    // Au lit, sous une couverture en morceaux ; un pied dépasse.
    cle: 'dodo-couverture',
    pose: 'dodo',
    allure: t => ({ ...ENDORMI, haut: 0.86, large: 1.02, dy: -1.6, ry: -0.9, pattes: [3, 3, 3, 3] }),
    derriere: () => [[-1, 5.8, 1.3, 10.2, BOIS], [-1, 12.6, 23, 2, '#e9e4da'], [1.6, 6.6, 16.8, 4.6, '#dfe8f5'], [1, 7.4, 18, 3, '#dfe8f5']],
    devant: t => {
      const h = 0.45 * souffle(t)
      const teintes = ['#4f7fc4', '#f0e2c0', '#d9826b']

      return [
        [-1, 14.2, 23, 1, BOIS],
        [-0.6, 15.2, 1.1, 0.8, '#6e4630'],
        [20.6, 15.2, 1.1, 0.8, '#6e4630'],
        ...[0, 1, 2, 3, 4].flatMap(i => [0, 1].map((r): Pixel => [2.2 + i * 3.4, 10.6 - h * (1 - 0.3 * Math.abs(i - 2)) + r * 2, 3.4, 2 + (r === 1 ? h * (1 - 0.3 * Math.abs(i - 2)) : 0), pioche(teintes, i + r * 2, ROUGE)])),
        [2.2, 10.2 - h * 0.4, 17, 0.8, '#fff8ea'],
        ...[0, 1].map((i): Pixel => [19.4 + i * 1.1, 12.4 - 0.4 * bond(t + i * 200, 2600) * (t % 7800 > 5200 ? 1 : 0), 0.9, 1.6, '#e48b6c']),
        ...ronfle(t, 15.5, 4.4),
      ]
    },
  },
  {
    // Debout contre son oreiller : il glisse, il glisse… et se redresse.
    cle: 'dodo-oreiller',
    pose: 'dodo',
    boucleMs: 9000,
    allure: (t, d) => {
      const c = d % 9000
      const glisse = monte(c, 600, 7000) * (1 - monte(c, 7100, 7600))

      return { ...ENDORMI, dx: 1.4 + 0.3 * glisse, haut: 1 - 0.24 * glisse + 0.015 * souffle(t) + 0.07 * pendant(c, 7200, 8200, 450), large: 1 + 0.07 * glisse, yeux: c > 7200 && c < 8200 ? 0.5 : 0, droit: 0.6, gauche: -0.8 }
    },
    derriere: () => [
      ...([[16.2, 3.6], [22.6, 3.6], [16.2, 14.2], [22.6, 14.2]] as const).map(([x, y]): Pixel => [x, y, 1.8, 1.8, '#b9cdec']),
      [17, 4.6, 6.6, 10.6, '#dfe8f5'],
      [16.4, 6, 7.8, 7.8, '#dfe8f5'],
      [17, 13.6, 6.6, 1, '#b9cdec'],
      ...rond(19.4, 9, 1.8, '#9dbcec'),
    ],
    devant: (t, _, a) => ronfle(t, 13, 16 + (5 - 16) * a.haut - 2),
  },
  {
    // La bulle grossit à chaque ronflement, jusqu'à ce qu'elle éclate.
    cle: 'dodo-bulle',
    pose: 'dodo',
    boucleMs: 11_000,
    allure: (_, d) => {
      const c = d % 11_000
      const reveil = pendant(c, 8430, 10_400, 420)

      return { ...ENDORMI, haut: 0.85 + 0.035 * onde(c, 2100) * (1 - reveil) + 0.16 * pendant(c, 8400, 9500, 420), yeux: 1.35 * reveil, rx: 1.3 * reveil * onde(c - 8800, 1400), gauche: -0.8 + 2.4 * pendant(c, 8400, 9500, 420), droit: -0.8 + 2.4 * pendant(c, 8400, 9500, 420) }
    },
    devant: (_, d, a) => {
      const c = d % 11_000
      const r = (0.6 + 6 * (Math.min(c, 8430) / 8430)) * (0.72 + 0.28 * onde(c, 2100))
      const x = 11 + a.dx
      const y = 10.6
      const eclate = (c - 8430) / 800

      return c < 8430
        ? [...rond(x, y - r * 0.6, r, 'rgba(160,220,255,0.55)'), [x + r * 0.22, y - r * 0.38, r * 0.2, r * 0.2, BLANC]]
        : eclate < 1
          ? [0, 1, 2, 3, 4, 5].map((i): Pixel => [x + 2.4 + Math.cos(i * 1.05) * (2 + 3 * eclate), y - 1 + Math.sin(i * 1.05) * (2 + 3 * eclate), 0.8 * (1 - eclate), 0.8 * (1 - eclate), '#bfe6ff'])
          : []
    },
  },
  {
    // Ce dont il rêve : un gâteau, une planète, un canard couronné, et lui qui vole.
    cle: 'dodo-reve',
    pose: 'dodo',
    boucleMs: REVE_MS * 4,
    allure: t => ({ ...ENDORMI, haut: 0.84 + 0.03 * souffle(t), large: 1.05, rx: 0.3 * onde(t, 2100) }),
    devant: (t, d) => {
      const c = d % REVE_MS
      const reve = REVES[Math.floor(d / REVE_MS) % 4] ?? REVES[0]
      const p = pendant(c, 120, REVE_MS - 120, 380)
      const y = -9.2 + 0.25 * onde(t, 2600)
      const nuage = 'rgba(236,242,252,0.94)'

      return [
        ...[[15, 4.2, 1], [16.4, 2.1, 1.5]].flatMap(([x, ny, r], i) => rond(x ?? 0, (ny ?? 0) + 0.2 * onde(t + i * 500, 1900), r ?? 1, nuage)),
        [12.6, y, 10, 10, nuage],
        [11, y + 1.6, 13.4, 6.8, nuage],
        [14.4, y - 1, 6, 1.1, nuage],
        ...placer(reve, 17.7 - 3.4 * p, y + 4.9 - 3.4 * p + 0.3 * onde(t, 1300), 0.98 * p),
      ]
    },
  },
  {
    // Pendu par les pieds, comme une chauve-souris.
    cle: 'dodo-perchoir',
    pose: 'dodo',
    allure: t => ({ yeux: 0, tour: 2, antenne: 0.5 * onde(t, 3800), dx: 0.5 * onde(t, 3800), haut: 1 + 0.02 * souffle(t), dy: -0.4, gauche: -0.6, droit: -0.6 }),
    derriere: () => [[-0.9, 0.4, 1, 15.6, BOIS], [20.2, 0.4, 1, 15.6, BOIS]],
    devant: t => [[-1.3, 0, 23, 1.2, '#a8733f'], [-1.3, 0, 23, 0.35, '#c48d55'], ...ronfle(t, 17.4, 9)],
  },
  {
    // Le calme dort comme il fait tout : bien rangé. Un masque, des chaussons parallèles, une bougie.
    cle: 'calme-masque',
    pose: 'dodo',
    temperaments: ['calme'],
    poids: 2,
    allure: t => ({ ...ENDORMI, haut: 0.95 + 0.015 * souffle(t), gauche: -1.4, droit: -1.4 }),
    devant: (t, _, a) => [
      ...surLui(a, [[3.9, 7.7, 12.2, 0.6, '#3a2a66'], [5.2, 6.9, 4.2, 2.6, '#6a4bb0'], [10.6, 6.9, 4.2, 2.6, '#6a4bb0'], [9, 7.3, 2, 1.3, '#6a4bb0'], [6.4, 8.2, 1.8, 0.4, '#d9ccf5'], [11.8, 8.2, 1.8, 0.4, '#d9ccf5']]),
      [18.4, 15, 1.1, 1, '#4f8fe8'],
      [19.9, 15, 1.1, 1, '#4f8fe8'],
      [22, 12.6, 1, 2.8, '#fff8ea'],
      [21.4, 15.3, 2.2, 0.7, OR],
      [22.15 + 0.1 * onde(t, 1500), 11.4 - 0.3 * bond(t, 1100), 0.7, 1.2 + 0.3 * bond(t, 1100), ORANGE],
      ...rond(20.8, 10.3, 3.4, 'rgba(255,200,100,0.16)'),
      ...ronfle(t, 15.2, 3.4),
    ],
  },
  {
    // Le rieur dort les yeux grands ouverts : ils sont dessinés sur ses lunettes.
    cle: 'rieur-faux-yeux',
    pose: 'dodo',
    temperaments: ['rieur'],
    poids: 2,
    allure: t => ({ ...ENDORMI, haut: 0.9 + 0.035 * onde(t, 3000), dx: 0.5 * onde(t, 6000) }),
    devant: (t, _, a) => [
      ...surLui(a, [[3.9, 8, 12.2, 0.6, SOMBRE], ...rond(4.7, 6.2, 4.2, SOMBRE), ...rond(11.1, 6.2, 4.2, SOMBRE), ...rond(5.1, 6.6, 3.4, BLANC), ...rond(11.5, 6.6, 3.4, BLANC), [6 + 0.8 * onde(t, 2900), 7.6 + 0.6 * onde(t, 2100), 1.5, 1.5, NOIR], [12.5 - 0.8 * onde(t, 2300), 7.6 - 0.6 * onde(t, 3100), 1.5, 1.5, NOIR]]),
      ...ronfle(t, 15.6, 4),
    ],
  },
  {
    // Le gentil serre son ourson, qui dort aussi.
    cle: 'gentil-ourson',
    pose: 'dodo',
    temperaments: ['gentil'],
    poids: 2,
    allure: t => ({ ...ENDORMI, haut: 0.86 + 0.03 * souffle(t), large: 1.03, droit: -1.3, gauche: -1.2, dx: 0.3 * onde(t, 8800) }),
    devant: (t, _, a, peau) => {
      const y = 9.2 - 0.25 * souffle(t)
      const m = main(a, 'droit')

      return [...placer(OURSON, 16.4 + a.dx, y, 0.86), [17 + a.dx, y + 2, 4, 0.9, '#a8733f'], [17.2 + a.dx, y + 2.3, 0.9, 0.3, NOIR], [19.6 + a.dx, y + 2.3, 0.9, 0.3, NOIR], [m.x - 1, m.y + 0.3, 4.4, 1.7, peau], ...ronfle(t, 15, 4.2), ...ronfle(t + 900, 21.4, 7.6).slice(0, 3)]
    },
  },
  {
    // Le violent règle le compte du réveil, sans se réveiller.
    cle: 'violent-reveil',
    pose: 'dodo',
    temperaments: ['violent'],
    poids: 2,
    boucleMs: 9000,
    allure: (t, d) => {
      const c = d % 9000
      const leve = pendant(c, 4300, 5500, 300)
      const frappe = pendant(c, 5300, 6500, 400)

      return { ...ENDORMI, haut: 0.85 + 0.03 * souffle(t) * (1 - leve), dx: 0.9 * frappe, droit: -0.8 + 5.4 * leve - 1.2 * frappe }
    },
    devant: (t, d, a) => {
      const c = d % 9000
      const arrive = monte(c, 200, 900)
      const sonne = pendant(c, 2600, 5450, 300)
      const plat = c > 5480 ? 1 : 0
      const range = monte(c, 7700, 8500)
      const m = main(a, 'droit')
      const arme = pendant(c, 3900, 6700, 300)
      const leve = pendant(c, 4300, 5500, 300)
      const tete = { x: m.x + 3.6 - 2.4 * leve, y: m.y + 2.6 - 6 * leve }
      const x = 19.4 + 5 * (1 - arrive) + 0.5 * sonne * onde(c, 820)

      return [
        ...(plat === 1
          ? ([[18.8 + 5 * range, 15, 5.8 * (1 - range), 1, ROUGE], [20 + 5 * range, 14.8, 3 * (1 - range), 0.5, '#fffdf5']] as Pixel[])
          : placer(REVEIL, x, 9.3 - 0.5 * sonne * bond(c, 820), 0.74)),
        ...(sonne > 0.5 && plat === 0 ? [-1, 1].map((sens): Pixel => [21.7 + sens * 3.4 - 0.5, 8.6 - (c % 820 < 410 ? 0 : 0.6), 1, 0.5, OR]) : []),
        ...(arme > 0.05 ? [...trait(m.x, m.y, m.x + (tete.x - m.x) * arme, m.y + (tete.y - m.y) * arme, 0.7, BOIS), [tete.x - 1.8 * arme, tete.y - 1.1 * arme, 3.6 * arme, 2.3 * arme, ACIER] as Pixel] : []),
        ...gerbe((c - 5480) / 900, 21.6, 14.4, 7, 6, [OR, GRIS, ROUGE], 0.9),
        ...(c > 5480 && c < 5980 ? etoile(21.6, 13.6, 4, '#ffe680') : []),
        ...(c < 2600 || c > 6400 ? ronfle(t, 14.5, 4.2) : []),
        ...(borner(c, 6400, 7400) === c ? [[21, 13.4 - (c - 6400) / 400, 1.2, 1, fumee(1 - (c - 6400) / 1000)] as Pixel] : []),
      ]
    },
  },
]
