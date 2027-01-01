import type { Allure, Pixel } from './bot'
import { ACIER, adoucir, BLANC, bond, borner, BOIS, couper, decaler, doux, entre, etoile, gerbe, grandir, GRIS, JAUNE, marche, modele, NOIR, onde, part, pendant, placer, poussiere, rond, ROUGE, trait, VIF } from './gadgets-outils'

type Point = { x: number; y: number }

/**
 * Une façon de rentrer qui se joue d'un trait, en un temps fixe. `place` dit où il est, en cellules, entre l'endroit
 * d'où il part et chez lui ; le reste se dessine dans sa grille. `loin` : de combien il s'est éloigné de son départ,
 * en pixels de la grille, pour ce qui reste là-bas.
 */
export type Voyage = {
  dureeMs: number
  /** Il le prend en l'air, sinon au sol. */
  estDuCiel: boolean
  /** La hauteur de ce qui dépasse au-dessus de sa tête, en cellules, pour que l'app ne le coupe pas. */
  marge?: number
  /** Dessiné en route vers la gauche : à retourner quand il va vers la droite. */
  aUnSens?: boolean
  /** Il descend sur place, et finit à pied. */
  finitAPied?: boolean
  place: (t: number, de: Point, chez: Point) => Point
  allure: (t: number) => Partial<Allure>
  devant?: (t: number, a: Allure, loin: Point) => Pixel[]
  derriere?: (t: number, a: Allure, loin: Point) => Pixel[]
  /** Retouche son corps déjà dessiné : le couper, le cacher. */
  corps?: (t: number, dessin: Pixel[]) => Pixel[]
}

const ALIEN = modele(['.v...v.', '.vvvvv.', 'vnnvnnv', 'vnnvnnv', '.vvvvv.'], { v: '#7fe08a', n: NOIR })
const PIGEON = modele(
  ['..........ggg..', '.........gnggoo', '..gggggggggg...', 'ggGGGGGGggg....', '..gGGGGggvv....', '...ggggggg.....', '.....o..o......'],
  { g: '#9aa6b8', G: '#7d8798', n: NOIR, o: '#ff9a2e', v: '#35a08a' },
)
const ESCARGOT = modele(
  ['.n..n...........', '.b..b...........', '.bbbb..rrrrrr...', '.bnbb.rrRRRRrr..', '.bbbb.rRrrrrRr..', '.bbbbbrRrRRrRr..', '..bbbbrRrrrRRr..', '..bbbbbrrrrrrrb.', '...bbbbbbbbbbbbb'],
  { b: '#e8c98a', r: '#c8643c', R: '#e8935c', n: NOIR },
)
const CASQUE_MINE = modele(['..jjjj..', '.jjjjjj.', 'jjjwwjjj'], { j: '#ffc93c', w: BLANC })

const aller = (p: number, de: Point, vers: Point, arc = 0): Point => ({ x: entre(de.x, vers.x, p), y: entre(de.y, vers.y, p) - arc * 4 * p * (1 - p) })
/** Ce qui est venu le chercher grandit en arrivant, et rapetisse en partant. */
const passer = (dessin: readonly Pixel[], t: number, dureeMs: number, ancre: readonly [number, number], ms = 260) => grandir(dessin, doux(borner(Math.min(t / ms, (dureeMs - t) / ms), 0, 1)), ancre)

const CATAPULTE = { arme: 900, vole: 1900, fin: 2300 }
const TAUPE = { creuse: 650, sort: 1950, fin: 2600 }
const TELE = { part: 800, jambes: 1150, tete: 1500, recolle: 2500, fin: 3000 }
const ESCARGOT_MS = { traine: 1500, turbo: 2500, fin: 2800 }
const SOUCOUPE = { la: 550, chez: 2200, pose: 2900, fin: 3500 }
const PIGEON_MS = { la: 400, chez: 2400, lache: 2400, fin: 3000 }
const ASCENSEUR = { la: 350, bas: 1900, ouvre: 2250, fin: 2900 }
const LIANE = { fin: 3200 }
const COLIS = { ferme: 400, tombe: 1600, ouvre: 2400, fin: 3200 }
const VELO_MS = 2600
const TAPIS_MS = 3000

