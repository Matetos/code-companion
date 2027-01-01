import type { NomJeu } from '../types'
import { TAILLE } from './marche'

/** Les mini-jeux. Tout se compte en cellules, environ deux fois plus hautes que larges, et en secondes. */
export const JEUX: Record<NomJeu, { nom: string; signe: string; aide: string }> = {
  pong: { nom: 'Pong', signe: '🏓', aide: 'Bouge la souris. Premier à 5.' },
  pluie: { nom: 'Pluie de cookies', signe: '🍪', aide: 'Attrape les cookies, évite les bugs.' },
  tape: { nom: 'Tape-bugs', signe: '🔨', aide: 'Clique les bugs. Pas les bébés !' },
  course: { nom: 'Grande course', signe: '🏃', aide: 'Clique pour sauter.' },
}
export const NOMS = Object.keys(JEUX) as NomJeu[]
export const estJeu = (v: unknown): v is NomJeu => typeof v === 'string' && Object.hasOwn(JEUX, v)

export type Champ = { l: number; h: number }
export type Commande = { x: number; y: number; clic: boolean }
type Commun = { t: number; score: number; fin: 'gagne' | 'perdu' | 'fini' | null; /** Les bruits de ce pas. */ sons: string[] }
export type Pong = Commun & { jeu: 'pong'; lui: number; b: { x: number; y: number; vx: number; vy: number }; moi: number; bot: number; erreur: number; pause: number }
export type Chute = { x: number; y: number; vy: number; type: 'cookie' | 'cafe' | 'bug' }
export type Pluie = Commun & { jeu: 'pluie'; vies: number; x: number; objets: Chute[]; prochain: number; miam: number; aie: number }
export type Trou = { type: 'bug' | 'dore' | 'bebe'; de: number; a: number; touche: number | null; teinte: number }
export type Tape = Commun & { jeu: 'tape'; trous: (Trou | null)[]; prochain: number }
export type Course = Commun & { jeu: 'course'; y: number; vy: number; obstacles: { x: number; l: number; h: number }[]; prochain: number }
export type Partie = Pong | Pluie | Tape | Course
type Hasard = () => number

const borner = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

export const PONG = { but: 5, raquette: { x: 2, l: 0.8, h: 2.8 }, bot: { s: 0.32, recul: 6, h: 2.3 }, balle: { l: 1.1, h: 0.54 } } as const
export const PLUIE = { s: 0.5, vies: 3 } as const
export const TAPE = { colonnes: 4, rangees: 2, duree: 30 } as const
export const COURSE = { x: 5, s: 0.42, sol: 0.4, saut: 13, pesanteur: 34 } as const

const service = (c: Champ, sens: number, hasard: Hasard) => ({ x: c.l / 2, y: c.h / 2, vx: 26 * sens, vy: (hasard() - 0.5) * 6 })

export function commencer(jeu: NomJeu, c: Champ, hasard: Hasard): Partie {
  const commun = { t: 0, score: 0, fin: null, sons: [] }

  switch (jeu) {
    case 'pong':
      return { ...commun, jeu, lui: 0, b: service(c, -1, hasard), moi: c.h / 2, bot: c.h / 2, erreur: 0, pause: 0.9 }
    case 'pluie':
      return { ...commun, jeu, vies: PLUIE.vies, x: c.l / 2, objets: [], prochain: 0.5, miam: -9, aie: -9 }
    case 'tape':
      return { ...commun, jeu, trous: Array.from({ length: TAPE.colonnes * TAPE.rangees }, () => null), prochain: 0.6 }
    case 'course':
      return { ...commun, jeu, y: 0, vy: 0, obstacles: [], prochain: 1.4 }
  }
}

/** Un pas de plus. Une partie finie ne bouge plus. */
export function avancerPartie(p: Partie, c: Champ, dt: number, cmd: Commande, hasard: Hasard): Partie {
  if (p.fin !== null) {
    return p.sons.length === 0 ? p : { ...p, sons: [] }
  }

  switch (p.jeu) {
    case 'pong':
      return pong({ ...p, t: p.t + dt, sons: [] }, c, dt, cmd, hasard)
    case 'pluie':
      return pluie({ ...p, t: p.t + dt, sons: [] }, c, dt, cmd, hasard)
    case 'tape':
      return tape({ ...p, t: p.t + dt, sons: [] }, c, cmd, hasard)
    case 'course':
      return course({ ...p, t: p.t + dt, sons: [] }, c, dt, cmd, hasard)
  }
}

