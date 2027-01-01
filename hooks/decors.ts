// Deux décors dessinés : la taverne et le ciel. Chaque couche qui défile est dessinée deux fois,
// décalée d'un tour, pour que la boucle ne se voie pas.
import { departsEnCadence, enCadence } from './cadence'

export const svg = (style: string, defs: string, corps: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><style>${enCadence(style)}</style><defs>${defs}</defs>${departsEnCadence(corps)}</svg>`

export const halo = (id: string, attributs: string, force: number) =>
  `<radialGradient id="${id}"><stop ${attributs} offset="0" stop-opacity="${force}"/><stop ${attributs} offset="0.5" stop-opacity="${(force * 0.42).toFixed(2)}"/><stop ${attributs} offset="1" stop-opacity="0"/></radialGradient>`

/** Des points toujours aux mêmes places, sur une tuile de 1000 de haut qui se répète vers le haut ou le bas. */
export function semis(graine: number, combien: number, rayon: number, derive: number, sens: 1 | -1) {
  let n = graine
  const suivant = () => {
    n = (n * 16807) % 2147483647

    return n / 2147483647
  }
  let points = ''

  for (let i = 0; i < combien; i += 1) {
    const x = Math.round(suivant() * 1900 - 150)
    const y = Math.round(suivant() * 1000)
    const r = (rayon * (0.6 + suivant() * 0.8)).toFixed(1)
    points += `<circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x - derive}" cy="${y - 1000 * sens}" r="${r}"/>`
  }

  return points
}

/** Les mêmes points en deux tracés, à donner avec leur `stroke` ou leur classe : bien plus léger pour un ciel plein d'étoiles. */
export function grains(graine: number, combien: number, rayon: number, derive: number, sens: 1 | -1, teinte: string) {
  let n = graine
  const suivant = () => (n = (n * 16807) % 2147483647) / 2147483647
  const traces = ['', '']

  for (let i = 0; i < combien; i += 1) {
    const x = Math.round(suivant() * 1900 - 150)
    const y = Math.round(suivant() * 1000)
    traces[suivant() < 0.5 ? 0 : 1] += `M${x} ${y}h0M${x - derive} ${y - 1000 * sens}h0`
  }

  return traces.map((d, i) => `<path ${teinte} d="${d}" stroke-width="${(rayon * (i === 0 ? 1.55 : 2.4)).toFixed(1)}" stroke-linecap="round"/>`).join('')
}

const LANTERNE = (x: number, y: number, cle: string) =>
  `<path d="M${x} 0V${y - 34}" stroke="#07040b" stroke-width="4"/>` +
  `<circle class="${cle}" cx="${x}" cy="${y}" r="210" fill="url(#feu)"/>` +
  `<path d="M${x - 20} ${y - 22}L${x} ${y - 40}L${x + 20} ${y - 22}Z" fill="#07040b"/>` +
  `<rect x="${x - 15}" y="${y - 22}" width="30" height="44" rx="4" fill="#d9853b" opacity="0.62"/>` +
  `<path d="M${x - 15} ${y - 22}V${y + 22}M${x} ${y - 22}V${y + 22}M${x + 15} ${y - 22}V${y + 22}M${x - 19} ${y + 24}H${x + 19}" stroke="#07040b" stroke-width="4" fill="none"/>`

const bouteille = (x: number, h: number, l: number) =>
  `M${x} 905V${905 - h * 0.6}Q${x} ${905 - h * 0.72} ${x + l * 0.33} ${905 - h * 0.76}V${905 - h}H${x + l * 0.67}V${905 - h * 0.76}Q${x + l} ${905 - h * 0.72} ${x + l} ${905 - h * 0.6}V905Z`

const bougie = (x: number, h: number, cle: string) =>
  `<circle class="${cle}" cx="${x + 8}" cy="${898 - h}" r="95" fill="url(#feu)"/><rect x="${x}" y="${905 - h}" width="16" height="${h}" fill="#1a0f22"/><path d="M${x + 8} ${882 - h}Q${x + 15} ${896 - h} ${x + 8} ${903 - h}Q${x + 1} ${896 - h} ${x + 8} ${882 - h}Z" fill="#f0a050" opacity="0.8"/>`

