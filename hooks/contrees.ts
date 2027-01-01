// Les contrées : des décors où c'est le mouvement qui raconte l'endroit. Une méduse se contracte puis se laisse
// couler, une rafale traverse le blé, un bambou se remplit et bascule. Rien que des déplacements et des transparences.
import { grains, halo, svg } from './decors'
import { alea, chute, degrade, fond, relief, SCINTILLE, SOMBRE } from './paysages'

/** Une vague fermée en bas, qui se répète tous les `pas` : la glisser d'un pas ne se voit pas. */
export const houle = (y: number, creux: number, pas: number) => `M${-pas} ${y}q${pas / 4} ${-creux} ${pas / 2} 0t${pas / 2} 0${`t${pas / 2} 0t${pas / 2} 0`.repeat(Math.ceil(1600 / pas) + 1)}V1000H${-pas}Z`

/** Une étoile à quatre branches, qui s'allume. */
const eclat = (x: number, y: number, r: number, cle: string) => `<path class="${cle}" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" opacity="0.5"/>`

/** Méduses dans le noir : elles se serrent d'un coup, montent, puis se laissent retomber. */
export function abysses() {
  const meduse = (x: number, y: number, t: number, teinte: string, g: string, cle: number) =>
    `<g class="w${cle}"><g transform="translate(${x} ${y}) scale(${t})"><g class="m${cle}"><circle cy="-20" r="230" fill="url(#h${g})"/>` +
    `<g class="c${cle}"><path d="M-70 0C-96 90 -44 150 -80 250M-42 6C-24 90 -66 170 -36 290M0 8C22 100 -20 180 6 320M42 6C22 90 64 170 34 280M70 0C94 90 46 150 82 240" fill="none" stroke="${teinte}" stroke-width="3" stroke-linecap="round" opacity="0.55"/>` +
    `<path d="M-26 0C-60 70 6 110 -26 210C-2 150 -6 90 -6 0ZM26 0C58 60 -4 120 24 190C4 140 4 80 6 0Z" fill="${teinte}" opacity="0.32"/></g>` +
    `<g class="b${cle}"><path d="M-100 0C-104 -86 -58 -132 0 -132S104 -86 100 0C84 16 70 -6 54 8S20 -4 0 10S-38 -6 -54 8S-84 16 -100 0Z" fill="url(#c${g})"/><path d="M-34 -34C-44 -76 -14 -84 0 -62C14 -84 44 -76 34 -34C20 -14 -20 -14 -34 -34Z" fill="${teinte}" opacity="0.5"/><path d="M-76 -34Q-64 -102 -6 -116" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity="0.5"/></g></g></g></g>`
  const nage = (cle: number, duree: number, avance: number, course: number) =>
    `@keyframes m${cle}{0%{transform:translate(0px,${course}px)}30%{transform:translate(0px,${-course}px)}100%{transform:translate(0px,${course}px)}}.m${cle}{animation:m${cle} ${duree}s ease-in-out -${avance}s infinite}` +
    `.b${cle}{animation:serre ${duree}s ease-in-out -${avance}s infinite}.c${cle}{animation:traine ${duree}s ease-in-out -${avance}s infinite}`
  const style =
    '@keyframes serre{0%{transform:scale(1.04,.95)}14%{transform:scale(.78,1.14)}42%{transform:scale(1.08,.92)}100%{transform:scale(1.04,.95)}}' +
    '@keyframes traine{0%{transform:scale(1,.92)}28%{transform:scale(.8,1.2)}57%{transform:scale(1.06,1)}100%{transform:scale(1,.92)}}' +
    nage(0, 8.75, 2, 34) + nage(1, 10.5, 7, 30) + nage(2, 7, 4, 22) +
    '@keyframes erre{from{transform:translate(-50px,16px)}to{transform:translate(60px,-22px)}}.w0{animation:erre 47s ease-in-out infinite alternate}.w1{animation:erre 61s ease-in-out -25s infinite alternate-reverse}.w2{animation:erre 39s ease-in-out -12s infinite alternate}' +
    '@keyframes flocon{to{transform:translate(60px,1000px)}}.n{animation:flocon 95s linear infinite}'
  const cloche = (id: string, c: string) => `<radialGradient id="c${id}" cx="0.5" cy="0.9" r="0.95"><stop offset="0" stop-color="${c}" stop-opacity="0.18"/><stop offset="0.7" stop-color="${c}" stop-opacity="0.5"/><stop offset="1" stop-color="${c}" stop-opacity="0.9"/></radialGradient>`
  const defs =
    degrade('c', [0, '#06253c'], [0.35, '#041526'], [1, '#01050d']) +
    halo('hr', 'stop-color="#ff5fb8"', 0.34) + halo('hb', 'stop-color="#38c8ff"', 0.34) + halo('hv', 'stop-color="#9a6bff"', 0.36) + halo('ho', 'stop-color="#ffd27a"', 0.6) +
    cloche('r', '#ff8fd0') + cloche('b', '#6fdcff') + cloche('v', '#b99bff')
  const corail = (x: number, h: number, c: string) => `<path d="M${x} 1000C${x - 6} ${1000 - h * 0.5} ${x - h * 0.3} ${1000 - h * 0.5} ${x - h * 0.28} ${1000 - h * 0.86}M${x} 990C${x + 4} ${1000 - h * 0.6} ${x + 8} ${1000 - h * 0.7} ${x} ${1000 - h}M${x + 2} 980C${x + 8} ${1000 - h * 0.5} ${x + h * 0.32} ${1000 - h * 0.5} ${x + h * 0.3} ${1000 - h * 0.78}" stroke="${c}"/>`

  return svg(
    style,
    defs,
    fond('c') +
      `<g fill="#9fdcff" opacity="0.4"><g class="n">${grains(31, 44, 1.8, 60, 1, 'stroke="#9fdcff"')}</g></g>` +
      `<g opacity="0.5">${meduse(250, 300, 0.42, '#6fdcff', 'b', 2)}${meduse(840, 190, 0.32, '#b99bff', 'v', 1)}</g>` +
      meduse(1205, 400, 1.25, '#ff8fd0', 'r', 0) + meduse(500, 610, 0.72, '#b99bff', 'v', 1) + meduse(1480, 700, 0.5, '#6fdcff', 'b', 2) +
      `<path d="${relief(15, 975, 120, 190, true)}" fill="#020b14"/>` +
      `<g fill="none" stroke-width="9" stroke-linecap="round" opacity="0.5">${corail(120, 170, '#b0407f')}${corail(330, 120, '#2a7fa8')}${corail(1120, 130, '#6a4bb8')}${corail(1390, 190, '#b0407f')}${corail(1540, 130, '#2a7fa8')}</g>` +
      '<g class="w1"><circle cx="196" cy="742" r="90" fill="url(#ho)"/><circle cx="196" cy="742" r="9" fill="#ffe9b0"/><path d="M196 742C190 690 130 690 108 748" stroke="#123247" stroke-width="5" fill="none"/><path d="M160 800C150 752 92 728 40 748C18 756 2 772 -26 752C-18 782 -22 812 -30 840C0 826 16 834 40 842C88 858 138 848 158 820L128 812Z" fill="#06182a"/><path d="M160 800L128 812L158 820M150 802V811M140 805V813" stroke="#9fb9c8" stroke-width="3" fill="none"/><circle cx="118" cy="776" r="5" fill="#ffd27a"/></g>',
  )
}

