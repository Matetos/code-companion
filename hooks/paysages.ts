// Les paysages : un dessin par thème. Tout bouge lentement, et chaque boucle se raccorde.
import { halo, semis, svg } from './decors'

export const SOMBRE = '@media (prefers-color-scheme: dark)'

/** Des nombres toujours les mêmes pour une même graine. */
export function alea(graine: number) {
  let n = graine

  return () => {
    n = (n * 16807) % 2147483647

    return n / 2147483647
  }
}

export const degrade = (id: string, ...arrets: readonly (readonly [number, string])[]) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${arrets.map(([o, a]) => `<stop offset="${o}" ${a.startsWith('#') ? `stop-color="${a}"` : `class="${a}"`}/>`).join('')}</linearGradient>`

export const fond = (id: string) => `<rect width="1600" height="1000" fill="url(#${id})"/>`

/** Des formes qui tombent, sur une tuile de 1000 de haut répétée vers le haut. */
export function chute(graine: number, combien: number, forme: string, derive: number, teintes: readonly string[]) {
  const a = alea(graine)

  return Array.from({ length: combien }, (_, i) => {
    const x = Math.round(a() * 1900 - 200)
    const y = Math.round(a() * 1000)
    const suite = `rotate(${Math.round(a() * 360)}) scale(${(0.6 + a() * 0.8).toFixed(2)})`

    return [0, 1].map(k => `<path class="${teintes[i % teintes.length]}" transform="translate(${x - k * derive} ${y - k * 1000}) ${suite}" d="${forme}"/>`).join('')
  }).join('')
}

/** Une ligne de crêtes de gauche à droite, fermée en bas. */
export function relief(graine: number, base: number, hauteur: number, pas: number, estDoux = false) {
  const a = alea(graine)
  const points = Array.from({ length: Math.ceil(1700 / pas) + 1 }, (_, i) => [Math.round(i * pas - 50), Math.round(base - (i % 2 === 0 ? 0.25 : 0.55 + 0.45 * a()) * hauteur)] as const)
  const [d = [0, base], ...reste] = points

  return `M-50 1000L${d[0]} ${d[1]}${reste
    .map(([x, y], i) => {
      const [ax, ay] = points[i] ?? d
      const mx = Math.round((ax + x) / 2)

      return estDoux ? `C${mx} ${ay} ${mx} ${y} ${x} ${y}` : `L${x} ${y}`
    })
    .join('')}L1700 1000Z`
}

export const SCINTILLE = '@keyframes sc{from{opacity:.35}to{opacity:.95}}.s1{animation:sc 7s ease-in-out infinite alternate}.s2{animation:sc 11s ease-in-out -4s infinite alternate}'

export function espace() {
  const style =
    SCINTILLE +
    '@keyframes der{from{transform:translate(-60px,-20px)}to{transform:translate(70px,30px)}}.n1{animation:der 60s ease-in-out infinite alternate}.n2{animation:der 46s ease-in-out -20s infinite alternate-reverse}' +
    '@keyframes lune{to{transform:rotate(360deg)}}.l{transform-origin:1330px 240px;animation:lune 90s linear infinite}' +
    '@keyframes file{0%{transform:translate(0px,0px);opacity:0}2.5%{opacity:.9}5%{transform:translate(-620px,310px);opacity:0}100%{transform:translate(-620px,310px);opacity:0}}.f{animation:file 30s linear infinite}.g{animation:file 40s linear -15s infinite}'
  const defs =
    degrade('c', [0, '#05060f'], [0.6, '#0b0c24'], [1, '#171238']) +
    halo('vi', 'stop-color="#7a4be0"', 0.5) +
    halo('tu', 'stop-color="#1f8fb0"', 0.42) +
    halo('ro', 'stop-color="#c0458f"', 0.34) +
    '<linearGradient id="pl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c08a5e"/><stop offset="0.5" stop-color="#a5556c"/><stop offset="1" stop-color="#3a1f4f"/></linearGradient>'

  return svg(
    style,
    defs,
    fond('c') +
      '<g class="n1"><ellipse cx="350" cy="330" rx="620" ry="330" fill="url(#vi)"/><ellipse cx="1180" cy="820" rx="640" ry="300" fill="url(#ro)"/></g>' +
      '<g class="n2"><ellipse cx="880" cy="520" rx="560" ry="240" fill="url(#tu)"/></g>' +
      `<g fill="#fff"><g class="s1" opacity="0.7">${semis(41, 60, 1.5, 0, 1)}</g><g class="s2" opacity="0.6">${semis(97, 60, 2, 0, 1)}</g></g>` +
      '<g transform="rotate(-18 1330 240)" fill="none" stroke="#e8c9a0" stroke-width="9" opacity="0.6"><ellipse cx="1330" cy="240" rx="215" ry="46"/></g>' +
      '<circle cx="1330" cy="240" r="118" fill="url(#pl)"/>' +
      '<path transform="rotate(-18 1330 240)" d="M1115 240A215 46 0 0 0 1545 240" fill="none" stroke="#c2ad90" stroke-width="9" opacity="0.8"/>' +
      '<g class="l"><circle cx="1330" cy="-40" r="17" fill="#b9bfd6"/></g>' +
      '<path class="f" d="M900 90L1000 40" stroke="#fff" stroke-width="3" opacity="0"/><path class="g" d="M1500 480L1600 430" stroke="#cfe4ff" stroke-width="3" opacity="0"/>',
  )
}

export function ocean() {
  const algue = (x: number, h: number, i: number) =>
    `<path class="a${i % 3}" style="transform-origin:${x}px 1000px" d="M${x} 1010C${x - 40} ${1000 - h * 0.35} ${x + 46} ${1000 - h * 0.6} ${x} ${1000 - h}C${x + 70} ${1000 - h * 0.55} ${x - 4} ${1000 - h * 0.3} ${x + 30} 1010Z"/>`
  const poisson = (x: number, y: number, t: number) =>
    `<path transform="translate(${x} ${y}) scale(${t})" d="M0 0Q26 -20 58 0Q26 20 0 0ZM4 0L-18 -14V14Z"/>`
  const style =
    '@keyframes ray{from{transform:skewX(-7deg);opacity:.16}to{transform:skewX(8deg);opacity:.36}}.r1{animation:ray 22s ease-in-out infinite alternate}.r2{animation:ray 31s ease-in-out -12s infinite alternate-reverse}' +
    '@keyframes bul{to{transform:translate(50px,-1000px)}}.b{animation:bul 34s linear infinite}.d{animation:bul 55s linear infinite}' +
    '@keyframes alg{from{transform:skewX(-7deg)}to{transform:skewX(7deg)}}.a0{animation:alg 8s ease-in-out infinite alternate}.a1{animation:alg 11s ease-in-out -4s infinite alternate}.a2{animation:alg 9s ease-in-out -7s infinite alternate}' +
    '@keyframes nage{from{transform:translate(-500px,0px)}to{transform:translate(1900px,-60px)}}.p{animation:nage 70s linear -20s infinite}.q{animation:nage 110s linear -75s infinite}' +
    '@keyframes med{from{transform:translate(0px,40px)}to{transform:translate(20px,-50px)}}.m{animation:med 14s ease-in-out infinite alternate}'
  const defs =
    degrade('c', [0, '#0e6688'], [0.35, '#0a4060'], [1, '#03131f']) +
    '<linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bff4ff" stop-opacity="0.8"/><stop offset="1" stop-color="#bff4ff" stop-opacity="0"/></linearGradient>' +
    halo('me', 'stop-color="#ff8fc4"', 0.5)

  return svg(
    style,
    defs,
    fond('c') +
      '<g fill="url(#r)"><g class="r1" opacity="0.25"><path d="M180 -20H330L150 820H-120ZM760 -20H850L900 700H640ZM1290 -20H1420L1640 840H1330Z"/></g><g class="r2" opacity="0.2"><path d="M470 -20H610L560 900H290ZM1010 -20H1160L1290 760H1040Z"/></g></g>' +
      `<g class="q" fill="#0d5470" opacity="0.8">${poisson(0, 300, 1.5)}${poisson(110, 350, 1.2)}${poisson(-90, 370, 1.3)}${poisson(40, 420, 1.1)}</g>` +
      `<g class="p" fill="#ffb35c" opacity="0.6">${poisson(0, 690, 0.9)}${poisson(70, 730, 0.7)}${poisson(-60, 745, 0.8)}</g>` +
      '<g class="m" opacity="0.6"><circle cx="1390" cy="420" r="120" fill="url(#me)"/><path d="M1340 420Q1340 360 1390 360T1440 420Q1390 434 1340 420Z" fill="#ffa6cf"/><path d="M1355 424Q1340 470 1358 520M1380 428Q1392 480 1376 540M1404 428Q1392 480 1410 530M1426 424Q1440 470 1424 510" stroke="#ffa6cf" stroke-width="4" fill="none"/></g>' +
      `<g fill="none" stroke="#cdf6ff" stroke-width="2"><g class="d" opacity="0.4">${semis(23, 26, 5, 50, -1)}</g><g class="b" opacity="0.5">${semis(67, 14, 9, 50, -1)}</g></g>` +
      `<path d="${relief(5, 985, 90, 210, true)}" fill="#04202c"/>` +
      `<g fill="#0b4a4a" opacity="0.9">${[60, 130, 190, 300, 1210, 1290, 1400, 1470, 1550].map((x, i) => algue(x, 190 + ((i * 67) % 150), i)).join('')}</g>`,
  )
}

export function aurore() {
  const sapin = (x: number, h: number) =>
    `M${x} ${985 - h}L${x + h * 0.2} ${985 - h * 0.55}H${x + h * 0.1}L${x + h * 0.27} ${985 - h * 0.2}H${x + h * 0.05}V1000H${x - h * 0.05}V${985 - h * 0.2}H${x - h * 0.27}L${x - h * 0.1} ${985 - h * 0.55}H${x - h * 0.2}Z`
  const ruban = (y: number, h: number, id: string) =>
    `<path d="M-300 ${y + 60}C0 ${y - 110} 260 ${y + 150} 560 ${y}S1080 ${y - 120} 1380 ${y + 40}S1750 ${y + 90} 1950 ${y - 30}V${y + h - 60}C1700 ${y + h + 60} 1500 ${y + h - 30} 1380 ${y + h}S860 ${y + h - 120} 560 ${y + h}S0 ${y + h - 60} -300 ${y + h + 40}Z" fill="url(#${id})"/>`
  const voile = (id: string, c: string, force: number) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset="0.62" stop-color="${c}" stop-opacity="${force}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`
  const style =
    SCINTILLE +
    '@keyframes ond{from{transform:translate(-130px,-16px) scale(1,.84)}to{transform:translate(140px,22px) scale(1.06,1.14)}}.o1{transform-origin:800px 300px;animation:ond 26s ease-in-out infinite alternate}.o2{transform-origin:800px 300px;animation:ond 37s ease-in-out -14s infinite alternate-reverse}.o3{transform-origin:800px 300px;animation:ond 31s ease-in-out -22s infinite alternate}' +
    '@keyframes neige{to{transform:translate(120px,1000px)}}.n{animation:neige 70s linear infinite}'
  const defs = degrade('c', [0, '#050a1c'], [0.6, '#0a2136'], [1, '#12384a']) + voile('a', '#3df2a0', 0.38) + voile('b', '#35b8e8', 0.3) + voile('d', '#a866f0', 0.36)

  return svg(
    style,
    defs,
    fond('c') +
      `<g fill="#fff"><g class="s1" opacity="0.6">${semis(29, 46, 1.4, 0, 1)}</g><g class="s2" opacity="0.6">${semis(53, 40, 1.8, 0, 1)}</g></g>` +
      `<g class="o3">${ruban(60, 420, 'd')}</g><g class="o1">${ruban(140, 430, 'a')}</g><g class="o2">${ruban(260, 340, 'b')}</g>` +
      `<path d="${relief(13, 860, 230, 120)}" fill="#0c2738"/><path d="${relief(31, 940, 190, 165)}" fill="#081b29"/>` +
      `<path d="${[40, 110, 170, 260, 330, 1180, 1260, 1330, 1420, 1490, 1560].map((x, i) => sapin(x, 130 + ((i * 53) % 110))).join('')}" fill="#040e17"/>` +
      `<g class="n" fill="#fff" opacity="0.5">${semis(7, 40, 2.2, 120, 1)}</g>`,
  )
}

