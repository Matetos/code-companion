import { atom, read } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Tableau } from '../types'
import { cleJour } from './chiffres'
import { langueActuelle, regler, themeActuel } from './etat'
import { formeDe, type GroupeInfos, GROUPES_INFOS, INFOS, NOMS_FORMES, TABLEAUX } from './infos'
import { disposer } from './mesures'
import { OBJECTIFS_MAX, objectifsDu, RYTHMES, TABLEAU_DE_BASE } from './minuteur'
import type { Cadre } from './panneau'
import { DE_BASE, FORME_REGLAGES } from './reglages'
import { dessinsPrets } from './secours'
import { ajouterObjectif, cocherObjectif, rafraichir, reglerTableau, retirerObjectif } from './suivi'

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const reglages = atom({ plugin: 'code-companion', key: 'reglages' } as const, DE_BASE, { shape: FORME_REGLAGES })
const tableau = atom({ plugin: 'code-companion', key: 'tableau' } as const, TABLEAU_DE_BASE, { shape: 'tableau-1' })

/** L'aperçu ne dépasse pas cette largeur ; le panneau est souvent plus étroit, et ses marges en prennent un peu. */
const APERCU = { max: 30, marges: 6 }

/** Change les infos affichées, et va chercher ce que les nouvelles demandent. */
async function afficher($: EngineInterface, infos: string[]) {
  await regler($, { infos })
  await rafraichir($)
}

/** La même liste, l'info déplacée d'un cran. */
export function deplacer(infos: readonly string[], cle: string, pas: -1 | 1): string[] {
  const de = infos.indexOf(cle)
  const vers = de + pas

  return de < 0 || vers < 0 || vers >= infos.length ? [...infos] : infos.map((c, i) => (i === de ? (infos[vers] ?? c) : i === vers ? cle : c))
}

