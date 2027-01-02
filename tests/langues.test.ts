import { expect, test, type TestBody } from 'claude-code/testing'

import { COSMETIQUES } from '../hooks/cosmetiques'
import { JEUX, VERDICTS } from '../hooks/jeux'
import { deLocale, langueDe, remplir, traducteur, traduire } from '../hooks/langues'
import { DIRES } from '../hooks/dires'
import { EN } from '../hooks/langues/en'
import { casesDe, NOMS_PAGES, PAGES } from '../hooks/menu'
import { AVIS, avisSur, detailDe, enLignes, GESTES, muet, MURMURES, parler, PHRASES, PHRASES_EFFORT, PHRASES_PROJET, type Sujet } from '../hooks/paroles'
import { reagirA, REACTIONS } from '../hooks/reactions'
import { TEMPERAMENTS } from '../hooks/temperaments'
import { bruits, depart, discussion, FLOTTE, langue, LIBRE, PANE } from './aide'

const trousDe = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort()

/** Tout ce qui peut se dire dans sa bulle. */
const DITES = [PHRASES, PHRASES_PROJET, PHRASES_EFFORT, GESTES, AVIS, ...Object.values(DIRES).flatMap(t => [t.phrases, t.reactions, t.avis])]
  .flatMap(liste => Object.values(liste as Record<string, readonly string[]>).flat())
  .concat(Object.values(REACTIONS).flatMap(r => [...r.phrases]))