export function taverne() {
  const voiles = (dy: number, liste: readonly (readonly [number, number, number, number, string])[]) =>
    [0, -2400]
      .map(dx => liste.map(([x, y, rx, ry, g]) => `<ellipse cx="${x + dx}" cy="${y + dy}" rx="${rx}" ry="${ry}" fill="url(#${g})"/>`).join(''))
      .join('')
  const style =
    '@keyframes vent{to{transform:translate(2400px,0px)}}.v1{animation:vent 84s linear infinite}.v2{animation:vent 52s linear infinite}' +
    '@keyframes houle{from{transform:translate(0px,-26px)}to{transform:translate(0px,30px)}}.h1{animation:houle 17s ease-in-out infinite alternate}.h2{animation:houle 23s ease-in-out -9s infinite alternate}' +
    '@keyframes ombre{from{opacity:.1}to{opacity:.62}}.o{animation:ombre 26s ease-in-out infinite alternate}' +
    '@keyframes feu{0%{opacity:.62}35%{opacity:.84}60%{opacity:.7}100%{opacity:.92}}.c1{animation:feu 7s ease-in-out infinite alternate}.c2{animation:feu 9s ease-in-out -4s infinite alternate}' +
    '@keyframes braise{to{transform:translate(-120px,-1000px)}}.b{animation:braise 64s linear infinite}.p{animation:braise 97s linear infinite}' +
    '@keyframes tour{to{transform:rotate(360deg)}}.t{transform-origin:800px 470px;animation:tour 240s linear infinite}.u{transform-origin:800px 470px;animation:tour 170s linear infinite reverse}'
  const defs =
    '<linearGradient id="mur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d0715"/><stop offset="0.6" stop-color="#1b0f2a"/><stop offset="1" stop-color="#1d0f22"/></linearGradient>' +
    halo('vi', 'stop-color="#7a3fc4"', 0.42) +
    halo('fo', 'stop-color="#4a1f86"', 0.6) +
    halo('ma', 'stop-color="#a34bc8"', 0.26) +
    halo('feu', 'stop-color="#e07a2e"', 0.42)
  const cercle =
    '<g fill="none" stroke="#a87be0" opacity="0.13"><g class="t"><circle cx="800" cy="470" r="300" stroke-width="3"/><circle cx="800" cy="470" r="272" stroke-width="16" stroke-dasharray="5 21 12 17"/><path d="M800 222L908 693L606 315L1042 525L558 525L994 315L692 693Z" stroke-width="2"/></g>' +
    '<g class="u"><circle cx="800" cy="470" r="248" stroke-width="2"/><circle cx="800" cy="470" r="120" stroke-width="10" stroke-dasharray="3 14"/></g></g>'
  const poutres =
    '<path d="M0 0H1600V46H0ZM250 46H292V74L250 130ZM1350 46H1308V74L1350 130ZM250 46H210V1000H250ZM1350 46H1390V1000H1350Z" fill="#07040b" opacity="0.72"/>'
  const comptoir =
    `<path d="M0 905H1600V1000H0Z${bouteille(300, 120, 40)}${bouteille(350, 88, 48)}${bouteille(408, 142, 34)}${bouteille(1130, 96, 50)}${bouteille(1190, 136, 36)}${bouteille(70, 110, 44)}${bouteille(1480, 118, 42)}` +
    'M560 905Q528 838 572 822H668Q712 838 680 905ZM560 822H680V812H560Z" fill="#07040b" opacity="0.9"/>'
  const chaudron = '<ellipse class="c2" cx="620" cy="800" rx="120" ry="80" fill="url(#ma)"/>'

  return svg(
    style,
    defs,
    '<rect width="1600" height="1000" fill="url(#mur)"/>' +
      `<g class="h1"><g class="v1">${voiles(0, [[250, 260, 620, 150, 'fo'], [1050, 620, 720, 190, 'vi'], [1850, 330, 640, 140, 'fo'], [2250, 720, 520, 150, 'vi']])}</g></g>` +
      '<rect class="o" width="1600" height="1000" fill="#0c0516" opacity="0.3"/>' +
      cercle +
      poutres +
      LANTERNE(400, 190, 'c1') +
      LANTERNE(1240, 150, 'c2') +
      chaudron +
      bougie(470, 46, 'c2') +
      bougie(1070, 60, 'c1') +
      comptoir +
      `<g class="h2"><g class="v2">${voiles(0, [[500, 480, 560, 70, 'ma'], [1400, 220, 480, 56, 'ma'], [2100, 780, 600, 80, 'ma']])}</g></g>` +
      `<g class="b" fill="#f09a4a" opacity="0.5">${semis(71, 13, 2.2, -120, -1)}</g>` +
      `<g class="p" fill="#c79bf2" opacity="0.4">${semis(19, 20, 2, -120, -1)}</g>`,
  )
}

// Un nuage : des boules qui se touchent, sur une base plus plate. [décalage x, décalage y, rx, ry]
const NUAGE = [
  [0, 0, 250, 74],
  [-135, -38, 130, 88],
  [-20, -82, 158, 118],
  [128, -48, 138, 92],
  [218, 4, 116, 58],
  [-228, 8, 112, 52],
] as const