export function retro() {
  const y = (k: number) => 640 + 360 * (k / 10) ** 2.2
  const lignes = Array.from({ length: 11 }, (_, k) => k)
  const style =
    SCINTILLE +
    lignes.map(k => `@keyframes h${k}{to{transform:translate(0px,${(y(k + 1) - y(k)).toFixed(1)}px)}}.h${k}{animation:h${k} 5s linear infinite}`).join('') +
    '@keyframes sol{from{transform:translate(0px,10px)}to{transform:translate(0px,-14px)}}.so{animation:sol 20s ease-in-out infinite alternate}'
  const defs =
    degrade('c', [0, '#0d0626'], [0.42, '#3a1060'], [0.64, '#b0307e'], [0.641, '#150630'], [1, '#1d0a3d']) +
    degrade('s', [0, '#bb7836'], [0.5, '#d85a48'], [1, '#c22f7c']) +
    halo('ha', 'stop-color="#ff5fa8"', 0.5)
  const fuites = Array.from({ length: 27 }, (_, i) => `M${800 + (i - 13) * 42} 640L${800 + (i - 13) * 300} 1000`).join('')

  return svg(
    style,
    defs,
    fond('c') +
      `<g fill="#fff"><g class="s1" opacity="0.5">${semis(61, 30, 1.6, 0, 1)}</g></g>` +
      '<circle cx="800" cy="470" r="420" fill="url(#ha)"/>' +
      '<g class="so"><path d="M600 470A200 200 0 0 1 1000 470ZM602 484H998L994 512H606ZM612 530H988L978 556H622ZM634 578H966L948 602H652Z" fill="url(#s)"/></g>' +
      `<path d="${relief(17, 660, 210, 105)}" fill="#1a0738" stroke="#38d6ff" stroke-width="2" opacity="0.9"/>` +
      '<rect y="640" width="1600" height="360" fill="#150630"/>' +
      `<g stroke="#ff4fc3" stroke-width="2" fill="none" opacity="0.55"><path d="${fuites}"/>${lignes.map(k => `<path class="h${k}" d="M0 ${y(k).toFixed(1)}H1600"/>`).join('')}</g>` +
      '<path d="M0 640H1600" stroke="#8ff0ff" stroke-width="3" opacity="0.7"/>',
  )
}

