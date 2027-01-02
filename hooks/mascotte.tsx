import type { ClientModule, ClientPointerEvent, ClientSurface } from 'claude-code'

import type { Avis, Effort, Fete, Geste, Humeur, Jouee, Mouvement, Petit, Reglages } from '../types'
import { type Acte, ACTE, estEnPassage, suivreActe, vueActe } from './attitudes'
import { type Progression, SERRURES } from './aventure'
import { ALLURE_EFFORT, type Aspect, type Jouet, type Pose } from './bot'
import { bruitDe } from './bruits'
import { corps } from './corps'
import { estGadget, type Gadget, GADGETS, NOMS_GADGETS } from './gadgets'
import { attraper, avancerJeu, choisirRetour, dedans, echelleAvec, type Jeu, lancer, loinDe, type Retour, vueDe } from './jeu'
import { type Parlee, traducteur } from './langues'
import { cadenceDe } from './legerete'
import { avancer, depart, echelleSure, maison, type Marche, type Place, TAILLE } from './marche'
import { boutonDe, type Carre, type Case, casesDe, type Demande, estDans, grilleDe, menuDe, NOMS_PAGES, type Page, PAGES, PIEDS, poster } from './menu'
import { roleDuGrand } from './caracteres/scene'
import { type Bavard, enLignes, muet, parler } from './paroles'
import { sceneDe } from './scenes'
import { envie, retenir } from './spontane'
import { TEMPERAMENTS } from './temperaments'

type Props = {
  humeur: Humeur
  geste: Geste
  effort: Effort
  detail: string
  avis: Avis
  estParti: boolean
  projet: string
  /** Combien de petits sont cachés. */
  caches: number
  aspect: Aspect
  /** Cette discussion est née d'une autre : c'est un petit, tout seul. */
  bebe: boolean
  /** Son échelle voulue : 1 d'habitude. */
  taille: number
  mouvement: Mouvement
  /** Un petit ne dit jamais rien : il se fait comprendre par gestes. */
  estMuet: boolean
  scene: Jouee
  aVuMenu: boolean
  /** Le mod croit le menu déplié : il faut le lui dire quand ça change. */
  menuOuvert: boolean
  /** Ce qui est débloqué, et où en est le jeu d'objectifs. */
  ouverts: string[]
  jeu: Progression
  /** Le dernier cadeau gagné. */
  fete: Fete
  /** La clé de sa couleur, dans les réglages. */
  couleur: string
  /** Les objets donnés en dernier, le plus récent d'abord. */
  derniers: string[]
  heure: number
  bulle: string
  encre: string
  accent: string
  parole: Reglages['parole']
  langue: Parlee
}
/** Gardé d'une image à l'autre : l'horloge et la souris, branchées une fois, lisent et écrivent là. */
type Vivant = {
  props: Props
  surface: ClientSurface<Etat>
  m: Marche
  jeu: Jeu | null
  /** Où tu le tiens, par rapport à son coin, et ses dernières places pour en tirer l'élan. */
  prise: { dx: number; dy: number; x0: number; y0: number; traces: { x: number; y: number }[]; ou: { x: number; y: number } }
  /** Depuis quand le bouton est enfoncé sur lui, tant qu'on ne sait pas si c'est un clic ou un maintien. */
  appui: number | null
  piques: number[]
  /** Le début du dernier câlin ; 0 quand il n'y en a pas eu. */
  calin: number
  sursautJusqua: number
  /** Ce que la souris vient de lui faire, et jusqu'à quand il le montre. */
  jouet: { pose: Jouet; jusqua: number; estSeul?: boolean } | null
  /** La fin du dernier objet qu'il a eu en main, et les derniers, pour en changer. */
  dernierObjet: number
  recents: Gadget[]
  /** Le temps passé à travailler depuis ton dernier message. */
  labeur: number
  /** Comment il vit son humeur du moment. */
  acte: Acte
  /** La scène qu'il joue avec un petit, et la dernière dont il a entendu parler. */
  scene: { cle: string; debut: number } | null
  sceneVue: number
  /** La souris au-dessus de lui : où il regarde, et les allers-retours récents. */
  survol: { rx: number; ry: number; t: number; x: number; sens: number; retours: number[] }
  /** Le menu du clic droit : quand la souris l'a touché pour la dernière fois, sa page, et le lot de cases montré. */
  menu: { t: number; page: Page; lot: number; rayon: string | null } | null
  /** L'ouverture du menu, de 0 à 1, et son cadre, gardé le temps qu'il se referme. */
  volet: { p: number; cadre: Carre | null }
  /** La souris, pour allumer la case visée. */
  souris: { x: number; y: number }
  /** Quand il a dit au mod que le menu s'ouvrait ou se fermait. */
  ditMenu: number
  /** Le dernier cadeau dont il a entendu parler, et ce qu'il lui reste à sortir du paquet. */
  feteVue: number
  aSortir: Gadget[]
  /** Le temps passé devant la personne, pas encore compté. */
  presence: number
  /** Ce qui est débloqué, rangé une fois pour toutes tant que rien ne change. */
  affaires: { liste: string[]; ouverts: ReadonlySet<string>; objets: Gadget[] }
  envois: Demande[]
  poste: number
  /** Combien de fois tu l'as lancé, et ses dernières façons de rentrer. */
  vols: number
  rentres: Retour[]
  pose: Pose
  debut: number
  bavard: Bavard
  /** Le dernier geste entendu, pour ne faire chaque bruit qu'une fois. */
  entendu: { pose: Pose; sursaut: number }
}
type Etat = { vivant: Vivant; n: number }