function nuages(liste: readonly (readonly [number, number, number, string])[]) {
  const un = ([x, y, t, g]: readonly [number, number, number, string], dx: number) =>
    NUAGE.map(([nx, ny, rx, ry]) => `<ellipse cx="${Math.round(x + dx + nx * t)}" cy="${Math.round(y + ny * t)}" rx="${Math.round(rx * t)}" ry="${Math.round(ry * t)}" fill="url(#${g})"/>`).join('')

  return liste.map(n => un(n, 0) + un(n, -2400)).join('')
}

export function ciel() {
  const boule = (id: string) =>
    `<radialGradient id="${id}"><stop class="${id}" offset="0" stop-opacity="0.72"/><stop class="${id}" offset="0.55" stop-opacity="0.5"/><stop class="${id}" offset="1" stop-opacity="0"/></radialGradient>`
  const style =
    '.s0{stop-color:#a9c4f2}.s1{stop-color:#cdcdf5}.s2{stop-color:#f3d6e4}.bl{stop-color:#fff}.ro{stop-color:#fbd3e2}.la{stop-color:#d9ccfa}.pe{stop-color:#fde3cf}.ne{fill:#fff}' +
    '@media (prefers-color-scheme: dark){.s0{stop-color:#0d1430}.s1{stop-color:#1f2350}.s2{stop-color:#3a2a55}.bl{stop-color:#5a6ba6}.ro{stop-color:#7d4f86}.la{stop-color:#5b4c9c}.pe{stop-color:#80566f}.ne{fill:#dfe6ff}}' +
    '@keyframes vent{to{transform:translate(2400px,0px)}}.n1{animation:vent 210s linear infinite}.n2{animation:vent 140s linear infinite}.n3{animation:vent 96s linear infinite}' +
    '@keyframes flotte{from{transform:translate(0px,-14px)}to{transform:translate(0px,16px)}}.f{animation:flotte 19s ease-in-out infinite alternate}' +
    '@keyframes neige{to{transform:translate(220px,1000px)}}.g1{animation:neige 58s linear infinite}.g2{animation:neige 40s linear infinite}.g3{animation:neige 28s linear infinite}' +
    '@keyframes rafale{from{transform:translate(-34px,0px)}to{transform:translate(38px,0px)}}.r1{animation:rafale 11s ease-in-out infinite alternate}.r2{animation:rafale 8s ease-in-out -3s infinite alternate}'
  const defs =
    '<linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1"><stop class="s0" offset="0"/><stop class="s1" offset="0.55"/><stop class="s2" offset="1"/></linearGradient>' +
    ['bl', 'ro', 'la', 'pe'].map(boule).join('')

  return svg(
    style,
    defs,
    '<rect width="1600" height="1000" fill="url(#ciel)"/>' +
      `<g class="n1" opacity="0.6">${nuages([[260, 230, 0.8, 'la'], [980, 150, 0.7, 'bl'], [1650, 300, 0.9, 'ro'], [2180, 180, 0.7, 'la']])}</g>` +
      `<g class="f"><g class="n2" opacity="0.66">${nuages([[620, 520, 1.15, 'ro'], [1430, 600, 1.05, 'la'], [2120, 480, 1.1, 'bl']])}</g></g>` +
      `<g class="n3" opacity="0.72">${nuages([[180, 900, 1.5, 'bl'], [1010, 950, 1.6, 'pe'], [1820, 900, 1.5, 'ro']])}</g>` +
      `<g class="ne" opacity="0.5"><g class="g1">${semis(37, 34, 2, 220, 1)}</g></g>` +
      `<g class="r1"><g class="ne g2" opacity="0.62">${semis(83, 24, 3.2, 220, 1)}</g></g>` +
      `<g class="r2"><g class="ne g3" opacity="0.6">${semis(11, 12, 4.8, 220, 1)}</g></g>`,
  )
}

// Des objets à ranger, dessinés autour de 0,0.
const OBJETS = [
  // Cartouche
  '<path d="M-26 -30H26V30H16V22H-16V30H-26Z"/><rect x="-16" y="-20" width="32" height="26" fill="#0b1c4a" opacity="0.45"/>',
  // Manette
  '<path d="M-34 -14Q-22 -24 -10 -16H10Q22 -24 34 -14Q46 20 34 24Q24 26 16 10H-16Q-24 26 -34 24Q-46 20 -34 -14Z"/><path d="M-22 -8V4M-28 -2H-16" stroke="#0b1c4a" stroke-width="5" opacity="0.5"/><circle cx="20" cy="-6" r="4" fill="#0b1c4a" opacity="0.5"/><circle cx="27" cy="2" r="4" fill="#0b1c4a" opacity="0.5"/>',
  // Étoile
  '<path d="M0 -32L9 -11L32 -10L14 5L20 28L0 15L-20 28L-14 5L-32 -10L-9 -11Z"/>',
  // Boîte
  '<path d="M-28 -14L0 -28L28 -14V18L0 32L-28 18Z"/><path d="M-28 -14L0 0L28 -14M0 0V32" stroke="#0b1c4a" stroke-width="3" fill="none" opacity="0.45"/>',
  // Pièce
  '<circle r="25"/><circle r="17" fill="none" stroke="#0b1c4a" stroke-width="3" opacity="0.4"/>',
] as const

