import { expect, test } from 'claude-code/testing'

import { type Allure, type Pixel, pixels, type Pose } from '../hooks/bot'
import { estBruit } from '../hooks/bruits'
import { sait } from '../hooks/caracteres/outils'
import { PRES, presDe, roleDuPetit, type Scene, VIENT_MS } from '../hooks/caracteres/scene'
import { ECHELLE, placesDe } from '../hooks/famille'
import { GADGETS } from '../hooks/gadgets'
import { auCaractere, DIRES } from '../hooks/dires'
import { EN } from '../hooks/langues/en'
import '../hooks/langues/anglais'
import { traduire } from '../hooks/langues'
import { PIXEL, TAILLE } from '../hooks/marche'
import { AVIS, GESTES, PHRASES } from '../hooks/paroles'
import Petits from '../hooks/petits'
import { REACTIONS } from '../hooks/reactions'
import { TAILLES } from '../hooks/reglages'
import { choisirScene, entreEux, SCENES } from '../hooks/scenes'
import { TEMPERAMENTS } from '../hooks/temperaments'
import { NOMS_VOYAGES } from '../hooks/voyages'
import type { Petit, Temperament } from '../types'

const CARACTERES = ['calme', 'rieur', 'gentil', 'violent'] as const
/** Ce qu'on entend tout le temps : il en faut plus. */
const SOUVENT = ['repos', 'recu', 'travail', 'attente', 'fini', 'dodo', 'pique', 'ecrit', 'cherche', 'commande', 'pense', 'erreur', 'court']
/** Ses objets et ses façons de rentrer : deux phrases à lui suffisent, les communes font le reste. */
const OBJETS = [...Object.keys(GADGETS), ...NOMS_VOYAGES] as string[]
const trous = (s: string) => [...s.matchAll(/\{\w+\}/g)].map(m => m[0]).sort().join()
const touteParole = () => CARACTERES.flatMap(c => [DIRES[c].phrases, DIRES[c].reactions, DIRES[c].avis].flatMap(liste => Object.entries(liste).map(([cle, phrases]) => ({ c, cle, phrases: phrases ?? [] }))))

test('chaque caractère a ses mots pour tout, courts et jamais répétés', () => {
  for (const c of CARACTERES) {
    const { phrases, reactions, avis } = DIRES[c]
    expect([c, Object.keys({ ...PHRASES, ...GESTES }).filter(k => !(k in phrases))]).toEqual([c, []])
    expect([c, Object.keys(REACTIONS).filter(k => !(k in reactions))]).toEqual([c, []])
    expect([c, Object.keys(AVIS).filter(k => !(k in avis))]).toEqual([c, []])
  }
  const maigres = touteParole().filter(({ cle, phrases }) => phrases.length < (SOUVENT.includes(cle) ? 5 : OBJETS.includes(cle) ? 2 : 3))
  expect(maigres.map(({ c, cle, phrases }) => `${c} ${cle} ${phrases.length}`)).toEqual([])
  const toutes = touteParole().flatMap(({ phrases }) => phrases)
  expect(toutes.filter((p, i) => toutes.indexOf(p) !== i)).toEqual([])
  expect(toutes.filter(p => p.length > 80 || (EN[p] ?? '').length > 80)).toEqual([])
})

test('les mots des caractères existent en anglais, avec les mêmes trous', () => {
  const ecrits = new Set<string>()
  const tr = (fr: string) => {
    ecrits.add(fr)

    return fr
  }
  for (const s of SCENES) for (let t = 0; t <= s.dureeMs; t += 50) entreEux(s, t, PRES, ECHELLE, tr)
  expect(ecrits.size > 1).toBe(true)
  // Les pancartes sont en pixels : il faut avoir dessiné chaque lettre, dans les deux langues.
  expect([...ecrits].flatMap(m => [m, traduire('en', m)]).filter(m => !sait(m))).toEqual([])
  const dits = [...touteParole().flatMap(({ phrases }) => phrases), ...Object.values(TEMPERAMENTS).flatMap(t => [t.nom, t.aide]), ...ecrits]
  expect(dits.filter(p => EN[p] === undefined || trous(EN[p] ?? '') !== trous(p))).toEqual([])
  // Aucune phrase oubliée en français.
  expect(touteParole().flatMap(({ phrases }) => phrases).filter(p => EN[p] === p)).toEqual([])
})

