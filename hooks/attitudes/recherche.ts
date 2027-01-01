// Au travail, pour tout le monde : chercher et réfléchir.
import type { Variante } from '../attitudes'
import type { Pixel } from '../bot'
import { arc, BLANC, BOIS, bond, borner, dessin, etoile, fenetre, fumee, gerbe, GRIS, main, marche, monte, NOIR, onde, OR, ORANGE, pendant, pioche, placer, rond, ROUGE, surLui, trait, VERT, VIF, voile } from './outils'

/** Ce qu'on trouve au fond d'une malle. */
const FOUILLIS = [
  dessin(['..yy..', '.yykoo', 'y.yy..', 'yyyyy.', '.yyy..'], { y: OR, k: NOIR, o: ORANGE }),
  dessin(['rrr.', 'www.', 'rrr.', 'wwww', 'rrrr'], { r: ROUGE, w: BLANC }),
  dessin(['b..bbb.', 'bbbbbkb', 'bbbbbbb', 'b..bbb.'], { b: '#5aa9e6', k: NOIR }),
  dessin(['w...w', 'wwwww', 'wwwww', 'w...w'], { w: '#f4f1ea' }),
  dessin(['vvvv', 'vwwv', 'vvvv', 'vvvv', 'wwww'], { v: '#8a55d6', w: BLANC }),
] as const

const DETERRES = [
  dessin(['o.o.o', 'ooooo', 'orobo'], { o: OR, r: ROUGE, b: '#19c8ff' }),
  dessin(['bbb...', 'bbb...', 'bbbbb.', 'nnnnnn'], { b: BOIS, n: NOIR }),
  dessin(['..yy..', '.yykoo', 'y.yy..', 'yyyyy.', '.yyy..'], { y: OR, k: NOIR, o: ORANGE }),
] as const

/** La craie suit ce qu'elle trace. */
const TRACES = [
  { a: 300, b: 900, x: 18.6, y: 2, l: 0.4, h: 6.6 },
  { a: 900, b: 1500, x: 18.6, y: 8.4, l: 7, h: 0.4 },
  { a: 1900, b: 2200, x: 19.4, y: 7, l: 1.3, h: 0.5 },
  { a: 2200, b: 2500, x: 20.6, y: 5.6, l: 1.3, h: 0.5 },
  { a: 2500, b: 2800, x: 21.8, y: 6.3, l: 1.3, h: 0.5 },
  { a: 2800, b: 3100, x: 23, y: 4, l: 1.3, h: 0.5 },
  { a: 3100, b: 3400, x: 24.2, y: 2.4, l: 1.3, h: 0.5 },
  { a: 4200, b: 4700, x: 19.8, y: 2.2, l: 2.2, h: 0.4 },
  { a: 4700, b: 5200, x: 19.8, y: 3.3, l: 1.5, h: 0.4 },
] as const
const craie = (c: number) => {
  const trace = TRACES.find(s => c < s.b) ?? TRACES[8]
  const p = borner((c - trace.a) / (trace.b - trace.a), 0, 1)

  return trace.h > 1 ? { x: trace.x, y: trace.y + trace.h * p } : { x: trace.x + trace.l * p, y: trace.y }
}

/** Le château de cartes : où va chaque paire, et à quel moment. */
const CARTES = [[18, 16], [20.2, 16], [22.4, 16], [19.1, 13.3], [21.3, 13.3], [20.2, 10.6]] as const

