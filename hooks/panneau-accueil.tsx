import { atom, read, update } from 'claude-code'
import type { Elements, EngineInterface } from 'claude-code'

import type { Reglages, Temperament } from '../types'
import { AMBIANCES } from './ambiances'
import { vignette } from './apercus'
import type { Aspect } from './bot'
import { allumer, COULEURS, hexDe } from './couleurs'
import { bruiter, cleActuelle, mettre, PANNEAU, regler, reglagesVus, SURPRISE, themeActuel, trActuel } from './etat'
import { estFinition } from './finitions'
import { lireAventure } from './aventure'
import type { Cadre } from './panneau'
import { choixCompagnon } from './panneau-compagnon'
import { dessinsPrets } from './secours'
import { annoncer, progresser } from './progres'
import { devenir } from './reglages'
import { TEMPERAMENTS } from './temperaments'

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const lignee = atom({ plugin: 'code-companion', key: 'lignee' } as const, { mere: null, couleur: '', estSue: false }, { shape: 'lignee-2' })
const onglet = atom({ plugin: 'code-companion', key: 'onglet' } as const, 'themes')
const accueil = atom({ plugin: 'code-companion', key: 'accueil' } as const, 0)

/** Quelques décors très différents ; les autres attendent dans la page « Thèmes ». */
const DECORS = ['lave', 'nuages', 'taverne', 'cerisier', 'espace', 'pluie'] as const
/** Ce qu'il faut savoir, et rien de plus : le reste se découvre. */
const ASTUCES = [
  ['🖱️', 'Clic droit sur moi : mes objets, mes habits et mes jeux.'],
  ['✋', 'Garde le clic enfoncé pour m’attraper. Je vole très bien, j’atterris moins bien.'],
  ['💛', 'Passe la souris sur moi, sans cliquer : c’est une caresse.'],
  ['🏆', 'Plus on passe de temps ensemble, plus je sors d’affaires de mes cartons.'],
  ['👶', 'Un bébé arrive pour chaque sous-discussion. Un clic dessus l’ouvre.'],
  ['📊', 'À droite, des jauges disent où tu en es. Clique dessus pour le détail.'],
] as const
/** Le titre de chaque page. */
const TITRES = ['Bonjour ! Moi, c’est Claude.', 'Et je suis comment ?', 'On s’installe où ?', 'Le mode d’emploi, en entier'] as const
const ETAPES = TITRES.length

/** Rien n'a jamais été choisi ni gagné sur cet ordinateur, et l'accueil n'a pas encore été montré. */
export async function estNouveauIci($: EngineInterface): Promise<boolean> {
  return (await $.store.get('accueil')) === undefined && (await $.store.get('reglages')) === undefined && (await $.store.get('themes')) === undefined && (lireAventure(await $.store.get('aventure'))?.faits.length ?? 0) === 0
}

/** Faut-il ouvrir l'accueil ? Une seule discussion s'en charge, et jamais celle d'un petit. Il invite aussi à le faire, au cas où la fenêtre serait trop étroite pour un panneau. */
export async function accueillir($: EngineInterface): Promise<boolean> {
  if ((await read($, lignee)).mere !== null || !(await $.session.surfaces()).includes('desktop') || !(await $.store.set('accueil', true, { ifVersion: 0 })).isSet) {
    return false
  }
  await update($, accueil, () => 0)
  await annoncer($, (await trActuel($))('Bonjour ! Moi, c’est Claude. Si tu ne vois pas le panneau à droite, tape /bienvenue et on fait connaissance.'))

  return true
}

/** L'accueil est fini, ou passé : le panneau se ferme, et il dit un mot. */
async function terminer($: EngineInterface) {
  await update($, accueil, () => 0)
  await update($, onglet, () => 'themes')
  await $.ui.close({ id: PANNEAU })
  await annoncer($, (await trActuel($))('Enchanté ! Je suis là si tu me cherches. Et même si tu ne me cherches pas.'))
}

