// Le tableau de bord du bord droit : les chiffres, leur place, les clics, les réglages, et le bilan.
import { expect, test } from 'claude-code/testing'

import type { Jour, Minuteur, Suivi } from '../types'
import { ajouter, anecdotes, BILAN_VIDE, heurePleine, JOUR_VIDE, jourDe, lireBilan, septJours, serieDe, somme } from '../hooks/bilan'
import { chrono, compact, dateLongue, dollars, duree, dureeFine, entier, JOURS, moment, nomModele, pourcent } from '../hooks/chiffres'
import { enDirect, pasDe } from '../hooks/compteur'
import { ECHELLE, placesDe } from '../hooks/famille'
import { formeDe, GROUPES_INFOS, INFOS, INFOS_DE_BASE, NOMS_FORMES, TABLEAUX } from '../hooks/infos'
import { EN } from '../hooks/langues/en'
import { jauges } from '../hooks/limites'
import { type Donnees, type Mesure, mesureDe } from '../hooks/mesures'
import { ANNONCES, ARRETE, lireTableau, objectifsDu, resteDe, RYTHMES, sonner, TABLEAU_DE_BASE, toucher, tourne } from '../hooks/minuteur'
import { deplacer } from '../hooks/panneau-infos'
import { BORD, choisir, DETAIL, hauteurDetail, largeurDe, largeurMax, planDetail, ranger, zoneDe } from '../hooks/rangement'
import { avecFichier, avecTaches, SUIVI_VIDE } from '../hooks/suivi'
import { avecInfos, depart, discussion, etendre, FLOTTE, lus } from './aide'

const MINUTE = 60_000
const HEURE = 60 * MINUTE
/** Jeudi 31 décembre 2026, 15 h. */
const JEUDI = new Date(2026, 11, 31, 15).getTime()
const jourPlus = (n: number, h = 15) => new Date(2026, 11, 31 + n, h).getTime()

test('les nombres, les durées et les dates suivent la langue', () => {
  expect([compact(950), compact(9440), compact(12_300), compact(999_600), compact(1_240_000)]).toEqual(['950', '9,4 k', '12 k', '1 M', '1,2 M'])
  expect([compact(9440, 'en'), compact(3.2e9), compact(3.2e9, 'en')]).toEqual(['9.4k', '3,2 Md', '3.2B'])
  expect([entier(12_400), entier(12_400, 'en'), dollars(3.456), dollars(3.456, 'en'), dollars(1234, 'en')]).toEqual(['12\u00a0400', '12,400', '3,46 $', '$3.46', '$1,234'])
  expect([pourcent(50), pourcent(50, 'en')]).toEqual(['50 %', '50%'])
  expect([duree(65 * MINUTE), duree(65 * MINUTE, 'en'), duree(77 * HEURE), duree(77 * HEURE, 'en'), duree(10)]).toEqual(['1 h 05', '1h 05m', '3 j 5 h', '3d 5h', '1 min'])
  expect([dureeFine(42_000), dureeFine(187_000), dureeFine(187_000, 'en'), dureeFine(2 * HEURE)]).toEqual(['42 s', '3 min 07', '3m 07s', '2 h 00'])
  expect([chrono(247_000), chrono(HEURE + 247_000), chrono(-5)]).toEqual(['4:07', '1:04:07', '0:00'])
  expect([dateLongue(JEUDI), dateLongue(JEUDI, 'en')]).toEqual(['jeudi 31 décembre', 'Thursday, December 31'])
  expect([moment(JEUDI, JEUDI), moment(jourPlus(4, 9), JEUDI), moment(jourPlus(4, 9), JEUDI, 'en')]).toEqual(['à 15:00', 'lundi à 09:00', 'Monday at 09:00'])
  expect(['claude-opus-5-6', 'claude-haiku-4-5-20251001', 'claude-3-5-sonnet-20241022', 'us.anthropic.claude-sonnet-5-v1:0', 'maison'].map(m => nomModele(m).nom)).toEqual(['Opus 5.6', 'Haiku 4.5', 'Sonnet 3.5', 'Sonnet 5', 'maison'])
})

