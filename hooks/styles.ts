import type { ThemeMessageRule, ThemeStyle } from 'claude-code'

// L'habit des messages : chaque thème découpe les tiens dans un objet de son décor, une page de livre, un tapis, une planche
// sous la neige. Les réponses gardent leur mise en page, pour rester faciles à lire ; seuls leurs titres suivent le thème.
//
// Un dessin tient dans un carré de 60. L'app en garde les quatre coins, de 20 chacun, et étire ce qu'il y a entre eux : un
// ornement tient donc tout entier dans un coin, ou court le long d'un bord. Le milieu est uni, c'est là que sont les mots.

type Couleur = `#${string}`
/** Un tracé et sa couleur ; un trait, s'il a une épaisseur. */
type Trace = readonly [d: string, couleur: Couleur, epaisseur?: number]
type Habit = {
  encre: Couleur
  /** La couleur sous les mots. */
  fond: Couleur
  /** Un dessin, ou plusieurs à tour de rôle. */
  dessins: readonly (readonly Trace[])[]
  /** Entre le bord et les mots : en haut, à droite, en bas, à gauche. */
  marges?: readonly [number, number, number, number]
  /** Les bords se répètent au lieu de s'étirer : des franges, des vagues. */
  seRepete?: true
  ombre?: ThemeMessageRule['shadow']
  /** Posé un peu de travers, en degrés ; un par dessin. */
  penche?: readonly number[]
  police?: 'serif' | 'mono'
}

const COTE = 60
const COIN = 20

const boite = (x: number, y: number, l: number, h: number) => `M${x} ${y}H${x + l}V${y + h}H${x}Z`
const rond = (x: number, y: number, r: number) => `M${x - r} ${y}A${r} ${r} 0 1 0 ${x + r} ${y}A${r} ${r} 0 1 0 ${x - r} ${y}Z`
const losange = (x: number, y: number, r: number) => `M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`
/** Une plaque aux coins ronds ; les marges et les rayons tournent depuis en haut à gauche. */
function plaque([haut, droite, bas, gauche]: readonly [number, number, number, number], [a, b, c, d]: readonly [number, number, number, number]) {
  const [x, y, X, Y] = [gauche, haut, COTE - droite, COTE - bas]

  return `M${x + a} ${y}H${X - b}A${b} ${b} 0 0 1 ${X} ${y + b}V${Y - c}A${c} ${c} 0 0 1 ${X - c} ${Y}H${x + d}A${d} ${d} 0 0 1 ${x} ${Y - d}V${y + a}A${a} ${a} 0 0 1 ${x + a} ${y}Z`
}
const tour = (marge: number, rayon: number) => plaque([marge, marge, marge, marge], [rayon, rayon, rayon, rayon])
/** Une feuille, une goutte ou un pétale : une pointe en (x, y), l'autre en (X, Y), et un ventre plus ou moins rond. */
function feuille(x: number, y: number, X: number, Y: number, ventre: number) {
  const [mx, my, dx, dy] = [(x + X) / 2, (y + Y) / 2, (Y - y) * ventre, (x - X) * ventre]

  return `M${x} ${y}Q${mx + dx} ${my + dy} ${X} ${Y}Q${mx - dx} ${my - dy} ${x} ${y}Z`
}
const quatre = (x: number, y: number, dessin: (x: number, y: number) => string) => [dessin(x, y), dessin(COTE - x, y), dessin(COTE - x, COTE - y), dessin(x, COTE - y)].join('')

