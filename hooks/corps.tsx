import type { ClientElements, RenderElement } from 'claude-code'

import { type Aspect, GRILLE, type Pixel, pixels, type Vue } from './bot'
import { PIXEL, type Place } from './marche'

/** Des pixels de la grille du bot, posés à sa place ; `miroir` le tourne vers la droite. */
export const poser = (Box: ClientElements['Box'], { x, y, s }: Place, dessin: readonly Pixel[], miroir = false): RenderElement[] =>
  s <= 0
    ? []
    : dessin.map(([px, py, large, haut, c]) => (
        <Box
          position="absolute"
          left={x + (miroir ? GRILLE.l - px - large : px) * PIXEL.l * s}
          top={y + py * PIXEL.h * s}
          width={large * PIXEL.l * s + 0.03}
          height={haut * PIXEL.h * s + 0.02}
          backgroundColor={c}
        />
      ))

/** Le bot, à sa place. */
export const corps = (Box: ClientElements['Box'], place: Place, vue: Vue, aspect: Aspect = {}, miroir = false): RenderElement[] => poser(Box, place, place.s <= 0 ? [] : pixels(vue, aspect), miroir)
