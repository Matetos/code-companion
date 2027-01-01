import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { RayonObjectifs } from '../types'
import { AVENTURE_VIDE, bientot, type Compteur, decrire, type Defi, DEFIS, ecrireCompte, ecrireEtape, ETAPES, etapesDe, GROUPES, inventaire, mesurerDefi, NOMS_DEFIS, ouvertsDe, prochain, rangDe, REPOS, semaineEcrite } from './aventure'
import { langueActuelle, themeActuel } from './etat'
import type { Cadre } from './panneau'
import { essayerGain, liberer, recommencer } from './progres'
import { HEBDOS, joursRestants } from './semaine'

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const aventure = atom({ plugin: 'code-companion', key: 'aventure' } as const, AVENTURE_VIDE, { shape: 'aventure-2' })
const rayon = atom({ plugin: 'code-companion', key: 'rayonObjectifs' } as const, 'bientot')
const aRecommencer = atom({ plugin: 'code-companion', key: 'aRecommencer' } as const, false)

const RAYONS: Record<RayonObjectifs, string> = { bientot: 'Bientôt', ...GROUPES }
const PRESQUE = 8
const VIDE = 'rgba(128,128,128,0.35)'

/** Où on en est, ce qu'il reste à faire, et ce que ça fait gagner. */
export async function pageObjectifs($: EngineInterface, { elements: { Box, Button, Text }, tr }: Cadre) {
  const a = await read($, aventure)
  const langue = await langueActuelle($)
  const { accent } = await themeActuel($)
  const ouvert = await read($, rayon)
  const estSur = await read($, aRecommencer)
  const rang = rangDe(a.faits.length)
  const collection = inventaire(new Set(ouvertsDe(a)))

  const barre = (part: number, hauteur = 0.35) => (
    <Box width="100%" height={hauteur} backgroundColor={VIDE}>
      <Box width={`${Math.round(100 * Math.min(1, part))}%`} height={hauteur} backgroundColor={accent} />
    </Box>
  )
  const nommer = (gains: readonly string[]) => gains.map(g => `${decrire(g).signe} ${tr(decrire(g).nom)}`).join(', ')

  /** Comment s'y prendre, et à quel rythme ça compte : en rafale, ça ne sert à rien. */
  const aideDe = ({ aide, mesure }: Pick<Defi, 'aide' | 'mesure'>) => {
    const minutes = (REPOS[mesure as Compteur] ?? 0) / 60_000

    return [aide === undefined ? '' : tr(aide), minutes === 0 ? '' : minutes === 1 ? tr('Ça compte une fois par minute.') : tr('Ça compte une fois toutes les {n} minutes.', { n: minutes })].filter(t => t !== '').join(' ')
  }

  /** Un défi : son prochain palier, le chemin déjà fait, et ce qu'il y a au bout. */
  const ligneDe = (defi: string) => {
    const d = DEFIS[defi]
    const etapes = etapesDe(defi)
    const faits = etapes.filter(o => a.faits.includes(o.id)).length
    const suite = prochain(a, defi)

    if (d === undefined) {
      return null
    }
    const estCache = d.groupe === 'secret' && faits === 0

    return (
      <Box key={`defi-${defi}`} flexDirection="column" gap="xs" borderStyle="round" borderColor={suite === null ? accent : 'rgba(128,128,128,0.28)'} paddingX={1} paddingY={0.5}>
        <Box justifyContent="space-between" alignItems="center" gap="sm">
          <Text weight="semibold" wrap="truncate-end">
            {estCache ? `🤫 ${tr('Secret')}` : `${d.signe} ${tr(d.nom)}`}
          </Text>
          {/* Un point par palier. */}
          <Box gap={0.3} flexShrink={0}>
            {etapes.map((_, i) => (
              <Box width={0.9} height={0.45} backgroundColor={i < faits ? accent : VIDE} />
            ))}
          </Box>
        </Box>
        {estCache ? (
          <Text dimColor>{tr(d.indice ?? '')}</Text>
        ) : suite === null ? (
          <Text dimColor>{tr('Tout est fait. Bravo !')}</Text>
        ) : (
          <Box flexDirection="column" gap="xs">
            <Text>{ecrireEtape(suite.etape, langue)}</Text>
            {aideDe(d) !== '' && (
              <Text dimColor size="footnote">
                {aideDe(d)}
              </Text>
            )}
            {barre(suite.part)}
            <Box flexWrap="wrap" justifyContent="space-between" columnGap={1}>
              <Text dimColor size="footnote">
                {ecrireCompte(suite.etape, mesurerDefi(a, defi), langue)}
              </Text>
              <Text size="footnote">{tr('À gagner : {gains}', { gains: nommer(suite.etape.gains) })}</Text>
            </Box>
          </Box>
        )}
      </Box>
    )
  }
  const semaine = semaineEcrite(a, langue)
  const jours = joursRestants(await $.clock.now())
  const defis = ouvert === 'bientot' ? bientot(a, PRESQUE).map(x => x.etape.defi) : NOMS_DEFIS.filter(d => DEFIS[d]?.groupe === ouvert)

  return (
    <Box flexDirection="column" gap="lg">
      <Box flexDirection="column" gap="sm">
        <Text size="heading" weight="semibold">
          🏆 {tr(rang.nom)}
        </Text>
        {barre(rang.a > rang.de ? (a.faits.length - rang.de) / (rang.a - rang.de) : 1, 0.5)}
        <Text dimColor>
          {tr('Objectifs remplis : {n} sur {tous}.', { n: a.faits.length, tous: ETAPES.length })} {rang.suivant === null ? '' : tr('Encore {n} pour le rang « {rang} ».', { n: rang.a - a.faits.length, rang: tr(rang.suivant) })}
        </Text>
      </Box>

      {semaine.length > 0 && (
        <Box key="semaine" flexDirection="column" gap="sm" borderStyle="round" borderColor={semaine.every(d => d.estFait) ? accent : 'rgba(128,128,128,0.28)'} paddingX={1} paddingY={0.5}>
          <Box justifyContent="space-between" alignItems="center" gap="sm">
            <Text weight="semibold">🗓️ {tr('Cette semaine')}</Text>
            <Text dimColor size="footnote">
              {jours === 1 ? tr('Dernier jour') : tr('Encore {n} jours', { n: jours })}
            </Text>
          </Box>
          {semaine.map(d => (
            <Box key={`semaine-${d.defi}`} flexDirection="column" gap="xs">
              <Box justifyContent="space-between" gap="sm">
                <Text dimColor={d.estFait}>{`${d.estFait ? '✓' : d.signe} ${d.texte}`}</Text>
                <Box flexShrink={0}>
                  <Text dimColor size="footnote">
                    {d.estFait ? tr('Fait !') : d.compte}
                  </Text>
                </Box>
              </Box>
              {!d.estFait && aideDe(HEBDOS[d.defi] ?? { mesure: 'messages' }) !== '' && (
                <Text dimColor size="footnote">
                  {aideDe(HEBDOS[d.defi] ?? { mesure: 'messages' })}
                </Text>
              )}
              {barre(d.part, 0.25)}
            </Box>
          ))}
          <Text dimColor size="footnote">
            {semaine.every(d => d.estFait) ? tr('Tout est fait ! Les prochains arrivent lundi.') : tr('Trois nouveaux chaque lundi. Ceux que tu ne finis pas s’en vont, et tu ne perds rien.')}
          </Text>
        </Box>
      )}

      {a.neufs.length > 0 && !a.estLibre && (
        <Box key="neufs" flexDirection="column" gap="sm">
          <Text weight="semibold">{tr('Tu viens de gagner')}</Text>
          <Box flexWrap="wrap" gap="sm">
            {a.neufs.slice(0, 12).map(g => (
              <Button key={`neuf-${g}`} label={`${decrire(g).signe} ${tr(decrire(g).nom)}`} variant="primary" onPress={() => essayerGain($, g)} />
            ))}
          </Box>
          <Text dimColor>{tr('Touche un cadeau pour l’essayer tout de suite.')}</Text>
        </Box>
      )}

      <Box flexDirection="column" gap="sm">
        <Box flexWrap="wrap" gap="sm">
          {(Object.keys(RAYONS) as RayonObjectifs[]).map(r => (
            <Button
              key={`rayon-${r}`}
              label={tr(RAYONS[r])}
              variant={r === ouvert ? 'primary' : 'secondary'}
              onPress={async () => {
                await update($, rayon, () => r)
              }}
            />
          ))}
        </Box>
        {ouvert === 'bientot' && <Text dimColor>{tr('Ceux que tu vas remplir en premier, si tu continues comme ça.')}</Text>}
        {ouvert === 'secret' && <Text dimColor>{tr('Pas de mode d’emploi ici : juste un indice, et ta curiosité.')}</Text>}
        {defis.map(ligneDe)}
      </Box>

      <Box key="collection" flexDirection="column" gap="sm">
        <Text weight="semibold">{tr('Ta collection')}</Text>
        {collection.map(c => (
          <Box key={`collection-${c.nom}`} flexDirection="column" gap="xs">
            <Box justifyContent="space-between" gap="sm">
              <Text>{tr(c.nom)}</Text>
              <Text dimColor>
                {c.ouverts} / {c.tous}
              </Text>
            </Box>
            {barre(c.ouverts / c.tous, 0.25)}
          </Box>
        ))}
        <Text dimColor>{tr('Les thèmes, les caractères et les couleurs unies sont à toi depuis le début.')}</Text>
      </Box>

      <Box key="options" flexDirection="column" gap="sm">
        <Text dimColor size="footnote">
          {a.estLibre ? tr('Tout est ouvert. Tes objectifs continuent quand même de compter.') : tr('Pas envie de jouer ? Ouvre tout d’un coup : tes objectifs t’attendront.')}
        </Text>
        <Box flexWrap="wrap" gap="sm">
          <Button key="tout-ouvrir" label={tr(a.estLibre ? 'Remettre les cadenas' : 'Tout débloquer')} variant="secondary" onPress={() => liberer($, !a.estLibre)} />
          <Button
            key="recommencer"
            label={tr(estSur ? 'Oui, tout recommencer' : 'Recommencer à zéro')}
            variant="secondary"
            onPress={async () => {
              await update($, aRecommencer, () => !estSur)

              if (estSur) {
                await recommencer($)
              }
            }}
          />
          {estSur && (
            <Button
              key="continuer"
              label={tr('Non, je continue')}
              variant="primary"
              onPress={async () => {
                await update($, aRecommencer, () => false)
              }}
            />
          )}
        </Box>
        {estSur && <Text key="prevenir">{tr('Tous tes objectifs repartent de zéro. Il garde ce qu’il porte et ce qui est dans sa penderie.')}</Text>}
        <Text dimColor size="footnote">
          {tr('Il ne garde que des nombres, jamais tes messages, et rien ne quitte ton ordinateur.')}
        </Text>
      </Box>
    </Box>
  )
}
