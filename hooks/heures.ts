// Les décors qui vivent avec l'heure et la saison. Seul le dessin change, quatre fois par jour : les couleurs de
// l'app restent les mêmes, pour que rien ne clignote.
import { grains, halo, svg } from './decors'
import { alea, chute, degrade, fond, relief, SCINTILLE, SOMBRE } from './paysages'

export const MOMENTS = ['matin', 'jour', 'soir', 'nuit'] as const
export const SAISONS = ['printemps', 'ete', 'automne', 'hiver'] as const
export type Moment = (typeof MOMENTS)[number]
export type Saison = (typeof SAISONS)[number]

/** Le moment de la journée, à l'heure de l'ordinateur. */
export const momentDuJour = (d: Date): Moment => {
  const h = d.getHours()

  return h < 6 || h >= 22 ? 'nuit' : h < 10 ? 'matin' : h < 18 ? 'jour' : 'soir'
}

/** La saison, comme dans l'hémisphère nord. */
export const saisonDe = (d: Date): Saison => SAISONS[Math.floor(((d.getMonth() + 10) % 12) / 3)] ?? 'hiver'

type Paire = readonly [clair: string, sombre: string]
/** Une règle par classe, en clair puis en sombre. */
const teintes = (regles: Readonly<Record<string, Paire>>) => {
  const de = (i: 0 | 1) => Object.entries(regles).map(([cle, p]) => `.${cle}{${/^(a\d|as|ha)$/.test(cle) ? 'stop-color' : /^(ne|po|we|wi)$/.test(cle) ? 'stroke' : 'fill'}:${p[i]}}`).join('')

  return `${de(0)}${SOMBRE}{${de(1)}}`
}

/**
 * Le ciel de chaque moment : trois couleurs de haut en bas, l'astre, sa lueur, les nuages, et où est l'astre.
 * Au-dessus de l'horizon, l'astre se tient à droite, hors du texte ; en sombre, il n'éblouit jamais.
 */
const CIELS: Record<Moment, { a0: Paire; a1: Paire; a2: Paire; so: Paire; ha: Paire; nu: Paire; x: number; y: number; r: number }> = {
  matin: { a0: ['#c4d8f0', '#1c2748'], a1: ['#f6dfe4', '#4a3558'], a2: ['#ffe6c8', '#8a5a58'], so: ['#fff4dc', '#b9754e'], ha: ['#fff0d0', '#d07c58'], nu: ['#ffffff', '#a8708a'], x: 560, y: 560, r: 62 },
  jour: { a0: ['#a8d0f0', '#123248'], a1: ['#cfe6f4', '#1e4c60'], a2: ['#eef4ee', '#3a6a6c'], so: ['#fffbe6', '#c6b480'], ha: ['#fffce0', '#9c9468'], nu: ['#ffffff', '#4a7c8c'], x: 1516, y: 150, r: 58 },
  soir: { a0: ['#c8c4ec', '#1a1636'], a1: ['#f8d0c8', '#54284c'], a2: ['#ffcf9c', '#b05a3c'], so: ['#fff0d0', '#cc7038'], ha: ['#ffe0a8', '#d8703a'], nu: ['#fff0ec', '#a04c64'], x: 380, y: 590, r: 74 },
  nuit: { a0: ['#b4bee0', '#060a1c'], a1: ['#cfd2ec', '#10183a'], a2: ['#e4dcec', '#2a2c56'], so: ['#ffffff', '#ccd2ee'], ha: ['#ffffff', '#8a9ae0'], nu: ['#f4f4ff', '#2c3662'], x: 1510, y: 170, r: 50 },
}

