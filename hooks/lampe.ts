// Le fond « lampe à lave » : des bulles floues montent du bas vers le haut sur un dégradé.
// Tout le dessin se règle ici ; les teintes viennent d'ambiances.ts.
import { enCadence } from './cadence'

export type Teintes = {
  /** Teinte principale (0 à 360) : fond, textes. */
  h: number
  /** Teinte vers laquelle le dégradé et les bulles glissent. */
  h2: number
  /** Saturation du décor, de 0 à 100. */
  s: number
  /** Bulles et dégradé presque éteints, pour les yeux. */
  estCalme?: true
}

const HAUT = 1000

// x, rayon, durée de la montée (s), avance au départ (s), dérive de côté, y au repos
const BULLES = [
  [150, 150, 74, 10, 50, 780],
  [360, 80, 58, 40, -35, 330],
  [560, 190, 92, 66, 45, 900],
  [760, 70, 52, 20, 30, 560],
  [930, 125, 80, 5, -50, 180],
  [1090, 210, 98, 48, 40, 760],
  [1270, 85, 60, 33, -30, 420],
  [1430, 160, 84, 72, -55, 640],
  [1530, 65, 55, 12, 25, 230],
] as const

export function lampe({ h, h2, s, estCalme }: Teintes) {
  const [haut0, bas0, bulle0] = estCalme ? [8, 14, 30] : [10, 21, 46]
  const c = (teinte: number, l: number) => `hsl(${teinte}, ${s}%, ${l}%)`
  const mouvements = BULLES.map(([, r, duree, avance, derive, y], i) => {
    const bas = Math.round(HAUT + r * 1.3 - y)
    const haut = Math.round(-r * 1.3 - y)
    const a = (part: number) => Math.round(bas + (haut - bas) * part)

    return (
      `@keyframes b${i}{0%{transform:translate(0px,${bas}px) scale(1.08,.94)}` +
      `25%{transform:translate(${derive}px,${a(0.25)}px) scale(.93,1.14)}` +
      `50%{transform:translate(0px,${a(0.5)}px) scale(1.06,.96)}` +
      `75%{transform:translate(${-derive}px,${a(0.75)}px) scale(.94,1.12)}` +
      `100%{transform:translate(0px,${haut}px) scale(1.08,.94)}}` +
      `.b${i}{transform-box:fill-box;transform-origin:center;animation:b${i} ${duree}s linear -${avance}s infinite}`
    )
  }).join('')
  const style =
    `.f0{stop-color:${c(h, 91)}}.f1{stop-color:${c(h2, 82)}}.m{stop-color:${c(h2, 66)}}.o{fill:${c(h2, 74)};animation:o 38s ease-in-out infinite alternate}` +
    `@keyframes o{from{opacity:0}to{opacity:.28}}.g{opacity:.42}` +
    `@media (prefers-color-scheme: dark){.f0{stop-color:${c(h, haut0)}}.f1{stop-color:${c(h2, bas0)}}.m{stop-color:${c(h2, bulle0)}}.o{fill:${c(h2, bas0 + 5)}}.g{opacity:.34}}`
  const bulles = BULLES.map(([x, r, , , , y], i) => `<circle class="b${i}" cx="${x}" cy="${y}" r="${r}" fill="url(#m)"/>`).join('')

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 ${HAUT}" preserveAspectRatio="xMidYMid slice"><style>${style}${mouvements}</style>` +
    `<defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop class="f0" offset="0"/><stop class="f1" offset="1"/></linearGradient>` +
    `<radialGradient id="m"><stop class="m" offset="0" stop-opacity="0.9"/><stop class="m" offset="0.55" stop-opacity="0.7"/><stop class="m" offset="1" stop-opacity="0"/></radialGradient></defs>` +
    `<rect width="1600" height="${HAUT}" fill="url(#f)"/><rect class="o" width="1600" height="${HAUT}" opacity="0"/><g class="g">${bulles}</g></svg>`
  )
}

// x, rayon, durée, avance, hauteur de la montée : de grosses bulles qui quittent le fond, se serrent, et y retombent.
const GOUTTES = [
  [250, 120, 84, 6, 760],
  [430, 74, 66, 36, 560],
  [640, 96, 93, 56, 830],
  [820, 58, 57, 14, 480],
  [1010, 104, 90, 69, 800],
  [1190, 132, 78, 37, 690],
  [1390, 78, 72, 22, 620],
] as const

