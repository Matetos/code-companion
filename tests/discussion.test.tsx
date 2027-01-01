import { expect, test } from 'claude-code/testing'

import { AMBIANCES } from '../hooks/ambiances'
import { jauges } from '../hooks/limites'
import { dureeLecture, VOL_MS } from '../hooks/marche'
import { depart, discussion, fiche, FLOTTE, JEU, ordinateur, ouvertes, PANE } from './aide'

const ligne = (sessionId: string, title: string, state: string, plus: Record<string, unknown> = {}) => ({ sessionId, title, state, live: true, isArchived: false, nestedUnder: 'local_moi', startedBy: 'local_moi', ...plus })

test('le clic droit cite le texte choisi', async ($, on) => {
  const ecrits: string[] = []
  on('prompt.fill', (_, e) => {
    ecrits.push(e.text)

    return { isFilled: true, text: e.text, cursor: e.text.length }
  })
  const ui = await $.ui.mount({
    plugin: 'code-companion',
    surface: 'desktop',
    component: 'ContextMenu',
    props: { selection: { text: 'un\ndeux' } },
  })
  await ui.press({ key: 'expliquer' })
  expect(ecrits).toEqual(['> un\n> deux\n\nExplique-moi ça simplement.'])
  await ui.unmount()
})

test('le fond animé est accepté par le moteur', async $ => {
  for (const [scene, a] of Object.entries(AMBIANCES)) {
    if (a.scene === undefined) continue
    const ui = await $.ui.mount({
      plugin: 'code-companion',
      surface: 'desktop',
      component: 'Backdrop',
      props: { plugin: 'code-companion', scene, glass: false },
    })
    expect(await ui.find({ type: 'Svg' })).toBeDefined()
    await ui.unmount()
  }
})

test("chaque discussion prend l'ambiance de son projet", async ($, on) => {
  const poses = discussion(on, 'a', new Map())
  await $.session.start(depart(JEU))
  expect(poses).toEqual(['arcade'])
})

test('un thème gardé sous son ancien nom reste le bon', async ($, on) => {
  const poses = discussion(on, 'a', new Map([['choix:a', 'ancien']]))
  await $.session.start(depart('C:\\Projets'))
  expect(poses).toEqual(['arcade'])
})

test('une discussion sans projet est en bordeaux', async ($, on) => {
  const poses = discussion(on, 'a', new Map())
  await $.session.start(depart('C:\\Projets'))
  expect(poses).toEqual(['bordeaux'])
})

test('un choix à la main tient, puis on revient au projet', async ($, on) => {
  const magasin = new Map<string, unknown>([['choix:a', 'corail'], ['seance:a', 'ambre']])
  const poses = discussion(on, 'a', magasin)
  await $.session.start(depart(JEU))
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  await ui.press({ key: 'ambiance-lagon' })
  await ui.press({ key: 'ambiance-auto' })
  await ui.unmount()
  expect(poses).toEqual(['corail', 'lagon', 'arcade'])
  expect(magasin.has('choix:a')).toBe(false)
})

test('le bot va lire la bulle, puis se met au travail', async ($, on) => {
  const attentes: { ms: number; fin: () => void }[] = []
  discussion(on, 'a', new Map(), [], ms => new Promise(fin => attentes.push({ ms, fin })))
  const recus: number[] = []
  on('session.state', (_, e) => ({ status: e.status }))
  on('prompt.submit', (_, e) => {
    recus.push(e.context?.length ?? 0)

    return { text: e.text }
  })
  await $.session.start(depart(JEU))
  const ui = await $.ui.mount(FLOTTE)
  const props = async () => (await ui.find({ type: 'Client', key: 'mascotte' }))?.props.props as Record<string, unknown>
  /** Fait sonner l'attente voulue, puis patiente jusqu'à l'effet. */
  const sonner = async (ms: number, attendu: Record<string, unknown>) => {
    for (let i = 0; i < 500 && !attentes.some(a => a.ms === ms); i++) await Promise.resolve()
    attentes.splice(attentes.findIndex(a => a.ms === ms), 1)[0]?.fin()

    for (let i = 0; i < 300; i++) {
      const vus = await props()
      if (Object.entries(attendu).every(([k, v]) => vus[k] === v)) break
    }
    expect(await props()).toMatchObject(attendu)
  }
  await $.session.state({ status: 'busy' })
  expect((await props()).humeur).toBe('travail')
  // Un message envoyé alors qu'il travaille déjà.
  await $.prompt.submit({ text: 'suite', origin: { kind: 'composer' }, wait: false } as never)
  expect(recus).toEqual([1])
  expect(await props()).toMatchObject({ humeur: 'recu', estParti: false })
  const ligne = await $.ui.mount({
    plugin: 'code-companion',
    surface: 'desktop',
    component: 'UserMessage',
    requestId: 'm1',
    props: { text: 'suite', origin: { kind: 'composer' }, isExpanded: true },
  } as never)
  await sonner(0, { humeur: 'recu' })
  await sonner(900, { estParti: true })
  expect(await ligne.find({ type: 'Client', key: 'lecteur' })).toBeDefined()
  await ui.resize({ columns: 82, rows: 14, in: 'mascotte' })
  await ui.advance(1500)
  // Parti, il ne parle plus ; le message reste lisible sous lui.
  expect(await ui.find({ type: 'Text', in: 'mascotte' })).toBeUndefined()
  expect(await ligne.find({ type: 'Text', text: 'suite' })).toBeDefined()
  await sonner(VOL_MS * 0.7 + dureeLecture('suite'), { humeur: 'travail', estParti: false })
  expect(await ligne.find({ type: 'Client', key: 'lecteur' })).toBeUndefined()
  await ui.advance(1500)
  // De retour, il donne son avis sur le message, puis travaille en silence.
  expect(((await props()).avis as { n: number }).n).toBe(1)
  const dit = async () => (await ui.find({ type: 'Text', in: 'mascotte' }))?.text.replace(/\n/g, ' ')
  expect(await dit()).toBe(((await props()).avis as { texte: string }).texte)
  await ui.advance(6500)
  expect(await dit()).toBe(undefined)
  await $.session.state({ status: 'waiting', waitingFor: 'input needed' })
  expect((await props()).humeur).toBe('attente')
  await ligne.unmount()
  await ui.unmount()
})

