// Un dessin qui tombe parce que l'ordinateur est débordé : pas d'erreur à l'écran, et il revient tout seul.
import type { EngineInterface } from 'claude-code'
import { expect, test } from 'claude-code/testing'

import { dessinsPrets, oublierPanne, pannesDe, PAUSES_MS, pauseApres, secourir } from '../hooks/secours'
import { depart, discussion, FLOTTE, heure, MIDI } from './aide'

/** Un moteur réduit à ce dont le secours se sert. */
function faux() {
  const attentes: { ms: number; fini: () => void }[] = []
  let garde: { value?: unknown; version: number } = { version: 0 }
  const $ = {
    clock: { now: async () => MIDI, after: (ms: number, fini: () => void) => void attentes.push({ ms, fini }) },
    state: { get: async () => garde, set: async (_: unknown, value: unknown) => ((garde = { value, version: garde.version + 1 }), { isSet: true, version: garde.version }) },
  }

  return { $: $ as unknown as EngineInterface, attentes }
}

test('les dessins tombés s’effacent, puis reviennent neufs, avec une pause de plus en plus longue', async () => {
  const { $, attentes } = faux()
  expect((await dessinsPrets($))?.('mascotte')).toBe('mascotte')
  for (let tour = 1; tour <= 5; tour++) {
    attentes.length = 0
    // Les trois tombent ensemble : une seule panne, une seule pause.
    for (const c of ['compteur', 'mascotte', 'petits']) await secourir($, `${c}.tsx`, 'trop lent')
    expect(await dessinsPrets($)).toBe(null)
    expect(attentes.map(a => a.ms)).toEqual([PAUSES_MS[Math.min(tour, PAUSES_MS.length) - 1]])
    attentes[0]?.fini()
    for (let i = 0; i < 50; i++) await Promise.resolve()
    expect((await dessinsPrets($))?.('mascotte')).toBe(`mascotte-${tour}`)
  }
  expect((await pannesDe($)).length).toBe(5)
  // Une pause coupée par un rechargement ne laisse pas Claude caché pour toujours.
  await secourir($, 'petits.tsx', 'trop lent')
  await oublierPanne($)
  expect((await dessinsPrets($))?.('petits')).toBe('petits-6')
})

test('après un moment calme, la pause redevient courte', () => {
  const pannes = [1, 2, 3, 4, 5, 6].map(n => ({ quand: MIDI + n }))
  expect(pauseApres(pannes, MIDI + 10)).toBe(60_000)
  expect(pauseApres([...pannes, { quand: MIDI + 600_000 }], MIDI + 600_000)).toBe(3000)
})

test('le diagnostic dit ce qui marche, et ne nomme rien de la personne', async ($, on) => {
  heure.ms = MIDI
  const magasin = new Map<string, unknown>([['telephone', { slug: 'mon-widget-secret', estAllume: true }]])
  discussion(on, 'a', magasin)
  await $.session.start(depart('C:\\Projets\\Recettes'))
  const ui = await $.ui.mount(FLOTTE)
  const { text } = (await $.command.run({ command: 'diagnostic', args: '' } as never)) as { text: string }
  for (const ligne of ['✓ Ouvert dans l’app de bureau', '✓ Claude est affiché', '✓ Place au-dessus de la barre', '✓ Son dessin n’est jamais tombé', '✓ Il retient tes réglages', '✓ Téléphone branché']) expect(text.replaceAll('\u00a0', ' ')).toContain(ligne)
  expect(/recettes|lea|secret|C:/i.test(text)).toBe(false)
  expect(magasin.has('essai')).toBe(false)
  await ui.unmount()
})