test('une limite dit où elle mène, sauf quand il est trop tôt pour le savoir', () => {
  const session = (percentUsed: number, resteMs: number, l: 'fr' | 'en' = 'fr') => jauges([{ kind: 'five_hour', percentUsed, resetsAt: new Date(JEUDI + resteMs).toISOString() }], JEUDI, l)[0]
  // 60 % en deux heures : plein au bout de 3 h 20, donc dans 1 h 20.
  expect(session(60, 3 * HEURE)?.rythme).toBe('À ce rythme, plein à 16:20')
  expect(session(60, 3 * HEURE, 'en')).toMatchObject({ rythme: 'At this pace, full at 16:20', valeur: '60%', reste: '3h 00m', quand: 'at 18:00' })
  expect(session(20, 2.5 * HEURE)?.rythme).toBe('À ce rythme, 40 % au reset')
  for (const j of [session(5, 4.9 * HEURE), session(1, HEURE), session(100, HEURE), session(50, -HEURE)]) expect(j?.rythme).toBe('')
})

test('le bilan additionne la journée, et ne compte rien deux fois', () => {
  let b = ajouter(BILAN_VIDE, { messages: 1, discussion: 'a' }, JEUDI)
  b = ajouter(b, { reponses: 1, travailMs: 5 * MINUTE, longueMs: 5 * MINUTE, outils: 3, fichiers: ['x', 'y'], projet: 'Recettes', ecrits: 900, cout: 0.5 }, JEUDI + 5 * MINUTE)
  b = ajouter(b, { messages: 1, discussion: 'a' }, JEUDI + HEURE)
  b = ajouter(b, { reponses: 1, travailMs: 2 * MINUTE, longueMs: 2 * MINUTE, fichiers: ['y', 'z'], projet: 'Recettes' }, JEUDI + HEURE)
  expect(jourDe(b, JEUDI)).toMatchObject({ messages: 2, reponses: 2, travailMs: 7 * MINUTE, longueMs: 5 * MINUTE, outils: 3, fichiers: 3, discussions: 1, debut: JEUDI, fin: JEUDI + HEURE, projets: { Recettes: 7 * MINUTE } })
  expect([jourDe(b, JEUDI).heures[15], jourDe(b, JEUDI).heures[16]]).toEqual([1, 1])
  // Gardé, relu, abîmé : rien ne casse.
  expect(lireBilan(JSON.parse(JSON.stringify(b)))).toEqual(b)
  expect(lireBilan({ jours: { '2026-12-31': { messages: 'x', cout: -3 }, hier: {} }, vus: 4, serie: null })).toEqual({ ...BILAN_VIDE, jours: { '2026-12-31': JOUR_VIDE } })
  expect(lireBilan(undefined)).toEqual(BILAN_VIDE)
  // Les vieux jours s'en vont.
  const tard = ajouter(b, { messages: 1 }, jourPlus(90))
  expect(Object.keys(tard.jours)).toHaveLength(1)
  const semaine = septJours(ajouter(b, { messages: 4 }, jourPlus(2)), jourPlus(3))
  expect(semaine.map(x => x.jour.messages)).toEqual([0, 0, 0, 2, 0, 4, 0])
  expect(somme(semaine.map(x => x.jour))).toMatchObject({ messages: 6, travailMs: 7 * MINUTE })
})

test('la série tient pendant un week-end de repos, pas plus', () => {
  const venir = (jours: readonly number[]) => jours.reduce((b, n) => ajouter(b, { messages: 1 }, jourPlus(n)), BILAN_VIDE)
  // Mercredi, jeudi, vendredi, puis lundi.
  const b = venir([-1, 0, 1, 4])
  expect(b.serie).toMatchObject({ jours: 4, record: 4 })
  expect([serieDe(b, jourPlus(4)), serieDe(b, jourPlus(5)), serieDe(b, jourPlus(6))]).toEqual([4, 4, 0])
  expect(venir([-1, 0, 4]).serie).toMatchObject({ jours: 1, record: 2 })
  expect(venir([1, 2, 3, 4]).serie.jours).toBe(4)
  expect(serieDe(BILAN_VIDE, JEUDI)).toBe(0)
})

