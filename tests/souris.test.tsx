import { expect, test } from 'claude-code/testing'

import { colorer } from '../hooks/couleurs'
import { casesDe, grilleDe, menuDe, NOMS_PAGES, type Page } from '../hooks/menu'
import { choisir } from '../hooks/famille'
import { lancer } from '../hooks/jeu'
import { cadenceDe } from '../hooks/legerete'
import { TAILLE } from '../hooks/marche'
import { PHRASES, phrasesDe } from '../hooks/paroles'
import { lireReglages } from '../hooks/reglages'
import { bruits, depart, discussion, FLOTTE, JEU, langue, LIBRE, PANE, styles, vitres } from './aide'

const ligne = (sessionId: string, title: string, state: string, plus: Record<string, unknown> = {}) => ({ sessionId, title, state, live: true, isArchived: false, nestedUnder: 'local_moi', startedBy: 'local_moi', ...plus })

test('à la souris : on le pique, on le tient, on le lance', async ($, on) => {
  discussion(on, 'a', new Map())
  await $.session.start(depart(JEU))
  const ui = await $.ui.mount(FLOTTE)
  await ui.resize({ columns: 82, rows: 14, in: 'mascotte' })
  await ui.advance(200)
  const dit = async () => (await ui.find({ type: 'Text', in: 'mascotte' }))?.text.replace(/\n/g, ' ')
  const souris = (type: 'down' | 'move' | 'up', x: number, y: number) => ui.pointer({ type, x, y, button: 'left', in: 'mascotte' })
  expect(phrasesDe('repos', 'Grand Ménage').map(p => p.replace('{projet}', 'Grand Ménage'))).toContain(await dit())
  await souris('down', 8, 11)
  await ui.advance(200)
  // Trop tôt pour savoir : pas un mot du maintien.
  expect(phrasesDe('repos', 'Grand Ménage').map(p => p.replace('{projet}', 'Grand Ménage'))).toContain(await dit())
  await souris('up', 8, 11)
  await ui.advance(80)
  expect([...PHRASES.pique]).toContain(await dit())
  await ui.advance(2000)
  await souris('down', 8, 11)
  await ui.advance(480)
  expect([...PHRASES.tenu]).toContain(await dit())
  await souris('move', 20, 8)
  await souris('move', 34, -9)
  await ui.advance(80)
  expect([...PHRASES.plafond]).toContain(await dit())
  await souris('move', 34, 5)
  await ui.advance(40)
  await souris('up', 34, 5)
  await ui.advance(80)
  expect([...PHRASES.lance]).toContain(await dit())
  await ui.advance(16_000)
  // Rentré, il se tait.
  expect(await dit()).toBe(undefined)
  for (const b of ['pique', 'attrape', 'lance']) expect(bruits).toContain(`sons/${b}.wav`)
  await ui.unmount()
})

test('à la souris : caresse et secousse', async ($, on) => {
  const magasin = new Map<string, unknown>()
  discussion(on, 'a', magasin)
  await $.session.start(depart(JEU))
  const ui = await $.ui.mount({ ...FLOTTE, props: { ...FLOTTE.props, floatRows: 14, floatColumns: 82 } })
  await ui.resize({ columns: 82, rows: 14, in: 'mascotte' })
  await ui.advance(400)
  const dit = async () => (await ui.findAll({ type: 'Text', in: 'mascotte' })).map(x => x.text).filter(x => x !== 'Clic droit : menu').join('').replace(/\n/g, ' ')
  const souris = (type: 'down' | 'move' | 'up', x: number, y: number, button: 'left' | 'right' = 'left') =>
    ui.pointer({ type, x, y, ...(type === 'move' ? {} : { button }), in: 'mascotte' } as never)
  for (const x of [4, 8, 4, 8, 4, 8, 4]) {
    await souris('move', x, 11)
    await ui.advance(80)
  }
  expect([...PHRASES.caresse]).toContain(await dit())
  // Encore et encore : le câlin finit quand même, et il lui faut un moment avant le suivant.
  const calin = async () => {
    for (const x of [4, 8, 4, 8, 4, 8, 4, 8]) {
      await souris('move', x, 11)
      await ui.advance(80)
    }
  }
  for (let i = 0; i < 24; i++) await calin()
  const compte = () => (magasin.get('aventure') as { comptes: { caresses?: number } }).comptes.caresses
  expect(compte()).toBe(1)
  await ui.advance(4000)
  await souris('down', 8, 11)
  for (const x of [20, 30, 20, 30, 20, 30, 20, 30]) {
    await souris('move', x, 9)
    await ui.advance(80)
  }
  expect([...PHRASES.secoue]).toContain(await dit())
  await ui.unmount()
})

