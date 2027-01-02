import type { ClientModule, ClientPointerEvent, ClientSurface } from 'claude-code'

import type { Compagnon, Geste, Jouee, Lampes, Mouvement, Petit } from '../types'
import type { Pixel, Pose } from './bot'
import { bruitDe } from './bruits'
import { auTrot, entreEux, presDe, roleDuPetit, VIENT_MS } from './caracteres/scene'
import { corps, poser } from './corps'
import { choisir, ECHELLE, NID, placesDe, solDe } from './famille'
import { attraper, aUnSens, avancerJeu, choisirRetour, dedans, type Jeu, lancer, loinDe, type Retour, vueDe } from './jeu'
import { type Parlee, traducteur } from './langues'
import { cadenceDe } from './legerete'
import { echelleSure, loin, maison, PIXEL, type Place, TAILLE, VOL_MS } from './marche'
import { type Demande, poster } from './menu'
import { sceneDe } from './scenes'

/** Un petit et sa couleur à lui. */
export type Peint = Petit & { couleur: string }

type Props = {
  petits: Peint[]
  /** Ceux qu'un clic droit a renvoyés. */
  caches: string[]
  /** Ceux qu'on a déjà vus arriver ici : ils sont à leur place dès l'ouverture. */
  arrives: string[]
  /** Tout le monde est parti voir ton message. */
  estParti: boolean
  /** Le menu du grand est déplié : ils lui laissent la place. */
  estCouvert: boolean
  scene: Jouee
  lampes: Lampes
  /** Ils sont comme le grand. */
  compagnon?: Compagnon
  /** Combien de fois leur taille habituelle, et l'échelle du grand. */
  taille: number
  grand: number
  mouvement: Mouvement
  /** La place des jauges, à droite. */
  reserve: number
  fond: string
  encre: string
  langue: Parlee
}

/** Un petit, de sa sortie de derrière le grand jusqu'à son retour. */
type Bot = {
  petit: Peint
  x: number
  /** Déjà arrivé une autre fois : à poser à sa place, sans le faire sortir. */
  estAPoser: boolean
  /** Il a fini, ou il n'y a plus de place pour lui : il rentre pour de bon. */
  estParti: boolean
  /** Jusqu'à quand il fête la fin de son travail avant de rentrer. */
  fete: number
  /** La scène qu'il joue avec le grand avant de rentrer. */
  scene: string
  /** Où il la joue, en cellules. */
  place: number
  jeu: Jeu | null
  pose: Pose
  debut: number
  jouet: { pose: 'pique' | 'caresse'; jusqua: number } | null
  /** Le décalage de son horloge, pour qu'ils ne bougent pas tous ensemble. */
  decalage: number
}
type Prise = { id: string; depuis: number; dx: number; dy: number; x0: number; y0: number; ou: { x: number; y: number }; traces: { x: number; y: number }[] }
type Vivant = {
  envois: Demande[]
  poste: number
  props: Props
  surface: ClientSurface<Etat>
  t: number
  /** De 0, chez eux, à 1, dans ton message. */
  vol: number
  bots: Bot[]
  /** Ceux qu'on a déjà eus sous les yeux depuis l'ouverture, cachés compris. */
  connus: Set<string>
  prise: Prise | null
  survol: { id: string; x: number; y: number; t: number; sens: number; retours: number[] } | null
  /** Leurs dernières façons de rentrer, pour en changer. */
  rentres: Retour[]
  /** La dernière fois que la souris est passée sur le rappel des cachés. */
  viseRappel: number
}
type Etat = { vivant: Vivant; n: number }

const PAS_MS = 40
const VITESSE = 17
const MAINTIEN_MS = 320
const SURVOL_MS = 1800
const FETE_MS = 2600
/** Le petit assis au bout de la rangée, avec le nombre de cachés. */
const RAPPEL = { l: 6.2, h: 1.9, echelle: 0.24 }
/** Rien à l'œil, mais assez pour recevoir le clic. */
const INVISIBLE = 'rgba(128,128,128,0.01)'

const POSES: Record<Petit['etat'], Pose> = { travail: 'travail', attente: 'attente', souci: 'sonne', fini: 'fini', dodo: 'dodo' }
const ETATS: Record<Petit['etat'], string> = { travail: 'travaille', attente: 't’attend', souci: 'a un souci', fini: 'a fini', dodo: 'se repose' }
const METIERS: readonly Geste[] = ['ecrit', 'cherche', 'commande', 'pense']