test('chaque traduction a les mêmes trous que sa phrase', () => {
  expect(Object.entries(EN).filter(([fr, en]) => en.trim() === '' || trousDe(fr).join() !== trousDe(en).join())).toEqual([])
  // Une apostrophe droite ou un espace avant « ? » trahissent une traduction.
  expect(Object.values(EN).filter(en => /['"\u00a0]| [?!;]/.test(en))).toEqual([])
})

test('en anglais, tout tient dans sa place', () => {
  // Les noms y sont coupés à 26 signes : voici le pire.
  const pire = 'Un projet au nom long comme'.slice(0, 26)
  const mots = { projet: pire, fichier: pire, nom: 'Session', n: 125 }
  expect(DITES.length > 600).toBe(true)
  expect(DITES.map(p => remplir(traduire('en', p), mots)).filter(p => enLignes(p, 38).replace(/\n/g, ' ') !== p)).toEqual([])
  // Ailleurs la place est comptée : jamais plus long que le plus long du français.
  const cases = NOMS_PAGES.flatMap(p => casesDe(p, { ...LIBRE, caches: 1 }).map(c => c.nom)).concat(Object.values(COSMETIQUES).flatMap(e => Object.values(e).map(c => c.nom)))
  for (const textes of [MURMURES, NOMS_PAGES.map(p => PAGES[p].nom), cases, Object.values(JEUX).map(j => j.aide), Object.values(VERDICTS).flat()])
    expect(textes.map(s => traduire('en', s)).filter(en => en.length > Math.max(...textes.map(s => s.length)))).toEqual([])
})

test('il parle la langue choisie, et se souvient de la phrase d’origine', () => {
  expect(['fr-FR', 'fr_CA.UTF-8', 'fr', 'en_US.UTF-8', 'de-DE', 'fry-NL', 'C'].map(deLocale)).toEqual(['fr', 'fr', 'fr', 'en', 'en', 'en', 'en'])
  expect([langueDe('auto', 'en'), langueDe('fr', 'en'), langueDe('en', 'fr')]).toEqual(['en', 'fr', 'en'])
  expect([traducteur('fr')('le projet {nom}', { nom: 'Recettes' }), traducteur('en')('le projet {nom}', { nom: 'Recettes' })]).toEqual(['le projet Recettes', 'the Recettes project'])
  // Il sert à chaque image : le même pour tous, jamais refait.
  expect(traducteur('en')).toBe(traducteur('en'))
  // Sans traduction, le français reste.
  expect(traduire('en', 'Une phrase inconnue.')).toBe('Une phrase inconnue.')
  expect([detailDe('Read', { file_path: '/a/b.ts' }), detailDe('Read', { file_path: '/a/b.ts' }, 'en')]).toEqual(['Je lis b.ts', 'Reading b.ts'])
  const s: Sujet = { cle: 'dodo', geste: 'pense', detail: '', avis: { n: 0, texte: '' }, projet: 'Recettes', vols: 0, effort: 'medium' }
  const [fr, en] = (['fr', 'en'] as const).map(l => parler(muet(), { ...s, langue: l }, 0, () => 0.3))
  expect(en?.texte).toBe(EN[fr?.texte ?? ''])
  expect(en?.recentes).toEqual(fr?.recentes)
  const r = reagirA('push', { projet: 'Recettes' }, [], () => 0.3, 'normal', 'en')
  expect(r.texte).toBe(remplir(EN[r.modele] ?? '', { projet: 'Recettes' }))
})

/** Les mots français qui ont une traduction différente. */
const ANGLAIS = new Set(Object.values(EN))
const enFrancais = (textes: string[]) => textes.filter(x => EN[x] !== undefined && EN[x] !== x && !ANGLAIS.has(x))
/** Une discussion ouverte sur un ordinateur en anglais. */
async function enAnglais($: Parameters<TestBody>[0], on: Parameters<TestBody>[1]) {
  langue.code = 'en_US.UTF-8'
  const magasin = new Map<string, unknown>()
  discussion(on, 'a', magasin)
  await $.session.start(depart('/home/lea/recettes'))
  langue.code = 'fr_FR.UTF-8'

  return magasin
}

test('en anglais, le panneau n’a plus un mot de français', async ($, on) => {
  await enAnglais($, on)
  const panneau = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  const lus = async () => [...(await panneau.findAll({ type: 'Text' })).map(x => x.text), ...(await panneau.findAll({ type: 'Button' })).map(x => String(x.props.label))]

  for (const cle of ['onglet-themes', 'onglet-tenue', 'onglet-infos', 'onglet-divers', 'onglet-claude', 'ou-discussion', 'temperament-calme', 'onglet-themes', 'onglet-tenue', 'onglet-infos', 'onglet-divers', 'ou-general', 'onglet-claude', 'onglet-bilan']) {
    await panneau.press({ key: cle })
    const textes = await lus()
    expect(textes.length > 5).toBe(true)
    expect(enFrancais(textes)).toEqual([])
  }
  await panneau.unmount()
})

test('en anglais, son menu n’a plus un mot de français', async ($, on) => {
  await enAnglais($, on)
  const flotte = await $.ui.mount(FLOTTE)
  await flotte.resize({ columns: 82, rows: 14, in: 'mascotte' })
  await flotte.advance(200)
  const souris = (type: 'down' | 'up', x: number, y: number, button: 'left' | 'right') => flotte.pointer({ type, x, y, button, in: 'mascotte' } as never)
  await souris('down', 8, 11, 'right')
  await souris('up', 8, 11, 'right')
  await flotte.advance(200)
  const menu = (await flotte.findAll({ type: 'Text', in: 'mascotte' })).map(x => x.text)
  expect(menu).toEqual(expect.arrayContaining(['Toys', 'Mood', 'Cookie']))
  expect(enFrancais(menu.map(x => x.replace(/^\P{L}+/u, '')))).toEqual([])
  expect(bruits).toContain('sons/clic.wav')
  await flotte.unmount()
})

test('les commandes se tapent dans la langue choisie, qui change d’un clic', async ($, on) => {
  const magasin = await enAnglais($, on)
  const panneau = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  await panneau.press({ key: 'onglet-divers' })
  const lus = async () => [...(await panneau.findAll({ type: 'Text' })).map(x => x.text), ...(await panneau.findAll({ type: 'Button' })).map(x => String(x.props.label))]
  // Une commande se tape en anglais aussi, avec le nom du thème traduit.
  const mettre = async (args: string) => ((await $.command.run({ command: 'ambiance', args } as never)) as { text?: string }).text
  expect(await mettre('rainy-city everywhere')).toBe('Rainy city theme for every chat without a theme of its own.')
  expect((magasin.get('themes') as { defaut: string }).defaut).toBe('pluie')
  expect(await mettre('zzz')).toMatch(/^No such theme\. Pick from: burgundy, midnight,/)
  await panneau.press({ key: 'langue-fr' })
  expect(await lus()).toEqual(expect.arrayContaining(['Les bruitages', 'Éteints']))
  expect(await mettre('dunes projet')).toBe('Thème Dunes pour le projet Recettes.')
  expect(await mettre('zzz')).toMatch(/^Thème inconnu\. Au choix : bordeaux, minuit,/)
  await panneau.press({ key: 'langue-en' })
  expect(await lus()).toEqual(expect.arrayContaining(['Sound effects', 'Off']))
  await panneau.unmount()
})

test('il réagit aussi à un message écrit en anglais', () => {
  // Tous les genres possibles d'un message, en essayant chaque tirage.
  const genres = (texte: string) => {
    const vus = new Set<string>()
    for (let i = 0.35; i < 1; i += 0.01) {
      const dit = avisSur(texte, [], () => i)
      for (const g of Object.keys(AVIS) as (keyof typeof AVIS)[]) if (g !== 'tous' && (AVIS[g] as readonly string[]).includes(dit)) vus.add(g)
    }
    return [...vus].sort()
  }
  const long = (s: string) => `${s} and then tell me what you changed`
  for (const s of ['The kitchen door doesn’t work', 'The build is broken', 'The save button is stuck', 'It won’t load']) expect(genres(long(s))).toEqual(['souci'])
  for (const s of ['Please add a door', 'Thanks for the door']) expect(genres(long(s))).toEqual(['poli'])
  for (const s of ['I love this', 'Nice work', 'That looks great']) expect(genres(long(s))).toEqual(['parfait'])
  for (const s of ['That is not great', 'I hate that font', 'This menu is ugly']) expect(genres(long(s))).toEqual(['nul'])
  expect(genres(long('Move the little bot to the left'))).toEqual(['bot'])
  expect(genres('Why is the sky blue in this scene?')).toEqual(['pourquoi', 'question'])
  // Des mots qui se ressemblent d'une langue à l'autre.
  for (const s of ['Limit the frame rate to sixty, by pure coincidence', 'J’ai hâte de voir la suite de ce jeu, continue', 'Mets un broker de messages dans le serveur']) expect(genres(s)).toEqual([])
  expect(genres('C’est raté, on recommence tout depuis le début')).toEqual(['nul'])
  expect(genres('La porte ne marche pas et le mur non plus')).toEqual(['souci'])
})
