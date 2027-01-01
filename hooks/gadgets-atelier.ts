import type { Pixel } from './bot'
import { ACIER, anneau, BLANC, bond, BOIS, droite, entre, etoile, etoiles, fumee, gerbe, GRIS, JAUNE, modele, NOIR, type Objet, onde, part, pendant, placer, poussiere, rond, ROUGE, trait } from './gadgets-outils'

const BUG = modele(['v.....v', '.v.v.v.', '..vvv..', '.vnvnv.', 'vvvvvvv', '.vvvvv.', 'v.v.v.v'], { v: '#5fbf4a', n: NOIR })
const PORTRAIT = ['....vv....', '.j..o..j..', '.jj.o.jj..', '.jjjjjjj..', '.ooooooo..', '.onooono..', 'ooooooooo.', '.ooooooo..', '.o.o.o.o..'] as const
const TEINTES = { o: '#e07a50', n: NOIR, j: '#ffc93c', v: '#35c46a' }
const PORTRAITS = PORTRAIT.map((_, i) => modele([...PORTRAIT.slice(0, i + 1), ...PORTRAIT.slice(i + 1).map(l => '.'.repeat(l.length))], TEINTES))
const FACES = ['#e5484d', '#35c46a', '#4f8fe8', '#ffc93c', '#ff9a2e', BLANC] as const

/** Les coups de marteau ; au dernier, la tête s'envole. */
const COUPS = [700, 1300, 1900] as const
const ENVOL = [2600, 4000] as const
/** Le bouton : il hésite, il appuie, rien… et puis si. */
const APPUI_MS = 2000
const EJECTE = [2800, 4200] as const

