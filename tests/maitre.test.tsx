import { expect, test } from 'claude-code/testing'

import { VARIANTES } from '../hooks/attitudes'
import { type Aspect, type Pixel, pixels, type Pose, type Vue } from '../hooks/bot'
import { roleDuGrand } from '../hooks/caracteres/scene'
import { COSMETIQUES, EMPLACEMENTS, TENUES } from '../hooks/cosmetiques'
import { GADGETS, type Gadget } from '../hooks/gadgets'
import { CHAIR, GANT, regardsDe } from '../hooks/maitre'
import { roleDuPetit, SCENES } from '../hooks/scenes'
import { TEMPERAMENTS } from '../hooks/temperaments'
import { vignetteDe, vignettePeau } from '../hooks/vignettes'
import type { Emplacement, Temperament } from '../types'

const PEAU = '#5f3fae'
const VOYANT = '#010203'
const LAMPES = { travail: VOYANT, attente: VOYANT, calme: VOYANT, souci: VOYANT, effet: 'fixe' }
const lui = (vue: Vue, aspect: Aspect = {}) => pixels(vue, { compagnon: 'maitre', couleur: PEAU, lampes: LAMPES, ...aspect })
const estSain = (p: Pixel) => p.slice(0, 4).every(v => Number.isFinite(v)) && p[2] >= 0 && p[3] >= 0
const juger = (nom: string, dessin: readonly Pixel[]) => [...(dessin.length <= 140 ? [] : [`${nom} : ${dessin.length} rectangles`]), ...(dessin.every(estSain) ? [] : [`${nom} : rectangle impossible`])]
const POSES: readonly Pose[] = ['repos', 'recu', 'travail', 'attente', 'fini', 'dodo', 'caresse', 'secoue', 'tenu', 'lance', 'sonne', 'vexe', 'vol', 'lecture', 'ballon', 'parachute', 'fusee', 'eclair', 'course']

test('le Maître du jeu vit tout ce que vit Claude, sans peser trop lourd', () => {
  const fautes: string[] = []
  const temps = [0, 400, 1100, 2300, 4100]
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

test('au repos ses mains pendent le long de sa robe, et se lèvent quand il salue', () => {
  const mains = (t: number) => lui({ pose: 'repos', t }).filter(p => p[4] === GANT && p[2] === 1.8)
  for (const [x, y, l] of mains(600)) {
    expect(y > 12).toBe(true)
    expect(x > 2.5 && x + l < 17.5).toBe(true)
  }
  expect(mains(600).length).toBe(2)
  expect(Math.min(...mains(10_500).map(p => p[1])) < 9).toBe(true)
})

test('ses petits sont des joueurs : leur capuche à leur couleur, sans ses yeux de feu', () => {
  const petit = lui({ pose: 'repos', t: 600 }, { bebe: 'travail', couleur: '#43b86a' })
  const teintes = new Set(petit.map(p => p[4]))
  expect(['#43b86a', CHAIR].every(c => teintes.has(c))).toBe(true)
  // Une tétine, et pas de bouche.
  expect([teintes.has('#6db8ff'), teintes.has('#7c2f33')]).toEqual([true, false])
  expect(teintes.has('#ff9a1e')).toBe(false)
  expect(lui({ pose: 'repos', t: 600 }).some(p => p[4] === '#ff9a1e')).toBe(true)
})

test('son voyant se voit sous tous les chapeaux', () => {
  const caches = Object.keys(COSMETIQUES.tete).filter(tete => {
    const dessin = lui({ pose: 'repos', t: 600 }, { tenue: { tete } })
    const i = dessin.findIndex(p => p[4] === VOYANT)
    const [x, y, l, h] = dessin[i] as Pixel

    return dessin.slice(i + 1).some(([a, b, c, d]) => a < x + l * 0.7 && a + c > x + l * 0.3 && b < y + h * 0.7 && b + d > y + h * 0.3)
  })
  expect(caches).toEqual([])
})

test('ses vignettes se distinguent, et ne sont pas celles de Claude', () => {
  for (const e of Object.keys(EMPLACEMENTS) as Emplacement[]) {
    const cles = ['', ...Object.keys(COSMETIQUES[e])]
    expect([e, new Set(cles.map(c => vignetteDe({ couleur: PEAU, compagnon: 'maitre' }, e, c))).size]).toEqual([e, cles.length])
  }
  expect(vignettePeau(PEAU, undefined, 'maitre') === vignettePeau(PEAU)).toBe(false)
})

test('il n’a que ses yeux : son caractère se lit dans son regard', () => {
  // Ni sourcils, ni bouche, ni dents, ni joues, ni monocle, même quand il penche la tête.
  const TRAITS = ['#1a1210', '#f6f1e6', '#ff6f93', '#ff8ba6', '#f0cf6b']
  const fautes: string[] = []
  for (const temperament of Object.keys(TEMPERAMENTS) as Temperament[]) {
    for (const pose of POSES.filter(p => p !== 'lecture' && p !== 'vol')) {
      for (const t of [200, 900, 2300, 5100]) for (const rx of [-1.5, 0, 1.5]) {
        for (const p of lui({ pose, t, regard: { rx, ry: 0 } }, { temperament })) if (TRAITS.includes(p[4]) && p[0] > 4.5 && p[0] + p[2] < 15.5 && p[1] > 3 && p[1] < 9) fautes.push(`${temperament} ${pose} ${p[4]}`)
      }
    }
  }
  expect([...new Set(fautes)]).toEqual([])
  const calme = { rx: 0, ry: 0, yeux: 1 } as Parameters<typeof regardsDe>[0]
  const regards = (Object.keys(TEMPERAMENTS) as Temperament[]).map(c => regardsDe(calme, false, 'repos', c, 'medium').join())
  expect(new Set(regards).size).toBe(regards.length)
})