test('les petits sortent, se laissent lancer, et un clic droit sur l’un d’eux le cache', async ($, on) => {
  const magasin = new Map<string, unknown>()
  const tics: (() => void)[] = []
  discussion(on, 'a', magasin, [], undefined, ms => new Promise(f => { if (ms === 4000) tics.push(f) }))
  let fini = false
  on('mcp.call', () => ({ value: { content: [{ type: 'text', text: JSON.stringify(fini ? [] : [ligne('b', 'Pôle Menus', 'working'), ligne('a', 'Pôle Son', 'needs_input')]) }], isError: false } }) as never)
  await $.session.start(depart(JEU))
  const ui = await $.ui.mount({ ...FLOTTE, props: { ...FLOTTE.props, floatRows: 14, floatColumns: 82 } })
  await ui.resize({ columns: 82, rows: 14, in: 'petits' })
  await ui.resize({ columns: 82, rows: 14, in: 'mascotte' })
  const formes = async () => (await ui.findAll({ type: 'Box', in: 'petits' })).length
  const textes = async () => (await ui.findAll({ type: 'Text', in: 'petits' })).map(x => x.text).join('')
  await ui.advance(3000)
  const sortis = await formes()
  expect(sortis > 30).toBe(true)
  expect(await textes()).toBe('')
  await ui.pointer({ type: 'move', x: 19, y: 12, in: 'petits' } as never)
  await ui.advance(120)
  expect(await textes()).toBe('Pôle Son, t’attend')
  // Pris, lâché en l'air, puis rentré : il est de nouveau sous la souris à sa place.
  await ui.pointer({ type: 'down', x: 19, y: 12, button: 'left', in: 'petits' } as never)
  await ui.advance(480)
  await ui.pointer({ type: 'move', x: 50, y: 4, in: 'petits' } as never)
  await ui.advance(80)
  await ui.pointer({ type: 'up', x: 50, y: 4, button: 'left', in: 'petits' } as never)
  await ui.advance(12_000)
  await ui.pointer({ type: 'move', x: 20, y: 12, in: 'petits' } as never)
  await ui.advance(120)
  expect(await textes()).toBe('Pôle Son, t’attend')
  const clicDroit = async () => {
    await ui.pointer({ type: 'down', x: 20, y: 12, button: 'right', in: 'petits' } as never)
    await ui.pointer({ type: 'up', x: 20, y: 12, button: 'right', in: 'petits' } as never)
    await ui.advance(80)
    await ui.advance(4000)
  }
  // Seul celui qu'on a visé s'en va ; l'autre prend sa place, et s'en va à son tour.
  await clicDroit()
  expect(magasin.get('petits-caches:a')).toEqual(['a'])
  expect(await textes()).toBe('1')
  await clicDroit()
  expect(magasin.get('petits-caches:a')).toEqual(['a', 'b'])
  expect((await formes()) < sortis ? 'bon' : `< sortis : ${await formes()}`).toBe('bon')
  // Le petit assis au bout de la rangée dit combien manquent, et les rappelle d'un clic.
  expect(await textes()).toBe('2')
  await ui.pointer({ type: 'move', x: 18, y: 13, in: 'petits' } as never)
  await ui.advance(120)
  expect(await textes()).toBe('22 bébés cachés : clique pour les rappeler')
  await ui.pointer({ type: 'down', x: 18, y: 13, button: 'left', in: 'petits' } as never)
  await ui.pointer({ type: 'up', x: 18, y: 13, button: 'left', in: 'petits' } as never)
  await ui.advance(120)
  await ui.advance(4000)
  expect(magasin.has('petits-caches:a')).toBe(false)
  expect((await formes()) > 30 ? 'bon' : `> 30 : ${await formes()}`).toBe('bon')
  // Le menu du grand les rappelle aussi.
  await clicDroit()
  expect(magasin.get('petits-caches:a')).toEqual(['a'])
  const grand = { x: 1, y: 14 - TAILLE.h, s: 1 }
  const cliquer = async (c: { x: number; y: number } | undefined, button: 'left' | 'right' = 'left') => {
    await ui.pointer({ type: 'down', x: (c?.x ?? 0) + 2, y: (c?.y ?? 0) + 0.7, button, in: 'mascotte' } as never)
    await ui.pointer({ type: 'up', x: (c?.x ?? 0) + 2, y: (c?.y ?? 0) + 0.7, button, in: 'mascotte' } as never)
    await ui.advance(200)
  }
  await cliquer({ x: 6, y: 10.5 }, 'right')
  const m = menuDe(grand, { columns: 82, rows: 14 }, 'plus', 6, 0)
  await cliquer(m?.onglets[NOMS_PAGES.indexOf('plus')])
  await cliquer(m?.cases[0])
  await ui.advance(4000)
  expect((await formes()) > 30 ? 'bon' : `> 30 : ${await formes()}`).toBe('bon')
  expect(magasin.has('petits-caches:a')).toBe(false)
  // Leur travail fini, ils s'en vont.
  fini = true
  for (let i = 0; i < 40; i++) {
    tics.splice(0).forEach(f => f())
    await ui.advance(200)
  }
  expect((await formes()) < 3 ? 'bon' : `< 3 : ${await formes()}`).toBe('bon')
  await ui.unmount()
})