test('le bilan ne fait parler que des chiffres assez gros', () => {
  const j = (plus: Partial<Jour>): Jour => ({ ...JOUR_VIDE, ...plus })
  expect(anecdotes(JOUR_VIDE)).toEqual([])
  expect(anecdotes(j({ ecrits: 45_000, lus: 30_000_000, travailMs: 50 * MINUTE, outils: 250 })).map(a => a.n)).toEqual([100, 30, 4, 250])
  const heures = Array.from({ length: 24 }, (_, h) => (h === 17 ? 9 : 1))
  expect([heurePleine(j({ messages: 32, heures })), heurePleine(j({ messages: 5, heures }))]).toEqual([17, null])
})

test('le minuteur travaille, se fige, sonne, et ne sonne pas au réveil de l’ordinateur', () => {
  const m = toucher(ARRETE, 'marche', 'classique', JEUDI)
  expect([m.phase, tourne(m), resteDe(m, JEUDI + 5 * MINUTE)]).toEqual(['travail', true, 20 * MINUTE])
  const fige = toucher(m, 'pause', 'classique', JEUDI + 5 * MINUTE)
  expect([tourne(fige), resteDe(fige, JEUDI + HEURE), sonner(fige, 'classique', JEUDI + HEURE)]).toEqual([false, 20 * MINUTE, fige])
  expect(toucher(fige, 'marche', 'classique', JEUDI + HEURE).fin).toBe(JEUDI + HEURE + 20 * MINUTE)
  expect(sonner(m, 'classique', JEUDI + 24 * MINUTE)).toBe(m)
  const pause = sonner(m, 'classique', JEUDI + 25 * MINUTE)
  expect(pause).toMatchObject({ phase: 'pause', dureeMs: 5 * MINUTE, sonneries: 1 })
  expect(sonner(pause, 'classique', JEUDI + 30 * MINUTE)).toMatchObject({ phase: 'arret', sonneries: 2 })
  expect(sonner(m, 'classique', JEUDI + 9 * HEURE)).toMatchObject({ phase: 'arret', sonneries: 0 })
  expect([toucher(m, 'passer', 'long', JEUDI).dureeMs, toucher(pause, 'passer', 'long', JEUDI).dureeMs]).toEqual([10 * MINUTE, 50 * MINUTE])
  expect(toucher(m, 'arret', 'classique', JEUDI)).toEqual(ARRETE)
})

test('les réglages du tableau se relisent, même abîmés', () => {
  expect(lireTableau(undefined)).toEqual(TABLEAU_DE_BASE)
  expect(lireTableau({ taille: 'geante', formes: { session: 'anneau', heure: 'barre', inconnue: 'barre' }, rythme: 'eternel', minuteur: { phase: 'danse', fin: 'x' }, objectifs: { liste: [{ texte: 'Ranger' }, { texte: '' }, 3] } })).toEqual({
    ...TABLEAU_DE_BASE,
    formes: { session: 'anneau' },
    objectifs: { jour: '', liste: [{ texte: 'Ranger', estFait: false }] },
  })
  const liste = [{ texte: 'a', estFait: true }, { texte: 'b', estFait: false }]
  expect(objectifsDu({ jour: 'hier', liste }, 'demain')).toEqual({ jour: 'demain', liste: [{ texte: 'b', estFait: false }] })
  expect(objectifsDu({ jour: 'hier', liste }, 'hier').liste).toBe(liste)
  expect([deplacer(['a', 'b', 'c'], 'c', -1), deplacer(['a', 'b'], 'a', -1), deplacer(['a', 'b'], 'x', 1)]).toEqual([['a', 'c', 'b'], ['a', 'b'], ['a', 'b']])
})

