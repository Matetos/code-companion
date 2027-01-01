import { expect, test } from 'claude-code/testing'

import { AMBIANCES } from '../hooks/ambiances'
import { duree, jauges } from '../hooks/limites'
import { GRILLE, pixels } from '../hooks/bot'
import { COSMETIQUES, lireTenue } from '../hooks/cosmetiques'
import { GADGETS, type Gadget } from '../hooks/gadgets'
import { avancerPartie, caseDe, type Commande, commencer, NOMS, type Partie } from '../hooks/jeux'
import { casesDe, menuDe, NOMS_PAGES } from '../hooks/menu'
import { choisir, ECHELLE, lireMere, lirePetits, placesDe, solDe } from '../hooks/famille'
import { attraper, avancerJeu, DU_CIEL, lancer, RETOURS, vueDe } from '../hooks/jeu'
import { avancer, dansLaBulle, depart as poser, dureeLecture, fouiller, hauteurDe, echelleSure, lignesDe, TAILLE } from '../hooks/marche'
import { AVIS, avisSur, detailDe, enLignes, GESTES, muet, parler, PHRASES, PHRASES_EFFORT, phrasesDe, type Sujet } from '../hooks/paroles'
import { lireReglages, TAILLES } from '../hooks/reglages'
import { alleger } from '../hooks/legerete'
import { projetDe } from '../hooks/projets'
import { changementEffort, effortDe, genreDe, momentDe, reagirA, REACTIONS, seuilFranchi, type Genre } from '../hooks/reactions'
import { lirePerso } from '../hooks/perso'
import { pourLaVoix } from '../hooks/register'
import { choisirScene, roleDuPetit, SCENES } from '../hooks/scenes'
import { TEMPERAMENTS } from '../hooks/temperaments'
import { VARIANTES } from '../hooks/attitudes'
import type { Emplacement, Temperament } from '../types'
import { discussion, JEU, LIBRE, PERSO } from './aide'

const ligne = (sessionId: string, title: string, state: string, plus: Record<string, unknown> = {}) => ({ sessionId, title, state, live: true, isArchived: false, nestedUnder: 'local_moi', startedBy: 'local_moi', ...plus })

test("aucune ambiance n'est refusée par l'application", () => {
  for (const a of Object.values(AMBIANCES)) {
    expect(a.problems.filter(p => p.startsWith("Desktop won't paint"))).toEqual([])
  }
})

test('le projet se lit dans le dossier, puis dans le nom', () => {
  const { projets } = lirePerso(JSON.stringify(PERSO))
  expect(projetDe(JEU, 'Tilleul', projets).cle).toBe('menage')
  expect(projetDe('C:\\Users\\lea\\Mon Potager', 'Semis', projets).cle).toBe('potager')
  expect(projetDe('C:\\Projets', 'Tilleul', projets).cle).toBe('tilleul')
  expect(projetDe('C:\\Projets\\Tilleul\\tilleul-mobile', '', projets).cle).toBe('tilleul')
  for (const d of ['C:\\', 'C:\\Projets', 'C:\\Users\\lea', '/home/lea', 'C:\\a\\scratch-workspaces\\x\\scratch-2026-12-31-1']) expect(projetDe(d, 'Brouillon').cle).toBe('autre')
  // Chez n'importe qui : le nom du dossier.
  expect(lirePerso('{')).toEqual({ projets: [], dictee: false })
  expect(projetDe('/home/lea/code/mon-super_jeu', '').nom).toBe('Mon super jeu')
  expect(projetDe('D:\\dev\\recettes\\.claude\\worktrees\\essai', '').nom).toBe('Recettes')
})

