// L'accueil d'un nouveau, et la sauvegarde pour changer d'ordinateur.
import { expect, test } from 'claude-code/testing'

import { AVENTURE_VIDE, lireAventure } from '../hooks/aventure'
import { lireBilan, reunirBilans } from '../hooks/bilan'
import { lirePaquet } from '../hooks/sauvegarde'
import { depart, discussion, disque, FLOTTE, heure, MIDI, ouvertes, PANE } from './aide'

const DOSSIER = 'C:\\Projets\\Recettes'
const finir = async (pret: () => boolean) => {
  for (let i = 0; i < 3000 && !pret(); i++) await Promise.resolve()
}
const souffler = async () => {
  for (let i = 0; i < 400; i++) await Promise.resolve()
}

/** Une discussion qui s'ouvre, avec les quatre premières secondes déjà passées. */
async function ouvrir($: never, on: never, magasin: Map<string, unknown>) {
  const moteur = $ as { session: { start: (e: unknown) => Promise<unknown> } }
  const attentes: (() => void)[] = []
  ouvertes.length = 0
  discussion(on, 'a', magasin, [], ms => new Promise(f => { if (ms === 4000) attentes.push(f) }))
  await moteur.session.start(depart(DOSSIER))
  await souffler()
  attentes.forEach(f => f())
  await souffler()
}

test('un nouveau est accueilli une fois : couleur, caractère, décor, et c’est parti', async ($, on) => {
  heure.ms = MIDI
  const magasin = new Map<string, unknown>([['aventure', undefined]])
  await ouvrir($ as never, on as never, magasin)
  await finir(() => ouvertes.length > 0)
  expect([magasin.get('accueil'), ouvertes]).toEqual([true, ['ambiance']])
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  // Les pages du panneau attendent leur tour.
  expect(await ui.find({ type: 'Button', key: 'onglet-themes' })).toBeUndefined()
  expect(await ui.find({ type: 'Client', key: 'apercu' })).toBeDefined()
  await ui.press({ key: 'accueil-couleur-bleu' })
  expect(magasin.get('reglages')).toMatchObject({ couleur: 'bleu' })
  await ui.press({ key: 'accueil-suivant' })
  await ui.press({ key: 'accueil-temperament-rieur' })
  await ui.press({ key: 'accueil-bruits-non' })
  expect(magasin.get('reglages')).toMatchObject({ couleur: 'bleu', temperament: 'rieur', bruits: 'non' })
  await ui.press({ key: 'accueil-suivant' })
  await ui.press({ key: 'accueil-decor-nuages' })
  expect(magasin.get('themes')).toMatchObject({ defaut: 'nuages' })
  await ui.press({ key: 'accueil-retour' })
  await ui.press({ key: 'accueil-suivant' })
  await ui.press({ key: 'accueil-suivant' })
  expect(await ui.find({ type: 'Button', key: 'accueil-passer' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /Clic droit sur moi/ })).toBeDefined()
  await ui.press({ key: 'accueil-fin' })
  expect(ouvertes).toEqual([])
  // Le panneau est redevenu normal.
  expect(await ui.find({ type: 'Button', key: 'onglet-themes' })).toBeDefined()
  await ui.unmount()
})

test('qui a déjà réglé quelque chose n’est pas dérangé, mais peut revoir l’accueil', async ($, on) => {
  const magasin = new Map<string, unknown>([['reglages', { couleur: 'vert' }]])
  await ouvrir($ as never, on as never, magasin)
  expect([magasin.has('accueil'), ouvertes]).toEqual([false, []])
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  await ui.press({ key: 'onglet-claude' })
  await ui.press({ key: 'revoir-accueil' })
  expect(await ui.find({ type: 'Button', key: 'accueil-couleur-vert' })).toBeDefined()
  await ui.press({ key: 'accueil-passer' })
  await ui.unmount()
})

test('qui a déjà rempli des objectifs n’est pas un nouveau, même sans aucun réglage', async ($, on) => {
  const magasin = new Map<string, unknown>([['aventure', { ...AVENTURE_VIDE, comptes: { messages: 5 }, faits: ['bavardage-3'], gagnes: ['objet:crepe'] }]])
  await ouvrir($ as never, on as never, magasin)
  expect([magasin.has('accueil'), ouvertes]).toEqual([false, []])
})