const TOMBE = (derive: number) =>
  `@keyframes tom{to{transform:translate(${derive}px,1000px)}}.t1{animation:tom 46s linear infinite}.t2{animation:tom 32s linear infinite}` +
  '@keyframes bal{from{transform:translate(-46px,0px)}to{transform:translate(50px,0px)}}.z1{animation:bal 9s ease-in-out infinite alternate}.z2{animation:bal 7s ease-in-out -3s infinite alternate}'

export function automne() {
  const style =
    '.a0{stop-color:#fff1d6}.a1{stop-color:#fbd9a8}.a2{stop-color:#f2b27a}.c1{fill:#e5a264}.c2{fill:#d48a54}.c3{fill:#c27d50}.f1{fill:#d9542b}.f2{fill:#eb9a2c}.f3{fill:#a83a22}.so{stop-color:#fff6d8}' +
    `${SOMBRE}{.a0{stop-color:#170d10}.a1{stop-color:#361a17}.a2{stop-color:#6b3018}.c1{fill:#4a2115}.c2{fill:#331510}.c3{fill:#1e0c0a}.f1{fill:#d9602f}.f2{fill:#e0962f}.f3{fill:#a8402a}.so{stop-color:#e8862f}}` +
    TOMBE(260)
  const defs = degrade('c', [0, 'a0'], [0.55, 'a1'], [1, 'a2']) + halo('s', 'class="so"', 0.8)
  const feuille = 'M0 -20Q5 -11 15 -12Q10 -5 18 2Q8 3 5 12L1 8V22H-1V8L-5 12Q-8 3 -18 2Q-10 -5 -15 -12Q-5 -11 0 -20Z'

  return svg(
    style,
    defs,
    fond('c') +
      '<circle cx="1230" cy="330" r="420" fill="url(#s)"/>' +
      `<path class="c1" d="${relief(3, 850, 200, 230, true)}" opacity="0.8"/><path class="c2" d="${relief(19, 930, 190, 290, true)}" opacity="0.85"/><path class="c3" d="${relief(43, 1000, 150, 340, true)}"/>` +
      `<g class="z1"><g class="t1" opacity="0.6">${chute(11, 20, feuille, 260, ['f1', 'f2', 'f3'])}</g></g>` +
      `<g class="z2"><g class="t2" opacity="0.8"><g>${chute(77, 12, feuille, 260, ['f2', 'f1', 'f3'])}</g></g></g>`,
  )
}

