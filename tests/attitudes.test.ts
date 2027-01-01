import { expect, test } from 'claude-code/testing'

import { type Acte, ACTE, choisirVariante, CLASSIQUE, entrer, estEnPassage, type Situation, suivreActe, VARIANTES, varianteDe, type Variante, vueActe } from '../hooks/attitudes'
import { dessin, trait } from '../hooks/attitudes/outils'
import { type Allure, ALLURE_EFFORT, pixels, type Vue } from '../hooks/bot'
import { TEMPERAMENTS } from '../hooks/temperaments'
import type { Geste, Humeur, Temperament } from '../types'

const HUMEURS: readonly Humeur[] = ['repos', 'recu', 'travail', 'attente', 'fini', 'dodo']
const GESTES: readonly Geste[] = ['pense', 'cherche', 'ecrit', 'commande']
const CARACTERES: readonly Temperament[] = ['calme', 'rieur', 'gentil', 'violent']
const SITUATION: Situation = { pose: 'repos', geste: 'pense', temperament: 'normal', effort: 'medium' }

/** Un hasard qui se rejoue à l'identique. */
const des = (graine: number) => () => {
  graine = (graine * 16_807) % 2_147_483_647

  return graine / 2_147_483_647
}
const vueDe = (v: Variante, t: number, plus: Partial<Vue> = {}): Vue => ({ pose: v.pose, geste: v.geste ?? 'pense', t, depuis: t, variante: v.cle, effort: v.efforts?.[0] ?? 'medium', ...plus })
const dureeDe = (v: Variante) => v.boucleMs ?? 8000

test('il y a de quoi varier dans chaque humeur, pour chaque geste et chaque caractère', () => {
  expect(new Set(VARIANTES.map(v => v.cle)).size).toBe(VARIANTES.length)
  const communes = (pose: Humeur, geste?: Geste) => VARIANTES.filter(v => v.pose === pose && v.temperaments === undefined && v.efforts === undefined && (geste === undefined || v.geste === geste)).length
  expect(HUMEURS.map(h => communes(h) >= 3)).toEqual(HUMEURS.map(() => true))
  expect(GESTES.map(g => communes('travail', g) >= 3)).toEqual(GESTES.map(() => true))
  for (const c of CARACTERES) expect(HUMEURS.filter(h => !VARIANTES.some(v => v.pose === h && v.temperaments?.includes(c) === true))).toEqual([])
  expect(VARIANTES.filter(v => v.efforts?.includes('max') === true).length >= 3).toBe(true)
})