test('dans la bulle, le bot parcourt toutes les lignes sans disparaître', () => {
  const mots = (n: number) => Array.from({ length: n }, (_, i) => 'mot'.repeat(1 + (i % 3))).join(' ')

  for (const [columns, texte] of [[70, mots(110)], [70, mots(25)], [14, 'suite'], [70, `${mots(12)}\n\n${mots(40)}`]] as const) {
    const duree = dureeLecture(texte)
    const lignes = lignesDe(texte, columns)
    const places = Array.from({ length: duree / 10 }, (_, i) => dansLaBulle(texte, columns, duree, i * 10))
    expect(duree < 3900).toBe(true)
    // Toujours la même taille, et pas de saut d'un point à un autre.
    expect(new Set(places.map(q => q.s)).size).toBe(1)
    expect(places.every((q, i) => i === 0 || Math.hypot(q.x - (places[i - 1]?.x ?? 0), 2 * (q.y - (places[i - 1]?.y ?? 0))) < 5)).toBe(true)
    const haut = hauteurDe(lignes.length)
    expect(places.every(q => q.y > -0.3 && q.y + TAILLE.h * q.s <= haut + 0.01)).toBe(true)
    // La première et la dernière ligne sont vues, et les deux bouts des lignes aussi.
    const centres = places.map(q => (q.y + (TAILLE.h * q.s) / 2) / haut)
    expect(lignes.length < 4 || (Math.min(...centres) < 0.25 && Math.max(...centres) > 0.6)).toBe(true)
    const large = Math.max(...lignes)
    expect(places.some(q => q.x < 2) && places.some(q => q.x + TAILLE.l * q.s > large * 0.9)).toBe(true)
  }
})

test('lancé, le bot revient toujours à sa place, sans sortir de sa zone', () => {
  for (const r of [{ columns: 82, rows: 14 }, { columns: 40, rows: 7 }])
    for (const retour of RETOURS)
      for (const [vx, vy] of [[120, -40], [-90, -50], [0, 0], [30, 50], [140, 10], [5, -20]] as const)
        for (const x of [0, 12, r.columns - TAILLE.l]) {
          let j: ReturnType<typeof avancerJeu> = lancer({ x, y: 1, s: 1 }, vx, vy, retour)
          let n = 0
          let dernier = j.pos
          let estDedans = true

          while (j !== null && n < 400) {
            const q = vueDe(j.pos, j.mode, r)
            estDedans &&= q.x >= 0 && q.x + TAILLE.l * q.s <= r.columns + 1.6 && q.y >= 0 && q.s > 0.15 && q.y <= r.rows - TAILLE.h + 0.01
            dernier = j.pos
            j = avancerJeu(j, r, 40)
            n += 1
          }
          expect([retour, x, estDedans, j]).toEqual([retour, x, true, null])
          expect(Math.abs(dernier.x - 1) < 6).toBe(true)
        }
  // Parti au loin, il revient toujours avec un gadget.
  for (const retour of RETOURS) {
    const vus = new Set<string>()
    let j: ReturnType<typeof avancerJeu> = lancer({ x: 40, y: 6, s: 1 }, 20, -45, retour)
    for (let n = 0; n < 400 && j !== null; n++) {
      vus.add(j.mode)
      j = avancerJeu(j, { columns: 82, rows: 14 }, 40)
    }
    expect(Object.values(DU_CIEL).some(g => vus.has(g))).toBe(true)
  }
  expect(avancerJeu(attraper({ x: 5, y: 2, s: 1 }), { columns: 82, rows: 14 }, 40)?.mode).toBe('tenu')
})

