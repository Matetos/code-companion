import type { ClientModule, ClientPointerEvent, ClientSurface, RenderElement } from 'claude-code'

import type { Humeur, NomJeu, Records } from '../types'
import { ecrireEtape, quiDonne } from './aventure'
import type { Aspect, Pixel, Pose } from './bot'
import { corps } from './corps'
import { BLANC, COULEURS, VERT } from './couleurs'
import { avancerPartie, caseDe, type Champ, commencer, COURSE, JEUX, NOMS, type Partie, PLUIE, PONG, TAPE, VERDICTS, vitesseDe } from './jeux'
import { type Parlee, traducteur } from './langues'
import { type Place, TAILLE } from './marche'
import { type Carre, type Demande, estDans, poster } from './menu'

type Props = { humeur: Humeur; fond: string; encre: string; accent: string; aspect: Aspect; records: Records; /** Ceux qui sont débloqués. */ ouverts: NomJeu[]; /** Le jeu demandé depuis le menu du bot ; « menu » pour choisir ici. */ jeu: NomJeu | 'menu'; langue: Parlee }
type Vivant = {
  props: Props
  surface: ClientSurface<Etat>
  partie: Partie | null
  /** La souris, dans le champ de jeu. */
  x: number
  y: number
  clic: boolean
  envois: Demande[]
  poste: number
  /** Le jeu demandé est déjà lancé. */
  estLance: boolean
  verdict: string
  estRecord: boolean
  /** Le temps écoulé depuis l'ouverture, et depuis la fin de la partie. */
  t: number
  finie: number
}
type Etat = { vivant: Vivant; n: number }

const PAS_MS = 33
const TETE = 1.7
const LEGER = 'rgba(128,128,128,0.22)'
const TEINTES = Object.values(COULEURS).map(c => c.hex).slice(1)

const champDe = (r: { columns: number; rows: number }): Champ => ({ l: r.columns, h: Math.max(1, r.rows - TETE) })

const fermer = (r: { columns: number }): Carre => ({ x: r.columns - 8, y: 0.15, l: 7.6, h: 1.4 })
const carte = (i: number, c: Champ): Carre => {
  const l = (c.l - 1) / 2
  const h = (c.h - 2.2) / 2

  return { x: 0.5 + (i % 2) * l + 0.2, y: TETE + 1.9 + Math.floor(i / 2) * h + 0.1, l: l - 0.4, h: h - 0.2 }
}
const boutonsFin = (c: Champ): Carre[] => [0, 1].map(i => ({ x: c.l / 2 - 15 + i * 15.5, y: TETE + c.h - 2.5, l: 14.5, h: 1.9 }))

function lancer(v: Vivant, jeu: NomJeu) {
  v.partie = commencer(jeu, champDe(v.surface), Math.random)
  v.clic = false
  v.envois.push({ son: 'clic' })
}

function cliquer(v: Vivant, x: number, y: number) {
  const c = champDe(v.surface)

  if (estDans(fermer(v.surface), x, y)) {
    v.envois.unshift({ salle: null })
  } else if (v.partie === null) {
    const i = NOMS.findIndex((_, n) => estDans(carte(n, c), x, y))
    const jeu = NOMS[i]

    if (jeu !== undefined && v.props.ouverts.includes(jeu)) {
      lancer(v, jeu)
    } else if (jeu !== undefined) {
      v.envois.push({ son: 'rate' })
    }
  } else if (v.partie.fin === null) {
    v.clic = true
  } else if (v.t - v.finie > 500) {
    const [rejouer, menu] = boutonsFin(c)

    if (rejouer !== undefined && estDans(rejouer, x, y)) {
      lancer(v, v.partie.jeu)
    } else if (menu !== undefined && estDans(menu, x, y)) {
      v.partie = null
      v.envois.push({ son: 'clic' })
    }
  }
}

function suivreSouris(v: Vivant, e: ClientPointerEvent) {
  const x = e.fine?.x ?? e.x + 0.5
  const y = e.fine?.y ?? e.y + 0.5
  v.x = x
  v.y = y - TETE

  if (e.type === 'down' && e.button === 'left') {
    cliquer(v, x, y)
  }
}