const PAS_MS = 40
const SURSAUT_MS = 1400
const REACTION_MS = 2800
/** Un appui plus court que ça est un clic. */
const MAINTIEN_MS = 320
/** À quel rythme il se demande s'il a envie d'un objet. */
const ENVIE_MS = 5000

const RAPPEL_MS = 1500
const MENU_MS = 20_000
/** Le menu se déplie en trois images. */
const VOLET_MS = 120
const MINUTE_MS = 60_000
/** Ses paroles laissent la place à l'objet qu'il a en main. */
const RECUL = 4
const ETATS: Record<Humeur, Petit['etat']> = { repos: 'dodo', recu: 'travail', travail: 'travail', attente: 'attente', fini: 'fini', dodo: 'dodo' }

const LEGER = 'rgba(128,128,128,0.22)'
/** Les cases qui ouvrent un rayon. */
const RAYON = 'rgba(128,128,128,0.4)'

const estAuRepos = (v: Vivant) => v.pose === 'repos' || v.pose === 'dodo' || (v.pose === 'fini' && v.acte.pose === 'repos')

function poseDe(v: Vivant): Pose {
  const jouet = v.jouet !== null && v.m.t < v.jouet.jusqua ? v.jouet.pose : null

  if (v.jeu !== null) {
    return v.jeu.mode === 'tenu' && jouet === 'secoue' ? jouet : v.jeu.mode
  }

  return v.m.phase !== 'maison' ? 'vol' : v.m.t < v.sursautJusqua ? 'pique' : v.scene !== null ? 'scene' : jouet !== null && jouet !== 'secoue' ? jouet : v.props.humeur
}

/** Ce qui est débloqué. */
function affairesDe(v: Vivant) {
  const { ouverts } = v.props

  // La liste arrive neuve à chaque image, mais ne change presque jamais.
  if (v.affaires.liste.length !== ouverts.length || v.affaires.liste.at(-1) !== ouverts.at(-1)) {
    const lus = new Set(ouverts)
    v.affaires = { liste: ouverts, ouverts: lus, objets: NOMS_GADGETS.filter(g => lus.has(`objet:${g}`)) }
  }

  return v.affaires
}

/** Ce qu'il décide tout seul : ses attitudes, ses objets, et son rôle quand un petit s'en va. */
function vivre(v: Vivant) {
  const { props, m } = v
  const temperament = props.aspect.temperament ?? 'normal'
  const estPose = m.phase === 'maison' && v.jeu === null
  v.labeur = props.humeur === 'recu' ? 0 : v.labeur + (props.humeur === 'travail' ? PAS_MS : 0)

  if (props.scene.n !== v.sceneVue) {
    v.sceneVue = props.scene.n

    // Une scène commencée va jusqu'au bout.
    if (estPose && v.appui === null && v.scene === null && sceneDe(props.scene.cle)?.grand !== undefined) {
      v.scene = { cle: props.scene.cle, debut: m.t }
      v.menu = null
    }
  }

  if (v.scene !== null) {
    const scene = sceneDe(v.scene.cle)
    const t = m.t - v.scene.debut
    v.envois.push(...(scene?.sons ?? []).filter(s => s.t >= t - PAS_MS && s.t < t).map(({ son }) => ({ son })))

    if (!estPose || t >= (scene?.dureeMs ?? 0)) {
      v.scene = null
    }
  }

  if (props.fete.n !== v.feteVue) {
    v.feteVue = props.fete.n
    v.aSortir = ['cadeau', ...(estGadget(props.fete.objet) && props.fete.objet !== 'cadeau' ? [props.fete.objet] : [])]
  }

  if (estPose && v.aSortir.length > 0 && v.jouet === null && v.scene === null && v.menu === null && v.appui === null && v.m.t >= v.sursautJusqua) {
    prendre(v, v.aSortir.shift() ?? 'cadeau', true)
  }
  v.acte = suivreActe(v.acte, { pose: props.humeur, geste: props.geste, temperament, effort: props.effort }, m.t, Math.random)

  if (estPose && v.jouet === null && v.scene === null && v.menu === null && v.appui === null && v.pose === props.humeur && Math.floor(m.t / ENVIE_MS) !== Math.floor((m.t - PAS_MS) / ENVIE_MS)) {
    const objet = envie(
      { objets: affairesDe(v).objets, humeur: props.humeur, geste: props.geste, effort: props.effort, temperament, depuisMs: m.t - v.debut, dernierMs: m.t - v.dernierObjet, labeurMs: v.labeur, heure: props.heure, recents: v.recents },
      Math.random,
    )

    if (objet !== null) {
      prendre(v, objet, true)
    }
  }
}