test('les listes de tâches se suivent, celle du moteur comme celle de l’app', () => {
  let t = avecTaches([], 'TaskCreate', { subject: 'Lire' }, { task: { id: '7' } })
  t = avecTaches(t, 'TaskCreate', { subject: 'Écrire' }, { task: { id: '8' } })
  t = avecTaches(t, 'TaskUpdate', { taskId: '7', status: 'completed' }, {})
  expect(t.map(x => `${x.nom} ${x.etat}`)).toEqual(['Lire fait', 'Écrire attente'])
  expect(avecTaches(t, 'TaskUpdate', { taskId: '8', status: 'deleted' }, {})).toHaveLength(1)
  expect(avecTaches(t, 'TodoWrite', { todos: [{ content: 'Seule', status: 'in_progress' }] }, {})).toEqual([{ id: '0', nom: 'Seule', etat: 'cours' }])
  const app = (entree: Record<string, unknown>, avant: Suivi['taches']) => avecTaches(avant, 'mcp__app__update_plan', entree, {})
  const plan = app({ items: [{ content: 'a', status: 'in_progress' }, { content: 'b', status: 'pending' }, { content: 'c', status: 'pending' }] }, [])
  expect(app({ advance: true }, plan).map(x => x.etat)).toEqual(['fait', 'cours', 'attente'])
  expect(app({ done: [1, 2], start: 3 }, plan).map(x => x.etat)).toEqual(['fait', 'fait', 'cours'])
  expect(avecTaches(plan, 'mcp__app__wrap_up', {}, {}).every(x => x.etat === 'fait')).toBe(true)
  expect(avecTaches(plan, 'Bash', {}, {})).toBe(plan)
})

test('les fichiers modifiés comptent leurs lignes, le dernier devant', () => {
  let f = avecFichier([], 'a.ts', { type: 'update', structuredPatch: [{ lines: ['+un', '+deux', '-trois', ' quatre'] }] })
  f = avecFichier(f, 'b.ts', { type: 'create', content: 'x\ny\n', structuredPatch: [] })
  f = avecFichier(f, 'a.ts', { structuredPatch: [{ lines: ['+cinq'] }] })
  expect(f).toEqual([{ nom: 'a.ts', plus: 3, moins: 1 }, { nom: 'b.ts', plus: 2, moins: 0 }])
  expect(avecFichier([], 'c.ts', undefined)).toEqual([{ nom: 'c.ts', plus: 0, moins: 0 }])
})

const TRAVAIL: Minuteur = { phase: 'travail', fin: JEUDI + 20 * MINUTE, dureeMs: 25 * MINUTE, reste: 0, sonneries: 0 }
const rien = (l: 'fr' | 'en'): Donnees => ({ langue: l, maintenant: JEUDI, accent: '#abcdef', limites: [], suivi: SUIVI_VIDE, bilan: BILAN_VIDE, tableau: TABLEAU_DE_BASE, effort: null, petits: [], sansPetits: true, records: {} })
const plein = (l: 'fr' | 'en'): Donnees => ({
  ...rien(l),
  limites: [{ kind: 'five_hour', percentUsed: 62, resetsAt: new Date(JEUDI + 2 * HEURE).toISOString() }, { kind: 'seven_day', percentUsed: 31, resetsAt: new Date(JEUDI + 50 * HEURE).toISOString() }],
  suivi: {
    contexte: { jetons: 143_000, fenetre: 200_000, pourcent: 72 },
    contenu: [{ cle: 'messages', jetons: 90_000 }, { cle: 'system_tools', jetons: 20_000 }, { cle: 'inconnu', jetons: 900 }],
    cout: 12.345,
    cache: { fin: JEUDI + 42 * MINUTE, dureeMs: HEURE },
    modele: 'claude-opus-5-6',
    travail: { depuis: JEUDI - MINUTE, ms: 3 * MINUTE },
    debut: 0,
    reponses: [{ ms: 12_000, ecrits: 800 }, { ms: 247_000, ecrits: 12_400 }, { ms: 61_000, ecrits: 3100 }],
    totaux: { nombre: 3, ms: 320_000, longueMs: 247_000, ecrits: 16_300, lus: 2_400_000 },
    messages: 18,
    outils: { Edit: 41, Bash: 23, Read: 12, mcp__serveur__chercher: 4, Grep: 3, Write: 1 },
    fichiers: Array.from({ length: 9 }, (_, i) => ({ nom: `fichier-${i}.ts`, plus: 12 * i, moins: i })),
    estPartiel: false,
    taches: [{ id: '1', nom: 'Lire', etat: 'fait' }, { id: '2', nom: 'Un nom de tâche vraiment très long, bien trop pour la place', etat: 'cours' }, { id: '3', nom: 'Finir', etat: 'attente' }],
    assistants: [{ id: 'x', nom: 'Explorer', debut: JEUDI - 3 * MINUTE }],
    git: { branche: 'main', plus: 240, moins: 31, fichiers: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] },
  },
  bilan: [-3, -2, -1, 0].reduce((b, n) => ajouter(b, { messages: 12 + n, travailMs: (40 + 9 * n) * MINUTE, cout: 1.5, ecrits: 30_000, tours: 2, reponses: 9 }, jourPlus(n)), BILAN_VIDE),
  tableau: { ...TABLEAU_DE_BASE, minuteur: TRAVAIL, objectifs: { jour: '2026-12-31', liste: [{ texte: 'Ranger le bureau', estFait: true }, { texte: 'Finir la page', estFait: false }] } },
  effort: 'high',
  petits: [{ id: 'p', nom: 'La cabane', etat: 'attente' } as never],
  sansPetits: false,
  records: { pong: 3, pluie: 120 },
})
const TOUTES = Object.keys(INFOS)