/** Une vraie lampe à lave : la cire se détache du fond, monte, s'aplatit en haut et redescend, du bleu au violet. */
export function lave() {
  const style =
    '.f0{stop-color:#d6e8fb}.f1{stop-color:#b4cdf6}.ba{stop-color:#3f8ff0}.bb{stop-color:#8a78f2}.bc{stop-color:#2fc4e0}.re{fill:#fff}.ci{opacity:.5}' +
    '@media (prefers-color-scheme: dark){.f0{stop-color:#050a1f}.f1{stop-color:#0c1c48}.ba{stop-color:#1f5fd8}.bb{stop-color:#6a3fd0}.bc{stop-color:#1590b8}.re{fill:#9fd0ff}.ci{opacity:.62}}' +
    GOUTTES.map(
      ([, , duree, avance, h], i) =>
        `@keyframes g${i}{0%{transform:translate(0px,60px) scale(1.25,.6)}16.667%{transform:translate(0px,-${Math.round(h * 0.1)}px) scale(.86,1.3)}33.333%{transform:translate(${i % 2 ? 26 : -24}px,-${Math.round(h * 0.5)}px) scale(.94,1.1)}50%{transform:translate(0px,-${h}px) scale(1.16,.84)}66.667%{transform:translate(0px,-${h}px) scale(1.22,.78)}83.333%{transform:translate(${i % 2 ? -30 : 28}px,-${Math.round(h * 0.45)}px) scale(.95,1.08)}100%{transform:translate(0px,60px) scale(1.25,.6)}}` +
        `.g${i}{transform-box:fill-box;transform-origin:center;animation:g${i} ${duree}s ease-in-out -${avance}s infinite}`,
    ).join('') +
    '@keyframes vi{from{opacity:0}to{opacity:1}}.v0{animation:vi 29s ease-in-out infinite alternate}.v1{animation:vi 43s ease-in-out -20s infinite alternate}' +
    '@keyframes ma{from{transform:translate(-40px,0px) scale(1,.9)}to{transform:translate(50px,-10px) scale(1.05,1.15)}}.ma{transform-origin:800px 1000px;animation:ma 18s ease-in-out infinite alternate}'
  const cire = (id: string) => `<radialGradient id="${id}" cx="0.5" cy="0.62" r="0.56"><stop class="${id}" offset="0"/><stop class="${id}" offset="0.72" stop-opacity="0.92"/><stop class="${id}" offset="0.9" stop-opacity="0.4"/><stop class="${id}" offset="1" stop-opacity="0"/></radialGradient>`
  const gouttes = GOUTTES.map(
    ([x, r], i) =>
      `<g class="g${i}"><circle cx="${x}" cy="${HAUT}" r="${r}" fill="url(#ba)"/><circle class="v${i % 2}" cx="${x}" cy="${HAUT}" r="${r}" fill="url(#${i % 3 === 0 ? 'bc' : 'bb'})" opacity="0.5"/><ellipse class="re" cx="${Math.round(x - r * 0.3)}" cy="${Math.round(HAUT - r * 0.42)}" rx="${Math.round(r * 0.26)}" ry="${Math.round(r * 0.14)}" opacity="0.28"/></g>`,
  ).join('')

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 ${HAUT}" preserveAspectRatio="xMidYMid slice"><style>${enCadence(style)}</style>` +
    `<defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop class="f0" offset="0"/><stop class="f1" offset="1"/></linearGradient>${cire('ba')}${cire('bb')}${cire('bc')}</defs>` +
    `<rect width="1600" height="${HAUT}" fill="url(#f)"/><g class="ci"><g class="ma"><ellipse cx="520" cy="1030" rx="620" ry="130" fill="url(#ba)"/><ellipse cx="1180" cy="1040" rx="560" ry="140" fill="url(#bb)"/><ellipse cx="800" cy="-30" rx="760" ry="90" fill="url(#ba)" opacity="0.7"/></g>${gouttes}</g></svg>`
  )
}
