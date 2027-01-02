import type { Effort, Temperament } from '../types'
import type { Allure, Pixel, Pose } from './bot'
import { A_LUI, allonger, COU, H, mainA, type Silhouette, SUIE, TETINE } from './bidouf'
import { porter } from './cosmetiques'
import { BLANC, borner, doux, NOIR, voile } from './garde-robe/dessin'

/**
 * Le Maître du jeu : une robe à capuche, deux yeux de braise dans le noir, des bords dorés. Sa tête et ses mains sont
 * là où le Bidouf a les siennes : les habits, les objets et les scènes lui vont donc sans rien régler. Au repos, ses
 * manches pendent le long de sa robe.
 */
const OR = '#f5a52e'
const ECLAT = '#ffd978'
const VIDE = '#140d1a'
/** Ses mains, aussi quand elles tapent au clavier. */
export const GANT = '#5b4569'
const PAN = '#3a2638'
const CUIR = '#6e4326'
const OMBRE = voile(NOIR, 0.26)
const LUMIERE = voile(BLANC, 0.16)

const MONOCLE = '#f0cf6b'
/** Il n'a que ses yeux : ni sourcils, ni bouche, ni joues. De son caractère, il garde ce qui se passe à côté de sa tête. */
export const aCote = ([x, y, l, h, c]: Pixel, dx: number) => c !== NOIR && c !== MONOCLE && (Math.abs(x + l / 2 - dx - 10) > 5.7 || y + h < 4)

/** Des lunettes noires sur un visage noir ne se verraient pas : un liseré clair les détache. */
const estSombre = (c: string) => c.startsWith('#') && [1, 3, 5].every(i => Number.parseInt(c.slice(i, i + 2), 16) < 0x50)
const cerner = (dessin: readonly Pixel[]): Pixel[] => [...dessin.filter(p => estSombre(p[4])).map(([x, y, l, h]): Pixel => [x - 0.3, y - 0.3, l + 0.6, h + 0.6, '#a08cc4']), ...dessin]

const EPAULE = COU + 0.7

/** Une manche large, son galon, et la main qui en sort : par en bas au repos, par en haut quand il la lève. */
function manche(estADroite: boolean, main: number, peau: string, estSobre: boolean): Pixel[] {
  // Au repos, le bras tombe tout contre la robe.
  const pend = doux(main, 10.6, 12.4)
  const x = estADroite ? 15.2 - pend : 1.8 + pend
  const monte = main < EPAULE - 0.4
  const poignet = monte ? main + 1.5 : Math.max(EPAULE + 1, main + 0.1 + 0.7 * pend)
  const [haut, bas] = [Math.min(EPAULE, poignet), Math.max(EPAULE + 1.5, poignet)]
  const dedans = estADroite ? x - 0.5 : x + 0.5

  return [
    [x + 0.6, monte ? main : poignet - 0.2, 1.8, monte ? 1.8 : 1.6, GANT],
    [dedans, haut, 3, bas - haut, peau],
    // Le bord s'évase.
    [x, monte ? poignet : poignet - 1.5, 3, 1.5, peau],
    ...(estSobre ? [] : ([[estADroite ? x - 0.1 : x + 2.7, EPAULE + 1, 0.4, Math.max(0, bas - EPAULE - 1.5), OMBRE], [x + 1.2, monte ? poignet + 0.9 : poignet - 1.3, 0.6, 0.6, OR]] as Pixel[])),
    [x, monte ? poignet : poignet - 0.5, 3, 0.5, OR],
  ]
}

/**
 * Ses regards, pour l'œil de gauche ; celui de droite est son reflet. À gauche du dessin la joue, à droite le nez.
 * `f` la braise, `o` la flamme, `w` un éclat, `n` la pupille.
 */