/** Une forêt noire, et des lucioles qui vont où elles veulent en s'allumant chacune à son tour. */
export function lucioles() {
  const a = alea(57)
  const penche = (x: number) => ((x * 7 + 300) % 41) - 20
  const tronc = (x: number, l: number) => {
    const p = penche(x)

    return `M${x} 1000C${x + 6} 700 ${x + p} 400 ${x + p + 4} -20H${x + p + l * 0.7}C${x + p + l * 0.7} 400 ${x + l - 4} 700 ${x + l + 16} 1000Z`
  }
  /** Une branche du tronc `t`, large de `e`, du côté `s`. */
  const branche = (t: number, e: number, y: number, s: number, l: number) => {
    const x = t + penche(t) + (s > 0 ? Math.round(e * 0.72) : 8)

    return `M${x - s * 14} ${y - 10}q${s * l * 0.5} 0 ${s * l} ${Math.round(-l * 0.44)}q${Math.round(-s * l * 0.42)} ${Math.round(l * 0.44)} ${-s * l} ${Math.round(l * 0.44) + 28}ZM${x + s * l * 0.4} ${y - Math.round(l * 0.06)}q${s * l * 0.24} -6 ${s * l * 0.34} ${Math.round(l * 0.2)}q${-s * l * 0.16} ${Math.round(-l * 0.12)} ${-s * l * 0.4} ${Math.round(-l * 0.13)}Z`
  }
  const fougere = (x: number, h: number) =>
    [-0.9, -0.5, -0.12, 0.28, 0.66, 1].map(p => `M${x} 1005Q${Math.round(x + p * h * 0.5)} ${Math.round(1000 - h * (1.1 - Math.abs(p) * 0.35))} ${Math.round(x + p * h)} ${Math.round(1000 - h * (0.75 - Math.abs(p) * 0.45))}Q${Math.round(x + p * h * 0.42)} ${Math.round(1000 - h * (0.86 - Math.abs(p) * 0.3))} ${x + 12} 1005Z`).join('')
  const champignon = (x: number, y: number, t: number) => `<g transform="translate(${x} ${y}) scale(${t})"><circle r="70" cy="-20" fill="url(#mo)"/><path d="M-5 0Q-2 -14 -4 -24H4Q3 -14 6 0Z" fill="#8fe8d0" opacity="0.5"/><path d="M-24 -20Q-20 -46 0 -46T24 -20Q0 -12 -24 -20Z" fill="#5fd8c0"/></g>`
  // [x, y, taille, vol, clignement]
  const vols = Array.from({ length: 15 }, (_, i) => [Math.round(90 + ((i * 397) % 1430)), Math.round(330 + a() * 540), 0.55 + a() * 0.75, i % 4, i % 3, Math.round(a() * 40)] as const)
  const luciole = ([x, y, t, v, k, r]: (typeof vols)[number]) =>
    `<g class="v${v}" style="animation-delay:-${r}s"><g class="k${k}" style="animation-delay:-${(r * 1.7).toFixed(1)}s" opacity="0.8"><circle cx="${x}" cy="${y}" r="${Math.round(46 * t)}" fill="url(#lu)"/><circle cx="${x}" cy="${y}" r="${(4.5 * t).toFixed(1)}" fill="#fbffc4"/></g></g>`
  const vol = (i: number, duree: number, pts: readonly (readonly [number, number])[]) =>
    `@keyframes v${i}{${pts.map(([x, y], k) => `${Math.round((k * 100) / (pts.length - 1))}%{transform:translate(${x}px,${y}px)}`).join('')}}.v${i}{animation:v${i} ${duree}s ease-in-out infinite}`
  const style =
    vol(0, 30, [[0, 0], [70, -60], [20, -130], [-80, -70], [-40, 30], [0, 0]]) +
    vol(1, 45, [[0, 0], [-90, 30], [-150, -50], [-60, -110], [60, -40], [0, 0]]) +
    vol(2, 35, [[0, 0], [50, 50], [130, 10], [90, -90], [-20, -60], [0, 0]]) +
    vol(3, 55, [[0, 0], [-40, -90], [60, -160], [160, -80], [80, 20], [0, 0]]) +
    '@keyframes k{0%{opacity:.05}30%{opacity:.05}40%{opacity:1}60%{opacity:.9}80%{opacity:.05}100%{opacity:.05}}.k0{animation:k 7.5s ease-in-out infinite}.k1{animation:k 10s ease-in-out infinite}.k2{animation:k 12.5s ease-in-out infinite}' +
    '@keyframes bru{from{transform:translate(-90px,0px)}to{transform:translate(110px,-14px)}}.b1{animation:bru 41s ease-in-out infinite alternate}.b2{animation:bru 58s ease-in-out -20s infinite alternate-reverse}'
  const defs =
    degrade('c', [0, '#071a20'], [0.5, '#0d2c2b'], [1, '#071512']) + halo('lu', 'stop-color="#d8f25a"', 0.62) + halo('mo', 'stop-color="#3fd8b8"', 0.3) + halo('br', 'stop-color="#4f9a8c"', 0.34) + halo('cl', 'stop-color="#9fe0d0"', 0.34)

  return svg(
    style,
    defs,
    fond('c') +
      '<circle cx="1120" cy="150" r="470" fill="url(#cl)"/><path d="M1040 -20H1210L960 1000H560ZM1290 -20H1350L1330 1000H1150Z" fill="#a8e8d8" opacity="0.045"/>' +
      `<path d="${[40, 190, 430, 620, 760, 905, 1010, 1180, 1330, 1500].map(x => tronc(x, 34)).join('')}" fill="#123733"/>` +
      '<ellipse class="b1" cx="900" cy="800" rx="900" ry="170" fill="url(#br)"/>' +
      `<path d="${[-20, 300, 530, 1085, 1400].map(x => tronc(x, 74)).join('')}${branche(300, 74, 420, 1, 190)}" fill="#0a211f"/><path d="${branche(1085, 74, 330, -1, 170)}${branche(1400, 74, 520, -1, 130)}" fill="#0a211f"/>` +
      vols.slice(0, 7).map(luciole).join('') +
      '<ellipse class="b2" cx="700" cy="930" rx="1000" ry="150" fill="url(#br)"/>' +
      `<path d="${branche(1235, 130, 300, -1, 260)}" fill="#040d0d"/><path d="${tronc(105, 150)}${tronc(1235, 130)}${branche(105, 150, 250, 1, 220)}${branche(105, 150, 560, 1, 120)}${[20, 210, 420, 640, 980, 1180, 1400, 1560].map((x, i) => fougere(x, 110 + ((i * 47) % 70))).join('')}" fill="#040d0d"/>` +
      champignon(302, 925, 1) + champignon(344, 940, 0.65) + champignon(1196, 930, 0.85) + champignon(1452, 950, 1.1) +
      vols.slice(7).map(luciole).join(''),
  )
}