test('on reconnaît un caractère à sa tête, même avec un chapeau ou des lunettes', () => {
  const poses: Pose[] = ['repos', 'recu', 'travail', 'attente', 'fini', 'dodo', 'pique', 'caresse', 'tenu']

  for (const tenue of [{}, { tete: 'couronne' }, { yeux: 'rondes' }]) {
    for (const pose of poses) {
      const images = (Object.keys(TEMPERAMENTS) as Temperament[]).map(temperament => JSON.stringify(pixels({ pose, geste: 'ecrit', t: 700 }, { temperament, tenue })))
      expect([pose, new Set(images).size]).toEqual([pose, images.length])
    }
  }
  for (const temperament of CARACTERES) {
    for (const pose of poses) {
      const images = Array.from({ length: 200 }, (_, i) => pixels({ pose, geste: 'cherche', t: i * 90 }, { temperament }))
      expect(images.flat().every(([x, y, l, h]) => [x, y, l, h].every(Number.isFinite) && l >= 0 && h >= 0)).toBe(true)
      expect([temperament, pose, Math.max(...images.map(i => i.length)) <= 120]).toEqual([temperament, pose, true])
    }
  }
})

test('les scènes : de quoi varier, des bruits connus, et tout part et revient au repos', () => {
  expect(new Set(SCENES.map(s => s.cle)).size).toBe(SCENES.length)
  for (const qui of [undefined, ...CARACTERES]) {
    const n = SCENES.filter(s => (qui === undefined ? s.temperaments === undefined : s.temperaments?.includes(qui))).length
    expect([qui, n >= 4]).toEqual([qui, true])
  }
  expect(SCENES.flatMap(s => s.sons ?? []).map(s => s.son).filter(s => !estBruit(s))).toEqual([])
  const calme = (a: Partial<Allure>, estGrand: boolean) =>
    (!estGrand || Math.abs(a.dx ?? 0) < 0.4) && Math.abs(a.dy ?? 0) < 0.4 && Math.abs((a.haut ?? 1) - 1) < 0.08 && Math.abs((a.large ?? 1) - 1) < 0.08 && Math.abs(a.gauche ?? 0) < 0.5 && Math.abs(a.droit ?? 0) < 0.5
  const encre = (dessin: readonly Pixel[]) => dessin.reduce((n, [, , l, h, c]) => n + l * h * Number(/rgba\(.*,([\d.]+)\)/.exec(c)?.[1] ?? 1), 0)
  const fautes = SCENES.flatMap(s => {
    const instants = Array.from({ length: Math.floor(s.dureeMs / 40) + 1 }, (_, i) => i * 40)

    return [
      calme(s.grand?.allure(0) ?? {}, true) ? '' : 'le grand ne part pas du repos',
      calme(s.grand?.allure(s.dureeMs) ?? {}, true) ? '' : 'le grand ne revient pas au repos',
      calme(roleDuPetit(s).allure(0), true) ? '' : 'le petit ne part pas du repos',
      s.petit.disparaitA !== undefined || calme(s.petit.allure(s.dureeMs), false) ? '' : 'le petit ne revient pas au repos',
      encre(entreEux(s, 0, 40)) < 0.5 ? '' : 'un objet est déjà là au début',
      encre(entreEux(s, s.dureeMs, 40)) < 1 ? '' : 'un objet reste à la fin',
      (s.petit.disparaitA ?? 0) < s.dureeMs ? '' : 'le petit disparaît trop tard',
      (s.sons ?? []).every(x => x.t < s.dureeMs) ? '' : 'un bruit vient après la fin',
      instants.every(t => entreEux(s, t, 60).length <= 120) ? '' : 'trop de rectangles',
      instants.every(t => [s.grand, roleDuPetit(s)].every(role => role === undefined || pixels({ pose: 'scene', t, role }).length <= 120)) ? '' : 'un corps trop chargé',
      [0.19, ECHELLE, 1.07].flatMap(k => instants.flatMap(t => entreEux(s, t, 60, k))).every(([x, y, l, h]) => [x, y, l, h].every(Number.isFinite) && l >= 0 && h >= 0) ? '' : 'une taille impossible',
      s.vient === undefined || instants.filter(t => t < VIENT_MS - 100).every(t => encre(entreEux(s, t, PRES)) < 0.5) ? '' : 'un objet avant que le petit arrive',
    ]
      .filter(f => f !== '')
      .map(f => `${s.cle} : ${f}`)
  })
  expect(fautes).toEqual([])
})