test('chaque info sait quoi dire, avec ou sans chiffres, dans les deux langues', () => {
  for (const d of [rien('fr'), rien('en'), plein('fr'), plein('en'), { ...plein('fr'), suivi: { ...plein('fr').suivi, debut: JEUDI - 5000 } }]) {
    for (const cle of TOUTES) {
      const m = mesureDe(cle, d)
      const textes = [m.nom, m.valeur, ...m.lignes.flatMap(l => [l.texte, l.valeur]), ...m.actions.flatMap(a => [a.texte, a.valeur]), ...m.histo.map(h => h.nom)]
      expect([cle, textes.filter(t => /undefined|NaN|Infinity|null|[{}]/.test(t))]).toEqual([cle, []])
      expect([cle, m.valeur !== '', m.valeur.length <= 9, m.lignes.length + m.actions.length > 0]).toEqual([cle, true, true, true])
      for (const n of [m.part, ...m.suite, ...m.histo.map(h => h.h)]) expect([cle, n >= 0 && n <= 1]).toEqual([cle, true])
      expect([cle, hauteurDetail(m) <= DETAIL.hMax]).toEqual([cle, true])
      // Ce que le dessin reçoit doit passer tel quel d'un programme à l'autre.
      expect(JSON.parse(JSON.stringify(m))).toEqual(m)
    }
  }
  const dit = (cle: string, l: 'fr' | 'en' = 'fr') => mesureDe(cle, plein(l)).valeur
  expect(['session', 'contexte', 'cache', 'jetons', 'cout', 'modele', 'reponse', 'outils', 'fichiers', 'taches', 'git', 'minuteur', 'objectifs', 'serie', 'records', 'heure'].map(c => dit(c))).toEqual(['62 %', '72 %', '42 min', '3,1 k', '12,35 $', 'Opus', '1:01', '84', '9', '1/3', '7', '20:00', '1/2', '4 j', '2/4', '15:00'])
  expect(['session', 'jetons', 'cout', 'serie', 'travail'].map(c => dit(c, 'en'))).toEqual(['62%', '3.1k', '$12.35', '4d', '44 min'])
  // Ce que le moteur ne dit pas encore s'écrit « – », jamais zéro.
  expect(['contexte', 'cout', 'modele', 'reponse', 'jetons', 'taches', 'git', 'petits'].map(c => mesureDe(c, rien('fr')).valeur)).toEqual(Array.from({ length: 8 }, () => '–'))
})

test('une horloge avance toute seule, sans rien demander au mod', () => {
  const d = plein('fr')
  const minuteur = mesureDe('minuteur', d)
  expect(enDirect(minuteur, JEUDI + 19 * MINUTE, 'fr').valeur).toBe('1:00')
  expect(enDirect(minuteur, JEUDI + 21 * MINUTE, 'fr')).toEqual({ valeur: '0:00', part: 0 })
  expect(enDirect(mesureDe('heure', d), JEUDI + 7 * MINUTE, 'fr').valeur).toBe('15:07')
  expect(enDirect(mesureDe('cache', d), JEUDI + HEURE, 'fr')).toEqual({ valeur: 'froid', part: 0 })
  expect(enDirect(mesureDe('reponse', { ...d, suivi: { ...d.suivi, debut: JEUDI } }), JEUDI + 65_000, 'fr').valeur).toBe('1:05')
})