test('il annonce son travail, puis se tait presque toujours', () => {
  const s: Sujet = { cle: 'travail', geste: 'ecrit', detail: 'Je modifie bot.ts', avis: { n: 0, texte: '' }, projet: 'Recettes', vols: 0, effort: 'max' }
  let graine = 1
  const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647
  let b = muet()
  const dits: string[] = []

  let parle = 0

  for (let t = 0; t < 1_200_000; t += 100) {
    const suite = parler(b, s, t, hasard)
    if (suite !== b && suite.texte !== '') dits.push(suite.texte)
    b = suite
    parle += b.texte === '' ? 0 : 100
  }
  expect(parle / 1_200_000 < 0.15 && dits.length > 10).toBe(true)
  // Il annonce la fin tout de suite, et répond quand on joue avec lui.
  b = parler(b, { ...s, cle: 'fini' }, 1_200_000, hasard)
  expect([...phrasesDe('fini', 'Recettes')]).toContain(b.texte)
  b = parler(b, { ...s, cle: 'tenu' }, 1_201_000, hasard)
  expect([...PHRASES.tenu]).toContain(b.texte)
  const apres = parler(b, { ...s, cle: 'fini' }, 1_209_000, hasard)
  expect(apres.texte).toBe('')
  expect(dits[0]).toBe('Je modifie bot.ts')
  expect(dits.filter((_, i) => i % 2 === 0).every(d => d === 'Je modifie bot.ts')).toBe(true)
  expect(new Set(dits.filter((_, i) => i % 2 === 1)).size > 3).toBe(true)
  expect(detailDe('Read', { file_path: 'C:\\a\\b.gd' })).toBe('Je lis b.gd')
  expect(detailDe('Truc', {})).toBe('')
  expect([...AVIS.souci]).toContain(avisSur('La porte de la cuisine ne marche pas', [], () => 0.5))
  for (const p of [...Object.values(PHRASES), ...Object.values(GESTES)].flat()) expect(enLignes(p, 38).endsWith('……')).toBe(false)
  // Trois lignes au plus dans la bulle : aucune phrase n'y est coupée.
  for (const p of [...Object.values(PHRASES), ...Object.values(GESTES), ...Object.values(AVIS), ...Object.values(PHRASES_EFFORT), ...Object.values(REACTIONS).map(r => r.phrases)].flat()) expect(enLignes(p, 38).replace(/\n/g, ' ')).toBe(p)
  expect(enLignes('un deux trois', 7)).toBe('un deux\ntrois')
})

test('le bot de la barre part, disparaît et revient à sa place', () => {
  const r = { columns: 82, rows: 14 }
  let m = poser(r)
  const phases = new Set<string>()

  for (let i = 0; i < 100; i++) {
    m = avancer(m, i < 50, r, 50)
    phases.add(m.phase)
  }
  expect([...phases]).toEqual(['part', 'absent', 'revient', 'maison'])
  expect(m.pos).toEqual(poser(r).pos)
})

test('le bot reste posé sur la barre, et chaque pose bouge', () => {
  for (const pose of ['repos', 'recu', 'travail', 'attente', 'fini', 'dodo', 'sonne', 'parachute', 'bonds'] as const)
    for (const geste of ['pense', 'cherche', 'ecrit', 'commande'] as const) {
      const images = Array.from({ length: 200 }, (_, i) => pixels({ pose, geste, t: i * 50 }))
      const bas = Math.max(...images.flat().map(([, y, , h]) => y + h))
      expect(Math.abs(bas - GRILLE.h) < 0.01).toBe(true)
      expect(images.flat().every(([, , l, h]) => l >= 0 && h >= 0)).toBe(true)
      expect(new Set(images.map(x => JSON.stringify(x))).size > 20).toBe(true)
    }
})

test('la voix ne lit ni code ni liens', () => {
  expect(pourLaVoix('**Oui** : [Tilleul](#x)\n```js\nfoo()\n```\nfin')).toBe('Oui : Tilleul\n (un bloc de code) \nfin')
})

test('les jauges se calculent', () => {
  const t = Date.parse('2027-01-01T10:00:00Z')
  const j = jauges(
    [
      { kind: 'seven_day', percentUsed: 88.4, resetsAt: '2027-01-04T15:00:00Z' },
      { kind: 'five_hour', percentUsed: 97, resetsAt: '2027-01-01T09:00:00Z' },
    ],
    t,
  )
  expect(j.map(x => x.cle)).toEqual(['session', 'semaine'])
  expect(j.map(x => [x.valeur, x.reste])).toEqual([['0 %', ''], ['88 %', '3 j 5 h']])
  expect(j.map(x => x.quand)).toEqual(['', expect.stringMatching(/^(lundi|mardi) à \d\d:\d\d$/)])
  expect(jauges([], t).length).toBe(2)
  expect([duree(20_000), duree(65 * 60_000)]).toEqual(['1 min', '1 h 05'])
})