/** La partie vient de finir : le verdict, et le score à garder. */
function conclure(v: Vivant, p: Partie) {
  const avant = v.props.records[p.jeu] ?? 0
  v.estRecord = p.jeu !== 'pong' && p.score > avant
  const genre = p.fin === 'gagne' || p.fin === 'perdu' ? p.fin : v.estRecord ? 'record' : 'fini'
  const liste = VERDICTS[genre]
  v.verdict = liste[Math.min(liste.length - 1, Math.floor(Math.random() * liste.length))] ?? ''
  v.finie = v.t

  if (p.fin === 'fini') {
    v.envois.push({ son: v.estRecord ? 'gagne' : 'perdu' })
  }

  if (v.estRecord || p.fin === 'gagne') {
    v.envois.push({ record: { jeu: p.jeu, score: p.score } })
  }
  v.envois.push({ partie: { jeu: p.jeu, score: p.score, estGagnee: p.fin === 'gagne' } })
}

function avancer(v: Vivant) {
  v.t += PAS_MS

  if (!v.estLance && v.surface.columns > 0) {
    v.estLance = true

    if (v.props.jeu !== 'menu') {
      lancer(v, v.props.jeu)
    }
  }
  const { partie } = v

  if (partie === null || partie.fin !== null || v.surface.columns === 0) {
    return
  }
  // Fenêtre derrière une autre : la partie attend.
  if (!v.surface.isWindowFocused) {
    return
  }
  const suite = avancerPartie(partie, champDe(v.surface), PAS_MS / 1000, { x: v.x, y: v.y, clic: v.clic }, Math.random)
  v.clic = false
  v.partie = suite
  v.envois.push(...suite.sons.map(son => ({ son })))

  if (suite.fin !== null) {
    conclure(v, suite)
  }
}

const BUG = (t: number, teinte: string): Pixel[] => {
  const p = Math.sin(t * 22) * 0.35

  return [
    [0.4, 1.3 + p, 7.2, 0.6, '#1a1210'],
    [0.4, 3 - p, 7.2, 0.6, '#1a1210'],
    [0.4, 4.7 + p, 7.2, 0.6, '#1a1210'],
    [1.6, 1, 4.8, 5, teinte],
    [2.4, 0.2, 3.2, 6.4, teinte],
    [3.8, 1.6, 0.4, 4.6, '#1a1210'],
    [2.5, 0.7, 0.9, 0.9, BLANC],
    [4.7, 0.7, 0.9, 0.9, BLANC],
  ]
}
const COOKIE: Pixel[] = [[1, 0, 4, 6, '#c98a4b'], [0, 1, 6, 4, '#c98a4b'], [1.4, 1.3, 1, 1, '#5b3420'], [3.6, 1.8, 1, 1, '#5b3420'], [2, 3.7, 1, 1, '#5b3420'], [4, 4, 0.9, 0.9, '#5b3420']]
const CAFE: Pixel[] = [[0.5, 1.5, 4.4, 4.3, BLANC], [4.9, 2.4, 1.3, 0.6, BLANC], [5.7, 2.4, 0.6, 2, BLANC], [4.9, 3.9, 1.3, 0.6, BLANC], [0.9, 1.7, 3.6, 0.8, '#6a4026'], [1.5, 0, 0.6, 1, '#cfd6e4'], [3, 0.2, 0.6, 1, '#cfd6e4']]
const ETATS: Partial<Record<Humeur, string>> = { travail: 'Claude travaille…', recu: 'Claude lit ton message…', attente: 'Claude t’attend !', fini: 'Claude a fini !' }