const ciel = (m: Moment) => {
  const { x, y, r } = CIELS[m]
  const q = (k: number) => Math.round(r * k)
  const astre = m === 'nuit' ? `<path class="so" d="M${x + q(0.36)} ${y - q(0.93)}A${r} ${r} 0 1 0 ${x + q(0.93)} ${y + q(0.36)}A${q(0.82)} ${q(0.82)} 0 0 1 ${x + q(0.36)} ${y - q(0.93)}Z"/>` : `<circle class="so" cx="${x}" cy="${y}" r="${r}"/>`

  return (
    `${fond('c')}${m === 'nuit' ? `<g fill="#fff"><g class="s1" opacity="0.7">${grains(21, 32, 1.6, 0, 1, 'stroke="#fff"')}</g><g class="s2" opacity="0.6">${grains(79, 26, 1.9, 0, 1, 'stroke="#fff"')}</g></g>` : ''}` +
    `<circle class="so l" cx="${x}" cy="${y}" r="${r * 5}" style="fill:url(#h)"/>${astre}` +
    `<g class="n1 nu" opacity="0.6"><path d="M120 250C120 220 170 214 190 224C204 190 270 186 288 216C330 206 352 236 340 250ZM1180 190C1180 160 1232 154 1250 166C1268 128 1340 128 1356 164C1404 152 1430 180 1416 190Z"/></g><g class="n2 nu" opacity="0.45"><path d="M700 330C704 306 744 300 760 312C780 282 832 284 846 312C884 304 904 326 894 330ZM1500 400C1500 372 1548 366 1566 378C1582 348 1640 350 1652 376C1690 370 1706 392 1696 400Z"/></g>`
  )
}
const cielEnPlus = (m: Moment) => `${m === 'nuit' ? SCINTILLE : ''}@keyframes nu{from{transform:translate(-150px,0px)}to{transform:translate(170px,0px)}}.n1{animation:nu 95s ease-in-out infinite alternate}.n2{animation:nu 70s ease-in-out -30s infinite alternate-reverse}@keyframes lu{from{opacity:.66}to{opacity:1}}.l{animation:lu 12s ease-in-out infinite alternate}`

/** L'herbe de chaque saison : du fond vers l'avant, en clair ; et en sombre, le jour puis la nuit. */
const HERBES: Record<Saison, readonly [readonly string[], readonly string[], readonly string[]]> = {
  printemps: [['#c3dcc0', '#a9d09c', '#8cc07c'], ['#2f5f56', '#2a5840', '#1f4630'], ['#1b2f48', '#16283a', '#0f1e2a']],
  ete: [['#cadbb0', '#b4cc84', '#94b45c'], ['#3c6650', '#35583a', '#26442a'], ['#1c3044', '#172a36', '#101f26']],
  automne: [['#ecd6ae', '#dfb888', '#cf9d68'], ['#6a5040', '#5e3c2a', '#45291e'], ['#2a2844', '#242036', '#181626']],
  hiver: [['#e6edf6', '#f2f6fb', '#ffffff'], ['#4a657e', '#405a75', '#344c66'], ['#2c3a66', '#263358', '#1c2748']],
}
const FEUILLAGES: Record<Saison, { f1: Paire; f2: Paire }> = {
  printemps: { f1: ['#f6b6cc', '#8e4c6e'], f2: ['#fbd3e0', '#a86488'] },
  ete: { f1: ['#6fa858', '#2f6a42'], f2: ['#8fc272', '#43855a'] },
  automne: { f1: ['#dd7a34', '#9a4824'], f2: ['#f0a848', '#bc6e30'] },
  hiver: { f1: ['#ffffff', '#8c9cc8'], f2: ['#eef3fb', '#98a6cc'] },
}
const PETALE = 'M0 -12Q11 -7 8 4Q5 12 0 12Q-5 12 -8 4Q-11 -7 0 -12Z'
const FEUILLE = 'M0 -18Q14 -8 8 8L2 14V20H-2V14L-8 8Q-14 -8 0 -18Z'