export const ATELIER = {
  // Un œil énorme, puis un bug énorme.
  loupe: {
    nom: 'Loupe', signe: '🔍', famille: 'atelier', dureeMs: 5600, quand: ['travail', 'repos'], gestes: ['cherche'],
    allure: d =>
      d < 2400
        ? { droit: 0.8, rx: 0.5 * onde(d, 2400), haut: 1 + 0.02 * onde(d, 800), yeux: 1 }
        : d < 4300
          ? { rx: 1.4, ry: 1.1, droit: -1.2, dx: 0.5, yeux: d > 3100 ? 1.35 : 1, haut: 0.96 }
          : { yeux: 1.8, rx: 1.2, dy: -2.4 * Math.sin(part(d, 4300, 4650) * Math.PI), droit: 1.6, gauche: 2 },
    devant: (d, a) => {
      const m = droite(a)
      const descend = part(d, 2400, 2900)
      const leve = part(d, 4300, 4600)
      const x = entre(entre(7.4, 13, (1 + onde(d - 600, 2400)) / 2), 21.5, descend)
      const y = entre(entre(8.2, 11.4, descend), 8.6, leve)
      const r = 3.9
      const verre = rond(x, y, r, descend < 0.5 ? '#eaf6ff' : 'rgba(190,230,255,0.55)')
      const regard = 1.1 * onde(d, 900)
      const oeil: Pixel[] = descend < 0.5 ? [[x - 1.5 + regard, y - 2.1, 2.9, 4.4, NOIR], [x - 1 + regard, y - 1.5, 1, 1.2, BLANC]] : []
      const fuite = part(d, 4400, 5200)
      const bug = descend >= 1 && d < 4400 ? placer(BUG, x - 3, y - 2.9 + 0.3 * bond(d, 140), 0.85) : []
      const mini = d > 2600 ? placer(BUG, entre(entre(27, 21.1, part(d, 2600, 3100)), 30, fuite), 14.9 - 0.4 * bond(d, 130), 0.17) : []

      return [...mini, ...verre, ...oeil, ...bug, ...anneau(x, y, r, r, 1, '#f3d08a', 22), ...trait(x + r * 0.75, y + r * 0.75, descend < 0.5 ? m.x + 1 : x + 5, descend < 0.5 ? Math.max(y + 5.4, m.y) : y + 5.4, 1, BOIS)]
    },
  },

  // Un casque, c'est utile : la preuve.
  chantier: {
    nom: 'Travaux', signe: '👷', famille: 'atelier', dureeMs: 5600, quand: ['travail'], gestes: ['commande', 'ecrit'], efforts: ['high', 'xhigh', 'max'], ancre: [14, 10],
    allure: d =>
      d < 3000
        ? { dx: d > 500 ? 0.35 * onde(d, 130) : 0, dy: d > 500 ? -0.25 * bond(d, 130) : 0, droit: -1 + 0.3 * onde(d, 130), gauche: -0.6, rx: 1, ry: 0.8, yeux: 0.8 }
        : d < 3350
          ? { rx: 1, ry: 0.8, droit: -1, yeux: 0.9 }
          : d < 4200
            ? { haut: 0.8 + 0.2 * part(d, 3400, 3800), large: 1.08 - 0.08 * part(d, 3400, 3800), yeux: 1.7, ry: -1, droit: -0.9 }
            : { sourit: true, droit: 2.6 + 0.5 * bond(d, 200), gauche: -0.5 },
    devant: (d, a) => {
      const tape = d > 500 && d < 3000
      const bx = 19 + (tape ? 0.3 * onde(d, 130) : 0)
      const by = 7.4 + (tape ? 0.5 * bond(d, 130) : 0)
      const brique = part(d, 3000, 3350)
      const rebond = part(d, 3350, 4000)
      // Le casque suit la tête, même écrasée.
      const c = 16 - 11 * a.haut + a.dy
      const penche = d > 3350 ? 0.5 * Math.sin((d - 3350) / 90) * (1 - part(d, 3350, 4100)) : 0
      const casque: Pixel[] = [[2.9 + a.dx, c - 0.7 + penche * 0.5, 14.6, 1.1, '#e0a820'], [4.4 + a.dx, c - 2.1, 11.2, 1.6, '#ffc93c'], [5.8 + a.dx, c - 3, 2.8, 1, '#ffc93c'], [11.6 + a.dx, c - 3, 2.8, 1, '#ffc93c']]

      return [
        ...casque,
        [bx - 2.3, by, 5.6, 0.9, NOIR], [bx - 0.9, by + 0.9, 2.8, 4.4, '#ffc93c'], [bx - 0.9, by + 2, 2.8, 0.8, NOIR], [bx - 0.2, by + 5.3, 1.3, 15.6 - by - 5.3, ACIER],
        ...(tape ? [...gerbe(6, (d % 420) / 420, 19.6, 15, 3.6, 2.4, ['#8f8a84', GRIS], 1), ...poussiere(((d + 200) % 500) / 500, 19.6, 1.6)] : []),
        ...(brique > 0 && brique < 1 ? ([[7.6, entre(-16, c - 5, brique * brique), 4.8, 2.4, '#b5482f']] as Pixel[]) : []),
        ...(rebond > 0 ? ([[entre(7.6, 20.4, rebond), entre(c - 5, 13.5, rebond) - 16 * rebond * (1 - rebond), 4.8, 2.4, '#b5482f'], [entre(7.6, 20.4, rebond) + 1, entre(c - 5, 13.5, rebond) - 16 * rebond * (1 - rebond) + 0.6, 1.8, 0.4, '#d8745c']] as Pixel[]) : []),
        ...(rebond > 0 && rebond < 0.4 ? [...etoile(4, 1), ...etoile(16.5, 0.4), ...etoile(10, -1.5)] : []),
      ]
    },
  },

  // La tête du marteau s'envole. Elle revient.
  marteau: {
    nom: 'Marteau', signe: '🔨', famille: 'atelier', dureeMs: 5600, quand: ['travail', 'repos'], gestes: ['ecrit', 'commande'], temperaments: ['violent'], ancre: [18, 15],
    allure: d => {
      const [de, fin] = ENVOL
      const frappe = COUPS.reduce((n, c) => n + pendant(d, c - 330, c, 150), 0) + 1.5 * pendant(d, 2050, de, 300)

      return d < de
        ? { rx: 1.2, ry: 0.9, droit: -0.9 + 3 * frappe, haut: 1 + 0.04 * frappe, yeux: 1 }
        : d < 3200
          ? { rx: 1.3, ry: 0.2, droit: -0.2, yeux: 1.3 }
          : d < fin
            ? { ry: -1.2, droit: -0.2, yeux: 1.6 }
            : { estSonne: d < 5100, haut: 0.8 + 0.2 * part(d, fin, 4700), large: 1.06, droit: -0.8, gauche: -0.8, dx: 0.5 * onde(d, 800) }
    },
    devant: (d, a) => {
      const [de, fin] = ENVOL
      const m = droite(a)
      const plante = COUPS.filter(c => d >= c).length * 0.55
      const choc = COUPS.find(c => d >= c && d < c + 200)
      const estBaisse = a.droit < 0.4
      // Levé, le manche pointe vers le haut ; abattu, vers la planche.
      const bout = estBaisse ? { x: m.x + 3.9, y: m.y + 1 } : { x: m.x + 2, y: m.y - 4 }
      const p = part(d, de, fin)
      const vx = entre(bout.x, 10, p)
      const vy = entre(bout.y, 16 - 11.6 * a.haut, p) - 64 * p * (1 - p)
      const tete = (x: number, y: number, q: number): Pixel[] => (q % 2 === 0 ? [[x - 1, y - 1.7, 2.1, 3.6, '#6a7486'], [x - 0.6, y - 1.7, 0.5, 3.6, '#9aa6b8']] : [[x - 1.8, y - 1, 3.6, 2.1, '#6a7486'], [x - 1.8, y - 0.6, 3.6, 0.5, '#9aa6b8']])

      return [
        [17.4, 13.8, 8, 1.1, '#c98a4b'], [18, 14.9, 1, 1.5, BOIS], [23.6, 14.9, 1, 1.5, BOIS],
        [20.9, 11.9 + plante, 0.5, 2, ACIER], [20.5, 11.6 + plante, 1.3, 0.5, ACIER],
        ...trait(m.x + 0.2, m.y, bout.x, bout.y, 0.8, BOIS),
        ...(p <= 0 ? tete(bout.x, bout.y, estBaisse ? 0 : 1) : p < 1 ? tete(vx, vy, Math.floor(d / 90)) : tete(10 + a.dx, 16 - 11 * a.haut - 1.1, 1)),
        ...(choc === undefined ? [] : [...etoile(18.9, 11.2, JAUNE, 0.9), ...etoile(23.6, 11, JAUNE, 0.9)]),
        ...(p >= 1 && d < 5100 ? etoiles(d, a) : []),
      ]
    },
  },

  // Son plus beau modèle, c'est lui. Le tableau lui fait un clin d'œil.
  peinture: {
    nom: 'Pinceau', signe: '🎨', famille: 'atelier', dureeMs: 6000, quand: ['travail', 'repos'], gestes: ['ecrit'], temperaments: ['calme', 'gentil'], ancre: [21, 16],
    allure: d =>
      d < 3400
        ? { rx: 1.2, ry: -0.4 + 0.5 * onde(d, 1100), droit: 0.9 + 1.1 * onde(d, 420), gauche: -0.5, haut: 1 + 0.02 * onde(d, 840) }
        : d < 4300
          ? { dx: -0.9 * part(d, 3400, 3700), sourit: true, rx: 1, droit: -0.4, gauche: -0.4 }
          : d < 5000
            ? { dx: -0.9, rx: 1.3, yeux: 1.8, droit: 1.6, gauche: 1.6, haut: 1.05 }
            : { rx: 1.2, yeux: 1.2, droit: 2.4 + 0.8 * onde(d, 300), gauche: -0.4, sourit: d > 5200 },
    devant: (d, a) => {
      const m = droite(a)
      const x = 19.6
      const fait = Math.min(PORTRAITS.length - 1, Math.floor(part(d, 300, 3300) * PORTRAITS.length))
      const clin = pendant(d, 4300, 4900, 60) > 0.5

      return [
        ...trait(x + 1, 10.6, x - 0.4, 15.9, 0.6, BOIS), ...trait(x + 6, 10.6, x + 7.4, 15.9, 0.6, BOIS),
        [x - 0.5, 1.9, 8, 9, BOIS], [x, 2.4, 7, 8, '#fdf8ee'],
        ...placer(PORTRAITS[fait] ?? PORTRAITS[0] ?? { l: 0, h: 0, dessin: [] }, x + 0.3, 3, 0.68),
        // L'œil du portrait se ferme, et il sourit.
        ...(clin ? ([[x + 4.2, 6.2, 1, 1, '#e07a50'], [x + 4.1, 6.6, 1.1, 0.3, NOIR]] as Pixel[]) : []),
        ...(d < 3500 ? [...trait(m.x + 0.3, m.y, m.x + 2, m.y - 1, 0.5, '#f0cf9a'), [m.x + 2, m.y - 1.9, 1, 1.1, ['#e07a50', '#ffc93c', '#35c46a'][Math.floor(d / 800) % 3] ?? ROUGE] as Pixel] : []),
      ]
    },
  },

  // L'idée du siècle. Elle grille.
  ampoule: {
    nom: 'Idée', signe: '💡', famille: 'atelier', dureeMs: 4800, quand: ['travail', 'repos'], gestes: ['pense'], ancre: [18.5, 0],
    allure: d =>
      d < 1300
        ? { rx: 1, ry: -1.1, yeux: 1.2, droit: 0.4 * part(d, 400, 900) }
        : d < 2900
          ? { dy: -2.2 * bond(d - 1300, 400), yeux: 1.5, gauche: 2.8, droit: 2.8, rx: 0.5, ry: -0.5 }
          : d < 3700
            ? { rx: 1, ry: -1.1, yeux: 1.8, droit: 1, gauche: 1 }
            : { rx: 0.3, ry: 0.6, yeux: 0.6, gauche: -0.8, droit: -0.8, haut: 0.93 },
    devant: d => {
      const x = 18.5
      const y = -1.6 + 0.3 * onde(d, 1100)
      const allumee = d > 1300 && d < 2900
      const clignote = allumee || (d > 500 && d <= 1300 && Math.floor(d / 90) % 3 === 0)
      const casse = d >= 2900
      const verre = clignote ? '#ffe680' : '#aab6c6'
      const rayons = allumee
        ? [0, 1, 2, 3, 4, 5, 6, 7].map((i): Pixel => {
            const angle = (i / 8) * 2 * Math.PI + d / 1500
            const r = 4.6 + 0.6 * bond(d, 260)

            return [x + r * Math.cos(angle) - 0.45, y + r * Math.sin(angle) - 0.45, 0.9, 0.9, JAUNE]
          })
        : []

      return [
        ...(allumee ? rond(x, y, 5.6, 'rgba(255,230,128,0.16)') : []),
        ...rayons,
        ...(casse ? ([[x - 1.9, y + 0.4, 0.8, 1, '#aab6c6'], [x + 1, y - 0.1, 0.8, 1.5, '#aab6c6'], [x - 0.5, y + 0.9, 0.6, 0.5, '#aab6c6']] as Pixel[]) : [...rond(x, y, 2.5, verre), [x - 1.2, y - 1.4, 0.8, 0.9, BLANC] as Pixel, [x - 0.5, y - 0.3, 1, 2, clignote ? '#ff9a2e' : '#7d8798'] as Pixel]),
        [x - 1.1, y + 2.2, 2.2, 0.7, ACIER], [x - 1, y + 3, 2, 0.6, '#5d6878'], [x - 0.6, y + 3.6, 1.2, 0.5, NOIR],
        ...gerbe(9, part(d, 2900, 3600), x, y, 5, 4, ['#ffe680', BLANC, '#aab6c6'], 1),
        ...(casse ? fumee(d, x, y, '120,125,135', 4) : []),
      ]
    },
  },

  // Il ne faut pas appuyer. Il appuie.
  bouton: {
    nom: 'Bouton', signe: '🔴', famille: 'atelier', dureeMs: 5400, quand: ['attente', 'repos', 'travail'], gestes: ['commande'], temperaments: ['rieur', 'violent'], ancre: [21, 16],
    allure: d => {
      const [de, fin] = EJECTE
      const p = part(d, de, fin)

      return d < 1700
        ? { rx: d < 900 ? 1.3 : d < 1300 ? -1.3 : 1.3, ry: d < 900 ? 0.5 : 0, droit: -0.2 + 0.7 * onde(d, 560), yeux: 1.1, dx: 0.5 * pendant(d, 300, 800) }
        : d < APPUI_MS + 200
          ? { rx: 1.3, ry: 0.6, droit: -1.4 * part(d, 1700, APPUI_MS), dx: 1.2 * part(d, 1700, APPUI_MS), yeux: 0.7 }
          : d < de
            ? { rx: 0, yeux: 1.1, dx: 0.6 * (1 - part(d, 2200, 2500)), gauche: -0.4, droit: -0.4, sourit: d > 2450 }
            : p < 1
              ? { dy: -19 * Math.sin(p * Math.PI), yeux: 1.9, gauche: p < 0.5 ? -1.6 : 3.4, droit: p < 0.5 ? -1.6 : 3.4, haut: p < 0.15 ? 1.15 : 1.05, pattes: marcheEnLAir(d) }
              : { haut: 0.72 + 0.28 * part(d, fin, 4700), large: 1.14 - 0.14 * part(d, fin, 4700), estSonne: d < 4950, gauche: -0.6, droit: -0.6 }
    },
    devant: (d, a) => {
      const [de, fin] = EJECTE
      const enfonce = pendant(d, APPUI_MS - 60, 2400, 70)
      const ressort = part(d, de, de + 110) * (1 - part(d, fin - 350, fin - 80))
      const h = 5.5 * ressort * (1 + 0.2 * onde(d, 130))
      const clignote = d > APPUI_MS && d < de && Math.floor(d / 120) % 2 === 0

      return [
        [18.6, 11.6, 6, 4.4, '#4b5462'], [18.6, 14.2, 6, 0.8, JAUNE], ...[19, 20.8, 22.6].map((x): Pixel => [x, 14.2, 0.9, 0.8, NOIR]),
        [19.1, 10.8, 5, 0.9, '#8b97a8'], [19.7, 9.4 + 1.1 * enfonce, 3.8, 1.5 - 1.1 * enfonce + 0.1, clignote ? '#ff8f8f' : '#e5282d'], [20.1, 9.5 + 1.1 * enfonce, 1, 0.3, '#ff9d9d'],
        // Le plancher avait un ressort.
        ...(ressort > 0.02 ? ([[3.6, 15.4 - h, 12.8, 0.7, ACIER], ...[0, 1, 2, 3].map((i): Pixel => [8 + (i % 2) * 1.4, 15.7 - (h * (i + 0.6)) / 4, 2.6, 0.5, GRIS])] as Pixel[]) : []),
        ...poussiere(part(d, fin, fin + 500), 10, 4, 7),
        ...(d >= fin && d < 4950 ? etoiles(d, a) : []),
      ]
    },
  },

  // Une face finie ! Il reste juste tout le reste.
  cube: {
    nom: 'Cube', signe: '🧩', famille: 'atelier', dureeMs: 5600, quand: ['travail', 'attente', 'repos'], gestes: ['pense', 'cherche'], efforts: ['high', 'xhigh'], ancre: [10, 15],
    allure: d =>
      d < 2400
        ? { ry: 1.1, rx: 0.6 * onde(d, 700), gauche: -2.2 + 0.7 * onde(d, 220), droit: -2.2 - 0.7 * onde(d, 220), haut: 1 - 0.02 * bond(d, 110) }
        : d < 3300
          ? { ry: 0.9, yeux: d < 2800 ? 1.3 : 0.5, gauche: -2.2, droit: -2.2, haut: 0.97 }
          : d < 3700
            ? { ry: 1, yeux: 0.4, dx: 0.35 * onde(d, 110), gauche: -2.2 + onde(d, 130), droit: -2.2 - onde(d, 130) }
            : d < 4600
              ? { yeux: 1.8, ry: -0.6, gauche: 1.2, droit: 1.2, dy: -1.4 * Math.sin(part(d, 3700, 4000) * Math.PI) }
              : { rx: -1, ry: -0.3, yeux: 0.8, gauche: -0.5, droit: -0.5, sourit: d > 5000 },
    devant: (d, a) => {
      const c = 1.85
      const x = 7.1 + a.dx * 0.5
      const y = 9.9
      const boum = part(d, 3700, 4900)
      const tour = Math.floor(d / 170)
      const teinte = (i: number) => (d < 2400 ? FACES[(tour * (i % 4 === 1 ? 3 : 1) + i * 5 + (tour % 3) * (i % 3)) % FACES.length] : i === 5 ? '#4f8fe8' : '#e5484d') ?? BLANC

      if (boum > 0) {
        // Un morceau lui reste sur le front.
        return [...Array.from({ length: 9 }, (_, i): Pixel => {
          const s = (i % 3) - 1

          return [x + 2 + s * (2 + 8 * boum) * (1 + (i % 2) * 0.4), Math.min(14.5, y + 2 - (10 + (i % 4) * 3) * 2.4 * boum * (1 - boum) + 5 * boum), c, c, teinte(i)]
        }), [9.1 + a.dx, 16 - 9.8 * a.haut, c, c, '#4f8fe8'] as Pixel]
      }
      const glisse = d < 2400 ? ((d % 170) / 170 - 0.5) * 0.9 : 0
      const rang = tour % 3

      return [
        [x - 0.3, y - 0.3, 3 * c + 0.9, 3 * c + 0.9, NOIR],
        ...Array.from({ length: 9 }, (_, i): Pixel => [x + (i % 3) * (c + 0.15) + (Math.floor(i / 3) === rang ? glisse : 0), y + Math.floor(i / 3) * (c + 0.15), c, c, teinte(i)]),
      ]
    },
  },
} satisfies Record<string, Objet>

const marcheEnLAir = (d: number) => [1.4 * bond(d, 150), 1.4 * bond(d + 75, 150), 1.4 * bond(d, 150), 1.4 * bond(d + 75, 150)] as const
