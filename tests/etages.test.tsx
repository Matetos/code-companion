// Général, et ce qu'une discussion a de propre : chaque réglage pour lui-même.
import { expect, test } from 'claude-code/testing'

import type { Aspect } from '../hooks/bot'
import { COMPAGNONS, lireIci, lireReglages, poser } from '../hooks/reglages'
import { depart, discussion, FLOTTE, PANE } from './aide'

const OUVERT = { ...PANE, requestId: 'ambiance', surface: 'desktop' } as const
const ICI = 'ici:local_moi'
const TOUT = { bruits: 'non', temperament: 'rieur', taille: 'petite' }

test('ce qui n’est pas réglé ici suit Général, réglage par réglage', () => {
  const general = lireReglages({ temperament: 'rieur', parole: 'bavard' })
  const r = poser(general, lireIci({ compagnon: 'bidouf' }))
  expect(r).toEqual({ ...general, compagnon: 'bidouf', couleur: COMPAGNONS.bidouf.couleur })
  // Une couleur choisie, dans Général ou ici, ne bouge pas.
  expect(poser(lireReglages({ couleur: 'bleu' }), { compagnon: 'bidouf' }).couleur).toBe('bleu')
  expect(poser(general, { compagnon: 'bidouf', couleur: 'vert' }).couleur).toBe('vert')
  // Un réglage abîmé, inconnu, ou qui est à tout le monde, ne compte pas.
  expect(lireIci({ compagnon: 'zzz', taille: 12, gardees: [], inconnu: 1, petits: false, tailleInfos: 'petite' })).toEqual({ petits: false, tailleInfos: 'petite' })
  expect([lireIci(null), lireIci('x'), lireIci([])]).toEqual([{}, {}, {}])
})

test('régler cette discussion ne change qu’elle, et elle passe avant Général', async ($, on) => {
  const magasin = new Map<string, unknown>([['reglages', { ...TOUT }]])
  discussion(on, 'a', magasin)
  await $.session.start(depart('/home/lea/recettes'))
  const barre = await $.ui.mount(FLOTTE)
  const aspect = async () => ((await barre.findAll({ type: 'Client' })).map(c => (c.props as { props: { aspect?: Aspect } }).props.aspect).find(a => a !== undefined)) as Aspect
  const ui = await $.ui.mount(OUVERT)
  await ui.press({ key: 'onglet-claude' })
  await ui.press({ key: 'ou-discussion' })
  await ui.press({ key: 'compagnon-bidouf' })
  expect(magasin.get(ICI)).toEqual({ compagnon: 'bidouf' })
  expect(magasin.get('reglages')).toEqual(TOUT)
  expect(await aspect()).toMatchObject({ compagnon: 'bidouf', temperament: 'rieur' })
  // Général change : le caractère suit, le compagnon reste.
  await ui.press({ key: 'ou-general' })
  await ui.press({ key: 'temperament-calme' })
  await ui.press({ key: 'compagnon-guerrier' })
  expect(magasin.get('reglages')).toMatchObject({ compagnon: 'guerrier', temperament: 'calme' })
  expect(await aspect()).toMatchObject({ compagnon: 'bidouf', temperament: 'calme' })
  // « Comme Général » le remet à la base, et rien d'autre ne reste.
  await ui.press({ key: 'ou-discussion' })
  await ui.press({ key: 'temperament-violent' })
  await ui.press({ key: 'compagnon-suivre' })
  expect(magasin.get(ICI)).toEqual({ temperament: 'violent' })
  expect(await aspect()).toMatchObject({ compagnon: 'guerrier', temperament: 'violent' })
  await ui.press({ key: 'temperament-suivre' })
  expect(magasin.has(ICI)).toBe(false)
  await ui.unmount()
  await barre.unmount()
})

test('une autre discussion ne voit rien de ce qui est réglé ici', async ($, on) => {
  const magasin = new Map<string, unknown>([['reglages', { ...TOUT }], [ICI, { compagnon: 'bidouf', bot: false }], ['choix:a', 'corail']])
  const poses = discussion(on, 'b', magasin)
  await $.session.start(depart('/home/lea/recettes'))
  const barre = await $.ui.mount(FLOTTE)
  const aspects = (await barre.findAll({ type: 'Client' })).map(c => (c.props as { props: { aspect?: Aspect } }).props.aspect).filter(a => a !== undefined)
  expect(aspects[0]).toMatchObject({ compagnon: 'claude', temperament: 'rieur' })
  expect(poses.includes('corail')).toBe(false)
  await barre.unmount()
})