const REGARDS = {
  normal: ['.fff..', 'fooof.', '.fooof', '..fff.'],
  attentif: ['.ffff.', 'foooof', 'foooof', '.ffff.'],
  fixe: ['fff...', 'foofff', '.fooof', '..fff.'],
  colere: ['f.....', 'fff...', 'foofff', '.fooof', '..ffff'],
  doux: ['.ffff.', 'fwwoof', 'fwooof', 'foooof', '.ffff.'],
  las: ['ffffff', '.foof.'],
  grand: ['.ffff.', 'foooof', 'fonnof', 'fonnof', 'foooof', '.ffff.'],
  joie: ['..ff..', '.foof.', 'ff..ff', 'f....f'],
  rire: ['ff....', '.fof..', '...off', '.fof..', 'ff....'],
  clos: ['f....f', '.ffff.'],
  clin: ['ffffff'],
  sonne: ['f...f', '.f.f.', '..o..', '.f.f.', 'f...f'],
} as const
export type Regard = keyof typeof REGARDS
/** Ceux qui ont toujours la même hauteur ; les autres s'ouvrent plus ou moins. */
const ENTIERS: ReadonlySet<Regard> = new Set(['las', 'grand', 'joie', 'rire', 'clos', 'clin', 'sonne'])

const BRAISE = { f: '#ff9a1e', o: '#ffe15a', w: '#fffbe6', n: '#5a1d0a' } as const
const ROUGE = { ...BRAISE, f: '#ff4a1c', o: '#ffb02e' } as const
const CASE = 0.46

type Plaque = [i: number, j: number, l: number, h: number, c: keyof typeof BRAISE]
/** Le moins de rectangles possible : la braise d'un bout à l'autre, le reste par-dessus, et deux rangs pareils n'en font qu'un. */
const plaques = (dessin: readonly string[]): Plaque[] =>
  ([['f', /[fown]+/g], ['o', /[on]+/g], ['w', /w+/g], ['n', /n+/g]] as const).flatMap(([c, motif]) => {
    const faites: Plaque[] = []
    dessin.forEach((rang, j) => {
      for (const { 0: suite, index } of rang.matchAll(motif)) {
        const dessus = faites.find(p => p[0] === index && p[2] === suite.length && p[1] + p[3] === j)
        if (dessus === undefined) faites.push([index, j, suite.length, 1, c])
        else dessus[3] += 1
      }
    })

    return faites
  })
const PLAQUES = Object.fromEntries(Object.entries(REGARDS).map(([cle, d]) => [cle, plaques(d)])) as Record<Regard, Plaque[]>

/** Ce qu'il ressent, dit par ses deux yeux. Le rieur en plisse un. */
export function regardsDe(a: Allure, clin: boolean, pose: Pose, temperament: Temperament, effort: Effort): readonly [Regard, Regard] {
  const travaille = pose === 'travail'
  const deux = (r: Regard) => [r, r] as const

  if (a.estSonne) return deux('sonne')
  if (a.sourit) return deux(temperament === 'rieur' ? 'rire' : 'joie')
  if (a.yeux < 0.3) return deux('clos')
  if (clin) return deux('clin')
  if (temperament === 'violent' || pose === 'vexe' || (travaille && effort === 'max')) return deux('colere')
  if (a.yeux > 1.25) return deux('grand')
  if (temperament === 'calme' || (travaille && effort === 'low')) return deux('las')
  if (travaille && (effort === 'high' || effort === 'xhigh')) return deux('fixe')
  if (temperament === 'gentil') return deux('doux')
  if (temperament === 'rieur') return ['las', 'normal']
  if (pose === 'attente' || pose === 'recu' || pose === 'lecture') return deux('attentif')

  return deux('normal')
}

