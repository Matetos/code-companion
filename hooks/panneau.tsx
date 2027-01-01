import { atom, read, update } from 'claude-code'
import type { EngineInterface, RenderElement, RenderInput } from 'claude-code'

import type { Onglet, Vue } from '../types'
import { PANNEAU, trActuel } from './etat'
import { pageAccueil } from './panneau-accueil'
import { pageBilan } from './panneau-bilan'
import { pageClaude } from './panneau-claude'
import { pageInfos } from './panneau-infos'
import { pageObjectifs } from './panneau-objectifs'
import { pageTenue } from './panneau-tenue'
import { pageThemes } from './panneau-themes'
import { relireBilan } from './suivi'

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const onglet = atom({ plugin: 'code-companion', key: 'onglet' } as const, 'themes')

/** Chaque page a son fichier, `panneau-….tsx`. */
const PAGES: Record<Onglet, string> = { themes: 'Thèmes', claude: 'Claude', tenue: 'Tenue', objectifs: 'Objectifs', infos: 'Affichage', bilan: 'Bilan' }

export type Elements = ReturnType<typeof elementsDe>
function elementsDe($: EngineInterface, e: RenderInput<'Pane'>) {
  return $.ui.resolve(e)
}


/** Ce que reçoit une page, après le moteur : les éléments, le traducteur, et une ligne de choix toute faite. */
export type Cadre = {
  elements: Elements
  /** La largeur de la page, en cellules. */
  colonnes: number
  tr: (fr: string, mots?: Readonly<Record<string, string | number>>) => string
  /** Une ligne de boutons dont un seul est allumé. Les textes sont traduits ici. Chaque bouton a la clé `cle-valeur`. */
  ligne: <V extends string | boolean>(cle: string, titre: string, aide: string, actuelle: V, valeurs: readonly (readonly [V, string])[], choisir: (v: V) => Promise<void>) => RenderElement
}

/** Ouvre le panneau sur cette page. */
export async function ouvrirPanneau($: EngineInterface, page: Vue) {
  await update($, onglet, () => page)
  await relireBilan($)

  return (await $.ui.open({ id: PANNEAU, title: (await trActuel($))('Thèmes et réglages') })).isPlaced
}

export async function dessinerPanneau($: EngineInterface, e: RenderInput<'Pane'>) {
  const elements = elementsDe($, e)
  const { Box, Button, Text } = elements
  const tr = await trActuel($)
  const ouverte = await read($, onglet)
  const ligne: Cadre['ligne'] = (cle, titre, aide, actuelle, valeurs, choisir) => (
    <Box key={`reglage-${cle}`} flexDirection="column" gap="sm">
      <Text weight="semibold">{tr(titre)}</Text>
      <Box flexWrap="wrap" gap="sm">
        {valeurs.map(([v, nomme]) => (
          <Button key={`${cle}-${v}`} label={tr(nomme)} variant={v === actuelle ? 'primary' : 'secondary'} onPress={() => choisir(v)} />
        ))}
      </Box>
      {aide !== '' && <Text dimColor>{tr(aide)}</Text>}
    </Box>
  )

  const cadre: Cadre = { elements, colonnes: e.props.bodyColumns, tr, ligne }

  // Un nouveau ne voit que l'accueil : les pages viendront après.
  if (ouverte === 'accueil') {
    return pageAccueil($, cadre)
  }
  const page = ouverte === 'claude' ? await pageClaude($, cadre) : ouverte === 'tenue' ? await pageTenue($, cadre) : ouverte === 'infos' ? await pageInfos($, cadre) : ouverte === 'bilan' ? await pageBilan($, cadre) : ouverte === 'objectifs' ? await pageObjectifs($, cadre) : await pageThemes($, cadre)

  return (
    <Box flexDirection="column" gap="lg">
      <Box flexWrap="wrap" gap="sm">
        {(Object.keys(PAGES) as Onglet[]).map(cle => (
          <Button
            key={`onglet-${cle}`}
            label={tr(PAGES[cle])}
            variant={cle === ouverte ? 'primary' : 'secondary'}
            onPress={async () => {
              await relireBilan($)
              await update($, onglet, () => cle)
            }}
          />
        ))}
      </Box>
      {page}
    </Box>
  )
}
