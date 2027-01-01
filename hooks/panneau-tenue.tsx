import { atom, read, update } from 'claude-code'
import type { Elements, EngineInterface } from 'claude-code'

import type { Emplacement, Etat, Lampes, Rayon } from '../types'
import { AVENTURE_VIDE, type Defi, DEFIS, decrire, ecrireCompte, ecrireEtape, estAMoi, mesurerDefi, ouvertsDe, quiDonne } from './aventure'
import type { Aspect } from './bot'
import { COSMETIQUES, EMPLACEMENTS, estMemeTenue, TENUES } from './cosmetiques'
import { allumer, confondus, COULEURS, DU_THEME, ETATS, hexDe, JEUX_DE_LAMPES, LUMIERES } from './couleurs'
import { langueActuelle, regler, themeActuel, trActuel } from './etat'
import { estFinition, FINITIONS } from './finitions'
import type { Cadre } from './panneau'
import { porterSur, remettre } from './progres'
import { DE_BASE, FORME_REGLAGES, PENDERIE } from './reglages'
import { dessinsPrets } from './secours'
import { type Peau, vignetteDe, vignetteLampe, vignetteLampes, vignettePeau, vignetteTenue } from './vignettes'
import { EFFET, EFFETS, FORME, FORMES } from './voyant'

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const reglages = atom({ plugin: 'code-companion', key: 'reglages' } as const, DE_BASE, { shape: FORME_REGLAGES })
const rayon = atom({ plugin: 'code-companion', key: 'rayon' } as const, 'tenues')
const aventure = atom({ plugin: 'code-companion', key: 'aventure' } as const, AVENTURE_VIDE, { shape: 'aventure-2' })
const essayees = atom({ plugin: 'code-companion', key: 'essayees' } as const, [], { shape: 'essayees-1' })

const TOUS = Object.keys(EMPLACEMENTS) as Emplacement[]
const ORDRE = Object.keys(ETATS) as Etat[]
const RAYONS: Record<Rayon, string> = { tenues: 'Tenues', ...EMPLACEMENTS, couleur: 'Couleur', voyant: 'Ampoule' }
/** Sous chaque petit Claude de l'aperçu, quand on règle l'ampoule. */
const COURTS: Record<Etat, string> = { travail: 'Travaille', attente: 'T’attend', calme: 'Fini', souci: 'Souci' }

export async function revenir($: EngineInterface) {
  const derniere = (await read($, essayees)).at(-1)

  if (derniere !== undefined) {
    await update($, essayees, avant => avant.slice(0, -1))
    await regler($, derniere)
  }
}

type Carte = { cle: string; nom: string; dessin: string; estChoisie: boolean; choisir: () => Promise<void>; /** La clé de sa serrure, quand il en a une. */ serrure?: string }

/** Dit comment gagner ce qui est encore fermé. */
async function expliquer($: EngineInterface, serrure: string) {
  const e = quiDonne(serrure)
  const langue = await langueActuelle($)
  const tr = await trActuel($)

  if (e !== undefined) {
    const { nom, groupe, indice } = DEFIS[e.defi] as Defi
    const quoi = groupe === 'secret' ? tr(indice ?? '') : `${ecrireEtape(e, langue)} (${ecrireCompte(e, mesurerDefi(await read($, aventure), e.defi), langue)})`
    $.ui.toast(tr('🔒 « {quoi} » se gagne avec « {nom} » : {texte}', { quoi: tr(decrire(serrure).nom), nom: tr(nom), texte: quoi }))
  }
}

