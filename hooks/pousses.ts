import { A_LUI, COU, H, type Silhouette, SUIE } from './bidouf'
import type { Allure, Pixel } from './bot'
import { boutons, deux, levres, vers, yeux } from './compagnons'
import { rangDe } from './couleurs'
import { BLANC, NOIR, onde, voile } from './garde-robe/dessin'

/**
 * Les petits du Cosmonaute : des pousses ramenées d'une autre planète, sans bras. Cinq espèces, d'une seule couleur
 * chacune, et trois âges : une feuille, un bouton, puis une fleur, au bout d'une longue tige qui se balance. Le cœur de
 * la fleur est leur voyant. Leur couleur de petit décide de tout : l'espèce tombe au hasard, et chacun garde la sienne.
 */
type Espece = {
  peau: string
  /** Ses pieds et ses creux, plus sombres. */
  fonce: string
  petale: string
  /** Derrière lui : des feuilles, des vrilles, une collerette. */
  derriere?: (t: number) => Pixel[]
  corps: readonly Pixel[]
  /** Ses jambes : où elles commencent, et leur largeur. */
  jambe: readonly [number, number]
  tete: readonly Pixel[]
  visage: (a: Allure, estFerme: boolean) => Pixel[]
  /** La hauteur de sa tige, et de combien elle se penche. */
  haut: number
  penche: number
}
const O = voile(NOIR, 0.16)
const L = voile(BLANC, 0.45)
const FEUILLE = '#5fae4a'
const CLAIRE = '#8fd06a'
const BOUCHE = '#8a2f4a'

/** Une bouche, seulement quand il rit ou s'étonne. */
const rire = (a: Allure, y: number) => (a.sourit || a.yeux > 1.25 ? levres(a, false, y, BOUCHE) : [])