/** La lave coule lentement sous sa croûte, la fumée se déplie, les braises montent. */
export function volcan() {
  const coulee = 'M1092 352C1086 440 1130 480 1112 560S1040 660 1052 760S1010 900 940 1000H1150C1150 900 1120 840 1140 770S1190 640 1176 560S1140 440 1150 352Z'
  const ruisseau = 'M1150 360C1190 440 1230 470 1262 560S1350 700 1400 790S1470 920 1490 1000H1430C1410 910 1350 850 1330 790S1240 620 1216 560S1150 440 1130 360Z'
  const a = alea(23)
  const croutes = Array.from({ length: 13 }, (_, i) => {
    const x = Math.round(930 + a() * 560)
    const y = Math.round(i * 77 + a() * 30)
    const l = Math.round(26 + a() * 50)

    return [0, -1000].map(d => `<path d="M${x} ${y + d}q${l} -16 ${l * 2} 6q-10 22 -${l} 26t-${l} -32Z"/>`).join('')
  }).join('')
  const bouffee = (i: number) => `<g class="fu" style="animation-delay:-${i * 7}s"><path d="M1120 330C1060 340 1040 280 1084 262C1076 214 1146 200 1160 242C1206 232 1224 292 1184 308C1180 336 1146 342 1120 330Z" fill="url(#fm)"/></g>`
  const style =
    '@keyframes co{to{transform:translate(0px,1000px)}}.c1{animation:co 75s linear infinite}' +
    '@keyframes fu{0%{transform:translate(0px,60px) scale(.5);opacity:0}15%{opacity:.85}100%{transform:translate(-420px,-420px) scale(4.2) rotate(40deg);opacity:0}}.fu{transform-origin:1120px 290px;animation:fu 35s linear infinite}' +
    '@keyframes br{to{transform:translate(-160px,-1000px)}}.e1{animation:br 34s linear infinite}.e2{animation:br 52s linear infinite}' +
    '@keyframes ba{from{transform:translate(-26px,0px)}to{transform:translate(30px,0px)}}.z{animation:ba 6s ease-in-out infinite alternate}' +
    '@keyframes lu{0%{opacity:.55}40%{opacity:.9}65%{opacity:.68}100%{opacity:1}}.l1{animation:lu 9s ease-in-out infinite alternate}.l2{animation:lu 13s ease-in-out -5s infinite alternate}' +
    '@keyframes la{to{transform:translate(400px,0px)}}.w1{animation:la 46s linear infinite}'
  const defs =
    degrade('c', [0, '#0c0712'], [0.5, '#2a0f1c'], [0.85, '#5a1f1c'], [1, '#3a1010']) +
    degrade('mo', [0, '#2c1420'], [0.5, '#1b0b14'], [1, '#0d0509']) +
    degrade('lv', [0, '#e09a48'], [0.25, '#d66a26'], [0.7, '#c23c18'], [1, '#962210']) +
    halo('fe', 'stop-color="#ff6a24"', 0.62) + halo('ro', 'stop-color="#ff4a1c"', 0.4) +
    '<radialGradient id="fm"><stop offset="0" stop-color="#8a4a48" stop-opacity="0.75"/><stop offset="1" stop-color="#3a2230" stop-opacity="0.35"/></radialGradient>' +
    `<clipPath id="k"><path d="${coulee}${ruisseau}"/></clipPath>`

  return svg(
    style,
    defs,
    fond('c') +
      `<path d="${relief(21, 800, 200, 150)}" fill="#2a111c"/>` +
      '<circle class="l1" cx="1120" cy="330" r="430" fill="url(#fe)"/>' +
      [0, 1, 2, 3, 4].map(bouffee).join('') +
      '<path d="M520 1000C700 880 860 700 960 520C1000 440 1030 380 1066 346L1092 356L1122 344L1152 358L1180 346C1220 400 1260 470 1310 560C1400 720 1520 880 1700 1000Z" fill="url(#mo)"/>' +
      `<g class="l2"><path d="${coulee}${ruisseau}M1070 350Q1120 334 1176 350Q1160 380 1122 376T1070 350Z" fill="url(#lv)"/></g><g clip-path="url(#k)"><g class="c1" fill="#4a0f0c" opacity="0.5">${croutes}</g></g>` +
      '<ellipse class="l1" cx="1040" cy="990" rx="620" ry="190" fill="url(#ro)"/>' +
      `<path d="M0 940L90 890L170 930L260 872L390 945L520 915L640 965L820 950L1000 975L1180 950L1330 970L1460 925L1600 950V1000H0Z" fill="#0a0407"/>` +
      `<g class="w1"><path d="${houle(985, 7, 400)}" fill="#ff7a2a" opacity="0.55"/></g>` +
      `<g class="z"><g class="e1" fill="#ffb04a" opacity="0.75">${grains(43, 20, 2.6, -160, -1, 'stroke="#ffb04a"')}</g></g><g class="e2" fill="#ff7a3a" opacity="0.6">${grains(89, 26, 1.8, -160, -1, 'stroke="#ff7a3a"')}</g>`,
  )
}