/** Leur échelle ici, et celle du grand. */
const petit = (v: Vivant) => echelleSure(ECHELLE * v.props.taille, v.surface)
const grand = (v: Vivant) => echelleSure(v.props.grand, v.surface)
const largeur = (v: Vivant) => TAILLE.l * petit(v)
const hauteur = (v: Vivant) => TAILLE.h * petit(v)
const places = (v: Vivant) => placesDe(v.surface.columns, v.props.reserve, petit(v), grand(v))

const estTenu = (b: Bot) => b.jeu?.mode === 'tenu' || b.jeu?.mode === 'plafond'

const enScene = (v: Vivant, b: Bot) => b.estParti && b.scene !== '' && v.t < b.fete
const acteurDe = (v: Vivant) => v.bots.find(b => enScene(v, b))
/** La scène l'a déjà fait disparaître. */
const estDisparu = (v: Vivant, b: Bot) => enScene(v, b) && v.t - b.debut >= (sceneDe(b.scene)?.petit.disparaitA ?? Number.POSITIVE_INFINITY)

/** Où il doit être : à sa place, ou caché derrière le grand. Celui qui joue une scène garde la sienne, et les autres s'arrangent autour. */
const cibleDe = (v: Vivant, b: Bot) => {
  const acteur = acteurDe(v)

  if (b === acteur) {
    return b.place
  }
  const restent = v.bots.filter(x => x !== acteur && (!x.estParti || v.t < x.fete))
  const rang = restent.indexOf(b)
  const libres = acteur === undefined ? places(v) : places(v).toSorted((x, y) => Math.abs(x - acteur.place) - Math.abs(y - acteur.place)).slice(1).sort((x, y) => x - y)

  return rang < 0 ? NID : (libres[rang] ?? NID)
}

/** On l'attrape, ou un message arrive : la scène s'arrête, et il rentrera à pied. */
function quitterScene(v: Vivant, b: Bot) {
  if (enScene(v, b)) {
    b.x = estDisparu(v, b) ? NID : b.x
    b.scene = ''
    b.fete = v.t - PAS_MS
  }
}

const placeDe = (v: Vivant, b: Bot): Place => {
  if (b.jeu !== null) {
    return vueDe(b.jeu.pos, b.jeu.mode, v.surface)
  }
  // Il rapetisse en arrivant derrière le grand, jusqu'à disparaître.
  const p = Math.min(1, Math.max(0, (b.x - NID) / 5))
  const s = petit(v)
  const sol = solDe(v.surface, s)()

  const ici = { x: b.x + (largeur(v) * (1 - p)) / 2, y: sol + hauteur(v) * (1 - p), s: s * p }

  if (v.vol === 0) {
    return ici
  }
  const la = loin(v.surface)
  const f = v.vol * v.vol * (3 - 2 * v.vol)

  return v.vol >= 1
    ? { ...la, s: 0 }
    : { x: ici.x + (la.x - ici.x) * f, y: ici.y + (la.y - ici.y) * f - 1.2 * Math.sin(v.vol * Math.PI), s: ici.s + (la.s * 0.6 - ici.s) * f }
}

const poseDe = (v: Vivant, b: Bot): Pose =>
  b.jeu !== null ? b.jeu.mode : enScene(v, b) && v.vol === 0 ? 'scene' : v.vol > 0 ? 'vol' : Math.abs(cibleDe(v, b) - b.x) > 0.3 ? 'course' : b.jouet !== null && v.t < b.jouet.jusqua ? b.jouet.pose : POSES[b.petit.etat]

const visibles = (v: Vivant) => v.props.petits.filter(p => !v.props.caches.includes(p.id))
const montres = (v: Vivant) => (v.surface.columns === 0 ? visibles(v) : choisir(visibles(v), places(v).length))