test('rien ne tourne quand rien n’avance, et les heures ne battent pas chaque seconde', () => {
  const pas = (infos: readonly string[], d = plein('fr')) => pasDe(infos.map(c => mesureDe(c, d)))
  expect([pas(INFOS_DE_BASE), pas([]), pas(['outils', 'objectifs'])]).toEqual([Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY])
  expect([pas(['session', 'heure']), pas(['cache']), pas(['heure', 'minuteur']), pas(['minuteur'], rien('fr'))]).toEqual([10_000, 10_000, 1000, Number.POSITIVE_INFINITY])
})

test('le tableau plein laisse leur place aux petits, à toutes les tailles', () => {
  for (const taille of ['petite', 'normale'] as const) {
    for (const fois of [0.65, 1, 1.55]) {
      for (const colonnes of [60, 75, 82, 100, 160]) {
        const places = (infos: readonly string[]) => placesDe(colonnes, ranger(infos.map(c => mesureDe(c, plein('fr'))), taille, largeurMax(colonnes)).l, ECHELLE * fois, fois).length
        expect(places(TOUTES) >= places(INFOS_DE_BASE) - 1).toBe(true)
      }
    }
  }
})

test('chaque info a sa place, sans sortir ni se toucher, et tout se retrouve', () => {
  const listes = [INFOS_DE_BASE, TOUTES, [...TOUTES].reverse(), ['heure'], [], ...Object.values(TABLEAUX).map(t => t.infos)]
  for (const taille of ['petite', 'normale'] as const) {
    for (const colonnes of [0, 60, 82, 120, 300]) {
      for (const infos of listes) {
        const m = infos.map(c => mesureDe(c, plein('fr')))
        const large = largeurMax(colonnes)
        const r = ranger(m, taille, large)
        // Toutes là, à la fois : rien ne se cache derrière un bouton.
        expect(r.cases.map(c => c.rang).sort((a, b) => a - b)).toEqual(m.map((_, i) => i))
        expect(r.l <= large + 0.01).toBe(true)
        for (const [i, a] of r.cases.entries()) {
          expect(a.x >= 0 && a.x + a.l <= r.l - BORD + 0.01 && a.y >= -0.01 && a.y + a.h <= r.h + 0.01).toBe(true)
          expect(a.l >= largeurDe(m[a.rang] as Mesure, taille) - 0.01).toBe(true)
          for (const b of r.cases.slice(i + 1)) expect(a.x + a.l <= b.x + 0.01 || b.x + b.l <= a.x + 0.01 || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01).toBe(true)
        }
        // Le détail tient dans la zone, même quand la fenêtre est basse ; ses actions restent cliquables.
        const zone = zoneDe(r, m)
        for (const x of m) {
          for (const h of [zone.h, 12]) {
            const c = r.cases.find(k => m[k.rang] === x) as { y: number; h: number }
            const plan = planDetail(x, { l: zone.l, h }, r, r.h - c.y - c.h)
            expect(plan.x >= 0 && plan.y >= -0.01 && plan.x + plan.l <= zone.l + 0.01 && plan.y + plan.h <= h + 0.01).toBe(true)
            expect(plan.actions).toHaveLength(x.actions.length)
            for (const a of plan.actions) for (const l of plan.lignes) expect(l.y + l.h <= a.y + 0.01).toBe(true)
          }
        }
      }
    }
  }
  // Les deux jauges d'aujourd'hui ne prennent pas plus de place qu'avant.
  expect(ranger(INFOS_DE_BASE.map(c => mesureDe(c, plein('fr'))), 'normale', 32).l).toBeLessThan(9.5)
})