test('pour un objet, un caractère parle une fois sur deux comme tout le monde', () => {
  const { part } = TEMPERAMENTS.calme
  const { phrases } = DIRES.calme
  const siennes = (cle: 'yoga' | 'repos') => Array.from({ length: 100 }, (_, i) => auCaractere(phrases[cle], PHRASES[cle], part, () => i / 100)).filter(l => l === phrases[cle]).length
  expect([siennes('yoga'), siennes('repos')]).toEqual([50, 90])
})

test('un caractère joue surtout ses scènes, sans rejouer la dernière', () => {
  let n = 0
  const hasard = () => (n = (n * 7 + 3) % 101) / 101
  for (const c of CARACTERES) {
    let derniere = ''
    const jouees = Array.from({ length: 300 }, () => {
      const s = choisirScene(c, derniere, hasard)
      expect(s?.cle === derniere).toBe(false)
      derniere = s?.cle ?? ''

      return s
    })
    expect(jouees.every(s => s?.temperaments?.includes(c) ?? true)).toBe(true)
    expect(jouees.filter(s => s?.temperaments !== undefined).length > 150).toBe(true)
    expect(new Set(jouees.map(s => s?.cle)).size).toBe(SCENES.filter(s => s.temperaments?.includes(c) ?? true).length)
  }
})

type Case = { left: number; top: number; width: number; height: number; backgroundColor: string }
const TEINTES = ['#100001', '#100002', '#100003', '#100004', '#100005', '#100006']

/** Les petits sur une scène de théâtre : on avance de 40 ms à la fois, et on regarde ce qui est dessiné. */
function theatre(combien: number, { columns = 110, grand = 1, taille = 1 } = {}) {
  const petit = ECHELLE * taille
  const Box = (p: object) => ({ boite: p })
  const poste: unknown[] = []
  let tic = () => {}
  let souris: (e: object) => void = () => {}
  const surface = {
    elements: { Box, Text: Box },
    columns,
    rows: 14,
    state: undefined as unknown,
    isWindowFocused: true,
    isMotionReduced: false,
    setState(s: unknown) {
      this.state = s
    },
    onPointer(f: typeof souris) {
      souris = f
    },
    every(_: number, f: () => void) {
      tic = f
    },
    post: (d: unknown) => poste.push(d),
  }
  const petits: (Petit & { couleur: string })[] = TEINTES.slice(0, combien).map((couleur, i) => ({ id: `p${i}`, nom: `Petit ${i}`, etat: 'travail', couleur }))
  let props = { petits, caches: [] as string[], arrives: [] as string[], taille, grand, mouvement: 'equilibre', estParti: false, scene: { n: 0, cle: '', petit: '' }, lampes: { travail: '#010101', attente: '#020202', calme: '#030303', souci: '#040404' }, reserve: 20, fond: '#000000', encre: '#ffffff', langue: 'fr' }
  const dessiner = () => {
    const rendu = (Petits as unknown as (p: typeof props, s: typeof surface) => { boite: { children: unknown } })(props, surface)

    return ([rendu.boite.children].flat(9) as ({ boite?: Case } | null | false)[]).flatMap(x => (x !== null && x !== false && x.boite?.backgroundColor !== undefined ? [x.boite] : []))
  }
  dessiner()
  const avancer = (ms: number) => {
    for (let i = 0; i < ms / 40; i++) tic()
  }

  return {
    poste,
    /** Le milieu de chaque place. */
    places: placesDe(columns, 20, petit, grand).map(x => x + (TAILLE.l * petit) / 2),
    dessiner,
    avancer,
    souris: (type: string, x: number, y: number) => souris({ type, x, y, button: 'left' }),
    changer(suite: Partial<typeof props>) {
      props = { ...props, ...suite }
      dessiner()
    },
    /** Ceux-là ont fini, et l'un d'eux joue cette scène. */
    finir(ids: string[], cle = '', petit = ids[0] ?? '') {
      this.changer({ petits: props.petits.filter(p => !ids.includes(p.id)), scene: { n: props.scene.n + 1, cle, petit } })
    },
  }
}
/** Son corps, le plus grand rectangle de sa couleur, et la part qu'on en voit sous ce qui est dessiné après. */
function corpsDe(cases: readonly Case[], qui: number) {
  const siens = cases.map((c, i) => ({ c, i })).filter(({ c }) => c.backgroundColor === TEINTES[qui])
  const corps = siens.sort((a, b) => b.c.width * b.c.height - a.c.width * a.c.height)[0]

  if (corps === undefined) {
    return null
  }
  const { c, i } = corps
  const dessus = cases.slice(i + 1).filter(d => !d.backgroundColor.startsWith('rgba') && !TEINTES.includes(d.backgroundColor))
  const points = Array.from({ length: 64 }, (_, k) => ({ x: c.left + (c.width * ((k % 8) + 0.5)) / 8, y: c.top + (c.height * (Math.floor(k / 8) + 0.5)) / 8 }))
  const vus = points.filter(p => !dessus.some(d => p.x >= d.left && p.x <= d.left + d.width && p.y >= d.top && p.y <= d.top + d.height)).length / 64

  return { x: c.left + c.width / 2, aire: c.width * c.height, vu: c.width * c.height * vus }
}