test('il reconnaît ce qui arrive pendant le travail', () => {
  expect(genreDe('Bash', 'npm test', false, '12 passed')).toBe('testsOk')
  expect(genreDe('Bash', 'npm run test | tail', false, '2 failed, 10 passed')).toBe('testsKo')
  expect(genreDe('Bash', 'git add a && git commit -m "x"', false, '')).toBe('commit')
  expect(genreDe('Bash', 'git -C a commit -m x && git push', false, '')).toBe('push')
  expect(genreDe('Bash', 'git push', true, '')).toBe('erreur')
  expect(genreDe('Bash', 'ls', false, '')).toBe(null)
  const p = new Map<string, number>()
  expect([50, 61, 70, 86, 2].map(x => seuilFranchi(p, 's', x))).toEqual([null, 'limite60', null, 'limite85', 'limite0'])
  expect([new Date(2026, 11, 25, 15), new Date(2027, 0, 4, 9), new Date(2027, 0, 5, 3), new Date(2027, 0, 5, 15)].map(momentDe)).toEqual(['noel', 'lundi', 'nuit', null])
})

test('aucune phrase à trou ne garde son trou', () => {
  const mots = { projet: 'Recettes', fichier: 'a.ts', nom: 'Session' }
  for (const g of Object.keys(REACTIONS) as Genre[]) for (let i = 0; i < 1; i += 0.1) expect(reagirA(g, mots, [], () => i).texte).not.toMatch(/[{}]|^$/)
  for (let i = 0; i < 1; i += 0.1) expect(reagirA('push', {}, [], () => i).texte).not.toMatch(/[{}]|^$/)
  expect([...AVIS.parfait, ...AVIS.court]).toContain(avisSur('C’est génial !', [], () => 0.5))
})

test('il change de tenue et de paroles selon l’effort', () => {
  expect([changementEffort(null, 'max'), changementEffort('low', 'high'), changementEffort('max', 'low'), changementEffort('high', 'max'), changementEffort('low', 'low')]).toEqual([null, 'effortPlus', 'effortMoins', 'effortMax', null])
  expect([effortDe('xhigh'), effortDe(undefined), effortDe(12)]).toEqual(['xhigh', 'medium', 'medium'])
  const tenues = (['low', 'medium', 'high', 'xhigh', 'max'] as const).map(e => JSON.stringify(pixels({ pose: 'travail', t: 500, effort: e })))
  expect(new Set(tenues).size).toBe(5)
  // Hors du travail, il est le même partout.
  expect(pixels({ pose: 'repos', t: 500, effort: 'max' })).toEqual(pixels({ pose: 'repos', t: 500 }))
})

test('les sous-discussions se lisent dans la liste de l’app', () => {
  const liste = [
    ligne('c', 'Trois', 'needs_input'),
    ligne('b', 'Deux', 'working'),
    ligne('a', 'Un', 'idle'),
    ligne('x', 'Fermée', 'idle', { live: false }),
    ligne('y', 'Rangée', 'unread', { isArchived: true }),
    ligne('z', 'Petite-fille', 'working', { nestedUnder: 'a', startedBy: 'a' }),
  ]
  const lus = lirePetits(JSON.stringify(liste), 'local_moi')
  expect(lus.map(p => `${p.id} ${p.etat}`)).toEqual(['b travail', 'c attente'])
  // Chacun garde sa place, même quand l'app change l'ordre ; un nouveau arrive au bout.
  const apres = lirePetits(JSON.stringify([ligne('a', 'Un', 'unread'), ligne('d', 'Quatre', 'working'), ...liste.slice(0, 2)]), 'local_moi', lus)
  expect(apres.map(p => `${p.id} ${p.etat}`)).toEqual(['b travail', 'c attente', 'd travail'])
  expect(lirePetits('{"oups"', 'local_moi', lus)).toEqual(lus)
  expect(choisir(apres, 2).map(p => p.id)).toEqual(['b', 'c'])
})

test('lancé, un petit retombe sur ses pattes et rentre à sa place', () => {
  const r = { columns: 82, rows: 14 }
  expect(placesDe(82, 8.8).length).toBe(8)
  for (const x of placesDe(82, 8.8))
    for (const retour of RETOURS)
      for (const [vx, vy] of [[120, -40], [-90, -50], [0, 0], [30, 50], [-40, 5]] as const) {
        let j: ReturnType<typeof avancerJeu> = lancer({ x: 40, y: 2, s: ECHELLE }, vx, vy, retour)
        let n = 0
        let dernier = j.pos
        let estDedans = true
        while (j !== null && n < 500) {
          const q = vueDe(j.pos, j.mode, r)
          estDedans &&= q.x >= 0 && q.x + TAILLE.l * q.s <= r.columns + 1.6 && q.y >= 0 && q.y <= r.rows - TAILLE.h * q.s + 0.01
          dernier = j.pos
          j = avancerJeu(j, r, 40, { x, s: ECHELLE, sol: solDe(r) })
          n += 1
        }
        expect([retour, x, estDedans, j]).toEqual([retour, x, true, null])
        expect(Math.abs(dernier.x - x) < 7).toBe(true)
      }
})