export function cerisier() {
  const a = alea(91)
  const fleurs = (x: number, y: number, n: number) =>
    Array.from({ length: n }, (_, i) => `<circle class="${i % 3 === 0 ? 'p2' : 'p1'}" cx="${Math.round(x + (a() - 0.5) * 190)}" cy="${Math.round(y + (a() - 0.5) * 120)}" r="${Math.round(13 + a() * 21)}"/>`).join('')
  const style =
    '.a0{stop-color:#fdeef4}.a1{stop-color:#fbdbe7}.a2{stop-color:#e3dcf7}.p1{fill:#f7b3cb}.p2{fill:#ee8fb3}.bo{stroke:#7a4b55}.lu{stop-color:#fff}' +
    `${SOMBRE}{.a0{stop-color:#1a0f22}.a1{stop-color:#33172f}.a2{stop-color:#4b2544}.p1{fill:#b8688a}.p2{fill:#9c4c72}.bo{stroke:#120a14}.lu{stop-color:#ffd9ea}}` +
    TOMBE(320) +
    '@keyframes br{from{transform:rotate(-1deg)}to{transform:rotate(1.4deg)}}.br{transform-origin:1650px 60px;animation:br 12s ease-in-out infinite alternate}'
  const defs = degrade('c', [0, 'a0'], [0.6, 'a1'], [1, 'a2']) + halo('l', 'class="lu"', 0.6)
  const petale = 'M0 -12Q11 -7 8 4Q5 12 0 12Q-5 12 -8 4Q-11 -7 0 -12Z'

  return svg(
    style,
    defs,
    fond('c') +
      '<circle cx="380" cy="260" r="330" fill="url(#l)"/>' +
      '<g class="br"><g class="bo" fill="none" stroke-linecap="round"><path d="M1680 40C1500 70 1400 130 1250 120S1020 190 930 170" stroke-width="20"/><path d="M1420 112C1360 190 1290 220 1230 300M1560 62C1530 180 1480 240 1470 350M1130 140C1090 90 1040 70 990 60" stroke-width="10"/></g>' +
      `<g opacity="0.9">${fleurs(1510, 90, 16)}${fleurs(1290, 130, 14)}${fleurs(1230, 290, 10)}${fleurs(1470, 340, 11)}${fleurs(1060, 90, 10)}${fleurs(930, 175, 9)}</g></g>` +
      `<g class="z1"><g class="t1" opacity="0.65">${chute(21, 26, petale, 320, ['p1', 'p2'])}</g></g>` +
      `<g class="z2"><g class="t2" opacity="0.85">${chute(59, 14, petale, 320, ['p1', 'p2'])}</g></g>`,
  )
}

