import { atom, read, update } from 'claude-code'
import type { EngineInterface, RenderElement, RenderInput } from 'claude-code'

import type { Ici, Onglet, Ou, Reglages, Vue } from '../types'
import { type ChangeIci, etages, PANNEAU, regler, reglagesVus, reglerIci, themeActuel, toutSuivre, trActuel } from './etat'
import { pageAccueil } from './panneau-accueil'
import { pageBilan } from './panneau-bilan'
import { pageClaude } from './panneau-claude'
import { pageDivers } from './panneau-divers'
import { pageInfos } from './panneau-infos'
import { pageObjectifs } from './panneau-objectifs'
import { pageTenue } from './panneau-tenue'
import { pageThemes } from './panneau-themes'
import { relireBilan } from './suivi'

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const onglet = atom({ plugin: 'code-companion', key: 'onglet' } as const, 'themes')
const cote = atom({ plugin: 'code-companion', key: 'ou' } as const, 'general')
const choix = atom({ plugin: 'code-companion', key: 'choix' } as const, null)

/** Les pages de réglages : chacune vaut pour Général et pour cette discussion. Chaque page a son fichier, `panneau-….tsx`. */
const REGLAGES = { claude: 'Compagnon', tenue: 'Tenue', themes: 'Décor', infos: 'Jauges', divers: 'Divers' } as const
type Section = keyof typeof REGLAGES
const estSection = (v: Vue): v is Section => Object.hasOwn(REGLAGES, v)

/** Les réglages qu'une discussion peut avoir à elle. */
const PROPRES: Record<keyof Ici | 'theme', string> = {
  compagnon: 'Compagnon', temperament: 'Caractère', parole: 'Paroles', bot: 'Présence', taille: 'Taille', petits: 'Bébés', taillePetits: 'Taille des bébés',
  tenue: 'Tenue', couleur: 'Couleur', lampes: 'Ampoule',
  theme: 'Décor', flou: 'Flou', style: 'Messages',
  infos: 'Jauges', tailleInfos: 'Taille des jauges', formes: 'Forme des jauges',
  bruits: 'Bruitages', mouvement: 'Mouvements', langue: 'Langue',
}
/** Là où ils se changent ; le reste est à la page du compagnon. */
const SECTION_DE: { [c in keyof typeof PROPRES]?: Section } = { tenue: 'tenue', couleur: 'tenue', lampes: 'tenue', theme: 'themes', flou: 'themes', style: 'themes', infos: 'infos', tailleInfos: 'infos', formes: 'infos', bruits: 'divers', mouvement: 'divers', langue: 'divers' }
const GRIS = 'rgba(128,128,128,0.28)'

export type Elements = ReturnType<typeof elementsDe>
function elementsDe($: EngineInterface, e: RenderInput<'Pane'>) {
  return $.ui.resolve(e)
}

/** Les réglages qui n'ont qu'une valeur : un bouton par choix. */
type Simple = { [K in keyof Reglages]-?: Reglages[K] extends string | boolean ? K : never }[keyof Reglages]
export type Rangee<V extends string | boolean> = {
  cle: string
  titre: string
  aide?: string
  valeurs: readonly (readonly [V, string])[]
  /** Ce qui est réglé dans Général, ce que suit cette discussion, et ce qu'elle a de propre. */
  general: V
  suivie: V
  propre: V | undefined
  /** `undefined` : cette discussion suit de nouveau Général. */
  choisir: (v: V | undefined) => Promise<void>
}

/** Ce que reçoit une page, après le moteur : les éléments, le traducteur, et des lignes de choix toutes faites. */
export type Cadre = {
  elements: Elements
  /** La largeur de la page, en cellules. */
  colonnes: number
  tr: (fr: string, mots?: Readonly<Record<string, string | number>>) => string
  /** Le côté ouvert, les réglages vus de ce côté, ce que suit cette discussion, et ce qu'elle a de propre. */
  ou: Ou
  vus: Reglages
  dessous: Reglages
  siens: Ici
  /** Change des réglages du côté ouvert ; `undefined`, pour cette discussion, c'est suivre Général. */
  changer: (change: ChangeIci) => Promise<void>
  /** Une ligne de boutons dont un seul est allumé. Les textes sont traduits ici. Chaque bouton a la clé `cle-valeur`. */
  ligne: <V extends string | boolean>(cle: string, titre: string, aide: string, actuelle: V, valeurs: readonly (readonly [V, string])[], choisir: (v: V) => Promise<void>) => RenderElement
  /** La même, qui commence par « Comme Général » quand on règle cette discussion. */
  rangee: <V extends string | boolean>(r: Rangee<V>) => RenderElement
  /** Un réglage simple, des deux côtés. */
  reglage: <K extends Simple>(cle: K, titre: string, aide: string, valeurs: readonly (readonly [Reglages[K], string])[], apres?: () => Promise<unknown>) => RenderElement
  /** Pour une page entière : suit-elle Général ? Un bouton pour y revenir. Rien à dire dans Général si cette discussion n'a rien à elle. */
  suivre: (cles: keyof Ici | readonly (keyof Ici)[]) => RenderElement | null
  /** Des réglages qui vont ensemble, dans un cadre. */
  groupe: (cle: string, titre: string, ...lignes: (RenderElement | null | false)[]) => RenderElement
}