test('à fond, il ne ressemble plus du tout à l’extra', () => {
  for (const geste of ['pense', 'cherche', 'ecrit', 'commande'] as const) {
    const images = Array.from({ length: 200 }, (_, i) => pixels({ pose: 'travail', geste, t: i * 50, effort: 'max' }))
    expect(images.flat().every(([, y, l, h]) => l >= 0 && h >= 0 && y + h <= GRILLE.h + 0.01)).toBe(true)
    const couleurs = (e: 'xhigh' | 'max') => new Set(pixels({ pose: 'travail', geste, t: 700, effort: e }).map(p => p[4]))
    expect(couleurs('max').has('#c8283c')).toBe(false)
    expect([...couleurs('max')].filter(c => !couleurs('xhigh').has(c)).length > 4).toBe(true)
  }
})

test('les petits fouillent le message sans sortir par le bas ni sauter', () => {
  for (const texte of ['suite', 'mot '.repeat(40), 'mot mot '.repeat(150)])
    for (let i = 0; i < 5; i++) {
      const duree = dureeLecture(texte)
      const haut = hauteurDe(lignesDe(texte, 70).length)
      const places = Array.from({ length: duree / 20 }, (_, n) => fouiller(texte, 70, duree, n * 20, i))
      expect(places.every(p => p.y > -0.5 && p.y + TAILLE.h * p.s <= haut + 0.01)).toBe(true)
      expect(places.every((p, n) => n === 0 || Math.abs(p.x - (places[n - 1]?.x ?? 0)) < 10)).toBe(true)
      expect(places[0]?.x === 70 || (places[0]?.x ?? 0) < 0).toBe(true)
    }
})

test('les mini-jeux se jouent, se gagnent et se perdent', () => {
  let graine = 7
  const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647
  const c = { l: 66, h: 12 }
  const jouer = (jeu: (typeof NOMS)[number], pilote: (p: Partie) => Commande, max = 400) => {
    let p = commencer(jeu, c, hasard)
    for (let n = 0; n < max * 30 && p.fin === null; n++) p = avancerPartie(p, c, 1 / 30, pilote(p), hasard)
    return p
  }
  const rien = () => ({ x: 33, y: 0, clic: false })
  for (const jeu of NOMS) expect(jouer(jeu, rien).fin === null).toBe(false)
  expect(jouer('pong', rien).fin).toBe('perdu')
  // Un bon joueur, qui renvoie du bord de la raquette, finit par battre le bot.
  let cote = 1
  const pong = jouer('pong', p => {
    if (p.jeu !== 'pong') return rien()
    if (p.b.vx > 0) cote = p.b.y > c.h / 2 ? 1 : -1
    return { x: 0, y: p.b.y + cote * 1.2, clic: false }
  })
  expect(pong.fin).toBe('gagne')
  const saute = jouer('course', p => ({ x: 0, y: 0, clic: p.jeu === 'course' && p.obstacles.some(o => o.x > 9 && o.x < 9 + (26 + Math.min(24, p.t * 0.55)) * 0.16) }), 60)
  expect(saute.score > 300).toBe(true)
  const tape = jouer('tape', p => {
    const i = p.jeu === 'tape' ? p.trous.findIndex(o => o !== null && o.type !== 'bebe' && o.touche === null) : -1
    const k = caseDe(Math.max(0, i), c)
    return { x: k.x + 2, y: k.y + 2, clic: i >= 0 }
  })
  expect(tape.score > 25).toBe(true)
  const pluie = jouer('pluie', p => {
    const o = p.jeu === 'pluie' ? p.objets.filter(q => q.type !== 'bug').sort((a, b) => b.y - a.y)[0] : undefined
    return { x: o?.x ?? 33, y: 0, clic: false }
  })
  expect(pluie.score > 3).toBe(true)
})

