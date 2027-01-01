import { expect, test } from 'claude-code/testing'

import { pixels } from '../hooks/bot'
import { BRUITS, bruitDe, estBruit } from '../hooks/bruits'
import { deFamille, estGadget, type Gadget, GADGETS, NOMS_FAMILLES, NOMS_GADGETS } from '../hooks/gadgets'
import { FAMILLES } from '../hooks/gadgets-outils'
import { aUnSens, avancerJeu, choisirRetour, echelleAvec, lancer, loinDe, type Retour, RETOURS, vueDe } from '../hooks/jeu'
import { EN } from '../hooks/langues/en'
import { echelleSure, PIXEL, TAILLE } from '../hooks/marche'
import { type Case, casesDe, grilleDe, menuDe } from '../hooks/menu'
import { enLignes, PHRASES } from '../hooks/paroles'
import { envie, gout, type Moment, retenir, selonGout } from '../hooks/spontane'
import { NOMS_VOYAGES, voyageDe } from '../hooks/voyages'
import { bruits, depart, discussion, FLOTTE, LIBRE } from './aide'

const dessin = (pose: Retour | Gadget, depuis: number, plus: Record<string, unknown> = {}) => pixels({ pose, t: depuis + 5000, depuis, ...plus } as never, {} as never)
const suite = (graine: number) => () => (graine = (graine * 16807) % 2147483647) / 2147483647
const moment = (m: Partial<Moment>): Moment => ({ humeur: 'repos', geste: 'pense', effort: 'medium', temperament: 'normal', depuisMs: 60_000, dernierMs: 600_000, labeurMs: 0, heure: 14, recents: [], objets: NOMS_GADGETS, ...m })

test('les objets : trente de plus, rangés en rayons qui tiennent dans le plus petit menu', () => {
  expect(NOMS_GADGETS.length >= 30).toBe(true)
  for (const f of NOMS_FAMILLES) {
    expect(deFamille(f).length >= 4 && deFamille(f).length <= 7).toBe(true)
    expect(EN[FAMILLES[f].nom]).toBeDefined()
  }
  expect(new Set(NOMS_GADGETS.map(g => GADGETS[g].signe)).size).toBe(NOMS_GADGETS.length)
  for (const g of NOMS_GADGETS) expect([g, GADGETS[g].nom.length <= 7, (EN[GADGETS[g].nom] ?? 'sans anglais').length <= 7]).toEqual([g, true, true])
})

test('chaque objet reste léger, près de lui, part du repos et y revient', () => {
  const nu = dessin('repos' as never, 3000).length
  const rates: string[] = []

  for (const g of NOMS_GADGETS) {
    for (let d = 0; d <= GADGETS[g].dureeMs; d += 40) {
      const p = dessin(g, d)

      if (p.length > 130) rates.push(`${g} à ${d} ms : ${p.length} carrés`)
      if (p.some(([x, y, l, h]) => ![x, y, l, h].every(Number.isFinite) || l < 0 || h < 0)) rates.push(`${g} à ${d} ms : un carré impossible`)
      if (p.some(([, y, , h]) => y + h > 16.6)) rates.push(`${g} à ${d} ms : passe sous la barre`)
    }
    // À peine sorti, et presque rangé : pas d'apparition sèche.
    for (const d of [0, GADGETS[g].dureeMs]) if (dessin(g, d).length > nu + 4) rates.push(`${g} : apparition sèche à ${d} ms`)
  }
  expect(rates).toEqual([])
})

