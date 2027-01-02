// Le tableau de bord, suite : les réglages, les objectifs, le minuteur et la page « Bilan », comme on les touche dans l'app.
import { expect, test } from 'claude-code/testing'

import type { Jour, Minuteur } from '../types'
import { INFOS, INFOS_DE_BASE, TABLEAUX } from '../hooks/infos'
import { ANNONCES } from '../hooks/minuteur'
import { COTES } from '../hooks/rangement'
import { avecInfos, depart, discussion, etendre, FLOTTE, langue, lus, PANE } from './aide'

const MINUTE = 60_000

test('les réglages : tableau tout prêt, ordre, forme, taille, et l’aperçu', async ($, on) => {
  const magasin = avecInfos(['session', 'semaine'])
  discussion(on, 'a', magasin)
  await $.session.start(depart('/home/lea/recettes'))
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  const infos = () => (magasin.get('reglages') as { infos: string[] }).infos
  await ui.press({ key: 'onglet-infos' })
  expect((await lus(ui, 'apercu')).filter(t => t !== '–')).toEqual(['50%'])
  await ui.press({ key: 'info-heure' })
  expect(infos()).toEqual(['session', 'semaine', 'heure'])
  await ui.press({ key: 'info-avant-heure' })
  await ui.press({ key: 'info-avant-heure' })
  expect(infos()).toEqual(['heure', 'session', 'semaine'])
  // Déjà la première : plus rien à avancer.
  expect(await ui.find({ type: 'Button', key: 'info-avant-heure' })).toBeUndefined()
  await ui.press({ key: 'info-apres-heure' })
  await ui.press({ key: 'info-semaine' })
  expect(infos()).toEqual(['session', 'heure'])
  await ui.press({ key: 'info-forme-session' })
  await ui.press({ key: 'tailleInfos-petite' })
  await ui.press({ key: 'rythme-long' })
  expect(magasin.get('tableau')).toMatchObject({ taille: 'petite', formes: { session: 'anneau' }, rythme: 'long' })
  expect((await ui.find({ type: 'Client', key: 'apercu' }))?.props.props).toMatchObject({ taille: 'petite', mesures: [{ cle: 'session', forme: 'anneau' }, { cle: 'heure' }], estApercu: true })
  await ui.press({ key: 'tableau-chantier' })
  expect(infos()).toEqual([...(TABLEAUX.chantier?.infos ?? [])])
  await ui.unmount()
})

test('les objectifs s’écrivent dans les réglages et se cochent au bord droit', async ($, on) => {
  const magasin = avecInfos(['objectifs'])
  discussion(on, 'a', magasin)
  await $.session.start(depart('/home/lea/recettes'))
  const panneau = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  await panneau.press({ key: 'onglet-infos' })
  for (const text of ['  Ranger   le bureau ', '', 'Finir la page']) await panneau.input({ key: 'objectif', text })
  const objectifs = () => (magasin.get('tableau') as { objectifs: { liste: unknown[] } }).objectifs.liste
  expect(objectifs()).toEqual([{ texte: 'Ranger le bureau', estFait: false }, { texte: 'Finir la page', estFait: false }])
  await panneau.unmount()

  const ui = await $.ui.mount(FLOTTE)
  const { width: l, height: h } = (await ui.find({ type: 'Client', key: 'compteur' }))?.props as { width: number; height: number }
  await etendre(ui, l, h)
  await ui.pointer({ type: 'down', x: l - 2, y: h - 1, button: 'left', in: 'compteur' })
  await ui.advance(900)
  expect(await lus(ui)).toEqual(['0/2', 'Ma liste du jour', '0/2', '☐ Ranger le bureau', '☐ Finir la page'])
  // Les deux lignes sont juste au-dessus de la place des infos.
  const place = COTES.normale.h / COTES.normale.pile
  await ui.pointer({ type: 'down', x: l - 12, y: h - place - 2.4, button: 'left', in: 'compteur', fine: { x: l - 12, y: h - place - 2.4 } } as never)
  await ui.advance(900)
  expect(await lus(ui)).toEqual(['1/2', 'Ma liste du jour', '1/2', '☑ Ranger le bureau', '☐ Finir la page'])
  await ui.pointer({ type: 'down', x: l - 12, y: h - place - 1, button: 'left', in: 'compteur', fine: { x: l - 12, y: h - place - 1 } } as never)
  // Tout est coché : il le dit.
  expect(ANNONCES.bravo as readonly string[]).toContain(((await ui.find({ type: 'Client', key: 'mascotte' }))?.props.props as { avis: { texte: string } }).avis.texte)
  await ui.unmount()
})