const HABITS: Record<string, Habit> = {
  // --- Calme.
  // Un écrin de velours, et son filet doré.
  bordeaux: { encre: '#ffe8e4', fond: '#3d1422', ombre: { y: 2, blur: 8, color: '#0006' }, dessins: [[[tour(0, 13), '#5a2133'], [tour(1, 12), '#3d1422'], [tour(4, 9), '#a8764266', 1], [quatre(6.6, 6.6, (x, y) => losange(x, y, 2.4)), '#c08a52']]] },
  // Rien ou presque : une lune, et deux étoiles.
  minuit: { encre: '#dfe4f5', fond: '#181b26', marges: [11, 30, 11, 18], dessins: [[[tour(0, 17), '#323849'], [tour(1, 16), '#181b26'], ['M50.5 9A6 6 0 1 0 55 18.2A5.2 5.2 0 0 1 50.5 9Z', '#9aa5c9'], [rond(43.6, 9.4, 0.7) + rond(45.6, 17.5, 0.5), '#9aa5c9']]] },
  // Une grosse goutte de cire, et deux petites qui s'en vont.
  lave: { encre: '#eef5ff', fond: '#1d4690', marges: [11, 20, 17, 20], dessins: [[['M20 2C8 2 1 9 1 24V34C1 46 7 53 17 53C22 53 24 54 27 54H40C48 54 59 49 59 36V24C59 9 52 1 40 2Z', '#1d4690'], ['M9 20C9 12 13 8.5 19 8.5C13.5 11 11.5 15 11.5 21Z', '#6ea5f7'], [rond(50, 54.6, 4.2) + rond(42.6, 57.4, 2), '#2f63bd']]] },
  // Des petits mots, un bout de ruban collant, un coin qui rebique.
  papier: {
    encre: '#2c2a25', fond: '#fdf8ea', penche: [-0.8, 0.6, -0.3], ombre: { y: 2, blur: 6, color: '#0004' }, marges: [15, 20, 12, 18],
    dessins: [
      [[boite(1, 4, 58, 55), '#fdf8ea'], ['M3 7.5L17 1L19.5 6L5.5 12.5Z', '#e7d48acc']],
      [['M1 4H59V49L49 59H1Z', '#fdf8ea'], ['M59 49H49V59Z', '#dccfae'], [boite(1, 4, 58, 1.6), '#9fbccb']],
      [['M1 5L9 3.4L18 5L42 4L51 5.6L59 4V59H1Z', '#fdf8ea'], [rond(53, 9.6, 2.2), '#4f7a94'], [rond(52.5, 9, 0.8), '#d5e4ec']],
    ],
  },
  // Un bout de toile, et des restes de peinture sur les bords.
  peintre: {
    encre: '#2a211b', fond: '#f7f0e3', police: 'serif', ombre: { y: 2, blur: 7, color: '#0004' }, marges: [13, 20, 13, 20],
    dessins: [
      [[tour(0, 3), '#d9c8ab'], [tour(1.2, 2), '#f7f0e3'], ['M2 3H17C19 5 13 6.2 10 6C8 9 6 8 5.4 12C4.6 15 2.6 14 2 11Z', '#c8603f'], ['M58 57H46C43 55.4 47 53.6 50 54C52 50.6 55 51.6 55.6 48C56.4 46 58 47 58 49Z', '#4f7fae'], [rond(43, 53.4, 1.1) + rond(56, 43, 0.9), '#4f7fae']],
      [[tour(0, 3), '#d9c8ab'], [tour(1.2, 2), '#f7f0e3'], ['M58 3H44C41 5 46 6.4 49.4 6C51 9.6 54 8 54.8 12.4C55.4 15 57.6 14 58 11Z', '#dca72f'], ['M2 57H15C18 55 13 53.6 10 54.2C8 51 6 52.6 5 49C4 46.4 2.4 47 2 49Z', '#4c9173'], [rond(19, 54.4, 1) + rond(4.4, 43.6, 0.8), '#4c9173']],
    ],
  },
  // L'eau claire, et l'écume en bas.
  lagon: { encre: '#f0fbff', fond: '#0b557d', marges: [10, 20, 16, 20], dessins: [[[tour(0, 20), '#0b557d'], ['M1.4 46C5 43 9 43 12 45.4C15 47.6 17 48 20 46.6C27 44 33 44 40 46.6C43 48 46 47.6 49 45.4C52 43 56 44 58.6 46C56.6 54 50 60 40 60H20C10 60 3.4 54 1.4 46Z', '#1683b3'], ['M4.4 51.6C8 49.6 11 50 14 51.6C16 52.8 18 53 20 52.6H40C44 53 46 52 49 50.6C52 49.6 54 50.4 55.8 51.4C52 57 46 60 40 60H20C13 60 7 56.6 4.4 51.6Z', '#45b3d3'], [rond(50.6, 9.6, 2.6), '#2f93bf'], [rond(50, 8.8, 0.8), '#c9f1fb']]] },
  // Une feuille, avec ses nervures.
  foret: { encre: '#eefbe9', fond: '#1f4d33', marges: [12, 20, 12, 20], dessins: [[[plaque([0, 0, 0, 0], [3, 20, 3, 20]), '#33704c'], [plaque([1.2, 1.2, 1.2, 1.2], [2.4, 19, 2.4, 19]), '#1f4d33'], ['M3 3C9 7 13 10 18 18M8 6.4C8.4 9 8 11 6.6 13.6M12 9.8C12.4 12 12.2 14 11.4 16.4M7.6 6.2C10 6 12 6 15 4.8M11.6 9.6C14 9.4 16 9 18.6 8', '#4f9168', 1], ['M57 57C51 53 47 50 42 42M52 53.6C51.6 51 52 49 53.4 46.4M52.4 53.8C50 54 48 54 45 55.2', '#4f9168', 1]]] },
  // Un coquillage festonné.
  corail: { encre: '#fff1ea', fond: '#86361f', marges: [13, 20, 13, 20], dessins: [[[`${plaque([3, 3, 3, 3], [13, 13, 13, 13])}`, '#86361f'], ...[6, 14].flatMap((v): Trace[] => [[[rond(v, 6.4 + (v - 6) * -0.3, 4.4), rond(60 - v, 6.4 + (v - 6) * -0.3, 4.4), rond(v, 53.6 + (v - 6) * 0.3, 4.4), rond(60 - v, 53.6 + (v - 6) * 0.3, 4.4)].join(''), '#86361f']]), [rond(4.4, 14, 4.2) + rond(55.6, 14, 4.2) + rond(4.4, 46, 4.2) + rond(55.6, 46, 4.2), '#86361f'], [tour(6.4, 9), '#e58a6a88', 1], [quatre(9, 9, (x, y) => rond(x, y, 1.3)), '#f5b79d']]] },
  // Du miel, et trois alvéoles.
  ambre: { encre: '#fff2d6', fond: '#6b430b', marges: [12, 30, 12, 18], dessins: [[[tour(0, 15), '#a87316'], [tour(1.2, 14), '#6b430b'], ...([[49.4, 7], [53.4, 14], [45.4, 14]] as const).map(([x, y]): Trace => [`M${x} ${y - 4.2}L${x + 3.6} ${y - 2.1}V${y + 2.1}L${x} ${y + 4.2}L${x - 3.6} ${y + 2.1}V${y - 2.1}Z`, x === 49.4 ? '#e0a02a' : '#a06c16'])]] },
  // Un ruban de soie, les bouts en flamme.
  prune: { encre: '#fbeeff', fond: '#56298a', marges: [12, 26, 12, 26], dessins: [[['M0 8H14V58H0L8 33Z', '#3a1863'], ['M60 8H46V58H60L52 33Z', '#3a1863'], [boite(8, 2, 44, 50), '#56298a'], ['M8 52H14V58Z', '#25103f'], ['M52 52H46V58Z', '#25103f'], [`${boite(8, 4.4, 44, 1)}${boite(8, 48.6, 44, 1)}`, '#c58be0']]] },

  // --- Au fil des heures.
  // La colline, avec de l'herbe au pied et une fleur.
  colline: { encre: '#effaf2', fond: '#1d4c4a', marges: [11, 20, 19, 20], dessins: [[[plaque([0, 0, 4, 0], [16, 16, 10, 10]), '#1d4c4a'], ['M0 50C6 45 13 45 20 48H40C47 45 54 45 60 50V54C60 58 58 60 54 60H6C2 60 0 58 0 54Z', '#3f8a55'], ['M5 48L6.4 41L8 47.4M10 46.6L12.4 40.6L13 46.4M46 46.8L47 41.4L49 46.4', '#5cab6b', 1.4], ['M53.6 50V45', '#5cab6b', 1.2], [rond(53.6, 42, 1.4) + rond(51.8, 43.8, 1.4) + rond(55.4, 43.8, 1.4), '#f5d76e']]] },
  // Un toit de tuiles, une fenêtre encore allumée.
  toits: { encre: '#f2f0ff', fond: '#2b3557', marges: [21, 20, 11, 18], dessins: [[[boite(3, 10, 54, 50), '#2b3557'], ['M0 12L5 0H55L60 12Z', '#a9543a'], ['M0 12H60V14.4H0Z', '#7c3a27'], ['M3.4 4.2H56.6M1.6 8.2H58.4', '#c8704a', 0.9], ['M8 0.6L7 4M14 0.6L13.4 4M10.4 4.6L9.6 8M17 4.6L16.6 8M6 8.6L5 12M13 8.6L12.4 12M52 0.6L53 4M46 0.6L46.6 4M49.6 4.6L50.4 8M43 4.6L43.4 8M54 8.6L55 12M47 8.6L47.6 12', '#c8704a', 0.9], [boite(49, 48, 5.4, 7), '#f7c869'], ['M51.7 48V55M49 51.5H54.4', '#2b3557', 0.9]]] },

  // --- Nature.
  // Un nuage, vraiment.
  nuages: { encre: '#26407c', fond: '#ffffff', marges: [13, 22, 13, 22], ombre: { y: 3, blur: 10, color: '#3a55a055' }, dessins: [[[boite(8, 6, 44, 48), '#ffffff'], [`${rond(10, 15, 9)}`, '#ffffff'], [rond(20, 9.4, 8.6), '#ffffff'], [rond(8.4, 30, 8), '#ffffff'], [rond(10, 46, 9), '#ffffff'], [rond(19, 52, 7.6), '#ffffff'], [rond(40, 10, 9), '#ffffff'], [rond(50, 16, 9), '#ffffff'], [rond(51.6, 30, 8), '#ffffff'], [rond(50, 45, 9), '#ffffff'], [rond(41, 52, 7.6), '#ffffff'], ['M9 50.6C12 54.6 17 56 21 54.6M39 54.6C44 56.4 49 54 51.6 50', '#c9d6f3', 1.4]]] },
  // Une étiquette de grenier, et un épi glissé dessous.
  ble: {
    encre: '#3f2a11', fond: '#ecd39c', police: 'serif', ombre: { y: 2, blur: 7, color: '#0005' }, marges: [12, 30, 12, 20],
    dessins: [[['M8 2H52L59 10V50L52 58H8L1 50V10Z', '#c49a55'], ['M8.6 3.4H51.4L57.6 10.6V49.4L51.4 56.6H8.6L2.4 49.4V10.6Z', '#ecd39c'], [rond(7.4, 12, 2.4), '#a87c3c'], [rond(7.4, 12, 1.2), '#5d3f18'], ['M44 56C46 52 48 49 51 45.6', '#9a6b22', 1.3], [[[45.6, 53, 41.4, 50], [46.6, 51.6, 51.6, 52], [47.6, 49.8, 44, 46.2], [48.8, 48.4, 54, 48], [50, 46.6, 47.8, 42], [51, 45.6, 55, 42.4]].map(([x = 0, y = 0, X = 0, Y = 0]) => feuille(x, y, X, Y, 0.3)).join(''), '#c98a24']]],
  },
  // Du papier de riz entre deux bambous.
  jardin: { encre: '#21352b', fond: '#f3f0e4', police: 'serif', ombre: { y: 2, blur: 7, color: '#0004' }, marges: [17, 20, 17, 20], dessins: [[[boite(4, 4, 52, 52), '#f3f0e4'], [plaque([1, 0, 52, 0], [3, 3, 3, 3]), '#6a9a5a'], [plaque([52, 0, 1, 0], [3, 3, 3, 3]), '#6a9a5a'], [boite(2, 2.2, 56, 1.4) + boite(2, 53.2, 56, 1.4), '#93bf7c'], [boite(14, 0.6, 1.6, 7.8) + boite(45, 0.6, 1.6, 7.8) + boite(10, 51.6, 1.6, 7.8) + boite(49, 51.6, 1.6, 7.8), '#4a7440'], [feuille(50, 9, 42, 17, 0.25) + feuille(51, 9, 52, 19, 0.22), '#7fae69']]] },
  // Un papier rose, une branche dans le coin et ses pétales.
  cerisier: {
    encre: '#5b2039', fond: '#fdeaf0', police: 'serif', ombre: { y: 2, blur: 8, color: '#7a2a4a44' }, marges: [13, 24, 13, 20],
    dessins: [
      [[plaque([0, 0, 0, 0], [20, 6, 20, 6]), '#f0b9cb'], [plaque([1.1, 1.1, 1.1, 1.1], [19, 5, 19, 5]), '#fdeaf0'], ['M59 3C53 4 49 7 42.4 6.4M52 5.4C51.6 9 53 12 54.6 15', '#8a5650', 1.5], ...fleur(47.4, 7.6, 3.3), ...fleur(54, 15, 2.8), [feuille(8, 50, 14, 54.4, 0.35), '#ee9ab8']],
      [[plaque([0, 0, 0, 0], [6, 20, 6, 20]), '#f0b9cb'], [plaque([1.1, 1.1, 1.1, 1.1], [5, 19, 5, 19]), '#fdeaf0'], ['M59 57C53 56 49 53 43 53.8M52 54.6C51.6 51 53 48.4 54.6 45.6', '#8a5650', 1.5], ...fleur(48.6, 52.6, 3.2), ...fleur(54.4, 45.4, 2.7), [feuille(46, 5, 52, 8.4, 0.35), '#ee9ab8']],
    ],
  },
  // Une feuille morte, et deux autres qui se sont posées dessus.
  automne: { encre: '#fff0df', fond: '#6a3115', police: 'serif', marges: [13, 24, 13, 20], ombre: { y: 2, blur: 7, color: '#0005' }, dessins: [[[plaque([2, 2, 2, 0], [4, 20, 4, 20]), '#9a4a1f'], [plaque([3.2, 3.2, 3.2, 1.2], [3, 19, 3, 19]), '#6a3115'], ['M2 4C8 8 12 12 17 20M7.4 8C8 11 7.4 13 6 15.4M7 7.8C10 8 12 7.6 15 6.4', '#9a4a1f', 1], ...erable(51, 50, 1, '#e08a2c', '#a8541a'), ...erable(44.6, 54.4, 0.5, '#c84f24', '#7d2c12')]] },
  // Le sable, en trois vagues.
  dunes: { encre: '#4c3115', fond: '#f4dfb6', marges: [11, 20, 18, 20], ombre: { y: 2, blur: 7, color: '#0004' }, dessins: [[[plaque([0, 0, 0, 0], [18, 18, 8, 18]), '#f4dfb6'], ['M0.6 46C6 42 13 44 20 47.6C27 50 33 50 40 47C47 43.6 54 43 60 45V52C60 57 57 60 52 60H18C8 60 1 54 0.6 46Z', '#e6c48b'], ['M2.4 51C8 49 14 51 20 53C27 55 33 55 40 52.6C47 50.4 54 50 60 51.6V52C60 57 57 60 52 60H18C10 60 5 56.6 2.4 51Z', '#d0a463'], [rond(50.4, 9.4, 3.4), '#f0a74e']]] },
  // Une bulle, et celles qui remontent.
  ocean: { encre: '#e4fbff', fond: '#0d465e', marges: [11, 24, 13, 20], dessins: [[[tour(0, 20), '#2a7f9a'], [tour(1.2, 18.8), '#0d465e'], ['M5.6 19C6 11.6 11 6.4 18.4 5.8', '#8fe0ef', 1.8], [rond(52.4, 47, 3.4) + rond(46.8, 53.4, 2) + rond(53.6, 39.8, 1.5), '#2a7f9a'], [rond(51.4, 46, 1) + rond(46.2, 52.8, 0.6), '#c9f6ff']]] },
  // Une plaque de phare, rivetée, que l'éclair a touchée.
  orage: { encre: '#eaf4fb', fond: '#1f303d', marges: [12, 28, 12, 20], dessins: [[[tour(0, 6), '#50697a'], [tour(1.4, 4.8), '#1f303d'], [quatre(5.4, 5.4, (x, y) => rond(x, y, 1.5)), '#7d97a8'], ['M50.4 2.6L44.4 11.6H48.4L45.6 19.6L54.6 9.4H50.2L53.4 2.6Z', '#f2c14a']]] },

  // --- Nuit.
  // La nuit, et l'aurore qui danse en haut.
  aurore: { encre: '#e8fff6', fond: '#102a35', marges: [18, 20, 11, 20], ombre: { blur: 14, color: '#35c48a55' }, dessins: [[[tour(0, 16), '#102a35'], ['M0 16C0 7 7 0 16 0H44C53 0 60 7 60 16C55 10 50 15 45 12.6C43 11.6 42 11 40 11H20C17 11 15 14 11.6 15C7 16 4 11 0 16Z', '#4a3a86'], ['M1.4 9.6C4 4 9.4 0 16 0H44C50.6 0 56 4 58.6 9.6C54 7 50 10.6 46 9C44 8 42 7 40 7H20C16 7 14 10.6 10 10.4C7 10 4 7 1.4 9.6Z', '#1f8f6c'], ['M6 4C9 1.4 12.4 0 16 0H44C47.6 0 51 1.4 54 4C50 3.6 46 5.6 40 3.6H20C14 5.6 10 3.6 6 4Z', '#6fe3ae'], [rond(53.4, 52, 0.8) + rond(48, 55.4, 0.6) + rond(6.6, 50, 0.7), '#cfeee4']]] },
  // Le sous-bois, et des lueurs qui s'y cachent.
  lucioles: { encre: '#effbdc', fond: '#16291f', marges: [12, 24, 14, 20], ombre: { blur: 14, color: '#a8c83c44' }, dessins: [[[plaque([0, 0, 0, 0], [18, 6, 18, 6]), '#2f4f38'], [plaque([1.1, 1.1, 1.1, 1.1], [17, 5, 17, 5]), '#16291f'], [[[2, 59, 4, 45], [6, 59, 11, 47], [10, 59, 18, 53], [58, 59, 56.4, 49], [54, 59, 49, 51]].map(([x = 0, y = 0, X = 0, Y = 0]) => feuille(x, y, X, Y, 0.16)).join(''), '#3d6a48'], [rond(51.6, 10, 4.4) + rond(8.6, 41.4, 3.2), '#a8c83c33'], [rond(51.6, 10, 2.6) + rond(45, 52, 2), '#a8c83c55'], [rond(51.6, 10, 1.3) + rond(8.6, 41.4, 1) + rond(45, 52, 0.8), '#eaff8a']]] },
  // Un tapis de voyage, avec ses franges.
  caravane: { encre: '#fff0dd', fond: '#33265c', seRepete: true, marges: [14, 26, 14, 26], ombre: { y: 2, blur: 8, color: '#0006' }, dessins: [[[boite(5, 1, 50, 58), '#c9692f'], [boite(7, 3, 46, 54), '#33265c'], [Array.from({ length: 15 }, (_, i) => `${boite(0, 1.4 + i * 4, 5, 1.6)}${boite(55, 1.4 + i * 4, 5, 1.6)}`).join(''), '#e8c48a'], [Array.from({ length: 12 }, (_, i) => `${losange(12 + i * 4, 6.6, 1.7)}${losange(8 + i * 4, 53.4, 1.7)}`).join(''), '#e8a04f'], [Array.from({ length: 10 }, (_, i) => `${losange(11, 12 + i * 4, 1.4)}${losange(49, 12 + i * 4, 1.4)}`).join(''), '#7d62b8']]] },
  // Une lanterne de papier, allumée.
  lanternes: { encre: '#3d1808', fond: '#f8bd7c', marges: [18, 22, 18, 22], ombre: { blur: 20, color: '#ffa64d88' }, dessins: [[['M19 5H41C52 7 59 15 59 30C59 45 52 53 41 55H19C8 53 1 45 1 30C1 15 8 7 19 5Z', '#f09a4f'], ['M20 7H40C50 9 56 16.6 56 30C56 43.4 50 51 40 53H20C10 51 4 43.4 4 30C4 16.6 10 9 20 7Z', '#f8bd7c'], ['M3.4 19H56.6M3.4 41H56.6', '#eda35f', 1], [plaque([1, 13, 52.6, 13], [2, 2, 1, 1]) + plaque([52.6, 13, 1, 13], [1, 1, 2, 2]), '#7c2f1c']]] },
  // Une planche du chalet, sous la neige.
  chalet: { encre: '#fff3e4', fond: '#5d3d29', marges: [19, 20, 11, 20], ombre: { y: 3, blur: 8, color: '#0005' }, dessins: [[[plaque([5, 1, 1, 1], [3, 3, 4, 4]), '#5d3d29'], ['M1 32H59M1 56.4H59', '#46291a', 1], ['M6 24C9 23 12 23 15 24M44 46C48 45 51 45.4 55 46.4', '#46291a', 1], ['M0 11C0 4.6 4 2 8 2.4C11 0 16 0.2 20 1.4H40C45 0 50 0.4 53 2.6C57 2.4 60 5 60 11C59 14 56 14 54.6 11.6C53 9.6 51 10 49.8 12.4C48 16 44.6 15 43.6 12C43 10.4 42 9.4 40 9.4H20C18 9.4 17 11 16 14C14.6 18 11 17 10.4 13.4C9.6 10.6 7.6 10.6 6 12.6C4 15 0.6 14.4 0 11Z', '#f2f6ff'], ['M3 10C5 8 8 8.6 10 9.4M47 9.6C50 7.6 53 8 56 9.4', '#c9d8f2', 1.2]]] },
  // Le vide, une planète et sa ceinture.
  espace: { encre: '#efeaff', fond: '#1d1947', marges: [12, 32, 12, 18], ombre: { blur: 14, color: '#8a78f055' }, dessins: [[[tour(0, 18), '#4a3f92'], [tour(1.1, 17), '#1d1947'], [rond(49.6, 13, 5), '#e08a6a'], ['M46 9.6C48 8 51 7.8 53 9.4L47.4 11.6Z', '#f4b394'], ['M41.6 16.4C44 18.6 55 13.6 57.8 9.6', '#c9bcff', 1.4], [rond(8, 8.6, 0.7) + rond(14, 53.4, 0.8) + rond(53, 50, 0.6) + rond(44.6, 54.4, 0.9) + rond(6.6, 46, 0.5), '#cfc6ff']]] },
  // Un écran de bord : coins coupés, repères et voyant.
  station: { encre: '#e6f3ff', fond: '#15263a', marges: [12, 24, 12, 18], dessins: [[['M8 0H60V52L52 60H0V8Z', '#2c4f74'], ['M8.5 1.2H58.8V51.5L51.5 58.8H1.2V8.5Z', '#15263a'], ['M4 16V9.6L9.6 4H18M56 44V50.4L50.4 56H42', '#4f9ae0', 1.6], [boite(46, 4.4, 4.6, 1.6) + boite(52, 4.4, 1.8, 1.6), '#4f9ae0'], [rond(54.8, 11, 1.4), '#e0a04f'], [boite(4, 53.4, 8, 1.2) + boite(4, 50.4, 4.4, 1.2), '#2c4f74']]] },

  // --- Refuges et villes.
  // Un parchemin aux bords brûlés, et son cachet de cire.
  taverne: {
    encre: '#2c1e10', fond: '#e6d3ab', police: 'serif', ombre: { y: 3, blur: 8, color: '#0007' }, marges: [14, 30, 14, 22],
    dessins: [[['M2 3L9 0.6L20 1.6H40L52 0.8L59 3L60 12L58.6 20V40L60 50L58 58L48 60L40 58.6H20L10 60L1.4 57.6L0 48L1.2 40V20L0 10Z', '#a87f48'], ['M3.4 4.4L10 2.4L20 3.2H40L51 2.6L57.4 4.4L58 12L56.8 20V40L58 49L56.4 56.4L48 57.8L40 56.8H20L10 58L3 56L2 48L3 40V20L2 10Z', '#e6d3ab'], ['M49 41.4C51 40.6 53 41.6 54.6 42.4C56.8 43.2 56.6 45.4 57.2 47.2C57.8 49.6 56.2 51 54.6 52.4C52.8 54 50.6 53.4 48.6 53.2C46 53 44.8 51 44.2 48.8C43.6 46.4 44.8 44.6 46.2 43C47 42 48 41.8 49 41.4Z', '#9c2a2a'], [rond(50.7, 47.4, 4), '#b83a36'], [losange(50.7, 47.4, 2.2), '#7c1d1f']]],
  },
  // Une page de livre, le coin corné, et le marque-page qui dépasse.
  bibliotheque: {
    encre: '#2b2116', fond: '#efe4cb', police: 'serif', ombre: { y: 2, blur: 8, color: '#0006' }, marges: [13, 24, 13, 30],
    dessins: [[[boite(3, 2, 57, 58), '#b9a478'], ['M0 0H46L58 12V58H0Z', '#efe4cb'], ['M46 0L58 12H46Z', '#cbb88d'], [boite(0, 0, 1.4, 58), '#d8c7a0'], ['M7 0H13V19L10 15.6L7 19Z', '#a8402c'], ['M20 53.4H40', '#cdbb92', 1]]],
  },
  // Un rondin coupé en planche, ses clous et ses veines.
  cabane: { encre: '#ffeedb', fond: '#553621', police: 'serif', marges: [13, 24, 13, 24], ombre: { y: 3, blur: 8, color: '#0006' }, dessins: [[['M2 3L20 1.6H40L58 3L59.4 16L58 30L59.4 45L58 57L40 58.4H20L2 57L0.6 44L2 30L0.6 15Z', '#3b2415'], ['M3.2 4.2L20 3H40L56.8 4.2L58 16L56.8 30L58 45L56.8 55.8L40 57H20L3.2 55.8L2 44L3.2 30L2 15Z', '#553621'], ['M3.4 8.6C9 7.4 14 9 20 8.4H40C46 9.4 51 7.4 56.6 8.8M3.4 51.4C9 52.6 14 50.6 20 51.6H40C46 50.6 51 52.6 56.6 51.2', '#6f4a2e', 1], [`${rond(52.4, 44, 3)}${rond(52.4, 44, 1.6)}`, '#6f4a2e'], [quatre(6, 13.6, (x, y) => rond(x, y, 1.2)), '#c9b9a4']]] },
  // La vitre, l'averse dessus.
  pluie: { encre: '#eaf3ff', fond: '#1c3050', marges: [12, 24, 14, 20], dessins: [[[tour(0, 8), '#40618f'], [tour(1.4, 6.8), '#1c3050'], ['M4 18L18 4H12L4 12Z', '#2b4570'], [goutte(50, 13, 2.6) + goutte(55, 22, 0) + goutte(44.4, 9, 1.5) + goutte(54, 48, 2.2) + goutte(47, 54, 1.6) + goutte(7.6, 49.6, 1.9), '#6fb0f2'], ['M50 3V9M44.4 3V6.4M54 40V44', '#40618f', 1.1]]] },
  // Un tube rose, un autre bleu, et leurs attaches.
  neon: { encre: '#ffeefb', fond: '#1c1033', marges: [13, 20, 13, 20], ombre: { blur: 18, color: '#f04f9e88' }, dessins: [[[tour(0, 15), '#1c1033'], [tour(3, 12), '#f04f9e55', 4], [tour(3, 12), '#ff7fc0', 1.8], [tour(3, 12), '#ffe3f2', 0.6], ['M20 7.6H14A6.4 6.4 0 0 0 7.6 14V20M40 52.4H46A6.4 6.4 0 0 0 52.4 46V40', '#2fc4e8', 1.5], [boite(17, 1.4, 1.6, 3.4) + boite(41.4, 55.2, 1.6, 3.4), '#8a7ba8']]] },

  // --- Fantastique.
  // Un cristal taillé : chaque facette prend la lumière à sa façon.
  cristaux: { encre: '#e6edff', fond: '#16204e', marges: [13, 22, 13, 22], ombre: { blur: 14, color: '#5fa8f055' }, dessins: [[['M14 0H46L60 14V46L46 60H14L0 46V14Z', '#16204e'], ['M14 0H20V6H14.8L6 14.8V20H0V14Z', '#5f9df0'], ['M20 0H40V4H20ZM0 20H4V40H0Z', '#2f4fa0'], ['M46 0L60 14V20H54V14.8L45.2 6H40V0Z', '#3a64bd'], ['M60 46L46 60H40V54H45.2L54 45.2V40H60Z', '#24397d'], ['M0 46L14 60H20V54H14.8L6 45.2V40H0Z', '#8a5fc9'], ['M20 56H40V60H20ZM56 20H60V40H56Z', '#1f3070'], ['M14 0L14.8 6L6 14.8L0 14Z', '#c5e0ff']]] },
  // Une méduse : l'ombrelle, les filaments, et des points de lumière.
  abysses: { encre: '#e5f7ff', fond: '#0b2740', marges: [12, 20, 28, 20], ombre: { blur: 16, color: '#e070b855' }, dessins: [[['M20 0H40C52 0 60 9 60 22V44C57 41 54 41 51.6 44C49 47 46 47 43.6 44C42.4 42.6 41.4 42 40 42H20C18.6 42 17.6 42.6 16.4 44C14 47 11 47 8.4 44C6 41 3 41 0 44V22C0 9 8 0 20 0Z', '#0b2740'], ['M4 44C2 49 6 52 3.6 58M10 46.4C12 51 8 54 11 59M16 45C14.4 49 18 51 16.4 55M44 45C45.6 49 42 52 43.6 56M50 46.4C48 51 52 54 49 59M56 44C58 49 54 52 56.4 58', '#b85a9c', 1.2], ['M0.8 38V22C0.8 9.6 8.6 0.8 20 0.8H40C51.4 0.8 59.2 9.6 59.2 22V38', '#e070b8', 1.5], [rond(8, 17, 1.2) + rond(12.6, 10, 0.9) + rond(51.6, 15.6, 1.1) + rond(47, 9, 0.8), '#7fe3ff']]] },
  // De la roche, et la lave dans les fentes.
  volcan: { encre: '#ffeadd', fond: '#2b1714', marges: [13, 22, 13, 22], ombre: { blur: 16, color: '#f0642c66' }, dessins: [[['M4 2L16 0L20 1.4H40L47 0L57 3L60 15L58.6 20V40L60 47L56 58L44 60L40 58.6H20L12 60L3 57L0 45L1.4 40V20L0 12Z', '#2b1714'], ['M0.6 12L6 14L8 10L13 11L16 5L20 1.4M60 47L54 45.6L52 50L46.6 49L44 55L40 58.6M6 14L5 20L1.4 22M54 45.6L55 40L58.6 38', '#8a2c12', 3], ['M0.6 12L6 14L8 10L13 11L16 5L20 1.4M60 47L54 45.6L52 50L46.6 49L44 55L40 58.6M6 14L5 20L1.4 22M54 45.6L55 40L58.6 38', '#ff8a3c', 1.3], ['M47 0.8L49 7L55 9.4M12 59.2L10 53L4.6 50.6', '#5a2a20', 1.1]]] },

  // --- Rétro et jeux.
  // Une case de jeu d'aventure, avec son ombre franche.
  arcade: { encre: '#fff3d0', fond: '#12378f', marges: [15, 22, 17, 20], dessins: [[['M10 6H60V56L56 60H10Z', '#061a4a'], ['M4 0H52L56 4V52L52 56H4L0 52V4Z', '#f5a81c'], ['M5 3H51L53 5V51L51 53H5L3 51V5Z', '#12378f'], [boite(5, 4.4, 46, 1.6) + boite(4.4, 6, 1.6, 44), '#2f62d4'], [quatreVis([7.6, 48.4], [8, 48.4]), '#ffd568']]] },
  // Des marches de vieux jeu, et une pièce à gagner.
  bornes: { encre: '#e2f8ff', fond: '#171033', marges: [13, 30, 13, 20], dessins: [[['M8 0H52V4H56V8H60V52H56V56H52V60H8V56H4V52H0V8H4V4H8Z', '#1f8aa3'], ['M8 4H52V8H56V52H52V56H8V52H4V8H8Z', '#171033'], ['M8 4H20V6H8V8H6V20H4V8H8Z', '#6fe6fb'], ['M47 10H51V12H53V18H51V20H47V18H45V12H47Z', '#f2c230'], ['M47 12H49V18H47Z', '#fff0a8']]] },
  // Une image qui bave, comme sur une vieille cassette.
  retro: { encre: '#ffeefb', fond: '#2c1150', marges: [12, 22, 14, 20], ombre: { blur: 16, color: '#f04fb488' }, dessins: [[[boite(0, 3, 56, 54), '#25c6e6'], [boite(4, 6, 56, 54), '#f04fb4'], [boite(2, 4.6, 56, 54), '#2c1150'], [boite(2, 50, 56, 1) + boite(2, 53, 56, 1.4) + boite(2, 56, 56, 1.8), '#7a2f96'], ['M44 4.6H58V18Z', '#f2a03c'], ['M47.4 4.6H58V15Z', '#f26d6d'], ['M51 4.6H58V11.6Z', '#f04fb4']]] },
  // Une fenêtre de terminal, avec sa barre et son curseur.
  terminal: { encre: '#8affb8', fond: '#05170d', police: 'mono', marges: [25, 18, 12, 18], dessins: [[[boite(0, 0, 60, 60), '#1f7d4f'], [boite(1, 1, 58, 58), '#05170d'], [boite(1, 1, 58, 11), '#0e3a24'], [boite(5, 4.6, 3.4, 3.4) + boite(10, 4.6, 3.4, 3.4), '#2fbf78'], [boite(15, 4.6, 3.4, 3.4), '#8affb8'], [boite(52, 50, 3.4, 5.4), '#2fbf78']]] },
}