/** Ce qui s'affiche contre le bord droit : quoi, dans quel ordre, et sous quelle forme. */
export async function pageInfos($: EngineInterface, { elements, colonnes, tr, ligne }: Cadre) {
  const { Box, Button, Input, Text } = elements
  const { infos } = await read($, reglages)
  const t = await read($, tableau)
  const large = Math.max(10, Math.min(APERCU.max, colonnes - APERCU.marges))
  const { contenu, place } = await disposer($, { mini: large, maxi: large, haut: Number.POSITIVE_INFINITY, plafond: Number.POSITIVE_INFINITY })
  const theme = await themeActuel($)
  const cle = await dessinsPrets($)
  const objectifs = objectifsDu(t.objectifs, cleJour(await $.clock.now())).liste
  const estLeMeme = (voulues: readonly string[]) => voulues.length === infos.length && voulues.every((c, i) => infos[i] === c)

  return (
    <Box flexDirection="column" gap="lg">
      <Text dimColor>{tr('À droite, au-dessus de la barre de texte. Clique sur une info pour son détail.')}</Text>

      {infos.length > 0 && cle !== null && 'Client' in elements && (
        <Box key="apercu-cadre" justifyContent="center" backgroundColor="rgba(128,128,128,0.12)" padding="sm">
          <elements.Client key={cle('apercu')} module="./compteur.tsx" width={Math.ceil(place.l)} height={Math.ceil(place.h + 1.4)} props={{ ...contenu, fond: theme.creux, encre: theme.encre, langue: await langueActuelle($), estApercu: true }} />
        </Box>
      )}

      <Box flexDirection="column" gap="sm">
        <Text weight="semibold">{tr('Tout prêts')}</Text>
        <Box flexWrap="wrap" gap="sm">
          {Object.entries(TABLEAUX).map(([cle, x]) => (
            <Button key={`tableau-${cle}`} label={tr(x.nom)} variant={estLeMeme(x.infos) ? 'primary' : 'secondary'} onPress={() => afficher($, [...x.infos])} />
          ))}
        </Box>
      </Box>

      {ligne<Tableau['taille']>('taille', 'Leur taille', 'Petite : tout sur une ligne, trois infos par colonne.', t.taille, [['petite', 'Petite'], ['normale', 'Normale']], v => reglerTableau($, { taille: v }))}

      {infos.length > 0 && (
        <Box flexDirection="column" gap="sm">
          <Text weight="semibold">{tr('Affichées, de gauche à droite, puis en montant')}</Text>
          {infos.map((cle, i) => {
            const info = INFOS[cle]

            if (info === undefined) {
              return null
            }
            const forme = formeDe(cle, t.formes)
            const suivante = info.formes[(info.formes.indexOf(forme) + 1) % info.formes.length] ?? forme

            return (
              <Box key={`info-ligne-${cle}`} justifyContent="space-between" alignItems="center" gap="sm">
                <Text wrap="truncate-end">
                  {info.signe} {tr(info.nom)}
                </Text>
                <Box gap="xs" flexShrink={0}>
                  {info.formes.length > 1 && <Button key={`info-forme-${cle}`} label={tr(NOMS_FORMES[forme])} variant="secondary" onPress={() => reglerTableau($, { formes: { [cle]: suivante } })} />}
                  {i > 0 && <Button key={`info-avant-${cle}`} label="◂" variant="secondary" onPress={() => regler($, { infos: deplacer(infos, cle, -1) })} />}
                  {i < infos.length - 1 && <Button key={`info-apres-${cle}`} label="▸" variant="secondary" onPress={() => regler($, { infos: deplacer(infos, cle, 1) })} />}
                  <Button key={`info-${cle}`} label={tr('Enlever')} variant="secondary" onPress={() => afficher($, infos.filter(c => c !== cle))} />
                </Box>
              </Box>
            )
          })}
        </Box>
      )}

      {(Object.keys(GROUPES_INFOS) as GroupeInfos[]).map(groupe => {
        const eteintes = Object.entries(INFOS).filter(([cle, i]) => i.groupe === groupe && !infos.includes(cle))

        return eteintes.length === 0 ? null : (
          <Box key={`infos-${groupe}`} flexDirection="column" gap="sm">
            <Text weight="semibold">{tr(GROUPES_INFOS[groupe])}</Text>
            {eteintes.map(([cle, i]) => (
              <Box key={`info-ligne-${cle}`} justifyContent="space-between" alignItems="center" gap="sm">
                <Box flexDirection="column" flexShrink={1}>
                  <Text>
                    {i.signe} {tr(i.nom)}
                  </Text>
                  <Text dimColor>{tr(i.aide)}</Text>
                </Box>
                <Button key={`info-${cle}`} label={tr('Afficher')} variant="secondary" onPress={() => afficher($, [...infos, cle])} />
              </Box>
            ))}
          </Box>
        )
      })}

      {ligne('rythme', 'Le minuteur', 'Le travail, puis la pause. Un clic sur la tomate pour le lancer.', t.rythme, Object.entries(RYTHMES).map(([cle, x]) => [cle, x.nom] as const), v => reglerTableau($, { rythme: v }))}

      <Box flexDirection="column" gap="sm">
        <Text weight="semibold">{tr('Ma liste du jour')}</Text>
        {objectifs.map((o, i) => (
          <Box key={`objectif-ligne-${i}`} justifyContent="space-between" alignItems="center" gap="sm">
            <Button key={`objectif-${i}`} label={`${o.estFait ? '☑' : '☐'} ${o.texte}`} variant="secondary" onPress={() => cocherObjectif($, i)} />
            <Button key={`objectif-enlever-${i}`} label={tr('Enlever')} variant="secondary" onPress={() => retirerObjectif($, i)} />
          </Box>
        ))}
        {objectifs.length < OBJECTIFS_MAX && <Input key="objectif" value="" placeholder={tr('Une chose à faire, puis Entrée')} submitLabel={tr('ajouter')} onSubmit={texte => void ajouterObjectif($, texte)} />}
        <Text dimColor>{tr('Demain, ceux qui sont cochés s’en vont et les autres restent.')}</Text>
      </Box>
    </Box>
  )
}