function pong(p: Pong, c: Champ, dt: number, cmd: Commande, hasard: Hasard): Pong {
  const { raquette, bot, balle } = PONG
  const moi = borner(cmd.y, raquette.h / 2, c.h - raquette.h / 2)
  // Il est fort, mais pas parfait : il vise un peu à côté et court moins vite que la balle.
  const cible = p.b.vx > 0 ? p.b.y + p.erreur : c.h / 2
  const pas = (5.2 + 0.5 * p.score) * dt
  const lui = borner(p.bot + borner(cible - p.bot, -pas, pas), bot.h / 2, c.h - bot.h / 2)
  const suite = { ...p, moi, bot: lui }

  if (p.pause > 0) {
    return { ...suite, pause: p.pause - dt }
  }
  let { vx, vy } = p.b
  const avant = p.b.x
  let x = avant + vx * dt
  let y = p.b.y + vy * dt
  const sons: string[] = []
  let { erreur } = p

  if (y < balle.h / 2 || y > c.h - balle.h / 2) {
    y = borner(y, balle.h / 2, c.h - balle.h / 2)
    vy = -vy
  }
  const gauche = raquette.x + raquette.l + balle.l / 2
  const droite = c.l - bot.recul - balle.l / 2
  const renvoyer = (bord: number, centre: number, h: number, son: string) => {
    x = bord
    vx = -Math.sign(vx) * Math.min(62, Math.abs(vx) * 1.07)
    vy = borner(((y - centre) / (h / 2)) * 7.5 + vy * 0.25, -10, 10)
    sons.push(son)
  }

  if (vx < 0 && avant >= gauche && x <= gauche && Math.abs(y - moi) < (raquette.h + balle.h) / 2) {
    renvoyer(gauche, moi, raquette.h, 'tic')
    erreur = (hasard() - 0.5) * 2.6
  } else if (vx > 0 && avant <= droite && x >= droite && Math.abs(y - lui) < (bot.h + balle.h) / 2) {
    renvoyer(droite, lui, bot.h, 'tac')
  }

  if (x < -1 || x > c.l + 1) {
    const pourMoi = x > c.l
    const score = p.score + (pourMoi ? 1 : 0)
    const sien = p.lui + (pourMoi ? 0 : 1)
    const fin = score >= PONG.but ? 'gagne' : sien >= PONG.but ? 'perdu' : null

    return { ...suite, score, lui: sien, fin, erreur: 0, pause: 0.9, b: service(c, pourMoi ? 1 : -1, hasard), sons: [fin ?? (pourMoi ? 'point' : 'rate')] }
  }

  return { ...suite, erreur, b: { x, y, vx, vy }, sons }
}

function pluie(p: Pluie, c: Champ, dt: number, cmd: Commande, hasard: Hasard): Pluie {
  const large = TAILLE.l * PLUIE.s
  const haut = TAILLE.h * PLUIE.s
  const x = borner(p.x + borner(cmd.x - p.x, -75 * dt, 75 * dt), large / 2, c.l - large / 2)
  const sons: string[] = []
  let { score, vies, miam, aie, prochain } = p
  const objets = p.objets
    .map(o => ({ ...o, y: o.y + o.vy * dt }))
    .filter(o => {
      if (o.y > c.h) {
        return false
      }

      if (o.y < c.h - haut + 0.4 || Math.abs(o.x - x) > large / 2 + 0.4) {
        return true
      }

      if (o.type === 'bug') {
        vies -= 1
        aie = p.t
        sons.push('aie')
      } else {
        score += o.type === 'cafe' ? 3 : 1
        miam = p.t
        sons.push('miam')
      }

      return false
    })
  prochain -= dt

  if (prochain <= 0) {
    const de = hasard()
    objets.push({ x: 2 + hasard() * (c.l - 4), y: -1, vy: (3.6 + Math.min(5.5, p.t / 9)) * (0.85 + 0.4 * hasard()), type: de < 0.34 ? 'bug' : de < 0.42 ? 'cafe' : 'cookie' })
    prochain = Math.max(0.3, 0.85 - p.t / 90)
  }
  const fin = vies <= 0 ? 'fini' : null

  return { ...p, x, objets, score, vies, miam, aie, prochain, fin, sons }
}

