import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Jour } from '../types'
import { anecdotes, BILAN_VIDE, heurePleine, jourDe, serieDe, septJours, somme } from './bilan'
import { compact, dateLongue, deCleJour, dollars, duree, dureeFine, entier, heureDe, initiale } from './chiffres'
import { langueActuelle, themeActuel } from './etat'
import type { Cadre } from './panneau'
import { effacerBilan } from './suivi'

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const bilan = atom({ plugin: 'code-companion', key: 'bilan' } as const, BILAN_VIDE, { shape: 'bilan-1' })
const heure = atom({ plugin: 'code-companion', key: 'heure' } as const, 0)
const aConfirmer = atom({ plugin: 'code-companion', key: 'aConfirmer' } as const, false)

const BARRES = { l: 3.2, h: 4 }

/** La journée et la semaine, en quelques chiffres. */
export async function pageBilan($: EngineInterface, { elements: { Box, Button, Text }, tr }: Cadre) {
  const b = await read($, bilan)
  const langue = await langueActuelle($)
  const { accent } = await themeActuel($)
  const maintenant = (await read($, heure)) || (await $.clock.now())
  const jour = jourDe(b, maintenant)
  const semaine = septJours(b, maintenant)
  const total = somme(semaine.map(x => x.jour))
  const avant = somme(septJours(b, maintenant, 7).map(x => x.jour))
  const estSur = await read($, aConfirmer)
  const temps = (ms: number) => (ms < 30_000 ? '–' : duree(ms, langue))

  /** Un gros chiffre et ce qu'il compte. */
  const tuile = (cle: string, valeur: string, quoi: string) => (
    <Box key={`tuile-${cle}`} flexDirection="column" width={11} flexShrink={0}>
      <Text size="heading" weight="semibold" wrap="truncate-end">
        {valeur}
      </Text>
      <Text dimColor size="footnote">
        {tr(quoi)}
      </Text>
    </Box>
  )

  /** Sept barres, aujourd'hui à droite. */
  const graphique = (cle: string, titre: string, v: (j: Jour) => number, ecrire: (n: number) => string) => {
    const haut = Math.max(...semaine.map(x => v(x.jour)))

    return haut === 0 ? null : (
      <Box key={`graphique-${cle}`} flexDirection="column" gap="xs">
        <Text>{tr(titre)}</Text>
        <Box gap={0.8} alignItems="flex-end">
          {semaine.map((x, i) => {
            const n = v(x.jour)

            return (
              <Box key={`${cle}-${i}`} flexDirection="column" alignItems="center" width={BARRES.l + 1.6} flexShrink={0}>
                <Text size="caption" dimColor wrap="clip">
                  {n === 0 ? ' ' : ecrire(n)}
                </Text>
                <Box width={BARRES.l} height={Math.max(0.12, (BARRES.h * n) / haut)} backgroundColor={n === 0 ? 'rgba(128,128,128,0.4)' : accent} flexShrink={0} />
                <Text size="caption" {...(i === 6 ? { weight: 'semibold' as const } : { dimColor: true })}>
                  {initiale(x.t, langue)}
                </Text>
              </Box>
            )
          })}
        </Box>
      </Box>
    )
  }

  /** « 20 % de plus que les sept jours d'avant », quand il y a de quoi comparer. */
  const comparer = () => {
    if (avant.travailMs < 30 * 60_000 || total.travailMs < 30 * 60_000) {
      return null
    }
    const ecart = Math.round((100 * (total.travailMs - avant.travailMs)) / avant.travailMs)

    return Math.abs(ecart) < 5 ? tr('Autant de travail que les sept jours d’avant.') : tr(ecart > 0 ? '{n} % de travail en plus que les sept jours d’avant.' : '{n} % de travail en moins que les sept jours d’avant.', { n: Math.abs(ecart) })
  }
  const pleine = heurePleine(total)
  const serie = serieDe(b, maintenant)
  const projets = Object.entries(total.projets).filter(([, ms]) => ms >= 60_000).sort((x, y) => y[1] - x[1]).slice(0, 4)
  const plusGros = projets[0]?.[1] ?? 1
  const phrases = [
    comparer(),
    jour.messages > 0 ? tr('Premier message aujourd’hui {debut}, dernier {fin}.', { debut: heureDe(jour.debut), fin: heureDe(jour.fin) }) : null,
    pleine === null ? null : tr('Ton heure la plus bavarde : {h} h.', { h: pleine }),
    total.longueMs === 0 ? null : tr('Sa plus longue réponse : {duree}.', { duree: dureeFine(total.longueMs, langue) }),
    serie < 2 ? null : tr('{n} jours d’affilée ensemble. Le record : {record}.', { n: serie, record: Math.max(serie, b.serie.record) }),
    ...anecdotes(total).map(a => tr(a.modele, { n: entier(a.n, langue) })),
  ].filter(x => x !== null)
  const premier = Object.keys(b.jours).sort()[0]

  return (
    <Box flexDirection="column" gap="lg">
      <Box flexDirection="column" gap="sm">
        <Text weight="semibold">{tr('Aujourd’hui')}</Text>
        {jour.messages + jour.reponses === 0 ? (
          <Text dimColor>{tr('Rien encore. La journée est toute neuve.')}</Text>
        ) : (
          <Box flexWrap="wrap" columnGap={1.5} rowGap={0.6}>
            {tuile('messages', entier(jour.messages, langue), 'messages de toi')}
            {tuile('travail', temps(jour.travailMs), 'au travail')}
            {tuile('discussions', entier(jour.discussions, langue), 'discussions')}
            {tuile('outils', compact(jour.outils, langue), 'outils utilisés')}
            {tuile('fichiers', entier(jour.fichiers, langue), 'fichiers modifiés')}
            {tuile('ecrits', compact(jour.ecrits, langue), 'jetons écrits')}
          </Box>
        )}
      </Box>

      <Box flexDirection="column" gap="sm">
        <Text weight="semibold">{tr('Les sept derniers jours')}</Text>
        {graphique('travail', 'Son temps de travail', j => j.travailMs, n => duree(n, langue))}
        {graphique('messages', 'Tes messages', j => j.messages, n => entier(n, langue))}
        <Box flexWrap="wrap" columnGap={1.5} rowGap={0.6}>
          {tuile('semaine-travail', temps(total.travailMs), 'au travail')}
          {tuile('semaine-messages', entier(total.messages, langue), 'messages de toi')}
          {tuile('semaine-outils', compact(total.outils, langue), 'outils utilisés')}
          {tuile('semaine-assistants', entier(total.assistants, langue), 'assistants lancés')}
          {tuile('semaine-tours', entier(total.tours, langue), 'tours finis')}
          {tuile('semaine-cout', dollars(total.cout, langue), 'au prix de l’API')}
        </Box>
        <Text dimColor size="footnote">
          {tr('Le temps de toutes les discussions est additionné. Le prix est une estimation : avec un abonnement, ce n’est pas une facture.')}
        </Text>
      </Box>

      {phrases.length > 0 && (
        <Box key="bilan-phrases" flexDirection="column" gap="xs">
          <Text weight="semibold">{tr('À noter')}</Text>
          {phrases.map(x => (
            <Text>{x}</Text>
          ))}
        </Box>
      )}

      {projets.length > 0 && (
        <Box key="bilan-projets" flexDirection="column" gap="xs">
          <Text weight="semibold">{tr('Par projet')}</Text>
          {projets.map(([nom, ms]) => (
            <Box key={`projet-${nom}`} flexDirection="column">
              <Box justifyContent="space-between" gap="sm">
                <Text wrap="truncate-end">{nom === '' ? tr('Sans projet') : nom}</Text>
                <Text dimColor>{duree(ms, langue)}</Text>
              </Box>
              <Box width={`${Math.max(2, Math.round((100 * ms) / plusGros))}%`} height={0.25} backgroundColor={accent} />
            </Box>
          ))}
        </Box>
      )}

      <Box flexDirection="column" gap="sm">
        <Text dimColor size="footnote">
          {premier === undefined ? tr('Ces chiffres restent sur ton ordinateur.') : tr('Compté depuis le {date}. Ces chiffres restent sur ton ordinateur.', { date: dateLongue(deCleJour(premier), langue) })}
        </Text>
        {premier !== undefined && (
          <Box flexWrap="wrap" gap="sm">
            <Button
              key="bilan-effacer"
              label={tr(estSur ? 'Oui, tout effacer' : 'Effacer ces chiffres')}
              variant="secondary"
              onPress={async () => {
                await update($, aConfirmer, () => !estSur)

                if (estSur) {
                  await effacerBilan($)
                }
              }}
            />
            {estSur && (
              <Button
                key="bilan-garder"
                label={tr('Non, je les garde')}
                variant="primary"
                onPress={async () => {
                  await update($, aConfirmer, () => false)
                }}
              />
            )}
          </Box>
        )}
      </Box>
    </Box>
  )
}