/** La salle de jeux, au-dessus de la barre de texte. */
const Arcade: ClientModule<Props, Etat> = (props, surface) => {
  const { Box, Text } = surface.elements
  const vivant: Vivant = surface.state?.vivant ?? { props, surface, partie: null, x: 0, y: 0, clic: false, envois: [], poste: -9999, estLance: false, verdict: '', estRecord: false, t: 0, finie: 0 }
  vivant.props = props
  vivant.surface = surface

  if (surface.state === undefined) {
    let n = 0
    surface.setState({ vivant, n })
    surface.onPointer(e => {
      suivreSouris(vivant, e)

      if (e.type === 'down') {
        vivant.surface.setState({ vivant, n })
      }
    })
    surface.onKey(e => {
      if (e.key === 'space' || e.key === ' ' || e.key === 'up') {
        vivant.clic = true
      }
      vivant.y += e.key === 'up' ? -1.2 : e.key === 'down' ? 1.2 : 0
      vivant.x += e.key === 'left' ? -5 : e.key === 'right' ? 5 : 0
    })
    surface.every(PAS_MS, () => {
      avancer(vivant)
      n += 1
      poster(vivant, vivant.t, d => vivant.surface.post(d))

      if (vivant.surface.isWindowFocused && (vivant.partie?.fin === null || n % 2 === 0)) {
        vivant.surface.setState({ vivant, n })
      }
    })
  }
  const { partie, t } = vivant
  const c = champDe(surface)
  const { encre, accent, aspect } = props
  const tr = traducteur(props.langue)
  const survole = (k: Carre) => estDans(k, vivant.x, vivant.y + TETE)
  /** Un rectangle, dans le champ. */
  const carre = (x: number, y: number, large: number, haut: number, teinte: string) => <Box position="absolute" left={x} top={TETE + y} width={large} height={haut} backgroundColor={teinte} />
  const dessin = (pixels: Pixel[], x: number, y: number, e: number): RenderElement[] => pixels.map(([px, py, l, h, teinte]) => carre(x + px * e, y + (py * e) / 2.05, l * e + 0.03, (h * e) / 2.05 + 0.02, teinte))
  const bot = (p: Place, pose: Pose, depuis: number, miroir = false) => corps(Box, { ...p, y: p.y + TETE }, { pose, t, depuis }, aspect, miroir)
  const ecrit = (k: Carre, texte: string, fort = false, teinte = encre) => (
    <Box position="absolute" left={k.x} top={k.y} width={k.l} height={k.h} alignItems="center" justifyContent="center">
      <Text color={teinte} weight={fort ? 'bold' : 'medium'} wrap="truncate-end">
        {texte}
      </Text>
    </Box>
  )
  const bouton = (k: Carre, texte: string) => [<Box position="absolute" left={k.x} top={k.y} width={k.l} height={k.h} backgroundColor={survole(k) ? accent : LEGER} />, ecrit(k, texte, true)]

  const terrain = (p: Partie): RenderElement[] => {
    switch (p.jeu) {
      case 'pong': {
        const { raquette, bot: lui, balle } = PONG

        return [
          ...Array.from({ length: Math.floor(c.h) }, (_, i) => carre(c.l / 2 - 0.15, i + 0.2, 0.3, 0.55, LEGER)),
          carre(raquette.x, p.moi - raquette.h / 2, raquette.l, raquette.h, encre),
          ...bot({ x: c.l - lui.recul, y: p.bot - (TAILLE.h * lui.s) / 2 - 0.1, s: lui.s }, p.fin === 'gagne' ? 'sonne' : p.fin === 'perdu' ? 'fini' : 'recu', p.fin === null ? 0 : t - vivant.finie),
          ...(p.pause <= 0 || Math.floor(p.pause * 8) % 2 === 0 ? [carre(p.b.x - balle.l / 2, p.b.y - balle.h / 2, balle.l, balle.h, accent)] : []),
        ]
      }
      case 'pluie': {
        const pose: Pose = p.fin !== null || p.t - p.aie < 0.6 ? 'sonne' : p.t - p.miam < 0.35 ? 'caresse' : 'course'

        return [
          ...p.objets.flatMap(o => (o.type === 'bug' ? dessin(BUG(p.t, '#e5484d'), o.x - 1.6, o.y - 0.7, 0.4) : dessin(o.type === 'cafe' ? CAFE : COOKIE, o.x - 1.2, o.y - 0.6, 0.4))),
          ...bot({ x: p.x - (TAILLE.l * PLUIE.s) / 2, y: c.h - TAILLE.h * PLUIE.s, s: PLUIE.s }, pose, 1000, vivant.x > p.x),
        ]
      }
      case 'tape':
        return p.trous.flatMap((o, i) => {
          const k = caseDe(i, c)
          const milieu = k.x + k.l / 2
          const sol = k.y + k.h - 0.7
          const trou = carre(milieu - 5, sol, 10, 0.5, 'rgba(0,0,0,0.45)')

          if (o === null) {
            return [trou]
          }
          const sorti = Math.min(1, (p.t - o.de) / 0.12, Math.max(0, o.a - p.t) / 0.12 + (o.touche === null ? 0 : 1))
          const touche = o.touche !== null
          // Écrasé, il s'aplatit ; un bébé touché, lui, voit des étoiles.
          const occupant =
            o.type === 'bebe'
              ? corps(Box, { x: milieu - (TAILLE.l * 0.5) / 2, y: TETE + sol - TAILLE.h * 0.5 * sorti + 0.1, s: 0.5 * sorti }, { pose: touche ? 'sonne' : 'fini', t, depuis: 4000 }, { bebe: 'fini', couleur: TEINTES[o.teinte % TEINTES.length] ?? '#d97757' })
              : touche
                ? [carre(milieu - 3.4, sol - 0.3, 6.8, 0.35, o.type === 'dore' ? '#ffc93c' : '#e5484d')]
                : dessin(BUG(p.t, o.type === 'dore' ? '#ffc93c' : '#e5484d'), milieu - 3.2 * sorti, sol - 2.6 * sorti + 0.1, 0.8 * sorti)

          return [
            trou,
            ...occupant,
            ...(touche ? [ecrit({ x: milieu - 4, y: TETE + k.y + 0.1, l: 8, h: 1.2 }, o.type === 'bebe' ? '−2' : o.type === 'dore' ? '+3' : '+1', true, o.type === 'bebe' ? '#ff6b6b' : VERT)] : []),
          ]
        })
      case 'course': {
        const sol = c.h - COURSE.sol
        const defile = (p.t * vitesseDe(p.t)) % 8

        return [
          carre(0, sol, c.l, 0.12, encre),
          ...Array.from({ length: Math.ceil(c.l / 8) + 1 }, (_, i) => i * 8 - defile)
            .filter(x => x >= 0 && x < c.l - 2)
            .map(x => carre(x, sol + 0.2, 2, 0.1, LEGER)),
          ...p.obstacles
            .filter(o => o.x > 0 && o.x + o.l < c.l)
            .flatMap(o => [carre(o.x, sol - o.h, o.l, o.h, '#e5484d'), carre(o.x + 0.25, sol - o.h + 0.15, o.l - 0.5, 0.2, '#ff9a9d'), carre(o.x + o.l / 2 - 0.5, sol - o.h + 0.5, 0.3, 0.25, BLANC), carre(o.x + o.l / 2 + 0.3, sol - o.h + 0.5, 0.3, 0.25, BLANC)]),
          ...bot({ x: COURSE.x, y: sol - p.y - TAILLE.h * COURSE.s, s: COURSE.s }, p.fin !== null ? 'sonne' : p.y > 0 ? 'bonds' : 'course', p.y > 0 ? 210 : 1000, true),
        ]
      }
    }
  }
  const record = (jeu: NomJeu) => props.records[jeu] ?? 0
  const score =
    partie === null
      ? ''
      : partie.jeu === 'pong'
        ? tr('Toi {moi} : {lui} Claude', { moi: partie.score, lui: partie.lui })
        : partie.jeu === 'pluie'
          ? `${partie.score}  ${'❤'.repeat(Math.max(0, partie.vies))}`
          : partie.jeu === 'tape'
            ? tr('{score} points, {reste} s', { score: partie.score, reste: Math.max(0, Math.ceil(TAPE.duree - partie.t)) })
            : `${partie.score} m`
  const [rejouer, retour] = boutonsFin(c)

  return (
    <Box width={surface.columns || '100%'} height={surface.rows || '100%'} overflow="hidden" backgroundColor={props.fond}>
      {surface.columns > 0 && [
        <Box position="absolute" left={0} top={0} width={c.l} height={TETE} backgroundColor={LEGER} />,
        ecrit({ x: 0.8, y: 0, l: 17, h: TETE }, tr(partie === null ? 'À quoi on joue ?' : JEUX[partie.jeu].nom), true),
        ecrit({ x: 18, y: 0, l: Math.max(1, Math.min(18, c.l - 27)), h: TETE }, score, true),
        ...(c.l >= 58 ? [ecrit({ x: 36, y: 0, l: c.l - 45, h: TETE }, tr(ETATS[props.humeur] ?? ''), false, props.humeur === 'attente' ? '#ff9a2e' : props.humeur === 'fini' ? VERT : encre)] : []),
        ...bouton(fermer(surface), tr('Fermer')),
        ...(partie === null
          ? [
              ecrit({ x: 0, y: TETE + 0.1, l: c.l, h: 1.7 }, tr('Choisis un jeu. Je te préviens, je suis très fort.')),
              ...NOMS.flatMap((jeu, i) => {
                const k = carte(i, c)
                const meilleur = record(jeu)
                const cle = quiDonne(`jeu:${jeu}`)

                // Encore fermé : on dit seulement comment le gagner.
                if (!props.ouverts.includes(jeu) && cle !== undefined) {
                  return [carre(k.x, k.y - TETE, k.l, k.h, LEGER), ecrit({ ...k, h: k.h / 2 + 0.3 }, '🔒 ???', true), ecrit({ ...k, y: k.y + k.h / 2 - 0.1, h: k.h / 2 - 0.2 }, ecrireEtape(cle, props.langue))]
                }
                const note = meilleur === 0 ? '' : `, ${tr(jeu !== 'pong' ? 'record {n}' : meilleur > 1 ? '{n} victoires' : '{n} victoire', { n: meilleur })}`

                return [
                  <Box position="absolute" left={k.x} top={k.y} width={k.l} height={k.h} backgroundColor={survole(k) ? accent : LEGER} />,
                  ecrit({ ...k, h: k.h / 2 + 0.3 }, `${JEUX[jeu].signe} ${tr(JEUX[jeu].nom)}${note}`, true),
                  ecrit({ ...k, y: k.y + k.h / 2 - 0.1, h: k.h / 2 - 0.2 }, tr(JEUX[jeu].aide)),
                ]
              }),
            ]
          : terrain(partie)),
        ...(partie !== null && partie.fin === null && partie.t < 2.5 ? [ecrit({ x: 0, y: TETE + 0.4, l: c.l, h: 1.4 }, tr(JEUX[partie.jeu].aide))] : []),
        ...(partie !== null && partie.fin !== null && rejouer !== undefined && retour !== undefined
          ? [
              <Box position="absolute" left={c.l / 2 - 22} top={TETE + c.h - 6.6} width={44} height={6.3} backgroundColor={props.fond} />,
              ecrit({ x: 0, y: TETE + c.h - 6.4, l: c.l, h: 1.6 }, partie.fin === 'gagne' ? tr('Tu as gagné !') : partie.fin === 'perdu' ? tr('Claude a gagné !') : vivant.estRecord ? tr('Nouveau record : {score} !', { score: partie.score }) : tr('Score : {score}, record : {record}', { score: partie.score, record: record(partie.jeu) }), true, accent),
              ecrit({ x: 0, y: TETE + c.h - 4.7, l: c.l, h: 1.6 }, tr('« {phrase} »', { phrase: tr(vivant.verdict) })),
              ...bouton(rejouer, tr('Rejouer')),
              ...bouton(retour, tr('Autre jeu')),
            ]
          : []),
      ]}
    </Box>
  )
}

export default Arcade