/** Un bassin : le bambou se remplit, bascule, et les carpes tournent sous les ronds dans l'eau. */
export function jardin() {
  const carpe = (r: number, angle: number, t: number, cle: string) =>
    `<g transform="rotate(${angle}) translate(${r} 0) scale(${t})"><path class="${cle}" d="M0 -62C20 -50 24 -14 16 14C12 32 6 44 4 58C16 74 22 82 24 96C10 90 4 84 0 80C-4 84 -10 90 -24 96C-22 82 -16 74 -4 58C-6 44 -12 32 -16 14C-24 -14 -20 -50 0 -62Z"/><path class="${cle}" d="M14 -20Q38 -10 42 10Q26 6 16 2ZM-14 -20Q-38 -10 -42 10Q-26 6 -16 2Z" opacity="0.6"/><path class="ta" d="M-12 -36Q0 -50 12 -36Q8 -18 -4 -20ZM4 14Q-10 10 -12 28Q-4 40 6 32Z"/></g>`
  const rond = (x: number, y: number, retard: number) => `<ellipse class="rd" style="transform-origin:${x}px ${y}px;animation-delay:-${retard}s" cx="${x}" cy="${y}" rx="120" ry="30" opacity="0"/>`
  const tige = (x: number, l: number) => `M${x} 1000L${x + 14} -20H${x + 14 + l}L${x + l} 1000Z`
  const pin = (x: number, y: number, l: number) => `M${x - l} ${y + 12}Q${x - l * 0.8} ${y - 24} ${x - l * 0.45} ${y - 20}Q${x - l * 0.2} ${y - 52} ${x + l * 0.15} ${y - 34}Q${x + l * 0.5} ${y - 46} ${x + l * 0.7} ${y - 16}Q${x + l} ${y - 14} ${x + l} ${y + 12}Q${x} ${y + 26} ${x - l} ${y + 12}Z`
  const style =
    '.a0{stop-color:#dfeae4}.a1{stop-color:#f2ecdc}.a2{stop-color:#e4ead8}.so{fill:#f4c9b4}.m1{fill:#c4d6d0}.m2{fill:#a9c4b8}.ea{fill:#b5d2ca}.eb{stroke:#fff}.pi{fill:#6f9a7c}.bo{fill:#6d5a4c}.pr{fill:#93a39a}.ba{fill:#9fbf86}.bn{stroke:#7d9c66}.ca{fill:#f2f4ee}.cb{fill:#f0a070}.ta{fill:#e2603c}.lu{stop-color:#ffe2a0}.fe{fill:#d9694a}' +
    `${SOMBRE}{.a0{stop-color:#0b1620}.a1{stop-color:#16282c}.a2{stop-color:#14241f}.so{fill:#a89c88}.m1{fill:#1f3a42}.m2{fill:#12282b}.ea{fill:#0e2a30}.eb{stroke:#8fc4c0}.pi{fill:#0f2c24}.bo{fill:#1b1614}.pr{fill:#31413c}.ba{fill:#3a6040}.bn{stroke:#223c28}.ca{fill:#c9d0c8}.cb{fill:#c97a4c}.ta{fill:#b8452c}.lu{stop-color:#ffb054}.fe{fill:#a8452f}}` +
    '@keyframes bas{0%{transform:rotate(-16deg)}72%{transform:rotate(-13deg)}79%{transform:rotate(17deg)}84%{transform:rotate(14deg)}92%{transform:rotate(-17deg)}95%{transform:rotate(-14.5deg)}100%{transform:rotate(-16deg)}}.sh{transform-origin:452px 640px;animation:bas 14s ease-in-out infinite}' +
    '@keyframes jet{0%{opacity:0}76%{opacity:0}80%{opacity:.8}87%{opacity:0}100%{opacity:0}}.je{animation:jet 14s linear infinite}' +
    '@keyframes rd{0%{transform:scale(.06);opacity:0}8%{opacity:.7}100%{transform:scale(1.9);opacity:0}}.rd{animation:rd 14s ease-out infinite}' +
    '@keyframes ro{to{transform:rotate(360deg)}}.r1{animation:ro 48s linear infinite}.r2{animation:ro 71s linear -20s infinite reverse}' +
    '@keyframes pe{from{transform:rotate(-.9deg)}to{transform:rotate(1.1deg)}}.t1{transform-origin:1500px 1000px;animation:pe 9s ease-in-out infinite alternate}.t2{transform-origin:-60px 120px;animation:pe 13s ease-in-out -4s infinite alternate}' +
    '@keyframes tom{to{transform:translate(260px,1000px)}}.f{animation:tom 52s linear infinite}' +
    '@keyframes lu{from{opacity:.6}to{opacity:1}}.l{animation:lu 8s ease-in-out infinite alternate}'
  const erable = 'M0 -15L4 -6L12 -9L9 -1L15 4L6 6L4 13L0 8L-4 13L-6 6L-15 4L-9 -1L-12 -9L-4 -6Z'

  return svg(
    style,
    degrade('c', [0, 'a0'], [0.55, 'a1'], [1, 'a2']) + halo('lu', 'class="lu"', 0.75),
    fond('c') +
      '<circle class="so" cx="1010" cy="260" r="120" opacity="0.8"/>' +
      `<path class="m1" d="M80 760L470 330Q520 300 570 330L1000 760Z"/><path d="M395 410L470 330Q520 300 570 330L650 406L610 396L570 430L530 392L490 432L450 394Z" fill="#fff" opacity="0.35"/><path class="m2" d="${relief(33, 760, 150, 260, true)}"/>` +
      '<path class="ea" d="M0 760Q400 700 800 716T1600 740V1000H0Z"/>' +
      '<g class="eb" fill="none" stroke-width="3" opacity="0.3"><path d="M620 752H790M900 790H1120M240 880H420M1180 860H1330M560 930H700"/></g>' +
      `<g opacity="0.9"><g transform="translate(830 860) scale(1 .4)"><g class="r1">${carpe(230, 0, 0.9, 'ca')}${carpe(205, 150, 0.7, 'cb')}</g><g class="r2">${carpe(350, 180, 1, 'cb')}${carpe(330, 300, 0.75, 'ca')}</g></g></g>` +
      `<g class="eb" fill="none" stroke-width="3">${rond(566, 800, 10.6)}${rond(566, 800, 9.4)}${rond(1010, 870, 4)}</g>` +
      '<g class="pr"><path d="M1262 800H1398L1384 770H1276ZM1312 770V640H1348V770ZM1276 640H1384L1370 618H1290ZM1290 556H1306V618H1290ZM1354 556H1370V618H1354ZM1236 556Q1300 520 1318 492H1342Q1360 520 1424 556L1412 566H1248ZM1318 492Q1330 458 1342 492Z"/><path d="M1180 812Q1200 776 1250 790T1330 806T1440 796T1500 826ZM280 830Q300 772 372 780T470 812T540 842Z"/></g>' +
      '<g class="l"><circle cx="1330" cy="588" r="190" fill="url(#lu)"/><rect x="1306" y="558" width="48" height="58" fill="#ffd890" opacity="0.8"/></g>' +
      '<path class="ba" d="M440 800L446 560H458L464 800ZM330 540L470 560V572L330 556Z"/>' +
      '<path class="je eb" d="M560 690Q586 720 578 796" stroke-width="7" fill="none" opacity="0"/>' +
      '<g class="sh"><path class="ba" d="M340 626H560L582 640L560 656H340Z"/><path class="bn" d="M392 626V656M452 626V656M512 626V656" stroke-width="5"/></g>' +
      `<g class="t1"><path class="ba" d="${tige(1470, 26)}${tige(1540, 34)}${tige(1420, 16)}"/><path class="bn" stroke-width="5" fill="none" d="M1476 180H1508M1474 420H1504M1472 690H1502M1548 90H1584M1546 360H1582M1542 620H1578M1428 300H1448M1424 560H1444"/><path class="ba" d="M1480 300Q1400 300 1350 350Q1420 350 1480 312ZM1480 180Q1420 150 1352 176Q1410 200 1480 190ZM1548 470Q1470 480 1440 540Q1500 520 1548 484Z"/></g>` +
      `<g class="t2"><path class="bo" d="M-40 90Q160 130 300 96Q410 76 520 130Q400 108 306 122Q160 160 -40 140ZM250 112Q300 180 390 196Q300 200 226 126Z"/><path class="pi" d="${pin(150, 92, 150)}${pin(360, 78, 130)}${pin(520, 128, 96)}${pin(392, 196, 92)}${pin(20, 150, 120)}"/></g>` +
      `<g class="fe" opacity="0.8"><g class="f">${chute(35, 11, erable, 260, ['fe'])}</g></g>`,
  )
}

/** Le blé plie par rafales : chaque touffe part un peu après sa voisine. */
export function ble() {
  const a = alea(71)
  const touffe = (id: string, n: number) => {
    const tiges = Array.from({ length: n }, (_, i) => {
      const x = Math.round(-95 + (190 * i) / (n - 1) + (a() - 0.5) * 14)
      const h = Math.round(150 + a() * 70)
      const p = Math.round((a() - 0.5) * 26)

      return [x, h, p] as const
    })

    return (
      `<g id="${id}"><path d="${tiges.map(([x, h, p]) => `M${x} 180V20Q${x} ${-h * 0.5} ${x + p} ${-h}`).join('')}" fill="none" stroke="currentColor" stroke-width="4"/>` +
      `<path d="${tiges.map(([x, h, p]) => `M${x + p} ${-h + 8}l-6 -9l1 -5l-5 -6l2 -6l-5 -6l3 -6l-4 -6l4 -6l2 -12l6 -8l5 9l1 11l4 7l-5 6l3 6l-5 6l2 6l-5 6l1 5Z`).join('')}" fill="currentColor"/>` +
      `<path d="${tiges.map(([x, h, p]) => `M${x + p - 5} ${-h - 24}l-14 -44M${x + p - 2} ${-h - 46}l-3 -46M${x + p + 2} ${-h - 46}l9 -44M${x + p + 5} ${-h - 26}l19 -38`).join('')}" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.7"/></g>`
    )
  }
  const rang = (y: number, pas: number, t: number, cle: string) =>
    `<g class="${cle}">${Array.from({ length: Math.ceil(1700 / pas) }, (_, i) => `<g class="v" style="animation-delay:-${(40 - ((i * pas) / 1600) * 7 - y / 300).toFixed(1)}s"><use href="#t${i % 2}" transform="translate(${i * pas - 20} ${y}) scale(${i % 3 === 1 ? -t : t} ${t})"/></g>`).join('')}</g>`
  const oiseau = (x: number, y: number, t: number, i: number) => `<g transform="translate(${x} ${y}) scale(${t})"><path${i < 3 ? ` class="o" style="animation-delay:-${i * 0.7}s"` : ''} d="M0 0Q-16 -22 -46 -18Q-22 -12 -8 4L0 12L8 4Q22 -12 46 -18Q16 -22 0 0Z"/></g>`
  const style =
    '.a0{stop-color:#cfe0f0}.a1{stop-color:#ffe3c2}.a2{stop-color:#ffc98c}.so{fill:#fff6d8}.ha{stop-color:#fff0c0}.h1{fill:#dcae86}.h2{fill:#d0a470}.r1{color:#e2b268}.r2{color:#d49c50}.r3{color:#bc8642}.oi{fill:#7a5a4a}.px{stroke:#fff8dc}.nu{fill:#fff}' +
    `${SOMBRE}{.a0{stop-color:#161331}.a1{stop-color:#4a2444}.a2{stop-color:#a84f34}.so{fill:#bd7036}.ha{stop-color:#d8703a}.h1{fill:#4a2338}.h2{fill:#38192a}.r1{color:#8a4e22}.r2{color:#5e311a}.r3{color:#341a12}.oi{fill:#1c0e1a}.px{stroke:#ffc888}.nu{fill:#b8587a}}` +
    '@keyframes ra{0%{transform:skewX(-2deg)}18%{transform:skewX(-15deg)}34%{transform:skewX(-7deg)}48%{transform:skewX(-11deg)}72%{transform:skewX(2deg)}100%{transform:skewX(-2deg)}}.v{transform-box:fill-box;transform-origin:50% 100%;animation:ra 13s ease-in-out infinite}' +
    '@keyframes vo{from{transform:translate(-300px,60px)}to{transform:translate(1900px,-160px)}}.b1{animation:vo 76s linear -21s infinite}.b2{animation:vo 97s linear -70s infinite}' +
    '@keyframes ai{from{transform:scale(1,1)}to{transform:scale(1,-.5)}}.o{animation:ai 1.1s ease-in-out infinite alternate}' +
    '@keyframes po{to{transform:translate(700px,-1000px)}}.p{animation:po 74s linear infinite}@keyframes mo{to{transform:rotate(360deg)}}.ai{transform-origin:337px 610px;animation:mo 26s linear infinite}' +
    '@keyframes nu{from{transform:translate(-120px,0px)}to{transform:translate(140px,0px)}}.n{animation:nu 90s ease-in-out infinite alternate}'

  return svg(
    style,
    degrade('c', [0, 'a0'], [0.4, 'a1'], [0.66, 'a2']) + halo('h', 'class="ha"', 0.8) + touffe('t0', 9) + touffe('t1', 8),
    fond('c') +
      '<g class="n"><path class="nu" d="M180 250Q420 214 700 246Q520 262 180 250ZM980 170Q1200 140 1430 172Q1230 188 980 170ZM620 360Q820 334 1010 362Q820 376 620 360Z" opacity="0.5"/></g>' +
      '<circle cx="1120" cy="610" r="470" fill="url(#h)"/><circle class="so" cx="1120" cy="610" r="86"/>' +
      `<path class="h1" d="${relief(51, 730, 130, 240, true)}"/><path class="h2" d="${relief(12, 800, 110, 330, true)}"/>` +
      '<path class="h2" d="M322 760H352L346 606Q337 588 328 606Z"/>' +
      `<g class="oi"><g class="b1">${oiseau(0, 300, 0.8, 0)}${oiseau(90, 350, 0.6, 1)}${oiseau(-80, 370, 0.65, 2)}</g><g class="b2">${oiseau(0, 210, 0.45, 3)}${oiseau(60, 180, 0.4, 3)}</g></g>` +
      '<g class="ai h2"><path d="M334 604L322 520H346L340 604ZM341 609L425 597V621L341 615ZM340 616L352 700H328L334 616ZM333 615L249 627V603L333 609Z"/></g>' +
      rang(880, 170, 0.68, 'r1') + rang(960, 200, 0.96, 'r2') +
      `<g class="po p" opacity="0.55">${grains(63, 20, 2.6, 700, -1, 'class="px"')}</g>` +
      rang(1040, 246, 1.3, 'r3'),
  )
}

