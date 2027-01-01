import { expect, test } from 'claude-code/testing'

import { donneesDe, lireDocument, lireTelephone, type Part, rassembler } from '../hooks/telephone'
import { depart, discussion, FLOTTE, heure, JEU, MIDI } from './aide'

const MINUTE = 60_000
const part = (plus: Partial<Part>): Part => ({ etat: 'repos', depuis: 0, fini: 0, dureeMs: 0, petits: [], vu: MIDI, ...plus })

test('toutes les discussions n’en font qu’une pour le téléphone', () => {
  const calme = part({ fini: MIDI - 9 * MINUTE, dureeMs: 4 * MINUTE })
  const travail = part({ etat: 'travail', depuis: MIDI - 20 * MINUTE, petits: [{ etat: 'travail', couleur: '#4f8fe8' }] })
  const question = part({ etat: 'attente', depuis: MIDI - 2 * MINUTE })
  expect(rassembler([calme], MIDI)).toEqual({ etat: 'repos', depuis: 0, fini: calme.fini, dureeMs: calme.dureeMs, petits: [] })
  expect(rassembler([calme, travail], MIDI)).toMatchObject({ etat: 'travail', depuis: travail.depuis, fini: 0 })
  expect(rassembler([travail, question], MIDI)).toMatchObject({ etat: 'attente', depuis: question.depuis })
  // Une vieille question ne cache pas le travail des autres, mais reste là s'il ne se passe rien d'autre.
  const vieille = { ...question, depuis: MIDI - 90 * MINUTE }
  expect(rassembler([travail, vieille], MIDI).etat).toBe('travail')
  expect(rassembler([vieille], MIDI).etat).toBe('attente')
  // Une fenêtre fermée en plein travail finit par ne plus compter ; une réponse éclair ne compte pas.
  expect(rassembler([{ ...travail, vu: MIDI - 13 * MINUTE }], MIDI)).toMatchObject({ etat: 'repos', petits: [] })
  expect(rassembler([{ ...travail, depuis: MIDI - 5000 }], MIDI).etat).toBe('repos')
})

test('le fichier envoyé ne dit ni nom ni message', () => {
  const lu = JSON.parse(donneesDe(rassembler([part({ etat: 'travail', depuis: MIDI - MINUTE })], MIDI), '#d97757', 95 * MINUTE, MIDI)) as Record<string, unknown>
  expect(lu).toEqual({ at: '2027-01-01T10:00:00Z', etat: 'travail', depuis: '2027-01-01T09:59:00Z', fini: '', dureeMin: 0, jour: '2027-01-01', jourMin: 95, couleur: '#d97757', petits: [] })
  expect(lireDocument(['{"notice":"x","version":"12-3"}', '<untrusted-document-ab12>{"at":"x"}\n</untrusted-document-ab12>', 'IMPORTANT'])).toEqual({ version: '12-3', contenu: '{"at":"x"}' })
  expect(lireDocument(['rien'])).toBe(null)
  expect(lireTelephone('abîmé')).toMatchObject({ slug: '', estAllume: false, parts: {} })
  expect(lireTelephone({ estAllume: true }).estAllume).toBe(false)
})

test('rien ne part sans la commande ; ensuite, un envoi quand ça commence, un quand c’est fini', async ($, on) => {
  const magasin = new Map<string, unknown>()
  const tics: (() => void)[] = []
  discussion(on, 'a', magasin, [], undefined, ms => new Promise(f => { if (ms === 20_000) tics.push(f) }))
  on('session.state', (_, e) => ({ status: e.status }))
  const appels: { outil: string; args: Record<string, unknown> }[] = []
  let enLigne = '{"at":""}'
  let panne = false
  on('mcp.call', (_, e) => {
    const { tool, args } = e as unknown as { tool: string; args: Record<string, unknown> }

    if (!/^(read_file|edit_version|get_artifact)$/.test(tool)) {
      return { value: { content: [{ type: 'text', text: tool === 'list_sessions' ? '[]' : '{}' }], isError: false } } as never
    }
    appels.push({ outil: tool, args })

    if (tool === 'edit_version' && !panne) {
      enLigne = (args.edits as { new_text: string }[])[0]?.new_text ?? ''
    }
    const text = tool === 'get_artifact' ? '{"slug":"widget-1"}' : tool === 'read_file' ? `{"version":"v1"}\n<untrusted-document-0a>${enLigne}\n</untrusted-document-0a>` : panne ? 'conflict' : '{}'

    return { value: { content: [{ type: 'text', text }], isError: tool === 'edit_version' && panne } } as never
  })
  const etat = (status: string) => $.session.state({ status } as never)
  const attendre = async (ms: number) => {
    heure.ms += ms
    tics.splice(0).forEach(f => f())
    await souffler()
  }
  /** Regarder l'écran laisse au mod le temps de travailler, et à la minuterie de se remonter. */
  const souffler = async () => {
    for (let i = 0; i < 300 && tics.length === 0; i++) await ui.find({ type: 'Client', key: 'compteur' })
    for (let i = 0; i < 12; i++) await ui.find({ type: 'Client', key: 'compteur' })
  }
  const envois = () => appels.filter(a => a.outil === 'edit_version').length
  await $.session.start(depart(JEU))
  const ui = await $.ui.mount(FLOTTE)
  try {
    await souffler()
    await etat('busy')
    await attendre(60_000)
    expect(appels).toEqual([])
    const dit = async (args: string) => ((await $.command.run({ command: 'telephone', args } as never)) as { text: string }).text
    expect(await dit('')).toContain('pas branché')
    expect(await dit('https://claude.ai/artifact/abc')).toContain('Branché')
    expect(magasin.get('telephone')).toMatchObject({ slug: 'widget-1', estAllume: true })
    await attendre(20_000)
    expect(envois()).toBe(1)
    expect(JSON.parse(enLigne)).toMatchObject({ etat: 'travail', depuis: '2027-01-01T10:00:00Z' })
    expect(appels.at(-1)?.args).toMatchObject({ slug: 'widget-1', base_version: 'v1', path: 'data.json' })
    expect(enLigne).not.toContain('Menage')
    // Rien de neuf : rien ne part. Fini : ça attend son tour, puis ça part.
    await attendre(20_000)
    await etat('idle')
    await attendre(20_000)
    expect(envois()).toBe(1)
    await attendre(5 * MINUTE)
    expect(envois()).toBe(2)
    expect(JSON.parse(enLigne)).toMatchObject({ etat: 'repos', depuis: '', dureeMin: 2 })
    expect(await dit('')).toContain('Dernier envoi')
    // Un envoi raté se voit, et laisse la place aux autres.
    panne = true
    await etat('busy')
    await attendre(6 * MINUTE)
    expect(envois()).toBe(3)
    expect(await dit('')).toContain('conflict')
    await attendre(20_000)
    expect(envois()).toBe(3)
    expect(await dit('non')).toContain('plus rien')
    await attendre(60 * MINUTE)
    expect(envois()).toBe(3)
  } finally {
    heure.ms = MIDI
    await ui.unmount()
  }
})