/** Un arbre sur sa colline : il fleurit, verdit, roussit et se couvre de neige ; le ciel suit la journée. */
export function colline(m: Moment, s: Saison) {
  const a = alea(83)
  const estNuit = m === 'nuit'
  const [clair, sombre, nuit] = HERBES[s]
  const herbe = (i: number): Paire => [clair[i] ?? '#fff', (estNuit ? nuit : sombre)[i] ?? '#000']
  const { f1, f2 } = FEUILLAGES[s]
  const boules = (n: number, d: number, r: number) =>
    Array.from({ length: n }, (_, i) => {
      const t = a() * 6.283
      const e = Math.sqrt(a()) * d

      return `<circle class="${i % 3 === 0 ? 'f2' : 'f1'}" cx="${Math.round(1160 + Math.cos(t) * e * 1.25)}" cy="${Math.round(430 + Math.sin(t) * e * 0.8)}" r="${Math.round(r * (0.6 + a() * 0.7))}"/>`
    }).join('')
  const ARBRE =
    'M1136 762C1152 690 1146 620 1140 560C1110 520 1070 490 1030 474C1080 480 1120 502 1146 530C1146 480 1130 420 1110 366C1140 410 1158 460 1164 510C1180 460 1206 420 1250 384C1216 430 1192 480 1186 540C1220 500 1260 476 1306 462C1258 490 1206 536 1188 590C1182 650 1184 710 1204 766Z' +
    (s === 'hiver' ? 'M1090 500C1060 470 1046 440 1040 408C1060 444 1080 470 1112 496ZM1126 420C1120 384 1126 350 1142 322C1138 356 1138 386 1142 430ZM1204 452C1230 440 1262 436 1290 410C1268 450 1236 462 1196 478ZM1222 412C1222 384 1230 356 1246 334C1240 364 1240 384 1234 404Z' : '')
  const feuillage = s === 'hiver' ? '' : boules(40, 150, 42)
  const tombe =
    s === 'hiver'
      ? `<g class="f2"><g class="t1" opacity="0.75">${grains(35, 34, 2.6, 240, 1, 'class="ne"')}</g><g class="t2" opacity="0.8">${grains(81, 20, 4, 240, 1, 'class="ne"')}</g></g>`
      : s === 'ete'
        ? `<g class="po"><g class="t3" opacity="0.6">${grains(57, 26, 2.4, 180, -1, 'class="po"')}</g></g>`
        : `<g class="z"><g class="t1" opacity="0.85">${chute(s === 'automne' ? 45 : 27, 16, s === 'automne' ? FEUILLE : PETALE, 240, ['f1', 'f2'])}</g></g>`
  const fenetre = m === 'jour' ? '' : `<circle class="l" cx="500" cy="700" r="130" style="fill:url(#fe)"/>`
  const style =
    teintes({ ...couleursDuCiel(m), h0: herbe(0), h1: herbe(1), h2: herbe(2), f1, f2, ne: f2, tr: ['#947260', estNuit ? '#141628' : '#2c1e20'], mu: ['#f4e6d4', estNuit ? '#2e3050' : '#7a6058'], a9: ['#ffffff', '#c8c4d4'], to: s === 'hiver' ? ['#ffffff', estNuit ? '#5a6a9c' : '#8ca0bc'] : ['#c8694a', estNuit ? '#3c2440' : '#7a3830'], vi: m === 'jour' ? ['#9fc0d0', '#2c4c5c'] : ['#ffd890', '#ffc868'], po: m === 'nuit' ? ['#fff8c0', '#e8ff8a'] : ['#fffbe0', '#ffeab0'], oi: ['#6a6a7c', '#141428'] }) +
    cielEnPlus(m) +
    '@keyframes ve{from{transform:rotate(-.8deg)}to{transform:rotate(1.3deg)}}.ve{transform-origin:1160px 760px;animation:ve 10s ease-in-out infinite alternate}' +
    `@keyframes to{to{transform:translate(240px,1000px)}}.t1{animation:to 50s linear infinite}.t2{animation:to 36s linear infinite}@keyframes mo{to{transform:translate(180px,-1000px)}}.t3{animation:mo 88s linear infinite}` +
    '@keyframes ba{from{transform:translate(-40px,0px)}to{transform:translate(44px,0px)}}.z{animation:ba 8s ease-in-out infinite alternate}' +
    '@keyframes fu{0%{transform:translate(0px,8px) scale(.4);opacity:0}25%{opacity:.5}100%{transform:translate(150px,-170px) scale(3);opacity:0}}.fu{transform-origin:536px 622px;animation:fu 18s linear infinite}' +
    '@keyframes vo{from{transform:translate(-300px,80px)}to{transform:translate(1900px,-120px)}}.vo{animation:vo 75s linear -28s infinite}'
  const oiseaux = m === 'nuit' ? '' : '<g class="vo oi"><path d="M0 300Q-14 284 -34 288Q-16 290 0 308Q16 290 34 288Q14 284 0 300ZM80 340Q68 328 52 331Q67 333 80 346Q93 333 108 331Q92 328 80 340ZM-70 352Q-80 342 -94 344Q-82 346 -70 358Q-58 346 -46 344Q-60 342 -70 352Z"/></g>'

  return svg(
    style,
    degrade('c', [0, 'a0'], [0.45, 'a1'], [0.8, 'a2']) + halo('h', 'class="ha"', estNuit ? 0.5 : 0.75) + halo('fe', 'stop-color="#ffb04a"', 0.5) + halo('fm', 'class="a9"', 0.9),
    ciel(m) + oiseaux +
      `<path class="h0" d="${relief(18, 740, 170, 300, true)}"/><path class="h1" d="${relief(36, 830, 150, 390, true)}"/>` +
      `${[0, 1, 2].map(i => `<circle class="fu" style="animation-delay:-${i * 6}s" cx="536" cy="622" r="20" fill="url(#fm)"/>`).join('')}${fenetre}<path class="to" d="M526 626H546V666H526Z"/><path class="mu" d="M440 688H560V756H440Z"/><path class="to" d="M426 692L462 640H540L574 692Z"/><path class="vi" d="M458 706H484V732H458ZM512 706H538V732H512Z"/>` +
      '<path class="h1" d="M360 790Q480 730 640 752T900 800V900H360Z"/>' +
      '<path class="h2" d="M0 900C260 850 480 880 720 830S1060 730 1200 740S1480 800 1600 780V1000H0Z"/>' +
      `<g class="ve">${s === 'hiver' ? `<path class="f2" transform="translate(-2 -8)" d="${ARBRE}"/>` : ''}<path class="tr" d="${ARBRE}"/>${feuillage}</g>` +
      (s === 'hiver' ? '' : `<path class="h2" d="${[1080, 1110, 1230, 1262, 700, 760, 240, 300].map((x, i) => `M${x} ${x > 1000 ? 768 : 872}q-4 -24 -12 -36q12 10 16 24q0 -24 8 -40q0 24 ${4 + (i % 3)} 52Z`).join('')}"/>`) +
      tombe,
  )
}