/** Une fleur à cinq pétales, et son cœur. */
function fleur(x: number, y: number, r: number): Trace[] {
  const petales = [0, 1, 2, 3, 4].map(i => rond(Number((x + Math.sin((i * 2 * Math.PI) / 5) * r * 0.72).toFixed(2)), Number((y - Math.cos((i * 2 * Math.PI) / 5) * r * 0.72).toFixed(2)), Number((r * 0.56).toFixed(2))))

  return [...petales.map((d): Trace => [d, '#f29bb9']), [rond(x, y, Number((r * 0.36).toFixed(2))), '#fff3b8']]
}

/** Une feuille d'érable, et sa tige. */
function erable(x: number, y: number, k: number, teinte: Couleur, tige: Couleur): Trace[] {
  const points = [[0, -7], [1.6, -3.6], [4.4, -4.6], [3.8, -1.6], [7, -0.6], [4, 1.8], [4.6, 4], [1, 3.2], [0, 4.6], [-1, 3.2], [-4.6, 4], [-4, 1.8], [-7, -0.6], [-3.8, -1.6], [-4.4, -4.6], [-1.6, -3.6]] as const

  return [[`M${points.map(([a, b]) => `${Number((x + a * k).toFixed(2))} ${Number((y + b * k).toFixed(2))}`).join('L')}Z`, teinte], [`M${x} ${Number((y - 4 * k).toFixed(2))}V${Number((y + 8 * k).toFixed(2))}`, tige, 1]]
}