test('le flou se règle dans le panneau, et survit à un changement de thème', async ($, on) => {
  const magasin = new Map<string, unknown>()
  vitres.length = 0
  discussion(on, 'a', magasin)
  await $.session.start(depart(JEU))
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  await ui.press({ key: 'flou-fort' })
  await ui.press({ key: 'ambiance-lagon' })
  await ui.press({ key: 'flou-net' })
  expect(vitres[0]).toBe(8)
  expect(vitres[1]).toBe(28)
  expect(vitres.at(-1)).toBe(0)
  expect(magasin.get('themes')).toMatchObject({ defaut: 'lagon', flou: 'net' })
  await ui.unmount()
})

test('les réglages se gardent, et chaque petit a sa couleur', async ($, on) => {
  const magasin = new Map<string, unknown>([['reglages', { bot: 'oui', couleur: 'zzz', bruits: 'non' }]])
  discussion(on, 'a', magasin)
  await $.session.start(depart(JEU))
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  await ui.press({ key: 'onglet-divers' })
  bruits.length = 0
  await ui.press({ key: 'bruits-non' })
  expect(bruits).toEqual([])
  await ui.press({ key: 'bruits-fort' })
  expect(bruits).toEqual(['sons/pique.wav'])
  await ui.press({ key: 'mouvement-leger' })
  await ui.press({ key: 'onglet-claude' })
  await ui.press({ key: 'parole-discret' })
  await ui.press({ key: 'temperament-calme' })
  await ui.press({ key: 'taille-geante' })
  await ui.press({ key: 'bot-false' })
  await ui.press({ key: 'taillePetits-mini' })
  await ui.press({ key: 'onglet-tenue' })
  await ui.press({ key: 'rayon-couleur' })
  await ui.press({ key: 'couleur-vert' })
  await ui.press({ key: 'rayon-tete' })
  await ui.press({ key: 'tenue-tete-couronne' })
  await ui.press({ key: 'rayon-cou' })
  await ui.press({ key: 'tenue-cou-noeud' })
  await ui.press({ key: 'tenue-cou-' })
  await ui.press({ key: 'rayon-voyant' })
  await ui.press({ key: 'lampe-travail-bleu' })
  await ui.press({ key: 'onglet-infos' })
  await ui.press({ key: 'info-semaine' })
  await ui.press({ key: 'onglet-themes' })
  expect(styles.at(-1)).toBeDefined()
  await ui.press({ key: 'style-false' })
  expect(styles.at(-1)).toBe(undefined)
  expect(magasin.get('reglages')).toEqual({
    bot: false,
    taille: 'geante',
    taillePetits: 'mini',
    mouvement: 'leger',
    petits: true,
    style: false,
    parole: 'discret',
    bruits: 'fort',
    couleur: 'vert',
    compagnon: 'claude',
    temperament: 'calme',
    langue: 'auto',
    tenue: { tete: 'couronne' },
    lampes: { travail: 'bleu', attente: 'orange', calme: 'vert', souci: 'rouge' },
    infos: ['session'],
  })
  await ui.unmount()
  const beside = await $.ui.mount(FLOTTE)
  expect(await beside.find({ type: 'Client', key: 'mascotte' })).toBe(undefined)
  expect(await beside.find({ type: 'Client', key: 'compteur' })).toBeDefined()
  await beside.unmount()
  expect(lireReglages(undefined).couleur).toBe('orange')
  const couleurs = new Map<string, string>()
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g']
  colorer(couleurs, ids, '#d97757')
  expect(new Set([...couleurs.values(), '#d97757']).size).toBe(8)
  const avant = couleurs.get('b')
  colorer(couleurs, ids.slice(1), '#d97757')
  expect(couleurs.get('b')).toBe(avant)
})