/** Sa taille : un petit tout seul dans sa discussion est plus petit que le grand. */
/** Les petits du Cosmonaute sont hauts : même s'il est petit, sa bulle passe au-dessus de leurs fleurs. */
const AU_DESSUS_DES_FLEURS = 1.3
const echelleDe = (v: Vivant) => echelleSure(v.props.taille, v.surface)
const chezLui = (v: Vivant) => maison(v.surface, echelleDe(v))
/** Sa place, l'objet qu'il a en main compris : l'app couperait ce qui dépasse en haut. */
const avecObjet = (v: Vivant) => {
  const pose = v.jouet?.pose

  return v.jouet === null || v.surface.rows <= 0 || !estGadget(pose) ? chezLui(v) : maison(v.surface, echelleAvec(pose, GADGETS[pose].dureeMs - (v.jouet.jusqua - v.m.t), echelleDe(v), v.surface.rows))
}
const estSur = (v: Vivant, p: Place, x: number, y: number) => x >= p.x && x <= p.x + TAILLE.l * echelleDe(v) && y >= p.y && y <= p.y + TAILLE.h * echelleDe(v)

function casesOuvertes(v: Vivant) {
  const page = v.menu?.page ?? 'objets'
  const grille = grilleDe(v.m.pos, v.surface, page)

  return casesDe(page, {
    tenue: v.props.aspect.tenue ?? {},
    couleur: v.props.couleur,
    ouverts: affairesDe(v).ouverts,
    jeu: v.props.jeu,
    temperament: v.props.aspect.temperament ?? 'normal',
    caches: v.props.caches,
    rayon: v.menu?.rayon ?? null,
    derniers: v.props.derniers.filter(estGadget),
    ...(grille !== null && { places: grille.places }),
  })
}

/** Le menu quand il est ouvert et qu'il a la place. */
const menuOuvert = (v: Vivant) => (v.menu !== null && v.m.phase === 'maison' && v.jeu === null ? menuDe(v.m.pos, v.surface, v.menu.page, casesOuvertes(v).length, v.menu.lot) : null)

/** Tant que le menu n'a jamais servi, la souris sur lui rappelle comment l'ouvrir. */
const rappelVisible = (v: Vivant) => !v.props.aVuMenu && v.menu === null && v.m.phase === 'maison' && v.jeu === null && v.appui === null && v.m.t - v.survol.t < RAPPEL_MS && grilleDe(v.m.pos, v.surface, 'objets') !== null

function ouvrirMenu(v: Vivant) {
  v.menu = { t: v.m.t, page: 'objets', lot: 0, rayon: null }
  v.envois.push({ son: 'clic' })

  if (!v.props.aVuMenu) {
    v.envois.push({ aVuMenu: true })
  }
}

/** Un câlin dure douze secondes au plus, puis il lui faut un moment pour s'en remettre. */
const CALIN = { msMax: 12_000, reposMs: 8000 }

function cajoler(v: Vivant) {
  const { t } = v.m

  if (v.jouet?.pose !== 'caresse' || t >= v.jouet.jusqua) {
    if (t < v.calin + CALIN.msMax + CALIN.reposMs && v.calin > 0) {
      return
    }
    v.calin = t
    v.envois.push({ compte: 'caresses' })
  }
  v.jouet = { pose: 'caresse', jusqua: Math.min(t + 3200, v.calin + CALIN.msMax) }
}

/** Il joue avec cet objet ; `estSeul` quand il l'a sorti de lui-même : il n'en dit rien, et sans bruit. */
function prendre(v: Vivant, objet: Gadget, estSeul: boolean) {
  v.sursautJusqua = 0
  v.jouet = { pose: objet, jusqua: v.m.t + GADGETS[objet].dureeMs, estSeul }
  v.dernierObjet = v.m.t + GADGETS[objet].dureeMs
  v.recents = retenir(v.recents, objet)

  if (!estSeul) {
    // Le même objet deux fois de suite recommence depuis le début.
    v.pose = v.props.humeur
    v.entendu = { pose: v.props.humeur, sursaut: 0 }
    v.bavard = { ...v.bavard, cle: '' }
  }
}

function choisirCase(v: Vivant, c: Case) {
  if (c.demande !== undefined) {
    v.envois.push(c.demande)
  }

  if (c.reste !== true) {
    v.menu = null
  } else if (c.rayon !== undefined && v.menu !== null) {
    v.menu = { ...v.menu, lot: 0, rayon: c.rayon }
  }
  const aLui = affairesDe(v).objets
  const neufs = aLui.some(g => !v.recents.includes(g)) ? aLui.filter(g => !v.recents.includes(g)) : aLui
  const objet = c.estHasard === true ? neufs[Math.floor(Math.random() * neufs.length)] : c.objet

  if (objet === undefined) {
    v.envois.push({ son: 'clic' })

    return
  }
  // L'objet a son propre bruit, qui part avec lui. Tiré au sort, il ne chasse pas ceux que tu as choisis.
  v.envois.push(...(c.estHasard === true ? [] : [{ objet }]))
  prendre(v, objet, false)
}