test('une bulle affichée avant que le message soit noté est lue quand même', async ($, on) => {
  const attentes: { ms: number; fin: () => void }[] = []
  discussion(on, 'a', new Map(), [], ms => new Promise(fin => attentes.push({ ms, fin })))
  on('prompt.submit', (_, e) => ({ text: e.text }))
  await $.session.start(depart(JEU))
  const ligne = await $.ui.mount({
    plugin: 'code-companion',
    surface: 'desktop',
    component: 'UserMessage',
    requestId: 'tot',
    props: { text: 'deux  mots', origin: { kind: 'composer' }, isExpanded: true },
  } as never)
  await $.prompt.submit({ text: 'deux mots ', origin: { kind: 'composer' }, wait: false } as never)
  let lecteur
  for (let i = 0; i < 300 && lecteur === undefined; i++) {
    for (const a of attentes.filter(x => x.ms === 0 || x.ms === 900)) a.fin()
    lecteur = await ligne.find({ type: 'Client', key: 'lecteur' })
  }
  expect(lecteur).toBeDefined()
  expect(await ligne.find({ type: 'Client', key: 'murmure' })).toBeDefined()
  await ligne.unmount()
})

test('un petit lit son message sans rien marmonner', async ($, on) => {
  const attentes: { ms: number; fin: () => void }[] = []
  discussion(on, 'a', new Map(), [], ms => new Promise(fin => attentes.push({ ms, fin })))
  on('mcp.call', (_, e) => ({ value: { content: [{ type: 'text', text: (e as { tool?: string }).tool === 'list_sessions' ? '[]' : '{"parentSessionId":"local_mere"}' }], isError: false } }) as never)
  on('prompt.submit', (_, e) => ({ text: e.text }))
  await $.session.start(depart(JEU))
  const ligne = await $.ui.mount({
    plugin: 'code-companion',
    surface: 'desktop',
    component: 'UserMessage',
    requestId: 'tot',
    props: { text: 'deux  mots', origin: { kind: 'composer' }, isExpanded: true },
  } as never)
  await $.prompt.submit({ text: 'deux mots ', origin: { kind: 'composer' }, wait: false } as never)
  let lecteur
  for (let i = 0; i < 300 && lecteur === undefined; i++) {
    for (const a of attentes.filter(x => x.ms === 0 || x.ms === 900)) a.fin()
    lecteur = await ligne.find({ type: 'Client', key: 'lecteur' })
  }
  expect(lecteur).toBeDefined()
  expect(await ligne.find({ type: 'Client', key: 'murmure' })).toBe(undefined)
  await ligne.unmount()
})

