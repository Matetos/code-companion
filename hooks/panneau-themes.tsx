import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Flou, Portee } from '../types'
import { type Ambiance, AMBIANCES, DEFAUT, estAmbiance, type Groupe, GROUPES, VITRES } from './ambiances'
import { basculerFavori, cleActuelle, cleSuivie, composer, favorisActuels, flouGeneral, mettre, mettreFlou, projetActuel, soiActuel, SURPRISE } from './etat'
import type { Cadre } from './panneau'
import { OUI_NON } from './panneau-claude'
import { progresser } from './progres'
import { AUCUN } from './projets'
import { DECORS_A_SOI, type DecorASoi, type Teinte, TEINTES } from './soi'
import { vignette } from './apercus'

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const choix = atom({ plugin: 'code-companion', key: 'choix' } as const, null)
const themes = atom({ plugin: 'code-companion', key: 'themes' } as const, { projets: {} }, { shape: 'themes-1' })
const portee = atom({ plugin: 'code-companion', key: 'portee' } as const, 'tous')
const etalage = atom({ plugin: 'code-companion', key: 'etalage' } as const, 'tous')

/** Les rayons du panneau : tout, les favoris, puis une famille à la fois. */
const RAYONS: Readonly<Record<string, string>> = { tous: 'Tous', favoris: 'Favoris', ...GROUPES, soi: 'À moi' }
const TOUS = Object.keys(AMBIANCES)
/** Les trois couleurs du thème à soi. */
const PARTS = [['fond', 'Le fond'], ['lumiere', 'La lumière'], ['touche', 'Les boutons']] as const

