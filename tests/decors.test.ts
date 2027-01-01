import { expect, test } from 'claude-code/testing'

import { type Ambiance, ambianceDe, AMBIANCES, GROUPES, nomDeScene, sceneDe, scenesDe, VITRES } from '../hooks/ambiances'
import { LUMIERES } from '../hooks/couleurs'
import { momentDuJour, saisonDe } from '../hooks/heures'
import { EN } from '../hooks/langues/en'
import { alleger } from '../hooks/legerete'
import { enCadence } from '../hooks/cadence'
import { DECORS_A_SOI, type DecorASoi, lireNomASoi, lireSoi, nomASoi, SOI_DE_BASE, type Teinte, TEINTES } from '../hooks/soi'
import { vignette } from '../hooks/apercus'
import { depart, discussion, heure, JEU, MIDI, PANE, styles } from './aide'
import { MESURES } from './decors.mesures'

type Mode = 'clair' | 'sombre'
type Rgb = readonly number[]

const rgb = (c: string): Rgb => [1, 3, 5].map(i => Number.parseInt(c.slice(i, i + 2), 16))
const lumiere = (c: Rgb) => c.map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * ([0.2126, 0.7152, 0.0722][i] ?? 0), 0)
const contraste = (a: Rgb, b: Rgb) => {
  const [x, y] = [lumiere(a), lumiere(b)]

  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
/** `a` posé sur `b`, avec cette opacité. */
const sur = (a: Rgb, b: Rgb, opacite: number): Rgb => a.map((v, i) => v * opacite + (b[i] ?? 0) * (1 - opacite))

const modes = (a: Ambiance): readonly Mode[] => (a.estSombre ? ['sombre'] : ['clair', 'sombre'])
/** Les couleurs que le thème donne à l'app. */
const palette = (a: Ambiance, m: Mode) => {
  const { inputs } = a.look?.colors as unknown as { inputs: Record<'light' | 'dark', Record<string, string>> }

  return (nom: string) => inputs[m === 'clair' ? 'light' : 'dark'][nom] as string
}
/**
 * Chaque couleur de texte de l'app, en clair puis en sombre, et le contraste qu'on lui veut : sur une surface, derrière la
 * vitre devant les couleurs ordinaires du décor, et devant son point le plus vif (un centième de l'image).
 */
const TEXTES: Record<string, readonly [clair: string, sombre: string, surface: number, ordinaire: number, vif: number]> = {
  principal: ['gray-900', 'gray-50', 7, 7, 6],
  second: ['gray-600', 'gray-200', 4.5, 4.5, 4.5],
  discret: ['gray-400', 'gray-400', 4.5, 4.5, 3.7],
  accent: ['role-accent-600', 'role-accent-300', 4.5, 3.9, 3],
  danger: ['role-danger-600', 'role-danger-250', 4.5, 3.9, 3],
  reussite: ['role-success-600', 'role-success-250', 4.5, 3.9, 3],
  alerte: ['role-warning-600', 'role-warning-300', 4.5, 3.9, 3],
  pro: ['role-pro-600', 'role-pro-300', 4.5, 3.5, 3],
}
const SURFACES: Record<Mode, readonly string[]> = { clair: ['gray-0', 'gray-10', 'gray-20'], sombre: ['gray-900', 'gray-850', 'gray-830', 'gray-800'] }
/** L'état d'une tâche, d'un fichier, d'un texte : ces couleurs-là veulent dire quelque chose. */
const ETATS = /^(role-(danger|success|warning)-(\d+|fill|fill-hover)|(text|fill)-git-\w+)$/
const NOUVEAUX = ['lave', 'peintre', 'colline', 'toits', 'ble', 'jardin', 'orage', 'lucioles', 'caravane', 'lanternes', 'chalet', 'station', 'bibliotheque', 'cabane', 'neon', 'cristaux', 'abysses', 'volcan', 'bornes', 'soi']
/** Ce qui est petit peut aller vite : gouttes, flocons proches, étoiles filantes, écume, voitures au loin, tirs des bornes. */
const PETITS: Record<string, readonly string[]> = {
  orage: ['p1', 'p2', 'em'], caravane: ['e1', 'e2'], chalet: ['g3'], cabane: ['d0', 'd1', 'd2', 'pl'], neon: ['a2', 'a3'], cristaux: ['go'], bornes: ['ti', 'by'], soi: ['f'],
}
const PORTES = Object.entries(AMBIANCES).filter(([, a]) => a.look !== undefined)
const DECORS = Object.keys(DECORS_A_SOI) as DecorASoi[]
const COULEURS = Object.keys(TEINTES) as Teinte[]
/** Le thème d'une scène mesurée ; pour un thème à soi, avec ses propres couleurs. */
const themeDe = (scene: string) => ambianceDe(scene.split('-')[0] as string, lireNomASoi(scene) ?? SOI_DE_BASE)
const source = (scene: string) => sceneDe(scene)?.source ?? ''
type Etape = { part: number; regle: string; crans: number }
/** Les boucles d'un décor allégé : qui bouge, en combien de temps, et par quelles étapes. */
function boucles(svg: string) {
  const etapes = new Map<string, Etape[]>()
  for (const [, nom = '', corps = ''] of svg.matchAll(/@keyframes ([\w-]+)\{((?:[^{}]*\{[^{}]*\})*)\}/g)) {
    const e = [...corps.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, ou = '', regle = '']) => ou.split(',').map(o => ({
      part: o === 'from' ? 0 : o === 'to' ? 1 : Number.parseFloat(o) / 100,
      regle: regle.replace(/;?animation-timing-function:[^;]*/, ''),
      crans: Number(regle.match(/steps\((\d+)\)/)?.[1] ?? 0),
    }))).sort((a, b) => a.part - b.part)
    etapes.set(nom, e[0]?.part === 0 ? e : [{ part: 0, regle: 'transform:translate(0px,0px)', crans: 0 }, ...e])
  }

  return [...svg.matchAll(/([^{}]+)\{[^{}]*?animation:([\w-]+) ([\d.]+)s steps\((\d+)\)([^;}]*)/g)].map(([, qui = '', nom = '', duree, crans, reste = '']) => ({
    qui, duree: Number(duree), depart: Number(reste.match(/(-?[\d.]+)s/)?.[1] ?? 0),
    morceaux: (etapes.get(nom) ?? []).slice(1).map((b, i) => ({ a: etapes.get(nom)?.[i] as Etape, b })).map(({ a, b }) => ({ a, b, crans: a.crans || Number(crans) })),
  }))
}
const place = (regle: string) => regle.match(/translate\((-?[\d.]+)px,(-?[\d.]+)px\)/)?.slice(1).map(Number)
/** La même empreinte que dans `outils/decors.py`. */
const empreinte = (texte: string) => {
  let h = 7
  for (let i = 0; i < texte.length; i += 1) h = (Math.imul(h, 31) + texte.charCodeAt(i)) >>> 0

  return h.toString(16)
}