test('deux petites jauges, et un clic ouvre le détail', async ($, on) => {
  const limites = { quand: 5, liste: [{ kind: 'five_hour', percentUsed: 50, resetsAt: '2027-01-01T12:00:00Z' }] }
  ouvertes.length = 0
  discussion(on, 'a', new Map<string, unknown>([['limites', limites]]), [fiche('b', 'Brouillon', 'C:\\x', 'busy', Date.parse('2027-01-01T10:00:00Z'))])
  await $.session.start(depart(JEU))
  expect(ouvertes).toEqual([])
  const ui = await $.ui.mount(FLOTTE)
  const vu = async () => (await ui.findAll({ type: 'Text', in: 'compteur' })).map(x => x.text).join('|')
  expect(await vu()).toBe('50%|–')
  // Le dernier dessiné passe devant : c'est le bot.
  expect((await ui.findAll({ type: 'Client' })).map(c => c.key)).toEqual(['compteur', 'mascotte', 'petits'])
  await ui.resize({ columns: 34, rows: 14, in: 'compteur' })
  const clic = async (x: number) => {
    await ui.pointer({ type: 'down', x, y: 12, button: 'left', in: 'compteur' })
    await ui.advance(900)
  }
  await clic(27)
  expect(await vu()).toMatch(/^50%\|–\|Session\|50 %\|Reset dans 2 h 00\|à \d\d:\d\d\|À ce rythme, 83 % au reset$/)
  await clic(32)
  expect(await vu()).toBe('50%|–|Semaine|–|Reset inconnu')
  await clic(5)
  expect(await vu()).toBe('50%|–')
  await ui.unmount()
})

test('/lire passe par la voix de Windows', async ($, on) => {
  discussion(on, 'a', new Map())
  const lus: (string | undefined)[] = []
  on('session.messages', () => ({ value: [{ role: 'assistant', text: '**Voilà**, terminé' }] }) as never)
  on('process.spawn', async function* (_, e) {
    lus.push(e.input)
    yield* []

    return { value: { code: 0, signal: null } } as never
  })
  await $.session.start(depart(JEU))
  await $.command.run({ command: 'lire', args: '' } as never)
  for (let i = 0; i < 200 && lus.length === 0; i++) await Promise.resolve()
  expect(lus).toEqual(['Voilà , terminé'])
})

test('/lire passe par la voix de l’app ailleurs que sous Windows, et se coupe', async ($, on) => {
  ordinateur.os = undefined
  discussion(on, 'a', new Map())
  const lus: string[] = []
  on('session.messages', () => ({ value: [{ role: 'assistant', text: '**Voilà**, terminé' }] }) as never)
  on('audio.speak', async (_, e) => {
    lus.push(e.text)
    await new Promise(() => {})

    return { value: {} } as never
  })
  await $.session.start(depart('/home/lea/essai'))
  const taper = () => $.command.run({ command: 'lire', args: '' } as never) as Promise<{ text?: string }>
  await taper()
  for (let i = 0; i < 200 && lus.length === 0; i++) await Promise.resolve()
  expect(lus).toEqual(['Voilà , terminé'])
  expect((await taper()).text).toBe('Lecture arrêtée.')
  ordinateur.os = 'Windows_NT'
})

test("les limites s'affichent, et profitent aux autres discussions", async ($, on) => {
  const magasin = new Map<string, unknown>([
    ['limites', { quand: 5, liste: [{ kind: 'five_hour', percentUsed: 42, resetsAt: '2027-01-01T12:00:00Z' }] }],
  ])
  discussion(on, 'a', magasin)
  on('session.measure', (_, e) => ({ changed: e.changed }))
  await $.session.start(depart(JEU))
  const ui = await $.ui.mount(FLOTTE)
  expect(await ui.find({ type: 'Text', in: 'compteur', text: /42%/ })).toBeDefined()
  await $.session.measure({
    context: { tokens: 1, window: 2, percent: 50 },
    rateLimits: [{ kind: 'five_hour', percentUsed: 61 }, { kind: 'seven_day', percentUsed: 12 }],
    changed: ['rateLimits'],
  } as never)
  expect(await ui.find({ type: 'Text', in: 'compteur', text: /61%/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', in: 'compteur', text: /12%/ })).toBeDefined()
  expect(JSON.stringify(magasin.get('limites'))).toContain('"percentUsed":61')
  await ui.unmount()
})

test('un thème pour un projet, et un pour tout le reste', async ($, on) => {
  const magasin = new Map<string, unknown>()
  const poses = discussion(on, 'a', magasin)
  await $.session.start(depart('/home/lea/recettes'))
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  await ui.press({ key: 'pour-tous' })
  await ui.press({ key: 'ambiance-aurore' })
  await ui.press({ key: 'pour-projet' })
  await ui.press({ key: 'ambiance-dunes' })
  expect(magasin.get('themes')).toEqual({ defaut: 'aurore', projets: { 'd:recettes': 'dunes' } })
  await ui.press({ key: 'ambiance-auto' })
  await ui.unmount()
  expect(poses).toEqual(['bordeaux', 'aurore', 'dunes', 'aurore'])
})
