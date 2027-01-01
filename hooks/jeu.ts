import { type Gadget, GADGETS, hautDe, RANGER_MS, SORTIR_MS } from './gadgets'
import { doux } from './gadgets-outils'
import { maison, PIXEL, type Place, type Region, TAILLE } from './marche'
import { estVoyage, NOMS_VOYAGES, type NomVoyage, voyageDe } from './voyages'

/** Les façons de rentrer, une fois lancé. */
const SIMPLES = ['parachute', 'course', 'bonds', 'fusee', 'eclair', 'ballon'] as const
export type Retour = (typeof SIMPLES)[number] | NomVoyage
export const RETOURS: readonly Retour[] = [...SIMPLES, ...NOMS_VOYAGES]
export type Mode = 'tenu' | 'plafond' | 'lance' | 'sonne' | Retour

/** Combien de retours passent avant qu'un même revienne. */
const MEMOIRE = 9
/** Une façon de rentrer au hasard, autre que les dernières ; `vus` les retient. */
export function choisirRetour(vus: Retour[], hasard: () => number): Retour {
  const neufs = RETOURS.filter(r => !vus.includes(r))
  const retour = neufs[Math.min(neufs.length - 1, Math.floor(hasard() * neufs.length))] ?? 'course'
  vus.push(retour)
  vus.splice(0, vus.length - MEMOIRE)

  return retour
}

/** Le bot dans ta main, en l'air, ou en train de rentrer. Vitesses en cellules par seconde. */
export type Jeu = { mode: Mode; t: number; pos: Place; vx: number; vy: number; retour: Retour; de: Place }

const PESANTEUR = 42
/** L'app coupe tout au-dessus de la région : plus haut, il s'éloigne en rapetissant. */
const CIEL = -12
const borner = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/** Chez qui rentre celui qu'on lance : sa place, sa taille, et le sol sous ses pattes à cet endroit. */
export type Chez = { x: number; s: number; sol: (x: number) => number }

const chezLui = (r: Region): Chez => ({ x: maison(r).x, s: 1, sol: () => maison(r).y })

/** Le garde dans sa région, les pattes au plus bas sur la barre. */
export const dedans = (r: Region, x: number, y: number, s = 1): Place => ({
  x: borner(x, 0, Math.max(0, r.columns - TAILLE.l * s)),
  y: borner(y, 0, Math.max(0, r.rows - TAILLE.h * s)),
  s,
})

/** Plus haut que ça, il est si loin qu'il lui faut un gadget pour rentrer. */
const LOIN = -2.5
/** La hauteur de ce qui flotte au-dessus de sa tête, pour que l'app ne le coupe pas. */
const TOILE = 3

/** Ce qu'on voit d'une place : au-delà du bord haut, il est de plus en plus petit, avec son gadget entier. */
export const vueDe = (p: Place, mode: Mode, r: Region): Place => {
  const s = p.y < 0 ? p.s * Math.max(0.22, 1 + p.y / 15) : p.s
  const dessus = mode === 'parachute' || mode === 'ballon' ? TOILE : estVoyage(mode) ? (voyageDe(mode).marge ?? 0) : 0
  const marge = Math.min(dessus * s, maison(r, p.s).y)

  return { x: p.x + (TAILLE.l * (p.s - s)) / 2, y: Math.max(marge, p.y), s }
}

/** Son échelle avec cet objet : la sienne, ou un peu moins quand la fenêtre est trop basse. Il y passe en douceur. */
export function echelleAvec(g: Gadget, d: number, s: number, rows: number): number {
  const tient = Math.min(s, rows / (TAILLE.h + hautDe(g) * PIXEL.h))

  return s + (tient - s) * doux(borner(Math.min(d / SORTIR_MS, (GADGETS[g].dureeMs - d) / RANGER_MS), 0, 1))
}