/** Quatre petites pages : sa couleur, son caractère, le décor, et ce qu'il faut savoir. Il change sous les yeux. */
export async function pageAccueil($: EngineInterface, cadre: Cadre) {
  const { elements, tr, ligne } = cadre
  // Ailleurs que sur le bureau, un dessin qu'on ne sait pas montrer laisse la place au nom du bouton.
  const { Box, Button, Client, Svg, Text } = elements as Elements['desktop']
  const cle = await dessinsPrets($)
  // Un nouveau règle la base de toutes ses discussions.
  const r = await reglagesVus($, 'general')
  const page = Math.max(0, Math.min(ETAPES - 1, await read($, accueil)))
  const { accent } = await themeActuel($)
  const ici = await cleActuelle($)
  const aspect: Aspect = { couleur: hexDe(r.couleur, accent), ...(estFinition(r.couleur) && { finition: r.couleur }), tenue: r.tenue, lampes: allumer(r.lampes), temperament: r.temperament, compagnon: r.compagnon }
  const aller = async (n: number) => {
    await update($, accueil, () => n)
  }

  const couleurs = (
    <Box key="accueil-couleur" flexDirection="column" gap="sm">
      <Text>{tr('Je vis au-dessus de ta barre de texte. Je travaille quand Claude travaille, et le reste du temps, je m’occupe.')}</Text>
      {choixCompagnon(cadre, 'accueil-compagnon', 'Tu me veux comment ?', '', r.compagnon, accent, v => regler($, devenir(r, v), 'general'))}
      <Text weight="semibold">{tr('Tu me veux de quelle couleur ?')}</Text>
      <Box flexWrap="wrap" gap="xs">
        {Object.entries(COULEURS).map(([cle, c]) => (
          <Button key={`accueil-couleur-${cle}`} label={tr(c.nom)} plain onPress={() => regler($, { couleur: cle }, 'general')}>
            <Box width={4} height={2} backgroundColor={c.hex} justifyContent="center" alignItems="center">
              <Text color="#1a1210" weight="bold">
                {r.couleur === cle ? '✓' : ' '}
              </Text>
            </Box>
          </Button>
        ))}
      </Box>
    </Box>
  )
  const caractere = (
    <Box key="accueil-caractere" flexDirection="column" gap="lg">
      {ligne<Temperament>('accueil-temperament', 'J’ai quel caractère ?', TEMPERAMENTS[r.temperament].aide, r.temperament, (Object.keys(TEMPERAMENTS) as Temperament[]).map(t => [t, TEMPERAMENTS[t].nom] as const), async v => {
        await regler($, { temperament: v }, 'general')
        await progresser($)
      })}
      {ligne<Reglages['parole']>('accueil-parole', 'Je parle beaucoup ?', '', r.parole, [['muet', 'Muet'], ['discret', 'Discret'], ['normal', 'Normal'], ['bavard', 'Bavard']], v => regler($, { parole: v }, 'general'))}
      {ligne<Reglages['bruits']>('accueil-bruits', 'Je fais du bruit ?', '', r.bruits, [['non', 'Éteints'], ['doux', 'Doux'], ['fort', 'Forts']], async v => {
        await regler($, { bruits: v }, 'general')
        await bruiter($, 'pique')
      })}
    </Box>
  )
  const decor = (
    <Box key="accueil-decor" flexDirection="column" gap="sm">
      <Box flexWrap="wrap" columnGap="sm" rowGap="md">
        {DECORS.map(cle => (
          <Button
            key={`accueil-decor-${cle}`}
            label={tr(AMBIANCES[cle]?.nom ?? cle)}
            plain
            onPress={async () => {
              await mettre($, cle, 'tous')
              await progresser($)
            }}
          >
            <Box flexDirection="column" gap="xs" width={18}>
              {Svg !== undefined && <Svg source={vignette(cle)} alt={tr(AMBIANCES[cle]?.detail ?? '')} width={144} height={90} />}
              <Text weight={cle === ici ? 'bold' : 'medium'}>{`${cle === ici ? '✓ ' : ''}${tr(AMBIANCES[cle]?.nom ?? cle)}`}</Text>
            </Box>
          </Button>
        ))}
      </Box>
      <Box>
        <Button
          key="accueil-surprise"
          label={`🎲 ${tr('Surprends-moi')}`}
          variant="secondary"
          onPress={async () => {
            await mettre($, SURPRISE, 'tous')
            await progresser($)
          }}
        />
      </Box>
      <Text dimColor>{tr('Il y en a {n} en tout, et chaque projet peut avoir le sien. Tape /ambiance pour les voir.', { n: Object.keys(AMBIANCES).length - 2 })}</Text>
    </Box>
  )
  const astuces = (
    <Box key="accueil-astuces" flexDirection="column" gap="md">
      {ASTUCES.map(([signe, texte]) => (
        <Box key={`astuce-${signe}`} gap="sm">
          <Box flexShrink={0}>
            <Text>{signe}</Text>
          </Box>
          <Text>{tr(texte)}</Text>
        </Box>
      ))}
      <Text dimColor>{tr('Trop de monde ? Tape /reglages pour me rendre plus calme, plus petit, ou me cacher.')}</Text>
    </Box>
  )

  return (
    <Box flexDirection="column" gap="lg">
      <Box justifyContent="space-between" alignItems="center" gap="sm">
        <Text size="heading" weight="semibold">
          {tr(TITRES[page] ?? TITRES[0])}
        </Text>
        {/* Un point par page. */}
        <Box gap={0.4} flexShrink={0}>
          {Array.from({ length: ETAPES }, (_, i) => (
            <Box width={1} height={0.5} backgroundColor={i <= page ? accent : 'rgba(128,128,128,0.35)'} />
          ))}
        </Box>
      </Box>
      {Client !== undefined && cle !== null && (
        <Box key="accueil-apercu" flexDirection="column" borderStyle="round" borderColor="rgba(128,128,128,0.28)" backgroundColor="rgba(128,128,128,0.10)">
          <Client key={cle('apercu')} module="./apercu-tenue.tsx" width="100%" height={8} props={{ aspect, estLeger: r.mouvement === 'leger', noms: [] }} />
        </Box>
      )}
      {[couleurs, caractere, decor, astuces][page]}
      <Box key="accueil-suite" flexWrap="wrap" gap="sm">
        {page < ETAPES - 1 ? <Button key="accueil-suivant" label={tr('Suivant')} variant="primary" onPress={() => aller(page + 1)} /> : <Button key="accueil-fin" label={tr('C’est parti !')} variant="primary" onPress={() => terminer($)} />}
        {page > 0 && <Button key="accueil-retour" label={tr('Retour')} variant="secondary" onPress={() => aller(page - 1)} />}
        {page < ETAPES - 1 && <Button key="accueil-passer" label={tr('Passer')} variant="secondary" onPress={() => terminer($)} />}
      </Box>
    </Box>
  )
}