/** Un œil de braise, qui luit dans le noir de sa capuche. */
function oeil(cx: number, a: Allure, regard: Regard, estSobre: boolean, estCharge: boolean): Pixel[] {
  const dessin: readonly string[] = REGARDS[regard]
  const teintes = regard === 'colere' ? ROUGE : BRAISE
  const large = (dessin[0] ?? '').length * CASE
  const haut = CASE * (ENTIERS.has(regard) ? 1 : borner(a.yeux, 0.75, 1.2))
  // Son regard se déplace, sans sortir de la capuche.
  const [x, y] = [cx + borner(a.rx * 0.5, -0.45, 0.45) - large / 2, H + 3.7 + a.ry * 0.4 - (haut * dessin.length) / 2]
  const lueur: Pixel[] = estSobre ? [] : [[x - 0.35, y + 0.3, large + 0.7, Math.max(0.3, haut * dessin.length - 0.6), voile('#ff6a1e', 0.18)], [x + 0.3, y - 0.3, large - 0.6, haut * dessin.length + 0.6, voile('#ff6a1e', 0.14)]]

  return [
    ...lueur,
    ...PLAQUES[regard].filter(p => !estCharge || p[4] !== 'o').map(([i, j, l, h, c]): Pixel => [x + (cx < 10 ? i : (dessin[0] ?? '').length - i - l) * CASE, y + j * haut, l * CASE, h * haut, teintes[c]]),
  ]
}

/** Son dé : il flotte au-dessus de sa main, et change de face. */
function de(t: number, y: number): Pixel[] {
  const face = Math.floor(t / 300) % 3
  const points = ([[[0, 0]], [[-0.5, -0.5], [0.5, 0.5]], [[-0.5, -0.5], [0, 0], [0.5, 0.5]]] as const)[face] ?? []
  const [x, haut] = [16.9, y + 0.25 * Math.sin(t / 260)]

  return [[x - 1.5, haut - 1.5, 3, 3, voile(OR, 0.22)], [x - 1, haut - 1, 2, 2, OR], [x - 1, haut - 1, 2, 0.4, ECLAT], ...points.map(([dx, dy]): Pixel => [x + dx - 0.2, haut + dy - 0.2, 0.45, 0.45, VIDE])]
}

