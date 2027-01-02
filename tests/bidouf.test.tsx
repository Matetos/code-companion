import { expect, test } from 'claude-code/testing'

import { VARIANTES } from '../hooks/attitudes'
import { type Aspect, type Pixel, pixels, type Pose, type Vue } from '../hooks/bot'
import { roleDuGrand } from '../hooks/caracteres/scene'
import { COSMETIQUES, EMPLACEMENTS, TENUES } from '../hooks/cosmetiques'
import { GADGETS, type Gadget } from '../hooks/gadgets'
import { COMPAGNONS, devenir, lireReglages } from '../hooks/reglages'
import { roleDuPetit, SCENES } from '../hooks/scenes'
import { TEMPERAMENTS } from '../hooks/temperaments'
import { vignetteDe, vignettePeau } from '../hooks/vignettes'
import type { Emplacement, Temperament } from '../types'
import { depart, discussion, FLOTTE, PANE } from './aide'

const PEAU = '#9a6bea'
const VOYANT = '#010203'
const LAMPES = { travail: VOYANT, attente: VOYANT, calme: VOYANT, souci: VOYANT, effet: 'fixe' }
const lui = (vue: Vue, aspect: Aspect = {}) => pixels(vue, { compagnon: 'bidouf', couleur: PEAU, lampes: LAMPES, ...aspect })
const estSain = (p: Pixel) => p.slice(0, 4).every(v => Number.isFinite(v)) && p[2] >= 0 && p[3] >= 0
const juger = (nom: string, dessin: readonly Pixel[]) => [...(dessin.length <= 140 ? [] : [`${nom} : ${dessin.length} rectangles`]), ...(dessin.every(estSain) ? [] : [`${nom} : rectangle impossible`])]
const POSES: readonly Pose[] = ['repos', 'recu', 'travail', 'attente', 'fini', 'dodo', 'caresse', 'secoue', 'tenu', 'lance', 'sonne', 'vexe', 'vol', 'lecture', 'ballon', 'parachute', 'fusee', 'eclair', 'course']

test('le Bidouf vit tout ce que vit Claude, sans peser trop lourd', () => {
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

test('ses pieds touchent le sol, et son voyant se voit sous tous les chapeaux', () => {
  const bas = lui({ pose: 'repos', t: 600 }).filter(p => p[4] === PEAU).map(p => p[1] + p[3])
  expect(Math.abs(Math.max(...bas) - 16) < 0.2).toBe(true)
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
    expect([e, new Set(cles.map(c => vignetteDe({ couleur: PEAU, compagnon: 'bidouf' }, e, c))).size]).toEqual([e, cles.length])
  }
  expect(vignettePeau(PEAU, undefined, 'bidouf') === vignettePeau(PEAU)).toBe(false)
})

test('changer de compagnon garde une couleur choisie, et change celle d’origine', () => {
  const r = lireReglages({})
  expect(r.compagnon).toBe('claude')
  expect(lireReglages({ compagnon: 'zzz' }).compagnon).toBe('claude')
  expect(devenir(r, 'bidouf')).toEqual({ compagnon: 'bidouf', couleur: COMPAGNONS.bidouf.couleur })
  expect(devenir({ ...r, couleur: 'bleu' }, 'bidouf')).toEqual({ compagnon: 'bidouf' })
})

test('on le choisit dans le panneau, et il arrive sur la barre avec ses petits', async ($, on) => {
  const magasin = new Map<string, unknown>([['reglages', { langue: 'fr' }]])
  discussion(on, 'a', magasin)
  await $.session.start(depart('/home/lea/recettes'))
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  await ui.press({ key: 'onglet-claude' })
  await ui.press({ key: 'compagnon-bidouf' })
  expect(magasin.get('reglages')).toMatchObject({ compagnon: 'bidouf', couleur: 'violet' })
  await ui.unmount()
  const barre = await $.ui.mount(FLOTTE)
  const clients = (await barre.findAll({ type: 'Client' })).map(c => (c.props as { props: { aspect?: Aspect; compagnon?: string } }).props)
  expect(clients.some(p => p.aspect?.compagnon === 'bidouf')).toBe(true)
  expect(clients.some(p => p.compagnon === 'bidouf')).toBe(true)
  await barre.unmount()
})