test('le menu du clic droit : un objet, une tenue, un caractère, un jeu', async ($, on) => {
  const magasin = new Map<string, unknown>()
  discussion(on, 'a', magasin)
  await $.session.start(depart(JEU))
  const ui = await $.ui.mount(FLOTTE)
  await ui.resize({ columns: 82, rows: 14, in: 'mascotte' })
  await ui.advance(200)
  const souris = (type: 'down' | 'move' | 'up', x: number, y: number, button: 'left' | 'right' = 'left') => ui.pointer({ type, x, y, button, in: 'mascotte' } as never)
  const textes = async () => (await ui.findAll({ type: 'Text', in: 'mascotte' })).map(x => x.text.replace(/\n/g, ' '))
  // Tant qu'il n'a pas servi, la souris rappelle comment l'ouvrir.
  await souris('move', 8, 11)
  await ui.advance(80)
  expect(await textes()).toContain('Clic droit : menu')
  const ouvrir = async () => {
    await souris('down', 8, 11, 'right')
    await souris('up', 8, 11, 'right')
    await ui.advance(200)
  }
  const cliquerCase = async (page: Page, cle: string, plus: Partial<typeof LIBRE>) => {
    const cases = casesDe(page, { ...LIBRE, places: grilleDe({ x: 1, y: 14 - TAILLE.h, s: 1 }, { columns: 82, rows: 14 }, page)?.places ?? 0, ...plus })
    const c = menuDe({ x: 1, y: 14 - TAILLE.h, s: 1 }, { columns: 82, rows: 14 }, page, cases.length, 0)?.cases.find(x => cases[x.rang]?.cle === cle)
    await souris('down', (c?.x ?? 0) + 3, (c?.y ?? 0) + 1)
    await ui.advance(280)
  }
  const choisir = async (page: Page, cle: string, plus: Partial<typeof LIBRE> = {}) => {
    const cases = casesDe(page, { ...LIBRE, places: grilleDe({ x: 1, y: 14 - TAILLE.h, s: 1 }, { columns: 82, rows: 14 }, page)?.places ?? 0, ...plus })
    const m = menuDe({ x: 1, y: 14 - TAILLE.h, s: 1 }, { columns: 82, rows: 14 }, page, cases.length, 0)
    const k = m?.onglets[NOMS_PAGES.indexOf(page)]
    await souris('down', (k?.x ?? 0) + 3, (k?.y ?? 0) + 0.7)
    await ui.advance(80)
    await cliquerCase(page, cle, plus)
  }
  await ouvrir()
  expect(await textes()).toContain('Caractère')
  await choisir('objets', 'guitare')
  expect((await textes()).some(t => PHRASES.guitare.includes(t))).toBe(true)
  expect(bruits).toContain('sons/guitare.wav')
  await souris('move', 8, 11)
  await ui.advance(80)
  expect(magasin.get('menu-vu')).toBe(true)
  expect(await textes()).not.toContain('Clic droit : menu')
  await ui.advance(4000)
  await ouvrir()
  await choisir('tenue', 'rayon-tete')
  await cliquerCase('tenue', 'tete:casquette', { rayon: 'tete' })
  expect(magasin.get('reglages')).toMatchObject({ tenue: { tete: 'casquette' } })
  // Le menu est resté ouvert.
  await choisir('caractere', 'rieur')
  expect(magasin.get('reglages')).toMatchObject({ temperament: 'rieur' })
  await choisir('jeux', 'course')
  expect(await ui.find({ type: 'Client', key: 'arcade' })).toBeDefined()
  expect(await ui.find({ type: 'Client', key: 'mascotte' })).toBeUndefined()
  await ui.resize({ columns: 68, rows: 14, in: 'arcade' })
  await ui.advance(100)
  // La course s'ouvre tout de suite. Sans jamais sauter, on finit par tomber, et le score est gardé.
  expect(await ui.find({ type: 'Text', in: 'arcade', text: 'Grande course' })).toBeDefined()
  await ui.advance(12_000)
  expect(await ui.find({ type: 'Text', in: 'arcade', text: /Nouveau record/ })).toBeDefined()
  for (let i = 0; i < 500 && !magasin.has('records'); i++) await Promise.resolve()
  expect((magasin.get('records') as { course: number }).course > 5).toBe(true)
  await ui.pointer({ type: 'down', x: 64, y: 0.8, button: 'left', in: 'arcade' })
  await ui.advance(100)
  expect(await ui.find({ type: 'Client', key: 'mascotte' })).toBeDefined()
  await ui.unmount()
})