/** Les nouveaux sortent de derrière le grand ; ceux qui ont fini font une petite danse, puis y retournent. */
function accueillir(v: Vivant) {
  const presents = montres(v)
  const sortis: string[] = []

  for (const petit of presents) {
    const deja = v.bots.find(b => b.petit.id === petit.id)

    if (deja !== undefined) {
      // Disparu dans une scène et déjà de retour : il ressort de derrière le grand.
      deja.x = estDisparu(v, deja) ? NID : deja.x
      deja.petit = petit
      deja.estParti = false
    } else {
      // Celui qu'on retrouve en ouvrant la discussion est déjà là. Un rappelé, lui, ressort.
      const estAPoser = v.props.arrives.includes(petit.id) && !v.connus.has(petit.id)

      if (!estAPoser) {
        sortis.push(petit.id)
      }
      v.bots.push({ petit, x: NID, estAPoser, estParti: false, fete: 0, scene: '', place: NID, jeu: null, pose: estAPoser ? POSES[petit.etat] : 'course', debut: v.t, jouet: null, decalage: (v.bots.length * 1370 + 400) % 9000 })
    }
  }

  for (const b of v.bots) {
    const estAbsent = !presents.some(p => p.id === b.petit.id)

    if (estAbsent && !b.estParti && !v.props.petits.some(p => p.id === b.petit.id)) {
      b.petit = { ...b.petit, etat: 'fini' }
      // Une scène à la fois : les autres font leur petite danse.
      const estLibre = b.jeu === null && v.vol === 0 && acteurDe(v) === undefined
      const scene = estLibre && v.props.scene.petit === b.petit.id ? sceneDe(v.props.scene.cle) : undefined
      const lui = maison(v.surface, grand(v))
      b.place = scene?.vient === true ? lui.x + PIXEL.l * lui.s * presDe(petit(v) / lui.s) : cibleDe(v, b)
      b.scene = scene?.cle ?? ''
      b.fete = v.t + (scene?.dureeMs ?? FETE_MS)
      b.debut = v.t
    }
    b.estParti = estAbsent
  }

  v.props.petits.forEach(p => v.connus.add(p.id))

  if (sortis.length > 0) {
    v.envois.push({ arrives: sortis, ...(v.t > 1500 && { son: 'arrive' }) })
  }

  // La largeur n'est pas connue au tout premier dessin.
  for (const b of v.surface.columns > 0 ? v.bots.filter(x => x.estAPoser) : []) {
    b.x = cibleDe(v, b)
    b.estAPoser = false
  }
}

function avancerTous(v: Vivant) {
  const r = v.surface
  const { prise } = v
  v.t += PAS_MS

  if (r.columns === 0) {
    return
  }

  const vol = v.props.estParti ? 1 : 0
  v.vol += Math.sign(vol - v.vol) * Math.min(Math.abs(vol - v.vol), PAS_MS / VOL_MS)

  if (v.vol > 0) {
    // Un message à lire passe avant le jeu.
    v.prise = null
    v.bots.forEach(b => {
      b.jeu = null
    })
  }

  if (v.prise !== null && prise !== null) {
    const b = v.bots.find(x => x.petit.id === prise.id)

    if (b === undefined) {
      v.prise = null
    } else if (!estTenu(b) && v.t - prise.depuis >= MAINTIEN_MS) {
      saisir(v, b, prise)
    } else if (estTenu(b)) {
      prise.traces = [...prise.traces, prise.ou].slice(-6)
    }
  }

  for (const b of v.bots) {
    if (b.jeu !== null || v.vol > 0) {
      quitterScene(v, b)
    }
    const cible = cibleDe(v, b)

    if (b.estParti && v.t >= b.fete && v.t - PAS_MS < b.fete && sceneDe(b.scene)?.petit.disparaitA === undefined) {
      const scene = sceneDe(b.scene)
      // Il repart de là où la scène l'a laissé.
      b.x += scene === undefined ? 0 : (roleDuPetit(scene, petit(v) / grand(v)).allure(scene.dureeMs).dx ?? 0) * PIXEL.l * petit(v)
      v.envois.push({ son: 'part' })
    }

    if (b.jeu === null) {
      const reste = cible - b.x
      // Pour une scène, il arrive pile à l'heure, d'aussi loin qu'il vienne.
      const pas = enScene(v, b) ? (Math.abs(reste) * PAS_MS) / Math.max(PAS_MS, VIENT_MS - (v.t - b.debut)) : (VITESSE * PAS_MS) / 1000
      b.x += Math.sign(reste) * Math.min(Math.abs(reste), pas)
    } else {
      b.x = b.jeu.pos.x
      b.jeu = avancerJeu(b.jeu, r, PAS_MS, { x: cible, s: petit(v), sol: solDe(r, petit(v)) })
    }
    const pose = poseDe(v, b)

    if (pose !== b.pose) {
      const son = bruitDe(b.pose, pose, b.jeu !== null)

      if (son !== null) {
        v.envois.push({ son: `petit-${son}` })
      }
      b.pose = pose
      b.debut = v.t
    }
  }
  // Certains ne rentrent pas à pied : la scène les a fait disparaître.
  v.bots = v.bots.filter(b => !b.estParti || b.jeu !== null || (b.x > NID + 0.1 && !(v.t >= b.fete && sceneDe(b.scene)?.petit.disparaitA !== undefined)))
}