test('une sauvegarde part d’un ordinateur et se reprend sur un autre, avec l’accord de la personne', async ($, on) => {
  disque.clear()
  heure.ms = MIDI
  const jour = { messages: 9, projets: { Recettes: 60_000 } }
  const ancien: Record<string, unknown> = {
    reglages: { couleur: 'galaxie', temperament: 'calme', tenue: { tete: 'couronne' } },
    themes: { defaut: 'lave', projets: { potager: 'taverne' }, favoris: ['lave'] },
    aventure: { ...AVENTURE_VIDE, comptes: { messages: 30, outils: 60 }, faits: ['bavardage-3', 'bavardage-25', 'outils-50'], gagnes: ['objet:crepe', 'tete:fete', 'objet:chantier'] },
    bilan: { jours: { '2026-12-30': jour }, serie: { jours: 4, dernier: '2026-12-30', record: 12 } },
    records: { pluie: 44, zzz: 3 },
  }
  const fichier = 'C:\\Users\\lea\\Downloads\\code-companion-2026-12-31.json'
  disque.set(fichier, { texte: JSON.stringify({ quoi: 'code-companion', quand: Date.parse('2026-12-31T10:00:00Z'), donnees: ancien }), quand: 2 })
  // Des intrus : un autre programme, un fichier abîmé, une sauvegarde plus vieille.
  disque.set('C:\\Users\\lea\\Downloads\\code-companion-2027-01-01.json', { texte: '{"quoi":"autre"}', quand: 9 })
  disque.set('C:\\Users\\lea\\Documents\\code-companion-2026-12-01 (1).json', { texte: 'abîmé', quand: 8 })
  disque.set('C:\\Users\\lea\\Documents\\code-companion-2026-11-01.json', { texte: JSON.stringify({ quoi: 'code-companion', quand: 5, donnees: {} }), quand: 7 })
  const magasin = new Map<string, unknown>([['reglages', { couleur: 'vert' }], ['themes', { projets: { jeu: 'arcade' } }], ['aventure', { ...AVENTURE_VIDE, comptes: { messages: 4, caresses: 3 }, faits: ['bavardage-3', 'caresses-3'], gagnes: ['objet:crepe', 'yeux:etoiles'] }], ['records', { pluie: 12, tape: 9 }]])
  await ouvrir($ as never, on as never, magasin)
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  await ui.press({ key: 'onglet-claude' })
  await ui.press({ key: 'chercher-sauvegarde' })
  expect(await ui.find({ type: 'Text', text: /31 décembre, avec 3 objectifs/ })).toBeDefined()
  // Rien n'a bougé avant le oui.
  expect(magasin.get('reglages')).toMatchObject({ couleur: 'vert' })
  await ui.press({ key: 'renoncer' })
  expect(await ui.find({ type: 'Button', key: 'reprendre' })).toBeUndefined()
  await ui.press({ key: 'chercher-sauvegarde' })
  await ui.press({ key: 'reprendre' })
  await finir(() => (magasin.get('reglages') as { couleur?: string }).couleur === 'galaxie')
  expect(magasin.get('reglages')).toMatchObject({ couleur: 'galaxie', temperament: 'calme', tenue: { tete: 'couronne' } })
  expect(magasin.get('themes')).toMatchObject({ defaut: 'lave', projets: { jeu: 'arcade', potager: 'taverne' } })
  const a = lireAventure(magasin.get('aventure'))
  expect([a?.comptes.messages, a?.comptes.caresses, a?.comptes.outils]).toEqual([30, 3, 60])
  expect(a?.faits).toEqual(expect.arrayContaining(['bavardage-25', 'caresses-3', 'outils-50']))
  expect(a?.gagnes).toEqual(expect.arrayContaining(['yeux:etoiles', 'tete:fete']))
  expect(magasin.get('records')).toEqual({ pluie: 44, tape: 9 })
  expect(magasin.get('bilan')).toMatchObject({ jours: { '2026-12-30': { messages: 9 } }, serie: { record: 12 } })
  // Et celle d'ici s'écrit dans Téléchargements, sans rien de la discussion.
  await ui.press({ key: 'sauvegarder' })
  await finir(() => disque.get('C:\\Users\\lea\\Downloads\\code-companion-2027-01-01-2.json')?.texte !== undefined)
  const ecrit = lirePaquet(disque.get('C:\\Users\\lea\\Downloads\\code-companion-2027-01-01-2.json')?.texte ?? '')
  expect([ecrit?.quand, Object.keys(ecrit?.donnees ?? {}).every(k => ['reglages', 'themes', 'aventure', 'bilan', 'records', 'tableau', 'derniers-objets'].includes(k))]).toEqual([MIDI, true])
  expect(ecrit?.donnees.reglages).toMatchObject({ couleur: 'galaxie' })
  // Le fichier du même jour n'a pas été écrasé.
  expect(disque.get('C:\\Users\\lea\\Downloads\\code-companion-2027-01-01.json')?.texte).toBe('{"quoi":"autre"}')
  await ui.unmount()
  disque.clear()
})

test('deux bilans se réunissent sans compter deux fois une journée', () => {
  const ici = lireBilan({ jours: { '2026-12-30': { messages: 3 }, '2026-12-31': { messages: 8 } }, serie: { jours: 2, dernier: '2026-12-31', record: 5 } })
  const la = lireBilan({ jours: { '2026-12-30': { messages: 7 }, '2026-12-29': { messages: 1 } }, serie: { jours: 9, dernier: '2026-12-30', record: 9 } })
  const r = reunirBilans(ici, la)
  expect(Object.entries(r.jours).map(([k, j]) => [k, j.messages]).sort()).toEqual([['2026-12-29', 1], ['2026-12-30', 7], ['2026-12-31', 8]])
  expect(r.serie).toEqual({ jours: 2, dernier: '2026-12-31', record: 9 })
  expect([lirePaquet('{'), lirePaquet('[]'), lirePaquet('null'), lirePaquet('{"quoi":"code-companion"}')]).toEqual([null, null, null, null])
  void FLOTTE
})