test('le minuteur se lance d’un clic, sonne une fois, et compte un tour, même si personne ne parle', async ($, on) => {
  const attentes: { ms: number; fin: () => void }[] = []
  const magasin = avecInfos(['minuteur'])
  magasin.set('reglages', { infos: ['minuteur'], parole: 'muet' })
  discussion(on, 'a', magasin, [], ms => new Promise(fin => attentes.push({ ms, fin })))
  const prevenu: string[] = []
  const affiches: string[] = []
  on('ui.toast', (_, e) => {
    affiches.push(JSON.stringify(e))

    return { value: undefined } as never
  })
  on('ui.notify', (_, e) => {
    prevenu.push((e as { message?: string; text?: string }).message ?? (e as { text?: string }).text ?? '')

    return { value: undefined } as never
  })
  await $.session.start(depart('/home/lea/recettes'))
  const ui = await $.ui.mount(FLOTTE)
  await ui.post({ tableau: { minuteur: 'marche' } }, { in: 'compteur' })
  const minuteur = () => (magasin.get('tableau') as { minuteur: Minuteur }).minuteur
  expect(minuteur()).toMatchObject({ phase: 'travail', dureeMs: 25 * MINUTE })
  const reveil = attentes.find(a => a.ms === 25 * MINUTE)
  expect(reveil).toBeDefined()
  // L'heure du théâtre est arrêtée : on ramène la fin à maintenant.
  magasin.set('tableau', { ...(magasin.get('tableau') as object), minuteur: { ...minuteur(), fin: Date.parse('2027-01-01T10:00:00Z') } })
  reveil?.fin()
  for (let i = 0; i < 400 && minuteur().phase !== 'pause'; i++) await Promise.resolve()
  expect(minuteur()).toMatchObject({ phase: 'pause', sonneries: 1 })
  for (let i = 0; i < 400 && prevenu.length === 0; i++) await Promise.resolve()
  expect([prevenu.length, affiches.length]).toEqual([1, 1])
  for (let i = 0; i < 400 && magasin.get('bilan') === undefined; i++) await Promise.resolve()
  expect(Object.values((magasin.get('bilan') as { jours: Record<string, Jour> }).jours)[0]).toMatchObject({ tours: 1 })
  await ui.unmount()
})

test('une journée de travail se retrouve dans le bilan, et s’efface en deux clics', async ($, on) => {
  const magasin = avecInfos(['messages', 'outils', 'fichiers', 'reponse', 'jetons', 'contexte'])
  discussion(on, 'a', magasin)
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('session.state', (_, e) => ({ status: e.status }))
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('turn.complete', () => ({ text: '' }))
  on('tool.call', () => ({ result: { type: 'create', content: 'un\ndeux\n', structuredPatch: [] }, text: 'ok' }) as never)
  await $.session.start(depart('/home/lea/recettes'))
  await $.prompt.submit({ text: 'bonjour', origin: { kind: 'composer' }, wait: false } as never)
  await $.session.measure({ context: { tokens: 50_000, window: 200_000, percent: 25 }, rateLimits: [], changed: ['context'] } as never)
  await $.tool.call({ tool: 'Write', tool_use_id: 't1', file_path: '/home/lea/recettes/tarte.md', content: 'un\ndeux\n' } as never)
  await $.turn.complete({ answer: '', turnId: 'r1', reason: 'answer', isAborted: false, durationMs: 65_000, usage: { input_tokens: 100, output_tokens: 2400, cache_read_input_tokens: 40_000, cache_creation_input_tokens: 0 } } as never)
  const ui = await $.ui.mount(FLOTTE)
  const mesures = ((await ui.find({ type: 'Client', key: 'compteur' }))?.props.props as { mesures: { cle: string; valeur: string }[] }).mesures
  expect(mesures.map(m => m.valeur)).toEqual(['1', '1', '1', '1:05', '2,4 k', '25 %'])
  await ui.unmount()

  const panneau = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  await panneau.press({ key: 'onglet-bilan' })
  const textes = async () => (await panneau.findAll({ type: 'Text' })).map(x => x.text)
  const vus = await textes()
  for (const t of ['Aujourd’hui', 'messages de toi', 'fichiers modifiés', '2,4 k', 'À noter', 'Sa plus longue réponse\u00a0: 1 min 05.']) expect(vus).toContain(t)
  expect(JSON.stringify(magasin.get('bilan'))).not.toContain('tarte')
  await panneau.press({ key: 'bilan-effacer' })
  expect(magasin.has('bilan')).toBe(true)
  await panneau.press({ key: 'bilan-garder' })
  await panneau.press({ key: 'bilan-effacer' })
  await panneau.press({ key: 'bilan-effacer' })
  expect(magasin.has('bilan')).toBe(false)
  expect(await textes()).toContain('Rien encore. La journée est toute neuve.')
  await panneau.unmount()
})

