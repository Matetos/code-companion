import { atom, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Mouvement } from '../types'
import { bruiter } from './etat'
import { MOUVEMENTS } from './legerete'
import type { Cadre } from './panneau'
import { chercher, etatSauvegarde, renoncer, reprendre, sauvegarder } from './sauvegarde'

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const onglet = atom({ plugin: 'code-companion', key: 'onglet' } as const, 'themes')
const accueil = atom({ plugin: 'code-companion', key: 'accueil' } as const, 0)

/** Les bruits, les mouvements, la langue, et le fichier qui change d'ordinateur. */
export async function pageDivers($: EngineInterface, { elements: { Box, Button, Text }, tr, ou, reglage, groupe }: Cadre) {
  const { texte, fichier } = await etatSauvegarde($)

  return (
    <Box flexDirection="column" gap="md">
      {groupe('son', 'Le son', reglage('bruits', 'Les bruitages', '', [['non', 'Éteints'], ['doux', 'Doux'], ['fort', 'Forts']], () => bruiter($, 'pique')))}
      {groupe('mouvements', 'L’animation', reglage('mouvement', 'Les mouvements', 'Légers : pour un ordinateur qui chauffe ou une batterie faible. Fluides : il ne ralentit pas quand tu es dans une autre fenêtre.', (Object.keys(MOUVEMENTS) as Mouvement[]).map(m => [m, MOUVEMENTS[m].nom] as const)))}
      {groupe('langue', 'La langue', reglage('langue', 'Ses paroles et ce panneau', '', [['auto', 'Celle de l’ordinateur'], ['fr', 'Français'], ['en', 'English']]))}
      {ou === 'general' &&
        groupe(
          'ordinateur',
          'Changer d’ordinateur',
          <Text dimColor>{tr('Tes réglages, tes objectifs et ton bilan vont dans un fichier. Sur l’autre ordinateur, mets-le dans Téléchargements, puis reprends-le ici.')}</Text>,
          <Box flexWrap="wrap" gap="sm">
            <Button key="sauvegarder" label={tr('Sauvegarder')} variant="secondary" onPress={async () => void (await sauvegarder($))} />
            <Button key="chercher-sauvegarde" label={tr('Reprendre une sauvegarde')} variant="secondary" onPress={async () => void (await chercher($))} />
          </Box>,
          texte !== '' && <Text key="sauvegarde-texte">{texte}</Text>,
          fichier !== '' && (
            <Box key="sauvegarde-choix" flexWrap="wrap" gap="sm">
              <Button key="reprendre" label={tr('Oui, on la reprend')} variant="primary" onPress={async () => void (await reprendre($, fichier))} />
              <Button key="renoncer" label={tr('Non, laisse')} variant="secondary" onPress={() => renoncer($)} />
            </Box>
          ),
        )}
      {ou === 'general' && (
        <Box>
          <Button
            key="revoir-accueil"
            label={tr('Revoir l’accueil')}
            variant="secondary"
            onPress={async () => {
              await update($, accueil, () => 0)
              await update($, onglet, () => 'accueil')
            }}
          />
        </Box>
      )}
    </Box>
  )
}
