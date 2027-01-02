import type { ClientModule } from 'claude-code'

import type { Aspect } from './bot'
import { corps } from './corps'
import { dansLaBulle, fouiller } from './marche'
import type { Peint } from './petits'

const PAS_MS = 33

/** Le bot en visite : sa région couvre la bulle du message. Il arrive après `attenteMs`, le temps du vol. */
const Lecteur: ClientModule<{ texte: string; attenteMs: number; dureeMs: number; aspect: Aspect; petits: Peint[] }, { t: number }> = ({ texte, attenteMs, dureeMs, aspect, petits }, surface) => {
  const { Box } = surface.elements
  const t = (surface.state?.t ?? 0) - attenteMs

  if (surface.state === undefined) {
    let n = 0
    surface.setState({ t: 0 })
    const arreter = surface.every(PAS_MS, () => {
      n += PAS_MS
      surface.setState({ t: n })

      if (n >= attenteMs + dureeMs) {
        arreter()
      }
    })
  }

  return (
    <Box width="100%" height={surface.rows || 1} overflow="hidden">
      {/* Les petits d'abord : le grand passe devant. */}
      {surface.columns > 0 &&
        t >= 0 &&
        t < dureeMs &&
        !surface.isMotionReduced &&
        petits.flatMap((p, i) => corps(Box, fouiller(texte, surface.columns, dureeMs, t, i), { pose: 'lecture', t: t + 700 * i }, { ...(aspect.lampes !== undefined && { lampes: aspect.lampes }), compagnon: aspect.compagnon ?? 'claude', bebe: p.etat, couleur: p.couleur }))}
      {surface.columns > 0 &&
        t >= 0 &&
        t < dureeMs &&
        corps(Box, dansLaBulle(texte, surface.columns, dureeMs, surface.isMotionReduced ? dureeMs / 2 : t), { pose: 'lecture', t: t + 500 }, aspect)}
    </Box>
  )
}

export default Lecteur