function saisir(v: Vivant, b: Bot, prise: Prise) {
  b.jouet = null
  b.jeu = attraper(dedans(v.surface, prise.ou.x, prise.ou.y, petit(v)))
}

/** Combien sont cachés, et où s'assoit celui qui les rappelle, après les autres ; `null` s'il n'y en a pas. */
function rappelDe(v: Vivant) {
  const caches = v.props.petits.filter(p => v.props.caches.includes(p.id))

  if (caches.length === 0 || v.vol > 0 || v.surface.columns === 0) {
    return null
  }
  const rangs = places(v)
  const large = largeur(v)
  const ici = montres(v).length
  const apres = ici === 0 ? (rangs[0] ?? NID + large) : (rangs[ici - 1] ?? NID) + large + (visibles(v).length > ici ? 3.6 : 0.6)

  return { caches, x: Math.min(apres, v.surface.columns - v.props.reserve - RAPPEL.l), y: v.surface.rows - RAPPEL.h }
}

const estSurRappel = (v: Vivant, x: number, y: number) => {
  const r = rappelDe(v)

  return r !== null && x >= r.x && x <= r.x + RAPPEL.l && y >= r.y && y <= r.y + RAPPEL.h
}

const sous = (v: Vivant, x: number, y: number) =>
  v.bots.findLast(b => {
    const p = placeDe(v, b)

    return p.s > 0.1 && !estDisparu(v, b) && x >= p.x && x <= p.x + TAILLE.l * p.s && y >= p.y && y <= p.y + TAILLE.h * p.s
  })

/** La souris passe sur lui : il te suit des yeux, et des allers-retours sont une caresse. */
function survoler(v: Vivant, x: number, y: number) {
  const b = sous(v, x, y)

  if (b === undefined) {
    v.survol = null

    return
  }
  const avant = v.survol?.id === b.petit.id ? v.survol : { id: b.petit.id, x, y, t: v.t, sens: 0, retours: [] }
  const pas = x - avant.x
  const sens = Math.abs(pas) > 0.3 ? Math.sign(pas) : avant.sens
  const retours = sens !== avant.sens && avant.sens !== 0 ? [...avant.retours.filter(t => v.t - t < 1600), v.t] : avant.retours
  v.survol = { id: b.petit.id, x: Math.abs(pas) > 0.3 ? x : avant.x, y, t: v.t, sens, retours }

  if (retours.length >= 4) {
    v.survol.retours = []
    b.jouet = { pose: 'caresse', jusqua: v.t + 3000 }
  }
}

function suivreSouris(v: Vivant, e: ClientPointerEvent) {
  const x = e.fine?.x ?? e.x + 0.5
  const y = e.fine?.y ?? e.y + 0.5
  const { prise } = v

  if (v.vol > 0) {
    return
  }

  if (prise === null) {
    const estIci = sous(v, x, y) === undefined && estSurRappel(v, x, y)

    if (e.type === 'move') {
      survoler(v, x, y)
      v.viseRappel = estIci ? v.t : -9999
    } else if (e.type === 'down' && estIci) {
      v.viseRappel = -9999
      v.envois.push({ rappeler: true })
    } else if (e.type === 'down' && e.button === 'right') {
      const b = sous(v, x, y)

      if (b !== undefined && !b.estParti) {
        v.survol = null
        v.envois.push({ cacher: b.petit.id, son: 'part' })
      }
    } else if (e.type === 'down' && e.button === 'left') {
      const b = sous(v, x, y)

      if (b !== undefined) {
        const p = placeDe(v, b)
        v.survol = null
        v.prise = { id: b.petit.id, depuis: v.t, dx: x - p.x, dy: y - p.y, x0: x, y0: y, ou: { x: p.x, y: p.y }, traces: [] }

        if (b.jeu !== null) {
          saisir(v, b, v.prise)
        }
      }
    }

    return
  }
  const b = v.bots.find(q => q.petit.id === prise.id)

  if (b === undefined) {
    v.prise = null

    return
  }

  if (e.type === 'move') {
    if (estTenu(b) || Math.abs(x - prise.x0) > 1 || Math.abs(y - prise.y0) > 0.6) {
      const haut = y - prise.dy
      prise.ou = { x: x - prise.dx, y: haut }
      b.jouet = null
      b.jeu = { ...(b.jeu ?? attraper(placeDe(v, b))), mode: haut < -1 ? 'plafond' : 'tenu', pos: dedans(v.surface, prise.ou.x, haut, petit(v)) }
    }
  } else if (e.type === 'up') {
    v.prise = null

    if (!estTenu(b) || b.jeu === null) {
      b.jouet = { pose: 'pique', jusqua: v.t + 1100 }
    } else if (v.surface.isMotionReduced) {
      b.jeu = null
    } else {
      const avant = prise.traces.at(-4) ?? prise.traces[0] ?? prise.ou
      const duree = (Math.min(4, Math.max(1, prise.traces.length)) * PAS_MS) / 1000
      b.jeu = lancer(b.jeu.pos, (prise.ou.x - avant.x) / duree, (prise.ou.y - avant.y) / duree, choisirRetour(v.rentres, Math.random))
    }
  }
}

