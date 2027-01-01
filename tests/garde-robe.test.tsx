import { expect, test } from 'claude-code/testing'

import { type Allure, type Pixel, pixels, type Pose } from '../hooks/bot'
import { auHasard, COSMETIQUES, EMPLACEMENTS, estMemeTenue, lireTenue, TENUES } from '../hooks/cosmetiques'
import { allumer, colorer, confondus, COULEURS, ecart, ETATS, hexDe, JEUX_DE_LAMPES, LAMPES_DE_BASE, LUMIERES } from '../hooks/couleurs'
import { FINITIONS } from '../hooks/finitions'
import { GADGETS, type Gadget } from '../hooks/gadgets'
import { EN } from '../hooks/langues/en'
import { lireReglages, PENDERIE } from '../hooks/reglages'
import { vignetteDe, vignetteTenue } from '../hooks/vignettes'
import { EFFETS, FORMES, voyant } from '../hooks/voyant'
import type { Emplacement, Etat, Gardee, Geste } from '../types'
import { depart, discussion, PANE } from './aide'

const DOSSIER = '/home/lea/recettes'
const TOUS = Object.keys(EMPLACEMENTS) as Emplacement[]
const ORDRE = Object.keys(ETATS) as Etat[]
const CALME: Allure = { dx: 0, dy: 0, large: 1, haut: 1, rx: 0, ry: 0, yeux: 1, sourit: false, estSonne: false, gauche: 0, droit: 0, pattes: [0, 0, 0, 0] }
const POSES: readonly [Pose, Geste?][] = [['repos'], ['recu'], ['travail', 'ecrit'], ['travail', 'cherche'], ['travail', 'commande'], ['attente'], ['fini'], ['dodo'], ['caresse'], ['secoue'], ['tenu'], ['lance'], ['sonne'], ['vol'], ['lecture'], ...(Object.keys(GADGETS) as Gadget[]).map(g => [g] as [Pose])]

const estSain = (p: Pixel) => p.slice(0, 4).every(v => Number.isFinite(v)) && p[2] >= 0 && p[3] >= 0 && /^(#[0-9a-f]{6}([0-9a-f]{2})?|rgba?\([\d., ]+\))$/i.test(p[4])
/** Une goutte ou une bulle qui s'efface peut repartir d'ailleurs. */
const estVisible = (p: Pixel) => !p[4].startsWith('rgba') || Number(/([\d.]+)\)$/.exec(p[4])?.[1]) > 0.35
const chaque = (voir: (e: Emplacement, cle: string, c: (typeof COSMETIQUES)[Emplacement][string]) => void) => TOUS.forEach(e => Object.entries(COSMETIQUES[e]).forEach(([cle, c]) => voir(e, cle, c)))

test('la garde-robe est bien remplie, et chaque tenue complète existe', () => {
  const combien = (e: Emplacement) => Object.keys(COSMETIQUES[e]).length
  const voulus: Record<Emplacement, number> = { tete: 20, yeux: 10, cou: 10, dos: 10, main: 10, pieds: 10, motif: 8 }
  expect(TOUS.filter(e => combien(e) < voulus[e])).toEqual([])
  // Les clés de la version d'avant sont toujours là.
  expect(['casquette', 'bonnet', 'couronne', 'magicien', 'fete', 'fleur'].filter(c => !Object.hasOwn(COSMETIQUES.tete, c))).toEqual([])

  for (const [cle, { tenue }] of Object.entries(TENUES)) {
    expect([cle, lireTenue(tenue)]).toEqual([cle, tenue])
  }
  expect(new Set(Object.values(TENUES).map(x => JSON.stringify(x.tenue))).size).toBe(Object.keys(TENUES).length)
})