/** Le désert la nuit : tout le ciel tourne autour de son étoile, et une caravane passe sur la crête. */
export function caravane() {
  const a = alea(97)
  // Semées en rond autour du pôle : le ciel peut tourner sans montrer un bord vide.
  const etoiles = (n: number, r: number) =>
    Array.from({ length: n }, () => {
      const d = 60 + Math.sqrt(a()) * 1250
      const t = a() * 6.283

      return `<circle cx="${Math.round(560 + Math.cos(t) * d)}" cy="${Math.round(230 + Math.sin(t) * d)}" r="${(r * (0.6 + a() * 0.8)).toFixed(1)}"/>`
    }).join('')
  const chameau = (x: number, retard: number) =>
    `<g transform="translate(${x} 0)"><g class="pas" style="animation-delay:-${retard}s"><path class="ja" d="M-26 -2L-31 42H-25L-17 0ZM24 -2L21 42H27L33 0Z"/><path class="jb" d="M-19 -2L-21 42H-15L-10 0ZM16 -2L12 42H18L25 0Z"/>` +
    '<path d="M-38 -6C-42 -26 -26 -32 -16 -32C-8 -52 8 -52 14 -32C26 -30 34 -24 42 -30C50 -38 48 -56 54 -62L70 -64L74 -58L62 -52C60 -38 58 -20 44 -10C32 2 -24 6 -38 -6Z"/><path d="M-40 -18Q-50 -4 -46 10" stroke="#0d0817" stroke-width="3" fill="none"/>' +
    '<path d="M-14 -34Q0 -56 14 -34L18 -12H-18Z" fill="#8a3f45"/><path d="M-6 -50Q-8 -74 0 -80Q9 -74 7 -50Z" fill="#1a1024"/></g></g>'
  const tente = (x: number, y: number, t: number) =>
    `<g transform="translate(${x} ${y}) scale(${t})"><path d="M-130 0Q-60 -40 0 -130Q60 -40 130 0Z" fill="#120a18"/><path d="M-34 0Q-14 -50 0 -100Q14 -50 34 0Z" fill="#ffa64d" opacity="0.72"/><path d="M0 -130V-152M-130 0L-160 6M130 0L160 6" stroke="#120a18" stroke-width="4"/></g>`
  const style =
    SCINTILLE +
    '@keyframes to{to{transform:rotate(-360deg)}}.ci{transform-origin:560px 230px;animation:to 900s linear infinite}' +
    '@keyframes ca{from{transform:translate(-700px,66px)}to{transform:translate(1900px,-94px)}}.ca{animation:ca 230s linear -95s infinite}' +
    '@keyframes pas{from{transform:translate(0px,2px) rotate(-1.2deg)}to{transform:translate(0px,-3px) rotate(1.4deg)}}.pas{animation:pas 1.7s ease-in-out infinite alternate}' +
    '@keyframes ja{from{transform:skewX(-11deg)}to{transform:skewX(11deg)}}.ja{animation:ja 1.7s ease-in-out infinite alternate}.jb{animation:ja 1.7s ease-in-out infinite alternate-reverse}' +
    '@keyframes fl{0%{transform:scale(1,.9);opacity:.75}40%{transform:scale(.92,1.1);opacity:.95}70%{transform:scale(1.05,.96);opacity:.82}100%{transform:scale(.96,1.06);opacity:1}}.fl{transform-origin:1180px 905px;animation:fl 4s ease-in-out infinite alternate}.fh{transform-origin:1180px 905px;animation:fl 7s ease-in-out -2s infinite alternate}' +
    '@keyframes et{to{transform:translate(70px,-420px);opacity:0}}.e1{animation:et 9s linear infinite}.e2{animation:et 9s linear -4.5s infinite}'
  const defs =
    degrade('c', [0, '#050818'], [0.5, '#131338'], [0.78, '#3a2450'], [1, '#5a3048']) +
    halo('vo', 'stop-color="#8f8ae8"', 0.34) + halo('vr', 'stop-color="#d88ac0"', 0.26) + halo('fe', 'stop-color="#ff9a3c"', 0.6)

  return svg(
    style,
    defs,
    fond('c') +
      `<g class="ci"><g transform="rotate(38 560 230)"><ellipse cx="900" cy="330" rx="1300" ry="130" fill="url(#vo)"/><ellipse cx="200" cy="350" rx="620" ry="76" fill="url(#vr)"/><ellipse cx="1300" cy="318" rx="520" ry="66" fill="url(#vr)"/></g><g fill="#fff"><g class="s1" opacity="0.8">${etoiles(95, 1.7)}</g><g class="s2" opacity="0.7">${etoiles(75, 2.2)}</g></g><circle cx="560" cy="230" r="4.5" fill="#fff"/></g>` +
      `<path d="${relief(14, 770, 110, 380, true)}" fill="#2c1c40"/>` +
      `<g class="ca" fill="#0d0817"><g transform="translate(0 716) rotate(-2.4) scale(1.05)">${chameau(0, 0)}${chameau(135, 0.9)}${chameau(262, 0.3)}${chameau(400, 1.3)}<path d="M516 42Q512 10 520 -8Q528 -24 536 -8Q544 10 542 42Z"/><path d="M548 -14V42" stroke="#0d0817" stroke-width="3"/></g></g>` +
      '<path d="M0 790C300 740 620 756 900 736S1400 700 1600 690V1000H0Z" fill="#1c1230"/>' +
      '<path d="M0 940C260 840 520 850 800 900S1300 900 1600 850V1000H0Z" fill="#120a1e"/>' +
      tente(1352, 890, 1) + tente(1500, 870, 0.72) +
      '<circle class="fh" cx="1180" cy="890" r="240" fill="url(#fe)"/><path d="M1146 912L1214 898M1146 898L1214 912" stroke="#0a0510" stroke-width="9" stroke-linecap="round"/><path class="fl" d="M1180 836C1184 862 1206 872 1204 890C1202 904 1192 908 1180 908S1158 904 1156 890C1154 876 1168 872 1172 858Z" fill="#ffb84d"/>' +
      '<g fill="#ffc46a"><g class="e1"><circle cx="1172" cy="850" r="3"/><circle cx="1190" cy="800" r="2"/><circle cx="1160" cy="770" r="2.4"/></g><g class="e2"><circle cx="1186" cy="846" r="2.4"/><circle cx="1168" cy="806" r="2"/></g></g>',
  )
}