test('chaque couleur de texte se lit sur toutes les surfaces de son thème', () => {
  const rates: string[] = []
  for (const [cle, a] of PORTES) for (const m of modes(a)) for (const [texte, [clair, sombre, voulu]] of Object.entries(TEXTES)) for (const s of SURFACES[m]) {
    const de = palette(a, m)
    const c = contraste(rgb(de(m === 'clair' ? clair : sombre)), rgb(de(s)))
    if (c < voulu) rates.push(`${cle} ${m}, ${texte} sur ${s} : ${c.toFixed(2)}`)
  }
  expect(rates).toEqual([])
})

test('chaque couleur de texte se lit devant le décor, même là où il est le plus vif', () => {
  // La vitre la plus fine des réglages.
  const opacite = Math.min(...Object.values(VITRES).map(v => v.glass.opacity))
  const rates: string[] = []
  for (const [scene, mesure] of Object.entries(MESURES)) for (const m of modes(themeDe(scene))) {
    const de = palette(themeDe(scene), m)
    const [a, b, c, d] = mesure[m] ?? []
    const [vif, ordinaire] = m === 'clair' ? [a, b] : [d, c]
    for (const [ou, decor] of [['ordinaire', ordinaire], ['vif', vif]] as const) {
      if (decor === undefined) { rates.push(`${scene} ${m} : pas mesuré`); continue }
      // La couleur de panneau la moins favorable aux mots.
      const vitre = sur(rgb(de(m === 'clair' ? 'gray-20' : 'gray-800')), rgb(decor), opacite)
      for (const [texte, [clair, sombre, , auCalme, auPire]] of Object.entries(TEXTES)) {
        const x = contraste(rgb(de(m === 'clair' ? clair : sombre)), vitre)
        if (x < (ou === 'vif' ? auPire : auCalme)) rates.push(`${scene} ${m}, ${texte}, ${ou} : ${x.toFixed(2)}`)
      }
      // Une réponse est posée tout droit sur le décor : elle aussi doit se lire.
      const nu = contraste(rgb(de(m === 'clair' ? 'gray-900' : 'gray-50')), rgb(decor))
      if (nu < (ou === 'vif' ? 2.2 : 3.5)) rates.push(`${scene} ${m}, sans vitre, ${ou} : ${nu.toFixed(2)}`)
    }
  }
  expect(rates).toEqual([])
})