test('à toutes les tailles, l’objet reste dans la fenêtre', () => {
  // Ceux-là sortent du cadre exprès : il est éjecté, une brique tombe du ciel, la boule pend au plafond.
  const expres: readonly Gadget[] = ['bouton', 'chantier', 'disco']
  const rates: string[] = []

  for (const g of NOMS_GADGETS) {
    for (const rows of [7, 14])
      for (const voulue of [0.65, 1, 1.55]) {
        const s = echelleSure(voulue, { columns: 60, rows })
        let avant = s

        for (let d = 0; d <= GADGETS[g].dureeMs; d += 80) {
          const e = echelleAvec(g, d, s, rows)
          const haut = Math.min(...dessin(g, d).map(([, y]) => y))
          if (!expres.includes(g) && rows - (TAILLE.h - haut * PIXEL.h) * e < -0.75) rates.push(`${g} dépasse en haut, ${rows} lignes, taille ${voulue}`)
          if (Math.abs(e - avant) > 0.25 || e > s + 0.001) rates.push(`${g} change de taille d'un coup`)
          avant = e
        }
        if (Math.abs(echelleAvec(g, 0, s, rows) - s) + Math.abs(echelleAvec(g, GADGETS[g].dureeMs, s, rows) - s) > 0.001) rates.push(`${g} ne reprend pas sa taille`)
        if (rows === 14 && avant !== s) rates.push(`${g} rapetisse sans raison`)
      }
  }
  expect([...new Set(rates)]).toEqual([])
})

test('ce qu’il dit d’un objet ou d’un retour : plusieurs phrases, en deux langues, qui tiennent dans la bulle', () => {
  const vues = new Set<string>()

  for (const cle of [...NOMS_GADGETS, ...NOMS_VOYAGES]) {
    expect(PHRASES[cle].length >= 4).toBe(true)
    for (const p of PHRASES[cle]) {
      expect([p, vues.has(p), EN[p] !== undefined]).toEqual([p, false, true])
      vues.add(p)
      for (const texte of [p, EN[p] ?? '']) expect(enLignes(texte, 34).split('\n').length <= 2).toBe(true)
    }
    expect(estBruit(cle)).toBe(true)
    expect(bruitDe('repos', cle, true)).toBe(cle)
  }
  for (const v of NOMS_VOYAGES) expect(BRUITS).toContain(v)
})

test('il sort l’objet du moment : la loupe quand il cherche, le chantier quand il construit, le café après l’effort', () => {
  const travail = { humeur: 'travail' } as const
  expect(gout('loupe', moment({ ...travail, geste: 'cherche' })) > 0).toBe(true)
  expect(gout('loupe', moment({ ...travail, geste: 'ecrit' }))).toBe(0)
  expect(gout('chantier', moment({ ...travail, geste: 'commande', effort: 'high' })) > gout('chantier', moment({ ...travail, geste: 'commande', effort: 'low' }))).toBe(true)
  expect(gout('chantier', moment({}))).toBe(0)
  const cafe = (labeurMs: number, heure = 15) => gout('cafe', moment({ ...travail, geste: 'ecrit', labeurMs, heure }))
  expect(cafe(600_000) >= 5 * cafe(0)).toBe(true)
  expect(cafe(0, 8) > cafe(0, 15)).toBe(true)
  expect(gout('moutons', moment({ humeur: 'dodo' })) > 0).toBe(true)
  // Jamais un de ceux qu'il vient d'avoir ; il y a toujours de quoi faire.
  for (const m of [moment({}), moment({ humeur: 'attente' }), moment({ humeur: 'fini' }), ...(['pense', 'cherche', 'ecrit', 'commande'] as const).map(geste => moment({ ...travail, geste }))]) {
    const hasard = suite(7)
    const vus = new Set<Gadget>()
    let recents: Gadget[] = []

    for (let i = 0; i < 300; i++) {
      const g = selonGout({ ...m, recents }, hasard)
      if (g === null) continue
      expect(recents.slice(-2)).not.toContain(g)
      expect(gout(g, m) > 0).toBe(true)
      recents = retenir(recents, g)
      vus.add(g)
    }
    expect([m.humeur, m.geste, vus.size >= 4]).toEqual([m.humeur, m.geste, true])
  }
})

