// Le jeu : les objectifs, ce qu'ils ouvrent, et ce qui reste fermé.
import { expect, test } from 'claude-code/testing'

import { affaires, avancer, AVENTURE_VIDE, bientot, decrire, DEFIS, DEPART, ecrireCompte, ecrireEtape, estAMoi, ETAPES, etapesDe, inventaire, lireAventure, mesurerDefi, NOMS_DEFIS, ouvertsDe, ouvre, pasDeLaPartie, pasDeLOutil, pasDuMessage, prochain, progressionDe, quiDonne, rangDe, reunir, reunirAventures, SERRURES, resteRepos } from '../hooks/aventure'
import { TENUES } from '../hooks/cosmetiques'
import { EN } from '../hooks/langues/en'
import { casesDe, menuDe, NOMS_PAGES } from '../hooks/menu'
import { lireReglages } from '../hooks/reglages'
import { faitDe, HEBDOS, joursRestants, lireSemaine, lundiDe, recaler, SEMAINE_VIDE, semaineDe } from '../hooks/semaine'
import { bruits, depart, discussion, FLOTTE, heure, LIBRE, MIDI, PANE } from './aide'

const MINUTE = 60_000
const DOSSIER = 'C:\\Projets\\Recettes'
const finir = async (pret: () => boolean) => {
  for (let i = 0; i < 3000 && !pret(); i++) await Promise.resolve()
}

test('tout peut se gagner, rien ne se gagne deux fois, et chaque gain existe', () => {
  const gains = ETAPES.flatMap(o => o.gains)
  expect(gains.filter((g, i) => gains.indexOf(g) !== i)).toEqual([])
  expect(gains.filter(g => DEPART.includes(g))).toEqual([])
  const serrures = new Set(SERRURES)
  expect([...DEPART, ...gains.flatMap(ouvre)].filter(c => !serrures.has(c))).toEqual([])
  // Une tenue vide n'ouvrirait rien.
  expect(gains.filter(g => ouvre(g).length === 0)).toEqual([])
  const gagnables = new Set([...DEPART, ...gains.flatMap(ouvre)])
  expect(SERRURES.filter(s => !gagnables.has(s))).toEqual([])
  expect(Object.keys(TENUES).filter(t => !gains.includes(`tenue:${t}`))).toEqual([])
  for (const s of SERRURES) expect([s, decrire(s).nom !== s.split(':')[1], DEPART.includes(s) || quiDonne(s) !== undefined]).toEqual([s, true, true])
})