export const ESPECES: readonly Espece[] = [
  // Élancée, deux longues feuilles qui lui retombent de chaque côté du visage.
  {
    peau: '#1fa6bd', fonce: '#157f93', petale: '#ffb3d1', haut: 4.2, penche: 2.2, jambe: [1.2, 1.2],
    derriere: t => {
      const v = 0.3 * onde(t, 1900)

      return deux([4, H + 1.5, 2.2, 1.2, CLAIRE], [2.9, H + 2.2, 1.9, 1.7, CLAIRE], [2.2, H + 3.6 + v, 1.7, 2.4, FEUILLE], [2, H + 5.8 + v, 1.1, 1.5, FEUILLE])
    },
    corps: [[8.2, COU - 0.4, 3.6, 1.4, '#1fa6bd'], [7.6, COU + 0.9, 4.8, 1.5, '#1fa6bd'], [7, 10.5, 6, 2.2, '#1fa6bd'], [7.7, 12.5, 4.6, 0.8, '#1fa6bd']],
    tete: [[8.4, H - 0.2, 3.2, 0.9, '#1fa6bd'], [6.8, H + 0.6, 6.4, 1.1, '#1fa6bd'], [5.6, H + 1.6, 8.8, 3.2, '#1fa6bd'], [6.3, H + 4.7, 7.4, 1, '#1fa6bd'], [7.5, H + 5.6, 5, 0.9, '#1fa6bd']],
    visage: (a, f) => [...yeux(a, f, 1, 2.6, 2.9, '#0f4a63', 2.1, H + 3.2), ...rire(a, H + 5.3)],
  },
  // Toute ronde, avec des vrilles.
  {
    peau: '#f2705f', fonce: '#c94a42', petale: '#ffe08a', haut: 3.4, penche: 2.5, jambe: [0.9, 2],
    derriere: t => {
      const v = 0.25 * onde(t, 1500)

      return deux([3, H + 2.4, 1.8, 0.5, FEUILLE], [2.3, H + 1.1 + v, 0.5, 1.8, FEUILLE], [2.6, H + 0.7 + v, 1.3, 0.5, FEUILLE], [3.6, H + 1 + v, 0.5, 0.8, FEUILLE])
    },
    corps: [[6, COU - 0.2, 8, 1.3, '#f2705f'], [4.6, 9.2, 10.8, 3.3, '#f2705f'], [5.5, 12.3, 9, 1.2, '#f2705f']],
    tete: [[8, H + 0.1, 4, 0.9, '#f2705f'], [6, H + 0.9, 8, 1.1, '#f2705f'], [4.7, H + 1.9, 10.6, 3.2, '#f2705f'], [5.5, H + 5, 9, 1, '#f2705f'], [6.8, H + 5.9, 6.4, 0.7, '#f2705f']],
    visage: (a, f) => [...boutons(a, f, 1.9, 2.3, 2.6, H + 3.5), ...deux([5.4, H + 4.5, 1.4, 0.6, '#ffa796']), ...rire(a, H + 5.2)],
  },
  // Une collerette de pétales autour du cou.
  {
    peau: '#a5d436', fonce: '#7ba51f', petale: '#f08fc8', haut: 4, penche: -2.2, jambe: [1.1, 1.3],
    corps: [[7.9, COU, 4.2, 2, '#a5d436'], [7.2, 10, 5.6, 2.6, '#a5d436'], [7.8, 12.4, 4.4, 0.9, '#a5d436'], ...deux([3.9, COU - 0.9, 2.3, 1.3, '#fff3b8'], [4.6, COU, 2.4, 1.5, '#ffe27a'], [6.6, COU + 0.3, 2.2, 1.9, '#fff3b8']), [8.7, COU + 0.3, 2.6, 2.2, '#ffe27a']],
    tete: [[8.2, H - 0.1, 3.6, 0.9, '#a5d436'], [6.5, H + 0.7, 7, 1.1, '#a5d436'], [5.3, H + 1.7, 9.4, 3.2, '#a5d436'], [6, H + 4.8, 8, 1.1, '#a5d436'], [7.2, H + 5.8, 5.6, 0.7, '#a5d436']],
    visage: (a, f) => [...yeux(a, f, 1, 2.5, 2.7, '#3f6a12', 2.2, H + 3.3), ...deux([5.7, H + 4.7, 1.2, 0.6, '#c8ea74']), ...rire(a, H + 5.3)],
  },
  // Minuscule, avec des yeux dorés et deux petites feuilles sur le crâne.
  {
    peau: '#c6a6f3', fonce: '#9a78d0', petale: '#8fd3ff', haut: 3.6, penche: 2, jambe: [1.9, 1],
    corps: [[8.6, COU - 0.3, 2.8, 1.8, '#c6a6f3'], [8, 9.7, 4, 2.6, '#c6a6f3'], [8.4, 12.1, 3.2, 1, '#c6a6f3']],
    tete: [...deux([6.3, H - 0.1, 1.9, 1, CLAIRE], [5.4, H - 0.6, 1.4, 0.9, FEUILLE]), [7.8, H + 0.6, 4.4, 1, '#c6a6f3'], [6.5, H + 1.5, 7, 1.1, '#c6a6f3'], [5.9, H + 2.5, 8.2, 2.6, '#c6a6f3'], [6.9, H + 5, 6.2, 0.9, '#c6a6f3'], [8.1, H + 5.8, 3.8, 0.8, '#c6a6f3']],
    visage: (a, f) => [...yeux(a, f, 1.05, 2.8, 2.8, '#f0b429', 1.95, H + 3.6), ...rire(a, H + 5.4)],
  },
  // Des épines, un petit bras sur la tête, et une bouche ronde toujours étonnée.
  {
    peau: '#7fdcae', fonce: '#4fae82', petale: '#c79df2', haut: 3.8, penche: -2, jambe: [1, 1.6],
    derriere: () => [[14.2, H + 3.4, 2.4, 1.1, '#7fdcae'], [15.9, H + 1.6, 1.3, 2.9, '#7fdcae'], [16.3, H + 0.9, 0.5, 0.7, '#fffbe0']],
    corps: [[7.3, COU - 0.3, 5.4, 1.5, '#7fdcae'], [6.4, 9.5, 7.2, 3.1, '#7fdcae'], [7.1, 12.4, 5.8, 1, '#7fdcae'], ...[[7.5, 10.3], [9.8, 11.5], [12, 10.1]].map(([x = 0, y = 0]): Pixel => [x, y, 0.5, 0.5, '#fffbe0'])],
    tete: [[7.9, H - 0.1, 4.2, 0.9, '#7fdcae'], [6.3, H + 0.7, 7.4, 1, '#7fdcae'], [5.4, H + 1.6, 9.2, 3.6, '#7fdcae'], [6.2, H + 5.1, 7.6, 1, '#7fdcae'], [7.3, H + 6, 5.4, 0.6, '#7fdcae'], ...[[4.9, 2.3], [4.9, 4.2], [7.4, 0.3], [12.1, 0.3]].map(([x = 0, y = 0]): Pixel => [x, H + y, 0.6, 0.5, '#fffbe0'])],
    visage: (a, f) => [...boutons(a, f, 1.7, 2.2, 2.3, H + 3.2), ...(a.sourit || a.yeux > 1.25 ? levres(a, false, H + 4.9, BOUCHE) : [[9.3, H + 4.8, 1.4, 1.1, BOUCHE], [9.6, H + 5.4, 0.8, 0.4, '#ff9db8']] as Pixel[])],
  },
]
const AGES = 3
export const especeDe = (couleur: string) => ESPECES[rangDe(couleur) % ESPECES.length] as Espece
/** Quatorze couleurs pour quinze pousses : la dernière espèce passe de la feuille à la fleur. */
const ageDe = (couleur: string) => (rangDe(couleur) === 9 ? AGES - 1 : Math.floor(rangDe(couleur) / ESPECES.length) % AGES)

