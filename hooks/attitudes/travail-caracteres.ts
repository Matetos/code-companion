// Au travail, chacun selon son caractère.
import type { Variante } from '../attitudes'
import type { Pixel } from '../bot'
import { ACIER, arc, BLANC, BOIS, bond, bouffees, coeur, dessin, etoile, FONTE, fumee, gerbe, GRIS, main, marche, monte, NOIR, onde, OR, pendant, pioche, placer, rond, ROUGE, surLui, trait, VIF, voile } from './outils'

const CHIEN = dessin(['.bb....b', 'bbbb...b', 'kbbbbbbb', '.wbbbbb.', '..b.b.b.'], { b: '#b9814e', w: '#f0dcc0', k: NOIR })
const OS = dessin(['w...w', 'wwwww', 'w...w'], { w: '#f4f1ea' })

/** Le coup de marteau : il monte, il reste en l'air, il s'abat. */
const coup = (t: number) => {
  const p = (t % 1500) / 1500

  return { leve: p < 0.45 ? monte(p, 0.05, 0.45) : 1 - monte(p, 0.52, 0.67), choc: p < 0.65 ? 0 : (p - 0.65) / 0.35 }
}

const NOTE = (x: number, y: number, c: string): Pixel[] => [[x, y + 1.7, 1.2, 1, c], [x + 0.85, y, 0.4, 2.2, c], [x + 0.85, y, 1.1, 0.5, c]]

/** Une partie d'échecs contre lui-même : qui bouge, quand, et jusqu'où. */
const PIECES = [
  { x: 18.4, vers: 20.5, quand: 2000, c: BLANC, roi: false },
  { x: 24.4, vers: 22.7, quand: 5000, c: ROUGE, roi: false },
  { x: 16.6, vers: 18.5, quand: 8000, c: BLANC, roi: true },
  { x: 26, vers: 26, quand: 0, c: ROUGE, roi: true },
] as const