export function dunes() {
  const style =
    '.a0{stop-color:#a9d8e8}.a1{stop-color:#f7e6c4}.a2{stop-color:#f5c896}.d1{fill:#eec48a}.d2{fill:#e0a768}.d3{fill:#c98a4e}.as{fill:#fff4cf}.ha{stop-color:#fff0bd}.gr{fill:#fff3d9}.et{opacity:0}' +
    `${SOMBRE}{.a0{stop-color:#0c1230}.a1{stop-color:#2b2750}.a2{stop-color:#6a4257}.d1{fill:#4b3350}.d2{fill:#35243f}.d3{fill:#21172c}.as{fill:#85829f}.ha{stop-color:#b8b4e8}.gr{fill:#cdbbe0}.et{opacity:.7}}` +
    '@keyframes sab{to{transform:translate(1000px,0px)}}.v1{animation:sab 40s linear infinite}.v2{animation:sab 26s linear infinite}' +
    '@keyframes gl{from{transform:translate(-26px,0px)}to{transform:translate(30px,6px)}}.g1{animation:gl 44s ease-in-out infinite alternate}.g2{animation:gl 32s ease-in-out -9s infinite alternate-reverse}'
  const a = alea(37)
  const grains = (n: number) =>
    Array.from({ length: n }, () => {
      const x = Math.round(a() * 1000)
      const y = Math.round(560 + a() * 420)
      const l = Math.round(8 + a() * 26)

      return [-1000, 0, 1000].map(d => `<rect x="${x + d}" y="${y}" width="${l}" height="2" rx="1"/>`).join('')
    }).join('')

  return svg(
    style,
    degrade('c', [0, 'a0'], [0.5, 'a1'], [0.8, 'a2']) + halo('h', 'class="ha"', 0.7),
    fond('c') +
      `<g class="et" fill="#fff">${semis(47, 50, 1.6, 0, 1)}</g>` +
      '<circle cx="420" cy="270" r="330" fill="url(#h)"/><circle class="as" cx="420" cy="270" r="66"/>' +
      `<g class="g1"><path class="d1" transform="translate(-40 0) scale(1.06 1)" d="${relief(9, 760, 190, 330, true)}"/></g>` +
      `<g class="g2"><path class="d2" transform="translate(-50 0) scale(1.07 1)" d="${relief(27, 870, 200, 420, true)}"/></g>` +
      `<path class="d3" d="${relief(63, 990, 190, 520, true)}"/>` +
      `<g class="gr"><g class="v1" opacity="0.35">${grains(22)}</g><g class="v2" opacity="0.45">${grains(12)}</g></g>`,
  )
}