/** Ce qu'il sort quand il est très haut. Ceux qui se prennent au sol attendent qu'il ait atterri. */
export const DU_CIEL: Record<Retour, Retour> = {
  parachute: 'parachute',
  course: 'parachute',
  fusee: 'fusee',
  eclair: 'fusee',
  ballon: 'ballon',
  bonds: 'ballon',
  catapulte: 'parachute',
  velo: 'ballon',
  taupe: 'ascenseur',
  teleport: 'parachute',
  escargot: 'ballon',
  soucoupe: 'soucoupe',
  tapis: 'tapis',
  pigeon: 'pigeon',
  ascenseur: 'ascenseur',
  liane: 'liane',
  colis: 'colis',
}
/** Une fois par terre, ceux qui tombent du ciel n'ont plus de sens. */
const PAR_TERRE: Partial<Record<Retour, Retour>> = { parachute: 'course', ballon: 'bonds', ascenseur: 'velo', liane: 'catapulte', colis: 'taupe' }
/** Plus près que ça, il finit à pied : inutile de sortir une catapulte. */
const PRES = 9

/** Il va vers la gauche dans ces dessins-là : à retourner pour aller vers la droite. */
export const aUnSens = (mode: string): boolean => mode === 'course' || mode === 'eclair' || mode === 'fusee' || mode === 'bonds' || (estVoyage(mode) && voyageDe(mode).aUnSens === true)

/** Ce qui le sépare de son point de départ, en pixels de sa grille ; `miroir` quand on le dessine retourné. */
export const loinDe = (j: Jeu, ici: Place, miroir = false) => ({ x: ((miroir ? -1 : 1) * (j.de.x - ici.x)) / (PIXEL.l * ici.s), y: (j.de.y - ici.y) / (PIXEL.h * ici.s) })

export const attraper = (pos: Place): Jeu => ({ mode: 'tenu', t: 0, pos, vx: 0, vy: 0, retour: 'course', de: pos })

export const lancer = (pos: Place, vx: number, vy: number, retour: Retour): Jeu => ({
  mode: 'lance',
  t: 0,
  pos,
  vx: borner(vx, -140, 140),
  vy: borner(vy, -50, 50),
  retour,
  de: pos,
})