test('un cosmétique reste léger, ne cache jamais le voyant, et ne saute pas', () => {
  const fautes: string[] = []
  chaque((e, cle, c) => {
    for (let t = 0; t < 30_000; t += 190) {
      const [avant, apres] = [t, t + 50].map(x => c.devant?.(x, CALME) ?? []) as [readonly Pixel[], readonly Pixel[]]
      const derriere = c.derriere?.(t, CALME) ?? []

      if (avant.length + derriere.length >= 15) fautes.push(`${e} ${cle} : ${avant.length + derriere.length} rectangles`)
      if (![...avant, ...derriere].every(estSain)) fautes.push(`${e} ${cle} : rectangle impossible à ${t}`)
      if (avant.some(([x, y, l, h]) => x + l > 8.3 && x < 11.7 && y < 3.05 && y + h > 1.05)) fautes.push(`${e} ${cle} : sur le voyant à ${t}`)
      // D'une image à l'autre, rien de bien visible ne bouge de plus d'un carreau et demi.
      if (avant.length === apres.length && avant.some((p, i) => estVisible(p) && Math.abs(p[0] - (apres[i]?.[0] ?? 0)) + Math.abs(p[1] - (apres[i]?.[1] ?? 0)) > 1.5)) fautes.push(`${e} ${cle} : saute à ${t}`)
    }
  })
  expect([...new Set(fautes.map(f => f.replace(/ à \d+$/, '')))]).toEqual([])
})

/** Combien de fois par seconde une valeur change de sens, ou de couleur, au plus. */
function rythme(dessin: (t: number) => readonly Pixel[], duree = 12_000, pas = 30): { sens: number; teintes: number } {
  const images = Array.from({ length: duree / pas }, (_, i) => dessin(i * pas))
  let sens = 0
  let teintes = 0

  for (let n = 0; n < Math.max(...images.map(d => d.length)); n += 1) {
    const valeurs = (p: Pixel | undefined) => (p === undefined ? [0, 0, 0, 0, 0] : [p[0], p[1], p[2], p[3], p[4].startsWith('rgba') ? Number(/([\d.]+)\)$/.exec(p[4])?.[1]) : 1])
    const suites = images.map(d => valeurs(d[n]))

    for (const k of [0, 1, 2, 3, 4]) {
      let [avant, retours] = [0, 0]

      for (let i = 1; i < suites.length; i += 1) {
        const v = (suites[i]?.[k] ?? 0) - (suites[i - 1]?.[k] ?? 0)

        if (Math.abs(v) > 0.001) {
          retours += avant !== 0 && Math.sign(v) !== avant ? 1 : 0
          avant = Math.sign(v)
        }
      }
      sens = Math.max(sens, (retours * 1000) / duree)
    }
    teintes = Math.max(teintes, (images.filter((d, i) => i > 0 && !(d[n]?.[4] ?? '').startsWith('rgba') && d[n]?.[4] !== images[i - 1]?.[n]?.[4]).length * 1000) / duree)
  }

  return { sens, teintes }
}

test('rien ne bat plus d’une fois par seconde : tout reste beau à huit images', () => {
  const vifs: string[] = []
  // Une pulsation change de sens deux fois.
  chaque((e, cle, c) => {
    const { sens } = rythme(t => [...(c.devant?.(t, CALME) ?? []), ...(c.derriere?.(t, CALME) ?? [])])

    if (sens > 2.1) vifs.push(`${e} ${cle} : ${sens.toFixed(1)}`)
  })

  for (const effet of Object.keys(EFFETS)) {
    for (const etat of ORDRE) {
      const { sens, teintes } = rythme(t => voyant(allumer({ ...LAMPES_DE_BASE, effet }), etat, t, 10, 2.2))

      if (sens > 2.1 || teintes > 4) vifs.push(`ampoule ${effet} ${etat} : ${sens.toFixed(1)}, ${teintes.toFixed(1)}`)
    }
  }
  expect(vifs).toEqual([])
})

