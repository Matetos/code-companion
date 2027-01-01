import type { ClientModule } from 'claude-code'

import { type Parlee, traduire } from './langues'
import { MURMURES } from './paroles'

/** Ce qu'il marmonne à côté du message pendant qu'il le lit. */
const Murmure: ClientModule<{ attenteMs: number; depart: number; bulle: string; encre: string; langue: Parlee }, { n: number }> = (props, surface) => {
  const { Box, Text } = surface.elements
  const n = surface.state?.n ?? -1

  if (surface.state === undefined) {
    surface.setState({ n: -1 })
    let t = 0
    surface.every(100, () => {
      t += 100
      const voulu = t < props.attenteMs ? -1 : Math.floor((t - props.attenteMs) / 1000)

      if (voulu !== surface.state?.n) {
        surface.setState({ n: voulu })
      }
    })
  }

  return (
    <Box width="100%" justifyContent="flex-end">
      {n >= 0 && (
        <Box backgroundColor={props.bulle} borderStyle="round" borderColor={props.bulle} paddingX={0.7} paddingY={0.15}>
          <Text color={props.encre} bold wrap="truncate-end">
            {traduire(props.langue, MURMURES[n === 0 ? 0 : 1 + ((props.depart + n * 5) % (MURMURES.length - 1))] ?? '')}
          </Text>
        </Box>
      )}
    </Box>
  )
}

export default Murmure
