import type { ClientModule, ClientSurface } from 'claude-code'

import type { Etat as EtatVoyant, Geste, Petit } from '../types'
import { type Aspect, GRILLE, type Pose } from './bot'
import { corps } from './corps'
import { PIXEL, TAILLE } from './marche'

/** `noms` : ce qu'on écrit sous chaque voyant ; vide, on le voit seul, en grand. */
type Props = { aspect: Aspect; estLeger: boolean; noms: { etat: EtatVoyant; nom: string }[] }
type Vivant = {
  props: Props
  surface: ClientSurface<Etat>
  t: number
  /** Ce qu'il montre en ce moment, et depuis quand. */
  pose: number
  debut: number
  /** La tenue dessinée la dernière fois : quand elle change, il fait un petit bond. */
  aspect: string
  bond: number
  souris: { x: number; y: number; t: number }
}
type Etat = { vivant: Vivant; n: number }

/** Huit images par seconde suffisent, et rien ne tourne quand la page est fermée. */
const PAS_MS = 125
const BOND_MS = 625
/** Après un clic, il garde la pose un moment, puis revient au repos. */
const POSE_MS = 7000
const POSES: readonly { pose: Pose; geste?: Geste }[] = [{ pose: 'repos' }, { pose: 'travail', geste: 'ecrit' }, { pose: 'attente' }, { pose: 'fini' }, { pose: 'caresse' }, { pose: 'dodo' }]
/** Les chapeaux et les bougies dépassent de la grille, en haut ; les ailes, sur les côtés. */
const MARGE = { haut: 4, cote: 3 }
const MINI: Record<EtatVoyant, { pose: Pose; bebe?: Petit['etat'] }> = { travail: { pose: 'travail' }, attente: { pose: 'attente' }, calme: { pose: 'repos' }, souci: { pose: 'repos', bebe: 'souci' } }

/** Claude, en haut de la page « Tenue » : il porte tout de suite ce qu'on choisit. Un clic le fait changer de pose. */
const ApercuTenue: ClientModule<Props, Etat> = (props, surface) => {
  const { Box, Text } = surface.elements
  const habits = JSON.stringify(props.aspect)
  const vivant: Vivant = surface.state?.vivant ?? { props, surface, t: 0, pose: 0, debut: 0, aspect: habits, bond: -BOND_MS, souris: { x: 0, y: 0, t: -9999 } }
  vivant.props = props
  vivant.surface = surface

  if (vivant.aspect !== habits) {
    vivant.aspect = habits
    vivant.bond = vivant.t
  }

  if (surface.state === undefined) {
    let n = 0
    surface.setState({ vivant, n })
    surface.onPointer(e => {
      vivant.souris = { x: e.fine?.x ?? e.x + 0.5, y: e.fine?.y ?? e.y + 0.5, t: vivant.t }

      if (e.type === 'down' && vivant.props.noms.length === 0) {
        vivant.pose = (vivant.pose + 1) % POSES.length
        vivant.debut = vivant.t
        vivant.surface.setState({ vivant, n })
      }
    })
    surface.every(PAS_MS, () => {
      vivant.t += PAS_MS
      n += 1

      if (vivant.pose !== 0 && vivant.t - vivant.debut > POSE_MS) {
        vivant.pose = 0
        vivant.debut = vivant.t
      }
      const cadence = !vivant.surface.isWindowFocused || vivant.surface.isMotionReduced ? 12 : vivant.props.estLeger ? 2 : 1

      if (n % cadence === 0) {
        vivant.surface.setState({ vivant, n })
      }
    })
  }
  const { t } = vivant
  const { columns, rows } = surface
  const heure = t

  if (props.noms.length > 0) {
    const part = columns / props.noms.length
    const s = Math.max(0, Math.min((part - 1) / TAILLE.l, (rows - 1.6) / TAILLE.h, 0.62))
    const { tenue: _, ...nu } = props.aspect

    return (
      <Box width={columns || '100%'} height={rows || '100%'}>
        {props.noms.map(({ etat, nom }, i) => {
          const { pose, bebe } = MINI[etat]

          return [
            ...corps(Box, { x: i * part + (part - TAILLE.l * s) / 2, y: rows - 1.3 - TAILLE.h * s, s }, { pose, t: t + i * 900, heure }, { ...nu, ...(bebe !== undefined && { bebe }) }),
            <Box position="absolute" left={i * part} top={rows - 1.1} width={part} height={1.1} justifyContent="center">
              <Text size="caption" dimColor wrap="truncate-end">
                {nom}
              </Text>
            </Box>,
          ]
        })}
      </Box>
    )
  }
  const haut = MARGE.haut + (props.aspect.compagnon ?? 'claude') === 'claude' ? 0 : props.aspect.compagnon === 'bidouf' ? 1.8 : 3.4
  const s = Math.max(0, Math.min((rows - 0.4) / ((GRILLE.h + haut) * PIXEL.h), columns / ((GRILLE.l + 2 * MARGE.cote) * PIXEL.l), 1.25))
  const place = { x: (columns - TAILLE.l * s) / 2, y: rows - 0.3 - TAILLE.h * s, s }
  const saute = t - vivant.bond < BOND_MS
  const { pose, geste = 'pense' } = POSES[vivant.pose] ?? { pose: 'repos' as const }
  const part = (ou: number, de: number, taille: number) => Math.max(-1, Math.min(1, (2 * (ou - de)) / taille - 1))
  const { souris } = vivant
  const regard = t - souris.t < 1200 && pose !== 'dodo' ? { rx: 1.5 * part(souris.x, place.x - 4, TAILLE.l * s + 8), ry: 1.1 * part(souris.y, 0, rows) } : undefined

  return (
    <Box width={columns || '100%'} height={rows || '100%'}>
      {/* Son ombre, en deux bandes. */}
      <Box position="absolute" left={place.x + 2.6 * s} top={rows - 0.5} width={(TAILLE.l - 5.2) * s} height={0.34} backgroundColor="rgba(0,0,0,0.16)" />
      <Box position="absolute" left={place.x + 1.4 * s} top={rows - 0.42} width={(TAILLE.l - 2.8) * s} height={0.2} backgroundColor="rgba(0,0,0,0.12)" />
      {corps(Box, place, { pose: saute ? 'pique' : pose, geste, t, heure, depuis: saute ? t - vivant.bond : t - vivant.debut, regard }, props.aspect)}
    </Box>
  )
}

export default ApercuTenue