/** Ouvre le panneau sur cette page, et sur ce côté s'il est dit. */
export async function ouvrirPanneau($: EngineInterface, page: Vue, ou?: Ou) {
  await update($, onglet, () => page)

  if (ou !== undefined) {
    await update($, cote, () => ou)
  }
  await relireBilan($)

  return (await $.ui.open({ id: PANNEAU, title: (await trActuel($))('Réglages du compagnon') })).isPlaced
}

/** Les lignes de choix, pour le côté ouvert. */
async function cadreDe($: EngineInterface, e: RenderInput<'Pane'>): Promise<Cadre> {
  const elements = elementsDe($, e)
  const { Box, Button, Text } = elements
  const tr = await trActuel($)
  const ou = await read($, cote)
  const vus = await reglagesVus($, ou)
  const generaux = await reglagesVus($, 'general')
  const { dessous, siens } = await etages($)
  const changer: Cadre['changer'] = change => (ou === 'discussion' ? reglerIci($, change) : regler($, change as Partial<Reglages>, 'general'))

  const ligne: Cadre['ligne'] = (cle, titre, aide, actuelle, valeurs, choisir) => (
    <Box key={`reglage-${cle}`} flexDirection="column" gap="xs">
      <Text weight="semibold">{tr(titre)}</Text>
      <Box flexWrap="wrap" gap="xs">
        {valeurs.map(([v, nomme]) => (
          <Button key={`${cle}-${v}`} label={tr(nomme)} variant={v === actuelle ? 'primary' : 'secondary'} onPress={() => choisir(v)} />
        ))}
      </Box>
      {aide !== '' && (
        <Text dimColor size="footnote">
          {tr(aide)}
        </Text>
      )}
    </Box>
  )

  const rangee: Cadre['rangee'] = ({ cle, titre, aide = '', valeurs, general, suivie, propre, choisir }) => {
    const nommer = (v: string | boolean) => tr(valeurs.find(([x]) => x === v)?.[1] ?? '')
    const allume = ou === 'general' ? general : propre

    return (
      <Box key={`reglage-${cle}`} flexDirection="column" gap="xs">
        <Text weight="semibold">{tr(titre)}</Text>
        <Box flexWrap="wrap" gap="xs">
          {ou === 'discussion' && <Button key={`${cle}-suivre`} label={tr('Comme Général : {valeur}', { valeur: nommer(suivie) })} variant={propre === undefined ? 'primary' : 'secondary'} onPress={() => choisir(undefined)} />}
          {valeurs.map(([v, nomme]) => (
            <Button key={`${cle}-${v}`} label={tr(nomme)} variant={v === allume ? 'primary' : 'secondary'} onPress={() => choisir(v)} />
          ))}
        </Box>
        {aide !== '' && (
          <Text dimColor size="footnote">
            {tr(aide)}
          </Text>
        )}
        {ou === 'general' && propre !== undefined && (
          <Text dimColor size="footnote">
            {tr('Cette discussion a le sien : {valeur}.', { valeur: nommer(propre) })}
          </Text>
        )}
      </Box>
    )
  }

  const reglage: Cadre['reglage'] = (cle, titre, aide, valeurs, apres) =>
    rangee({
      cle,
      titre,
      aide,
      valeurs,
      general: generaux[cle],
      suivie: dessous[cle],
      propre: siens[cle] as (typeof generaux)[typeof cle] | undefined,
      choisir: async v => {
        await changer({ [cle]: v })
        await apres?.()
      },
    })

  const suivre: Cadre['suivre'] = voulues => {
    const cles = typeof voulues === 'string' ? [voulues] : voulues
    const aLeSien = cles.some(c => siens[c] !== undefined)

    if (ou === 'general') {
      return aLeSien ? <Text dimColor>{tr('Cette discussion a le sien : ce que tu changes ici ne s’y verra pas.')}</Text> : null
    }

    return (
      <Box key={`suivre-${cles[0]}`} flexWrap="wrap" alignItems="center" gap="sm">
        <Button key={`${cles[0]}-suivre`} label={tr('Comme Général')} variant={aLeSien ? 'secondary' : 'primary'} onPress={() => changer(Object.fromEntries(cles.map(c => [c, undefined])))} />
        <Text dimColor>{aLeSien ? tr('Réglé pour cette discussion seulement.') : tr('Choisis autre chose : ça ne changera qu’ici.')}</Text>
      </Box>
    )
  }

  const groupe: Cadre['groupe'] = (cle, titre, ...lignes) => (
    <Box key={`groupe-${cle}`} flexDirection="column" gap="md" borderStyle="round" borderColor={GRIS} paddingX={1} paddingY={0.6}>
      <Text weight="semibold" size="heading">
        {tr(titre)}
      </Text>
      {lignes}
    </Box>
  )

  return { elements, colonnes: e.props.bodyColumns, tr, ou, vus, dessous, siens, changer, ligne, rangee, reglage, suivre, groupe }
}