test('beaucoup d’infos montent, puis s’élargissent, puis rapetissent ; jamais plus haut que la fenêtre', () => {
  const tout = TOUTES.map(c => mesureDe(c, plein('fr')))
  for (const [colonnes, rangees] of [[60, 14], [82, 16], [110, 24], [160, 40]] as const) {
    const choix = choisir(tout, 'normale', { mini: largeurMax(colonnes), maxi: colonnes * 0.5, haut: rangees * 0.7, plafond: rangees })
    const r = ranger(tout, choix.taille, choix.large)
    expect([r.cases.length, r.h <= rangees, r.l <= colonnes * 0.5]).toEqual([tout.length, true, true])
  }
  // La place ne manque pas : la taille choisie est gardée.
  expect(choisir(tout, 'normale', { mini: 27, maxi: 80, haut: 28, plafond: 40 }).taille).toBe('normale')
  // Ajouter une info ne change pas la rangée du bas de place.
  const deux = ranger(tout.slice(0, 2), 'normale', 12)
  const quatre = ranger(tout.slice(0, 4), 'normale', 12)
  expect(quatre.cases.slice(0, 2).map(c => (quatre.h - c.y).toFixed(2))).toEqual(deux.cases.map(c => (deux.h - c.y).toFixed(2)))
  expect(quatre.h > deux.h).toBe(true)
})

test('tous les textes du tableau ont leur anglais', () => {
  const textes = [
    ...Object.values(INFOS).flatMap(i => [i.nom, i.aide]),
    ...Object.values(GROUPES_INFOS),
    ...Object.values(NOMS_FORMES),
    ...Object.values(TABLEAUX).map(t => t.nom),
    ...Object.values(RYTHMES).map(r => r.nom),
    ...Object.values(ANNONCES).flat(),
    ...JOURS,
  ]
  expect(textes.filter(t => EN[t] === undefined)).toEqual([])
  // Un mot resté en français se voit : les deux langues diraient la même chose avec un accent ou une apostrophe.
  for (const d of [rien, plein]) {
    for (const cle of TOUTES) {
      const [fr, en] = [mesureDe(cle, { ...d('fr'), suivi: { ...d('fr').suivi, taches: [] } }), mesureDe(cle, { ...d('en'), suivi: { ...d('en').suivi, taches: [] } })]
      const textes = (m: typeof fr) => [...m.lignes, ...m.actions].map(l => l.texte)
      expect(textes(en).filter(t => textes(fr).includes(t) && /[À-ÿ’]/.test(t))).toEqual([])
    }
  }
  for (const [cle, i] of Object.entries(INFOS)) for (const f of i.formes) expect(formeDe(cle, { [cle]: f })).toBe(f)
  expect(formeDe('heure', { heure: 'barre' })).toBe('chiffre')
})

// --- Dans l'app, à la souris. Les réglages et le bilan sont dans `reglages-tableau.test.tsx`.

test('un clic ouvre le détail de l’info touchée, un autre le referme', async ($, on) => {
  discussion(on, 'a', avecInfos(['session', 'semaine', 'heure']))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  await $.session.start(depart('/home/lea/recettes'))
  const ui = await $.ui.mount(FLOTTE)
  const compteur = await ui.find({ type: 'Client', key: 'compteur' })
  const { width: l, height: h } = compteur?.props as { width: number; height: number }
  await etendre(ui, l, h)
  const clic = async (x: number, y = h - 2) => {
    await ui.pointer({ type: 'down', x, y, button: 'left', in: 'compteur' })
    await ui.advance(900)
  }
  const repos = await lus(ui)
  expect(repos.slice(0, 4)).toEqual(['⏳', '50%', '📅', '–'])
  // De droite à gauche : l'heure, la semaine, la session.
  const detail = async () => (await lus(ui)).slice(repos.length)
  await clic(l - 12)
  expect((await detail()).slice(0, 4)).toEqual(['Session', '50 %', 'Reset dans 2 h 00', expect.stringMatching(/^à \d\d:\d\d$/)])
  await clic(l - 8)
  expect((await detail()).slice(0, 3)).toEqual(['Semaine', '–', 'Reset inconnu'])
  await clic(l - 8)
  expect(await lus(ui)).toEqual([...repos, 'Semaine'])
  // Au survol, juste son nom.
  await ui.pointer({ type: 'move', x: l - 3, y: h - 1, in: 'compteur' } as never)
  expect((await lus(ui)).at(-1)).toBe('Heure')
  await ui.pointer({ type: 'leave', x: 0, y: 0, in: 'compteur' } as never)
  expect(await lus(ui)).toEqual(repos)
  await ui.unmount()
})