test('entre deux objets, il laisse du temps', () => {
  const toujours = () => 0
  expect(envie(moment({}), toujours)).not.toBe(null)
  expect(envie(moment({ dernierMs: 60_000 }), toujours)).toBe(null)
  expect(envie(moment({ depuisMs: 3000 }), toujours)).toBe(null)
  expect(envie(moment({ humeur: 'travail', effort: 'max', dernierMs: 120_000 }), toujours)).toBe(null)
  expect(envie(moment({ humeur: 'recu' }), toujours)).toBe(null)
  expect(envie(moment({}), () => 0.9)).toBe(null)
})

test('après un vol, il ne rentre pas deux fois de la même façon', () => {
  const hasard = suite(11)
  const vus: Retour[] = []
  const suivis = Array.from({ length: 200 }, () => choisirRetour(vus, hasard))
  suivis.forEach((r, i) => expect(suivis.slice(Math.max(0, i - 8), i)).not.toContain(r))
  expect(new Set(suivis).size).toBe(RETOURS.length)
  expect(RETOURS.length >= 15).toBe(true)
})

for (const [elan, x, vx, vy] of [['vers la droite', 60, 20, -45], ['vers la gauche', 8, -10, 0], ['du bord', 70, 30, 20]] as const)
  test(`lancé ${elan}, chaque retour ramène chez eux le grand et les petits, à toutes les tailles, et reste léger`, () => {
    const r = { columns: 82, rows: 14 }
    const rates: string[] = []
    const chezEux = [[1, 1], [1, 0.65], [1, 1.55], [22, 0.45], [30, 0.7], [20, 0.29]].map(([x = 0, s = 1]) => ({ x, s, sol: () => r.rows - TAILLE.h * s }))

    for (const retour of RETOURS)
      for (const chez of chezEux) {
        const { s, x: la } = chez
        let j = lancer({ x, y: 3, s }, vx, vy, retour)
        let duree = 0

        for (;;) {
          const apres = avancerJeu(j, r, 40, chez)
          if (apres === null) break
          const ici = vueDe(apres.pos, apres.mode, r)
          if (ici.y < 0 || ici.y + TAILLE.h * ici.s > r.rows + 0.01 || ici.x < 0) rates.push(`${retour} (${apres.mode}) à ${apres.t} ms : hors du cadre`)
          const miroir = aUnSens(apres.mode) && ici.x < la
          const carres = dessin(apres.mode as Retour, apres.t, { loin: loinDe(apres, ici, miroir) })
          if (carres.length > 130) rates.push(`${retour} (${apres.mode}) à ${apres.t} ms : ${carres.length} carrés`)
          if (carres.some(c => !c.slice(0, 4).every(v => Number.isFinite(v)) || (c[2] as number) < 0 || (c[3] as number) < 0)) rates.push(`${retour} à ${apres.t} ms : un carré impossible`)
          j = apres
          duree += 40
          if (duree > 16_000) break
        }
        if (Math.abs(j.pos.x - la) > 6) rates.push(`${retour} : finit à ${j.pos.x}, chez lui c'est ${la}`)
        if (duree > 11_500) rates.push(`${retour} : ${duree} ms pour rentrer`)
      }
    for (const v of NOMS_VOYAGES) expect(voyageDe(v).dureeMs <= 4000).toBe(true)
    expect([...new Set(rates)]).toEqual([])
  })

