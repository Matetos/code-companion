/**
 * Toutes les boucles d'un décor sur la même horloge. L'app le repeint à chaque palier (voir `legerete.ts`) : douze fois
 * par seconde si tous tombent ensemble, soixante si chaque boucle a les siens. Alors chaque durée et chaque départ
 * tombe sur un douzième de seconde, et les repères d'une boucle sont à distance égale.
 */
const PAR_SECONDE = 12
const COURBES: Readonly<Record<string, (t: number) => number>> = {
  linear: t => t,
  ease: t => t * t * (3 - 2 * t),
  'ease-in': t => t ** 1.8,
  'ease-out': t => 1 - (1 - t) ** 1.8,
  'ease-in-out': t => (1 - Math.cos(Math.PI * t)) / 2,
}
type Repere = { part: number; css: Readonly<Record<string, string>> }

/** Au quart de seconde. */
const auQuart = (s: string) => String(Math.round(Number(s) * 4) / 4)
const pgcd = (a: number, b: number): number => (b === 0 ? a : pgcd(b, a % b))
const NOMBRE = /-?(?:\d+\.?\d*|\.\d+)/g

/** Entre deux valeurs écrites pareil : « translate(0px,60px) scale(.6) ». */
function entre(a: string, b: string, t: number) {
  const fin = b.match(NOMBRE) ?? []
  let i = 0

  return a.replace(NOMBRE, x => String(Number((Number(x) + (Number(fin[i++] ?? x) - Number(x)) * t).toFixed(2))))
}

function lireReperes(corps: string): Repere[] {
  return [...corps.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .flatMap(([, ou = '', regle = '']) => {
      const css = Object.fromEntries(regle.split(';').filter(Boolean).map(r => [r.slice(0, r.indexOf(':')), r.slice(r.indexOf(':') + 1)]))

      return ou.split(',').map(o => ({ part: o.trim() === 'from' ? 0 : o.trim() === 'to' ? 1 : Number.parseFloat(o) / 100, css }))
    })
    .sort((a, b) => a.part - b.part)
}

/** En combien de morceaux égaux couper la boucle : le moins possible, sans trop bouger ses repères. */
function decoupage(reperes: readonly Repere[], images: number) {
  let choix: { n: number; places: readonly number[]; prix: number } | undefined

  for (let n = reperes.length - 1; n <= 48; n += 1) {
    const places = reperes.map(r => Math.round(r.part * n))
    const ecart = Math.max(...places.map((p, i) => Math.abs(p / n - (reperes[i]?.part ?? 0))))
    const prix = n + ecart * 300

    if (images % n === 0 && ecart <= 0.06 && places.every((p, i) => i === 0 || p > (places[i - 1] ?? 0)) && prix < (choix?.prix ?? Number.POSITIVE_INFINITY)) {
      choix = { n, places, prix }
    }
  }

  return choix
}

/** La boucle redite en `n` morceaux égaux ; les mêmes valeurs s'écrivent une seule fois. */
function redire(nom: string, reperes: readonly Repere[], n: number, places: readonly number[], courbe: (t: number) => number) {
  const proprietes = [...new Set(reperes.flatMap(r => Object.keys(r.css)))]
  const valeurs = new Map<string, string[]>()

  for (let i = 0; i <= n; i += 1) {
    const regle = proprietes.map(p => {
      const dits = reperes.flatMap((r, k) => (r.css[p] === undefined ? [] : [{ ou: places[k] ?? 0, v: r.css[p] }]))
      const avant = dits.filter(d => d.ou <= i).at(-1) ?? dits[0]
      const apres = dits.find(d => d.ou >= i) ?? avant
      const v = avant === undefined || apres === undefined ? '' : avant.ou === apres.ou ? avant.v : entre(avant.v, apres.v, courbe((i - avant.ou) / (apres.ou - avant.ou)))

      return `${p}:${v}`
    }).join(';')
    valeurs.set(regle, [...(valeurs.get(regle) ?? []), `${Number(((i * 100) / n).toFixed(3))}%`])
  }

  return `@keyframes ${nom}{${[...valeurs].map(([regle, ou]) => `${ou.join(',')}{${regle}}`).join('')}}`
}

/** Le style d'un décor, mis en cadence. Une boucle déjà régulière ne change pas ; celle qui écrit ses propres crans non plus. */
export function enCadence(style: string): string {
  const cale = style.replace(/animation:([\w-]+) ([\d.]+)s ([^;}]*)/g, (_, nom: string, duree: string, reste: string) => `animation:${nom} ${auQuart(duree)}s ${reste.replace(/(-?[\d.]+)s\b/, (_s, d: string) => `${auQuart(d)}s`)}`)
  const refaites = new Set<string>()
  const redit = cale.replace(/@keyframes ([\w-]+)\{((?:[^{}]*\{[^{}]*\})*)\}/g, (tout, nom: string, corps: string) => {
    const reperes = lireReperes(corps)
    const emplois = [...cale.matchAll(new RegExp(`animation:${nom} ([\\d.]+)s ([a-z-]+)`, 'g'))]
    const images = emplois.map(e => Number(e[1]) * PAR_SECONDE).reduce(pgcd, 0)
    const morceaux = reperes.length - 1
    const estReguliere = reperes.every((r, i) => Math.abs(r.part - i / morceaux) < 0.002) && images % morceaux === 0

    if (reperes[0]?.part !== 0 || reperes.at(-1)?.part !== 1 || estReguliere || corps.includes('animation-timing-function')) {
      return tout
    }
    const coupe = decoupage(reperes, images)

    if (coupe === undefined) {
      return tout
    }
    refaites.add(nom)

    return redire(nom, reperes, coupe.n, coupe.places, COURBES[emplois[0]?.[2] ?? ''] ?? (t => t))
  })

  // La courbe est maintenant dans les repères.
  return departsEnCadence(redit.replace(/animation:([\w-]+) ([\d.]+s) [a-z-]+/g, (tout, nom: string, duree: string) => (refaites.has(nom) ? `animation:${nom} ${duree} linear` : tout)))
}

/** Les départs écrits à part, dans le style ou sur les dessins eux-mêmes. */
export const departsEnCadence = (corps: string) => corps.replace(/animation-delay:(-?[\d.]+)s/g, (_, d: string) => `animation-delay:${auQuart(d)}s`)