export function pluie() {
  const a = alea(83)
  const tour = (x: number, l: number, h: number, fenetres: boolean) => {
    const cases: string[] = []

    for (let cy = 1000 - h + 26; fenetres && cy < 960; cy += 38) {
      for (let cx = x + 14; cx < x + l - 18; cx += 28) {
        if (a() < 0.3) cases.push(`<rect x="${cx}" y="${Math.round(cy)}" width="12" height="18" fill="${a() < 0.7 ? '#ffc874' : '#8fd6ff'}" opacity="${(0.35 + a() * 0.5).toFixed(2)}"/>`)
      }
    }

    return `<rect x="${x}" y="${1000 - h}" width="${l}" height="${h}"/>${cases.join('')}`
  }
  const rang = (pas: number, min: number, max: number, fenetres: boolean) =>
    Array.from({ length: Math.ceil(1600 / pas) }, (_, i) => tour(i * pas, pas - 8, Math.round(min + a() * (max - min)), fenetres)).join('')
  const gouttes = (n: number, l: number) =>
    Array.from({ length: n }, () => {
      const x = Math.round(a() * 1800)
      const y = Math.round(a() * 1000)

      return `M${x} ${y}l${-l * 0.12} ${l}M${x + 120} ${y - 1000}l${-l * 0.12} ${l}`
    }).join('')
  const style =
    '@keyframes plu{to{transform:translate(-120px,1000px)}}.p1{animation:plu 3.4s linear infinite}.p2{animation:plu 2.3s linear infinite}' +
    '@keyframes lu{from{opacity:.5}to{opacity:.95}}.l1{animation:lu 10s ease-in-out infinite alternate}.l2{animation:lu 14s ease-in-out -6s infinite alternate}'
  const defs = degrade('c', [0, '#0a0f1e'], [0.6, '#18243c'], [1, '#2c3650']) + halo('or', 'stop-color="#ff9f4a"', 0.4) + halo('bl', 'stop-color="#4aa8ff"', 0.4) + halo('ro', 'stop-color="#ff5f9a"', 0.36)

  return svg(
    style,
    defs,
    fond('c') +
      `<g fill="#1b2740">${rang(125, 260, 560, false)}</g><g fill="#0e1628">${rang(165, 130, 400, true)}</g>` +
      '<g class="l1"><circle cx="230" cy="860" r="220" fill="url(#or)"/><circle cx="1180" cy="900" r="250" fill="url(#bl)"/></g><g class="l2"><circle cx="720" cy="930" r="230" fill="url(#ro)"/><circle cx="1500" cy="840" r="200" fill="url(#or)"/></g>' +
      `<g stroke="#b8d4ff" fill="none"><path class="p1" stroke-width="1.5" opacity="0.28" d="${gouttes(70, 34)}"/><path class="p2" stroke-width="2" opacity="0.32" d="${gouttes(36, 56)}"/></g>`,
  )
}