/** La page « Tenue » : lui en haut, puis les rayons de sa garde-robe. */
export async function pageTenue($: EngineInterface, { elements, tr, ligne }: Cadre) {
  // Ailleurs que sur le bureau, un dessin qu'on ne sait pas montrer laisse la place au nom du bouton.
  const { Box, Button, Client, Svg, Text } = elements as Elements['desktop']
  const r = await read($, reglages)
  const ouvert = await read($, rayon)
  const avant = await read($, essayees)
  const { accent } = await themeActuel($)
  const gardees = r.gardees ?? []
  const couleur = hexDe(r.couleur, accent)
  const peau: Peau = { couleur, ...(estFinition(r.couleur) && { finition: r.couleur }) }
  const aspect: Aspect = { ...peau, tenue: r.tenue, lampes: allumer(r.lampes) }
  const estHabille = Object.keys(r.tenue).length > 0

  const ouverts = new Set(ouvertsDe(await read($, aventure)))
  const estFermee = (c: Carte) => c.serrure !== undefined && !c.estChoisie && !estAMoi(ouverts, c.serrure)
  const cartes = (liste: readonly Carte[], large = 9.4, pixels = 66, hauteur = pixels / 1.5) => (
    <Box flexDirection="column" gap="sm">
      {etaler(liste.filter(c => !estFermee(c)), large, pixels, hauteur)}
      {liste.some(estFermee) && <Text dimColor>{tr('À gagner. Touche un cadenas pour savoir comment.')}</Text>}
      {liste.some(estFermee) && (
        <Box flexWrap="wrap" gap="xs">
          {liste.filter(estFermee).map(c => (
            <Button key={`ferme-${c.cle}`} plain label={`🔒 ${tr(c.nom)}`} onPress={() => expliquer($, c.serrure ?? '')}>
              <Box key={`serrure-${c.cle}`} alignItems="center" justifyContent="center" gap={0.5} paddingX={0.8} height={1.6} borderStyle="round" borderColor="rgba(128,128,128,0.28)" hover={{ backgroundColor: 'rgba(128,128,128,0.26)', borderColor: accent }}>
                <Text size="caption" dimColor>
                  🔒 {tr(c.nom)}
                </Text>
              </Box>
            </Button>
          ))}
        </Box>
      )}
    </Box>
  )
  const etaler = (liste: readonly Carte[], large: number, pixels: number, hauteur: number) => (
    <Box flexWrap="wrap" gap="xs">
      {liste.map(c => (
        <Button key={c.cle} plain label={tr(c.nom)} onPress={c.choisir}>
          <Box
            key={`carte-${c.cle}`}
            flexDirection="column"
            alignItems="center"
            width={large}
            paddingY={0.2}
            borderStyle="round"
            borderColor={c.estChoisie ? accent : 'rgba(128,128,128,0.28)'}
            backgroundColor={c.estChoisie ? `${accent}40` : 'rgba(128,128,128,0.10)'}
            hover={{ backgroundColor: c.estChoisie ? `${accent}55` : 'rgba(128,128,128,0.26)', borderColor: accent }}
          >
            <Svg source={c.dessin} alt={tr(c.nom)} width={pixels} height={hauteur} />
            <Text size="caption" {...(c.estChoisie && { weight: 'semibold' as const })} wrap="truncate-end">
              {tr(c.nom)}
            </Text>
          </Box>
        </Button>
      ))}
    </Box>
  )
  const titre = (texte: string) => <Text weight="semibold">{tr(texte)}</Text>

  const tenues = () => (
    <Box flexDirection="column" gap="md">
      {gardees.length > 0 && (
        <Box flexDirection="column" gap="sm">
          {titre('Les miennes')}
          <Box flexWrap="wrap" gap="sm">
            {gardees.map((g, i) => (
              <Box key={`mienne-ligne-${i}`} flexDirection="column" alignItems="center">
                {cartes([
                  {
                    cle: `mienne-${i}`,
                    nom: tr('Tenue {n}', { n: i + 1 }),
                    dessin: vignetteTenue(hexDe(g.couleur, accent), g.tenue),
                    estChoisie: estMemeTenue(g.tenue, r.tenue) && g.couleur === r.couleur,
                    choisir: () => remettre($, g),
                  },
                ], 11.4, 84)}
                <Button key={`jeter-${i}`} plain dimColor label={tr('Jeter')} onPress={() => regler($, { gardees: gardees.filter((_, n) => n !== i) })} />
              </Box>
            ))}
          </Box>
          {gardees.length >= PENDERIE && <Text dimColor>{tr('La penderie est pleine : jette une tenue pour en garder une autre.')}</Text>}
        </Box>
      )}
      <Box flexDirection="column" gap="sm">
        {titre('Toutes prêtes')}
        {cartes(Object.entries(TENUES).map(([cle, c]) => ({ cle: `complete-${cle}`, serrure: `tenue:${cle}`, nom: c.nom, dessin: vignetteTenue(couleur, c.tenue), estChoisie: estMemeTenue(c.tenue, r.tenue), choisir: () => porterSur($, `tenue:${cle}`) })), 11.4, 84)}
        <Text dimColor>{tr('Sa couleur ne change pas.')}</Text>
      </Box>
    </Box>
  )

  const penderie = (e: Emplacement) =>
    cartes([
      { cle: `tenue-${e}-`, nom: 'Rien', dessin: vignetteDe(peau, e), estChoisie: r.tenue[e] === undefined, choisir: () => porterSur($, `${e}:`) },
      ...Object.entries(COSMETIQUES[e]).map(([cle, c]) => ({ cle: `tenue-${e}-${cle}`, serrure: `${e}:${cle}`, nom: c.nom, dessin: vignetteDe(peau, e, cle), estChoisie: r.tenue[e] === cle, choisir: () => porterSur($, `${e}:${cle}`) })),
    ])

  const couleurs = () => (
    <Box flexDirection="column" gap="md">
      <Box flexDirection="column" gap="sm">
        {titre('Unies')}
        {cartes([
          ...Object.entries(COULEURS).map(([cle, c]) => ({ cle: `couleur-${cle}`, nom: c.nom, dessin: vignettePeau(c.hex), estChoisie: r.couleur === cle, choisir: () => porterSur($, `couleur:${cle}`) })),
          { cle: `couleur-${DU_THEME}`, nom: 'Celle du thème', dessin: vignettePeau(accent), estChoisie: r.couleur === DU_THEME, choisir: () => porterSur($, `couleur:${DU_THEME}`) },
        ])}
      </Box>
      <Box flexDirection="column" gap="sm">
        {titre('Qui bougent')}
        {cartes(Object.entries(FINITIONS).map(([cle, f]) => ({ cle: `couleur-${cle}`, serrure: `couleur:${cle}`, nom: f.nom, dessin: vignettePeau(f.hex, cle), estChoisie: r.couleur === cle, choisir: () => porterSur($, `couleur:${cle}`) })))}
      </Box>
      <Text dimColor>{tr('Chaque petit a la sienne, au hasard.')}</Text>
    </Box>
  )

  const ampoule = () => {
    const allumees = allumer(r.lampes)
    const { forme = FORME, effet = EFFET } = r.lampes
    const changer = (neuves: Partial<Lampes>) => regler($, { lampes: { ...r.lampes, ...neuves } })
    const estPose = (l: Lampes) => ORDRE.every(e => l[e] === r.lampes[e]) && (l.forme === undefined || l.forme === forme)

    return (
      <Box flexDirection="column" gap="md">
        {/* Une paire à la fois : les six d'un coup feraient un sermon. */}
        {confondus(r.lampes).slice(0, 1).map(([a, b]) => (
          <Text key="confondus" color="warning">
            {tr('« {a} » et « {b} » se ressemblent : avec une autre couleur, ou une forme par état, tu les reconnaîtras mieux.', { a: tr(ETATS[a]), b: tr(ETATS[b]) })}
          </Text>
        ))}
        <Box flexDirection="column" gap="sm">
          {titre('Jeux tout prêts')}
          {cartes(Object.entries(JEUX_DE_LAMPES).map(([cle, j]) => ({ cle: `jeu-${cle}`, nom: j.nom, dessin: vignetteLampes(allumer({ forme, ...j.lampes })), estChoisie: estPose(j.lampes), choisir: () => changer(j.lampes) })), 9.4, 60)}
        </Box>
        {ORDRE.map(etat => (
          <Box key={`lampe-${etat}`} flexDirection="column" gap="xs">
            <Text>
              {tr(ETATS[etat])} <Text dimColor>{tr(LUMIERES[r.lampes[etat]]?.nom ?? '')}</Text>
            </Text>
            <Box flexWrap="wrap" gap="xs">
              {Object.entries(LUMIERES).map(([cle, c]) => (
                <Button key={`lampe-${etat}-${cle}`} plain label={tr(c.nom)} onPress={() => changer({ [etat]: cle })}>
                  <Box key={`pastille-${etat}-${cle}`} width={3} alignItems="center" justifyContent="center" borderStyle="round" borderColor={r.lampes[etat] === cle ? accent : 'rgba(128,128,128,0.18)'} backgroundColor={r.lampes[etat] === cle ? `${accent}40` : 'rgba(40,44,58,0.55)'} hover={{ borderColor: accent }}>
                    <Box width={1.5} height={0.75} backgroundColor={c.hex} />
                  </Box>
                </Button>
              ))}
            </Box>
          </Box>
        ))}
        <Box flexDirection="column" gap="sm">
          {titre('Sa forme')}
          {cartes(Object.entries(FORMES).map(([cle, f]) => ({ cle: `forme-${cle}`, serrure: `forme:${cle}`, nom: f.nom, dessin: cle === 'parlante' ? vignetteLampes({ ...allumees, forme: cle }) : vignetteLampe({ ...allumees, forme: cle }), estChoisie: forme === cle, choisir: () => changer({ forme: cle }) })), 9.4, 48)}
        </Box>
        {ligne('effet', 'Ce qu’elle fait', '', effet, Object.entries(EFFETS).map(([cle, f]) => [cle, estAMoi(ouverts, `effet:${cle}`) || cle === effet ? f.nom : `🔒 ${tr(f.nom)}`] as const), v => (estAMoi(ouverts, `effet:${v}`) ? changer({ effet: v }) : expliquer($, `effet:${v}`)))}
        <Text dimColor>{tr('Celles des petits suivent.')}</Text>
      </Box>
    )
  }

  const cle = await dessinsPrets($)
  const estGardee = gardees.some(g => estMemeTenue(g.tenue, r.tenue) && g.couleur === r.couleur)

  return (
    <Box flexDirection="column" gap="md">
      <Box flexDirection="column" borderStyle="round" borderColor="rgba(128,128,128,0.28)" backgroundColor="rgba(128,128,128,0.10)">
        {cle !== null && <Client key={cle('apercu')} module="./apercu-tenue.tsx" width="100%" height={ouvert === 'voyant' ? 6 : 8} props={{ aspect, estLeger: r.mouvement === 'leger', noms: ouvert === 'voyant' ? ORDRE.map(etat => ({ etat, nom: tr(COURTS[etat]) })) : [] }} />}
      </Box>
      <Box flexWrap="wrap" gap="sm">
        <Button key="hasard" label={`🎲 ${tr('Au hasard')}`} variant="primary" onPress={() => porterSur($, 'tenue:hasard')} />
        {avant.length > 0 && <Button key="revenir" label={`↩ ${tr('Revenir')}`} onPress={() => revenir($)} />}
        {estHabille && !estGardee && gardees.length < PENDERIE && <Button key="garder" label={`★ ${tr('Garder')}`} onPress={() => regler($, { gardees: [...gardees, { tenue: r.tenue, couleur: r.couleur }] })} />}
        {estHabille && <Button key="enlever" label={tr('Tout enlever')} onPress={() => porterSur($, 'tenue:')} />}
      </Box>
      <Box flexWrap="wrap" gap="xs">
        {(Object.keys(RAYONS) as Rayon[]).map(cle => {
          // Un point sur les rayons où il a pris quelque chose.
          const estPris = (TOUS as Rayon[]).includes(cle) && r.tenue[cle as Emplacement] !== undefined

          return (
            <Button
              key={`rayon-${cle}`}
              label={`${tr(RAYONS[cle])}${estPris ? ' •' : ''}`}
              variant={cle === ouvert ? 'primary' : 'secondary'}
              onPress={async () => {
                await update($, rayon, () => cle)
              }}
            />
          )
        })}
      </Box>
      {ouvert === 'tenues' ? tenues() : ouvert === 'couleur' ? couleurs() : ouvert === 'voyant' ? ampoule() : penderie(ouvert)}
    </Box>
  )
}