test('en anglais, tout le tableau parle anglais', async ($, on) => {
  langue.code = 'en_US.UTF-8'
  discussion(on, 'a', avecInfos(['session', 'serie', 'minuteur']))
  await $.session.start(depart('/home/lea/recettes'))
  const panneau = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  for (const page of ['infos', 'bilan']) {
    await panneau.press({ key: `onglet-${page}` })
    const restes = [...(await panneau.findAll({ type: 'Text' })), ...(await panneau.findAll({ type: 'Button' }))].map(x => x.text).filter(t => /[À-ÿ]|(?:^| )(?:de|le|la|les|une?) /.test(t))
    // Les onglets des autres pages ne sont pas d'ici.
    expect(restes.filter(t => t !== 'Thèmes')).toEqual([])
  }
  await panneau.unmount()
  langue.code = 'fr_FR.UTF-8'
})

test('une seule minuterie, et rien n’est relu pour une info éteinte', async ($, on) => {
  const pas: { ms: number; fin: () => void }[] = []
  const relus: string[] = []
  class Magasin extends Map<string, unknown> {
    override get(cle: string) {
      relus.push(cle)

      return super.get(cle)
    }
  }
  const magasin = new Magasin(avecInfos(INFOS_DE_BASE))
  const demandes: string[] = []
  on('agent.list', () => {
    demandes.push('assistants')

    return { value: [] }
  })
  on('session.cwd', () => ({ value: '/r' }))
  on('vcs.detect', () => {
    demandes.push('git')

    return null
  })
  on('session.messages', () => {
    demandes.push('messages')

    return { value: [] }
  })
  discussion(on, 'a', magasin, [], undefined, ms => new Promise(fin => pas.push({ ms, fin })))
  await $.session.start(depart('/home/lea/recettes'))
  const commune = () => pas.findIndex(p => p.ms === 20_000)
  const ui = await $.ui.mount(FLOTTE)
  /** Laisse la minuterie finir ce qu'elle fait, et se remonter : regarder l'écran donne au mod le temps de travailler. */
  const souffler = async () => {
    for (let i = 0; i < 300 && commune() < 0; i++) await ui.find({ type: 'Client', key: 'compteur' })
    for (let i = 0; i < 12; i++) await ui.find({ type: 'Client', key: 'compteur' })
  }
  await souffler()
  // Celle des petits et la commune : le tableau n'en ajoute pas.
  expect(pas.map(p => p.ms).sort((a, b) => a - b)).toEqual([4000, 20_000])

  /** Fait passer la minuterie commune, et dit ce que le tableau a relu. */
  const passer = async (fois: number) => {
    relus.length = 0
    demandes.length = 0

    for (let i = 0; i < fois; i++) {
      expect(commune()).toBeGreaterThan(-1)
      pas.splice(commune(), 1)[0]?.fin()
      await souffler()
    }

    return [relus.filter(c => c === 'tableau').length, relus.filter(c => c === 'bilan').length, relus.filter(c => c === 'records').length, demandes.length]
  }
  expect(demandes).toEqual([])
  expect(await passer(15)).toEqual([0, 0, 0, 0])
  // Tout est allumé, depuis une autre discussion : une lecture de chaque, puis seulement ce qui change ailleurs.
  magasin.set('reglages', { infos: Object.keys(INFOS) })
  expect(await passer(1)).toEqual([1, 1, 1, 3])
  expect(await passer(15)).toEqual([15, 5, 1, 0])
  await ui.unmount()
})