/** Le menu passe avant le reste ; vrai si la souris s'en est occupée. */
function suivreMenu(v: Vivant, e: ClientPointerEvent, x: number, y: number) {
  v.souris = { x, y }
  const menu = menuOuvert(v)
  const clique = e.type === 'down' && e.button === 'left'

  if (menu === null || v.menu === null) {
    if (!rappelVisible(v) || !estDans(boutonDe(v.m.pos), x, y)) {
      return false
    }
    v.survol.t = v.m.t

    if (clique) {
      ouvrirMenu(v)
    }

    return true
  }

  if (!estDans(menu.cadre, x, y)) {
    if (e.type === 'down') {
      v.menu = null
    }

    // Un clic droit sur lui l'a seulement refermé.
    return e.type === 'down' && e.button === 'right'
  }
  v.menu.t = v.m.t

  if (clique) {
    const page = NOMS_PAGES[menu.onglets.findIndex(c => estDans(c, x, y))]
    const visee = menu.cases.find(c => estDans(c, x, y))
    const c = visee === undefined ? undefined : casesOuvertes(v)[visee.rang]

    const fleche = menu.fleches?.findIndex(k => estDans(k, x, y)) ?? -1

    if (estDans(menu.fermer, x, y)) {
      v.menu = null
    } else if (page !== undefined) {
      v.menu = { t: v.m.t, page, lot: 0, rayon: null }
      v.envois.push({ son: 'clic' })
    } else if (c !== undefined) {
      choisirCase(v, c)
    } else if (fleche >= 0) {
      v.menu.lot = menu.lot + (fleche === 0 ? -1 : 1)
      v.envois.push({ son: 'clic' })
    }
  }

  return true
}

/** Compte les allers-retours de la souris ; vrai quand il y en a eu assez en peu de temps. */
function vaEtVient(v: Vivant, x: number, combien: number) {
  const s = v.survol
  const pas = x - s.x

  if (Math.abs(pas) > 0.4) {
    const sens = Math.sign(pas)

    if (s.sens !== 0 && sens !== s.sens) {
      s.retours = [...s.retours.filter(t => v.m.t - t < 1600), v.m.t]
    }
    s.sens = sens
    s.x = x
  }

  if (s.retours.length < combien) {
    return false
  }
  s.retours = []

  return true
}

/** L'appui dure ou la souris bouge : il est tenu pour de bon. */
function saisir(v: Vivant) {
  v.appui = null
  v.jouet = null
  v.survol.retours = []
  v.scene = null
  v.menu = null
  v.jeu = attraper(dedans(v.surface, v.prise.ou.x, v.prise.ou.y, echelleDe(v)))
}

function suivreSouris(v: Vivant, e: ClientPointerEvent) {
  const x = e.fine?.x ?? e.x + 0.5
  const y = e.fine?.y ?? e.y + 0.5

  if (suivreMenu(v, e, x, y)) {
    return
  }

  if (v.jeu === null && v.appui === null && v.m.phase === 'maison' && (e.type === 'move' || (e.type === 'down' && e.button === 'right'))) {
    const { pos } = v.m
    const estDessus = estSur(v, pos, x, y)

    if (estDessus && e.type === 'down') {
      ouvrirMenu(v)
    } else if (estDessus) {
      // Il te suit des yeux.
      const part = (ou: number, de: number, taille: number) => Math.max(-1, Math.min(1, (2 * (ou - de)) / (taille * echelleDe(v)) - 1))
      v.survol = { ...v.survol, rx: 1.5 * part(x, pos.x, TAILLE.l), ry: 1.1 * part(y, pos.y, TAILLE.h), t: v.m.t }

      if (vaEtVient(v, x, 4) && (v.jouet === null || v.m.t >= v.jouet.jusqua || !estGadget(v.jouet.pose))) {
        cajoler(v)
      }
    }

    return
  }

  if (e.type === 'down' && e.button === 'left' && (v.m.phase === 'maison' || v.m.phase === 'revient')) {
    const ici = v.jeu !== null ? vueDe(v.jeu.pos, v.jeu.mode, v.surface) : v.m.pos

    if (!estSur(v, ici, x, y)) {
      // Sur ses paroles : il se tait.
      v.bavard = { ...v.bavard, fin: 0 }

      return
    }
    v.prise = { dx: x - ici.x, dy: y - ici.y, x0: x, y0: y, traces: [], ou: { x: ici.x, y: ici.y } }

    if (v.jeu !== null || v.m.phase === 'revient') {
      // Rattrapé au vol.
      v.m = { ...v.m, phase: 'maison' }
      saisir(v)
    } else {
      v.appui = v.m.t
    }

    return
  }

  if (v.appui !== null) {
    if (e.type === 'move' && (Math.abs(x - v.prise.x0) > 1 || Math.abs(y - v.prise.y0) > 0.6)) {
      saisir(v)
    } else if (e.type === 'up') {
      // Un simple clic : il sursaute. À force, il s'en va tout seul.
      v.appui = null
      v.jouet = null
      v.piques = [...v.piques.filter(t => v.m.t - t < 5000), v.m.t]
      v.envois.push({ compte: 'piques' })
      v.sursautJusqua = v.m.t + SURSAUT_MS
      v.debut = v.m.t
      v.bavard = { ...v.bavard, cle: '' }

      if (v.piques.length >= 5) {
        v.piques = []
        v.sursautJusqua = 0
        v.jeu = lancer(v.m.pos, 45, -24, 'bonds')
      }
    }
  }

  if (v.jeu?.mode !== 'tenu' && v.jeu?.mode !== 'plafond') {
    return
  }

  if (e.type === 'move') {
    const haut = y - v.prise.dy
    v.prise.ou = { x: x - v.prise.dx, y: haut }

    if (vaEtVient(v, x, 5)) {
      v.envois.push(...(v.jouet?.pose === 'secoue' ? [] : [{ compte: 'secousses' as const }]))
      v.jouet = { pose: 'secoue', jusqua: v.m.t + 2200 }
    }

    if (haut < -1 && v.jeu.mode !== 'plafond') {
      v.envois.push({ compte: 'plafonds' })
    }
    v.jeu = { ...v.jeu, mode: haut < -1 ? 'plafond' : 'tenu', pos: dedans(v.surface, x - v.prise.dx, haut, echelleDe(v)) }

    return
  }

  if (e.type !== 'up') {
    return
  }
  const avant = v.prise.traces.at(-4) ?? v.prise.traces[0] ?? v.prise.ou
  const duree = (Math.min(4, Math.max(1, v.prise.traces.length)) * PAS_MS) / 1000
  const retour = choisirRetour(v.rentres, Math.random)
  v.jouet = null
  v.vols += 1
  v.envois.push({ compte: 'lancers' })
  v.jeu = v.surface.isMotionReduced ? null : lancer(v.jeu.pos, (v.prise.ou.x - avant.x) / duree, (v.prise.ou.y - avant.y) / duree, retour)
}