/** Une goutte qui a coulé. */
function goutte(x: number, y: number, r: number) {
  return r === 0 ? '' : `M${x} ${y - r * 2}C${x + r * 0.5} ${y - r} ${x + r} ${y - r * 0.5} ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}C${x - r} ${y - r * 0.5} ${x - r * 0.5} ${y - r} ${x} ${y - r * 2}Z`
}

/** Quatre vis carrées. */
function quatreVis(xs: readonly [number, number], ys: readonly [number, number]) {
  return xs.flatMap(x => ys.map(y => boite(x - 1.2, y - 1.2, 2.4, 2.4))).join('')
}

const TITRES: Partial<Record<string, ThemeStyle['Heading']>> = {
  arcade: { fontWeight: 'bold', letterSpacing: 1 },
  bornes: { fontWeight: 'bold', letterSpacing: 1 },
  neon: { fontWeight: 'bold', letterSpacing: 1.5 },
  retro: { fontWeight: 'bold', letterSpacing: 2 },
  station: { fontWeight: 'semibold', letterSpacing: 1 },
  espace: { fontWeight: 'semibold', letterSpacing: 0.6 },
  terminal: { fontFamily: ['mono'], fontWeight: 'bold' },
}
/** Ceux dont la réponse aurait pu être écrite à la main, ou imprimée dans un livre. */
const TITRES_A_EMPATTEMENT = ['bordeaux', 'ble', 'papier', 'peintre', 'foret', 'automne', 'cerisier', 'jardin', 'cabane', 'chalet', 'taverne', 'bibliotheque', 'lanternes', 'caravane', 'toits']