test('décor, tenue et jauges se règlent ici aussi, et tout se remet d’un bouton', async ($, on) => {
  const magasin = new Map<string, unknown>([['reglages', { ...TOUT, langue: 'fr' }], ['themes', { defaut: 'lagon', projets: {} }]])
  const poses = discussion(on, 'a', magasin)
  await $.session.start(depart('C:\\Projets'))
  const ui = await $.ui.mount(OUVERT)
  const textes = async () => (await ui.findAll({ type: 'Text' })).map(x => x.text)
  await ui.press({ key: 'onglet-themes' })
  await ui.press({ key: 'ou-discussion' })
  await ui.press({ key: 'ambiance-corail' })
  await ui.press({ key: 'flou-fort' })
  await ui.press({ key: 'onglet-tenue' })
  await ui.press({ key: 'complete-pirate' })
  await ui.press({ key: 'onglet-infos' })
  await ui.press({ key: 'info-heure' })
  await ui.press({ key: 'tailleInfos-petite' })
  await ui.press({ key: 'info-forme-session' })
  expect(magasin.get(ICI)).toMatchObject({ flou: 'fort', infos: ['session', 'semaine', 'heure'], tailleInfos: 'petite', formes: { session: 'anneau' } })
  expect(Object.keys((magasin.get(ICI) as { tenue: object }).tenue).length > 0).toBe(true)
  expect(magasin.get('reglages')).toEqual({ ...TOUT, langue: 'fr' })
  expect(magasin.get('themes')).toMatchObject({ defaut: 'lagon' })
  expect((magasin.get('tableau') as { taille?: string } | undefined)?.taille === 'petite').toBe(false)
  expect(magasin.get('choix:a')).toBe('corail')
  // Changer Général ne fait pas perdre son décor à cette discussion, et le panneau le dit.
  await ui.press({ key: 'ou-general' })
  await ui.press({ key: 'onglet-themes' })
  await ui.press({ key: 'ambiance-dunes' })
  expect(magasin.get('themes')).toMatchObject({ defaut: 'dunes' })
  expect(poses.at(-1)).toBe('corail')
  expect((await textes()).some(t => t.startsWith('Cette discussion a le sien') && t.includes('Corail'))).toBe(true)
  await ui.press({ key: 'ou-discussion' })
  await ui.press({ key: 'tout-suivre' })
  expect([magasin.has(ICI), magasin.has('choix:a'), poses.at(-1)]).toEqual([false, false, 'dunes'])
  expect(await ui.find({ type: 'Button', key: 'tout-suivre' })).toBeUndefined()
  await ui.unmount()
})

test('« Revenir » défait de ce côté-là, sans toucher à l’autre', async ($, on) => {
  const magasin = new Map<string, unknown>([['reglages', { ...TOUT }]])
  discussion(on, 'a', magasin)
  await $.session.start(depart('/home/lea/recettes'))
  const ui = await $.ui.mount(OUVERT)
  await ui.press({ key: 'onglet-tenue' })
  await ui.press({ key: 'complete-viking' })
  const general = magasin.get('reglages')
  await ui.press({ key: 'ou-discussion' })
  expect(await ui.find({ type: 'Button', key: 'revenir' })).toBeUndefined()
  await ui.press({ key: 'complete-pirate' })
  await ui.press({ key: 'revenir' })
  expect([magasin.has(ICI), magasin.get('reglages')]).toEqual([false, general])
  await ui.unmount()
})

test('un bébé suit la discussion d’où il vient, avant Général', async ($, on) => {
  const magasin = new Map<string, unknown>([['reglages', { ...TOUT }], ['ici:local_mere', { compagnon: 'bidouf' }]])
  discussion(on, 'a', magasin)
  on('mcp.call', (_, e) => ({ value: { content: [{ type: 'text', text: (e as { tool?: string }).tool === 'list_sessions' ? '[]' : '{"parentSessionId":"local_mere"}' }], isError: false } }) as never)
  await $.session.start(depart('/home/lea/recettes'))
  const ui = await $.ui.mount(FLOTTE)
  const props = (await ui.find({ type: 'Client', key: 'mascotte' }))?.props.props as { bebe: boolean; aspect: Aspect }
  expect([props.bebe, props.aspect.compagnon, props.aspect.temperament]).toEqual([true, 'bidouf', 'rieur'])
  await ui.unmount()
})