/** Le thème de la discussion, du projet ou de tout, et ce qui va avec. */
export async function pageThemes($: EngineInterface, { elements, tr, ou, siens, changer, ligne, rangee, reglage, groupe }: Cadre) {
  const { Box, Button, Text } = elements
  const p = await projetActuel($)
  const t = await read($, themes)
  const estSansProjet = p.cle === AUCUN.cle
  const sien = await read($, choix)
  // Un projet peut avoir son thème : c'est une affaire de Général.
  const duProjet = [t.projets[p.cle], p.ambiance].find(estAmbiance)
  const general = estAmbiance(t.defaut) ? t.defaut : DEFAUT
  const pour: Portee = ou === 'discussion' ? 'discussion' : !estSansProjet && (await read($, portee)) === 'projet' ? 'projet' : 'tous'
  const choisie = pour === 'discussion' ? sien : pour === 'projet' ? t.projets[p.cle] : general
  // Ce que le côté ouvert donne, et le thème suivi quand il n'a rien choisi.
  const suivie = pour === 'discussion' ? await cleSuivie($) : pour === 'projet' ? (estAmbiance(p.ambiance) ? p.ambiance : general) : null
  const enCours = estAmbiance(choisie) ? choisie : (suivie ?? general)
  const porte = await cleActuelle($)
  const soi = await soiActuel($)
  const favoris = await favorisActuels($)
  const estFavori = favoris.includes(enCours)
  const actuel: Ambiance = enCours === 'soi' ? { ...(AMBIANCES.soi as Ambiance), accent: TEINTES[soi.touche].hex } : (AMBIANCES[enCours] as Ambiance)
  const flou = await flouGeneral($)
  const garde = await read($, etalage)
  const ouvert = Object.hasOwn(RAYONS, garde) ? garde : 'tous'
  const portees: [Portee, string][] = [['tous', tr('Toutes les discussions')], ['projet', tr('Le projet {nom}', { nom: p.nom })]]
  const detailDe = (a: Ambiance) => (a.estSombre ? tr('{detail}, toujours sombre', { detail: tr(a.detail) }) : tr(a.detail))

  /** L'image d'un thème ; là où les dessins manquent, ses deux couleurs. */
  const image = (cle: string, a: Ambiance, largeur: number) =>
    'Svg' in elements ? (
      <elements.Svg source={vignette(cle, soi)} alt={detailDe(a)} width={largeur} height={Math.round(largeur * 0.625)} />
    ) : (
      <Box gap={0.5}>
        <Box width={2} height={1} backgroundColor={a.creux} flexShrink={0} />
        <Box width={2} height={1} backgroundColor={a.accent} flexShrink={0} />
      </Box>
    )

  /** Une carte : on la touche, le thème change. */
  const carte = (cle: string) => {
    const a = cle === 'soi' ? { ...(AMBIANCES.soi as Ambiance), accent: TEINTES[soi.touche].hex } : (AMBIANCES[cle] as Ambiance)
    const estChoisi = cle === choisie

    return (
      <Box key={`carte-${cle}`} width={18} flexShrink={0}>
        <Button
          key={`ambiance-${cle}`}
          label={tr(a.nom)}
          plain
          onPress={async () => {
            await mettre($, cle, pour)
            await progresser($)
          }}
        >
          <Box flexDirection="column" gap="xs" width={18}>
            {image(cle, a, 144)}
            <Text weight={estChoisi ? 'bold' : 'medium'} color={estChoisi ? 'claude' : 'text'}>
              {`${estChoisi ? '✓ ' : ''}${tr(a.nom)}${a.estSombre ? ' ☾' : ''}${favoris.includes(cle) ? ' ★' : ''}`}
            </Text>
            <Text size="caption" dimColor>
              {tr(a.detail)}
            </Text>
          </Box>
        </Button>
      </Box>
    )
  }

  const etagere = (cles: readonly string[]) => (
    <Box flexWrap="wrap" columnGap="sm" rowGap="md">
      {cles.map(carte)}
    </Box>
  )

  /** Trois couleurs, un décor : le thème à soi se voit changer dès qu'on y touche, s'il est porté. */
  const atelier = (
    <Box key="a-soi" flexDirection="column" gap="md">
      {PARTS.map(([part, titre]) => (
        <Box key={`soi-${part}`} flexDirection="column" gap="xs">
          <Text>
            {tr(titre)} <Text dimColor>{tr(TEINTES[soi[part]].nom)}</Text>
          </Text>
          <Box flexWrap="wrap" gap="xs">
            {(Object.keys(TEINTES) as Teinte[]).map(c => (
              <Button key={`soi-${part}-${c}`} label={tr(TEINTES[c].nom)} plain onPress={() => composer($, { [part]: c })}>
                <Box width={3} height={1.5} backgroundColor={TEINTES[c].hex} justifyContent="center" alignItems="center">
                  <Text color="#ffffff" weight="bold">
                    {soi[part] === c ? '✓' : ' '}
                  </Text>
                </Box>
              </Button>
            ))}
          </Box>
        </Box>
      ))}
      {ligne<DecorASoi>('soi-decor', 'Le décor', '', soi.decor, (Object.keys(DECORS_A_SOI) as DecorASoi[]).map(d => [d, DECORS_A_SOI[d]] as const), v => composer($, { decor: v }))}
      {choisie !== 'soi' && (
        <Box>
          <Button
            key="soi-porter"
            label={tr('Mettre mon thème')}
            variant="primary"
            onPress={async () => {
              await mettre($, 'soi', pour)
              await progresser($)
            }}
          />
        </Box>
      )}
    </Box>
  )
  const familles = (ouvert === 'tous' ? Object.keys(GROUPES) : ouvert in GROUPES ? [ouvert] : []) as Groupe[]

  const nommer = (cle: string) => tr(AMBIANCES[cle]?.nom ?? cle)
  const suivre = suivie !== null && (
    <Button
      key="ambiance-suivre"
      label={pour === 'projet' ? tr('Comme les autres : {nom}', { nom: nommer(suivie) }) : duProjet === undefined ? tr('Comme Général : {valeur}', { valeur: nommer(suivie) }) : tr('Comme le projet : {nom}', { nom: nommer(suivie) })}
      variant={estAmbiance(choisie) ? 'secondary' : 'primary'}
      onPress={async () => {
        await mettre($, '', pour)
        await progresser($)
      }}
    />
  )

  return (
    <Box flexDirection="column" gap="md">
      {ou === 'general' && !estSansProjet && (
        <Box key="pour-quoi" flexDirection="column" gap="xs">
          <Text weight="semibold">{tr('Le décor de quoi ?')}</Text>
          <Box flexWrap="wrap" gap="xs">
            {portees.map(([cle, titre]) => (
              <Button
                key={`pour-${cle}`}
                label={titre}
                variant={cle === pour ? 'primary' : 'secondary'}
                onPress={async () => {
                  await update($, portee, () => cle)
                }}
              />
            ))}
          </Box>
        </Box>
      )}
      <Box alignItems="center" gap="md">
        <Box flexShrink={0}>{image(enCours, actuel, 96)}</Box>
        <Box flexDirection="column" gap="xs" flexShrink={1}>
          <Text weight="semibold" size="heading">{`${tr(actuel.nom)}${estFavori ? ' ★' : ''}`}</Text>
          <Text dimColor>{detailDe(actuel)}</Text>
        </Box>
      </Box>
      <Box flexWrap="wrap" gap="xs">
        {suivre}
        <Button
          key="surprise"
          label={`🎲 ${tr('Surprends-moi')}`}
          variant="secondary"
          onPress={async () => {
            await mettre($, SURPRISE, pour)
            await progresser($)
          }}
        />
        <Button key="favori" label={estFavori ? `★ ${tr('Favori')}` : `☆ ${tr('Garder en favori')}`} variant="secondary" onPress={() => basculerFavori($, enCours)} />
      </Box>
      {ou === 'general' && porte !== enCours && (
        <Text key="autre-theme" dimColor>
          {sien !== null ? tr('Cette discussion a le sien : {valeur}.', { valeur: nommer(porte) }) : tr('Ici, c’est « {nom} » : le projet a le sien.', { nom: nommer(porte) })}
        </Text>
      )}
      {groupe(
        'autour',
        'Autour du décor',
        rangee<Flou>({ cle: 'flou', titre: 'Flou du décor', aide: 'Derrière la zone de texte et les panneaux.', valeurs: (Object.keys(VITRES) as Flou[]).map(f => [f, VITRES[f].nom] as const), general: flou, suivie: flou, propre: siens.flou, choisir: v => (ou === 'general' && v !== undefined ? mettreFlou($, v) : changer({ flou: v })) }),
        reglage('style', 'Messages assortis au thème', '', OUI_NON),
      )}
      {ligne('etalage', 'Choisir un décor', '☾ : toujours sombre, même quand l’app est claire.', ouvert, Object.entries(RAYONS), async v => {
        await update($, etalage, () => v)
      })}
      {ouvert === 'favoris' && (favoris.length > 0 ? etagere(favoris) : <Text dimColor>{tr('Aucun favori pour l’instant. Mets un thème qui te plaît, puis touche « Garder en favori », en haut.')}</Text>)}
      {familles.map(g => (
        <Box key={`famille-${g}`} flexDirection="column" gap="sm">
          {ouvert === 'tous' && <Text weight="semibold">{tr(GROUPES[g])}</Text>}
          {etagere(TOUS.filter(cle => cle !== 'soi' && AMBIANCES[cle]?.groupe === g))}
        </Box>
      ))}
      {(ouvert === 'tous' || ouvert === 'soi') && (
        <Box key="famille-soi" flexDirection="column" gap="sm">
          <Text weight="semibold">{tr('À moi')}</Text>
          {etagere(['soi'])}
          {atelier}
        </Box>
      )}
    </Box>
  )
}
