import { atom, read } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Reglages, Taille, Temperament } from '../types'
import { cacher, famille, themeActuel } from './etat'
import type { Cadre } from './panneau'
import { choixCompagnon } from './panneau-compagnon'
import { COMPAGNONS, devenir, TAILLES } from './reglages'
import { progresser } from './progres'
import { TEMPERAMENTS } from './temperaments'

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const caches = atom({ plugin: 'code-companion', key: 'caches' } as const, [], { shape: 'caches-1' })

const CHOIX_TAILLE = (Object.keys(TAILLES) as Taille[]).map(t => [t, TAILLES[t].nom] as const)
export const OUI_NON = [[true, 'Oui'], [false, 'Non']] as const
export const PAROLES: readonly (readonly [Reglages['parole'], string])[] = [['muet', 'Muet'], ['discret', 'Discret'], ['normal', 'Normal'], ['bavard', 'Bavard']]

/** Qui il est, comment il se tient, et ses bébés. */
export async function pageClaude($: EngineInterface, cadre: Cadre) {
  const { elements: { Box, Button }, tr, ou, vus, dessous, siens, changer, reglage, groupe } = cadre
  const renvoyes = await read($, caches)
  const combien = (await famille($)).tous.filter(p => renvoyes.includes(p.id)).length
  const { accent } = await themeActuel($)

  return (
    <Box flexDirection="column" gap="md">
      {groupe(
        'qui',
        'Qui t’accompagne ?',
        choixCompagnon(cadre, 'compagnon', '', ou === 'general' && siens.compagnon !== undefined ? tr('Cette discussion a le sien : {valeur}.', { valeur: tr(COMPAGNONS[siens.compagnon].nom) }) : tr('Ses bébés lui ressemblent. Sa couleur se change dans « Tenue ».'), ou === 'discussion' ? siens.compagnon : vus.compagnon, accent, v =>
          // Une couleur d'origine choisie pour l'ancien s'en va avec lui : le nouveau prend la sienne.
          ou === 'discussion' ? changer({ compagnon: v, ...(siens.couleur === COMPAGNONS[vus.compagnon].couleur && { couleur: undefined }) }) : changer(devenir(vus, v)), ou === 'discussion' ? { compagnon: dessous.compagnon, suivre: () => changer({ compagnon: undefined }) } : undefined),
      )}
      {groupe(
        'facon',
        'Sa façon d’être',
        reglage('temperament', 'Son caractère', TEMPERAMENTS[vus.temperament].aide, (Object.keys(TEMPERAMENTS) as Temperament[]).map(t => [t, TEMPERAMENTS[t].nom] as const), () => progresser($)),
        reglage('parole', 'Ses paroles', 'Discret : seulement au début, à la fin, et quand tu joues avec lui.', PAROLES),
      )}
      {groupe('barre', 'Sur la barre', reglage('bot', 'Le montrer', 'Clic droit sur lui : son menu.', OUI_NON), vus.bot && reglage('taille', 'Sa taille', '', CHOIX_TAILLE))}
      {groupe(
        'bebes',
        'Ses bébés',
        reglage('petits', 'Les montrer', 'Un par sous-discussion. Clic droit sur un bébé : le cacher.', OUI_NON),
        combien > 0 && <Button key="rappeler" label={tr('Rappeler les bébés cachés ({n})', { n: combien })} onPress={() => cacher($, [])} />,
        vus.petits && reglage('taillePetits', 'Leur taille', '', CHOIX_TAILLE),
      )}
    </Box>
  )
}