test('dans une sous-discussion, un petit est tout seul avec sa couleur', async ($, on) => {
  const magasin = new Map<string, unknown>([['petits-couleurs', { local_moi: '#123456' }]])
  discussion(on, 'a', magasin)
  on('mcp.call', (_, e) => ({ value: { content: [{ type: 'text', text: (e as { tool?: string }).tool === 'list_sessions' ? '[]' : '{"parentSessionId":"local_mere"}' }], isError: false } }) as never)
  await $.session.start(depart(JEU))
  const ui = await $.ui.mount(FLOTTE)
  const props = (await ui.find({ type: 'Client', key: 'mascotte' }))?.props.props as { bebe: boolean; aspect: { couleur: string } }
  expect([props.bebe, props.aspect.couleur]).toEqual([true, '#123456'])
  expect(magasin.get('mere:a')).toBe('local_mere')
  await ui.resize({ columns: 82, rows: 14, in: 'mascotte' })
  // Il ne dit rien : ni de lui-même, ni quand on le touche, ni en commençant, ni en lisant le message.
  const dit = async () => (await ui.findAll({ type: 'Text', in: 'mascotte' })).map(x => x.text).filter(x => x !== 'Clic droit : menu')
  const paroles: string[] = []
  for (let i = 0; i < 40; i++) {
    await ui.advance(500)
    paroles.push(...(await dit()))
    if (i % 10 === 5) {
      await ui.pointer({ type: 'down', x: 6, y: 12, button: 'left', in: 'mascotte' } as never)
      await ui.pointer({ type: 'up', x: 6, y: 12, button: 'left', in: 'mascotte' } as never)
    }
  }
  expect(paroles).toEqual([])
  await ui.unmount()
})

test('un ordinateur en anglais a un panneau traduit, et la langue se force', async ($, on) => {
  langue.code = 'en_US.UTF-8'
  discussion(on, 'a', new Map())
  await $.session.start(depart(JEU))
  langue.code = 'fr_FR.UTF-8'
  const ui = await $.ui.mount({ ...FLOTTE })
  const parlee = async () => ((await ui.find({ type: 'Client', key: 'mascotte' }))?.props.props as { langue: string }).langue
  expect(await parlee()).toBe('en')
  const panneau = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  await panneau.press({ key: 'onglet-divers' })
  await panneau.press({ key: 'langue-fr' })
  expect(await parlee()).toBe('fr')
  await panneau.unmount()
  await ui.unmount()
})

test('les petits n’arrivent qu’une fois : en revenant dans la discussion, ils sont déjà à leur place', async ($, on) => {
  const magasin = new Map<string, unknown>()
  discussion(on, 'a', magasin)
  on('mcp.call', () => ({ value: { content: [{ type: 'text', text: JSON.stringify([ligne('b', 'Pôle Menus', 'working'), ligne('a', 'Pôle Son', 'needs_input')]) }], isError: false } }) as never)
  await $.session.start(depart(JEU))
  const ouvrir = async () => {
    const ui = await $.ui.mount({ ...FLOTTE, props: { ...FLOTTE.props, floatRows: 14, floatColumns: 82 } })
    await ui.resize({ columns: 82, rows: 14, in: 'petits' })
    return ui
  }
  // Le nom se lit dès que la souris est sur lui : il est donc à sa place.
  const estLa = async (ui: Awaited<ReturnType<typeof ouvrir>>) => {
    await ui.pointer({ type: 'move', x: 20, y: 12, in: 'petits' } as never)
    await ui.advance(90)
    return (await ui.findAll({ type: 'Text', in: 'petits' })).map(x => x.text).join('')
  }
  const premiere = await ouvrir()
  expect(await estLa(premiere)).toBe('')
  await premiere.advance(3000)
  expect(await estLa(premiere)).toBe('Pôle Son, t’attend')
  expect(magasin.get('petits-arrives:a')).toEqual(['a', 'b'])
  await premiere.unmount()
  bruits.length = 0
  const seconde = await ouvrir()
  expect(await estLa(seconde)).toBe('Pôle Son, t’attend')
  await seconde.advance(2000)
  expect(bruits).toEqual([])
  await seconde.unmount()
})

test('une autre fenêtre devant : le mode fluide ne ralentit pas, les autres un peu', () => {
  const pas = (estDevant: boolean) => (['fluide', 'equilibre', 'leger'] as const).map(m => cadenceDe(m, 'occupe', estDevant))
  expect(pas(true)).toEqual([1, 2, 4])
  expect(pas(false)).toEqual([1, 3, 16])
})