export function rayons() {
  const teintes = ['#19c8ff', '#8d5cf0', '#e052d8', '#2f7bff', '#35d99a', '#ffb52e']
  const faisceaux = Array.from({ length: 16 }, (_, i) => {
    const a = ((i * 12 - 96) * Math.PI) / 180
    const bord = (d: number) => `${Math.round(800 + Math.sin(a + d) * 1700)} ${Math.round(1060 - Math.cos(a + d) * 1700)}`

    return `<path class="e${i % 3}" d="M800 1060L${bord(-0.045)}L${bord(0.045)}Z" fill="${teintes[i % teintes.length]}"/>`
  }).join('')
  // x, y au repos, objet, taille, couleur, durée, avance
  const objets = (
    [
      [130, 260, 0, 1.1, '#a56be8', 46, 12],
      [300, 700, 2, 0.9, '#ffc93c', 38, 30],
      [470, 420, 4, 0.7, '#ff8a2e', 52, 5],
      [690, 180, 3, 0.8, '#35d99a', 60, 44],
      [930, 620, 1, 0.9, '#19c8ff', 49, 21],
      [1130, 330, 2, 0.7, '#e052d8', 42, 35],
      [1310, 760, 3, 1, '#ffb52e', 55, 9],
      [1470, 240, 1, 1.1, '#8d5cf0', 47, 27],
    ] as const
  ).map(([x, y, objet, taille, couleur, duree, avance], i) => ({
    regle:
      `@keyframes j${i}{from{transform:translate(0px,${1080 - y}px) rotate(-25deg)}50%{transform:translate(${i % 2 ? 40 : -40}px,${490 - y}px) rotate(20deg)}to{transform:translate(0px,${-80 - y}px) rotate(-15deg)}}` +
      `.j${i}{transform-origin:${x}px ${y}px;animation:j${i} ${duree}s linear -${avance}s infinite}`,
    corps: `<g class="j${i}"><g transform="translate(${x} ${y}) scale(${taille})" fill="${couleur}">${OBJETS[objet]}</g></g>`,
  }))
  const style =
    '@keyframes balaie{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}.y{transform-origin:800px 1060px;animation:balaie 34s ease-in-out infinite alternate}' +
    '@keyframes eclat{from{opacity:.1}to{opacity:.34}}.e0{animation:eclat 9s ease-in-out infinite alternate}.e1{animation:eclat 12s ease-in-out -5s infinite alternate}.e2{animation:eclat 15s ease-in-out -9s infinite alternate}' +
    '@keyframes braise{to{transform:translate(60px,-1000px)}}.k{animation:braise 50s linear infinite}' +
    objets.map(o => o.regle).join('')
  const defs =
    '<radialGradient id="nuit" cx="0.5" cy="1" r="1.05"><stop offset="0" stop-color="#1560d0"/><stop offset="0.45" stop-color="#0c2f86"/><stop offset="1" stop-color="#0a1440"/></radialGradient>' +
    '<radialGradient id="colline" cx="0.5" cy="0.1" r="0.8"><stop offset="0" stop-color="#d9861c"/><stop offset="0.5" stop-color="#b8471a"/><stop offset="1" stop-color="#7a1f24"/></radialGradient>' +
    '<linearGradient id="fondu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#081034" stop-opacity="0.75"/><stop offset="0.6" stop-color="#081034" stop-opacity="0.35"/><stop offset="1" stop-color="#081034" stop-opacity="0"/></linearGradient>'

  return svg(
    style,
    defs,
    '<rect width="1600" height="1000" fill="url(#nuit)"/>' +
      `<g class="y" opacity="0.8">${faisceaux}</g>` +
      '<rect width="1600" height="1000" fill="url(#fondu)"/>' +
      '<ellipse cx="800" cy="1210" rx="1250" ry="330" fill="url(#colline)" opacity="0.8"/>' +
      `<g opacity="0.34">${objets.map(o => o.corps).join('')}</g>` +
      `<g class="k" fill="#ffe08a" opacity="0.5">${semis(53, 22, 2.4, 60, -1)}</g>`,
  )
}