/** Un pas de plus ; `null` quand il est rentré. */
export function avancerJeu(j: Jeu, r: Region, pasMs: number, chez: Chez = chezLui(r)): Jeu | null {
  const t = j.t + pasMs
  const dt = pasMs / 1000
  const { s } = chez
  const murDroit = Math.max(0, r.columns - TAILLE.l * s)
  const passer = (mode: Mode, pos: Place = j.pos): Jeu => ({ ...j, mode, t: 0, pos, vx: 0, vy: 0, de: pos })
  const rentrer = (pos: Place) => {
    const reste = Math.abs(pos.x - chez.x)
    const retour = PAR_TERRE[j.retour] ?? j.retour

    return reste < 1 ? null : passer(reste < PRES && estVoyage(retour) ? 'course' : retour, pos)
  }

  if (estVoyage(j.mode)) {
    const v = voyageDe(j.mode)
    const sol = { x: chez.x, y: chez.sol(v.finitAPied === true ? j.de.x : chez.x) }

    if (t >= v.dureeMs) {
      const pos = { x: v.finitAPied === true ? j.de.x : chez.x, y: sol.y, s }

      return v.finitAPied === true && Math.abs(pos.x - chez.x) > 1 ? passer('course', pos) : null
    }
    const { x, y } = v.place(t, j.de, sol)

    return { ...j, t, pos: { x: borner(x, 0, murDroit), y: Math.min(y, sol.y), s } }
  }

  switch (j.mode) {
    case 'tenu':
    case 'plafond':
      return { ...j, t }
    case 'lance': {
      let { vx } = j
      let vy = j.vy + PESANTEUR * dt
      let x = j.pos.x + vx * dt
      let y = j.pos.y + vy * dt

      if (x < 0 || x > murDroit) {
        x = borner(x, 0, murDroit)
        vx *= -0.6
      }

      if (y < CIEL) {
        y = CIEL
        vy = Math.max(0, vy)
      }

      const sol = chez.sol(x)

      // Au plus loin, il sort toujours un gadget ; en l'air tout près, seulement s'il en avait un de prévu.
      const gadget = DU_CIEL[j.retour]

      if (vy > 0 && (y < LOIN || (gadget === j.retour && vy > 5 && sol - y > 3))) {
        return { ...passer(gadget, { x, y, s }), vx, vy: Math.min(vy, 8) }
      }

      if (y >= sol) {
        const pos = { x, y: sol, s }

        if (vy > 9) {
          return { ...j, t, pos, vx: vx * 0.7, vy: -vy * 0.45 }
        }

        // Posé doucement, il repart aussitôt ; tombé de haut, il voit des étoiles.
        return t > 500 ? { ...passer('sonne', pos), vx: vx * 0.6 } : rentrer(pos)
      }

      return { ...j, t, pos: { x, y, s }, vx, vy }
    }
    case 'sonne': {
      const vx = j.vx * 0.85
      const x = borner(j.pos.x + vx * dt, 0, murDroit)
      const pos = { x, y: chez.sol(x), s }

      return t > 1300 ? rentrer(pos) : { ...j, t, pos, vx }
    }
    case 'parachute': {
      const vy = j.vy + ((j.pos.y < 0 ? 7 : 4.2) - j.vy) * Math.min(1, dt * 6)
      const voulu = borner((chez.x - j.pos.x) * 0.9, -24, 24) + 5 * Math.sin(t / 380)
      const vx = j.vx + (voulu - j.vx) * Math.min(1, dt * 3)
      const pos = { x: borner(j.pos.x + vx * dt, 0, murDroit), y: j.pos.y + vy * dt, s }
      const sol = chez.sol(pos.x)

      return pos.y >= sol ? rentrer({ ...pos, y: sol }) : { ...j, t, pos, vx, vy }
    }
    case 'ballon': {
      // Il redescend pendu à son ballon, qui éclate juste avant le sol.
      const vy = j.vy + ((j.pos.y < 0 ? 6 : 3) - j.vy) * Math.min(1, dt * 5)
      const voulu = borner((chez.x - j.pos.x) * 0.8, -20, 20) + 9 * Math.sin(t / 520)
      const vx = j.vx + (voulu - j.vx) * Math.min(1, dt * 2.5)
      const x = borner(j.pos.x + vx * dt, 0, murDroit)
      const sol = chez.sol(x)
      const pos = { x, y: Math.min(sol, j.pos.y + vy * dt), s }

      return sol - pos.y < 1.4 ? { ...passer('lance', pos), retour: j.retour === 'ballon' || j.retour === 'bonds' ? 'course' : j.retour } : { ...j, t, pos, vx, vy }
    }
    case 'course': {
      const reste = chez.x - j.pos.x
      const x = j.pos.x + Math.sign(reste) * Math.min(Math.abs(reste), 34 * Math.min(1, t / 300) * dt)

      return Math.abs(reste) <= 0.3 ? null : { ...j, t, pos: { x, y: chez.sol(x), s } }
    }
    case 'bonds': {
      const total = Math.max(1, Math.round(Math.abs(j.de.x - chez.x) / 9)) * 420
      const p = t / total
      const x = j.de.x + (chez.x - j.de.x) * p
      const sol = chez.sol(x)

      return p >= 1
        ? null
        : { ...j, t, pos: { x, y: sol - Math.min(sol, 2.6) * Math.abs(Math.sin((t / 420) * Math.PI)), s } }
    }
    case 'fusee': {
      const sol = chez.sol(chez.x)
      const p = t / (900 + Math.abs(j.de.x - chez.x) * 12 + (sol - j.de.y) * 70)
      const doux = p * p * (3 - 2 * p)

      return p >= 1
        ? null
        : { ...j, t, pos: { x: j.de.x + (chez.x - j.de.x) * doux, y: j.de.y + (sol - j.de.y) * doux - Math.min(sol, 6) * Math.sin(p * Math.PI) * (sol - j.de.y < 1 ? 1 : 0.3), s } }
    }
    case 'eclair': {
      // Une traînée trop rapide pour l'œil : il prend son élan, puis file d'un trait.
      const p = borner((t - 450) / 160, 0, 1)

      const x = Math.max(0, j.de.x + (chez.x - j.de.x) * p - (t < 450 ? (Math.sign(chez.x - j.de.x) * t) / 300 : 0))

      return t > 640 ? null : { ...j, t, pos: { x, y: chez.sol(x), s } }
    }
  }
}