export const RECHERCHE: readonly Variante[] = [
  {
    // Il fouille une malle, et tout ce qui ne sert pas vole.
    cle: 'cherche-malle',
    pose: 'travail',
    geste: 'cherche',
    allure: t => ({ ry: 1.2, rx: 0.8 * onde(t, 1440), haut: 0.95 - 0.07 * bond(t, 720), dy: -1, dx: 0.5 * onde(t, 1440), gauche: -2 + 3.4 * bond(t, 720), droit: -2 + 3.4 * bond(t + 360, 720) }),
    devant: t => [
      ...FOUILLIS.flatMap((objet, i) => {
        const p = ((t + i * 720) % 3600) / 2000
        const sens = i % 2 === 0 ? 1 : -1

        return p >= 1 ? [] : placer(objet, (sens > 0 ? 11 : 5.5) + sens * (sens > 0 ? 11 : 6) * p, 11.5 - 15 * arc(p * 0.93) - 1.5 * p, 0.72 * Math.min(1, (1 - p) * 5, p * 8 + 0.3))
      }),
      [2.8, 11.4, 14.4, 0.9, '#3b2418'],
      [2.4, 12, 15.2, 4, '#9a6238'],
      [2.4, 12, 15.2, 0.6, '#7a4a2b'],
      [4.2, 12, 1, 4, OR],
      [14.8, 12, 1, 4, OR],
      [9, 12.3, 2, 1.8, OR],
      [9.7, 12.9, 0.6, 0.8, NOIR],
    ],
  },
  {
    // Aux jumelles, d'un bout à l'autre de l'horizon ; parfois il voit quelque chose.
    cle: 'cherche-jumelles',
    pose: 'travail',
    geste: 'cherche',
    boucleMs: 8000,
    allure: (t, d) => {
      const vu = pendant(d % 8000, 5500, 7500, 500)

      return { rx: 1.5 * onde(d, 4000) * (1 - vu) + 1.5 * vu, ry: -0.2 * vu, dx: 0.9 * onde(d, 4000) * (1 - vu) + 1.2 * vu, gauche: 1.5, droit: 1.5, haut: 1 + 0.07 * vu + 0.015 * onde(t, 900), pattes: marche(t, 680, 0.7 * (1 - vu)) }
    },
    devant: (_, d, a) => {
      const vu = pendant(d % 8000, 5500, 7500, 500)
      const x = a.rx * 0.8
      const c = 4 + 0.7 * vu

      return [
        ...surLui(a, [
          [9 + x, 7.6, 2, 1, '#1f2732'],
          ...[6.6, 13.4].flatMap((cx): Pixel[] => [...rond(cx + x - c / 2, 8.5 - c / 2, c, '#39465a'), ...rond(cx + x - c / 2 + 0.6, 9.1 - c / 2, c - 1.2, '#8fdcff'), [cx + x - 1 + 0.5 * a.rx, 7.5, 0.9, 0.7, BLANC]]),
        ]),
        ...(vu > 0.05 ? surLui(a, [[16.6, 1 - vu, 1.1, 2.3 * vu, OR], [16.6, 3.9 - vu, 1.1, 1, OR]]) : []),
      ]
    },
  },
  {
    // Le détecteur de métaux : ça sonne, il déterre, et ce n'est pas toujours un trésor.
    cle: 'cherche-detecteur',
    pose: 'travail',
    geste: 'cherche',
    boucleMs: 18_000,
    allure: (t, d) => {
      const c = d % 6000
      const trouve = pendant(c, 3400, 5800, 360)

      return { rx: 1.1, ry: 0.9 - 1.1 * trouve, dx: (1 - trouve) * 0.8 * onde(c, 2400), pattes: marche(t, 680, 0.9 * (1 - monte(c, 2300, 2700) + monte(c, 5400, 5900))), droit: -0.8 + 2.6 * trouve, gauche: 2.4 * trouve, yeux: 1 + 0.3 * trouve, sourit: c > 4200 && c < 5600, dy: -1 * bond(c - 4200, 480) * pendant(c, 4200, 5160) }
    },
    devant: (t, d, a) => {
      const c = d % 6000
      const m = main(a, 'droit')
      const trouve = pendant(c, 3300, 5800, 360)
      const x = 20.6 + 1.6 * onde(c, 1200) * (1 - monte(c, 2100, 2500))
      const bip = pendant(c, 2000, 3400) * ((c - 2000) % 480 < 260 ? 1 : 0.35)
      const objet = DETERRES[Math.floor(d / 6000) % 3] ?? DETERRES[0]

      return [
        ...(trouve > 0 ? [...placer(objet, 19.4, 15 - 7.5 * trouve, 0.95), ...gerbe((c - 3350) / 900, 21.4, 14.6, 7, 5, ['#8a6a45', '#6e5236'])] : []),
        [18.8, 15.3, 5.4, 0.7, `rgba(110,82,54,${pendant(c, 2200, 5800).toFixed(2)})`],
        ...(trouve > 0.5 ? [] : [...trait(m.x, m.y - 1.4, x, 14.6, 0.55, GRIS), [m.x - 0.7, m.y - 2.3, 1.6, 1.4, bip > 0.5 ? ROUGE : '#4b5462'] as Pixel, [x - 1.9, 14.4, 3.8, 0.9, ORANGE] as Pixel]),
        ...(bip > 0 ? [0, 1].map((i): Pixel => [x - 1.4 - i * 0.8, 12.9 - i * 1.3, 2.8 + i * 1.6, 0.5, `rgba(255,90,80,${bip.toFixed(2)})`]) : []),
      ]
    },
  },
  {
    // Au tableau noir : des axes, une courbe qui monte, et un coup d'éponge.
    cle: 'pense-tableau',
    pose: 'travail',
    geste: 'pense',
    boucleMs: 9000,
    allure: (t, d) => {
      const c = d % 9000
      const ecrit = 1 - pendant(c, 5200, 7200)
      const eponge = pendant(c, 7200, 8800)
      const y = eponge > 0 ? 5 + 2.5 * onde(c, 500) : craie(c).y

      return { rx: 1.3, ry: (y - 7) * 0.14, dx: 0.6, droit: ecrit * borner(9.2 - y, 0, 5.4), gauche: -0.4, haut: 1 + 0.03 * ecrit, ...(ecrit < 0.5 && { rx: 0.9, sourit: true, droit: 0.6 + 0.3 * onde(t, 900), gauche: 1 }) }
    },
    devant: (_, d, a) => {
      const c = d % 9000
      const m = main(a, 'droit')
      const efface = monte(c, 7300, 8700)

      return [
        [19.6, 10, 0.7, 6, BOIS],
        [24.6, 10, 0.7, 6, BOIS],
        [17.6, 0.4, 9.2, 9.8, BOIS],
        [18.1, 0.9, 8.2, 8.8, '#2f5d50'],
        ...TRACES.filter(s => c > s.a).map((s): Pixel => {
          const p = borner((c - s.a) / (s.b - s.a), 0, 1)

          return [s.x, s.y, s.h > 1 ? s.l : s.l * p, s.h > 1 ? s.h * p : s.h, voile(244, 246, 240, 1 - efface)]
        }),
        ...(c < 5200 && c > 200 ? [[m.x + 0.6, m.y - 1, 0.6, 1, BLANC] as Pixel] : []),
        ...(efface > 0 && efface < 1 ? [[18.4 + 5 * efface, m.y - 1.4, 2.6, 1.7, OR] as Pixel] : []),
      ]
    },
  },
  {
    // Il jongle avec ses fenêtres.
    cle: 'pense-jongle',
    pose: 'travail',
    geste: 'pense',
    allure: t => ({ ry: -0.9, rx: 0.9 * onde(t, 1400), gauche: 1 + 1.6 * bond(t, 700), droit: 1 + 1.6 * bond(t + 350, 700), haut: 1 + 0.03 * bond(t, 700), pattes: [0, 0.5 * bond(t, 700), 0.5 * bond(t + 350, 700), 0] }),
    devant: t =>
      [0, 1, 2, 3].flatMap(i => {
        const p = ((t + i * 700) % 2800) / 1400
        const q = p % 1

        return fenetre(p < 1 ? 15.4 - 14 * q : 1.4 + 14 * q, 5.6 - 13 * arc(q), pioche(VIF, i, OR))
      }),
  },
  {
    // Un cube à tourner dans tous les sens, et la dernière face qui tombe juste.
    cle: 'pense-cube',
    pose: 'travail',
    geste: 'pense',
    boucleMs: 10_000,
    allure: (t, d) => {
      const c = d % 10_000
      const gagne = pendant(c, 7900, 9900, 480)

      return { dy: -1 * gagne * bond(c - 7900, 500), ry: 1.1 - 1.1 * gagne, rx: 0.3 * onde(t, 800) * (1 - gagne), gauche: -2 + 0.5 * onde(t, 560) * (1 - gagne) + 4.6 * gagne, droit: -2 - 0.5 * onde(t, 560) * (1 - gagne) + 4.6 * gagne, sourit: gagne > 0.5 }
    },
    devant: (_, d, a) => {
      const c = d % 10_000
      const gagne = pendant(c, 7900, 9900, 480)
      const tourne = Math.floor(c / 420)
      const teintes = [ROUGE, BLANC, OR, VERT, '#4f8fe8', ORANGE]
      const bancal = c < 7700 ? 0.5 * onde(c, 840) : 0
      const y = 10.6 + a.dy - 5.2 * gagne
      const x = 7.6 + a.dx + 10.4 * gagne

      return [
        [x - 0.3, y - 0.3, 5.3, 5.3, NOIR],
        ...Array.from({ length: 9 }, (_, i): Pixel => {
          const rang = Math.floor(i / 3)
          const estJuste = c > 7600 || i < (c - 2500) / 650

          return [x + (i % 3) * 1.6 + (rang === tourne % 3 ? bancal : 0), y + rang * 1.6, 1.4, 1.4, estJuste ? VERT : pioche(teintes, i * 5 + tourne * (rang + 1) + (i % 2) * tourne, OR)]
        }),
        ...(gagne > 0 ? [...etoile(x - 1.4, y - 1, 2 * gagne * bond(c, 500), OR), ...etoile(x + 6.4, y + 4.4, 2 * gagne * bond(c + 250, 500), OR)] : []),
      ]
    },
  },
  {
    // Le château de cartes, et l'éternuement.
    cle: 'pense-cartes',
    pose: 'travail',
    geste: 'pense',
    boucleMs: 12_000,
    allure: (t, d) => {
      const c = d % 12_000
      const batit = pendant(c, 0, 7300, 500)
      const retient = pendant(c, 7300, 8800, 500)
      const boum = pendant(c, 8760, 9200, 180)
      const penaud = pendant(c, 9200, 11_600)

      return c < 7300
        ? { rx: 1.2 * batit, ry: (0.8 - c / 4800) * batit, droit: (-1.5 + c / 2400 + 0.8 * bond(c, 1200)) * batit, gauche: -0.5 * batit, yeux: 1 - 0.2 * batit, dx: 0.5 * batit }
        : { rx: 1.1 * penaud, ry: 0.6 * penaud - 0.9 * retient, haut: 1 + 0.12 * retient - 0.16 * boum - 0.05 * penaud, dx: -0.5 * retient + 1.6 * boum, yeux: c < 9150 ? 1 - 0.9 * retient - 0.9 * boum : 1 + 0.45 * penaud, gauche: 2 * retient, droit: 2 * retient - 0.8 * penaud + 0.15 * onde(t, 560) }
    },
    devant: (_, d, a) => {
      const c = d % 12_000
      const chute = borner((c - 8900) / 900, 0, 1)
      const souffle = borner((c - 8820) / 700, 0, 1)

      return [
        ...CARTES.flatMap(([x, y], i): Pixel[] => {
          const arrive = monte(c, 300 + i * 1200, 900 + i * 1200)
          const saut = { x: (i % 3) * 1.6 * chute + 2 * chute, y: chute * (16.6 - y) - 2.4 * arc(chute * 0.7) * (1 + i * 0.3) + (1 - arrive) * -2 }

          return arrive <= 0 || chute >= 1
            ? []
            : [...trait(x + saut.x, y + saut.y, x + 1 + saut.x * 1.3, y - 2.5 * (1 - chute) + saut.y, 0.7, arrive < 1 ? GRIS : BLANC, 1), ...trait(x + 2 + saut.x, y + saut.y, x + 1 + saut.x, y - 2.5 * (1 - chute) + saut.y, 0.7, i % 2 === 0 ? '#ff9a9d' : '#a9c8f5', 1)]
        }),
        ...([[18.6, 13.1, 5, 4700], [19.7, 10.4, 2.8, 6900]] as const).flatMap(([x, y, l, quand]): Pixel[] => (c > quand - 900 && chute <= 0 ? [[x, y, l, 0.35, BLANC]] : [])),
        ...(souffle > 0 && souffle < 1 ? [0, 1, 2].map((i): Pixel => [16 + a.dx + (4 + i * 2) * souffle, 8.6 + i * 1.1, 1.4, 0.8, fumee(1 - souffle)]) : []),
      ]
    },
  },
]