test('les paliers montent, chaque objectif se dit, dans les deux langues', () => {
  expect(new Set(ETAPES.map(o => o.id)).size).toBe(ETAPES.length)
  for (const d of NOMS_DEFIS) {
    const buts = etapesDe(d).map(o => o.but)
    expect([d, buts]).toEqual([d, [...buts].sort((a, b) => a - b)])
    expect([d, DEFIS[d]?.groupe === 'secret', DEFIS[d]?.indice !== undefined]).toEqual([d, DEFIS[d]?.groupe === 'secret', DEFIS[d]?.groupe === 'secret'])
    const textes = [DEFIS[d]?.nom, DEFIS[d]?.texte, DEFIS[d]?.un, DEFIS[d]?.indice].filter(x => x !== undefined)
    expect(textes.filter(t => EN[t] === undefined)).toEqual([])
  }
  for (const o of ETAPES) expect(/\{/.test(ecrireEtape(o, 'fr') + ecrireEtape(o, 'en') + ecrireCompte(o, 0, 'fr'))).toBe(false)
  const e = (id: string) => ETAPES.find(o => o.id === id) as (typeof ETAPES)[number]
  expect([ecrireEtape(e('bavardage-1000'), 'fr'), ecrireEtape(e('commits-1'), 'fr'), ecrireEtape(e('temps-3600000'), 'fr')]).toEqual(['Envoie 1\u00a0000 messages', 'Fais-lui faire un commit', 'Passe 1 h avec lui'])
  expect([ecrireCompte(e('bavardage-25'), 12, 'fr'), ecrireCompte(e('temps-3600000'), 25 * MINUTE, 'fr'), ecrireCompte(e('plume-100000'), 34_500, 'fr')]).toEqual(['12 / 25', '25 min / 1 h', '35 k / 100 k'])
})

test('on avance pas à pas, les gains s’ouvrent, et un objectif peut en remplir un autre', () => {
  const t = MIDI
  const a = avancer(AVENTURE_VIDE, { plus: { messages: 1 } }, t)
  expect([a.comptes.messages, a.comptes.jours, a.faits]).toEqual([1, 1, []])
  expect(avancer(a, {}, t)).toBe(a)
  const b = avancer(a, { plus: { messages: 2 } }, t)
  expect([b.faits, b.neufs, b.comptes.jours]).toEqual([['bavardage-3'], ['objet:crepe'], 1])
  expect([new Set(ouvertsDe(a)).has('objet:crepe'), new Set(ouvertsDe(b)).has('objet:crepe')]).toEqual([false, true])
  // Le meilleur score se garde, il ne s'additionne pas.
  expect(avancer(avancer(b, { plus: { pluie: 20 } }, t), { plus: { pluie: 12 } }, t).comptes.pluie).toBe(20)
  // Une tenue s'ouvre avec toutes ses pièces.
  const c = avancer(b, { plus: { messages: 97 } }, t)
  expect(c.faits).toEqual(['bavardage-3', 'bavardage-25', 'bavardage-100'])
  expect([estAMoi(new Set(ouvertsDe(b)), 'tenue:parisien'), estAMoi(new Set(ouvertsDe(c)), 'tenue:parisien')]).toEqual([false, true])
  // Dix objectifs remplis en remplissent un onzième.
  const d = avancer(c, { plus: { ecrits: 100_000, lus: 1_000_000, outils: 500, fichiers: 50, commits: 1 } }, t)
  expect([d.faits.length > 11, d.faits.at(-1), mesurerDefi(d, 'collection')]).toEqual([true, 'collection-10', d.faits.length])
  // Deux discussions à l'écran, une seule minute.
  const e = avancer(avancer(d, { estLa: true }, t), { estLa: true }, t + 5000)
  expect([e.comptes.appMs, avancer(e, { estLa: true }, t + MINUTE).comptes.appMs]).toEqual([MINUTE, 2 * MINUTE])
  expect(reunir({ plus: { messages: 1, pluie: 3 }, estLa: true }, { plus: { messages: 2, pluie: 2 }, vus: { themes: ['lave'] } })).toEqual({ plus: { messages: 3, pluie: 3 }, vus: { themes: ['lave'] }, estLa: true })
})

test('en rafale, un geste ne compte qu’une fois, et le repos se garde d’une discussion à l’autre', () => {
  const t = 1_000_000_000
  const rafale = [0, 1, 2, 30, 59].reduce((a, s) => avancer(a, { plus: { caresses: 1, piques: 1, messages: 1 } }, t + s * 1000), AVENTURE_VIDE)
  expect([rafale.comptes.caresses, rafale.comptes.piques, rafale.comptes.messages]).toEqual([1, 1, 5])
  const relu = lireAventure(JSON.parse(JSON.stringify(rafale))) ?? AVENTURE_VIDE
  expect(resteRepos(relu, 'caresses', t + 60_000)).toBe(120_000)
  const apres = avancer(relu, { plus: { caresses: 1, piques: 1 } }, t + 60_000)
  expect([apres.comptes.caresses, apres.comptes.piques]).toEqual([1, 2])
  // L'horloge de l'ordinateur a reculé : on ne reste pas bloqué.
  expect(avancer(apres, { plus: { caresses: 1 } }, t - 5000).comptes.caresses).toBe(2)
  // Un objet de plus compte toujours comme essayé, même quand le cadeau ne compte pas.
  const dons = ['ballon', 'skate'].reduce((a, g) => avancer(a, { plus: { dons: 1 }, vus: { objets: [g] } }, t), AVENTURE_VIDE)
  expect([dons.comptes.dons, dons.vus.objets]).toEqual([1, ['ballon', 'skate']])
})

test('trois défis par semaine, d’un genre chacun, jamais deux fois de suite, et qui se font', () => {
  const dimanche = new Date(2027, 0, 3, 22).getTime()
  const lundi = new Date(2027, 0, 4, 9).getTime()
  expect([lundiDe(dimanche), lundiDe(lundi), joursRestants(dimanche), joursRestants(lundi)]).toEqual(['2026-12-28', '2027-01-04', 1, 7])
  const vus = new Set<string>()
  let s = SEMAINE_VIDE
  for (let n = 0; n < 80; n++) {
    const suivante = semaineDe(s, {}, lundi + n * 7 * 86_400_000)
    expect(suivante.defis.map(d => HEBDOS[d]?.genre)).toEqual(['travail', 'ensemble', 'jeu'])
    // Sans jamais avoir fait de commit ni ouvert de sous-discussion, on n'en demande pas.
    expect(suivante.defis.some(d => HEBDOS[d]?.siDejaFait === true || s.defis.includes(d))).toBe(false)
    suivante.defis.forEach(d => vus.add(d))
    s = suivante
  }
  expect(vus.size).toBe(Object.values(HEBDOS).filter(d => d.siDejaFait !== true).length)
  for (const d of Object.values(HEBDOS)) expect([d.nom, EN[d.nom], EN[d.texte]].includes(undefined)).toBe(false)
  // Un dimanche, on ne demande pas de venir trois jours.
  for (let n = 0; n < 40; n++) expect(semaineDe(SEMAINE_VIDE, {}, dimanche + n * 7 * 86_400_000).defis).not.toContain('visites')
  expect(lireSemaine(JSON.parse(JSON.stringify(s)))).toEqual(s)
  expect([lireSemaine(null), lireSemaine({ lundi: '2027-01-04', defis: ['zzz'] }), lireSemaine({ lundi: 'hier', defis: ['causerie'] })]).toEqual([SEMAINE_VIDE, SEMAINE_VIDE, SEMAINE_VIDE])
})

test('les défis comptent depuis le lundi, se remplissent une fois, et ouvrent « Rendez-vous »', () => {
  const t = new Date(2027, 0, 5, 12).getTime()
  const depart = { ...AVENTURE_VIDE, comptes: { messages: 5000, parties: 900 }, semaine: { lundi: '2027-01-04', defis: ['causerie', 'pauses'], debut: { messages: 5000, parties: 900 }, faits: [] } }
  const a = avancer(depart, { plus: { messages: 24 } }, t)
  expect([faitDe(a.semaine, a.comptes, 'causerie'), a.semaine.faits, a.comptes.hebdos]).toEqual([24, [], undefined])
  const b = avancer(a, { plus: { messages: 1 } }, t)
  expect([b.semaine.faits, b.comptes.hebdos]).toEqual([['causerie'], 1])
  expect(avancer(b, { plus: { messages: 60 } }, t).comptes.hebdos).toBe(1)
  // Le troisième ouvre une matière.
  const c = avancer({ ...b, comptes: { ...b.comptes, hebdos: 2 } }, { plus: { messages: 1 } }, t)
  expect(c.gagnes).not.toContain('couleur:bonbon')
  expect(avancer({ ...c, comptes: { ...c.comptes, hebdos: 2, parties: 904 } }, { plus: { parties: 1 } }, t).gagnes).toContain('couleur:bonbon')
  // Le lundi d'après, tout repart, et le premier message compte déjà.
  const d = avancer(b, { plus: { messages: 1 } }, t + 7 * 86_400_000)
  expect([d.semaine.lundi, d.semaine.faits, d.semaine.defis.includes('causerie'), d.comptes.hebdos]).toEqual(['2027-01-11', [], false, 1])
  // Le menu les montre devant.
  expect(casesDe('objectifs', { ...LIBRE, jeu: progressionDe(a, 'fr') }).slice(0, 3).map(x => x.cle)).toEqual(['semaine-causerie', 'semaine-pauses', expect.any(String)])
  expect(casesDe('objectifs', { ...LIBRE, jeu: progressionDe(b, 'fr') })[0]?.compte).toBe('0 / 5')
})

test('deux parties se réunissent sans rien additionner ni rien perdre', () => {
  const t = new Date(2027, 0, 5, 12).getTime()
  const semaine = { lundi: '2027-01-04', defis: ['causerie', 'pauses'], debut: { messages: 100, parties: 0 }, faits: [] }
  const la = avancer({ ...AVENTURE_VIDE, comptes: { messages: 110 }, semaine }, { plus: { messages: 2, pluie: 40 }, vus: { themes: ['lave'] } }, t)
  const ici = avancer(AVENTURE_VIDE, { plus: { messages: 5, outils: 60 }, vus: { themes: ['papier'] } }, t)
  const r = reunirAventures(ici, la)
  expect([r.comptes.messages, r.comptes.outils, r.comptes.pluie, r.vus.themes]).toEqual([112, 60, 40, ['papier', 'lave']])
  for (const id of [...ici.faits, ...la.faits]) expect(r.faits).toContain(id)
  for (const g of [...ici.gagnes, ...la.gagnes]) expect(r.gagnes).toContain(g)
  // Le chemin de la semaine reste celui d'un des deux ordinateurs.
  expect(faitDe(r.semaine, r.comptes, 'causerie') <= 12).toBe(true)
  expect(faitDe(recaler(semaine, { messages: 112 }, { messages: 900 }), { messages: 900 }, 'causerie')).toBe(12)
  // Reprendre deux fois la même sauvegarde ne change plus rien.
  expect(reunirAventures(r, la)).toEqual(r)
  expect(lireAventure(JSON.parse(JSON.stringify(r)))).toEqual(r)
})

test('ce qu’on fait devient des nombres, jamais des mots', () => {
  const tard = new Date(2027, 0, 1, 23).getTime()
  const tot = new Date(2027, 0, 1, 6).getTime()
  expect(pasDuMessage('Merci beaucoup !', 2, tard).plus).toEqual({ images: 2, nuit: 1, mercis: 1 })
  expect(pasDuMessage('s’il te plaît', 0, tot).plus).toEqual({ images: 0, matin: 1, mercis: 1 })
  expect(pasDuMessage('a'.repeat(2000), 0, MIDI).plus).toEqual({ images: 0, romans: 1 })
  expect(pasDeLOutil('Bash', 'git add . && git commit -m x', false, 0).plus).toEqual({ lignes: 0, commits: 1 })
  expect(pasDeLOutil('Grep', '', false, 0).plus).toEqual({ lignes: 0, recherches: 1 })
  expect(pasDeLaPartie({ jeu: 'pong', score: 3, estGagnee: true }).plus).toEqual({ parties: 1, victoires: 1 })
  expect([pasDeLaPartie({ jeu: 'course', score: 120 }).plus, pasDeLaPartie({ jeu: 'zzz' }), pasDeLaPartie(null)]).toEqual([{ parties: 1, course: 120 }, {}, {}])
})

test('un magasin abîmé ne casse rien, et le rang monte jusqu’au bout', () => {
  expect([lireAventure(undefined), lireAventure('x'), lireAventure({})]).toEqual([null, null, AVENTURE_VIDE])
  expect(lireAventure({ comptes: { messages: -4, zzz: 3, outils: 7 }, faits: ['zzz', 'bavardage-3', 'bavardage-3'], gagnes: ['objet:zzz', 'objet:crepe'], estLibre: 'oui' })).toEqual({ ...AVENTURE_VIDE, comptes: { outils: 7 }, faits: ['bavardage-3'], gagnes: ['objet:crepe'] })
  expect([rangDe(0).nom, rangDe(5).de, rangDe(ETAPES.length).suivant]).toEqual(['Premiers pas', 5, null])
  for (let n = 0; n < ETAPES.length; n++) expect(rangDe(n).a > n && rangDe(n).de <= n).toBe(true)
  const tout = { ...AVENTURE_VIDE, faits: ETAPES.map(o => o.id) }
  expect([prochain(tout, 'bavardage'), bientot(tout, 5), progressionDe(tout, 'fr').part]).toEqual([null, [], 1])
  expect(inventaire(new Set(SERRURES)).every(x => x.ouverts === x.tous && x.tous > 0)).toBe(true)
  // Les secrets ne se montrent pas dans ce qui arrive bientôt.
  expect(bientot({ ...AVENTURE_VIDE, comptes: { nuit: 9 } }, 99).some(x => x.etape.defi === 'nuit')).toBe(false)
  expect(affaires(lireReglages({ tenue: { tete: 'couronne' }, couleur: 'or' }))).toEqual(['tete:couronne', 'couleur:or'])
})

test('le menu ne montre que ce qu’on a, et tient dans la fenêtre du début à la fin', () => {
  const debut = { ...LIBRE, ouverts: new Set(ouvertsDe(AVENTURE_VIDE)), jeu: progressionDe(AVENTURE_VIDE, 'fr') }
  const noms = (page: (typeof NOMS_PAGES)[number], plus: Partial<typeof debut> = {}) => casesDe(page, { ...debut, ...plus }).map(c => c.cle)
  expect(noms('objets')).toEqual(['hasard', 'loupe', 'livre', 'cafe', 'biscuit', 'savon', 'balle'].sort((a, b) => noms('objets').indexOf(a) - noms('objets').indexOf(b)))
  expect(noms('jeux')).toEqual(['pong'])
  expect(noms('tenue', { rayon: 'tete' })).toEqual(['retour', 'tete:', 'tete:casquette'])
  expect(noms('tenue')).not.toContain('rayon-tenues')
  expect(casesDe('objectifs', debut).at(-1)?.cle).toBe('tous')
  for (const r of [{ columns: 82, rows: 14 }, { columns: 130, rows: 30 }, { columns: 220, rows: 40 }]) {
    const m = menuDe({ x: 1, y: r.rows - 7, s: 1 }, r, 'objets', 7, 0)
    // Toute la largeur, depuis le bord gauche.
    expect([m?.cadre.x, m?.cadre.l]).toEqual([0, Math.min(130, r.columns)])
    expect((m?.cases.length ?? 0) >= 7).toBe(true)
  }
})

test('la première fois, ce qui a été fait avant compte, et ce qu’il porte reste à lui', async ($, on) => {
  const jour = { messages: 40, reponses: 3, ecrits: 12_000, lus: 5, travailMs: 0, longueMs: 0, outils: 60, fichiers: 2, assistants: 0, tours: 0, cout: 0, debut: 1, fin: 2, vues: [], heures: [], projets: {} }
  const magasin = new Map<string, unknown>([['aventure', undefined], ['bilan', { jours: { '2026-12-30': jour } }], ['reglages', { tenue: { tete: 'couronne' } }]])
  const attentes: (() => void)[] = []
  discussion(on, 'a', magasin, [], ms => new Promise(f => { if (ms === 4000) attentes.push(f) }))
  await $.session.start(depart(DOSSIER))
  await finir(() => magasin.get('aventure') !== undefined && attentes.length > 0)
  const a = lireAventure(magasin.get('aventure'))
  expect(a?.faits).toEqual(expect.arrayContaining(['bavardage-3', 'bavardage-25', 'plume-10000', 'outils-50']))
  expect([a?.gagnes.includes('tete:couronne'), a?.neufs]).toEqual([true, []])
  // Ce qui a été fait avant ne remplit pas les défis de la semaine.
  expect([a?.semaine.defis.length, a?.semaine.faits, a?.comptes.hebdos]).toEqual([3, [], undefined])
  const ui = await $.ui.mount(FLOTTE)
  await ui.resize({ columns: 82, rows: 14, in: 'mascotte' })
  attentes.forEach(f => f())
  for (let i = 0; i < 6; i++) await ui.advance(100)
  expect((await ui.findAll({ type: 'Text', in: 'mascotte' })).map(x => x.text.replace(/\n/g, ' ')).join(' ')).toMatch(/Surprise, on joue/)
  await ui.unmount()
})

test('un objectif rempli : une phrase, un bruit, un paquet, et la page Objectifs le montre', async ($, on) => {
  const magasin = new Map<string, unknown>([['aventure', { ...AVENTURE_VIDE, comptes: { messages: 2 }, jour: '2027-01-01' }]])
  heure.ms = MIDI
  discussion(on, 'a', magasin)
  on('prompt.submit', (_, e) => ({ text: e.text }) as never)
  await $.session.start(depart(DOSSIER))
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  await ui.press({ key: 'onglet-objectifs' })
  expect(await ui.find({ type: 'Text', text: /2 \/ 3/ })).toBeDefined()
  expect(await ui.find({ type: 'Button', key: 'neuf-objet:crepe' })).toBeUndefined()
  bruits.length = 0
  await $.prompt.submit({ text: 'bonjour', origin: { kind: 'composer' }, wait: false } as never)
  await finir(() => (lireAventure(magasin.get('aventure'))?.faits.length ?? 0) > 0)
  expect(lireAventure(magasin.get('aventure'))).toMatchObject({ faits: ['bavardage-3'], neufs: ['objet:crepe'] })
  await finir(() => bruits.includes('sons/gagne.wav'))
  expect(bruits).toContain('sons/gagne.wav')
  expect(await ui.find({ type: 'Button', key: 'neuf-objet:crepe' })).toBeDefined()
  // L'essayer le range.
  await ui.press({ key: 'neuf-objet:crepe' })
  expect(lireAventure(magasin.get('aventure'))?.neufs).toEqual([])
  for (const r of ['travail', 'ensemble', 'jeu', 'curieux', 'secret', 'bientot']) await ui.press({ key: `rayon-${r}` })
  // Tout ouvrir, puis tout reprendre ; recommencer demande deux clics.
  await ui.press({ key: 'tout-ouvrir' })
  expect(lireAventure(magasin.get('aventure'))?.estLibre).toBe(true)
  await ui.press({ key: 'tout-ouvrir' })
  await ui.press({ key: 'recommencer' })
  expect(lireAventure(magasin.get('aventure'))?.faits).toEqual(['bavardage-3'])
  await ui.press({ key: 'recommencer' })
  expect(lireAventure(magasin.get('aventure'))?.faits).toEqual([])
  await ui.unmount()
})

test('ce qui est fermé ne se porte pas : un cadenas dit comment le gagner', async ($, on) => {
  const magasin = new Map<string, unknown>([['aventure', { ...AVENTURE_VIDE, comptes: { messages: 2 }, jour: '2027-01-01' }]])
  const dits: string[] = []
  discussion(on, 'a', magasin)
  on('ui.toast', (_, e) => {
    dits.push(String((e as { text?: string }).text))

    return { value: undefined } as never
  })
  await $.session.start(depart(DOSSIER))
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  await ui.press({ key: 'onglet-tenue' })
  await ui.press({ key: 'rayon-tete' })
  await ui.press({ key: 'tenue-tete-casquette' })
  expect(magasin.get('reglages')).toMatchObject({ tenue: { tete: 'casquette' } })
  expect(await ui.find({ type: 'Button', key: 'tenue-tete-couronne' })).toBeUndefined()
  await ui.press({ key: 'ferme-tenue-tete-fete' })
  await finir(() => dits.length > 0)
  expect(dits.join()).toMatch(/Bavardage.*25 messages.*2 \/ 25/)
  expect(magasin.get('reglages')).toMatchObject({ tenue: { tete: 'casquette' } })
  await ui.unmount()
})