export function papier() {
  const style =
    '.a0{stop-color:#f8f4ea}.a1{stop-color:#efe7d6}.pt{fill:#a8987c}.e1{stop-color:#8fa7b8}.e2{stop-color:#c9a27e}' +
    `${SOMBRE}{.a0{stop-color:#1d1b18}.a1{stop-color:#151311}.pt{fill:#6d6455}.e1{stop-color:#4b5f6e}.e2{stop-color:#6e5238}}` +
    '@keyframes enc{from{transform:translate(-50px,20px) scale(.95)}to{transform:translate(60px,-30px) scale(1.08)}}.i1{transform-origin:360px 300px;animation:enc 70s ease-in-out infinite alternate}.i2{transform-origin:1250px 760px;animation:enc 84s ease-in-out -30s infinite alternate-reverse}'

  return svg(
    style,
    degrade('c', [0, 'a0'], [1, 'a1']) + halo('x', 'class="e1"', 0.34) + halo('z', 'class="e2"', 0.34) + '<pattern id="q" width="40" height="40" patternUnits="userSpaceOnUse"><circle class="pt" cx="20" cy="20" r="1.7"/></pattern>',
    fond('c') + '<ellipse class="i1" cx="360" cy="300" rx="470" ry="330" fill="url(#x)"/><ellipse class="i2" cx="1250" cy="760" rx="520" ry="340" fill="url(#z)"/><rect width="1600" height="1000" fill="url(#q)" opacity="0.5"/>',
  )
}

export function terminal() {
  const a = alea(101)
  const colonnes = Array.from({ length: 34 }, (_, i) => {
    const x = 20 + i * 47
    const depart = Math.round(a() * 1000)
    const n = 7 + Math.floor(a() * 8)
    const bouts = Array.from({ length: n }, (_, k) => {
      const l = 8 + Math.floor(a() * 3) * 5

      return [0, 1000].map(d => `<rect x="${x}" y="${depart + k * 26 - d}" width="${l}" height="14" opacity="${(0.08 + (0.75 * (k + 1)) / n).toFixed(2)}"/>`).join('')
    }).join('')

    return `<g class="k${i % 4}">${bouts}</g>`
  }).join('')
  const style = '@keyframes tb{to{transform:translate(0px,1000px)}}' + [38, 52, 29, 66].map((d, i) => `.k${i}{animation:tb ${d}s linear infinite}`).join('')

  return svg(
    style,
    degrade('c', [0, '#020805'], [1, '#06180f']) + halo('h', 'stop-color="#1fae68"', 0.3),
    fond('c') + `<ellipse cx="800" cy="1000" rx="1000" ry="420" fill="url(#h)"/><g fill="#37e08a" opacity="0.42">${colonnes}</g>`,
  )
}