test('chaque attitude reste légère, entière, et au-dessus du sol', () => {
  const soucis = VARIANTES.flatMap(v =>
    Array.from({ length: 130 }, (_, i) => (i * dureeDe(v)) / 130).flatMap(t => {
      const d = pixels(vueDe(v, t), { temperament: v.temperaments?.[0] ?? 'normal' })
      // Un caractère y ajoute ses propres traits : sourcils, veine, bouche.
      const limite = (v.efforts?.includes('max') === true ? 90 : 60) + (v.temperaments === undefined ? 0 : 10)
      const estBon = d.every(([x, y, l, h, c]) => [x, y, l, h].every(Number.isFinite) && l >= 0 && h >= 0 && x > -6 && x + l < 36 && y + h < 16.6 && /^(#[0-9a-f]{6}|rgba?\([\d., ]+\))$/.test(c))

      return estBon && d.length < limite ? [] : [`${v.cle} à ${Math.round(t)} ms, ${d.length} rectangles`]
    }),
  )
  expect(soucis).toEqual([])
})

/** Le plus court trajet d'un sommet à l'autre, parmi ceux qui se voient. */
function plusBref(suite: number[], pas: number): number {
  let [bref, sommet, sens] = [Infinity, -1, 0]
  suite.forEach((v, i) => {
    const avant = suite[i - 1] ?? v
    const vers = Math.abs(v - avant) < 1e-6 ? 0 : Math.sign(v - avant)
    if (vers === sens) return
    if (sommet >= 0 && vers !== 0 && Math.abs(avant - (suite[sommet] ?? 0)) > 0.25) bref = Math.min(bref, (i - 1 - sommet) * pas)
    // Après une pause, ou un saut d'une image à l'autre, on repart de zéro.
    sommet = vers === 0 || sens === 0 || Math.abs(v - avant) > 0.9 ? -1 : i - 1
    sens = vers
  })

  return bref
}

test('aucun balancement n’est trop vif pour douze images par seconde', () => {
  const soucis = VARIANTES.flatMap(v => {
    const vitesse = (v.pose === 'travail' ? ALLURE_EFFORT[v.efforts?.at(-1) ?? 'medium'] : 1) * TEMPERAMENTS[v.temperaments?.[0] ?? 'normal'].tempo
    const allures = Array.from({ length: dureeDe(v) / 10 }, (_, i) => v.allure(i * 10 * vitesse, i * 10))
    const mesures: [string, number[]][] = [
      ...(['dx', 'dy', 'rx', 'ry', 'gauche', 'droit', 'antenne'] as const).map((k): [string, number[]] => [k, allures.map(a => a[k] ?? 0)]),
      // Étiré d'un dixième, le haut de sa tête bouge d'un carré.
      ...(['large', 'haut'] as const).map((k): [string, number[]] => [k, allures.map(a => 11 * (a[k] ?? 1))]),
      ...[0, 1, 2, 3].map((n): [string, number[]] => [`patte ${n}`, allures.map(a => a.pattes?.[n] ?? 0)]),
    ]

    return mesures.flatMap(([quoi, suite]) => (plusBref(suite, 10) < 150 ? [`${v.cle}, ${quoi} : ${plusBref(suite, 10)} ms`] : []))
  })
  expect(soucis).toEqual([])
})

test('tout commence et finit au repos, les mains vides', () => {
  const neutre = (pose: Humeur, geste: Geste, effort: Vue['effort'], variante: string) => JSON.stringify(pixels({ pose, geste, t: 900, depuis: 900, variante, part: 0, effort: effort ?? 'medium' }))
  for (const v of VARIANTES) {
    const effort = v.efforts?.[0] ?? 'medium'
    expect(neutre(v.pose, v.geste ?? 'pense', effort, v.cle)).toBe(neutre(v.pose, v.geste ?? 'pense', effort, CLASSIQUE))
  }
  expect(entrer({ dy: -4, haut: 1.4, tour: 2, sourit: true, pattes: [2, 0, 0, 2] }, 0.5)).toEqual({ dy: -2, haut: 1.2, tour: 1, sourit: false, estSonne: false, pattes: [1, 0, 0, 1] })
  // Entièrement dedans, rien n'est retouché.
  expect(pixels({ pose: 'repos', t: 700, part: 1 })).toEqual(pixels({ pose: 'repos', t: 700 }))
})

test('un tour qui recommence ne fait pas de saut', () => {
  const soucis = VARIANTES.filter(v => v.boucleMs !== undefined && v.pose !== 'fini').flatMap(v => {
    const [fin, debut] = [v.allure(0, 2 * (v.boucleMs ?? 0) - 1), v.allure(0, 2 * (v.boucleMs ?? 0))]
    const ecart = (k: keyof Allure, repos: number) => Math.abs(Number(fin[k] ?? repos) - Number(debut[k] ?? repos))
    const pire = Math.max(ecart('dx', 0), ecart('dy', 0), ecart('gauche', 0) / 2, ecart('droit', 0) / 2, 6 * ecart('haut', 1), 6 * ecart('large', 1), ecart('tour', 0) % 4)

    return pire > 0.5 ? [`${v.cle} ${pire.toFixed(2)}`] : []
  })
  expect(soucis).toEqual([])
  // Une fête finit comme elle a commencé : au sol, les bras baissés.
  for (const v of VARIANTES.filter(x => x.pose === 'fini')) {
    const fin = { dx: 0, dy: 0, haut: 1, tour: 0, ...v.allure(0, v.boucleMs ?? 0) }
    expect([v.cle, Math.abs(fin.dx) < 0.3 && Math.abs(fin.dy) < 0.6 && Math.abs(fin.haut - 1) < 0.08 && fin.tour % 4 === 0]).toEqual([v.cle, true])
  }
})

test('jamais deux fois de suite, et tout y passe', () => {
  for (const pose of HUMEURS)
    for (const temperament of ['normal', ...CARACTERES] as const) {
      const hasard = des(7)
      const vues: string[] = []
      for (let i = 0; i < 60; i++) vues.unshift(choisirVariante({ ...SITUATION, pose, temperament }, vues, hasard))
      expect(vues.every((cle, i) => i === 0 || cle !== vues[i - 1])).toBe(true)
      const possibles = VARIANTES.filter(v => v.pose === pose && v.efforts === undefined && (v.geste ?? 'pense') === 'pense' && (v.temperaments?.includes(temperament) ?? true))
      expect(possibles.filter(v => !vues.includes(v.cle)).map(v => v.cle)).toEqual([])
      expect(vues.every(cle => cle === CLASSIQUE || possibles.some(v => v.cle === cle))).toBe(true)
    }
  // La dernière seule suffit aussi, et le maximum ne reçoit que ce qui le nomme.
  const hasard = des(3)
  for (let i = 0; i < 80; i++) {
    expect(choisirVariante(SITUATION, 'repos-yoga', hasard)).not.toBe('repos-yoga')
    const cle = choisirVariante({ ...SITUATION, pose: 'travail', effort: 'max' }, '', hasard)
    expect(varianteDe(cle, 'travail', 'pense')?.efforts).toContain('max')
  }
})

test('pendant une heure, il ne se répète pas tout de suite, et chaque attitude a le temps de se voir', () => {
  for (const pose of ['repos', 'dodo', 'attente', 'travail'] as const) {
    const hasard = des(11)
    let acte: Acte = ACTE
    const suite: { cle: string; duree: number }[] = []
    for (let t = 0; t < 3_600_000; t += 200) {
      const avant = acte
      acte = suivreActe(acte, { ...SITUATION, pose }, t, hasard)
      if (acte !== avant) suite.push({ cle: acte.cle, duree: acte.fin - acte.debut })
    }
    expect(suite.length > 60).toBe(true)
    // Trois attitudes de suite sont toujours différentes.
    expect(suite.every(({ cle }, i) => !suite.slice(Math.max(0, i - 2), i).some(s => s.cle === cle))).toBe(true)
    expect(suite.every(s => s.duree >= 12_000 && s.duree <= 60_000)).toBe(true)
  }
})

test('il range, puis il sort la suite ; et une fête ne recommence pas', () => {
  const hasard = des(5)
  let acte = suivreActe(ACTE, { ...SITUATION, pose: 'dodo' }, 0, hasard)
  expect(vueActe(acte, 0, 0).part).toBe(0)
  expect(vueActe(acte, 2000, 0)).toMatchObject({ pose: 'dodo', part: 1, variante: acte.cle })
  const dodo = acte.cle
  acte = suivreActe(acte, { ...SITUATION, pose: 'fini' }, 5000, hasard)
  // D'abord l'ancienne s'en va, puis la nouvelle arrive, sans trou.
  expect(vueActe(acte, 5000, 5000)).toMatchObject({ pose: 'dodo', variante: dodo, part: 1 })
  expect(vueActe(acte, 5160, 5000).part).toBe(0.5)
  expect(vueActe(acte, acte.entree, 5000)).toMatchObject({ pose: 'fini', depuis: 0, part: 0 })
  expect(vueActe(acte, acte.entree + 1000, 5000).part).toBe(1)
  // Un message qui arrive le presse.
  const presse = suivreActe(acte, { ...SITUATION, pose: 'recu' }, 6000, hasard)
  expect(presse.entree).toBe(6200)
  expect(vueActe(presse, 6440, 6000).part).toBe(1)
  // Le temps du passage, il est redessiné souvent, même endormi.
  expect([6100, 6430, 6500].map(t => estEnPassage(presse, t))).toEqual([true, true, false])
  // Revenu d'un jeu, il reprend en douceur.
  expect(vueActe(acte, 7000, 7000).part).toBe(0)
  const poses = new Set<string>()
  for (let t = acte.fin; t < 300_000; t += 500) {
    acte = suivreActe(acte, { ...SITUATION, pose: 'fini' }, t, hasard)
    poses.add(acte.pose)
  }
  expect([...poses]).toEqual(['repos'])
})

test('d’un geste à l’autre, il retrouve son ouvrage où il l’avait laissé', () => {
  const hasard = des(9)
  const travail = (geste: Geste): Situation => ({ ...SITUATION, pose: 'travail', geste })
  let acte = suivreActe(ACTE, travail('ecrit'), 0, hasard)
  const { cle } = acte
  acte = suivreActe(acte, travail('commande'), 4000, hasard)
  acte = suivreActe(acte, travail('ecrit'), 7000, hasard)
  expect(acte.cle).toBe(cle)
  // Le temps passé ailleurs ne compte pas.
  expect(vueActe(acte, acte.entree, 7000).depuis).toBe(4000)
  // Trop longtemps après, il a oublié, et fait autre chose.
  acte = suivreActe(acte, travail('commande'), 9000, hasard)
  acte = suivreActe(acte, travail('ecrit'), 90_000, hasard)
  expect(acte.cle).not.toBe(cle)
})

test('un dessin en lettres regroupe ses carrés, et une ligne va d’un bout à l’autre', () => {
  expect(dessin(['aa.', 'aab'], { a: '#111111', b: '#222222' })).toEqual([[0, 0, 2, 2, '#111111'], [2, 1, 1, 1, '#222222']])
  expect(trait(0, 0, 0, 5, 1, '#111111')).toEqual([[-0.5, 0, 1, 5, '#111111']])
  const penchee = trait(2, 8, 6, 0, 0.5, '#111111')
  expect(Math.min(...penchee.map(p => p[1]))).toBe(0)
  expect(Math.max(...penchee.map(p => p[1] + p[3]))).toBe(8)
})