export const CARACTERES: readonly Variante[] = [
  {
    // Le violent tape son texte au marteau ; les touches volent.
    cle: 'violent-marteau',
    pose: 'travail',
    geste: 'ecrit',
    temperaments: ['violent'],
    poids: 2,
    allure: t => {
      const { leve, choc } = coup(t)
      const secoue = 0.5 * onde(choc, 1) * (1 - choc)

      return { dy: -2.2 * leve - 0.6, dx: secoue, ry: 0.9 - 0.9 * leve, droit: -2.4 + 6.4 * leve, gauche: -2 + 5 * leve, haut: 1 + 0.09 * leve - 0.1 * pendant(choc, 0, 0.9, 0.35), yeux: 1.15 }
    },
    devant: (t, _, a) => {
      const { leve, choc } = coup(t)
      const m = main(a, 'droit')
      const tete = { x: m.x - 4.6 + 4.9 * leve, y: m.y + 1 - 5.4 * leve }
      const creux = 0.5 * pendant(choc, 0, 0.9, 0.35)

      return [
        [1.6, 13.5 + creux, 16.8, 2.5 - creux, FONTE],
        ...[0, 1, 2, 3, 4, 5, 6, 7].map((i): Pixel => [2.2 + i * 2, 13.8 + creux + 0.3 * onde(t + i * 260, 620) * pendant(choc, 0, 1, 0.3), 1.6, 0.8, i === 6 ? '#e07a5f' : GRIS]),
        [4.6, 15 + creux * 0.5, 10.8, 0.6, GRIS],
        ...trait(m.x, m.y, tete.x, tete.y, 0.8, BOIS),
        [tete.x - 2.2, tete.y - 1.6, 4.4, 3, ACIER],
        [tete.x - 2.2, tete.y - 1.6, 4.4, 0.8, '#c3cddb'],
        ...gerbe(choc, 12, 13, 8, 9, [GRIS, BLANC, '#e07a5f', OR], 1.5),
        ...(choc > 0 && choc < 0.6 ? etoile(12.4, 12.6, 5 * (1 - choc * 1.5), '#ffe680') : []),
      ]
    },
  },
  {
    // Le violent lance ses commandes à la dynamite ; c'est lui qui finit en suie.
    cle: 'violent-dynamite',
    pose: 'travail',
    geste: 'commande',
    temperaments: ['violent'],
    poids: 2,
    boucleMs: 7000,
    allure: (t, d) => {
      const c = d % 7000
      const appui = monte(c, 1500, 1680)
      const sonne = pendant(c, 1900, 4300)
      const secoue = pendant(c, 4300, 5300)

      return { rx: c < 1700 ? 1.1 : 0, droit: c < 1700 ? 3.4 * monte(c, 200, 900) - 5.2 * appui : -1.8 + 1.8 * monte(c, 4300, 4700), gauche: 1.4 * pendant(c, 300, 1600) - 0.8 * sonne + 2 * secoue * onde(c - 4300, 500), haut: 1 + 0.08 * pendant(c, 500, 1550) - 0.1 * sonne, yeux: c > 1900 && c < 4300 ? (c % 1100 < 240 ? 0.1 : 1.2) : 1, dx: 0.9 * secoue * onde(c - 4300, 500) }
    },
    devant: (t, d, a) => {
      const c = d % 7000
      const haut = 3.4 * (monte(c, 200, 900) - monte(c, 1500, 1680)) + 0.4
      const boum = (c - 1750) / 900
      const suie = pendant(c, 1850, 5200, 260)

      return [
        ...(suie > 0 ? [...surLui(a, [[4, 5, 12, 8, voile(28, 22, 22, 0.78 * suie)], [2, 8.6 - a.gauche, 2.1, 2.1, voile(28, 22, 22, 0.7 * suie)], [6, 7.2, 2.1, a.yeux < 0.5 ? 0.5 : 2.3, `rgba(255,255,255,${suie.toFixed(2)})`], [12, 7.2, 2.1, a.yeux < 0.5 ? 0.5 : 2.3, `rgba(255,255,255,${suie.toFixed(2)})`], [6.7, 7.9, 0.9, 0.9, voile(26, 18, 16, suie)], [12.7, 7.9, 0.9, 0.9, voile(26, 18, 16, suie)]]), ...bouffees(t, 10 + a.dx, 2, 3, 1300, 5, 1.1)] : []),
        [19.9, 11.6 - haut, 0.7, haut + 0.6, GRIS],
        [18.2, 11 - haut, 4.1, 1, ACIER],
        [17.6, 11.8, 5.3, 4.2, BOIS],
        [17.6, 11.8, 5.3, 0.6, '#6e4630'],
        ...[0, 1, 2].map((i): Pixel => [18.1 + i * 1.5, 12.9, 1.25, 2.6, ROUGE]),
        [17.9, 13.8, 4.7, 0.5, '#ffe9c9'],
        ...trait(22.4, 12.8, 24, 11.4 + 0.2 * onde(t, 620), 0.35, '#ffe9c9'),
        ...etoile(24.2, 11.2, 0.9 + 0.7 * bond(t, 620), OR),
        ...(boum > 0 && boum < 1
          ? [[10, 9, 7], [3.4, 11, 4.6], [16.6, 11, 4.6], [5.6, 4.6, 4.4], [14.4, 4.6, 4.4]].flatMap(([x, y, r], i) => rond((x ?? 0) - (r ?? 0) * (0.5 + 0.5 * boum), (y ?? 0) - (r ?? 0) * (0.5 + 0.5 * boum) - 2 * boum, (r ?? 0) * (1 + boum), boum < 0.25 ? '#ffe680' : i % 2 === 0 ? fumee(0.95 * (1 - boum)) : voile(255, 154, 46, 0.9 * (1 - boum))))
          : []),
      ]
    },
  },
  {
    // Le rieur joue du clavier comme d'un piano.
    cle: 'rieur-piano',
    pose: 'travail',
    geste: 'ecrit',
    temperaments: ['rieur'],
    poids: 2,
    allure: t => {
      const gamme = pendant(t % 6400, 4700, 6200)

      return { sourit: true, dy: -1, dx: 1.3 * onde(t, 1600), gauche: -1.5 + 1.4 * bond(t, 520), droit: -1.5 + 1.4 * bond(t + 260, 520) * (1 - gamme) + 3.6 * gamme, haut: 1 + 0.05 * onde(t, 1040), pattes: marche(t, 800, 0.8) }
    },
    devant: (t, _, a) => {
      const gamme = (t % 6400) - 4900
      const touche = (i: number) => (gamme > 0 && gamme < 1430 ? Math.floor(gamme / 130) === i : i === Math.floor((a.dx + 1.3) * 1.4 + 1.6) ? bond(t, 520) > 0.5 : i === Math.floor((a.dx + 1.3) * 1.4 + 6.4) && bond(t + 260, 520) > 0.5)

      return [
        [0.9, 11.7, 18.2, 4.3, '#24202e'],
        [0.9, 11.7, 18.2, 0.5, '#5a4a78'],
        ...Array.from({ length: 11 }, (_, i): Pixel => [1.5 + i * 1.57, 12.6 + (touche(i) ? 0.25 : 0), 1.35, 2.9, touche(i) ? '#ffe680' : BLANC]),
        ...[0, 1, 3, 4, 5, 7, 8].map((i): Pixel => [2.55 + i * 1.57, 12.6, 0.85, 1.6, NOIR]),
        ...[0, 1, 2].flatMap(i => {
          const p = ((t + i * 800) % 2400) / 2400

          return p > 0.92 ? [] : NOTE(17.4 + 4.6 * p + onde(t + i * 600, 1100), 7 - 11 * p, pioche(VIF, i + Math.floor((t + i * 800) / 2400), OR))
        }),
      ]
    },
  },
  {
    // Le rieur réfléchit mieux la tête en bas, un ballon au bout des pieds.
    cle: 'rieur-poirier',
    pose: 'travail',
    geste: 'pense',
    temperaments: ['rieur'],
    poids: 2,
    allure: t => ({ tour: 2, dx: 0.5 * onde(t, 1700), rx: 0.9 * onde(t, 2600), antenne: 0, gauche: 0.5 * onde(t, 900), droit: -0.5 * onde(t, 900), pattes: [0, 0.9 * bond(t, 640), 0.9 * bond(t, 640), 0], haut: 1 - 0.03 * bond(t, 640) }),
    devant: (t, _, a) => {
      const y = -2.9 - 4.6 * bond(t, 640) * 1
      const tache = Math.floor(t / 320) % 2 === 0

      return [...rond(8 + a.dx + 0.9 * onde(t, 1280), y, 4, '#ff5f6d'), [8.5 + a.dx + 0.9 * onde(t, 1280), y + 1.6, 3, 0.8, tache ? BLANC : '#ffd84d'], [9 + a.dx + 0.9 * onde(t, 1280), y + 0.5, 0.8, 0.7, '#ffc9cf']]
    },
  },
  {
    // Le gentil console l'ordinateur pendant qu'il travaille.
    cle: 'gentil-berce',
    pose: 'travail',
    geste: 'commande',
    temperaments: ['gentil'],
    poids: 2,
    allure: t => ({ sourit: t % 5200 > 2200, rx: 1.2, ry: 0.4, dx: 0.5 * onde(t, 2600), droit: -0.5 + 0.8 * bond(t, 620), gauche: -0.5, haut: 1 + 0.015 * onde(t, 1300) }),
    devant: (t, _, a, peau) => {
      const x = 17.9 + 0.3 * onde(t, 2600)
      const m = main(a, 'droit')

      return [
        [x, 8.9, 7, 5.4, '#e8e0d0'],
        [x + 0.7, 9.6, 5.6, 3.8, '#274060'],
        ...[1.5, 4].flatMap((dx): Pixel[] => [[x + dx, 11, 1.5, 0.45, '#bfe6ff'], [x + dx, 10.7, 0.4, 0.45, '#bfe6ff'], [x + dx + 1.1, 10.7, 0.4, 0.45, '#bfe6ff']]),
        [x + 2.7, 12.2, 1.6, 0.45, '#ff9dbb'],
        [x + 2.3, 14.3, 2.4, 0.8, '#cfc5b2'],
        [x + 0.9, 15.1, 5.2, 0.9, '#e8e0d0'],
        ...trait(m.x, m.y - 0.4, x + 1.4, 8.3 - 0.8 * a.droit, 1.9, peau),
        ...[0, 1].flatMap((i): Pixel[] => {
          const p = ((t + i * 1300) % 2600) / 2600

          return p > 0.9 ? [] : coeur(x + 3.4 + 1.1 * onde(t + i * 700, 1900), 7 - 7 * p, 1.8 * Math.min(1, p * 5, (0.95 - p) * 6), '#ff7a9c')
        }),
      ]
    },
  },
  {
    // Le gentil cherche avec son chien, et le chien trouve toujours un os.
    cle: 'gentil-chien',
    pose: 'travail',
    geste: 'cherche',
    temperaments: ['gentil'],
    poids: 2,
    boucleMs: 7000,
    allure: (t, d) => {
      const c = d % 7000
      const joie = pendant(c, 4700, 6600)

      return { rx: 1.2, ry: 0.7, dx: 0.8 * onde(c, 2350) * (1 - joie), pattes: marche(t, 680, 0.8 * (1 - joie)), droit: 0.4 - 1.2 * joie, gauche: 2.2 * joie, sourit: joie > 0.5, haut: 1 - 0.05 * joie }
    },
    devant: (t, d) => {
      const c = d % 7000
      const joie = pendant(c, 4500, 6700)
      const x = 19 + 1.1 * onde(c, 2350) * (1 - monte(c, 4000, 4500))
      const flaire = 0.35 * bond(t, 520) * (1 - joie)
      const y = 11.2 + flaire - 1.1 * bond(c, 480) * joie

      return [
        ...placer(CHIEN, x, y, 0.95),
        ...trait(x + 6.9, y + 2, x + 7.6 + 0.6 * onde(t, 480), y - 0.9, 0.7, '#b9814e'),
        ...(joie > 0 ? placer(OS, x - 2.6, y + 2 - 0.4 * joie, 0.62 * joie) : []),
        ...(c < 4300 ? [0, 1].map((i): Pixel => [x - 0.9 - 0.8 * i, 13.6 - (((t + i * 300) % 700) / 700) * 1.2, 0.5, 0.5, GRIS]) : []),
        ...(joie > 0.5 ? coeur(x + 1.6, 7.4 - 0.5 * bond(c, 700), 1.9, '#ff7a9c') : []),
      ]
    },
  },
  {
    // Le calme écrit à la plume, et la trempe dans l'encre.
    cle: 'calme-plume',
    pose: 'travail',
    geste: 'ecrit',
    temperaments: ['calme'],
    poids: 2,
    boucleMs: 12_000,
    allure: (_, d) => {
      const c = d % 3000
      const trempe = pendant(c, 2200, 2950)

      return { dy: -1.2, ry: 0.9 - 0.2 * trempe, rx: -0.9 + (1.9 * Math.min(c, 2200)) / 2200 + 0.4 * trempe, droit: -1.6 + 0.35 * onde(d, 500) * (1 - trempe) + 1.2 * arc((c - 2200) / 750), gauche: -1.4 }
    },
    devant: (_, d, a) => {
      const c = d % 3000
      const n = Math.floor((d % 12_000) / 3000)
      const trempe = pendant(c, 2200, 2950)
      const plume = { x: 6.6 + (6.4 * Math.min(c, 2200)) / 2200 * (1 - trempe) + 13.6 * trempe - 0.1, y: 12.7 + n * 0.8 - 0.9 * arc((c - 2200) / 750) * 3 }

      return [
        [3.9, 11.6, 12.2, 4.4, '#f6e7c4'],
        [3.3, 11.1, 13.4, 0.9, '#d9bf8a'],
        [3.3, 15.4, 13.4, 0.6, '#d9bf8a'],
        ...Array.from({ length: n + 1 }, (_, i): Pixel => [5.4, 12.6 + i * 0.8, i < n ? 8.6 - (i % 2) * 1.6 : (7.4 * Math.min(c, 2200)) / 2200, 0.35, voile(91, 74, 58, 1 - monte(d % 12_000, 11_200, 11_900))]),
        [19.2, 13.7, 3, 2.3, '#4f6fa8'],
        [19.9, 13, 1.6, 0.8, '#7f9ccf'],
        [plume.x, plume.y - 1, 0.45, 1.1, NOIR],
        [plume.x + 0.4, plume.y - 2, 1, 1.2, '#dfe8f5'],
        [plume.x + 1.1, plume.y - 3.2, 1.6, 1.5, BLANC],
        [plume.x + 2.1, plume.y - 4.4, 1.7, 1.5, '#dfe8f5'],
        [plume.x + 3.3, plume.y - 5.3, 1.3, 1.2, BLANC],
      ]
    },
  },
  {
    // Le calme réfléchit aux échecs, contre lui-même. Il gagne.
    cle: 'calme-echecs',
    pose: 'travail',
    geste: 'pense',
    temperaments: ['calme'],
    poids: 2,
    boucleMs: 12_000,
    allure: (t, d) => {
      const c = d % 12_000
      const joue = PIECES.slice(0, 3).reduce((n, p) => n + pendant(c, p.quand - 200, p.quand + 1000), 0)
      const mat = pendant(c, 9700, 11_700)

      return { rx: 1.3, ry: 0.5 - 0.3 * joue, dx: 0.6 * joue - 0.6, droit: 1.2 - 1 * joue + 0.12 * onde(t, 900), gauche: -0.5, yeux: 0.75 + 0.3 * joue, haut: 1 - 0.07 * mat, sourit: mat > 0.5 }
    },
    devant: (_, d) => {
      const c = d % 12_000
      const chute = monte(c, 9400, 9900)

      return [
        [16.9, 11.2, 10.6, 1, BOIS],
        ...[0, 1, 2, 3, 4].map((i): Pixel => [17.4 + i * 2, 11.2, 1, 1, '#f0dcc0']),
        [18, 12.2, 0.8, 3.8, BOIS],
        [25.4, 12.2, 0.8, 3.8, BOIS],
        ...PIECES.flatMap(({ x, vers, quand, c: teinte, roi }): Pixel[] => {
          const p = quand === 0 ? 0 : monte(c, quand, quand + 700) * (1 - monte(c, 11_300, 11_950))
          const px = x + (vers - x) * p
          const y = 11.2 - 2 * arc(p)
          const tombe = roi && quand === 0 ? chute * (1 - monte(c, 11_300, 11_950)) : 0

          return tombe > 0.5
            ? [[px - 3.2, y - 1.6, 4, 1.5, teinte], [px - 4, y - 1.8, 1, 1.9, OR]]
            : [[px - 0.9, y - 0.8, 1.9, 0.8, teinte], [px - 0.45, y - (roi ? 4 : 2.4), 1, roi ? 3.4 : 1.8, teinte], ...(roi ? [[px - 0.9, y - 5, 1.9, 1.1, OR] as Pixel] : [[px - 0.7, y - 3.1, 1.5, 1.2, teinte] as Pixel])]
        }),
      ]
    },
  },
]