export const VOYAGES = {
  // Il s'assoit dans la cuillère, il regrette, il part.
  catapulte: {
    dureeMs: CATAPULTE.fin, estDuCiel: false, aUnSens: true,
    place: (t, de, chez) => {
      const p = part(t, CATAPULTE.arme, CATAPULTE.vole)

      return aller(p, de, chez, Math.min(7, Math.max(1.5, chez.y)) * 0.9)
    },
    allure: t =>
      t < CATAPULTE.arme
        ? { dy: -2.2 * part(t, 100, 400), dx: 3 * part(t, 100, 400), haut: 0.95, rx: -1, yeux: t > 500 ? 1.5 : 1, gauche: 0.5, droit: 0.5, pattes: [1, 1, 1, 1] }
        : t < CATAPULTE.vole
          ? { yeux: 1.7, rx: -1.2, haut: 1.08, large: 0.94, gauche: 3, droit: 2.4 + onde(t, 130), pattes: marche(t, 140, 1.8) }
          : { haut: 0.78 + 0.22 * part(t, CATAPULTE.vole, 2200), large: 1.1 - 0.1 * part(t, CATAPULTE.vole, 2200), sourit: t > 2050 },
    derriere: (t, _, loin) => {
      const p = part(t, CATAPULTE.arme, CATAPULTE.arme + 130)
      const tremble = t > 500 && t < CATAPULTE.arme ? 0.3 * onde(t, 60) : 0
      // Le bras : baissé à droite, puis levé d'un coup.
      const bout = { x: entre(20, 9, p) + tremble, y: entre(13.4, -1.5, p) }
      const dessin: Pixel[] = [
        [4, 14.2, 15, 1.2, BOIS], ...[5, 16.6].flatMap((x): Pixel[] => [...rond(x, 15, 1.3, '#5b3420')]),
        ...trait(6.4, 14, 8.6, 8.8, 0.9, BOIS), ...trait(11, 14, 8.8, 8.8, 0.9, BOIS),
        ...trait(7.2, 13.2, bout.x, bout.y, 0.9, '#a5744a'),
        [bout.x - 2.4, bout.y - 0.1, 5, 1, '#6b4630'], [bout.x + 2, bout.y - 1, 0.8, 1.2, '#6b4630'],
      ]

      return decaler(passer(dessin, t, CATAPULTE.arme + 700, [11, 16]), loin.x, loin.y)
    },
    devant: t => poussiere(part(t, CATAPULTE.vole, CATAPULTE.fin), 10, 4, 6),
  },

  // La sonnette marche. Les freins, non.
  velo: {
    dureeMs: VELO_MS, estDuCiel: false, aUnSens: true,
    place: (t, de, chez) => aller(doux(part(t, 250, VELO_MS - 350)), de, chez),
    allure: t => {
      const roule = Math.min(1, t / 250, (VELO_MS - t) / 250)

      return { dy: -3.4 * roule, rx: -1.2, sourit: t % 900 > 500, gauche: 0.4, droit: -0.4, haut: 1 + 0.02 * onde(t, 220), dx: 0.25 * onde(t, 260), pattes: [1.5 * bond(t, 260), 1.5 * bond(t + 130, 260), 1.5 * bond(t, 260), 1.5 * bond(t + 130, 260)] }
    },
    devant: t => {
      const roue = (x: number): Pixel[] => [
        ...Array.from({ length: 12 }, (_, i): Pixel => {
          const angle = (i / 12) * 2 * Math.PI

          return [x + 2.9 * Math.cos(angle) - 0.45, 13 + 2.6 * Math.sin(angle) - 0.45, 0.9, 0.9, '#6a7486']
        }),
        // Les rayons tournent.
        ...[0, 1, 2].map((i): Pixel => {
          const angle = -t / 90 + (i * 2 * Math.PI) / 3

          return [x + 1.5 * Math.cos(angle) - 0.35, 13 + 1.4 * Math.sin(angle) - 0.35, 0.7, 0.7, GRIS]
        }),
      ]
      const sonne = t % 900 < 260

      return passer(
        [
          ...roue(3), ...roue(17),
          ...trait(3, 13, 5, 8.6, 0.6, ROUGE), ...trait(5.2, 10, 11, 13, 0.6, ROUGE), ...trait(11, 13, 17, 13, 0.6, ROUGE), ...trait(11, 13, 13.6, 10, 0.6, ROUGE),
          [3.4, 8, 2.6, 0.7, NOIR], [2.2, 7.3, 1.1, 1, JAUNE],
          ...(sonne ? [...etoile(0.4, 6, JAUNE, 0.6), ...etoile(2.6, 4.6, JAUNE, 0.5)] : []),
          ...[0, 1, 2].map((i): Pixel => [20.5 + ((t / 30 + i * 2.3) % 6), 10 + i * 1.8, 1.8, 0.35, 'rgba(235,240,248,0.5)']),
        ],
        t, VELO_MS, [10, 16],
      )
    },
  },

  // Il passe par dessous. On suit la bosse.
  taupe: {
    dureeMs: TAUPE.fin, estDuCiel: false,
    place: (t, de, chez) => aller(doux(part(t, TAUPE.creuse, TAUPE.sort)), de, chez),
    allure: t =>
      t < TAUPE.creuse
        ? { dy: 17 * part(t, 180, TAUPE.creuse) ** 1.5, dx: 0.7 * onde(t, 70), gauche: -1 + 2 * onde(t, 110), droit: -1 - 2 * onde(t, 110), yeux: 0.6 }
        : t < TAUPE.sort
          ? { dy: 17 }
          : { dy: 17 * (1 - part(t, TAUPE.sort, 2200)) - 2.6 * Math.sin(part(t, 2100, 2420) * Math.PI), yeux: 1.3, sourit: t > 2250, gauche: 2.4 * pendant(t, 2000, 2550), droit: 2.4 * pendant(t, 2000, 2550) },
    corps: (_, dessin) => couper(dessin, -40, 15.6),
    devant: (t, a) => {
      const bosse = Math.min(1, t / 250) * (1 - part(t, 2250, TAUPE.fin))
      const file = t > TAUPE.creuse && t < TAUPE.sort
      const h = (file ? 2.6 + 0.6 * bond(t, 130) : 1.7) * bosse
      const terre: Pixel[] = [[4, 16 - h * 0.5, 12, h * 0.5, '#6b4630'], [5.4, 16 - h * 0.8, 9.2, h * 0.8, '#7a5236'], [7.4, 16 - h, 5.2, h, '#8a5a3c']]

      return [
        ...terre,
        ...(t > 120 && t < 800 ? gerbe(8, ((t - 120) % 340) / 340, 10, 14.6, 7, 4, ['#8a5a3c', '#6b4630', '#a5744a'], 1.2) : []),
        ...(file ? [...gerbe(4, (t % 300) / 300, 10, 14, 3.5, 2, ['#8a5a3c', '#a5744a'], 0.9), [9.2 + 0.4 * onde(t, 200), 16 - h - 1.4, 1.6, 1.5, '#35c46a'] as Pixel] : []),
        ...gerbe(10, part(t, TAUPE.sort, 2500), 10, 14, 8, 5, ['#8a5a3c', '#6b4630', '#a5744a'], 1.3),
        ...(t > 2120 ? decaler(placer(CASQUE_MINE, 4.8, 2.6, 1.3), a.dx, a.dy).map(([x, y, l, k, c]): Pixel => [x, y, l, k * (1 - part(t, 2420, TAUPE.fin)), c]) : []),
      ]
    },
  },

  // Les pattes arrivent d'abord. Le reste a pris la correspondance.
  teleport: {
    dureeMs: TELE.fin, estDuCiel: false,
    place: (t, de, chez) => (t < TELE.part ? { ...de } : { ...chez }),
    allure: t =>
      t < TELE.part
        ? { yeux: 1.3, gauche: 1.6, droit: 1.6, haut: 1 + 0.05 * part(t, 300, TELE.part) }
        : t < TELE.recolle
          ? { yeux: 1.6, rx: t < 1900 ? 1.2 * onde(t, 700) : -0.6, ry: t < 1900 ? 0 : 1.2, gauche: 1.4 * bond(t, 300), droit: 1.4 * bond(t + 150, 300), pattes: marche(t, 260, 1.4) }
          : { sourit: true, haut: 0.84 + 0.16 * part(t, TELE.recolle, 2750), large: 1.08 - 0.08 * part(t, TELE.recolle, 2750), droit: 2.4 * pendant(t, 2650, TELE.fin, 120) },
    corps: (t, dessin) => {
      if (t < TELE.part) {
        // Il s'efface par tranches.
        const p = part(t, 250, TELE.part)

        return Array.from({ length: 9 }, (_, i) => i).flatMap(i => (p * 9 > ((i * 4) % 9) + 1 ? [] : decaler(couper(dessin, i * 2 - 2, i * 2), p * 1.6 * onde(t + i * 130, 120), 0)))
      }
      const bas = couper(dessin, 10.4, 16)
      const haut = couper(dessin, -40, 10.4)
      const k1 = part(t, TELE.jambes - 100, TELE.jambes + 120)
      const k2 = part(t, TELE.tete - 100, TELE.tete + 120)
      const q = part(t, 2150, TELE.recolle)
      // Les pattes se promènent ; le haut flotte à côté, puis saute dessus.
      const promene = 1.4 * onde(t - TELE.jambes, 900) * (1 - part(t, 1900, 2200))
      const ecart = entre(11.5, 0, doux(q))
      const hauteur = entre(-1.6 + 0.6 * onde(t, 500), 0, q) - 16 * q * (1 - q)

      return t >= TELE.recolle ? dessin : [...grandir(decaler(bas, promene, 0), k1, [10, 16]), ...(k2 > 0 ? grandir(decaler(haut, ecart, hauteur), k2, [10 + ecart, 6]) : [])]
    },
    devant: t => {
      const eclat = (de: number, x: number, y: number) => {
        const p = part(t, de, de + 450)

        return p <= 0 || p >= 1 ? [] : [0, 1, 2, 3, 4, 5].flatMap((i): Pixel[] => etoile(x + (2 + 7 * p) * Math.cos(i * 1.05), y + (2 + 6 * p) * Math.sin(i * 1.05), i % 2 === 0 ? '#9fe0ff' : BLANC, 0.9 * (1 - p)))
      }
      const halo = pendant(t, 100, TELE.part + 50, 250)

      return [
        ...(halo > 0 ? [0, 1, 2, 3].map((i): Pixel => [3 - 1 * halo, 15.5 - ((t / 40 + i * 4.5) % 18), 16, 0.6, `rgba(159,224,255,${(0.7 * halo).toFixed(2)})`]) : []),
        ...eclat(TELE.part, 10, 9), ...eclat(TELE.jambes - 60, 10, 14), ...eclat(TELE.tete - 60, 21, 7), ...eclat(TELE.recolle, 10, 10),
      ]
    },
  },

  // À ce rythme-là, il sera rentré mardi. Ah, non : il a un moteur.
  escargot: {
    dureeMs: ESCARGOT_MS.fin, estDuCiel: false, aUnSens: true,
    place: (t, de, chez) => aller(0.06 * part(t, 200, ESCARGOT_MS.traine) + 0.94 * part(t, ESCARGOT_MS.traine, ESCARGOT_MS.turbo) ** 1.4, de, chez),
    allure: t => {
      const monte = Math.min(1, t / 250, (ESCARGOT_MS.fin - t) / 200)

      return t < ESCARGOT_MS.traine
        ? { dy: -5.1 * monte, dx: 1.5 * monte, yeux: t > 500 && t < 1300 ? 0.35 : 1, rx: -0.8, ry: 0.4, gauche: -0.6, droit: -0.6, haut: 0.95 + 0.02 * onde(t, 700), pattes: [1.4, 1.4, 1.4, 1.4] }
        : { dy: -5.1 * monte + 0.3 * onde(t, 60), dx: (1.5 + 1.2 * pendant(t, ESCARGOT_MS.traine, ESCARGOT_MS.turbo)) * monte, yeux: 1.7, rx: -1.3, gauche: 2.8, droit: 2.8 + 0.6 * onde(t, 90), large: 1.02, pattes: [1.4, 1.4, 1.4, 1.4] }
    },
    devant: t => {
      const turbo = pendant(t, ESCARGOT_MS.traine - 150, ESCARGOT_MS.turbo + 100, 120)
      const ondule = t < ESCARGOT_MS.traine ? 0.3 * onde(t, 700) : 0

      return passer(
        [
          ...placer(ESCARGOT, 1.6 + ondule, 8, 0.89),
          ...(turbo > 0
            ? ([[14.6, 11.4, 2, 2, ACIER], [16.6, 11.6, (3 + 1.5 * bond(t, 70)) * turbo, 1.6, '#ff9a2e'], [16.6, 12, (1.8 + bond(t, 50)) * turbo, 0.8, '#ffe680'], ...[0, 1, 2].map((i): Pixel => [20 + ((t / 14 + i * 4) % 9), 9.5 + i * 2.2, 3, 0.4, 'rgba(235,240,248,0.55)'])] as Pixel[])
            : [[16, 15.5, 5 * part(t, 300, 1300), 0.5, 'rgba(200,240,210,0.6)'] as Pixel]),
          // Ses lunettes de course.
          ...(turbo > 0 ? ([[2.2, 10.5, 3, 1.1, NOIR], [2.5, 10.7, 0.8, 0.5, '#19c8ff']] as Pixel[]) : []),
        ],
        t, ESCARGOT_MS.fin, [10, 16],
      )
    },
  },

  // Enlevé, examiné, rendu.
  soucoupe: {
    dureeMs: SOUCOUPE.fin, estDuCiel: true, marge: 3.4,
    place: (t, de, chez) => {
      const haut = Math.max(0, chez.y - 2.6)
      const p = doux(part(t, 300, SOUCOUPE.chez))

      return { x: entre(de.x, chez.x, p), y: t < SOUCOUPE.chez ? entre(de.y, haut, p) : entre(haut, chez.y, doux(part(t, SOUCOUPE.chez, SOUCOUPE.pose))) }
    },
    allure: t =>
      t < SOUCOUPE.pose
        ? { yeux: 1.5, rx: 0.9 * onde(t, 900), dx: 0.5 * onde(t, 800), gauche: 1.2 + 0.8 * onde(t, 700), droit: 1.2 - 0.8 * onde(t, 700), pattes: marche(t, 500, 1.2), haut: 1.03 }
        : { ry: -1.1, droit: 2.8 + 0.7 * onde(t, 260), sourit: t > 3100, haut: 1 - 0.08 * pendant(t, SOUCOUPE.pose, 3150, 90) },
    derriere: t => {
      const rayon = pendant(t, 380, SOUCOUPE.pose + 120, 180)

      return rayon <= 0 ? [] : [0, 1, 2, 3].map((i): Pixel => [6 - i * 1.5, -3.4 + i * 4.9, 8 + i * 3, 4.9, `rgba(150,255,170,${(rayon * (0.3 - i * 0.04 + 0.05 * onde(t, 160))).toFixed(2)})`])
    },
    devant: t => {
      const arrive = doux(part(t, 0, SOUCOUPE.la))
      const repart = part(t, SOUCOUPE.pose + 120, SOUCOUPE.fin) ** 2
      const dessin: Pixel[] = [
        ...rond(10, -6.4, 3.4, 'rgba(160,225,255,0.55)'), ...placer(ALIEN, 7.9, -8.7, 0.6),
        [3, -5.9, 14, 1, '#aeb9ca'], [0.6, -5, 18.8, 1.4, '#8b97a8'], [4, -3.7, 12, 0.9, '#6a7486'],
        ...[1.8, 5.6, 9.4, 13.2, 17].map((x, i): Pixel => [x, -4.8, 1.1, 0.9, (Math.floor(t / 130) + i) % 3 === 0 ? BLANC : (VIF[i] ?? BLANC)]),
      ]

      return grandir(decaler(dessin, 26 * (1 - arrive) + 30 * repart + 0.4 * onde(t, 700), -12 * (1 - arrive) - 16 * repart), 1 - 0.7 * repart, [10 + 30 * repart, -5 - 16 * repart])
    },
  },

  // Très digne. Jusqu'à ce que le tapis se roule.
  tapis: {
    dureeMs: TAPIS_MS, estDuCiel: true, aUnSens: true,
    place: (t, de, chez) => {
      const p = doux(part(t, 200, 2500))

      return { x: entre(de.x, chez.x, p), y: entre(de.y, chez.y, p) - Math.min(3.4, Math.max(0, chez.y * 0.5)) * Math.sin(p * Math.PI) - 0.35 * Math.sin(p * Math.PI) * onde(t, 620) }
    },
    allure: t =>
      t < 2500
        ? { dy: -0.5 * Math.min(1, t / 250), sourit: t > 500, rx: -0.9, gauche: 0.4 + 0.3 * onde(t, 620), droit: 0.4 - 0.3 * onde(t, 620), haut: 0.97, pattes: [1.5, 1.5, 1.5, 1.5] }
        : { dy: -0.5 * (1 - part(t, 2500, 2650)), ry: 1, yeux: 1.2, haut: 1 - 0.08 * pendant(t, 2600, 2850, 80) },
    devant: (t, a) => {
      // Il ondule, puis il se roule tout seul.
      const roule = part(t, 2550, TAPIS_MS)
      const n = 11
      const bandes = Array.from({ length: n }, (_, i): Pixel => [-1 + i * 2, 14.3 + 0.55 * Math.sin(t / 110 + i * 0.75) * (1 - roule), 2.05, 1.2, i % 3 === 0 ? '#ffc93c' : i % 3 === 1 ? '#8a3b9a' : '#b0357a']).filter((_, i) => i < n * (1 - roule) + 0.5)
      const bout = -1 + n * 2 * (1 - roule)

      return grandir(
        [
          ...bandes,
          ...(roule > 0 ? [...rond(bout, 15.2 - 1.1 * roule, 1 + 0.5 * roule, '#8a3b9a'), [bout - 0.3, 14.9 - 1.1 * roule, 0.7, 0.7, '#ffc93c'] as Pixel] : ([[-2, 14.6 + 0.5 * Math.sin(t / 110), 1, 0.3, '#ffc93c'], [-2, 15.2 + 0.5 * Math.sin(t / 110), 1, 0.3, '#ffc93c'], [21, 14.6 + 0.5 * Math.sin(t / 110 + 8), 1, 0.3, '#ffc93c'], [21, 15.2 + 0.5 * Math.sin(t / 110 + 8), 1, 0.3, '#ffc93c']] as Pixel[])),
          // Un turban, pour la dignité.
          ...(t < 2600 ? ([[4.6 + a.dx, 4 + a.dy, 10.8, 1.6, BLANC], [6 + a.dx, 2.9 + a.dy, 3, 1.2, BLANC], [11 + a.dx, 2.9 + a.dy, 3, 1.2, BLANC], [9.3 + a.dx, 4.2 + a.dy, 1.4, 1.2, '#e5484d']] as Pixel[]) : []),
        ],
        doux(borner(Math.min(t / 260, (TAPIS_MS - t) / 180), 0, 1)),
        [10, 15],
      )
    },
  },

  // Il avait commandé un aigle.
  pigeon: {
    dureeMs: PIGEON_MS.fin, estDuCiel: true, marge: 3.4, aUnSens: true,
    place: (t, de, chez) => {
      const haut = Math.max(0, chez.y - 1.8)
      const p = doux(part(t, 250, PIGEON_MS.chez))
      const tombe = part(t, PIGEON_MS.lache, 2600)

      return { x: entre(de.x, chez.x, p), y: t < PIGEON_MS.lache ? entre(de.y, haut, p) + 0.3 * onde(t, 320) * Math.sin(p * Math.PI) : entre(haut, chez.y, tombe * tombe) }
    },
    allure: t =>
      t < PIGEON_MS.lache
        ? { dy: 0.6 * onde(t, 320), yeux: 1.3, ry: t < 900 ? -1.1 : 0.3, rx: -0.6, gauche: -0.4 + 0.5 * onde(t, 500), droit: -0.4 - 0.5 * onde(t, 500), haut: 1.07, large: 0.96, pattes: marche(t, 500, 1.1) }
        : t < 2600
          ? { yeux: 1.7, gauche: 3, droit: 3, pattes: marche(t, 110, 1.6) }
          : { haut: 0.8 + 0.2 * part(t, 2600, 2850), large: 1.1 - 0.1 * part(t, 2600, 2850), yeux: 0.7, ry: -0.8 },
    devant: (t, a) => {
      const arrive = doux(part(t, 0, PIGEON_MS.la))
      const repart = part(t, PIGEON_MS.lache + 60, PIGEON_MS.fin) ** 1.5
      const bat = onde(t, 180)
      const x = 2.6 + 24 * (1 - arrive) - 24 * repart
      const y = -7.6 + a.dy * 0.5 - 10 * (1 - arrive) - 14 * repart
      // Retourné : le bec vers la gauche, comme lui.
      const oiseau = placer(PIGEON, 0, 0, 1).map(([px, py, l, h, c]): Pixel => [15 - px - l, py, l, h, c])
      const aile: Pixel[] = bat > 0 ? [[5.5, -2.6 * bat + 1, 4.6, 2.6 * bat + 1.6, '#c9d2de'], [7.5, -4 * bat + 1, 2.6, 2, '#c9d2de']] : [[5.5, 2.6, 4.6, 1.4 - 2.4 * bat, '#c9d2de'], [7.5, 3.6 - 2 * bat, 2.6, 1, '#c9d2de']]
      const goutte = (t % 500) / 500

      return [
        ...decaler([...oiseau, ...aile], x, y),
        // Il peine. Ça se voit.
        ...(t > 500 && t < PIGEON_MS.lache ? ([[x + 1 - 1.5 * goutte, y + 0.5 - 1.5 * goutte + 4 * goutte * goutte, 0.7, 1, '#7fd4ff'], [x + 13 + 1.5 * goutte, y + 0.5 - 1.5 * goutte + 4 * goutte * goutte, 0.7, 1, '#7fd4ff']] as Pixel[]) : []),
        ...(t > 2450 ? ([[12 + 1.5 * onde(t, 420), 1 + 8 * part(t, 2450, PIGEON_MS.fin), 1.8, 0.6, '#c9d2de']] as Pixel[]) : []),
      ]
    },
  },

  // Sous-sol : claviers, tapis de souris, maison.
  ascenseur: {
    dureeMs: ASCENSEUR.fin, estDuCiel: true, marge: 2.4, finitAPied: true,
    place: (t, de, chez) => aller(doux(part(t, ASCENSEUR.la, ASCENSEUR.bas)), de, { x: de.x, y: chez.y }),
    allure: t =>
      t < ASCENSEUR.bas
        ? { ry: -0.9, rx: 0.8 * onde(t, 1500), gauche: -0.6, droit: -0.6, pattes: [0, 0, 0, 0.8 * bond(t, 240)] }
        : { sourit: t > ASCENSEUR.ouvre, yeux: 1, rx: -0.8, gauche: -0.4, droit: 2.2 * pendant(t, ASCENSEUR.ouvre, 2700), haut: 1 + 0.03 * bond(t, 240) },
    derriere: t => {
      const monte = -30 * part(t, 2500, ASCENSEUR.fin) ** 2

      return decaler(passer([[2, -2, 16, 18, '#3a4150'], [9.7, -42, 0.6, 40, ACIER]], t, 99_999, [10, -6], 300), 0, monte)
    },
    devant: t => {
      const ouvert = doux(part(t, ASCENSEUR.bas + 80, ASCENSEUR.ouvre))
      const monte = -30 * part(t, 2500, ASCENSEUR.fin) ** 2
      const l = 7 * (1 - ouvert)
      const fleche = Math.floor(t / 260) % 2 === 0
      // Une vitre dans chaque porte : on voit ses yeux.
      const porte = (x: number): Pixel[] => (l < 0.1 ? [] : [[x, 0, l, 6, '#a9b5c6'], [x, 10.6, l, 5.4, '#a9b5c6'], [x, 6, l * 0.2, 4.6, '#a9b5c6'], [x + l * 0.8, 6, l * 0.2, 4.6, '#a9b5c6'], [x + l * 0.2, 6, l * 0.6, 4.6, 'rgba(160,225,255,0.28)']])
      const cabine: Pixel[] = [
        ...porte(3), ...porte(17 - l),
        [1.4, -3.4, 17.2, 3.4, '#6a7486'], [1.4, -3.4, 1.6, 19.4, '#6a7486'], [17, -3.4, 1.6, 19.4, '#6a7486'], [1.4, 15.3, 17.2, 0.9, '#6a7486'],
        [8, -2.8, 4, 2, NOIR], ...(t < ASCENSEUR.bas ? (fleche ? ([[9.2, -2.5, 1.6, 0.6, ROUGE], [9.7, -1.9, 0.6, 0.6, ROUGE]] as Pixel[]) : []) : ([[9.2, -2.3, 1.6, 1, '#35c46a']] as Pixel[])),
      ]

      return decaler(passer(cabine, t, 99_999, [10, -6], 300), 0, monte)
    },
  },

  // Aaaah-aaaah-AAAH. Le mur.
  liane: {
    dureeMs: LIANE.fin, estDuCiel: true, aUnSens: true,
    place: (t, de, chez) => {
      // Un pendule qui s'épuise : il passe devant chez lui, rebondit contre le bord, et finit par y être.
      const p = part(t, 0, 2700)
      const q = Math.abs(Math.cos(p * 2.5 * Math.PI)) * (1 - p) ** 1.2
      const leve = Math.min(chez.y, 3.2) * (1 - part(t, 2450, 2700))

      return { x: chez.x + (de.x - chez.x) * q, y: entre(chez.y - leve * (0.35 + 0.65 * q), de.y, q * (1 - part(t, 0, 900))) }
    },
    allure: t => {
      const p = part(t, 0, 2700)
      const choc = pendant(t, 480, 700, 60) + pendant(t, 1560, 1780, 60)

      return t < 2700
        ? { yeux: choc > 0.4 ? 0.2 : 1.4, large: 1 - 0.16 * choc, haut: 1.05, rx: -1.1, gauche: 1 + 0.8 * onde(t, 340), droit: 4.4, dx: 0.9 * onde(t, 1080) * (1 - p), pattes: marche(t, 260, 1.5) }
        : { haut: 0.82 + 0.18 * part(t, 2700, 2950), large: 1.08 - 0.08 * part(t, 2700, 2950), sourit: true, gauche: 2.2 * pendant(t, 2750, LIANE.fin, 120), droit: 2.2 * pendant(t, 2750, LIANE.fin, 120) }
    },
    devant: (t, a) => {
      const penche = 9 * Math.sin(part(t, 0, 2700) * 5 * Math.PI) * (1 - part(t, 0, 2700))
      const leve = 26 * part(t, 2700, LIANE.fin) ** 2
      const pied = { x: 17 + a.dx, y: 7 + (t < 2700 ? 0 : -2) - leve }

      return [
        ...trait(pied.x, pied.y, pied.x + penche, -24 - leve, 0.9, '#4f8f3a'),
        ...[0.15, 0.4, 0.65].map((p, i): Pixel => [pied.x + penche * p + (i % 2 === 0 ? 0.4 : -2), pied.y - (24 + pied.y) * p, 1.7, 0.8, '#6fc04f']),
        // Le pagne, indispensable.
        ...(t < 2950 ? ([[4 + a.dx, 11.4 + a.dy, 12, 1.5, '#c98a4b'], ...[4.6, 7.4, 10.2, 13].map((x, i): Pixel => [x + a.dx, 12.7 + a.dy, 1.6, 1 + (i % 2) * 0.5, '#a5744a'])] as Pixel[]) : []),
        ...(pendant(t, 480, 760, 60) > 0 ? [...etoile(0.6, 4, JAUNE, 0.8), ...etoile(1.4, 12, JAUNE, 0.8)] : []),
      ]
    },
  },

  // Livré. Ne pas secouer. Trop tard.
  colis: {
    dureeMs: COLIS.fin, estDuCiel: true, marge: 1,
    place: (t, de, chez) => {
      const p = part(t, COLIS.ferme, COLIS.tombe)

      return { x: entre(de.x, chez.x, doux(p)), y: entre(de.y, chez.y, p * p) }
    },
    allure: t =>
      t < COLIS.ouvre
        ? { dy: t < COLIS.ferme ? 0 : 1, yeux: 1.6, gauche: 1, droit: 1 }
        : { dy: 1 - part(t, COLIS.ouvre, 2500) - 4.5 * Math.sin(part(t, COLIS.ouvre, 2850) * Math.PI), sourit: true, gauche: 3 * pendant(t, COLIS.ouvre, 3050), droit: 3 * pendant(t, COLIS.ouvre, 3050), haut: 1.04 - 0.1 * pendant(t, 2850, 3050, 80) },
    // Fermé, il n'y a plus que son antenne.
    corps: (t, dessin) => {
      const ferme = part(t, 120, COLIS.ferme) * (1 - part(t, COLIS.ouvre, COLIS.ouvre + 60))

      return ferme <= 0 ? dessin : couper(dessin, -40, entre(16, 5.6, ferme))
    },
    devant: t => {
      const tombe = t > COLIS.ferme && t < COLIS.tombe
      const choc = pendant(t, COLIS.tombe, 1900, 60)
      const gigote = t > 1950 && t < COLIS.ouvre ? 0.5 * onde(t, 70) : tombe ? 0.4 * onde(t, 110) : 0
      const plie = part(t, 2700, COLIS.fin)
      const haut = 5.4 + 1.6 * choc
      const x = 2.4 - 0.6 * choc + gigote
      const l = 15.2 + 1.2 * choc
      const ouvre = part(t, COLIS.ouvre - 40, COLIS.ouvre + 120)
      const entier = Math.min(1, t / COLIS.ferme)
      const h = (16 - haut) * (t < COLIS.ferme ? entier : 1 - plie)
      const y = 16 - h
      const boite: Pixel[] = h < 0.3 ? [] : [
        [x, y, l, h, '#c99a5b'], [x, y, l, Math.min(h, 0.8), '#b5854a'], [x + l / 2 - 0.9, y, 1.8, Math.min(h, 4), '#e8d2a0'],
        ...(h > 8 ? ([[x + 2.3, y + 4.4, 0.8, 0.8, ROUGE], [x + 1.5, y + 5.2, 2.4, 0.8, ROUGE], [x + 0.7, y + 6, 4, 0.8, ROUGE], [x + 1.9, y + 6.8, 1.6, 1.8, ROUGE], [x + 10, y + 6, 3.6, 0.5, '#8a5a3c'], [x + 10, y + 7.2, 2.6, 0.5, '#8a5a3c']] as Pixel[]) : []),
        ...(ouvre > 0 ? ([[x - 3 * ouvre, y - 0.6, 3.4, 0.8, '#b5854a'], [x + l - 0.4, y - 0.6, 3.4 * ouvre, 0.8, '#b5854a']] as Pixel[]) : []),
      ]

      return [
        ...boite,
        ...poussiere(part(t, COLIS.tombe, 2000), 10, 4, 8),
        // Les petites billes de mousse.
        ...gerbe(14, part(t, COLIS.ouvre, 3000), 10, 6, 10, 7, [BLANC, '#eef6fc', '#dff3ff'], 1.3),
      ]
    },
  },
} satisfies Record<string, Voyage>

export type NomVoyage = keyof typeof VOYAGES
export const NOMS_VOYAGES = Object.keys(VOYAGES) as NomVoyage[]
export const estVoyage = (v: unknown): v is NomVoyage => typeof v === 'string' && Object.hasOwn(VOYAGES, v)
export const voyageDe = (v: NomVoyage): Voyage => VOYAGES[v]

/** Comme pour les objets : il part du repos, et il y revient. */
export const allureVoyage = (v: NomVoyage, t: number): Partial<Allure> => adoucir(VOYAGES[v].allure(t), Math.min(t / 160, (VOYAGES[v].dureeMs - t) / 160))