for (const taille of ['petite', 'normale'] as const) {
  test(`toutes les infos à la fois, taille ${taille} : on les retrouve toutes, et chaque détail s’ouvre`, async ($, on) => {
    const { bilan, tableau, records } = plein('fr')
    const ici = new Date('2027-01-01T10:00:00Z').getTime()
    const objectifs = { ...tableau.objectifs, jour: Object.keys(ajouter(BILAN_VIDE, {}, ici).jours)[0] }
    discussion(on, 'a', avecInfos(TOUTES, [['bilan', bilan], ['records', records], ['tableau', { ...tableau, taille, objectifs, minuteur: { ...TRAVAIL, fin: ici + 9 * MINUTE } }]]))
    on('session.measure', (_, e) => ({ changed: e.changed }))
    on('prompt.submit', (_, e) => ({ text: e.text }))
    on('turn.complete', () => ({ text: '' }))
    on('tool.call', () => ({ result: {}, text: 'ok' }) as never)
    on('agent.list', () => ({ value: [{ id: 'x', description: 'Explorer', status: 'running', startTime: ici - MINUTE }] }) as never)
    on('session.cwd', () => ({ value: '/r' }))
    on('session.model', () => ({ value: 'claude-opus-5-6' }))
    on('vcs.detect', () => ({ vcs: 'git', root: '/r', mainRoot: null, revision: null, branch: 'main', defaultBranch: null, remote: null }))
    on('vcs.diff', () => ({ base: 'x', files: [{ path: 'a/b.md', renamedFrom: null, added: 3, removed: 1, isBinary: false, isUntracked: false }] }))
    await $.session.start(depart('/home/lea/recettes'))
    await $.prompt.submit({ text: 'bonjour', origin: { kind: 'composer' }, wait: false } as never)
    await $.session.measure({ context: { tokens: 50_000, window: 200_000, percent: 25 }, cost: { usd: 1.5 }, promptCache: { isWarm: true, expiresAt: ici + HEURE, ttl: '1h' }, rateLimits: [], changed: ['context'] } as never)
    await $.tool.call({ tool: 'TodoWrite', tool_use_id: 't1', todos: [{ content: 'Un nom de tâche vraiment très long, bien trop pour la place', status: 'in_progress' }] } as never)
    await $.tool.call({ tool: 'Edit', tool_use_id: 't2', file_path: '/r/a.md' } as never)
    await $.turn.complete({ answer: '', turnId: 'r1', reason: 'answer', isAborted: false, durationMs: 65_000 } as never)
    const ui = await $.ui.mount(FLOTTE)
    const { width, height } = (await ui.find({ type: 'Client', key: 'compteur' }))?.props as { width: number; height: number }
    const [l, h] = [Math.round(width), Math.round(height)]
    await etendre(ui, l, h)
    // Sans attendre les glissades : l'app sait demander moins de mouvement.
    await ui.setMotionReduced(true)
    const { mesures, large } = (await ui.find({ type: 'Client', key: 'compteur' }))?.props.props as { mesures: Mesure[]; large: number }
    expect(mesures.filter(m => m.valeur === '–').map(m => m.cle)).toEqual(['semaine'])
    const r = ranger(mesures, taille, large)
    expect(r.cases).toHaveLength(TOUTES.length)
    const clic = async (x: number, y: number) => {
      await ui.pointer({ type: 'down', x: Math.floor(x), y: Math.floor(y), button: 'left', in: 'compteur', fine: { x, y } } as never)
      await ui.advance(80)
    }
    const ouverts: string[] = []

    for (const c of r.cases) {
      await clic(l - r.l + c.x + c.l / 2, h - r.h + c.y + c.h / 2)
      ouverts.push((await lus(ui)).find(t => mesures.some(m => m.nom === t)) ?? '')
      await clic(l - r.l + c.x + c.l / 2, h - r.h + c.y + c.h / 2)
      await ui.advance(600)
    }
    expect(ouverts).toEqual(r.cases.map(c => mesures[c.rang]?.nom ?? ''))
    expect((await ui.findAll({ type: 'Box', in: 'compteur' })).length).toBeLessThan(170)
    await ui.unmount()
  })
}