/** Le bot posé sur la barre de texte, et ce qu'il dit. */
const Mascotte: ClientModule<Props, Etat> = (props, surface) => {
  const { Box, Text } = surface.elements
  const vivant: Vivant = surface.state?.vivant ?? {
    props,
    surface,
    m: depart(surface, echelleSure(props.taille, surface)),
    jeu: null,
    prise: { dx: 0, dy: 0, x0: 0, y0: 0, traces: [], ou: { x: 0, y: 0 } },
    appui: null,
    piques: [],
    calin: 0,
    sursautJusqua: 0,
    jouet: null,
    dernierObjet: 0,
    recents: [],
    labeur: 0,
    acte: ACTE,
    scene: null,
    sceneVue: props.scene.n,
    survol: { rx: 0, ry: 0, t: -9999, x: 0, sens: 0, retours: [] },
    menu: null,
    volet: { p: 0, cadre: null },
    souris: { x: -1, y: -1 },
    ditMenu: -9999,
    feteVue: props.fete.n,
    aSortir: [],
    presence: 0,
    affaires: { liste: [], ouverts: new Set(), objets: [] },
    envois: [],
    poste: -9999,
    vols: 0,
    rentres: [],
    pose: props.humeur,
    debut: 0,
    bavard: { ...muet(), avis: props.avis.n },
    entendu: { pose: props.humeur, sursaut: 0 },
  }
  vivant.props = props
  vivant.surface = surface

  if (surface.state === undefined) {
    let n = 0
    surface.setState({ vivant, n })
    surface.onPointer(e => {
      suivreSouris(vivant, e)

      if (e.type === 'down' || e.type === 'up' || vivant.jeu?.mode === 'tenu' || vivant.jeu?.mode === 'plafond') {
        vivant.surface.setState({ vivant, n })
      }
    })
    surface.every(PAS_MS, () => {
      const ecran = vivant.surface
      const avant = vivant.m.phase
      vivant.m = avancer(vivant.m, vivant.props.estParti, ecran, PAS_MS, vivant.jeu?.pos, echelleDe(vivant))

      if (vivant.m.phase !== 'maison') {
        // Un message à lire passe avant le jeu : il te file entre les doigts.
        vivant.jeu = null
        vivant.appui = null
        vivant.menu = null
      } else if (vivant.appui !== null && vivant.m.t - vivant.appui >= MAINTIEN_MS) {
        saisir(vivant)
      } else if (vivant.jeu !== null) {
        if (vivant.jeu.mode === 'tenu' || vivant.jeu.mode === 'plafond') {
          vivant.prise.traces = [...vivant.prise.traces, vivant.prise.ou].slice(-6)
        }
        const chez = chezLui(vivant)
        vivant.jeu = avancerJeu(vivant.jeu, ecran, PAS_MS, { x: chez.x, s: chez.s, sol: () => chez.y })

        if (vivant.jeu === null && vivant.vols > 0 && vivant.vols % 5 === 0) {
          vivant.jouet = { pose: 'vexe', jusqua: vivant.m.t + 5000 }
        }
      }
      n += 1

      if (vivant.menu !== null && vivant.m.t - vivant.menu.t > MENU_MS) {
        vivant.menu = null
      }

      const ouvert = menuOuvert(vivant)

      // Redit tant que le mod ne l'a pas entendu : la discussion a pu se fermer entre-temps.
      if ((ouvert !== null) !== vivant.props.menuOuvert && vivant.m.t - vivant.ditMenu > 600) {
        vivant.ditMenu = vivant.m.t
        vivant.envois.push({ menu: ouvert !== null })
      }
      vivant.presence += ecran.isWindowFocused ? PAS_MS : 0

      if (vivant.presence >= MINUTE_MS) {
        vivant.presence = 0
        vivant.envois.push({ estLa: true })
      }
      const voulu = ouvert === null ? 0 : 1
      const seDeplie = vivant.volet.p !== voulu
      vivant.volet = { p: vivant.volet.p + Math.sign(voulu - vivant.volet.p) * (PAS_MS / VOLET_MS), cadre: ouvert?.cadre ?? (vivant.volet.p > 0 ? vivant.volet.cadre : null) }

      if (vivant.jouet !== null && vivant.m.t >= vivant.jouet.jusqua) {
        vivant.jouet = null
      }
      vivre(vivant)
      const geste = poseDe(vivant)

      if (geste !== vivant.entendu.pose || vivant.sursautJusqua !== vivant.entendu.sursaut) {
        const son = bruitDe(vivant.entendu.pose, geste, vivant.jeu !== null)
        vivant.entendu = { pose: geste, sursaut: vivant.sursautJusqua }

        if (son !== null && vivant.jouet?.estSeul !== true) {
          vivant.envois.push({ son })
        }
      }
      poster(vivant, vivant.m.t, d => ecran.post(d))
      const bouge = vivant.jeu !== null || vivant.m.phase === 'part' || vivant.m.phase === 'revient'
      const estTouche = vivant.menu !== null || vivant.m.t - vivant.survol.t < 400 || (vivant.jouet !== null && vivant.jouet.estSeul !== true)
      // Posé, il bouge peu : moins d'images.
      const quoi = estEnPassage(vivant.acte, vivant.m.t) ? 'occupe' : vivant.pose === 'dodo' ? 'dodo' : estAuRepos(vivant) ? 'calme' : 'occupe'
      const cadence = bouge || estTouche || seDeplie ? 1 : cadenceDe(vivant.props.mouvement, quoi, ecran.isWindowFocused)

      if (vivant.m.phase !== avant || (n % cadence === 0 && !ecran.isMotionReduced) || (ecran.isMotionReduced && n % 25 === 0)) {
        ecran.setState({ vivant, n })
      }
    })
  }
  const { m } = vivant
  const etat = poseDe(vivant)
  // Une réaction se joue un instant, sans déranger ce qu'il fait si tu joues avec lui.
  const { avis } = props
  const reagit = avis.pose !== undefined && etat === props.humeur && vivant.bavard.cle === 'avis' && vivant.bavard.avis === avis.n && m.t - vivant.bavard.depuis < REACTION_MS
  const pose: Pose = reagit && avis.pose !== undefined ? avis.pose : etat

  if (pose !== vivant.pose) {
    vivant.pose = pose
    vivant.debut = m.t
  }

  const temperament = props.aspect.temperament ?? 'normal'

  if (etat !== 'vol' && etat !== 'lecture') {
    // Un objet qu'il a pris tout seul ou une scène ne le font pas parler : il suit son humeur.
    const cle = etat === 'scene' || (vivant.jouet?.estSeul === true && etat === vivant.jouet.pose) ? props.humeur : etat
    vivant.bavard = parler(vivant.bavard, { cle, geste: props.geste, detail: props.detail, avis, projet: props.projet, vols: vivant.vols, effort: props.effort, temperament, langue: props.langue }, m.t, Math.random, props.parole === 'muet' ? 'discret' : props.parole)
  }
  const regard = etat === props.humeur && etat !== 'dodo' && m.t - vivant.survol.t < 900 ? { rx: vivant.survol.rx, ry: vivant.survol.ry } : undefined
  const ici = vivant.jeu !== null ? vueDe(vivant.jeu.pos, vivant.jeu.mode, surface) : m.phase === 'maison' ? avecObjet(vivant) : m.pos
  const large = TAILLE.l * echelleDe(vivant)
  // Ses paroles le suivent, du côté où il y a de la place, un peu plus loin quand il tient un objet, et au-dessus des petits.
  const aGauche = ici.x + large + 30 > surface.columns && ici.x > 30
  const cote = aGauche ? ('right' as const) : ('left' as const)
  const recul = estGadget(vivant.bavard.cle) ? RECUL * echelleDe(vivant) : 0
  const x = aGauche ? surface.columns - ici.x + 1.6 : ici.x + large + 2.6 + recul
  const bas = Math.max(0, surface.rows - ici.y - TAILLE.h * echelleDe(vivant)) + 3.2 * (props.aspect.compagnon === 'cosmonaute' ? Math.max(AU_DESSUS_DES_FLEURS, echelleDe(vivant)) : echelleDe(vivant))
  const phrase = enLignes(props.parole === 'muet' || props.estMuet || menuOuvert(vivant) !== null ? '' : vivant.bavard.texte, Math.max(16, Math.min(38, surface.columns - large - 8 - recul)))
  const pointe = (dx: number, haut: number, taille: number) => (
    <Box position="absolute" {...{ [cote]: x - dx }} bottom={bas + haut} width={0.8} height={taille} backgroundColor={props.bulle} />
  )

  const menu = menuOuvert(vivant)
  const plaque = (c: Carre, teinte: string) => <Box position="absolute" left={c.x} top={c.y} width={c.l} height={c.h} backgroundColor={teinte} />
  const ecrit = (c: Carre, texte: string, teinte: string, plus: { estLeger?: boolean; aGauche?: boolean; aDroite?: boolean } = {}) => (
    <Box position="absolute" left={c.x} top={c.y} width={c.l} height={c.h} alignItems="center" justifyContent={plus.aGauche === true ? 'flex-start' : plus.aDroite === true ? 'flex-end' : 'center'}>
      <Text color={teinte} weight={plus.estLeger === true ? 'medium' : 'semibold'} {...(plus.estLeger === true && { dimColor: true })} wrap="truncate-end">
        {texte}
      </Text>
    </Box>
  )
  const rappel = rappelVisible(vivant) ? boutonDe(m.pos) : null
  const tr = traducteur(props.langue)
  const estVisee = (c: Carre) => estDans(c, vivant.souris.x, vivant.souris.y)
  const cases = menu === null ? [] : casesOuvertes(vivant)
  const vitesse = (pose === 'travail' ? ALLURE_EFFORT[props.effort] : 1) * (pose === props.humeur ? TEMPERAMENTS[temperament].tempo : 1)
  const vue = {
    pose,
    geste: props.geste,
    t: m.t * vitesse,
    heure: m.t,
    depuis: vivant.jeu?.t ?? (pose === 'scene' && vivant.scene !== null ? m.t - vivant.scene.debut : m.t - vivant.debut),
    regard,
    effort: props.effort,
    role: roleDuGrand(sceneDe(vivant.scene?.cle)),
    loin: vivant.jeu === null ? undefined : loinDe(vivant.jeu, ici),
    ...(pose === props.humeur && vivant.jeu === null && vueActe(vivant.acte, m.t, vivant.debut)),
  }
  const { volet } = vivant
  const tiroir = volet.cadre === null || (menu !== null && volet.p >= 1) ? null : { ...volet.cadre, y: volet.cadre.y + volet.cadre.h * (1 - volet.p), h: volet.cadre.h * volet.p }

  /** Une case : son signe et son nom, une ligne de plus s'il y en a une, et le chemin fait. */
  const dessinerCase = (c: Carre, k: Case) => {
    const dit = (texte: string) => (k.estEcrit === true ? texte : tr(texte))
    const estAllumee = estVisee(c) || k.estAllumee === true
    const barre = { x: c.x + 0.6, y: c.y + c.h - 0.45, l: c.l - 1.2, h: 0.2 }
    const dedans = { ...c, x: c.x + 0.4, l: c.l - 0.8 }
    const moitie = (c.h - 0.3 - (k.part === undefined ? 0 : 0.4)) / 2
    const entier = `${k.signe === '' ? '' : `${k.signe} `}${dit(k.nom)}`
    // Deux lignes quand il y a la place : le détail sous le nom, ou le nom sous son signe.
    const [haut, bas] = c.h < 2.6 ? [entier, ''] : k.detail !== undefined ? [entier, dit(k.detail)] : k.signe !== '' ? [k.signe, dit(k.nom)] : [entier, '']

    return [
      plaque(c, estAllumee ? props.accent : k.rayon === undefined ? LEGER : RAYON),
      ...(k.teinte !== undefined
        ? [plaque({ x: c.x + 0.6, y: c.y + c.h / 2 - 0.5, l: 2, h: 1 }, k.teinte), ecrit({ ...c, x: c.x + 3, l: c.l - 3.3 }, entier, props.bulle, { aGauche: true })]
        : bas === ''
          ? [ecrit(dedans, haut, props.bulle)]
          : k.compte !== undefined
            ? [
                ecrit({ ...dedans, y: c.y + 0.15, h: moitie, l: dedans.l - k.compte.length * 0.85 - 0.6 }, haut, props.bulle, { aGauche: true }),
                ecrit({ ...dedans, y: c.y + 0.15, h: moitie }, k.compte, props.bulle, { estLeger: true, aDroite: true }),
                ecrit({ ...dedans, y: c.y + 0.15 + moitie, h: moitie }, bas, props.bulle, { estLeger: true, aGauche: true }),
              ]
          : [ecrit({ ...dedans, y: c.y + 0.15, h: moitie }, haut, props.bulle), ecrit({ ...dedans, y: c.y + 0.15 + moitie, h: moitie }, bas, props.bulle, { estLeger: k.detail !== undefined })]),
      ...(k.part === undefined ? [] : [plaque(barre, RAYON), plaque({ ...barre, l: Math.max(0.3, barre.l * k.part) }, estAllumee ? props.bulle : props.accent)]),
      // Tout juste gagné.
      ...(k.estNeuf === true ? [plaque({ x: c.x + c.l - 1.1, y: c.y + 0.2, l: 0.8, h: 0.4 }, props.accent)] : []),
    ]
  }
  const dessinerMenu = (k: NonNullable<typeof menu>) => {
    const { jeu } = props
    const page = vivant.menu?.page ?? 'objets'
    const pied = PIEDS[page]
    const aLui = affairesDe(vivant).ouverts
    const compter = (genres: readonly string[], liste: readonly string[]) => liste.filter(c => genres.includes(c.split(':')[0] ?? '')).length
    const texte = pied === undefined ? (page === 'objectifs' ? tr('Objectifs remplis : {n} sur {tous}', { n: jeu.faits, tous: jeu.tous }) : '') : tr(pied.modele, { n: compter(pied.genres, [...aLui]), tous: compter(pied.genres, SERRURES) })
    const dessus = ici.y - k.vitrine.y - 1
    const jauge = { x: k.vitrine.x + 1.6, y: k.vitrine.y + 2.2, l: k.vitrine.l - 3.2, h: 0.25 }

    return [
      ...(dessus >= 2.6 ? [ecrit({ ...k.vitrine, x: k.vitrine.x + 0.5, l: k.vitrine.l - 1, y: k.vitrine.y + 0.6, h: 1.4 }, jeu.rang, props.bulle), plaque(jauge, RAYON), plaque({ ...jauge, l: Math.max(0.3, jauge.l * jeu.part) }, props.accent)] : []),
      ...k.onglets.flatMap((c, i) => {
        const cle = NOMS_PAGES[i] ?? 'objets'
        const estOuverte = cle === page
        const aDuNeuf = jeu.neufs.length > 0 && cle === 'objectifs'

        return [plaque(c, estOuverte ? props.accent : estVisee(c) ? RAYON : LEGER), ecrit(c, c.l >= 12 ? `${PAGES[cle].signe} ${tr(PAGES[cle].nom)}` : c.l >= 7.5 ? tr(PAGES[cle].nom) : PAGES[cle].signe, props.bulle), ...(aDuNeuf ? [plaque({ x: c.x + c.l - 1, y: c.y + 0.2, l: 0.8, h: 0.4 }, props.bulle)] : [])]
      }),
      plaque(k.fermer, estVisee(k.fermer) ? props.accent : LEGER),
      ecrit(k.fermer, '✕', props.bulle),
      ...k.cases.flatMap(c => {
        const quoi = cases[c.rang]

        return quoi === undefined ? [] : dessinerCase(c, quoi)
      }),
      ...(texte === '' ? [] : [ecrit({ ...k.pied, l: k.pied.l - (k.fleches === null ? 0 : 14) }, texte, props.bulle, { estLeger: true, aGauche: true })]),
      ...(k.fleches === null ? [] : [...k.fleches.flatMap((c, i) => [plaque(c, estVisee(c) ? props.accent : LEGER), ecrit(c, i === 0 ? '◂' : '▸', props.bulle)]), ecrit({ ...k.pied, x: k.fleches[0].x + 4, l: 5 }, `${k.lot + 1}/${k.lots}`, props.bulle)]),
    ]
  }

  return (
    <Box width={surface.columns || '100%'} height={surface.rows || '100%'}>
      {/* Le fond du menu passe derrière lui : il s'y tient comme dans une vitrine. */}
      {tiroir !== null && tiroir.h > 0 && plaque(tiroir, props.encre)}
      {menu !== null && tiroir === null && [plaque(menu.cadre, props.encre), plaque(menu.vitrine, LEGER)]}
      {m.phase !== 'absent' && corps(Box, ici, vue, { ...props.aspect, bebe: props.bebe ? ETATS[props.humeur] : undefined })}
      {rappel !== null && [plaque(rappel, props.bulle), ecrit(rappel, tr('Clic droit : menu'), props.encre)]}
      {menu !== null && tiroir === null && dessinerMenu(menu)}
      {/* Parti lire, il ne dit plus rien. Des morceaux séparés : une boîte autour deviendrait le repère des positions. */}
      {m.phase === 'maison' && phrase !== '' && pointe(0.5, 0.55, 0.7)}
      {m.phase === 'maison' && phrase !== '' && pointe(1, 0.4, 0.5)}
      {m.phase === 'maison' && phrase !== '' && pointe(1.5, 0.25, 0.3)}
      {m.phase === 'maison' && phrase !== '' && (
        <Box
          key="bulle"
          position="absolute"
          {...{ [cote]: x }}
          bottom={bas}
          backgroundColor={props.bulle}
          borderStyle="round"
          borderColor={props.bulle}
          paddingX={1}
          paddingY={0.25}
        >
          <Text color={props.encre} bold>
            {phrase}
          </Text>
        </Box>
      )}
    </Box>
  )
}

export default Mascotte