test('les mesures sont celles des décors d’aujourd’hui', () => {
  // Un décor retouché ? Lancer `python outils/decors.py mesures`, puis relancer cet essai.
  const attendues = Object.keys(AMBIANCES).filter(cle => cle !== 'normal').flatMap(scenesDe)
  expect(attendues.filter(s => MESURES[s] === undefined)).toEqual([])
  expect(Object.entries(MESURES).filter(([s, m]) => m.marque !== empreinte(source(s))).map(([s]) => s)).toEqual([])
})

test('un voyant, une jauge ou une alerte garde sa couleur dans tous les thèmes', () => {
  const vues = new Map<string, Set<string>>()
  for (const [, a] of PORTES) for (const m of modes(a)) {
    const { inputs } = a.look?.colors as unknown as { inputs: Record<'light' | 'dark', Record<string, string>> }
    for (const [nom, c] of Object.entries(inputs[m === 'clair' ? 'light' : 'dark'])) if (ETATS.test(nom)) vues.set(`${nom} ${m}`, (vues.get(`${nom} ${m}`) ?? new Set()).add(c))
  }
  expect(vues.size > 50).toBe(true)
  expect([...vues].filter(([, c]) => c.size > 1).map(([nom]) => nom)).toEqual([])
  expect(Object.values(LUMIERES).every(l => /^#[0-9a-f]{6}$/.test(l.hex))).toBe(true)
})

test('le thème à soi est accepté par l’application dans toutes ses couleurs', () => {
  for (const fond of COULEURS) for (const touche of COULEURS) {
    const a = ambianceDe('soi', { ...SOI_DE_BASE, fond, touche })
    expect(a.problems.filter(p => p.startsWith("Desktop won't paint"))).toEqual([])
  }
  // Le nom de la scène suffit à la redessiner.
  for (const decor of DECORS) for (const fond of COULEURS) expect(lireNomASoi(nomASoi({ ...SOI_DE_BASE, decor, fond }))).toMatchObject({ decor, fond })
  expect(lireSoi({ fond: 'zzz', lumiere: 3, decor: 'neige' })).toEqual({ ...SOI_DE_BASE, decor: 'neige' })
  expect(lireSoi(undefined)).toEqual(SOI_DE_BASE)
  expect(sceneDe('soi-zzz-bleu-vert')).toBe(undefined)
  expect(sceneDe('colline-midi-ete')).toBe(undefined)
  expect(sceneDe('normal')).toBe(undefined)
})

test('les nouveaux décors ne pèsent pas plus que ceux d’avant', () => {
  // Les plus gros d'avant, sans compter « Terminal » : 15 329 caractères (cerisier), 261 formes (nuages), 34 pièces qui bougent (terminal).
  const scenes = [...NOUVEAUX.flatMap(scenesDe), ...DECORS.map(decor => nomASoi({ ...SOI_DE_BASE, decor }))]
  for (const scene of scenes) {
    const s = source(scene)
    const regles = new Set([...s.matchAll(/\.([\w-]+)\{[^{}]*?animation:/g)].map(m => m[1]))
    const pieces = [...s.matchAll(/class="([^"]+)"/g)].filter(m => (m[1] ?? '').split(' ').some(c => regles.has(c)))
    expect([scene, s.length < 15_500, (s.match(/<(path|circle|ellipse|rect|use)\b/g) ?? []).length <= 261, pieces.length > 0 && pieces.length <= 34]).toEqual([scene, true, true, true])
  }
})

test('chaque décor est un dessin que l’application accepte, et ne bouge que ce qui est léger', () => {
  const scenes = [...Object.keys(AMBIANCES).filter(cle => cle !== 'normal').flatMap(scenesDe), ...DECORS.map(decor => nomASoi({ ...SOI_DE_BASE, decor }))]
  expect(new Set(scenes.map(source)).size >= scenes.length - 1).toBe(true)
  for (const scene of scenes) {
    const s = source(scene)
    expect([scene, /^[A-Za-z0-9_-]{1,64}$/.test(scene), s.startsWith('<svg'), s.length <= 131_072]).toEqual([scene, true, true, true])
    // Ni image, ni script, ni adresse, ni flou calculé : rien que des formes.
    expect(s).not.toMatch(/<(image|script|foreignObject|filter|animate)|https?:\/\/(?!www\.w3\.org)|url\((?!#)|undefined|NaN/)
    const ids = new Set([...s.matchAll(/ id="([\w-]+)"/g)].map(m => m[1]))
    expect([...s.matchAll(/url\(#([\w-]+)\)|href="#([\w-]+)"/g)].map(m => m[1] ?? m[2]).filter(id => !ids.has(id))).toEqual([])
    const etapes = [...s.matchAll(/@keyframes [\w-]+\{((?:[^{}]*\{[^{}]*\})*)\}/g)].map(m => m[1] ?? '').join('')
    expect([...etapes.matchAll(/[{;]([a-z-]+):/g)].map(m => m[1]).filter(p => p !== 'transform' && p !== 'opacity' && p !== 'animation-timing-function')).toEqual([])
    // Chaque boucle avance par paliers, ou s'arrête, selon les mouvements choisis dans les réglages.
    const boucles = s.match(/animation:/g)?.length ?? 0
    expect([scene, alleger(s, 12).match(/s steps\(\d+\)/g)?.length, alleger(s, 0).match(/ paused/g)?.length]).toEqual([scene, boucles, boucles])
    // Rien ne clignote : aucune lumière ne fait l'aller-retour en moins d'une seconde.
    const durees = [...s.matchAll(/animation:[\w-]+ ([\d.]+)s/g)].map(m => Number(m[1]))
    expect([scene, durees.every(d => d >= 1)]).toEqual([scene, true])
  }
})

test('toutes les boucles d’un décor avancent aux mêmes instants', () => {
  // Douze images par seconde en tout, et pas douze par boucle : c'est ce qui coûte le plus à la carte graphique.
  const entier = (x: number) => Math.abs(x - Math.round(x)) < 0.05
  const rates: string[] = []
  for (const scene of [...Object.keys(AMBIANCES).filter(cle => cle !== 'normal').flatMap(scenesDe), ...DECORS.map(decor => nomASoi({ ...SOI_DE_BASE, decor }))]) {
    const s = alleger(source(scene), 12)
    for (const { qui, duree, depart: debut, morceaux } of boucles(s)) {
      if (!entier(duree * 12) || !entier(debut * 12)) rates.push(`${scene} ${qui} : ${duree} s, départ ${debut} s`)
      for (const { a, b, crans } of morceaux) if (a.regle !== b.regle && !(entier(a.part * duree * 12) && entier(((b.part - a.part) * duree * 12) / crans))) rates.push(`${scene} ${qui} : de ${a.part} à ${b.part}`)
    }
    for (const [, d] of s.matchAll(/animation-delay:(-?[\d.]+)s/g)) if (!entier(Number(d) * 12)) rates.push(`${scene} : départ ${d} s`)
  }
  expect(rates).toEqual([])
})

test('les grandes formes vont assez lentement pour avancer par paliers', () => {
  const rates: string[] = []
  for (const scene of [...NOUVEAUX.flatMap(scenesDe), ...DECORS.map(decor => nomASoi({ ...SOI_DE_BASE, decor }))]) for (const { qui, duree, morceaux } of boucles(alleger(source(scene), 12))) {
    if (PETITS[scene.split('-')[0] as string]?.some(c => qui.endsWith(`.${c}`))) continue
    const vitesse = Math.max(0, ...morceaux.map(({ a, b }) => {
      const [de, vers] = [place(a.regle), place(b.regle)]

      return de === undefined || vers === undefined ? 0 : Math.hypot((vers[0] ?? 0) - (de[0] ?? 0), (vers[1] ?? 0) - (de[1] ?? 0)) / ((b.part - a.part) * duree)
    }))
    if (vitesse > 30) rates.push(`${scene} ${qui} : ${Math.round(vitesse)} unités par seconde`)
  }
  expect(rates).toEqual([])
})

test('mettre en cadence garde le mouvement', () => {
  const fait = enCadence('@keyframes x{0%{transform:translate(0px,0px);opacity:0}13%{opacity:1}100%{transform:translate(100px,-50px);opacity:0}}.x{animation:x 10.1s linear -3.3s infinite}')
  expect(fait).toMatch(/\.x\{animation:x 10s linear -3\.25s infinite\}$/)
  // Le sommet reste vers 13 %, et le glissement n'a pas de creux là où une étape ne disait rien.
  expect(fait).toMatch(/12\.5%\{transform:translate\(12\.5px,-6\.25px\);opacity:1\}/)
  expect(fait).toMatch(/100%\{transform:translate\(100px,-50px\);opacity:0\}/)
  // Une boucle déjà régulière ne change pas.
  const simple = '@keyframes y{from{opacity:0}to{opacity:1}}.y{animation:y 7s ease-in-out infinite alternate}'
  expect(enCadence(simple)).toBe(simple)
})

test('la colline et la ville suivent l’heure et la saison', () => {
  const de = (mois: number, h: number) => new Date(2027, mois, 15, h)
  expect([3, 7, 9, 10, 17, 18, 21, 22].map(h => momentDuJour(de(5, h)))).toEqual(['nuit', 'matin', 'matin', 'jour', 'jour', 'soir', 'soir', 'nuit'])
  expect([0, 2, 5, 8, 11].map(m => saisonDe(de(m, 12)))).toEqual(['hiver', 'printemps', 'ete', 'automne', 'hiver'])
  expect(nomDeScene('colline', de(3, 8), SOI_DE_BASE)).toBe('colline-matin-printemps')
  expect(nomDeScene('toits', de(3, 23), SOI_DE_BASE)).toBe('toits-nuit')
  expect(nomDeScene('lave', de(3, 23), SOI_DE_BASE)).toBe('lave')
  expect([scenesDe('colline').length, scenesDe('toits').length, scenesDe('lave')]).toEqual([16, 4, ['lave']])
})

test('le décor change avec l’heure, sans rien reposer entre-temps', async ($, on) => {
  const tics: (() => void)[] = []
  heure.ms = new Date(2027, 0, 1, 9).getTime()
  const poses = discussion(on, 'a', new Map<string, unknown>([['choix:a', 'colline']]), [], undefined, ms => new Promise(f => { if (ms === 20_000) tics.push(f) }))
  await $.session.start(depart(JEU))
  // Un panneau ouvert, pour laisser passer le temps.
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  const passer = async () => {
    for (const t of tics.splice(0)) t()
    await ui.advance(100)
  }
  await passer()
  await passer()
  heure.ms = new Date(2027, 0, 1, 18, 1).getTime()
  await passer()
  await passer()
  heure.ms = MIDI
  await ui.unmount()
  expect(poses).toEqual(['colline-matin-hiver', 'colline-soir-hiver'])
})

test('chaque thème a son aperçu, sa famille et son anglais', () => {
  const apercus = Object.keys(AMBIANCES).map(cle => vignette(cle, SOI_DE_BASE))
  expect(apercus.every(v => v.startsWith('<svg') && v.length < 1700 && !/animation|undefined|NaN/.test(v))).toBe(true)
  expect(new Set(apercus).size).toBe(apercus.length)
  for (const cle of NOUVEAUX) {
    const a = AMBIANCES[cle] as Ambiance
    expect([cle, a.groupe in GROUPES, a.nom in EN || cle === 'soi', a.detail in EN]).toEqual([cle, true, true, true])
  }
  expect([...Object.values(GROUPES), ...Object.values(TEINTES).map(t => t.nom)].filter(t => !(t in EN))).toEqual([])
  expect(new Set(Object.values(AMBIANCES).map(a => a.nom)).size).toBe(Object.keys(AMBIANCES).length)
})

test('chaque thème a sa bulle, et les mots y restent lisibles', () => {
  const dessins = new Set<string>()
  for (const [cle, a] of PORTES) {
    const bulles = [a.style?.UserMessage ?? []].flat()
    for (const b of bulles) {
      const v = (b.fill as { vector?: { viewBox: number; slice: number; paths: readonly { d: string; color?: string }[] } } | undefined)?.vector
      expect([cle, v !== undefined]).toEqual([cle, cle !== 'soi'])
      if (v === undefined) continue
      // Sous les mots, la couleur de la bulle : celle que le dessin a en son milieu.
      expect([cle, contraste(rgb(String(b.color)), rgb(String(b.backgroundColor))) >= 7, v.paths.some(p => p.color === b.backgroundColor)]).toEqual([cle, true, true])
      expect([cle, v.paths.length <= 64 && v.paths.every(p => p.d !== '' && !/NaN|undefined/.test(p.d))]).toEqual([cle, true])
      dessins.add(JSON.stringify(v.paths))
    }
  }
  expect(dessins.size >= PORTES.length - 1).toBe(true)
})

test('le panneau : un favori, une surprise, et un thème à soi', async ($, on) => {
  const magasin = new Map<string, unknown>([['themes', { projets: {}, flou: 'fort' }]])
  const poses = discussion(on, 'a', magasin)
  await $.session.start(depart('C:\\Projets'))
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  await ui.press({ key: 'etalage-nuit' })
  await ui.press({ key: 'pour-tous' })
  await ui.press({ key: 'ambiance-lucioles' })
  await ui.press({ key: 'favori' })
  await ui.press({ key: 'surprise' })
  const surprise = (magasin.get('themes') as { defaut: string }).defaut
  expect(surprise !== 'lucioles' && surprise !== 'normal' && surprise !== 'soi' && surprise in AMBIANCES).toBe(true)
  await ui.press({ key: 'etalage-favoris' })
  await ui.press({ key: 'ambiance-lucioles' })
  await ui.press({ key: 'etalage-soi' })
  await ui.press({ key: 'soi-porter' })
  await ui.press({ key: 'soi-fond-vert' })
  await ui.press({ key: 'soi-touche-rose' })
  await ui.press({ key: 'soi-decor-neige' })
  expect(magasin.get('themes')).toEqual({ projets: {}, defaut: 'soi', flou: 'fort', favoris: ['lucioles'], soi: { ...SOI_DE_BASE, fond: 'vert', touche: 'rose', decor: 'neige' } })
  // Chaque retouche se voit tout de suite, même celle qui ne change que les boutons.
  expect(poses.slice(-4)).toEqual(['soi-vagues-bleu-violet', 'soi-vagues-vert-violet', 'soi-vagues-vert-violet', 'soi-neige-vert-violet'])
  await ui.press({ key: 'etalage-tous' })
  await ui.press({ key: 'ambiance-lucioles' })
  await ui.press({ key: 'favori' })
  expect(magasin.get('themes')).toMatchObject({ favoris: [], defaut: 'lucioles' })
  await ui.unmount()
})

test('en anglais, aucun texte du panneau ne reste en français', async ($, on) => {
  discussion(on, 'a', new Map<string, unknown>([['themes', { projets: {}, defaut: 'colline', favoris: ['lave'] }], ['reglages', { langue: 'en' }]]))
  await $.session.start(depart('C:\\Projets'))
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  const texte = JSON.stringify(await ui.drawn())
  await ui.unmount()
  for (const mot of ['Surprise me', 'Lava lamp', 'Around the clock']) expect(texte.includes(mot)).toBe(true)
  for (const mot of ['Surprends-moi', 'Lampe à lave', 'Choisir un décor', 'Garder en favori', 'À moi', 'Le fond']) expect([mot, texte.includes(mot)]).toEqual([mot, false])
  // Les dessins comptent aussi : tout le panneau doit rester facile à envoyer.
  expect([texte.length < 100_000, texte.length]).toEqual([true, texte.length])
  expect(styles.length > 0).toBe(true)
})