/** Ce qui pousse au bout de la tige, autour du voyant ; `sens` est le côté où elle se penche. */
function pousse(age: number, petale: string, x: number, y: number, sens: number): Pixel[] {
  const vers = (dx: number, dy: number, l: number, h: number, c: string): Pixel => [sens > 0 ? x + dx : x - dx - l, y + dy, l, h, c]

  if (age === 0) {
    // Une grande feuille, avec sa nervure.
    return [vers(0.6, 0.3, 2.6, 1.9, FEUILLE), vers(1.4, -1, 3.6, 2.7, FEUILLE), vers(3.4, -1.9, 3, 2.6, FEUILLE), vers(5.6, -2.3, 1.7, 1.6, FEUILLE), vers(7, -2.5, 0.9, 0.7, FEUILLE), vers(1.4, 0.4, 2, 0.4, CLAIRE), vers(3.2, -0.3, 1.8, 0.4, CLAIRE), vers(4.8, -1, 1.5, 0.4, CLAIRE)]
  }

  return age === 1
    ? [vers(-2.6, -1.6, 5.4, 3.5, petale), vers(-1.7, -2.8, 4.2, 1.4, petale), vers(-0.1, -3.7, 2, 1.1, petale), vers(1.9, -1.4, 0.4, 2.9, O), vers(-2.2, 1.7, 4.2, 0.9, FEUILLE), vers(-3, 0.7, 1, 1.5, FEUILLE), vers(2.1, 0.9, 1, 1.3, FEUILLE)]
    : [vers(-1.2, -3.8, 2.7, 7.5, petale), vers(-3.9, -2.4, 7.8, 2, petale), vers(-3.9, 0.4, 7.8, 2, petale), vers(-2.8, -0.5, 5.6, 1, petale), vers(-1.4, -2, 0.3, 4, O)]
}

/** Une pousse, debout. `graine` est la couleur du petit : elle dit laquelle. */
export function corpsPousse(graine: string, { a, peau, antenne, clin }: Silhouette, t: number): Pixel[] {
  const e = especeDe(graine)
  const pied = (x: number, leve: number, sens: number): Pixel[] => [[x, 12.8, e.jambe[1], Math.max(0, 2.6 - leve), e.peau], [x - (sens < 0 ? 0.8 : 0.1), 15.2 - leve, e.jambe[1] + 0.9, 0.8, e.fonce]]
  const sens = Math.sign(e.penche)
  const souple = ((antenne[0]?.[0] ?? 9.4) - 9.4) / 0.4
  // Le bout de la tige, et de combien il s'éloigne de l'antenne droite de Claude.
  const dx = e.penche + 0.5 * souple
  const [x0, y0] = A_LUI.tete([10 + souple, 1.5, 0, 0, ''])
  const [x, y] = [x0 + dx, y0 - e.haut]
  const pas = 5
  const tige = Array.from({ length: pas }, (_, i): Pixel => {
    const [k, h] = [(i + 0.5) / pas, (H + 0.6 - y) / pas]
    const l = 1.3 - 0.5 * k

    return [10 + (x - 10) * k * k - l / 2, H + 0.6 - (i + 1) * h, l, h + 0.1, e.peau]
  })
  const plante: Pixel[] = [...(e.derriere?.(t) ?? []), ...pied(5.9 + e.jambe[0], a.pattes[0] ?? 0, -1), ...pied(14.1 - e.jambe[0] - e.jambe[1], a.pattes[3] ?? 0, 1), ...e.corps, [e.corps[1] === undefined ? 8 : e.corps[1][0] + 0.8, 10.2, 0.7, 1.4, L], ...tige, ...pousse(ageDe(graine), e.petale, x, y, sens)]
  const tete: Pixel[] = [...e.tete, [6.9, H + 1.1, 1.7, 0.5, L], [6.4, H + 1.6, 0.6, 0.7, L]]
  // La suie ne laisse voir que ses yeux.
  const salir = (p: readonly Pixel[]) => (peau === SUIE.peau ? p.map(([px, py, l, h, c]): Pixel => [px, py, l, h, vers(c, peau, 0.82)]) : p)

  return [...salir(plante), ...antenne.slice(1).map(A_LUI.tete).map(([px, py, l, h, c]): Pixel => [px + dx, py - e.haut, l, h, c]), ...salir(tete), ...e.visage(a, clin || a.yeux < 0.3)]
}