/** La bulle de ce thème ; sans dessin à lui, une bulle ronde cerclée de sa couleur. */
function bulleDe(cle: string, accent: Couleur): ThemeMessageRule | readonly ThemeMessageRule[] {
  const h = HABITS[cle]

  if (h === undefined) {
    return { backgroundColor: 'bg-user-message', color: 'text-user-message', borderColor: accent, borderWidth: 1, radius: 18 }
  }
  const [haut, droite, bas, gauche] = h.marges ?? [12, 20, 12, 20]
  const regles = h.dessins.map((dessin, i): ThemeMessageRule => ({
    color: h.encre,
    backgroundColor: h.fond,
    paddingTop: haut,
    paddingRight: droite,
    paddingBottom: bas,
    paddingLeft: gauche,
    fill: { vector: { viewBox: COTE, slice: COIN, ...(h.seRepete === true && { repeat: true }), paths: dessin.map(([d, color, strokeWidth]) => ({ d, color, ...(strokeWidth !== undefined && { strokeWidth }) })) } },
    ...(h.ombre !== undefined && { shadow: h.ombre }),
    ...(h.penche?.[i] !== undefined && { rotate: h.penche[i] }),
    ...(h.police !== undefined && { fontFamily: [h.police] as const }),
  }))

  return regles.length === 1 ? (regles[0] as ThemeMessageRule) : regles
}

/** L'habit des messages de ce thème. */
export function styleDe(cle: string, accent: Couleur): ThemeStyle {
  const titre = TITRES[cle] ?? (TITRES_A_EMPATTEMENT.includes(cle) ? { fontFamily: ['serif'] as const } : undefined)

  return {
    UserMessage: bulleDe(cle, accent),
    ...(titre !== undefined && { Heading: titre }),
    ...(cle === 'terminal' && { Text: { fontFamily: ['mono'] as const }, ToolUse: { fontFamily: ['mono'] as const } }),
  }
}