test('habillé de la tête aux pieds, il se dessine dans toutes les poses', () => {
  for (const [cle, { tenue }] of Object.entries(TENUES)) {
    for (const [pose, geste] of POSES) {
      for (const t of [0, 430, 1300, 2750, 6100]) {
        const dessin = pixels({ pose, geste, t, depuis: t }, { couleur: '#4f8fe8', tenue })
        const nu = pixels({ pose, geste, t, depuis: t }, { couleur: '#4f8fe8' })
        expect([cle, pose, dessin.filter(p => !estSain(p))]).toEqual([cle, pose, []])
        // Ses habits à eux seuls ; les objets de la pose ont leur propre compte.
        expect(dessin.length - nu.length < 80).toBe(true)
      }
    }
  }
})

test('une finition change doucement, garde ses yeux visibles, et reste dans les limites', () => {
  for (const cle of Object.keys(FINITIONS)) {
    const a = (t: number) => pixels({ pose: 'repos', t }, { couleur: FINITIONS[cle]?.hex ?? '', finition: cle })
    expect([cle, a(600).length < 32]).toEqual([cle, true])

    for (let t = 0; t < 20_000; t += 700) {
      const [avant, apres] = [a(t), a(t + 50)]
      expect(avant.every(estSain)).toBe(true)
      const canaux = (c: string) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number)

      if (avant.length === apres.length) {
        const pire = Math.max(...avant.map((p, i) => (p[4].startsWith('rgb(') && apres[i]?.[4].startsWith('rgb(') ? Math.max(...canaux(p[4]).map((v, n) => Math.abs(v - (canaux(apres[i]?.[4] ?? '')[n] ?? 0)))) : 0)))
        expect([cle, pire < 40]).toEqual([cle, true])
      }
    }
  }
  // Une finition inconnue ne change rien.
  expect(pixels({ pose: 'repos', t: 0 }, { couleur: '#4f8fe8', finition: 'zzz' })).toEqual(pixels({ pose: 'repos', t: 0 }, { couleur: '#4f8fe8' }))
})