/** La case d'un trou, dans le champ. */
export const caseDe = (i: number, c: Champ) => ({ x: ((i % TAPE.colonnes) * c.l) / TAPE.colonnes, y: (Math.floor(i / TAPE.colonnes) * c.h) / TAPE.rangees, l: c.l / TAPE.colonnes, h: c.h / TAPE.rangees })

function tape(p: Tape, c: Champ, cmd: Commande, hasard: Hasard): Tape {
  const sons: string[] = []
  let { score, prochain } = p
  const trous = p.trous.map((o, i) => {
    if (o === null || p.t > (o.touche === null ? o.a : o.touche + 0.35)) {
      return null
    }
    const k = caseDe(i, c)

    if (!cmd.clic || o.touche !== null || cmd.x < k.x || cmd.x > k.x + k.l || cmd.y < k.y || cmd.y > k.y + k.h) {
      return o
    }
    score = Math.max(0, score + (o.type === 'bug' ? 1 : o.type === 'dore' ? 3 : -2))
    sons.push(o.type === 'bebe' ? 'aie' : 'tape')

    return { ...o, touche: p.t }
  })
  const libres = trous.flatMap((o, i) => (o === null ? [i] : []))

  if (p.t >= prochain && libres.length > 0) {
    const de = hasard()
    const ou = libres[Math.min(libres.length - 1, Math.floor(hasard() * libres.length))] ?? 0
    const avance = p.t / TAPE.duree
    trous[ou] = { type: de < 0.27 ? 'bebe' : de < 0.37 ? 'dore' : 'bug', de: p.t, a: p.t + 1.6 - 0.7 * avance, touche: null, teinte: Math.floor(hasard() * 9) }
    prochain = p.t + 0.75 - 0.35 * avance
  }
  const fin = p.t >= TAPE.duree ? 'fini' : null

  return { ...p, trous, score, prochain, fin, sons }
}

export const vitesseDe = (t: number) => 26 + Math.min(24, t * 0.55)

function course(p: Course, c: Champ, dt: number, cmd: Commande, hasard: Hasard): Course {
  const { x: ici, s, saut, pesanteur } = COURSE
  const vitesse = vitesseDe(p.t)
  const sons: string[] = []
  let { y, vy } = p

  if (cmd.clic && y <= 0.25 && vy <= 0) {
    vy = saut
    y = 0
    sons.push('saut')
  }
  y = Math.max(0, y + vy * dt)
  vy = y > 0 ? vy - pesanteur * dt : 0
  let { prochain } = p
  const obstacles = p.obstacles.map(o => ({ ...o, x: o.x - vitesse * dt })).filter(o => o.x + o.l > -1)
  prochain -= dt

  if (prochain <= 0) {
    obstacles.push({ x: c.l, l: 1.6 + 1.8 * hasard(), h: 0.9 + 0.6 * hasard() })
    prochain = 1.05 + 0.9 * hasard()
  }
  // Un peu de marge, pour que ce soit toujours juste.
  const estTouche = obstacles.some(o => o.x < ici + TAILLE.l * s - 1.3 && o.x + o.l > ici + 1.3 && y < o.h - 0.15)

  return { ...p, y, vy, obstacles, prochain, score: Math.floor(p.t * 10), fin: estTouche ? 'fini' : null, sons: estTouche ? [...sons, 'aie'] : sons }
}

export const VERDICTS: Record<'gagne' | 'perdu' | 'record' | 'fini', readonly string[]> = {
  gagne: ['Je t’ai laissé gagner. Évidemment.', 'La balle était truquée.', 'Bien joué. Je demande une revanche, un arbitre et un mouchoir.', 'J’avais le soleil dans l’antenne.', 'Tu t’es entraîné en cachette, avoue.'],
  perdu: ['Et le public est en délire !', 'Facile. Une autre ? Je jouerai avec une seule patte.', 'Je m’entraîne pendant que tu dors.', 'Pas mal, pour quelqu’un sans antenne.', 'Champion du monde. De cette fenêtre.'],
  record: ['NOUVEAU RECORD ! On le dit à tout le monde ?', 'Record battu ! Je n’ai jamais vu ça.', 'Alors là, je retire mon antenne devant toi.', 'Ton meilleur score ! Je suis fier de nous.'],
  fini: ['Encore une ? Allez, encore une.', 'On était si près du record. Enfin, presque.', 'C’était l’échauffement, ça compte pas.', 'Je suis sûr que le prochain sera le bon.', 'On ne dira rien à personne.'],
}