const joue = (s: Scene, combien: number, qui: number, tailles: { grand?: number; taille?: number } = {}) => {
  const th = theatre(combien, tailles)
  th.avancer(5000)
  const repos = corpsDe(th.dessiner(), qui)?.aire ?? 0
  const autres = Array.from({ length: combien }, (_, i) => i).filter(i => i !== qui)
  const fautes: string[] = []
  let avant = corpsDe(th.dessiner(), qui)
  let apresMs = -1
  th.finir([`p${qui}`], s.cle)
  // Une image sur deux, et les autres de temps en temps : ça suffit pour voir un saut.
  for (let t = 0; t < s.dureeMs + 5000; t += 80) {
    th.avancer(80)
    const cases = th.dessiner()
    const la = corpsDe(cases, qui)

    if (t % 400 === 0 && autres.some(i => (corpsDe(cases, i)?.aire ?? 0) < repos * 0.5)) {
      fautes.push(`un autre petit a disparu à ${t}`)
    }

    if (la === null && avant !== null) {
      // Il s'efface : il était déjà minuscule, ou caché.
      apresMs = t
      if (avant.vu > repos * 0.3) fautes.push(`il s’efface d’un coup à ${t}`)
    } else if (la !== null && avant === null) {
      fautes.push(`il réapparaît à ${t}`)
    } else if (la !== null && avant !== null && Math.abs(la.x - avant.x) > 6 * Math.max(1, tailles.taille ?? 1, tailles.grand ?? 1)) {
      fautes.push(`il saute de ${Math.abs(la.x - avant.x).toFixed(1)} à ${t}`)
    }
    avant = la
  }
  const fin = th.dessiner()
  const rangs = autres.map(i => Math.round((corpsDe(fin, i)?.x ?? 0) * 2) / 2)

  if (apresMs < 0) fautes.push('il est encore là à la fin')
  if (rangs.some((x, i) => Math.abs(x - (th.places[i] ?? 0)) > 0.7)) fautes.push(`les autres ne sont pas à leur place : ${rangs.join(' ')}`)
  if (fin.some(c => c.left + c.width < (th.places[0] ?? 0) - 7 || c.height > 3 * Math.max(1, tailles.taille ?? 1))) fautes.push('il reste un objet')

  return [...new Set(fautes)].map(f => `${s.cle}, ${qui + 1}e sur ${combien}, ${JSON.stringify(tailles)} : ${f}`)
}

for (const c of [undefined, ...CARACTERES]) {
  const siennes = SCENES.filter(s => (c === undefined ? s.temperaments === undefined : s.temperaments?.includes(c)))
  const lesquelles = c === undefined ? 'communes' : `du ${c}`
  for (const [combien, qui] of [[1, 0], [3, 1], [6, 5]] as const) {
    test(`les scènes ${lesquelles} jusqu’au bout, pour le petit ${qui + 1} sur ${combien}`, () => {
      expect(siennes.flatMap(s => joue(s, combien, qui))).toEqual([])
    })
  }
  for (const [grand, petits] of [['mini', 'geante'], ['geante', 'mini'], ['geante', 'geante']] as const) {
    test(`les scènes ${lesquelles}, le grand en ${grand} et les petits en ${petits}`, () => {
      expect(siennes.flatMap(s => joue(s, 2, 1, { grand: TAILLES[grand].fois, taille: TAILLES[petits].fois }))).toEqual([])
    })
  }
}