test('les couleurs se distinguent, et celles des petits aussi', () => {
  const NOIR = '#1a1210'
  expect(Object.entries(COULEURS).filter(([, c]) => ecart(c.hex, NOIR) < 200).map(([k]) => k)).toEqual([])

  for (const table of [COULEURS, LUMIERES]) {
    const hex = Object.values(table).map(c => c.hex)
    expect(new Set(hex).size).toBe(hex.length)
  }

  for (const grand of [...Object.keys(COULEURS), ...Object.keys(FINITIONS)]) {
    const couleurs = new Map<string, string>()
    colorer(couleurs, ['lea', 'noe', 'zoe', 'max', 'ana', 'tom'], hexDe(grand, '#ffb000'))
    const toutes = [...couleurs.values(), hexDe(grand, '#ffb000')]
    expect([grand, toutes.every(c => /^#[0-9a-f]{6}$/.test(c)) && toutes.every((c, i) => toutes.slice(i + 1).every(d => ecart(c, d) >= 70))]).toEqual([grand, true])
  }
})

test('les jeux d’ampoules se lisent d’un coup d’œil, et deux états pareils se signalent', () => {
  for (const [cle, { lampes }] of Object.entries(JEUX_DE_LAMPES)) {
    expect([cle, ORDRE.filter(e => !Object.hasOwn(LUMIERES, lampes[e])), confondus(lampes)]).toEqual([cle, [], []])
  }
  const jumelles = { ...LAMPES_DE_BASE, calme: 'orange' }
  expect(confondus(jumelles)).toEqual([['attente', 'calme']])
  // Une forme par état suffit à les reconnaître ; la même pour tous, non.
  expect(confondus({ ...jumelles, forme: 'parlante' })).toEqual([])
  expect(confondus({ ...jumelles, forme: 'coeur' }).length).toBe(1)
  const traits = ORDRE.map(e => JSON.stringify(voyant(allumer({ ...LAMPES_DE_BASE, forme: 'parlante' }), e, 0, 10, 2.2).map(p => p.slice(0, 4))))
  expect(new Set(traits).size).toBe(4)

  for (const forme of Object.keys(FORMES)) {
    for (const effet of Object.keys(EFFETS)) {
      for (const etat of ORDRE) {
        const dessins = [0, 400, 900, 1300].map(t => voyant(allumer({ ...LAMPES_DE_BASE, forme, effet }), etat, t, 10, 2.2))
        expect(dessins.flat().every(estSain)).toBe(true)
        // Allumé au moins une fois, avec la bonne couleur.
        expect(dessins.flat().some(p => p[4] === allumer(LAMPES_DE_BASE)[etat])).toBe(true)
      }
    }
  }
})

test('une ancienne version des réglages se relit sans rien perdre', () => {
  // Avant la garde-robe : un chapeau, et rien d'autre.
  expect(lireReglages({ chapeau: 'couronne', couleur: 'violet' })).toMatchObject({ tenue: { tete: 'couronne' }, couleur: 'violet' })
  // La version d'avant : ni forme, ni effet, ni tenues gardées. Rien ne s'ajoute, rien ne se perd.
  const ancienne = { ...lireReglages(undefined), couleur: 'theme', tenue: { tete: 'fete', yeux: 'rondes', cou: 'noeud' }, lampes: { travail: 'bleu', attente: 'jaune', calme: 'vert', souci: 'rose' } }
  expect(lireReglages(JSON.parse(JSON.stringify(ancienne)))).toEqual(ancienne)
  const gardee: Gardee = { tenue: { tete: 'canard', main: 'pain' }, couleur: 'galaxie' }
  const neuve = { ...ancienne, couleur: 'arcenciel', gardees: [gardee], lampes: { ...ancienne.lampes, forme: 'parlante', effet: 'halo' } }
  expect(lireReglages(JSON.parse(JSON.stringify(neuve)))).toEqual(neuve)
  // Ce qu'on ne connaît pas s'en va, sans emporter le reste.
  const abimee = lireReglages({ couleur: 'zzz', tenue: { tete: 'canard', yeux: 'constructor', dos: 3 }, lampes: { travail: 'toString', forme: 'zzz', effet: 1 }, gardees: [null, 'x', { tenue: {} }, { tenue: { tete: 'zzz' } }, { tenue: { cou: 'grelot' }, couleur: 'zzz' }, ...Array.from({ length: 30 }, () => gardee)] })
  expect(abimee).toMatchObject({ couleur: 'orange', tenue: { tete: 'canard' }, lampes: LAMPES_DE_BASE })
  expect(Object.keys(abimee.lampes).length).toBe(4)
  expect(abimee.gardees?.[0]).toEqual({ tenue: { cou: 'grelot' }, couleur: 'orange' })
  expect(abimee.gardees?.length).toBe(PENDERIE)
})

test('au hasard, il porte toujours quelque chose, et jamais deux fois la même chose', () => {
  let n = 7
  const hasard = () => (n = (n * 16_807) % 2_147_483_647) / 2_147_483_647
  const tirees = Array.from({ length: 200 }, () => auHasard(hasard))
  expect(tirees.every(x => Object.keys(x).length > 0 && estMemeTenue(lireTenue(x), x))).toBe(true)
  expect(new Set(tirees.map(x => JSON.stringify(x))).size > 190).toBe(true)
  expect(Object.keys(auHasard(() => 0.999))).toEqual(['tete'])
  expect(Object.keys(auHasard(() => 0)).length).toBe(TOUS.length)
})

test('chaque nom a son anglais, et tient sous sa vignette', () => {
  const noms = [...Object.values(EMPLACEMENTS), ...Object.values(ETATS), ...[COULEURS, LUMIERES, FINITIONS, FORMES, EFFETS, JEUX_DE_LAMPES, TENUES, ...Object.values(COSMETIQUES)].flatMap(x => Object.values(x as Record<string, { nom: string }>).map(c => c.nom))]
  expect(noms.filter(n => !Object.hasOwn(EN, n))).toEqual([])
  const sousVignette = Object.values(COSMETIQUES).flatMap(x => Object.values(x).map(c => c.nom))
  expect(sousVignette.flatMap(n => [n, EN[n] ?? '']).filter(n => n.length > 17)).toEqual([])
  // À un même endroit, deux vignettes ne portent pas le même nom, et ne montrent pas la même chose.
  for (const e of TOUS) {
    const cles = Object.keys(COSMETIQUES[e])
    expect(new Set(cles.map(c => COSMETIQUES[e][c]?.nom)).size).toBe(cles.length)
    expect(new Set(['', ...cles].map(c => vignetteDe({ couleur: '#4f8fe8' }, e, c))).size).toBe(cles.length + 1)
  }
  expect(Object.values(TENUES).every(x => vignetteTenue('#4f8fe8', x.tenue).length < 6000)).toBe(true)
})

const LOURDE: Gardee = { tenue: { tete: 'viking', yeux: 'masque', cou: 'fleurs', dos: 'tentacules', main: 'bouquet', pieds: 'lapins', motif: 'smoking' }, couleur: 'disco' }

test('la page « Tenue » : essayer, revenir, garder, jeter, tout enlever', async ($, on) => {
  const magasin = new Map<string, unknown>([['reglages', { langue: 'fr' }]])
  discussion(on, 'a', magasin)
  await $.session.start(depart(DOSSIER))
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  const garde = () => magasin.get('reglages') as { tenue: object; couleur: string; gardees?: Gardee[]; lampes: object }
  const apercu = async () => ((await ui.find({ type: 'Client', key: 'apercu' }))?.props as { props: { aspect: { tenue: object; finition?: string } } }).props.aspect
  await ui.press({ key: 'onglet-tenue' })
  // Tout nu : rien à enlever, rien à garder, rien à retrouver.
  for (const cle of ['enlever', 'garder', 'revenir']) expect(await ui.find({ type: 'Button', key: cle })).toBe(undefined)
  await ui.press({ key: 'complete-pirate' })
  expect(garde().tenue).toEqual(TENUES.pirate?.tenue)
  expect((await apercu()).tenue).toEqual(TENUES.pirate?.tenue)
  await ui.press({ key: 'garder' })
  expect(garde().gardees).toEqual([{ tenue: TENUES.pirate?.tenue, couleur: 'orange' }])
  // Déjà gardée : le bouton s'en va.
  expect(await ui.find({ type: 'Button', key: 'garder' })).toBe(undefined)
  await ui.press({ key: 'rayon-main' })
  await ui.press({ key: 'tenue-main-pain' })
  expect(garde().tenue).toEqual({ ...TENUES.pirate?.tenue, main: 'pain' })
  await ui.press({ key: 'revenir' })
  expect(garde().tenue).toEqual(TENUES.pirate?.tenue)
  await ui.press({ key: 'rayon-couleur' })
  await ui.press({ key: 'couleur-galaxie' })
  expect([garde().couleur, (await apercu()).finition]).toEqual(['galaxie', 'galaxie'])
  await ui.press({ key: 'hasard' })
  expect(Object.keys(garde().tenue).length > 0).toBe(true)
  await ui.press({ key: 'enlever' })
  expect(garde().tenue).toEqual({})
  await ui.press({ key: 'rayon-tenues' })
  await ui.press({ key: 'mienne-0' })
  expect(garde()).toMatchObject({ tenue: TENUES.pirate?.tenue, couleur: 'orange' })
  await ui.press({ key: 'jeter-0' })
  expect(garde().gardees?.length ?? 0).toBe(0)
  expect(garde().tenue).toEqual(TENUES.pirate?.tenue)
  await ui.unmount()
})

test('l’aperçu change tout de suite, et se laisse cliquer', async ($, on) => {
  discussion(on, 'a', new Map<string, unknown>([['reglages', { langue: 'fr' }]]))
  await $.session.start(depart(DOSSIER))
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  await ui.press({ key: 'onglet-tenue' })
  await ui.resize({ columns: 38, rows: 8, in: 'apercu' } as never)
  await ui.advance(200)
  const boites = async () => (await ui.findAll({ type: 'Box', in: 'apercu' })).length
  const nu = await boites()
  await ui.press({ key: 'complete-nimporte' })
  await ui.advance(50)
  expect((await boites()) > nu + 40).toBe(true)
  await ui.pointer({ type: 'down', x: 19, y: 5, button: 'left', in: 'apercu' } as never)
  await ui.advance(400)
  expect((await boites()) > nu).toBe(true)
  // Sur la page de l'ampoule, ils sont quatre, chacun dans son état.
  await ui.press({ key: 'rayon-voyant' })
  await ui.advance(100)
  const textes = (await ui.findAll({ type: 'Text', in: 'apercu' })).map(x => x.text)
  expect(textes).toEqual(['Travaille', 'T’attend', 'Fini', 'Souci'])
  await ui.unmount()
})

test('l’ampoule se règle d’un clic, et prévient quand deux états se ressemblent', async ($, on) => {
  const magasin = new Map<string, unknown>([['reglages', { langue: 'fr', lampes: { ...LAMPES_DE_BASE, attente: 'vert' } }]])
  discussion(on, 'a', magasin)
  await $.session.start(depart(DOSSIER))
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  const lampes = () => (magasin.get('reglages') as { lampes: object }).lampes
  const prevenu = async () => (await ui.findAll({ type: 'Text' })).some(x => /se ressemblent/.test(x.text))
  await ui.press({ key: 'onglet-tenue' })
  await ui.press({ key: 'rayon-voyant' })
  expect(await prevenu()).toBe(true)
  await ui.press({ key: 'forme-parlante' })
  expect(await prevenu()).toBe(false)
  await ui.press({ key: 'effet-halo' })
  await ui.press({ key: 'jeu-neon' })
  // Le jeu change les couleurs, pas la forme ni l'effet déjà choisis.
  expect(lampes()).toEqual({ ...JEUX_DE_LAMPES.neon?.lampes, forme: 'parlante', effet: 'halo' })
  await ui.press({ key: 'jeu-classique' })
  expect(lampes()).toEqual({ ...LAMPES_DE_BASE, forme: 'carree', effet: 'halo' })
  await ui.unmount()
})

test('chaque rayon tient dans ce que l’application accepte, en français comme en anglais', async ($, on) => {
  const magasin = new Map<string, unknown>([['reglages', { ...LOURDE, langue: 'en', gardees: Array.from({ length: PENDERIE }, () => LOURDE), lampes: { travail: 'blanc', attente: 'blanc', calme: 'blanc', souci: 'blanc' } }]])
  discussion(on, 'a', magasin)
  await $.session.start(depart(DOSSIER))
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  await ui.press({ key: 'onglet-tenue' })
  const traduits = new Set(Object.entries(EN).filter(([fr, en]) => fr !== en).map(([fr]) => fr))
  const anglais = new Set(Object.values(EN))

  for (const r of ['tenues', ...TOUS, 'couleur', 'voyant']) {
    await ui.press({ key: `rayon-${r}` })
    const racine = (await ui.findAll({ type: 'Box' }))[0]
    const taille = JSON.stringify(racine).length
    expect([r, taille < 95_000 ? 'tient' : taille]).toEqual([r, 'tient'])
    const textes = (await ui.findAll({ type: 'Text' })).map(x => x.text)
    expect([r, textes.filter(x => traduits.has(x) && !anglais.has(x))]).toEqual([r, []])
    expect([r, textes.filter(x => /[àâçèêéîïôùûœ«»]|penderie|couleur|tenue/i.test(x))]).toEqual([r, []])
  }
  await ui.unmount()
})