const finis = (images: ReturnType<typeof pixels>[]) => images.flat().every(([x, y, l, h]) => [x, y, l, h].every(Number.isFinite) && l >= 0 && h >= 0)

test('chaque objet se dessine', () => {
  for (const g of Object.keys(GADGETS) as Gadget[]) {
    const images = Array.from({ length: GADGETS[g].dureeMs / 50 }, (_, i) => pixels({ pose: g, t: i * 50 }))
    expect(images.flat().every(([x, y, l, h]) => [x, y, l, h].every(Number.isFinite) && l >= 0 && h >= 0 && y + h < 16.6)).toBe(true)
    expect(new Set(images.map(x => JSON.stringify(x))).size > 20).toBe(true)
  }
})

test('chaque cosmétique et chaque attitude se dessinent', () => {
  const nu = JSON.stringify(pixels({ pose: 'repos', t: 0 }))
  const vus = (Object.keys(COSMETIQUES) as Emplacement[]).flatMap(e => Object.keys(COSMETIQUES[e]).map(cle => JSON.stringify(pixels({ pose: 'repos', t: 0 }, { tenue: { [e]: cle } }))))
  expect(new Set([nu, ...vus]).size).toBe(vus.length + 1)
  expect(new Set(VARIANTES.map(v => v.cle)).size).toBe(VARIANTES.length)
  for (const v of VARIANTES) {
    const images = Array.from({ length: 200 }, (_, i) => pixels({ pose: v.pose, geste: v.geste ?? 'pense', t: i * 50, variante: v.cle, effort: v.efforts?.[0] ?? 'medium' }))
    expect(finis(images)).toBe(true)
    expect(new Set(images.map(x => JSON.stringify(x))).size > 20).toBe(true)
  }
})

test('chaque scène et chaque caractère se dessinent', () => {
  for (const s of SCENES) for (const role of [roleDuPetit(s), s.grand]) if (role !== undefined) expect(finis(Array.from({ length: s.dureeMs / 50 }, (_, i) => pixels({ pose: 'scene', t: i * 50, depuis: i * 50, role })))).toBe(true)
  for (const t of Object.keys(TEMPERAMENTS) as Temperament[]) {
    expect(finis(['repos', 'travail', 'fini', 'dodo', 'tenu'].map(pose => pixels({ pose: pose as 'repos', t: 700 }, { temperament: t })))).toBe(true)
    expect(choisirScene(t, '', () => 0.99)).toBeDefined()
  }
})

