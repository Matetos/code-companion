import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Mouvement, Reglages, Taille, Temperament } from '../types'
import { bruiter, cacher, famille, regler } from './etat'
import { MOUVEMENTS } from './legerete'
import type { Cadre } from './panneau'
import { DE_BASE, FORME_REGLAGES, TAILLES } from './reglages'
import { progresser } from './progres'
import { chercher, etatSauvegarde, renoncer, reprendre, sauvegarder } from './sauvegarde'
import { TEMPERAMENTS } from './temperaments'

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const reglages = atom({ plugin: 'code-companion', key: 'reglages' } as const, DE_BASE, { shape: FORME_REGLAGES })
const caches = atom({ plugin: 'code-companion', key: 'caches' } as const, [], { shape: 'caches-1' })

const onglet = atom({ plugin: 'code-companion', key: 'onglet' } as const, 'themes')
const accueil = atom({ plugin: 'code-companion', key: 'accueil' } as const, 0)

const CHOIX_TAILLE = (Object.keys(TAILLES) as Taille[]).map(t => [t, TAILLES[t].nom] as const)
const OUI_NON = [[true, 'Oui'], [false, 'Non']] as const

/** Son caractère, ses paroles, ses bruits, et les petits. */
export async function pageClaude($: EngineInterface, { elements: { Box, Button, Text }, tr, ligne }: Cadre) {
  const r = await read($, reglages)
  const renvoyes = await read($, caches)
  const { texte, fichier } = await etatSauvegarde($)
  const combien = (await famille($)).tous.filter(p => renvoyes.includes(p.id)).length

  return (
    <Box flexDirection="column" gap="lg">
      <Text dimColor>{tr('Pour toutes les discussions.')}</Text>
      {ligne('bot', 'Claude sur la barre', 'Clic droit sur lui : son menu. Clic droit sur un petit : le cacher.', r.bot, OUI_NON, v => regler($, { bot: v }))}
      {ligne<Temperament>('temperament', 'Son caractère', TEMPERAMENTS[r.temperament].aide, r.temperament, (Object.keys(TEMPERAMENTS) as Temperament[]).map(t => [t, TEMPERAMENTS[t].nom] as const), async v => {
        await regler($, { temperament: v })
        await progresser($)
      })}
      {ligne<Reglages['parole']>('parole', 'Ses paroles', 'Discret : seulement au début, à la fin, et quand tu joues avec lui.', r.parole, [['muet', 'Muet'], ['discret', 'Discret'], ['normal', 'Normal'], ['bavard', 'Bavard']], v => regler($, { parole: v }))}
      {ligne<Reglages['bruits']>('bruits', 'Les bruitages', '', r.bruits, [['non', 'Éteints'], ['doux', 'Doux'], ['fort', 'Forts']], async v => {
        await regler($, { bruits: v })
        await bruiter($, 'pique')
      })}
      {ligne<Taille>('taille', 'Sa taille', '', r.taille, CHOIX_TAILLE, v => regler($, { taille: v }))}
      {ligne('petits', 'Les petits', 'Un par sous-discussion.', r.petits, OUI_NON, v => regler($, { petits: v }))}
      {combien > 0 && <Button key="rappeler" label={tr('Rappeler les bébés cachés ({n})', { n: combien })} onPress={() => cacher($, [])} />}
      {r.petits && ligne<Taille>('taille-petits', 'La taille des bébés', '', r.taillePetits, CHOIX_TAILLE, v => regler($, { taillePetits: v }))}
      {ligne<Mouvement>('mouvement', 'Les mouvements', 'Légers : le décor s’arrête et Claude bouge moins. Pour un ordinateur qui chauffe ou une batterie faible. Fluides : il ne ralentit pas non plus quand tu es dans une autre fenêtre.', r.mouvement, (Object.keys(MOUVEMENTS) as Mouvement[]).map(m => [m, MOUVEMENTS[m].nom] as const), v => regler($, { mouvement: v }))}
      {ligne<Reglages['langue']>('langue', 'Sa langue', '', r.langue, [['auto', 'Celle de l’ordinateur'], ['fr', 'Français'], ['en', 'English']], v => regler($, { langue: v }))}
      <Box key="changer-d-ordinateur" flexDirection="column" gap="sm">
        <Text weight="semibold">{tr('Changer d’ordinateur')}</Text>
        <Box flexWrap="wrap" gap="sm">
          <Button key="sauvegarder" label={tr('Sauvegarder')} variant="secondary" onPress={async () => void (await sauvegarder($))} />
          <Button key="chercher-sauvegarde" label={tr('Reprendre une sauvegarde')} variant="secondary" onPress={async () => void (await chercher($))} />
        </Box>
        {texte !== '' && <Text key="sauvegarde-texte">{texte}</Text>}
        {fichier !== '' && (
          <Box key="sauvegarde-choix" flexWrap="wrap" gap="sm">
            <Button key="reprendre" label={tr('Oui, on la reprend')} variant="primary" onPress={async () => void (await reprendre($, fichier))} />
            <Button key="renoncer" label={tr('Non, laisse')} variant="secondary" onPress={() => renoncer($)} />
          </Box>
        )}
        <Text dimColor>{tr('Tes réglages, tes objectifs et ton bilan vont dans un fichier. Sur l’autre ordinateur, mets-le dans Téléchargements, puis reprends-le ici.')}</Text>
      </Box>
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
    </Box>
  )
}