test('une scène interrompue finit bien : message, souris, retour au travail', () => {
  const pan = SCENES.find(s => s.petit.disparaitA !== undefined && s.temperaments?.includes('violent'))
  const diplome = SCENES.find(s => s.petit.emporte !== undefined)
  for (const s of [pan, diplome]) {
    for (const quand of [400, 1500, (s?.petit.disparaitA ?? 2000) + 200]) {
      // Un message à lire : tout le monde s'envole, et au retour il n'est plus là.
      const message = theatre(2)
      message.avancer(4000)
      message.finir(['p0'], s?.cle)
      message.avancer(quand)
      message.changer({ estParti: true })
      message.avancer(3000)
      message.changer({ estParti: false })
      message.avancer(6000)
      expect([s?.cle, quand, corpsDe(message.dessiner(), 0)]).toEqual([s?.cle, quand, null])
      expect(corpsDe(message.dessiner(), 1) === null).toBe(false)

      // Il se remet au travail avant la fin : il est de nouveau à sa place, à sa taille.
      const retour = theatre(1)
      retour.avancer(4000)
      const avant = corpsDe(retour.dessiner(), 0)
      retour.finir(['p0'], s?.cle)
      retour.avancer(quand)
      retour.changer({ petits: [{ id: 'p0', nom: 'Petit 0', etat: 'travail', couleur: TEINTES[0] ?? '' }] })
      retour.avancer(4000)
      expect(Math.abs((corpsDe(retour.dessiner(), 0)?.x ?? 0) - (avant?.x ?? 99)) < 0.6).toBe(true)
    }
    // Attrapé en pleine scène, puis lâché : il rentre à pied.
    const prise = theatre(1)
    prise.avancer(4000)
    prise.finir(['p0'], s?.cle)
    prise.avancer(1000)
    prise.souris('down', 19, 12)
    prise.avancer(480)
    prise.souris('move', 40, 5)
    prise.avancer(4000)
    expect(corpsDe(prise.dessiner(), 0) === null).toBe(false)
    prise.souris('up', 40, 5)
    prise.avancer(14_000)
    expect(corpsDe(prise.dessiner(), 0)).toBe(null)
  }
})

test('d’autres petits finissent pendant une scène : elle va au bout, et tous s’en vont', () => {
  for (const s of SCENES.filter((_, i) => i % 3 === 0)) {
    const th = theatre(4)
    th.avancer(4000)
    th.finir(['p2'], s.cle)
    th.avancer(600)
    th.finir(['p0', 'p1'], 'pan')
    th.avancer(s.dureeMs + 8000)
    const fin = th.dessiner()
    expect([s.cle, [0, 1, 2, 3].map(i => corpsDe(fin, i) !== null)]).toEqual([s.cle, [false, false, false, true]])
    expect(Math.abs((corpsDe(fin, 3)?.x ?? 0) - (th.places[0] ?? 0)) < 0.7).toBe(true)
  }
})

test('ce qu’on lance arrive sur le petit, et sa patte reste à portée, à toutes les tailles', () => {
  for (const k of [0.19, 0.3, ECHELLE, 0.7, 1.07]) {
    for (const loin of [22, 50, 90]) {
      const milieu = loin + 10 * k
      const objet = (cle: string, t: number, teinte: string) => entreEux(SCENES.find(s => s.cle === cle) as Scene, t, loin, k).filter(([, , , , c]) => c === teinte)
      const [x = 0, , l = 0] = objet('tarte', 1395, '#d99a4e')[0] ?? []
      expect(Math.abs(x + l / 2 - milieu) < 0.5 + 0.04 * loin).toBe(true)
      const [bx = 0, , bl = 0] = objet('boite', 855, '#ffc93c')[0] ?? []
      expect(Math.abs(bx + bl / 2 - milieu) < 0.5 + 0.04 * loin).toBe(true)
    }
    expect(Math.abs(presDe(k) + 2 * k - (PRES + 2 * ECHELLE)) < 0.001).toBe(true)
  }
})

test('la distance donnée aux scènes est bien celle du premier rang', () => {
  expect(Math.abs(((placesDe(110, 20)[0] ?? 0) - 1) / PIXEL.l - PRES) < 0.01).toBe(true)
  expect(ECHELLE).toBe(0.45)
})