/** Son corps, debout, tout habillé. */
export function corpsMaitre({ a, peau, habits, heure, antenne, clin, tient, estAFond, pose, t, temperament, effort }: Silhouette & { estAFond: boolean; pose: Pose; t: number; temperament: Temperament; effort: Effort }): Pixel[] {
  const [oeilGauche, oeilDroit] = regardsDe(a, clin, pose, temperament, effort)
  // Très habillé ou en feu, ses petits détails ne se verraient plus : autant ne pas les dessiner.
  const combien = Object.values(habits).filter(v => v !== undefined).length
  const estSobre = estAFond || combien > 4
  const estCharge = combien > 4
  // De temps en temps, au repos, il fait tourner son dé au creux de la main.
  const c = t % 16_000
  const joue = pose === 'repos' && !tient && habits.main === undefined ? Math.min(doux(c, 2600, 3200), 1 - doux(c, 5000, 5600)) : 0
  // Un bras baissé ne s'écarte pas : sa manche reste contre la robe.
  const main = (leve: number, sert: boolean) => mainA(sert ? leve : Math.max(0, leve), sert)
  const gauche = main(a.gauche, tient || habits.main !== undefined)
  const droite = main(a.droit + 1.6 * joue, tient)
  const pied = (x: number, leve: number): Pixel => [x, 15 - leve, 3.2, 1, GANT]
  const nuTete = habits.tete === undefined
  // La tête en bas, la pointe se tasse sous lui.
  const aPointe = nuTete && Math.round(a.tour ?? 0) % 4 !== 2

  return [
    ...(habits.pieds === undefined ? [pied(5.6, a.pattes[0] ?? 0), pied(11.2, a.pattes[3] ?? 0)] : []),
    // La robe s'évase jusqu'au galon du bas.
    [5.2, COU, 9.6, 4.8, peau],
    [4.6, 12, 10.8, 1.8, peau],
    [3.8, 13.6, 12.4, 1.7, peau],
    ...(habits.motif === undefined ? [[8.1, COU + 1.6, 3.8, 5.6, PAN] as Pixel] : []),
    [3.8, 14.7, 4.3, 0.5, OR],
    [11.9, 14.7, 4.3, 0.5, OR],
    ...(estSobre
      ? []
      : ([
          ...[5.6, 13.7].map((x): Pixel => [x, 13.5, 0.7, 0.7, OR]),
          ...(habits.motif === undefined ? ([[7.6, COU + 1.6, 0.5, 5.4, OR], [11.9, COU + 1.6, 0.5, 5.4, OR], [9.4, 13.2, 1.2, 1.2, OR], [9.75, 13.55, 0.5, 0.5, PAN]] as Pixel[]) : []),
        ] as Pixel[])),
    // Sa ceinture, et l'œil qui la ferme.
    ...(habits.motif === undefined ? ([[5.6, 11.1, 8.8, 0.9, CUIR], [8.4, 10.9, 3.2, 1.3, OR], [9.2, 10.6, 1.6, 1.9, OR], [9.2, 11.1, 1.6, 0.9, VIDE], [9.75, 11.2, 0.5, 0.7, ECLAT]] as Pixel[]) : []),
    ...porter(habits, ['motif'], 'devant', heure, a).map(A_LUI.motif),
    // Sa main passe devant ce qu'elle tient.
    ...porter(habits, ['main'], 'devant', heure, a),
    ...manche(false, gauche, peau, estSobre),
    ...manche(true, droite, peau, estSobre),
    // La pèlerine, et sa broche.
    [4.3, COU - 0.1, 11.4, 1.1, peau],
    [5, COU + 0.9, 3.6, 0.8, peau],
    [11.4, COU + 0.9, 3.6, 0.8, peau],
    ...(estSobre ? [] : ([[4.3, COU + 0.9, 1.1, 0.4, OR], [14.6, COU + 0.9, 1.1, 0.4, OR], [5.2, COU + 1.5, 3.2, 0.4, OR], [11.6, COU + 1.5, 3.2, 0.4, OR]] as Pixel[])),
    ...allonger(antenne, aPointe ? 4.5 : 0),
    // La capuche, en pointe ; sous un chapeau, elle s'aplatit.
    ...(aPointe ? ([[9, H - 2, 2.2, 1, peau], [8.1, H - 1.2, 4, 1.1, peau], [7.2, H - 0.3, 5.6, 1, peau]] as Pixel[]) : []),
    [7, H + 0.5, 6, 1, peau],
    [5.9, H + 1.3, 8.2, 1.2, peau],
    [5.1, H + 2.3, 9.8, 1.6, peau],
    [4.4, H + 3.7, 11.2, 2.7, peau],
    [5.2, H + 6.2, 9.6, 0.9, peau],
    [14.7, H + 3.9, 0.9, 2.3, OMBRE],
    [5.6, COU + 0.1, 8.8, 0.4, OMBRE],
    // Le bord clair de la capuche, puis le noir dedans.
    ...(estSobre ? [] : ([[7.3, H + 0.8, 5.4, 0.7, LUMIERE], [5.5, H + 2.2, 1.2, 4, LUMIERE]] as Pixel[])),
    [8.2, H + 0.9, 3.6, 0.8, VIDE],
    [7, H + 1.5, 6, 1.1, VIDE],
    [6.1, H + 2.4, 7.8, 3.3, VIDE],
    [7, H + 5.5, 6, 0.8, VIDE],
    ...(habits.cou === undefined ? ([[9, COU - 0.1, 2, 1.7, OR], [9.3, COU + 0.1, 0.8, 0.6, ECLAT]] as Pixel[]) : []),
    ...porter(habits, ['pieds', 'dos'], 'devant', heure, a),
    ...porter(habits, ['cou'], 'devant', heure, a).map(A_LUI.cou),
    ...oeil(7.9, a, oeilGauche, estSobre, estCharge),
    ...oeil(12.1, a, oeilDroit, estSobre, estCharge),
    ...porter(habits, ['tete'], 'devant', heure, a).map(A_LUI.tete),
    ...cerner(porter(habits, ['yeux'], 'devant', heure, a).map(A_LUI.yeux)),
    ...(joue > 0.9 ? de(t, droite - 2) : []),
  ]
}