test('le menu : tout d’un coup d’œil, un objet à deux clics au plus', () => {
  const v = LIBRE

  for (const [r, s] of [[{ columns: 82, rows: 14 }, 1], [{ columns: 82, rows: 14 }, 0.65], [{ columns: 82, rows: 14 }, 1.55], [{ columns: 60, rows: 7 }, 1]] as const) {
    const grand = { x: 1, y: r.rows - TAILLE.h * s, s }
    const places = grilleDe(grand, r, 'objets')?.places ?? 0
    const accueil = casesDe('objets', { ...v, places, derniers: ['yoga', 'piment'] })
    // Dans une toute petite fenêtre, il faut des flèches.
    expect(menuDe(grand, r, 'objets', accueil.length, 0)?.fleches === null || r.rows < 14).toBe(true)
    expect(accueil[0]?.estHasard).toBe(true)
    // Ceux que tu viens de lui donner sont devant.
    expect(accueil[1]?.objet).toBe('yoga')
    const rayons = accueil.flatMap(c => (c.rayon === undefined || c.rayon === null ? [] : [c.rayon]))
    expect(rayons).toEqual(NOMS_FAMILLES)
    const ranges = rayons.flatMap(rayon => {
      const cases = casesDe('objets', { ...v, places, rayon })
      expect(cases[0]?.rayon).toBe(null)
      expect(menuDe(grand, r, 'objets', cases.length, 0)?.fleches === null || r.rows < 14).toBe(true)

      return cases.flatMap(c => (c.objet === undefined ? [] : [c.objet]))
    })
    expect([...ranges].sort()).toEqual([...NOMS_GADGETS].sort())
    for (const c of accueil) expect([c.nom, EN[c.nom] !== undefined]).toEqual([c.nom, true])
  }
  expect(estGadget('constructor')).toBe(false)
})

test('au clic : un rayon, un objet, puis au hasard ; le dernier donné reste devant', async ($, on) => {
  const magasin = new Map<string, unknown>()
  discussion(on, 'a', magasin)
  await $.session.start(depart('C:\\Projets\\Recettes'))
  const ui = await $.ui.mount(FLOTTE)
  const r = { columns: 82, rows: 14 }
  await ui.resize({ ...r, in: 'mascotte' })
  await ui.advance(200)
  const grand = { x: 1, y: r.rows - TAILLE.h, s: 1 }
  const v = { ...LIBRE, places: grilleDe(grand, r, 'objets')?.places ?? 0 }
  const souris = (type: 'down' | 'up', x: number, y: number, button: 'left' | 'right' = 'left') => ui.pointer({ type, x, y, button, in: 'mascotte' } as never)
  const textes = async () => (await ui.findAll({ type: 'Text', in: 'mascotte' })).map(x => x.text.replace(/\n/g, ' '))
  const ouvrir = async () => {
    await souris('down', 8, 11, 'right')
    await souris('up', 8, 11, 'right')
    await ui.advance(200)
  }
  const choisir = async (cases: Case[], cle: string) => {
    const c = menuDe(grand, r, 'objets', cases.length, 0)?.cases.find(x => cases[x.rang]?.cle === cle)
    await souris('down', (c?.x ?? 0) + 3, (c?.y ?? 0) + 1)
    await souris('up', (c?.x ?? 0) + 3, (c?.y ?? 0) + 1)
    await ui.advance(300)
  }
  await ouvrir()
  expect(await textes()).toContain('Hasard')
  await choisir(casesDe('objets', v), 'rayon-cosy')
  expect(await textes()).toContain('Retour')
  await choisir(casesDe('objets', { ...v, rayon: 'cosy' }), 'retour')
  expect(await textes()).toContain('Cosy')
  await choisir(casesDe('objets', v), 'rayon-cosy')
  await choisir(casesDe('objets', { ...v, rayon: 'cosy' }), 'yoga')
  expect((await textes()).some(t => PHRASES.yoga.includes(t))).toBe(true)
  expect(bruits).toContain('sons/yoga.wav')
  await ui.advance(7000)
  for (let i = 0; i < 500 && !magasin.has('derniers-objets'); i++) await Promise.resolve()
  expect([...magasin.entries()].filter(([k]) => /vu|derniers/.test(k))).toEqual([['menu-vu', true], ['derniers-objets', ['yoga']]])
  await ouvrir()
  expect(await textes()).toContain('Yoga')
  // Tiré au sort : n'importe lequel, mais pas celui qu'il vient d'avoir, et les tiens restent devant.
  await choisir(casesDe('objets', { ...v, derniers: ['yoga'] }), 'hasard')
  const dits = await textes()
  const tire = NOMS_GADGETS.find(g => PHRASES[g].some(p => dits.includes(p)))
  expect(tire !== undefined && tire !== 'yoga').toBe(true)
  expect(magasin.get('derniers-objets')).toEqual(['yoga'])
  await ui.unmount()
})
