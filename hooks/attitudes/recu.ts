// Un message arrive : c'est court, deux secondes à peine, et il reste sur sa dernière image si ça dure.
import type { Variante } from '../attitudes'
import type { Pixel } from '../bot'
import { ACIER, arc, BLANC, BOIS, bond, borner, coeur, dessin, etoile, GRIS, main, marche, monte, OMBRE, onde, OR, pendant, placer, ROUGE, surLui, trait } from './outils'

const LETTRE = dessin(['wwwwwww', 'wgwwwgw', 'wwgwgww', 'wwwrwww', 'wwwwwww'], { w: '#fffdf5', g: '#b9c3d2', r: ROUGE })
const LETTRE_TENDRE = dessin(['wwwwwww', 'wwrwrww', 'wwrrrww', 'wwwrwww', 'wwwwwww'], { w: '#fff3f6', r: '#ff5f86' })
const MOITIE = dessin(['www.', 'wgw.', 'wwgw', 'www.', 'wwww'], { w: '#fffdf5', g: '#b9c3d2' })

export const RECU: readonly Variante[] = [
  {
    // Il attrape la lettre au vol.
    cle: 'recu-lettre',
    pose: 'recu',
    allure: (_, d) => {
      const saute = arc((d - 180) / 640)
      const fier = monte(d, 900, 1200)

      return { dy: -4.6 * saute - 1.1 * bond(Math.max(0, d - 900), 500) * (1 - monte(d, 1900, 2400)), dx: 1.3 * pendant(d, 180, 900), rx: 1.2, ry: -1.1 + 0.7 * fier, yeux: 1.4, droit: 3.6 - 0.9 * fier, gauche: 1 + 1.6 * saute, pattes: marche(d, 620, 1.3 * (1 - monte(d, 620, 820))), haut: 1 - 0.1 * pendant(d, 760, 1180, 200) }
    },
    devant: (_, d, a) => {
      const p = borner(d / 520, 0, 1)
      const m = main(a, 'droit')
      const c = 0.5 + 0.22 * p

      return [...placer(LETTRE, 27 + (m.x - 1.6 - 27) * p, -12 + (m.y - 3.4 + 12) * p - 1.6 * arc(p), c), ...(p < 1 ? [0, 1, 2].map((i): Pixel => [30 - 11 * p + i * 1.6, -11 + 15 * p - i * 1.5, 1.7, 0.35, 'rgba(235,240,248,0.6)']) : etoile(m.x + 3.8, m.y - 4, 2.4 * pendant(d, 520, 950, 150), OR))]
    },
  },
  {
    // La lettre volette ; il sort son filet.
    cle: 'recu-filet',
    pose: 'recu',
    allure: (_, d) => {
      const abat = monte(d, 700, 900)

      return { rx: 1.2, ry: -0.8 + 1 * abat, yeux: 1.35, droit: 4.2 * monte(d, 0, 300) - 4.4 * abat, gauche: 1, dx: 0.5 * onde(d, 560) * (1 - abat) + 1.2 * abat, haut: 1 - 0.09 * pendant(d, 820, 1240, 200), pattes: marche(d, 620, 1.2 * (1 - abat)), sourit: d > 1300 }
    },
    devant: (_, d, a) => {
      const abat = monte(d, 700, 900)
      const m = main(a, 'droit')
      const n = { x: m.x + 1.2 + 1.6 * abat, y: m.y - 5.4 + 7 * abat }
      const libre = 1 - abat

      return [
        ...placer(LETTRE, 20 + 1.6 * onde(d, 620) * libre + (n.x + 1 - 20) * abat, 1.6 * libre + (n.y + 0.5) * abat + 1.3 * onde(d, 560) * libre, 0.6),
        ...(abat < 0.5 ? [-1, 1].map((sens): Pixel => [22 + 1.6 * onde(d, 620) + sens * 2.6 - 0.8, 1.4 + 1.3 * onde(d, 560) - bond(d, 440), 1.6, 0.9, BLANC]) : []),
        ...trait(m.x, m.y, n.x, n.y, 0.6, BOIS),
        [n.x, n.y - 0.4, 6.2, 0.7, '#8b5bd0'],
        ...[0, 1, 2, 3].map((i): Pixel => [n.x + 0.5 + i * 1.6, n.y + 0.3, 0.3, 3.4 - 0.5 * Math.abs(i - 1.5), 'rgba(220,210,245,0.85)']),
        [n.x + 0.6, n.y + 1.6, 5, 0.3, 'rgba(220,210,245,0.85)'],
      ]
    },
  },
  {
    // Garde-à-vous ! La lettre descend en parachute.
    cle: 'recu-salut',
    pose: 'recu',
    allure: (_, d) => {
      const droitComme = monte(d, 60, 260)

      return { haut: 1 + 0.1 * droitComme, large: 1 - 0.06 * droitComme, droit: 2.9 * droitComme, gauche: -1.2 * droitComme, yeux: 1.15, ry: -0.3, pattes: [0, 0, 0, 1.2 * pendant(d, 20, 440, 200)] }
    },
    devant: (_, d, a, peau) => {
      const la = monte(d, 120, 300)
      const y = -11 + 20 * monte(d, 0, 2200)
      const x = 20.5 + 0.7 * onde(d, 1100)

      return [
        ...surLui(a, [[15.9 - 3 * la, 7.2, 3.4 * la, 0.4, OMBRE], [15.9 - 0.4 * la, 5.6, 2.1, 1.7, peau], [15.9 - 3 * la, 5.6, 2.8 * la, 1.6, BLANC]]),
        ...[0, 1, 2].map((i): Pixel => [x - 1 + i * 2.1, y - 4.4 + (i === 1 ? -0.7 : 0), 2.1, 2, i === 1 ? '#fff3e0' : ROUGE]),
        ...trait(x - 0.6, y - 2.4, x + 1.2, y, 0.25, GRIS),
        ...trait(x + 4.9, y - 2.4, x + 3.1, y, 0.25, GRIS),
        ...placer(LETTRE, x, y, 0.62),
      ]
    },
  },
  {
    // Le calme ajuste son monocle, et lit l'enveloppe.
    cle: 'calme-monocle',
    pose: 'recu',
    temperaments: ['calme'],
    poids: 2,
    allure: (_, d) => {
      const lit = monte(d, 200, 600)

      return { rx: 1 * lit, ry: 0.2 * lit, droit: 1.4 * lit, gauche: 2.4 * pendant(d, 250, 1000), yeux: 1 + 0.1 * lit, haut: 1 + 0.03 * lit }
    },
    devant: (_, d, a) => {
      const la = monte(d, 100, 500)
      const pose = monte(d, 350, 700)
      const m = main(a, 'droit')
      const y = 6.4 + a.ry + 5 * (1 - pose)

      return [
        ...placer(LETTRE, m.x + 0.4, m.y - 3.4 + 8 * (1 - la), 0.74 * la),
        ...surLui(a, [[11 + a.rx, y, 4, 0.5, OR], [11 + a.rx, y + 3.6, 4, 0.5, OR], [10.6 + a.rx, y + 0.4, 0.5, 3.4, OR], [14.9 + a.rx, y + 0.4, 0.5, 3.4, OR], [11.1 + a.rx, y + 0.5, 3.8, 3.1, 'rgba(190,230,255,0.35)'], [15 + a.rx * 0.5, y + 3.6, 0.3, 3, OR], ...etoile(14.6 + a.rx, y + 0.6, 2.4 * pendant(d, 800, 1300, 200), BLANC)]),
      ]
    },
  },
  {
    // Le rieur sort d'une boîte à ressort.
    cle: 'rieur-ressort',
    pose: 'recu',
    temperaments: ['rieur'],
    poids: 2,
    allure: (_, d) => {
      const saute = monte(d, 220, 420)
      const rebond = Math.exp(-Math.max(0, d - 420) / 700) * Math.cos((d - 420) / 85)

      return { dy: -(6.4 + 2 * rebond) * saute, haut: 1 - 0.34 * (1 - saute) + 0.1 * rebond * saute, dx: 0.9 * onde(d, 620) * saute, yeux: 1.3, sourit: d > 900, gauche: -1 + 4 * saute, droit: -1 + 4 * saute, pattes: [2.4, 2.4, 2.4, 2.4] }
    },
    devant: (_, d, a) => {
      const saute = monte(d, 220, 420)
      const bas = 13.6 + a.dy
      const tours = [0, 1, 2, 3].map((i): Pixel => [7 + a.dx * (1 - i / 4) + (i % 2) * 0.8, bas + ((11.4 - bas) * i) / 4, 5.2, 0.55, GRIS])

      return [
        ...(saute > 0.2 ? tours : []),
        ...trait(16.6, 11, 16.6 + 2.6 * saute, 11 - 3.4 * (1 - saute) + 1 * saute, 0.8, '#6a3fb5'),
        [3.4, 11, 13.2, 5, '#8a55d6'],
        [3.4, 11, 13.2, 0.7, OR],
        ...etoile(10, 13.8, 3, OR),
      ]
    },
  },
  {
    // Le gentil serre la lettre contre lui.
    cle: 'gentil-lettre',
    pose: 'recu',
    temperaments: ['gentil'],
    poids: 2,
    allure: (_, d) => {
      const serre = monte(d, 500, 800)

      return { dy: -2.2 * arc((d - 100) / 420), sourit: serre > 0.5, yeux: 1.35, droit: 2.2 - 3.6 * serre, gauche: 2.2 - 3.6 * serre, dx: 0.9 * serre * onde(d, 900), haut: 1 - 0.03 * serre }
    },
    devant: (_, d, a, peau) => {
      const serre = monte(d, 500, 800)
      const y = -8 + 18.2 * monte(d, 0, 520)

      return [
        ...placer(LETTRE_TENDRE, 7.2 + a.dx, y + a.dy, 0.8),
        ...(serre > 0.1 ? ([[3.4 + a.dx, 11.4, 5 * serre, 1.7, peau], [16.6 + a.dx - 5 * serre, 11.4, 5 * serre, 1.7, peau]] as Pixel[]) : []),
        ...[0, 1, 2].flatMap((i): Pixel[] => {
          const p = (d - 750 - i * 330) / 1300

          return p <= 0 || p >= 1 ? [] : coeur([2, 18, 20.6][i] ?? 2, 5 - 8 * p, 2 * Math.min(1, p * 5) * (1 - p * 0.6), '#ff7a9c')
        }),
      ]
    },
  },
  {
    // Le violent ouvre son courrier d'un coup de karaté.
    cle: 'violent-karate',
    pose: 'recu',
    temperaments: ['violent'],
    poids: 2,
    allure: (_, d) => {
      const arme = pendant(d, 60, 700, 200)
      const coup = pendant(d, 560, 1300, 200)

      return { rx: 1.2, ry: 0.3 * coup, yeux: 0.8 + 0.4 * coup, droit: 4.8 * arme - 2.4 * coup, gauche: -0.8 + 1.4 * arme, dx: -1 * arme + 1.5 * coup, haut: 1 + 0.07 * arme - 0.12 * coup, large: 1 + 0.06 * coup, sourit: d > 1500 }
    },
    devant: (_, d, a, peau) => {
      const fend = borner((d - 720) / 900, 0, 1)
      const coup = pendant(d, 560, 1300, 200)
      const y = 10 + 0.3 * onde(d, 900) * (1 - fend)
      const m = main(a, 'droit')

      return [
        [18.4, 14.2, 6.4, 1.8, ACIER],
        [18.4, 14.2, 6.4, 0.5, '#b4bfce'],
        ...(fend <= 0
          ? placer(LETTRE, 18.6, y, 0.84)
          : fend < 1
            ? [...placer(MOITIE, 18.2 - 2.4 * fend, y + 1.4 * fend - 5 * arc(fend), 0.84 * (1 - 0.6 * fend)), ...placer(MOITIE, 21.8 + 2.4 * fend, y + 1.4 * fend - 5 * arc(fend), 0.84 * (1 - 0.6 * fend), 4)]
            : []),
        ...(coup > 0.1 ? [[m.x - 0.4, m.y - 0.7, 4.6, 1.5, peau] as Pixel, ...etoile(21.6, 11, 4.6 * coup, '#ffe680')] : []),
      ]
    },
  },
]