test('le voyant prend la couleur choisie pour chaque état', () => {
  const lampes = { travail: '#010101', attente: '#020202', calme: '#030303', souci: '#040404' }
  const a = (pose: 'travail' | 'attente' | 'repos', bebe?: 'souci' | 'attente') => pixels({ pose, t: 100 }, { lampes, bebe }).map(p => p[4]).filter(c => /^#0\d0\d0\d$/.test(c))
  expect([a('travail'), a('attente'), a('repos'), a('repos', 'souci'), a('travail', 'attente')]).toEqual([['#010101'], ['#020202'], ['#030303'], ['#040404'], ['#020202']])
  expect(lireReglages({ lampes: { travail: 'violet', calme: 'zzz' } }).lampes).toEqual({ travail: 'violet', attente: 'orange', calme: 'vert', souci: 'rouge' })
})

test('les anciens réglages se retrouvent dans les nouveaux', () => {
  expect(lireReglages({ chapeau: 'couronne', jauges: false })).toMatchObject({ tenue: { tete: 'couronne' }, infos: [], temperament: 'normal' })
  expect(lireReglages({ infos: ['semaine', 'zzz', 'semaine'] }).infos).toEqual(['semaine'])
  expect(lireTenue({ tete: 'zzz', cou: 'noeud' })).toEqual({ cou: 'noeud' })
})

test('le menu tient dans la place qu’il a, toutes pages et tous lots compris', () => {
  const v = { ...LIBRE, caches: 1 }
  for (const r of [{ columns: 82, rows: 14 }, { columns: 60, rows: 7 }, { columns: 200, rows: 14 }])
    for (const page of NOMS_PAGES) {
      const combien = casesDe(page, v).length
      const bot = { x: 1, y: r.rows - TAILLE.h, s: 1 }
      const vues = new Set<number>()
      for (let lot = 0; lot < (menuDe(bot, r, page, combien, 0)?.lots ?? 0); lot++) {
        const m = menuDe(bot, r, page, combien, lot)
        for (const c of [...(m?.cases ?? []), ...(m?.onglets ?? []), ...(m?.fleches ?? []), ...(m === null ? [] : [m.cadre, m.vitrine, m.fermer, m.pied])]) expect(c.x >= 0 && c.y >= -0.01 && c.x + c.l <= r.columns && c.y + c.h <= r.rows).toBe(true)
        m?.cases.forEach(c => vues.add(c.rang))
      }
      expect(vues.size).toBe(combien)
    }
})

test('une discussion née d’une autre se reconnaît, sauf détachée', () => {
  expect(lireMere('{"parentSessionId":"local_x","detached":false}')).toBe('local_x')
  expect(lireMere('{"parentSessionId":"local_x","detached":true}')).toBe(null)
  expect(lireMere('{"title":"a"}')).toBe(null)
  expect(lireMere('oups')).toBe(undefined)
})

test('à toutes les tailles, chacun tient sur la barre et personne ne se chevauche', () => {
  for (const { fois: g } of Object.values(TAILLES))
    for (const { fois: p } of Object.values(TAILLES))
      for (const r of [{ columns: 82, rows: 14 }, { columns: 60, rows: 7 }, { columns: 40, rows: 5 }]) {
        const grand = echelleSure(g, r)
        const petit = echelleSure(ECHELLE * p, r)
        expect(TAILLE.h * grand <= r.rows && TAILLE.h * petit <= r.rows).toBe(true)
        const places = placesDe(r.columns, 8.8, petit, grand)
        places.forEach((x, i) => {
          expect(x >= 1 + TAILLE.l * grand && x + TAILLE.l * petit <= r.columns - 8.8).toBe(true)
          expect(i === 0 || x >= (places[i - 1] ?? 0) + TAILLE.l * petit).toBe(true)
        })
        // Son menu trouve toujours une place, sauf sur un écran vraiment trop petit.
        const m = menuDe({ x: 1, y: Math.max(0, r.rows - TAILLE.h * grand), s: grand }, r, 'objets', 8, 0)
        expect(m !== null || r.columns < 82).toBe(true)
      }
  expect(placesDe(82, 8.8, ECHELLE, 1)).toEqual(placesDe(82, 8.8))
  expect(lireReglages({ taille: 'zzz', mouvement: 3 })).toMatchObject({ taille: 'normale', taillePetits: 'normale', mouvement: 'equilibre' })
})

test('les décors avancent par paliers, ou s’arrêtent, sans rien perdre d’autre', () => {
  for (const [cle, a] of Object.entries(AMBIANCES)) {
    if (a.scene === undefined) continue
    const boucles = a.scene.match(/animation:/g)?.length ?? 0
    const doux = alleger(a.scene, 12)
    expect(alleger(a.scene, null)).toBe(a.scene)
    expect([cle, doux.match(/ steps\(\d+\)/g)?.length ?? 0]).toEqual([cle, boucles])
    expect([cle, alleger(a.scene, 0).match(/ paused/g)?.length ?? 0]).toEqual([cle, boucles])
    expect(doux.replace(/ steps\(\d+\)/g, '')).toBe(a.scene.replace(/(animation:[\w-]+ [\d.]+s) (?:linear|ease-in-out|ease-in|ease-out|ease)/g, '$1'))
  }
  // Une boucle en quatre morceaux a quatre fois moins de paliers dans chacun.
  expect(alleger('@keyframes a{0%{x:0}25%{x:1}50%{x:2}75%{x:3}100%{x:4}}.b{animation:a 40s linear infinite}', 12)).toContain('a 40s steps(120) infinite')
  expect(alleger('@keyframes a{to{x:1}}.b{animation:a 40s linear -3s infinite}', 12)).toContain('a 40s steps(480) -3s infinite')
})