function couleursDuCiel(m: Moment) {
  const { a0, a1, a2, so, ha, nu } = CIELS[m]

  return { a0, a1, a2, so, ha, nu }
}

/** Les toits d'une vieille ville : les fenêtres s'allument le soir, le chat sort la nuit, et l'horloge est à l'heure. */
export function toits(m: Moment) {
  const a = alea(29)
  const estAllume = m === 'soir' || m === 'nuit'
  let lit: string[] = []
  let eteint: string[] = []
  const fenetre = (x: number, y: number, l: number, h: number, part: number) => (a() < part ? lit : eteint).push(`M${x + l / 2} ${y}v${h}`)
  const part = { matin: 0.22, jour: 0, soir: 0.5, nuit: 0.26 }[m]
  // Une maison : le mur, le toit en pente cassée, une lucarne ou deux, des cheminées.
  const maison = (x: number, y: number, l: number, p: number, cle: string) => {
    lit = []
    eteint = []
    for (let fy = y + 34; fy < 960; fy += 74) for (let fx = x + 26; fx < x + l - 40; fx += 58) fenetre(fx, fy, 24, 40, part)
    const lucarnes = l > 200 ? [0.27, 0.66] : [0.45]
    const pots = Array.from({ length: l > 200 ? 4 : 2 }, (_, i) => `M${Math.round(x + l * 0.72 + i * 15)} ${y - p - 52}h9v-16h-9z`).join('')
    for (const k of lucarnes) fenetre(Math.round(x + l * k), y - Math.round(p * 0.58), 26, 32, part)

    return (
      `<path class="m${cle}" d="M${x} ${y}H${x + l}V1000H${x}Z"/><path class="c" d="M${Math.round(x + l * 0.7)} ${y - p + 14}v-66h${l > 200 ? 66 : 36}v66z${pots}"/><path class="t${cle}" d="M${x - 10} ${y}L${x + 16} ${y - Math.round(p * 0.8)}L${x + 46} ${y - p}H${x + l - 46}L${x + l - 16} ${y - Math.round(p * 0.8)}L${x + l + 10} ${y}Z"/>` +
      `<path class="z" d="${Array.from({ length: Math.floor(l / 34) }, (_, i) => `M${x + 20 + i * 34} ${y - 4}l10 ${4 - Math.round(p * 0.78)}`).join('')}" stroke-width="2" opacity="0.25"/>` +
      lucarnes.map(k => `<path class="m${cle}" d="M${Math.round(x + l * k) - 7} ${y - Math.round(p * 0.58) - 6}h40v48h-40z"/><path class="t${cle}" d="M${Math.round(x + l * k) - 13} ${y - Math.round(p * 0.58) - 4}q26 -28 52 0z"/>`).join('') +
      `<path class="we" d="${eteint.join('')}" stroke-width="24"/><path class="wi${estAllume ? ' l' : ''}" d="${lit.join('')}" stroke-width="24"/>`
    )
  }
  const fumee = (x: number, y: number, r: number) => [0, 1, 2].map(i => `<circle class="fu" style="animation-delay:-${r + i * 7}s" cx="${x}" cy="${y}" r="24" fill="url(#fm)"/>`).join('')
  const aiguille = { matin: [240, 0], jour: [30, 0], soir: [210, 180], nuit: [330, 0] }[m]
  const vie =
    m === 'nuit' || m === 'soir'
      ? '<g class="ch"><path class="n" d="M0 0C-4 -22 12 -32 30 -30H50C58 -46 66 -46 70 -40L78 -46L80 -36C86 -28 80 -18 70 -18L66 0H58L56 -12H24L16 0H8L10 -10Z"/><path class="n qe" d="M6 -14C-14 -18 -16 -40 -6 -52C-10 -34 -2 -26 12 -24Z"/></g>'
      : '<g class="bl"><path d="M0 0C-54 -30 -58 -112 0 -116S54 -30 0 0Z" class="b1"/><path d="M0 0C-20 -34 -22 -112 0 -116S20 -34 0 0Z" class="b2"/><path d="M-14 -4L-9 18M14 -4L9 18" class="z" stroke-width="2"/><path class="n" d="M-11 18H11L8 34H-8Z"/></g>'
  const linge = ['#e8857a', '#f4f0e8', '#7aa8c8', '#f0c878', '#f4f0e8'].map((c, i) => `<path class="li" style="animation-delay:-${i * 0.8}s" d="M${552 + i * 44} ${Math.round(704 + Math.sin(((i + 0.5) / 5) * 3.14) * 14)}h30l2 ${38 + (i % 2) * 14}h-34z" fill="${c}"/>`).join('')
  const style =
    teintes({
      ...couleursDuCiel(m),
      m0: ['#dcd4d4', { matin: '#4a3e58', jour: '#2c5060', soir: '#4c2c48', nuit: '#141c3c' }[m]],
      t0: ['#aab4c4', { matin: '#3a3450', jour: '#234458', soir: '#3a2240', nuit: '#101834' }[m]],
      m1: ['#efe6da', { matin: '#3a3048', jour: '#22404c', soir: '#3a2038', nuit: '#0f152e' }[m]],
      t1: ['#8c9ab0', { matin: '#2a263c', jour: '#183444', soir: '#281a30', nuit: '#0a1026' }[m]],
      c: ['#c48a70', { matin: '#54343c', jour: '#3c4048', soir: '#4c2630', nuit: '#1a1a34' }[m]],
      wi: estAllume || m === 'matin' ? ['#ffd48a', '#be8142'] : ['#9ab0bc', '#16303c'],
      ve: ['#9aa8b8', { matin: '#221e34', jour: '#122c38', soir: '#1e1428', nuit: '#080c1e' }[m]],
      we: ['#9aa8b8', { matin: '#221e34', jour: '#122c38', soir: '#1e1428', nuit: '#080c1e' }[m]],
      a9: ['#ffffff', '#c8c4d4'],
      n: ['#4a4656', '#05060f'],
      b1: ['#e87a5c', '#a8483c'],
      b2: ['#ffe0a0', '#d89a54'],
      cd: ['#fffaf0', estAllume ? '#ffe0a0' : '#c8c4c0'],
    }) +
    `.z{stroke:#3a3448;fill:none}${SOMBRE}{.li{opacity:.5}}${cielEnPlus(m)}` +
    '@keyframes fu{0%{transform:translate(0px,10px) scale(.4);opacity:0}25%{opacity:.45}100%{transform:translate(190px,-200px) scale(3.6);opacity:0}}.fu{transform-box:fill-box;transform-origin:center;animation:fu 21s linear infinite}' +
    '@keyframes li{from{transform:skewX(-7deg)}to{transform:skewX(9deg)}}.li{transform-box:fill-box;transform-origin:50% 0%;animation:li 5s ease-in-out infinite alternate}' +
    (m === 'nuit' || m === 'soir'
      ? '@keyframes ch{0%{transform:translate(1092px,566px)}33.333%{transform:translate(1180px,566px)}66.667%{transform:translate(1180px,566px)}100%{transform:translate(1276px,566px)}}.ch{animation:ch 46s ease-in-out infinite alternate}@keyframes qe{from{transform:rotate(-10deg)}to{transform:rotate(16deg)}}.qe{transform-origin:10px -14px;animation:qe 4s ease-in-out infinite alternate}'
      : '@keyframes bl{0%{transform:translate(980px,420px)}50%{transform:translate(860px,330px) rotate(3deg)}100%{transform:translate(760px,390px)}}.bl{animation:bl 90s ease-in-out infinite alternate}')

  return svg(
    style,
    degrade('c', [0, 'a0'], [0.42, 'a1'], [0.72, 'a2']) + halo('h', 'class="ha"', m === 'nuit' ? 0.5 : 0.75) + halo('fe', 'stop-color="#ffb04a"', estAllume ? 0.3 : 0) + halo('fm', 'class="a9"', 0.9),
    ciel(m) + (m === 'nuit' || m === 'soir' ? '' : vie) +
      `<path class="m0" d="M250 1000V420L290 300L330 420V1000Z"/><path class="t0" d="M240 424L290 250L340 424Z"/><circle class="cd" cx="290" cy="470" r="27"/><path d="M290 470V448" transform="rotate(${aiguille[1]} 290 470)" class="z" stroke-width="4"/><path d="M290 470V455" transform="rotate(${aiguille[0]} 290 470)" class="z" stroke-width="5"/><path class="ve" d="M276 540Q290 516 304 540V580H276Z"/>` +
      maison(-60, 660, 250, 120, '0') + maison(380, 690, 210, 110, '0') + maison(600, 740, 250, 110, '0') + maison(860, 690, 220, 130, '0') + maison(1400, 650, 260, 130, '0') +
      `${fumee(560, 528, 0)}${fumee(1020, 508, 11)}` +
      maison(140, 800, 270, 130, '1') + maison(1060, 700, 290, 134, '1') +
      maison(440, 880, 300, 110, '1') + maison(780, 900, 260, 110, '1') + maison(1370, 860, 300, 140, '1') +
      `<path class="z" d="M420 690Q640 746 860 690" stroke-width="2.5" opacity="0.6"/>${linge}${fumee(366, 606, 4)}${estAllume ? '<circle class="l" cx="1200" cy="800" r="260" style="fill:url(#fe)"/><circle class="l" cx="300" cy="860" r="240" style="fill:url(#fe)"/>' : ''}` +
      (m === 'nuit' || m === 'soir' ? vie : ''),
  )
}