// Le nuage d'orage, à plat dessous. [décalage x, décalage y, rx, ry]
const NUEE = [[0, 0, 290, 96], [-190, -30, 170, 110], [0, -80, 200, 130], [200, -44, 180, 116], [340, 4, 150, 72], [-330, 6, 130, 66]] as const

/** Un phare dans la tempête : le faisceau tourne, la mer se creuse, et l'éclair s'allume loin dans les nuages. */
export function orage() {
  const a = alea(67)
  const nuees = (liste: readonly (readonly [number, number, number])[], g: string) =>
    [0, -2400].map(d => liste.map(([x, y, t]) => NUEE.map(([nx, ny, rx, ry]) => `<ellipse cx="${Math.round(x + d + nx * t)}" cy="${Math.round(y + ny * t)}" rx="${Math.round(rx * t)}" ry="${Math.round(ry * t)}"/>`).join('')).join('')).map(c => `<g fill="url(#${g})">${c}</g>`).join('')
  const gouttes = (n: number, l: number) =>
    Array.from({ length: n }, () => {
      const x = Math.round(a() * 2100)
      const y = Math.round(a() * 1000)

      return `M${x} ${y}l${Math.round(-l * 0.42)} ${l}M${x + 420} ${y - 1000}l${Math.round(-l * 0.42)} ${l}`
    }).join('')
  const style =
    '@keyframes ve{to{transform:translate(2400px,0px)}}.n1{animation:ve 150s linear infinite}.n2{animation:ve 88s linear infinite}' +
    // L'éclair monte et s'éteint doucement : il éclaire, il ne claque pas.
    '@keyframes ec{0%{opacity:0}84%{opacity:0}88%{opacity:.8}91%{opacity:.5}100%{opacity:0}}.e1{animation:ec 20s ease-in-out infinite}.e2{animation:ec 30s ease-in-out -11s infinite}' +
    '@keyframes ph{0%{transform:scale(1,1);opacity:.75}25%{transform:scale(0,1.5);opacity:.35}50%{transform:scale(-1,1);opacity:.75}75%{transform:scale(0,.6);opacity:.2}100%{transform:scale(1,1);opacity:.75}}.ph{transform-origin:1180px 372px;animation:ph 16s linear infinite}' +
    '@keyframes va{to{transform:translate(400px,0px)}}.w1{animation:va 24s linear infinite}.w2{animation:va 18s linear infinite reverse}.w3{animation:va 14s linear infinite}' +
    '@keyframes ho{from{transform:translate(0px,-16px)}to{transform:translate(0px,20px)}}.h1{animation:ho 7s ease-in-out infinite alternate}.h2{animation:ho 6s ease-in-out -3s infinite alternate}' +
    '@keyframes pl{to{transform:translate(-420px,1000px)}}.p1{animation:pl 2.9s linear infinite}.p2{animation:pl 2s linear infinite}' +
    '@keyframes em{0%{transform:translate(0px,60px) scale(.5,.2);opacity:0}30%{transform:translate(0px,0px) scale(1,1);opacity:.6}100%{transform:translate(40px,50px) scale(1.3,.5);opacity:0}}.em{transform-origin:1060px 800px;animation:em 7s ease-out infinite}'
  const nuage = (id: string, c: string, f: number) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${f}"/><stop offset="0.6" stop-color="${c}" stop-opacity="${(f * 0.72).toFixed(2)}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`
  const defs =
    degrade('c', [0, '#0a0f18'], [0.45, '#182532'], [0.75, '#2c3d48'], [1, '#101a22']) +
    nuage('na', '#2c3a4a', 0.85) + nuage('nb', '#141c28', 0.95) + halo('ec', 'stop-color="#c8d4ff"', 0.85) + halo('la', 'stop-color="#ffe6a0"', 0.72) +
    '<linearGradient id="fa"><stop offset="0" stop-color="#ffe9ac" stop-opacity="0.4"/><stop offset="1" stop-color="#ffe9ac" stop-opacity="0"/></linearGradient>'

  return svg(
    style,
    defs,
    fond('c') +
      `<g class="n1">${nuees([[200, 190, 1.2], [1000, 140, 1.3], [1750, 220, 1.2]], 'na')}</g>` +
      '<g class="e1" opacity="0"><ellipse cx="420" cy="230" rx="520" ry="260" fill="url(#ec)"/><path d="M430 270L392 372L426 366L372 486L404 478L330 640L388 506L356 512L398 400L366 406L404 270Z" fill="#eef2ff"/></g><g class="e2" opacity="0"><ellipse cx="1000" cy="160" rx="620" ry="230" fill="url(#ec)"/></g>' +
      `<g class="n2">${nuees([[520, 60, 1.5], [1350, 40, 1.6], [2150, 70, 1.5]], 'nb')}</g>` +
      `<g class="h2"><g class="w1"><path d="${houle(742, 30, 400)}" fill="#1c2c38"/></g></g>` +
      // Le phare se tient assez près du milieu pour rester visible dans une fenêtre étroite.
      '<g transform="translate(-130 0)"><path class="ph" d="M1180 364L2300 210V570L1180 380Z" fill="url(#fa)" opacity="0.75"/>' +
      '<path d="M1150 770L1160 410H1200L1210 770Z" fill="#8f949d"/><path d="M1157 520L1159 450H1201L1203 520ZM1153 660L1155 590H1205L1207 660Z" fill="#8a2f38"/><path d="M1150 770L1160 410H1176L1170 770Z" fill="#fff" opacity="0.12"/><path d="M1184 410H1200L1210 770H1188Z" fill="#05080c" opacity="0.5"/>' +
      '<path d="M1150 410H1210V398H1150ZM1160 350H1200L1180 322ZM1162 350H1167V398H1162ZM1193 350H1198V398H1193Z" fill="#0c1218"/><rect x="1167" y="350" width="26" height="48" fill="#ffe6a0" opacity="0.9"/><circle cx="1180" cy="374" r="120" fill="url(#la)"/>' +
      '<path d="M960 1000Q1000 830 1070 800Q1100 766 1150 760H1216Q1270 770 1290 806Q1370 840 1400 1000Z" fill="#0a1016"/>' +
      '<g class="em" fill="#dbe8ee" opacity="0"><circle cx="1010" cy="770" r="16"/><circle cx="1046" cy="744" r="22"/><circle cx="1080" cy="766" r="18"/><circle cx="1030" cy="716" r="10"/><circle cx="1070" cy="706" r="8"/><circle cx="984" cy="742" r="8"/></g></g>' +
      `<g class="h1"><g class="w2"><path d="${houle(846, 44, 400)}" fill="#14222c"/><path d="${houle(846, 44, 400).replace(/V1000.*/, '')}" fill="none" stroke="#9fb8c4" stroke-width="5" stroke-dasharray="90 60 34 216" stroke-linecap="round" opacity="0.3"/></g></g><g class="h2"><g class="w3"><path d="${houle(940, 36, 400)}" fill="#0b151d"/></g></g>` +
      `<g stroke="#b8cfe0" fill="none"><path class="p1" stroke-width="1.5" opacity="0.26" d="${gouttes(60, 40)}"/><path class="p2" stroke-width="2" opacity="0.3" d="${gouttes(30, 70)}"/></g>`,
  )
}

/** Un chalet au bout du chemin : il neige dru, puis une bourrasque emporte tout de côté. */
export function chalet() {
  const sapin = (x: number, y: number, h: number) => {
    const e = (k: number, l: number) => `L${Math.round(x + h * l)} ${Math.round(y - h * k)}`
    const g = (k: number, l: number) => `L${Math.round(x - h * l)} ${Math.round(y - h * k)}`

    return `M${x} ${y - h}${e(0.68, 0.15)}${e(0.7, 0.08)}${e(0.4, 0.22)}${e(0.43, 0.12)}${e(0.1, 0.3)}${e(0.1, 0.04)}${e(-0.02, 0.04)}${g(-0.02, 0.04)}${g(0.1, 0.04)}${g(0.1, 0.3)}${g(0.43, 0.12)}${g(0.4, 0.22)}${g(0.7, 0.08)}${g(0.68, 0.15)}Z`
  }
  const neigeux = (x: number, y: number, h: number) => `M${x} ${y - h}L${x + h * 0.15} ${y - h * 0.68}Q${x} ${y - h * 0.78} ${x - h * 0.15} ${y - h * 0.68}ZM${x - h * 0.08} ${y - h * 0.68}L${x - h * 0.22} ${y - h * 0.4}Q${x - h * 0.06} ${y - h * 0.52} ${x + h * 0.2} ${y - h * 0.44}L${x + h * 0.08} ${y - h * 0.68}ZM${x - h * 0.12} ${y - h * 0.41}L${x - h * 0.3} ${y - h * 0.1}Q${x - h * 0.06} ${y - h * 0.24} ${x + h * 0.27} ${y - h * 0.15}L${x + h * 0.12} ${y - h * 0.41}Z`
  const bois = [[90, 800, 300], [230, 830, 240], [360, 812, 190], [560, 800, 150], [690, 806, 120], [1420, 800, 260], [1530, 830, 330]] as const
  const fumee = (i: number) => `<circle class="fu" style="animation-delay:-${i * 4}s" cx="1162" cy="506" r="34" fill="url(#fm)"/>`
  const lampions = ['#ff6a5c', '#ffd35c', '#5cd68a', '#5cb8ff', '#e88af0'].flatMap((c, i) => [0, 1].map(k => [966 + (i + k * 5) * 27, c, (i + k) % 3] as const))
  const style =
    '.a0{stop-color:#c9d8ea}.a1{stop-color:#e6e9f4}.a2{stop-color:#f4e6ea}.m1{fill:#c3d0e4}.m2{fill:#d6dfee}.s1{fill:#8ba6ae}.nb{fill:#fff}.ng{fill:#f4f8ff}.n2{fill:#e2eaf6}.mu{fill:#a06a4a}.to{fill:#7c4f38}.vi{fill:#ffd98a}.lu{stop-color:#ffd48a}.px{stroke:#fff}.fm{stop-color:#a8b2c6}.ch{fill:#c6d3e8}' +
    `${SOMBRE}{.a0{stop-color:#0a1026}.a1{stop-color:#1b2448}.a2{stop-color:#38345e}.m1{fill:#1c2750}.m2{fill:#243058}.s1{fill:#14243a}.nb{fill:#6f82b4}.ng{fill:#3b4a7e}.n2{fill:#2c3966}.mu{fill:#3a2430}.to{fill:#22162a}.vi{fill:#ffc060}.lu{stop-color:#ffa040}.px{stroke:#dfe8ff}.fm{stop-color:#a8b2d8}.ch{fill:#222d54}}` +
    '@keyframes ne{to{transform:translate(240px,1000px)}}.g1{animation:ne 52s linear infinite}.g2{animation:ne 36s linear infinite}.g3{animation:ne 25s linear infinite}' +
    '@keyframes bo{0%{transform:translate(-60px,0px)}35%{transform:translate(0px,10px)}65%{transform:translate(200px,-26px)}100%{transform:translate(-60px,0px)}}.r1{animation:bo 40s ease-in-out infinite}.r2{animation:bo 40s ease-in-out -2s infinite}' +
    '@keyframes fu{0%{transform:translate(0px,10px) scale(.4);opacity:0}14%{opacity:.6}100%{transform:translate(230px,-250px) scale(3.4);opacity:0}}.fu{transform-origin:1162px 506px;animation:fu 20s linear infinite}' +
    '@keyframes lu{from{opacity:.72}to{opacity:1}}.l{animation:lu 6s ease-in-out infinite alternate}' +
    '@keyframes gu{0%{opacity:.35}50%{opacity:1}100%{opacity:.35}}.q0{animation:gu 6s ease-in-out infinite}.q1{animation:gu 6s ease-in-out -2s infinite}.q2{animation:gu 6s ease-in-out -4s infinite}' +
    '@keyframes pe{from{transform:rotate(-.7deg)}to{transform:rotate(1.2deg)}}.pe{transform-origin:800px 1700px;animation:pe 11s ease-in-out infinite alternate}'

  return svg(
    style,
    degrade('c', [0, 'a0'], [0.55, 'a1'], [1, 'a2']) + halo('l', 'class="lu"', 0.7) + halo('fm', 'class="fm"', 0.9),
    fond('c') +
      `<path class="m1" d="${relief(22, 720, 380, 190)}"/><path class="m2" d="${relief(61, 800, 250, 240)}"/>` +
      `<g class="pe"><path class="s1" d="${bois.map(([x, y, h]) => sapin(x, y, h)).join('')}"/><path class="nb" d="${bois.map(([x, y, h]) => neigeux(x, y, h)).join('')}" opacity="0.85"/></g>` +
      '<path class="n2" d="M0 800C260 740 520 800 800 780S1320 740 1600 800V1000H0Z"/>' +
      [0, 1, 2, 3, 4].map(fumee).join('') +
      '<circle class="l" cx="1080" cy="710" r="330" fill="url(#l)"/><path class="to" d="M1140 520H1184V620H1140Z"/><path class="nb" d="M1134 508H1190V524H1134Z"/>' +
      '<path class="mu" d="M960 640L1090 548L1220 640V800H960Z"/><path d="M960 674H1220M960 706H1220M960 738H1220M960 770H1220" stroke="#000" stroke-width="3" opacity="0.16"/><path class="nb" d="M912 668C920 640 1060 528 1090 520S1260 640 1268 668C1254 682 1240 672 1228 660C1190 628 1120 578 1090 566C1060 578 990 628 952 660C940 672 926 682 912 668Z"/>' +
      '<g class="l vi"><path d="M984 690H1044V744H984ZM1136 690H1196V744H1136ZM1074 596H1106V628H1074Z"/></g><path class="to" d="M1066 690H1114V800H1066ZM1012 690H1016V744H1012ZM984 715H1044V719H984ZM1164 690H1168V744H1164ZM1136 715H1196V719H1136Z"/><path class="nb" d="M978 744H1050V752H978ZM1130 744H1202V752H1130Z"/>' +
      `<path d="M952 660Q1020 690 1090 668T1228 660" stroke="#1a1420" stroke-width="2" fill="none" opacity="0.6"/>${lampions.map(([x, c, q]) => `<circle class="q${q}" cx="${x}" cy="${Math.round(672 + Math.sin((x - 960) / 42) * 7)}" r="5.5" fill="${c}"/>`).join('')}` +
      '<path class="ng" d="M0 890C300 800 620 850 900 812S1400 780 1600 830V1000H0Z"/><path class="ch" d="M1066 800Q1020 850 880 880T620 1000H860Q940 920 1060 880T1114 800Z"/><path class="ng" d="M1200 1000Q1380 880 1600 900V1000Z"/>' +
      `<g class="fl"><g class="r1"><g class="g1" opacity="0.55">${grains(33, 34, 2.2, 240, 1, 'class="px"')}</g></g><g class="r2"><g class="g2" opacity="0.7">${grains(85, 26, 3.4, 240, 1, 'class="px"')}</g><g class="g3" opacity="0.7">${grains(13, 13, 5.2, 240, 1, 'class="px"')}</g></g></g>`,
  )
}

/** Une grotte : une lueur passe de cristal en cristal, et une goutte tombe dans le lac. */
export function cristaux() {
  // Un cristal : trois faces, de la plus claire à la plus sombre, penché de `r` degrés.
  const cristal = (x: number, y: number, h: number, r: number, c: 'b' | 'v' | 'r', i?: number) => {
    const l = Math.round(h * 0.17)
    const p = Math.round(h * 0.2)
    const [clair, moyen, noir] = { b: ['#5aa4c0', '#2f8cba', '#14507c'], v: ['#957bc6', '#7549c4', '#3b2480'], r: ['#c07cac', '#b8489c', '#6c2468'] }[c]

    return (
      `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M${-l} 0V${-h + p}L0 ${-h}V0Z" fill="${moyen}"/><path d="M0 0V${-h}L${l} ${-h + p}V0Z" fill="${noir}"/><path d="M${-l} ${-h + p}L0 ${-h}L${l} ${-h + p}L${-Math.round(l * 0.2)} ${-h + Math.round(p * 1.6)}Z" fill="${clair}"/>` +
      `${i === undefined ? '' : `<path class="g" style="animation-delay:${(-14 + i * 0.9).toFixed(1)}s" d="M${-l} 0V${-h + p}L0 ${-h}L${l} ${-h + p}V0Z" fill="${clair}" opacity="0.12"/>`}</g>`
    )
  }
  const grappe = (x: number, y: number, t: number, c: 'b' | 'v' | 'r', d: 'b' | 'v' | 'r', i: number) =>
    `<g transform="translate(${x} ${y}) scale(${t})"><ellipse cy="-90" rx="250" ry="230" fill="url(#h${c})"/>${cristal(-92, 0, 130, -34, d)}${cristal(86, 4, 150, 30, c)}${cristal(-46, 0, 220, -14, c, i + 0.5)}${cristal(42, 2, 190, 13, d, i + 0.8)}${cristal(-4, 6, 290, -1, c, i + 0.3)}</g>`
  const style =
    '@keyframes g{0%{opacity:.04}70%{opacity:.04}80%{opacity:.56}100%{opacity:.04}}.g{animation:g 14s ease-in-out infinite}' +
    '@keyframes ha{from{opacity:.55}to{opacity:1}}.h{animation:ha 10s ease-in-out infinite alternate}' +
    '@keyframes go{0%{transform:translate(0px,0px) scale(.2);opacity:0}30%{transform:translate(0px,0px) scale(1);opacity:.9}42%{transform:translate(0px,700px) scale(.9,1.2);opacity:.9}43%{transform:translate(0px,700px);opacity:0}100%{transform:translate(0px,700px);opacity:0}}.go{transform-origin:690px 168px;animation:go 9s ease-in infinite}' +
    '@keyframes ro{0%{transform:scale(.05);opacity:0}42%{transform:scale(.05);opacity:0}45%{opacity:.7}100%{transform:scale(1.5);opacity:0}}.ro{transform-origin:690px 876px;animation:ro 9s linear infinite}.rp{transform-origin:690px 876px;animation:ro 9s linear -8.3s infinite}' +
    '@keyframes ec{0%{transform:scale(0) rotate(0deg)}50%{transform:scale(1) rotate(45deg)}100%{transform:scale(0) rotate(90deg)}}.e0,.e1,.e2{transform-box:fill-box;transform-origin:center}.e0{animation:ec 8s ease-in-out infinite}.e1{animation:ec 11s ease-in-out -5s infinite}.e2{animation:ec 9s ease-in-out -3s infinite}' +
    '@keyframes po{to{transform:translate(40px,-1000px)}}.po{animation:po 110s linear infinite}' +
    '@keyframes ea{from{transform:translate(-40px,0px)}to{transform:translate(40px,0px)}}.ea{animation:ea 17s ease-in-out infinite alternate}'
  const defs =
    '<radialGradient id="c" cx="0.52" cy="0.52" r="0.75"><stop offset="0" stop-color="#1d2a58"/><stop offset="0.45" stop-color="#10153a"/><stop offset="1" stop-color="#04040e"/></radialGradient>' +
    degrade('l', [0, '#1a2f66'], [0.4, '#0d1740'], [1, '#050716']) +
    halo('hb', 'stop-color="#2fb4ff"', 0.42) + halo('hv', 'stop-color="#8a4bff"', 0.42) + halo('hr', 'stop-color="#ff4fc0"', 0.34)
  const dents = (graine: number, h: number, pas: number) => {
    const a = alea(graine)

    return `M-20 -10${Array.from({ length: Math.ceil(1640 / pas) }, (_, i) => `L${i * pas - 20} ${Math.round(40 + a() * 40)}L${Math.round((i + 0.45) * pas - 20)} ${Math.round(70 + h * (0.25 + 0.75 * a()))}`).join('')}L1640 40V-10Z`
  }

  return svg(
    style,
    defs,
    fond('c') +
      `<path d="${dents(29, 330, 150)}" fill="#11163c"/><path d="M0 1000V330Q120 420 130 600T260 820L420 1000ZM1600 1000V280Q1500 380 1490 560T1380 800L1250 1000Z" fill="#0c0f2c"/>` +
      `<g class="h">${grappe(360, 812, 0.66, 'v', 'b', 2)}</g>${grappe(900, 800, 0.4, 'r', 'v', 5)}` +
      '<path d="M0 838Q300 790 620 812T1180 806T1600 826V1000H0Z" fill="url(#l)"/>' +
      `<g class="ea" opacity="0.2"><use href="#gp" transform="translate(0 1646) scale(1 -1)"/></g>` +
      '<g fill="none" stroke="#9fd8ff" stroke-width="3"><ellipse class="ro" cx="690" cy="876" rx="210" ry="38" opacity="0"/><ellipse class="rp" cx="690" cy="876" rx="210" ry="38" opacity="0"/></g>' +
      `<path d="M1010 830Q1100 786 1210 796T1420 850L1380 872Q1180 842 1010 830Z" fill="#080a20"/><g id="gp">${grappe(1190, 826, 1, 'b', 'v', 7)}</g>` +
      `<path d="M0 1000V880Q90 850 190 896T400 960L470 1000ZM1600 1000V860Q1500 850 1430 910T1260 1000Z" fill="#05060f"/>${grappe(140, 930, 0.8, 'r', 'v', 0)}${grappe(1500, 930, 0.74, 'v', 'r', 10)}` +
      `<path d="${dents(83, 250, 118)}" fill="#05060f"/><path class="go" d="M690 150Q700 170 690 178Q680 170 690 150Z" fill="#c8f0ff" opacity="0"/>` +
      `<g fill="#fff">${eclat(1172, 560, 26, 'e0')}${eclat(330, 660, 18, 'e1')}${eclat(1290, 700, 16, 'e2')}${eclat(170, 720, 20, 'e2')}${eclat(1478, 740, 16, 'e1')}</g>` +
      `<g class="po" fill="#a8d8ff" opacity="0.4">${grains(39, 24, 1.8, 40, -1, 'stroke="#a8d8ff"')}</g>`,
  )
}