export async function dessinerPanneau($: EngineInterface, e: RenderInput<'Pane'>) {
  const cadre = await cadreDe($, e)
  const { elements: { Box, Button, Text }, tr, ou, siens } = cadre
  const ouverte = await read($, onglet)

  // Un nouveau ne voit que l'accueil : les pages viendront après.
  if (ouverte === 'accueil') {
    return pageAccueil($, cadre)
  }
  const aller = async (page: Onglet) => {
    await relireBilan($)
    await update($, onglet, () => page)
  }
  const { accent } = await themeActuel($)
  const estReglages = estSection(ouverte)
  const propres = [...(Object.keys(siens) as (keyof Ici)[]), ...((await read($, choix)) === null ? [] : (['theme'] as const))]
  const n = propres.length

  /** Un côté des réglages : une grande case, avec ce qu'elle vaut. */
  const grandeCase = (v: Ou, titre: string, texte: string) => (
    <Box key={`case-${v}`} flexDirection="column" flexGrow={1}>
      <Button
        key={`ou-${v}`}
        plain
        label={titre}
        onPress={async () => {
          await update($, cote, () => v)
        }}
      >
        <Box key={`fond-${v}`} flexDirection="column" paddingX={1} paddingY={0.5} borderStyle="round" borderColor={v === ou ? accent : GRIS} backgroundColor={v === ou ? `${accent}33` : 'rgba(128,128,128,0.08)'} hover={{ borderColor: accent }}>
          <Text weight="semibold">{titre}</Text>
          <Text dimColor size="footnote">
            {texte}
          </Text>
        </Box>
      </Button>
    </Box>
  )

  const entete = estReglages && (
    <Box key="entete" flexDirection="column" gap="md">
      <Box gap="sm">
        {grandeCase('general', tr('Général'), tr('Toutes les discussions'))}
        {grandeCase('discussion', tr('Cette discussion'), n === 0 ? tr('Suit Général') : n === 1 ? tr('1 réglage à elle') : tr('{n} réglages à elle', { n }))}
      </Box>
      <Text dimColor>
        {ou === 'general'
          ? tr('La base de toutes tes discussions. Une discussion qui a son propre réglage le garde.')
          : n === 0
            ? tr('Ce que tu changes ici ne vaut que pour cette discussion. Tout le reste suit Général.')
            : tr('Réglé ici : {liste}. Tout le reste suit Général.', { liste: propres.map(c => tr(PROPRES[c])).join(', ') })}
      </Text>
      {ou === 'discussion' && n > 0 && (
        <Box>
          <Button key="tout-suivre" label={`↺ ${tr('Tout remettre comme Général')}`} variant="secondary" onPress={() => toutSuivre($)} />
        </Box>
      )}
      <Box flexWrap="wrap" columnGap="md" rowGap="xs">
        {(Object.keys(REGLAGES) as Section[]).map(cle => {
          const estOuverte = cle === ouverte
          const aDuPropre = ou === 'discussion' && propres.some(c => (SECTION_DE[c] ?? 'claude') === cle)

          return (
            <Button key={`onglet-${cle}`} plain label={tr(REGLAGES[cle])} onPress={() => aller(cle)}>
              <Box key={`languette-${cle}`} flexDirection="column" gap={0.2} hover={{ backgroundColor: 'rgba(128,128,128,0.18)' }}>
                <Text weight={estOuverte ? 'bold' : 'medium'} dimColor={!estOuverte}>
                  {`${tr(REGLAGES[cle])}${aDuPropre ? ' •' : ''}`}
                </Text>
                <Box height={0.15} backgroundColor={estOuverte ? accent : 'rgba(128,128,128,0)'} />
              </Box>
            </Button>
          )
        })}
      </Box>
    </Box>
  )
  const page =
    ouverte === 'claude' ? await pageClaude($, cadre)
    : ouverte === 'tenue' ? await pageTenue($, cadre)
    : ouverte === 'infos' ? await pageInfos($, cadre)
    : ouverte === 'divers' ? await pageDivers($, cadre)
    : ouverte === 'bilan' ? await pageBilan($, cadre)
    : ouverte === 'objectifs' ? await pageObjectifs($, cadre)
    : await pageThemes($, cadre)

  return (
    <Box flexDirection="column" gap="lg">
      <Box flexWrap="wrap" gap="sm">
        <Button key="onglet-reglages" label={`⚙️ ${tr('Réglages')}`} variant={estReglages ? 'primary' : 'secondary'} onPress={() => aller(estReglages ? ouverte : 'claude')} />
        <Button key="onglet-objectifs" label={`🏆 ${tr('Objectifs')}`} variant={ouverte === 'objectifs' ? 'primary' : 'secondary'} onPress={() => aller('objectifs')} />
        <Button key="onglet-bilan" label={`📈 ${tr('Bilan')}`} variant={ouverte === 'bilan' ? 'primary' : 'secondary'} onPress={() => aller('bilan')} />
      </Box>
      {entete}
      {page}
    </Box>
  )
}