const estAnime = (v: Vivant) => (v.vol > 0 && v.vol < 1) || v.bots.some(b => b.jeu !== null || b.pose === 'course' || (enScene(v, b) && Math.abs(b.place - b.x) > 0.3))

/** Un petit bot par sous-discussion, à côté du grand. Ils ne parlent pas : ils ont une tétine. */
const Petits: ClientModule<Props, Etat> = (props, surface) => {
  const { Box, Text } = surface.elements
  const tr = traducteur(props.langue)
  const vivant: Vivant = surface.state?.vivant ?? { envois: [], poste: -9999, props, surface, t: 0, vol: 0, bots: [], connus: new Set(), prise: null, survol: null, viseRappel: -9999, rentres: [] }
  vivant.props = props
  vivant.surface = surface
  accueillir(vivant)

  if (surface.state === undefined) {
    let n = 0
    surface.setState({ vivant, n })
    surface.onPointer(e => {
      suivreSouris(vivant, e)

      if (vivant.prise !== null || e.type !== 'move') {
        vivant.surface.setState({ vivant, n })
      }
    })
    surface.every(PAS_MS, () => {
      const ecran = vivant.surface
      const bougeait = estAnime(vivant)
      const combien = vivant.bots.length
      avancerTous(vivant)
      n += 1
      poster(vivant, vivant.t, d => ecran.post(d))
      const sommeillent = vivant.bots.every(b => b.pose === 'dodo')
      const estTouche = vivant.t - Math.max(vivant.survol?.t ?? -9999, vivant.viseRappel) < 400
      const cadence = bougeait || estTouche || estAnime(vivant) ? 1 : ecran.isMotionReduced ? 25 : cadenceDe(vivant.props.mouvement, acteurDe(vivant) !== undefined ? 'occupe' : sommeillent ? 'dodo' : 'calme', ecran.isWindowFocused)

      // Cachés ou absents, il n'y a rien à redessiner, sauf le départ du dernier.
      if (vivant.bots.length < combien || (n % cadence === 0 && (vivant.bots.some(b => b.x > NID || b.jeu !== null) || vivant.t - vivant.viseRappel < SURVOL_MS + 200))) {
        ecran.setState({ vivant, n })
      }
    })
  }
  const { bots, survol, t } = vivant
  const vise = survol !== null && t - survol.t < SURVOL_MS ? bots.find(b => b.petit.id === survol.id && b.jeu === null && !estDisparu(vivant, b)) : undefined
  const ici = vise === undefined ? null : placeDe(vivant, vise)
  const enPlus = visibles(vivant).length - montres(vivant).length
  const dernier = bots.filter(b => !b.estParti && b.jeu === null).at(-1)
  const fin = dernier !== undefined && enPlus > 0 && dernier.pose !== 'course' ? placeDe(vivant, dernier) : null
  const acteur = acteurDe(vivant)
  const aDroite = ici !== null && ici.x > surface.columns / 2
  const rappel = rappelDe(vivant)
  const estVise = rappel !== null && t - vivant.viseRappel < SURVOL_MS

  return (
    <Box width={surface.columns || '100%'} height={surface.rows || '100%'}>
      {/* Celui qui joue passe devant les autres. */}
      {(props.estCouvert ? [] : bots).toSorted((a, b) => Number(a === acteur) - Number(b === acteur)).flatMap(b => {
        const p = placeDe(vivant, b)
        const pose = b.pose
        const moi = t + b.decalage
        const geste = METIERS[Math.floor(moi / 7000) % METIERS.length] ?? 'ecrit'
        const regard =
          b === vise && survol !== null && (pose === 'fini' || pose === 'travail' || pose === 'attente')
            ? { rx: 1.5 * Math.max(-1, Math.min(1, (2 * (survol.x - p.x)) / largeur(vivant) - 1)), ry: 1.1 * Math.max(-1, Math.min(1, (2 * (survol.y - p.y)) / hauteur(vivant) - 1)) }
            : acteur !== undefined && (pose === 'travail' || pose === 'attente')
              ? // Tout le monde regarde la scène.
                { rx: acteur.x < b.x ? -1.5 : 1.5, ry: 0 }
              : undefined
        const miroir = aUnSens(pose) && cibleDe(vivant, b) > (b.jeu?.de.x ?? b.x)

        const scene = sceneDe(b.scene)
        const depuis = b.jeu?.t ?? t - b.debut
        const aspect = { bebe: b.petit.etat, couleur: b.petit.couleur, lampes: props.lampes, compagnon: props.compagnon ?? 'claude' }

        if (pose === 'scene' && scene !== undefined) {
          const lui = maison(surface, grand(vivant))
          const entre: Pixel[] = entreEux(scene, depuis, (b.place - lui.x) / (PIXEL.l * lui.s), petit(vivant) / lui.s, tr)
          const arrive = Math.abs(b.place - b.x) > 0.3 ? corps(Box, p, { pose: 'course', t: moi, depuis }, aspect, b.place > b.x) : corps(Box, p, { pose, t: moi, depuis, role: roleDuPetit(scene, petit(vivant) / lui.s) }, aspect)

          return [...(estDisparu(vivant, b) ? [] : arrive), ...poser(Box, lui, entre)]
        }

        if (pose === 'course' && b.estParti && scene?.petit.emporte !== undefined) {
          return corps(Box, p, { pose: 'scene', t: moi, depuis, role: { cle: `petit:${scene.cle}`, allure: auTrot, devant: scene.petit.emporte } }, aspect)
        }

        return corps(Box, p, { pose, geste, t: moi, depuis, regard, loin: b.jeu === null ? undefined : loinDe(b.jeu, p, miroir) }, aspect, miroir)
      })}
      {fin !== null && (
        <Box position="absolute" left={fin.x + largeur(vivant) + 0.4} top={fin.y + hauteur(vivant) - 1.2}>
          <Text color={props.encre} bold>
            +{enPlus}
          </Text>
        </Box>
      )}
      {rappel !== null && (
        <Box key="rappel" position="absolute" left={rappel.x} top={rappel.y} width={RAPPEL.l} height={RAPPEL.h} backgroundColor={INVISIBLE}>
          {corps(
            Box,
            { x: 0, y: RAPPEL.h - TAILLE.h * RAPPEL.echelle - (estVise ? 0.25 * Math.abs(Math.sin(t / 160)) : 0), s: RAPPEL.echelle },
            { pose: estVise ? 'attente' : 'repos', t: estVise ? t : 0 },
            { bebe: 'dodo', couleur: rappel.caches[0]?.couleur ?? '#d97757', lampes: props.lampes, compagnon: props.compagnon ?? 'claude' },
          )}
          <Box position="absolute" left={TAILLE.l * RAPPEL.echelle + 0.3} bottom={0}>
            <Text color={props.encre} bold>
              {rappel.caches.length}
            </Text>
          </Box>
        </Box>
      )}
      {rappel !== null && estVise && (
        <Box key="aide" position="absolute" right={Math.max(0, surface.columns - rappel.x - 24)} bottom={RAPPEL.h + 0.3} backgroundColor={props.fond} paddingX={0.8}>
          <Text color={props.encre}>{rappel.caches.length === 1 ? tr('1 bébé caché : clique pour le rappeler') : tr('{n} bébés cachés : clique pour les rappeler', { n: rappel.caches.length })}</Text>
        </Box>
      )}
      {vise !== undefined && ici !== null && (
        <Box
          key="nom"
          position="absolute"
          {...(aDroite ? { right: Math.max(0, surface.columns - ici.x - largeur(vivant)) } : { left: ici.x })}
          bottom={surface.rows - ici.y + 0.3}
          backgroundColor={props.fond}
          paddingX={0.8}
        >
          <Text color={props.encre}>
            {vise.petit.nom.length > 32 ? `${vise.petit.nom.slice(0, 31)}…` : vise.petit.nom || tr('Sans nom')}, {tr(ETATS[vise.petit.etat])}
          </Text>
        </Box>
      )}
    </Box>
  )
}

export default Petits
