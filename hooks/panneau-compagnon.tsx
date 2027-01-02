import type { Elements } from 'claude-code'

import type { Compagnon } from '../types'
import { COULEURS } from './couleurs'
import type { Cadre } from './panneau'
import { COMPAGNONS } from './reglages'
import { vignettePeau } from './vignettes'

/**
 * Choisir son compagnon en images, chacun dans sa couleur à lui. Chaque bouton a la clé `cle-compagnon`. Avec `general`, la
 * première carte suit Général ; elle est choisie quand `actuel` manque. `aide` est déjà traduite.
 */
export function choixCompagnon({ elements, tr }: Cadre, cle: string, titre: string, aide: string, actuel: Compagnon | undefined, accent: string, choisir: (c: Compagnon) => Promise<void>, general?: { compagnon: Compagnon; suivre: () => Promise<void> }) {
  const { Box, Button, Svg, Text } = elements as Elements['desktop']

  return (
    <Box key={`reglage-${cle}`} flexDirection="column" gap="sm">
      {titre !== '' && <Text weight="semibold">{tr(titre)}</Text>}
      <Box flexWrap="wrap" gap="xs">
        {[...(general === undefined ? [] : [null]), ...(Object.keys(COMPAGNONS) as Compagnon[])].map(voulu => {
          const c = voulu ?? (general?.compagnon as Compagnon)
          const { couleur } = COMPAGNONS[c]
          const nom = voulu === null ? 'Comme Général' : COMPAGNONS[c].nom
          const estChoisi = voulu === (actuel ?? null)
          const ref = voulu ?? 'suivre'

          return (
            <Button key={`${cle}-${ref}`} plain label={tr(nom)} onPress={() => (voulu === null ? (general?.suivre() ?? Promise.resolve()) : choisir(voulu))}>
              <Box
                key={`${cle}-carte-${ref}`}
                flexDirection="column"
                alignItems="center"
                width={11.4}
                paddingY={0.2}
                borderStyle="round"
                borderColor={estChoisi ? accent : 'rgba(128,128,128,0.28)'}
                backgroundColor={estChoisi ? `${accent}40` : 'rgba(128,128,128,0.10)'}
                hover={{ backgroundColor: estChoisi ? `${accent}55` : 'rgba(128,128,128,0.26)', borderColor: accent }}
              >
                {Svg !== undefined && <Svg source={vignettePeau(COULEURS[couleur]?.hex ?? '#d97757', undefined, c)} alt={tr(nom)} width={84} height={56} />}
                <Text size="caption" {...(estChoisi && { weight: 'semibold' as const })} wrap="truncate-end">
                  {tr(nom)}
                </Text>
              </Box>
            </Button>
          )
        })}
      </Box>
      {aide !== '' && (
        <Text dimColor size="footnote">
          {aide}
        </Text>
      )}
    </Box>
  )
}