const TUNIQUE = '#efe2c4'
/** La peau des joueurs, et de leurs mains. */
export const CHAIR = '#f4b594'
const NEZ = '#e58f74'
const BOTTE = '#8a4b2c'

/**
 * Les petits du Maître sont ses joueurs : une capuche de leur couleur, les yeux perdus dans son ombre, un gros nez rond,
 * une tunique claire, de grosses bottes et une tétine. Leurs yeux ne brillent que de surprise.
 */
export function corpsJoueur({ a, peau, antenne, tient }: Silhouette): Pixel[] {
  const estNoirci = peau === SUIE.peau
  const [tunique, chair, nez] = estNoirci ? ['#4a423d', '#4a3f3a', '#5c4d46'] : [TUNIQUE, CHAIR, NEZ]
  const main = (leve: number) => mainA(tient ? leve : Math.max(0, leve), tient)
  const pied = (x: number, leve: number): Pixel[] => [[x + 0.5, 12.8, 2.9, Math.max(0, 1.6 - leve), '#3b3a3e'], [x + 0.2, 13.8 - leve, 3.5, 1.2, '#a55f3a'], [x, 14.7 - leve, 4.1, 1.3, BOTTE]]
  const bras = (x0: number, y: number): Pixel[] => {
    const x = x0 + (x0 < 10 ? 0.7 : -0.7) * doux(y, 10.6, 12.4)

    return [[x + 0.1, Math.min(EPAULE, y + 0.9), 2.2, Math.max(1.5, Math.abs(y + 0.9 - EPAULE)), tunique], [x, y, 2.4, 1.7, chair]]
  }
  const surpris = estNoirci || a.yeux > 1.25

  return [
    // Sa cape, derrière lui.
    [4, COU, 12, 5.6, peau],
    [4, COU, 12, 5.6, OMBRE],
    ...pied(5, a.pattes[0] ?? 0),
    ...pied(10.9, a.pattes[3] ?? 0),
    [5.1, COU, 9.8, 4.9, tunique],
    [5.1, 11.1, 9.8, 1, CUIR],
    [8.9, 10.8, 2.2, 1.6, OR],
    [9.5, 11.3, 1, 0.6, CUIR],
    ...bras(2.1, main(a.gauche)),
    ...bras(15.5, main(a.droit)),
    ...allonger(antenne, 2.2),
    [8, H - 0.4, 4, 1, peau],
    [6.6, H + 0.3, 6.8, 1.1, peau],
    [5.5, H + 1.2, 9, 1.3, peau],
    [4.5, H + 2.3, 11, 4, peau],
    [4.1, COU - 0.9, 11.8, 1.9, peau],
    [6, COU + 0.9, 8, 0.8, peau],
    [14.6, H + 2.6, 0.9, 3.4, OMBRE],
    [5.4, COU + 0.1, 9.2, 0.4, OMBRE],
    // L'ombre de la capuche, puis le bas de son visage.
    [7.2, H + 1.5, 5.6, 1, '#2c1b1e'],
    [6.1, H + 2.3, 7.8, 2.2, '#2c1b1e'],
    [6.1, H + 3.5, 7.8, 2.2, chair],
    [6.9, H + 5.6, 6.2, 1.1, chair],
    [6.1, H + 3.3, 7.8, 0.5, '#8a5a4c'],
    ...(surpris ? ([[7.3, H + 2.2, 1.1, 1.1, '#fff6e6'], [11.6, H + 2.2, 1.1, 1.1, '#fff6e6']] as Pixel[]) : []),
    // Sa tétine, juste sous le nez.
    ...TETINE.map(A_LUI.bouche).map(([x, y, l, h, c]): Pixel => [x, y + 0.75, l, h, c]),
    [9, H + 2.7, 2, 0.8, nez],
    [8.5, H + 3.3, 3, 1.8, nez],
    [9, H + 3.4, 0.9, 0.7, LUMIERE],
  ]
}
