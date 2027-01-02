import { expect, test } from 'claude-code/testing'

import { VARIANTES } from '../hooks/attitudes'
import { type Aspect, type Pixel, pixels, type Pose, type Vue } from '../hooks/bot'
import { roleDuGrand } from '../hooks/caracteres/scene'
import { COSMETIQUES, TENUES } from '../hooks/cosmetiques'
import { GADGETS, type Gadget } from '../hooks/gadgets'
import { type AFormer, FORMES } from '../hooks/compagnons'
import { colorer, ecart, LAINES, robeDe } from '../hooks/couleurs'
import { ESPECES, especeDe } from '../hooks/pousses'
import { COMPAGNONS, devenir, lireReglages } from '../hooks/reglages'
import { roleDuPetit, SCENES } from '../hooks/scenes'
import { TEMPERAMENTS } from '../hooks/temperaments'
import { vignettePeau } from '../hooks/vignettes'
import type { Temperament } from '../types'
import { depart, discussion, FLOTTE, PANE } from './aide'

const PEAU = '#5f3fae'
const VOYANT = '#010203'
const LAMPES = { travail: VOYANT, attente: VOYANT, calme: VOYANT, souci: VOYANT, effet: 'fixe' }
const AUTRES = Object.keys(FORMES) as AFormer[]
const estSain = (p: Pixel) => p.slice(0, 4).every(v => Number.isFinite(v)) && p[2] >= 0 && p[3] >= 0 && /^(#[0-9a-f]{6}([0-9a-f]{2})?|rgba?\([\d., ]+\))$/i.test(p[4])
const juger = (nom: string, dessin: readonly Pixel[]) => [...(dessin.length <= 160 ? [] : [`${nom} : ${dessin.length} rectangles`]), ...(dessin.every(estSain) ? [] : [`${nom} : rectangle impossible`])]
const POSES: readonly Pose[] = ['repos', 'recu', 'travail', 'attente', 'fini', 'dodo', 'caresse', 'secoue', 'tenu', 'lance', 'sonne', 'vexe', 'vol', 'lecture', 'ballon', 'parachute', 'fusee', 'eclair', 'course']

for (const compagnon of AUTRES) test(`${compagnon} vit tout ce que vit Claude, sans peser trop lourd`, () => {
  const lui = (vue: Vue, aspect: Aspect = {}) => pixels(vue, { compagnon, couleur: PEAU, lampes: LAMPES, ...aspect })
  const fautes: string[] = []
  const temps = [0, 1100, 4100]
  for (const t of temps) {
    for (const pose of [...POSES, ...(Object.keys(GADGETS) as Gadget[])]) for (const bebe of [undefined, 'travail'] as const) fautes.push(...juger(`${pose} ${bebe ?? ''}`, lui({ pose, t }, bebe && { bebe })))
    for (const temperament of Object.keys(TEMPERAMENTS) as Temperament[]) for (const effort of ['low', 'high', 'xhigh', 'max'] as const) fautes.push(...juger(`${temperament} ${effort}`, lui({ pose: 'travail', geste: 'ecrit', effort, t }, { temperament })))
    for (const [nom, { tenue }] of Object.entries(TENUES)) fautes.push(...juger(nom, lui({ pose: 'travail', geste: 'ecrit', effort: 'high', t }, { tenue })))
    for (const v of VARIANTES) fautes.push(...juger(v.cle, lui({ pose: v.pose, geste: v.geste ?? 'pense', t, variante: v.cle })))
    for (const s of SCENES) {
      fautes.push(...juger(`petit ${s.cle}`, lui({ pose: 'scene', t, role: roleDuPetit(s) }, { bebe: 'fini' })))
      const role = roleDuGrand(s)
      if (role !== undefined) fautes.push(...juger(`grand ${s.cle}`, lui({ pose: 'scene', t, role })))
    }
  }
  expect([...new Set(fautes)]).toEqual([])
})

test('son voyant se voit sous tous les chapeaux', () => {
  const caches = AUTRES.flatMap(compagnon => [undefined, ...Object.keys(COSMETIQUES.tete)].filter(tete => {
    const dessin = pixels({ pose: 'repos', t: 600 }, { compagnon, couleur: PEAU, lampes: LAMPES, tenue: tete === undefined ? {} : { tete } })
    const i = dessin.findIndex(p => p[4] === VOYANT)
    const [x, y, l, h] = dessin[i] as Pixel

    return dessin.slice(i + 1).some(([a, b, c, d]) => a < x + l * 0.7 && a + c > x + l * 0.3 && b < y + h * 0.7 && b + d > y + h * 0.3)
  }).map(tete => `${compagnon} ${tete ?? ''}`))
  expect(caches).toEqual([])
})

test('chacun a sa silhouette, son nom et sa couleur', () => {
  const tous = Object.keys(COMPAGNONS) as (keyof typeof COMPAGNONS)[]
  expect(new Set(tous.map(c => vignettePeau(PEAU, undefined, c))).size).toBe(tous.length)
  expect(tous.filter(c => lireReglages({ compagnon: c }).compagnon !== c)).toEqual([])
  // Un compagnon qui n'existe plus laisse la place à Claude.
  expect(['dragon', 'elfe', 'elastique'].map(compagnon => lireReglages({ compagnon }).compagnon)).toEqual(['claude', 'claude', 'claude'])
  expect(devenir(lireReglages({}), 'guerrier')).toEqual({ compagnon: 'guerrier', couleur: 'jaune' })
})

test('on choisit le guerrier en image, et il arrive sur la barre avec ses petits', async ($, on) => {
  const magasin = new Map<string, unknown>([['reglages', { langue: 'fr' }]])
  discussion(on, 'a', magasin)
  await $.session.start(depart('/home/lea/recettes'))
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  await ui.press({ key: 'onglet-claude' })
  // L'app refuse une page de plus de 100 000 lettres, où chaque guillemet compte double.
  const images = (await ui.findAll({ type: 'Svg' })).map(i => JSON.stringify((i.props as { source: string }).source).length)
  expect(images.length).toBe(Object.keys(COMPAGNONS).length)
  expect(images.reduce((a, b) => a + b, 0) < 70_000).toBe(true)
  await ui.press({ key: 'compagnon-guerrier' })
  expect(magasin.get('reglages')).toMatchObject({ compagnon: 'guerrier', couleur: 'jaune' })
  await ui.unmount()
  const barre = await $.ui.mount(FLOTTE)
  const clients = (await barre.findAll({ type: 'Client' })).map(c => (c.props as { props: { aspect?: Aspect; compagnon?: string } }).props)
  expect(clients.some(p => p.aspect?.compagnon === 'guerrier')).toBe(true)
  expect(clients.some(p => p.compagnon === 'guerrier')).toBe(true)
  await barre.unmount()
})

const COULEURS_PETITS = ['#d97757', '#dd4b4b', '#e8b52e', '#43b86a', '#2fb8b0', '#4f8fe8', '#9a6bea', '#ec6fa8', '#8d98aa', '#efe3cc', '#c9743a', '#7fc8f0', '#b5d14a', '#c58be8']

test('les petits du Cosmonaute sont des pousses, toutes différentes, et toujours les mêmes', () => {
  const dessins = COULEURS_PETITS.map(couleur => JSON.stringify(pixels({ pose: 'repos', t: 600 }, { compagnon: 'cosmonaute', couleur, bebe: 'travail' })))
  expect(new Set(dessins).size).toBe(COULEURS_PETITS.length)
  expect(new Set(COULEURS_PETITS.map(especeDe)).size).toBe(ESPECES.length)
  const fautes: string[] = []
  for (const couleur of [...COULEURS_PETITS, '#123456']) for (const t of [0, 1100]) {
    for (const pose of [...POSES, ...(Object.keys(GADGETS) as Gadget[])]) fautes.push(...juger(`${couleur} ${pose}`, pixels({ pose, t }, { compagnon: 'cosmonaute', couleur, bebe: 'travail' })))
    for (const s of SCENES) fautes.push(...juger(`${couleur} ${s.cle}`, pixels({ pose: 'scene', t, role: roleDuPetit(s) }, { compagnon: 'cosmonaute', couleur, bebe: 'fini' })))
    // Le voyant est le cœur de la fleur : rien ne le cache.
    const dessin = pixels({ pose: 'repos', t }, { compagnon: 'cosmonaute', couleur, bebe: 'travail', lampes: LAMPES })
    const i = dessin.findIndex(p => p[4] === VOYANT)
    const [x, y, l, h] = dessin[i] as Pixel
    if (dessin.slice(i + 1).some(([a, b, c, d]) => a < x + l && a + c > x && b < y + h * 0.9 && b + d > y)) fautes.push(`${couleur} voyant caché`)
  }
  expect([...new Set(fautes)]).toEqual([])
})

test('ceux du sac vont de la crème au marron, ceux du guerrier sont son portrait', () => {
  const ids = ['lea', 'noe', 'zoe', 'max', 'ana', 'tom']
  const couleurs = new Map<string, string>()
  colorer(couleurs, ids, '#a06c4a')
  const laines = [...couleurs.values()].map(c => robeDe('sac', c, '#a06c4a'))
  expect(new Set(laines).size).toBe(ids.length)
  expect(LAINES.length).toBe(COULEURS_PETITS.length)
  // Du rouge, puis du vert, puis du bleu : toujours une teinte chaude.
  expect(LAINES.filter(c => { const [r = 0, v = 0, b = 0] = [1, 3, 5].map(i => Number.parseInt(c.slice(i, i + 2), 16)); return !(r > v && v > b) })).toEqual([])
  expect(LAINES.flatMap((c, i) => LAINES.slice(i + 1).filter(d => ecart(c, d) < 20).map(d => `${c} ${d}`))).toEqual([])
  expect(COULEURS_PETITS.map(c => robeDe('guerrier', c, '#e8b52e')).every(c => c === '#e8b52e')).toBe(true)
  expect(robeDe('bidouf', '#43b86a', '#e8b52e')).toBe('#43b86a')
})

test('le Cosmonaute n’a jamais de bouche : tout passe par ses yeux', () => {
  const lui = (vue: Vue, aspect: Aspect = {}) => pixels(vue, { compagnon: 'cosmonaute', couleur: '#f2f2f2', ...aspect })
  const nez = (d: readonly Pixel[]) => (d.find(p => p[4] === '#ee8f74') as Pixel)[1]
  const fautes: string[] = []
  for (const t of [0, 700, 1650]) for (const pose of ['repos', 'travail', 'attente', 'fini', 'caresse', 'vexe', 'sonne', 'micro'] as const) for (const temperament of Object.keys(TEMPERAMENTS) as Temperament[]) {
    const dessin = lui({ pose, t }, { temperament })
    // Sous son nez, au milieu du visage : ni trait noir, ni lèvres, ni langue.
    if (dessin.some(([x, y, l, h, c]) => ['#1a1210', '#7c2f33', '#e57a80', '#ff6f91', '#f6f1e6'].includes(c) && Math.abs(x + l / 2 - 10) < 2.2 && y + h / 2 > nez(dessin) + 1.6 && y < nez(dessin) + 4)) fautes.push(`${temperament} ${pose} ${t}`)
  }
  expect(fautes).toEqual([])
  const regards = (['repos', 'caresse', 'dodo', 'sonne', 'vexe'] as const).map(pose => JSON.stringify(lui({ pose, t: 900 }).filter(p => p[4] === '#1a1210').map(p => [p[2].toFixed(1), p[3].toFixed(1)])))
  expect(new Set(regards).size).toBe(5)
})
