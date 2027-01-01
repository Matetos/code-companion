import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Flou, Portee } from '../types'
import { type Ambiance, AMBIANCES, cleDuJour, estAmbiance, type Groupe, GROUPES, VITRES } from './ambiances'
import { basculerFavori, cleActuelle, composer, favorisActuels, flouActuel, mettre, mettreFlou, projetActuel, regler, soiActuel, SURPRISE, themeActuel } from './etat'
import type { Cadre } from './panneau'
import { progresser } from './progres'
import { AUCUN } from './projets'
import { DE_BASE, FORME_REGLAGES } from './reglages'
import { DECORS_A_SOI, type DecorASoi, type Teinte, TEINTES } from './soi'
import { vignette } from './apercus'

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const choix = atom({ plugin: 'code-companion', key: 'choix' } as const, null)
const themes = atom({ plugin: 'code-companion', key: 'themes' } as const, { projets: {} }, { shape: 'themes-1' })
const portee = atom({ plugin: 'code-companion', key: 'portee' } as const, 'discussion')
const reglages = atom({ plugin: 'code-companion', key: 'reglages' } as const, DE_BASE, { shape: FORME_REGLAGES })
const etalage = atom({ plugin: 'code-companion', key: 'etalage' } as const, 'tous')

const OUI_NON = [[true, 'Oui'], [false, 'Non']] as const
/** Les rayons du panneau : tout, les favoris, puis une famille à la fois. */
const RAYONS: Readonly<Record<string, string>> = { tous: 'Tous', favoris: 'Favoris', ...GROUPES, soi: 'À moi' }
const TOUS = Object.keys(AMBIANCES)
/** Les trois couleurs du thème à soi. */
const PARTS = [['fond', 'Le fond'], ['lumiere', 'La lumière'], ['touche', 'Les boutons']] as const

/** Le thème de la discussion, du projet ou de tout, et ce qui va avec. */
export async function pageThemes($: EngineInterface, { elements, tr, ligne }: Cadre) {
  const { Box, Button, Text } = elements
  const p = await projetActuel($)
  const t = await read($, themes)
  const estSansProjet = p.cle === AUCUN.cle
  const voulue = await read($, portee)
  const pour = estSansProjet && voulue === 'projet' ? 'discussion' : voulue
  const choisie = cleDuJour(pour === 'discussion' ? await read($, choix) : pour === 'projet' ? t.projets[p.cle] : t.defaut)
  const enCours = await cleActuelle($)
  const actuel = await themeActuel($)
  const soi = await soiActuel($)
  const favoris = await favorisActuels($)
  const estFavori = favoris.includes(enCours)
  const flou = await flouActuel($)
  const r = await read($, reglages)
  const garde = await read($, etalage)
  const ouvert = Object.hasOwn(RAYONS, garde) ? garde : 'tous'
  const portees: [Portee, string][] = [['discussion', tr('Cette discussion')], ...(estSansProjet ? [] : [['projet', p.nom] as [Portee, string]]), ['tous', tr('Partout')]]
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

  const rangee = (cles: readonly string[]) => (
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

  return (
    <Box flexDirection="column" gap="lg">
      <Box alignItems="center" gap="md">
        <Box flexShrink={0}>{image(enCours, actuel, 96)}</Box>
        <Box flexDirection="column" gap="xs" flexShrink={1}>
          <Text weight="semibold" size="heading">{`${tr(actuel.nom)}${estFavori ? ' ★' : ''}`}</Text>
          <Text dimColor>{detailDe(actuel)}</Text>
        </Box>
      </Box>
      <Box flexWrap="wrap" gap="sm">
        <Button
          key="surprise"
          label={tr('Surprends-moi')}
          variant="primary"
          onPress={async () => {
            await mettre($, SURPRISE, pour)
            await progresser($)
          }}
        />
        <Button key="favori" label={estFavori ? `★ ${tr('Favori')}` : `☆ ${tr('Garder en favori')}`} variant="secondary" onPress={() => basculerFavori($, enCours)} />
      </Box>
      <Box flexDirection="column" gap="sm">
        <Text weight="semibold">{tr('Pour quoi ?')}</Text>
        <Box flexWrap="wrap" gap="sm">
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
          <Button
            key="ambiance-auto"
            label={`${estAmbiance(choisie) ? '' : '✓ '}${tr('Automatique')}`}
            variant="secondary"
            onPress={async () => {
              await mettre($, '', pour)
              await progresser($)
            }}
          />
        </Box>
        <Text dimColor>{tr('Le thème d’une discussion passe avant celui du projet, puis celui de partout.')}</Text>
      </Box>
      {ligne<Flou>('flou', 'Flou du décor', 'Derrière la zone de texte et les panneaux.', flou, (Object.keys(VITRES) as Flou[]).map(f => [f, VITRES[f].nom] as const), v => mettreFlou($, v))}
      {ligne('style', 'Messages assortis au thème', '', r.style, OUI_NON, v => regler($, { style: v }))}
      {ligne('etalage', 'Choisir un décor', '☾ : toujours sombre, même quand l’app est claire.', ouvert, Object.entries(RAYONS), async v => {
        await update($, etalage, () => v)
      })}
      {ouvert === 'favoris' && (favoris.length > 0 ? rangee(favoris) : <Text dimColor>{tr('Aucun favori pour l’instant. Mets un thème qui te plaît, puis touche « Garder en favori », en haut.')}</Text>)}
      {familles.map(g => (
        <Box key={`famille-${g}`} flexDirection="column" gap="sm">
          {ouvert === 'tous' && <Text weight="semibold">{tr(GROUPES[g])}</Text>}
          {rangee(TOUS.filter(cle => cle !== 'soi' && AMBIANCES[cle]?.groupe === g))}
        </Box>
      ))}
      {(ouvert === 'tous' || ouvert === 'soi') && (
        <Box key="famille-soi" flexDirection="column" gap="sm">
          <Text weight="semibold">{tr('À moi')}</Text>
          {rangee(['soi'])}
          {atelier}
        </Box>
      )}
    </Box>
  )
}
