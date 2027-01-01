// Les lieux : des endroits où l'on s'installe. Chacun a son petit événement, qui revient sans se presser :
// une page qui tourne, une goutte qui hésite puis file, un tableau qui se peint.
import { grains, halo, svg } from './decors'
import { alea, chute, degrade, fond, relief, SCINTILLE, SOMBRE } from './paysages'

/** La bibliothèque quand tout le monde est parti : une lampe, un chat, et un livre qui se lit tout seul. */
export function bibliotheque() {
  const a = alea(47)
  const TEINTES = ['#5a2c2a', '#2c3d4a', '#4a3a22', '#2f4436', '#46304e', '#6a4a2c']
  const piles: string[] = TEINTES.map(() => '')
  const dorures: string[] = []
  const etageres: string[] = []

  for (const [x0, x1] of [[0, 452], [1148, 1600]] as const) {
    for (let y = 150; y <= 810; y += 132) {
      etageres.push(`M${x0} ${y}H${x1}V${y + 12}H${x0}Z`)
      let x = x0 + 8

      while (x < x1 - 30) {
        const l = Math.round(13 + a() * 20)
        const h = Math.round(74 + a() * 38)

        if (a() < 0.1) {
          x += l + 14
          continue
        }
        const i = Math.floor(a() * TEINTES.length)
        piles[i] += `M${x} ${y}v${-h}h${l}v${h}z`

        if (a() < 0.34) dorures.push(`M${x + 3} ${y - h + 14}h${l - 6}M${x + 3} ${y - 16}h${l - 6}`)
        x += l + 2
      }
    }
  }
  const style =
    SCINTILLE +
    '@keyframes la{0%{opacity:.74}45%{opacity:.95}70%{opacity:.82}100%{opacity:1}}.l{animation:la 11s ease-in-out infinite alternate}' +
    '@keyframes po{to{transform:translate(-70px,1000px)}}.p{animation:po 120s linear infinite}.q{animation:po 83s linear -30s infinite}' +
    '@keyframes va{from{transform:translate(-14px,0px)}to{transform:translate(18px,0px)}}.v{animation:va 15s ease-in-out infinite alternate}' +
    '@keyframes qu{0%{transform:rotate(-7deg)}30%{transform:rotate(9deg)}45%{transform:rotate(4deg)}70%{transform:rotate(13deg)}100%{transform:rotate(-7deg)}}.qu{transform-origin:322px 770px;animation:qu 9s ease-in-out infinite}' +
    '@keyframes ch{from{transform:scale(1,1)}to{transform:scale(1.012,1.035)}}.ch{transform-origin:270px 810px;animation:ch 4s ease-in-out infinite alternate}' +
    '@keyframes pa{0%{transform:scale(1,1) skewY(0deg)}68%{transform:scale(1,1) skewY(0deg)}80%{transform:scale(.04,1) skewY(-14deg)}92%{transform:scale(-1,1) skewY(0deg)}100%{transform:scale(-1,1) skewY(0deg)}}.pa{transform-origin:1010px 900px;animation:pa 16s ease-in-out infinite}'
  const defs =
    degrade('c', [0, '#120b0e'], [0.6, '#1e1210'], [1, '#150c0a']) + degrade('n', [0, '#0b1530'], [1, '#2a3560']) +
    halo('ha', 'stop-color="#ffb55a"', 0.5) + halo('lu', 'stop-color="#cfdcff"', 0.5) +
    '<linearGradient id="ra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb4f0" stop-opacity="0.2"/><stop offset="1" stop-color="#9fb4f0" stop-opacity="0"/></linearGradient>' +
    '<clipPath id="k"><path d="M620 640V300A180 180 0 0 1 980 300V640Z"/></clipPath>'

  return svg(
    style,
    defs,
    fond('c') +
      '<path d="M596 664V300A204 204 0 0 1 1004 300V664Z" fill="#2b1a14"/><g clip-path="url(#k)"><path d="M620 100H980V640H620Z" fill="url(#n)"/>' +
      `<g fill="#fff"><g class="s1" opacity="0.7"><circle cx="668" cy="236" r="2"/><circle cx="720" cy="360" r="1.6"/><circle cx="846" cy="196" r="1.8"/><circle cx="946" cy="420" r="2"/><circle cx="770" cy="470" r="1.5"/></g><g class="s2" opacity="0.6"><circle cx="700" cy="170" r="1.6"/><circle cx="648" cy="430" r="1.8"/><circle cx="804" cy="300" r="1.5"/><circle cx="930" cy="500" r="1.6"/></g></g>` +
      '<circle cx="880" cy="270" r="130" fill="url(#lu)"/><circle cx="880" cy="270" r="40" fill="#a3acca"/><circle cx="893" cy="260" r="36" fill="#223059" opacity="0.5"/><path d="M600 640V560Q660 520 720 556T850 540T1000 570V640Z" fill="#0a1024"/></g>' +
      '<path d="M794 120H806V640H794ZM620 296H980V306H620ZM620 470H980V480H620Z" fill="#2b1a14"/><path d="M576 660H1024V684H576Z" fill="#3a241a"/>' +
      '<path class="v" d="M640 320H960L1100 1000H420Z" fill="url(#ra)"/>' +
      `<g fill="#1a0f0d"><path d="M0 0H452V1000H0ZM1148 0H1600V1000H1148Z"/></g>${piles.map((d, i) => `<path d="${d}" fill="${TEINTES[i]}"/>`).join('')}<path d="${dorures.join('')}" stroke="#d8a860" stroke-width="2" opacity="0.5"/><path d="${etageres.join('')}M440 0H464V1000H440ZM1136 0H1160V1000H1136Z" fill="#3a2318"/>` +
      '<path d="M1408 60L1300 900M1470 60L1376 900M1396 170H1456M1380 290H1442M1366 410H1428M1350 530H1414M1334 650H1400M1318 770H1386" stroke="#6b4428" stroke-width="10" stroke-linecap="round"/>' +
      '<g class="ch"><path d="M176 810C168 768 204 742 250 748C300 752 336 772 330 810Z" fill="#0c0809"/><path d="M214 766C196 752 180 752 166 764L160 744L176 750Q188 744 200 750L214 740L216 764Q212 792 184 792Q160 790 160 768Z" fill="#0c0809"/></g><path class="qu" d="M318 798C346 800 352 826 340 858C334 872 342 880 350 874" stroke="#0c0809" stroke-width="13" stroke-linecap="round" fill="none"/>' +
      '<circle class="l" cx="1236" cy="806" r="420" fill="url(#ha)"/>' +
      '<path d="M0 930H1600V1000H0Z" fill="#3b2217"/><path d="M0 930H1600V938H0Z" fill="#7a4c2c"/>' +
      '<path d="M1230 930V800H1242V930ZM1190 930Q1236 912 1282 930Z" fill="#b08a44"/><path d="M1146 806Q1152 752 1200 750H1272Q1320 752 1326 806Z" fill="#1f7a58"/><path d="M1146 806Q1152 752 1200 750H1214Q1180 764 1172 806Z" fill="#7fe0b4" opacity="0.5"/><path d="M1152 806H1320L1312 814H1160Z" fill="#ffe6a8"/>' +
      '<path d="M916 926Q962 896 1010 912Q1058 896 1104 926L1096 934H924Z" fill="#6a3428"/><path d="M924 920Q966 892 1010 908V924Q966 908 924 928ZM1096 920Q1054 892 1010 908V924Q1054 908 1096 928Z" fill="#f0e0bc"/><path class="pa" d="M1010 908Q1050 880 1092 908V918Q1050 896 1010 924Z" fill="#fff3d4"/>' +
      '<path d="M380 930V900H470V930ZM390 900V876H462V900ZM376 876V856H456V876Z" fill="#4a2f52"/><path d="M380 906H470M390 882H462M376 862H456" stroke="#d8a860" stroke-width="2" opacity="0.6"/>' +
      `<g fill="#ffd89a"><g class="p" opacity="0.5">${grains(25, 30, 1.9, -70, 1, 'stroke="#ffd89a"')}</g><g class="q" opacity="0.4">${grains(73, 16, 2.6, -70, 1, 'stroke="#ffd89a"')}</g></g>`,
  )
}

/** Derrière la vitre, la pluie ; dedans, le feu. Les gouttes hésitent, puis filent d'un coup. */
export function cabane() {
  const a = alea(19)
  const sapin = (x: number, h: number) => `M${x} ${800 - h}L${Math.round(x + h * 0.24)} ${800 - Math.round(h * 0.3)}H${Math.round(x + h * 0.13)}L${Math.round(x + h * 0.32)} 830H${Math.round(x - h * 0.32)}L${Math.round(x - h * 0.13)} ${800 - Math.round(h * 0.3)}H${Math.round(x - h * 0.24)}Z`
  const perles = Array.from({ length: 66 }, () => {
    const r = (2 + a() * 5).toFixed(1)

    return `<ellipse cx="${Math.round(250 + a() * 1100)}" cy="${Math.round(90 + a() * 720)}" rx="${r}" ry="${(Number(r) * 1.2).toFixed(1)}"/>`
  }).join('')
  const coureuse = (x: number, y: number, i: number, r: number) =>
    `<g class="d${i % 3}" style="animation-delay:-${r}s" opacity="0.8"><path d="M${x - 2} ${y - 130}Q${x + 3} ${y - 70} ${x} ${y}" stroke="url(#tr)" stroke-width="6" fill="none"/><path d="M${x} ${y - 14}C${x + 10} ${y} ${x + 9} ${y + 14} ${x} ${y + 14}S${x - 10} ${y} ${x} ${y - 14}Z" fill="#d6ecf4" opacity="0.75"/><circle cx="${x - 2}" cy="${y + 5}" r="2.5" fill="#fff"/></g>`
  const file = (i: number, duree: number, pas: readonly (readonly [number, number])[]) => `@keyframes d${i}{${pas.map(([p, y]) => `${p}%{transform:translate(0px,${y}px)}`).join('')}}.d${i}{animation:d${i} ${duree}s ease-in infinite}`
  const fines = Array.from({ length: 70 }, () => {
    const x = Math.round(200 + a() * 1260)
    const y = Math.round(a() * 1000)

    return `M${x} ${y}l-5 46M${x + 90} ${y - 1000}l-5 46`
  }).join('')
  const vapeur = (i: number) => `<path class="va" style="animation-delay:-${i * 3}s" d="M${1092 + i * 9} 790C${1076 + i * 9} 760 ${1110 + i * 9} 742 ${1094 + i * 9} 706" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none" opacity="0"/>`
  const style =
    file(0, 15, [[0, -120], [20, 40], [40, 56], [50, 330], [70, 350], [90, 1000], [100, 1000]]) +
    file(1, 25, [[0, -140], [30, -60], [40, 190], [60, 214], [70, 500], [80, 520], [90, 1000], [100, 1000]]) +
    file(2, 30, [[0, -100], [20, 120], [50, 150], [60, 420], [80, 444], [90, 1000], [100, 1000]]) +
    '@keyframes pl{to{transform:translate(-90px,1000px)}}.pl{animation:pl 3s linear infinite}' +
    '@keyframes fe{0%{opacity:.5}25%{opacity:.82}50%{opacity:.62}75%{opacity:.95}100%{opacity:.58}}.f1{animation:fe 5s ease-in-out infinite}.f2{animation:fe 8s ease-in-out -2s infinite}' +
    '@keyframes va{0%{transform:translate(0px,20px);opacity:0}35%{opacity:.3}100%{transform:translate(12px,-46px);opacity:0}}.va{animation:va 9s ease-in-out infinite}' +
    '@keyframes ar{from{transform:skewX(-1.5deg)}to{transform:skewX(2deg)}}.ar{transform-origin:800px 830px;animation:ar 8s ease-in-out infinite alternate}' +
    '@keyframes br{from{transform:translate(-80px,0px)}to{transform:translate(90px,0px)}}.br{animation:br 44s ease-in-out infinite alternate}'
  const defs =
    degrade('c', [0, '#2a3a44'], [0.55, '#33474c'], [1, '#1a2a2b']) + degrade('bo', [0, '#24150f'], [1, '#1a0f0b']) +
    '<linearGradient id="tr" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop offset="0" stop-color="#d6ecf4" stop-opacity="0"/><stop offset="1" stop-color="#d6ecf4" stop-opacity="0.4"/></linearGradient>' +
    halo('fe', 'stop-color="#ff8a3a"', 0.6) + halo('fo', 'stop-color="#ffb25a"', 0.34) + halo('bu', 'stop-color="#8fa9ac"', 0.34) +
    '<clipPath id="k"><path d="M190 70H1410V830H190Z"/></clipPath>'
  const planches = [0, 1, 2, 3, 4, 5, 6, 7].map(i => `M0 ${i * 128 + 62}H190M1410 ${i * 128 + 62}H1600`).join('')

  return svg(
    style,
    defs,
    `<g clip-path="url(#k)">${fond('c')}<path d="${relief(77, 640, 240, 170)}" fill="#2c4247"/>` +
      `<g class="ar"><path d="${[230, 380, 520, 690, 900, 1040, 1180, 1330].map((x, i) => sapin(x, 300 + ((i * 97) % 190))).join('')}" fill="#1b2f32"/></g><ellipse class="br" cx="800" cy="720" rx="800" ry="150" fill="url(#bu)"/>` +
      `<path d="${[170, 300, 1110, 1260, 1420].map((x, i) => sapin(x, 470 + ((i * 61) % 120))).join('')}" fill="#101f21"/>` +
      `<path class="pl" d="${fines}" stroke="#cfe3e8" stroke-width="1.6" opacity="0.3" fill="none"/>` +
      `<g fill="#d6ecf4" opacity="0.34">${perles}</g>` +
      [[300, 120, 3], [395, 260, 11], [505, 80, 19], [610, 200, 7], [735, 60, 25], [860, 240, 14], [965, 110, 1], [1080, 190, 21], [1190, 70, 9], [1320, 220, 16]].map(([x = 0, y = 0, r = 0], i) => coureuse(x, y, i, r)).join('') +
      '</g>' +
      `<path d="M0 0H1600V1000H0ZM190 70V830H1410V70Z" fill="url(#bo)" fill-rule="evenodd"/><path d="${planches}" stroke="#0c0706" stroke-width="5" opacity="0.8"/>` +
      '<path d="M170 50H1430V850H170ZM194 74V826H1406V74Z" fill="#4a2e1e" fill-rule="evenodd"/><path d="M590 74H608V826H590ZM992 74H1010V826H992ZM194 410H1406V426H194Z" fill="#3c2518"/><path d="M170 50H1430V56H170Z" fill="#7a5034"/>' +
      '<path d="M120 20C210 120 232 300 196 470C184 560 160 640 150 860H60V20ZM1480 20C1390 120 1368 300 1404 470C1416 560 1440 640 1450 860H1540V20Z" fill="#5c2320"/><path d="M150 40C200 200 196 400 150 600M100 40C130 260 130 480 104 840M1450 40C1400 200 1404 400 1450 600M1500 40C1470 260 1470 480 1496 840" stroke="#2e0f10" stroke-width="7" fill="none" opacity="0.7"/>' +
      '<path d="M130 838H1470V872H130Z" fill="#5d3b26"/><path d="M130 838H1470V846H130Z" fill="#9a6a44"/>' +
      '<circle class="f1" cx="1560" cy="1000" r="640" fill="url(#fe)"/><circle class="f2" cx="40" cy="1010" r="520" fill="url(#fo)"/>' +
      `${[0, 1, 2].map(vapeur).join('')}<path d="M1060 786H1142L1136 840H1066Z" fill="#b8553c"/><path d="M1142 798Q1172 796 1166 816Q1160 830 1138 828" stroke="#b8553c" stroke-width="8" fill="none"/><path d="M1060 786H1142V794H1060Z" fill="#f0c8a0"/>` +
      '<path d="M352 840L344 792H410L402 840Z" fill="#8a5a3a"/><path d="M376 796C340 770 320 772 306 790C336 744 364 750 376 780C372 736 386 716 410 706C392 736 390 760 384 784C398 756 424 752 446 772C420 766 398 776 384 798Z" fill="#3f7a52"/>',
  )
}

/** La rue d'en bas : des files de phares, des enseignes qui respirent, et une baleine de lumière entre les tours. */
export function neon() {
  const a = alea(31)
  const fenetres: string[] = ['', '', '']
  const tour = (x: number, l: number, h: number, pas: number) => {
    for (let y = 1000 - h + 22; y < 880; y += 30) {
      for (let cx = x + 10; cx < x + l - 14; cx += pas) if (a() < 0.17) fenetres[Math.floor(a() * 3)] += `M${cx} ${y}h${pas - 9}v9h${9 - pas}z`
    }

    return `M${x} 1000V${1000 - h}H${x + l}V1000Z`
  }
  const loin = [[300, 90, 560], [420, 120, 690], [560, 80, 500], [660, 110, 590], [800, 90, 460], [900, 120, 640], [1040, 90, 540], [1150, 110, 720]].map(([x = 0, l = 0, h = 0]) => tour(x, l, h, 24)).join('')
  const pres = [[-20, 190, 880], [170, 130, 740], [1290, 150, 800], [1440, 180, 930]].map(([x = 0, l = 0, h = 0]) => tour(x, l, h, 30)).join('')
  // Des signes inventés : aucune écriture, mais on croit lire.
  const signe = (x: number, y: number, t: number) =>
    [`M0 0H30M15 0V34M2 34H28M4 16H26`, `M2 2V32H28V2M2 16H28M15 16V32`, `M0 6H30M8 6L4 34M22 6L26 34M10 20H20`, `M4 0V34M4 8H28V26H4M16 8V26`, `M0 0H30V12H0ZM15 12V34M4 24H26`][Math.floor(a() * 5)]!.replace(/([MLHV])(-?\d+)(?: (-?\d+))?/g, (_, c: string, u: string, v?: string) => (c === 'V' ? `V${Math.round(y + Number(u) * t)}` : c === 'H' ? `H${Math.round(x + Number(u) * t)}` : `${c}${Math.round(x + Number(u) * t)} ${Math.round(y + Number(v) * t)}`))
  const enseigne = (x: number, y: number, n: number, t: number, c: string, g: string, cle: string) => {
    const l = Math.round(30 * t)
    const h = Math.round(n * 48 * t)

    return `<g class="${cle}"><ellipse cx="${x + l / 2}" cy="${y + h / 2}" rx="${l * 3.4}" ry="${Math.round(h * 0.95)}" fill="url(#${g})"/><rect x="${x - 12}" y="${y - 14}" width="${l + 24}" height="${h + 14}" rx="8" fill="#0a0714" stroke="${c}" stroke-width="4"/><path d="${Array.from({ length: n }, (_, i) => signe(x, y + i * 48 * t, t)).join('')}" stroke="${c}" stroke-width="${(4.5 * t).toFixed(1)}" fill="none" stroke-linecap="round"/></g>`
  }
  const file = (y: number, n: number, sens: 1 | -1, t: number, cle: string) =>
    `<g class="${cle}"><g id="q${cle}">${Array.from({ length: n }, (_, i) => {
      const x = Math.round(((i + 0.1 * ((i * 7) % 5)) * 2000) / n)

      return `<path d="M${x} ${y}h${46 * t}l${8 * t} ${8 * t}v${7 * t}h${-62 * t}v${-7 * t}z" fill="#1a1430"/><ellipse cx="${x + (sens > 0 ? 56 : -6) * t}" cy="${y + 9 * t}" rx="${22 * t}" ry="${6 * t}" fill="#fff0c0"/><ellipse cx="${x + (sens > 0 ? -8 : 58) * t}" cy="${y + 9 * t}" rx="${13 * t}" ry="${4 * t}" fill="#ff3a5c"/>`
    }).join('')}</g><use href="#q${cle}" x="${-2000 * sens}"/></g>`
  const style =
    '@keyframes fi{to{transform:translate(2000px,0px)}}@keyframes fo{to{transform:translate(-2000px,0px)}}.a1{animation:fi 72s linear infinite}.a2{animation:fo 60s linear infinite}.a3{animation:fi 48s linear infinite}' +
    '@keyframes re{0%{opacity:.68}50%{opacity:1}100%{opacity:.76}}.r1{animation:re 8s ease-in-out infinite alternate}.r2{animation:re 11s ease-in-out -5s infinite alternate}.r3{animation:re 14s ease-in-out -2s infinite alternate}' +
    '@keyframes ba{0%{transform:translate(520px,40px) rotate(-3deg)}50%{transform:translate(0px,-30px) rotate(3deg)}100%{transform:translate(-560px,30px) rotate(-3deg)}}.ba{transform-origin:800px 330px;animation:ba 80s ease-in-out -34s infinite alternate}' +
    '@keyframes qu{from{transform:rotate(-9deg)}to{transform:rotate(11deg)}}.qu{transform-origin:990px 330px;animation:qu 5s ease-in-out infinite alternate}' +
    '@keyframes va{0%{transform:translate(0px,60px) scale(.6);opacity:0}35%{opacity:.5}100%{transform:translate(70px,-200px) scale(1.9);opacity:0}}.va{transform-box:fill-box;transform-origin:center;animation:va 17s linear infinite}.vb{transform-box:fill-box;transform-origin:center;animation:va 23s linear -9s infinite}' +
    '@keyframes fl{from{transform:scale(1,.94)}to{transform:scale(1,1.08)}}.fl{transform-origin:800px 880px;animation:fl 5s ease-in-out infinite alternate}'
  const defs =
    degrade('c', [0, '#080614'], [0.5, '#1a0f33'], [0.86, '#3a1450'], [1, '#170a26']) + degrade('so', [0, '#1b0f30'], [1, '#07050f']) +
    halo('hr', 'stop-color="#ff3d9a"', 0.5) + halo('hb', 'stop-color="#22d3ff"', 0.46) + halo('ho', 'stop-color="#ffb02e"', 0.42) + halo('hf', 'stop-color="#a04bff"', 0.34) + halo('bu', 'stop-color="#9a86c8"', 0.34)

  return svg(
    style,
    defs,
    fond('c') +
      `<ellipse cx="800" cy="760" rx="800" ry="360" fill="url(#hf)"/><path d="${loin}" fill="#170d2c"/>` +
      `<g class="ba"><g fill="#38d8ff" opacity="0.5"><path d="M560 330C580 262 680 236 790 252C880 264 940 300 1000 322C960 356 890 388 780 394C660 400 568 380 560 330Z" fill-opacity="0.24" stroke="#7fe8ff" stroke-width="3"/><path d="M574 350C640 380 760 376 850 350M600 364C660 384 740 384 800 374M700 372C720 430 760 440 792 428C770 410 760 392 764 372M640 262C700 300 820 320 960 322" fill="none" stroke="#7fe8ff" stroke-width="2.5"/><circle cx="618" cy="322" r="6" fill="#dff8ff"/><path class="qu" d="M990 322C1030 312 1056 280 1100 276C1086 300 1080 318 1082 330C1086 346 1096 362 1108 378C1064 372 1030 346 990 332Z" fill-opacity="0.3" stroke="#7fe8ff" stroke-width="3"/></g></g>` +
      file(560, 7, 1, 0.55, 'a1') + file(470, 6, -1, 0.75, 'a2') +
      `<path d="${pres}" fill="#0c0718"/><path d="${fenetres[0]}" fill="#ffc46a" opacity="0.55"/><path d="${fenetres[1]}" fill="#5fd8ff" opacity="0.45"/><path d="${fenetres[2]}" fill="#ff6ab8" opacity="0.45"/>` +
      enseigne(232, 330, 5, 1.25, '#ff4fa8', 'hr', 'r1') + enseigne(1330, 260, 6, 1.35, '#2ab0cf', 'hb', 'r2') + enseigne(470, 520, 3, 0.85, '#ffbe3c', 'ho', 'r3') + enseigne(1120, 560, 3, 0.8, '#ff4fa8', 'hr', 'r2') +
      '<g class="r3" fill="none" stroke-width="5"><circle cx="96" cy="560" r="56" stroke="#35dcff"/><path d="M68 566Q82 530 96 562T126 556" stroke="#ffbe3c"/></g>' +
      '<path d="M0 880H1600V1000H0Z" fill="url(#so)"/><g class="fl" opacity="0.5"><path d="M210 880H300L330 1000H170Z" fill="url(#hr)"/><ellipse cx="256" cy="930" rx="110" ry="70" fill="url(#hr)"/><ellipse cx="1352" cy="930" rx="130" ry="76" fill="url(#hb)"/><ellipse cx="486" cy="920" rx="90" ry="50" fill="url(#ho)"/><ellipse cx="1130" cy="920" rx="90" ry="50" fill="url(#hr)"/></g>' +
      `${file(690, 6, 1, 1.1, 'a3')}<ellipse class="va" cx="640" cy="870" rx="110" ry="60" fill="url(#bu)"/><ellipse class="vb" cx="1010" cy="890" rx="130" ry="66" fill="url(#bu)"/>`,
  )
}

/** Depuis la station : la Terre tourne dessous, et quelqu'un flotte au bout de son câble. */
export function station() {
  const a = alea(53)
  const T = [800, 1830] as const
  // Des taches posées en rond autour du centre de la Terre, pour qu'elle puisse tourner sans fin.
  const taches = (n: number, d0: number, d1: number, rx: number, ry: number) =>
    Array.from({ length: n }, (_, i) => `<ellipse transform="rotate(${Math.round((i * 360) / n + a() * 12)} ${T[0]} ${T[1]})" cx="${T[0]}" cy="${Math.round(T[1] - d0 - a() * (d1 - d0))}" rx="${Math.round(rx * (0.5 + a()))}" ry="${Math.round(ry * (0.5 + a()))}"/>`).join('')
  const panneau = (x: number, y: number) => `<path d="M${x} ${y}h150v62h-150z" fill="#1c3f7a"/><path d="M${x + 30} ${y}v62m30 -62v62m30 -62v62m30 -62v62M${x} ${y + 31}h150" stroke="#6f9ae0" stroke-width="2" fill="none"/>`
  const style =
    SCINTILLE +
    `@keyframes te{to{transform:rotate(-360deg)}}.te{transform-origin:${T[0]}px ${T[1]}px;animation:te 620s linear infinite}.nu{transform-origin:${T[0]}px ${T[1]}px;animation:te 440s linear infinite}` +
    '@keyframes st{from{transform:rotate(-4deg) translate(0px,-8px)}to{transform:rotate(3deg) translate(0px,12px)}}.st{transform-origin:1180px 270px;animation:st 38s ease-in-out infinite alternate}' +
    '@keyframes as{0%{transform:translate(0px,0px) rotate(-10deg)}50%{transform:translate(36px,-34px) rotate(16deg)}100%{transform:translate(0px,0px) rotate(-10deg)}}.as{transform-origin:520px 420px;animation:as 44s ease-in-out infinite}' +
    '@keyframes ba{0%{opacity:.12}40%{opacity:.12}50%{opacity:1}64%{opacity:.12}100%{opacity:.12}}.ba{animation:ba 5s ease-in-out infinite}.bb{animation:ba 5s ease-in-out -2.5s infinite}' +
    '@keyframes so{0%{opacity:.45;transform:scale(.9)}100%{opacity:.95;transform:scale(1.1)}}.so{transform-origin:236px 920px;animation:so 21s ease-in-out infinite alternate}' +
    '@keyframes ca{from{transform:translate(-260px,150px) scale(.7)}to{transform:translate(60px,-20px) scale(1)}}.ca{transform-origin:900px 560px;animation:ca 70s ease-in-out infinite alternate}'
  const defs =
    degrade('c', [0, '#03050c'], [1, '#0a1226']) +
    `<radialGradient id="te" gradientUnits="userSpaceOnUse" cx="${T[0]}" cy="${T[1]}" r="1180"><stop offset="0.8" stop-color="#0d3a6e"/><stop offset="0.875" stop-color="#1b65a6"/><stop offset="0.9" stop-color="#4f9ac4"/><stop offset="0.905" stop-color="#4a94d0" stop-opacity="0.6"/><stop offset="1" stop-color="#2f6fd0" stop-opacity="0"/></radialGradient>` +
    '<linearGradient id="nu" x1="0" x2="1"><stop offset="0" stop-color="#02040a" stop-opacity="0"/><stop offset="0.55" stop-color="#02040a" stop-opacity="0.3"/><stop offset="1" stop-color="#02040a" stop-opacity="0.82"/></linearGradient>' +
    degrade('me', [0, '#7b8296'], [0.5, '#697288'], [1, '#3f475a']) + halo('so', 'stop-color="#e8d4a0"', 0.6) +
    `<clipPath id="k"><circle cx="${T[0]}" cy="${T[1]}" r="1062"/></clipPath>`

  return svg(
    style,
    defs,
    fond('c') +
      `<g fill="#fff"><g class="s1" opacity="0.7">${grains(17, 44, 1.4, 0, 1, 'stroke="#fff"')}</g><g class="s2" opacity="0.6">${grains(91, 34, 1.8, 0, 1, 'stroke="#fff"')}</g></g>` +
      `<circle cx="${T[0]}" cy="${T[1]}" r="1180" fill="url(#te)"/><g clip-path="url(#k)"><g class="te"><g fill="#3f7a4e" opacity="0.7">${taches(17, 930, 1040, 130, 30)}</g><g fill="#b08a4e" opacity="0.5">${taches(11, 950, 1040, 80, 18)}</g></g><g class="nu" fill="#c4d4e4" opacity="0.4">${taches(34, 940, 1056, 130, 9)}</g><path d="M0 640H1600V1000H0Z" fill="url(#nu)"/></g>` +
      '<circle class="so" cx="236" cy="920" r="330" fill="url(#so)" opacity="0.7"/>' +
      '<g class="ca"><path d="M870 560L886 536H926L940 560L926 584H886Z" fill="url(#me)"/><path d="M886 536L878 524H862L870 560L862 596H878L886 584Z" fill="#59627a"/><circle cx="922" cy="560" r="8" fill="#22304e"/><path d="M892 524V500H908V524M892 596V620H908V596" stroke="#6f9ae0" stroke-width="3" fill="#1c3f7a"/></g>' +
      `<g class="st"><path d="M860 266H1500V276H860Z" fill="#717b93"/><path d="M880 266L900 276L920 266L940 276L960 266M1400 266L1420 276L1440 266L1460 276L1480 266" stroke="#c8d0e0" stroke-width="2" fill="none"/>${panneau(850, 190)}${panneau(850, 290)}${panneau(1366, 190)}${panneau(1366, 290)}` +
      '<rect x="1096" y="238" width="176" height="66" rx="18" fill="url(#me)"/><rect x="1150" y="150" width="62" height="96" rx="16" fill="url(#me)"/><rect x="1146" y="298" width="70" height="100" rx="16" fill="url(#me)"/><path d="M1060 250H1100V292H1060L1046 282V260ZM1272 250H1312V292H1272Z" fill="#8089a0"/><g fill="#ffd98a"><circle cx="1128" cy="262" r="7"/><circle cx="1156" cy="262" r="7"/><circle cx="1184" cy="262" r="7"/><circle cx="1181" cy="186" r="9"/><circle cx="1181" cy="340" r="9"/></g><path d="M1181 150V112M1168 112H1194" stroke="#c8d0e0" stroke-width="4"/>' +
      '<circle class="ba" cx="1181" cy="106" r="7" fill="#ff5a5a"/><circle class="bb" cx="1500" cy="271" r="6" fill="#5affa0"/></g>' +
      '<path d="M540 440C640 540 700 380 820 420S1000 420 1056 300" stroke="#c8d0e0" stroke-width="3" fill="none" opacity="0.5"/>' +
      '<g class="as"><path d="M486 404Q484 388 500 386H542Q556 388 556 404V452H486Z" fill="#7e8598"/><path d="M478 396H492V446H478Z" fill="#8089a0"/><path d="M490 404Q456 414 452 386L440 356L456 350L468 376Q476 388 496 388ZM552 404Q588 420 600 392L618 372L606 360L588 378Q572 392 548 390ZM490 450L478 500L470 526H494L514 462ZM526 452L548 496L556 524H580L568 490L552 448Z" fill="#8088a0"/><path d="M470 526H494V538H466ZM556 524H580L586 536H558Z" fill="#6a748c"/><circle cx="520" cy="356" r="36" fill="#828a9e"/><path d="M494 356Q494 334 520 334T546 356Q546 374 520 374T494 356Z" fill="#14213c"/><path d="M502 350Q506 340 518 340" stroke="#ffe0a0" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M506 410H536V430H506Z" fill="#59627a"/><path d="M512 416H520M524 416H530" stroke="#ff8a5a" stroke-width="4"/></g>',
  )
}

/** Des bornes allumées au fond d'une salle : tout bouge par crans, comme sur un vieil écran. */
export function bornes() {
  const P = 6
  const dessin = (lignes: readonly string[], x: number, y: number, p = P) =>
    lignes.map((l, j) => [...l.matchAll(/#+/g)].map(m => `M${x + (m.index ?? 0) * p} ${y + j * p}h${m[0].length * p}v${p}h${-m[0].length * p}z`).join('')).join('')
  const BETE = ['..#....#..', '...####...', '..######..', '.##.##.##.', '##########', '#.######.#', '#.#....#.#', '...#..#...']
  const COEUR = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...']
  const PIECE = ['.####.', '##..##', '#.##.#', '#.##.#', '##..##', '.####.']
  const NEF = ['...#...', '..###..', '..###..', '#######', '##.#.##']
  const borne = (x: number, t: number, c: string, d: string, ecran: string, g: string) =>
    `<g transform="translate(${x} ${Math.round(880 - 470 * t)}) scale(${t})"><ellipse cx="110" cy="170" rx="260" ry="240" fill="url(#${g})"/><path d="M0 40L24 0H196L220 40V470H0Z" fill="#17102c"/><path d="M0 40L24 0H34L12 42V470H0ZM220 40L196 0H186L208 42V470H220Z" fill="${c}"/><path d="M26 14H194V66H26Z" fill="${d}"/><path d="M40 30h22v6h-22zM72 30h38v6H72zM120 30h16v6h-16zM146 30h34v6h-34zM52 46h46v6H52zM110 46h50v6h-50z" fill="#fff" opacity="0.75"/>` +
    `<path d="M26 82H194V238H26Z" fill="#05030e"/><svg x="26" y="82" width="168" height="156" viewBox="0 0 168 156"><use href="#${ecran}"/></svg><path d="M26 238L8 290H212L194 238Z" fill="#2a1d4a"/><path d="M58 268V250" stroke="#c8c0e0" stroke-width="6"/><circle cx="58" cy="248" r="9" fill="${d}"/><circle cx="118" cy="262" r="8" fill="${c}"/><circle cx="144" cy="258" r="8" fill="${d}"/><circle cx="170" cy="262" r="8" fill="${c}"/><path d="M70 330H150V410H70Z" fill="#0d0820"/><path d="M84 350H100V356H84ZM120 350H136V356H120Z" fill="${d}"/></g>`
  const envahisseurs = `<g class="en"><path fill="#6dff8a" d="${[0, 1, 2].map(i => dessin(BETE, 8 + i * 42, 14, 3)).join('')}"/><path fill="#ffd84a" d="${[0, 1, 2].map(i => dessin(BETE, 8 + i * 42, 48, 3)).join('')}"/></g><g class="nf"><path fill="#5cd8ff" d="${dessin(NEF, 20, 132, 4)}"/></g><path class="ti" d="M84 120h4v12h-4z" fill="#fff"/>`
  const balle = '<path d="M80 6h4v8h-4zM80 26h4v8h-4zM80 46h4v8h-4zM80 66h4v8h-4zM80 86h4v8h-4zM80 106h4v8h-4zM80 126h4v8h-4zM80 146h4v8h-4z" fill="#6a5a9a"/><path class="ra" d="M10 30h6v36h-6z" fill="#ff6ac0"/><path class="rb" d="M152 30h6v36h-6z" fill="#5cd8ff"/><g class="bx"><path class="by" d="M20 10h8v8h-8z" fill="#fff"/></g>'
  const montagne = '<g class="mo"><path d="M0 156V110h20v-20h20v-20h20v20h20v30h30v-20h20v-30h20v30h18v46h20v-20h20v-20h20v20h20v30h30v-20h20v-30h20v30h18v46z" fill="#8a4bff"/><path d="M40 70h20v8H40zM130 70h20v8h-20zM208 110h20v8h-20zM298 70h20v8h-20z" fill="#d8b8ff"/></g><g class="nf"><path d="' + dessin(['#....', '###..', '#####', '###..', '#....'], 30, 40, 6) + '" fill="#ffb02e"/></g>'
  const flottant = (lignes: readonly string[], x: number, y: number, c: string, cle: string, r: number) => `<g class="${cle}" style="animation-delay:-${r}s"><path fill="${c}" d="${dessin(lignes, x, y)}"/></g>`
  const tapis = Array.from({ length: 26 }, (_, i) => {
    const x = (i * 173) % 1600
    const y = 900 + ((i * 37) % 90)
    const c = ['#ff4fa8', '#2fc4e4', '#ffd84a', '#8a5bff'][i % 4]

    return i % 3 === 0 ? `<path d="M${x} ${y}h24v6h-24z" fill="${c}"/>` : i % 3 === 1 ? `<path d="M${x} ${y}h6v12h12v6h-18z" fill="${c}"/>` : `<path d="M${x} ${y}h12v12h-12z" fill="${c}"/>`
  }).join('')
  // Les crans sont dans les étapes, pas dans la durée : ils restent quels que soient les mouvements choisis.
  const cran = (n: number) => `;animation-timing-function:steps(${n})`
  const style =
    `@keyframes en{0%{transform:translate(0px,0px)${cran(4)}}25%{transform:translate(28px,0px)${cran(2)}}31.25%{transform:translate(28px,9px)${cran(4)}}56.25%{transform:translate(0px,9px)${cran(2)}}62.5%{transform:translate(0px,18px)${cran(4)}}87.5%{transform:translate(28px,18px)${cran(4)}}100%{transform:translate(0px,0px)}}.en{animation:en 16s linear infinite}` +
    `@keyframes nf{from{transform:translate(0px,0px)${cran(12)}}to{transform:translate(96px,0px)}}.nf{animation:nf 8s linear infinite alternate}` +
    `@keyframes ti{0%{transform:translate(0px,0px);opacity:1${cran(9)}}75%{opacity:1${cran(3)}}100%{transform:translate(0px,-110px);opacity:0}}.ti{animation:ti 3s linear infinite}` +
    `@keyframes bx{from{transform:translate(0px,0px)}to{transform:translate(120px,0px)}}@keyframes by{from{transform:translate(0px,0px)}to{transform:translate(0px,128px)}}.bx{animation:bx 4s linear infinite alternate}.by{animation:by 3s linear infinite alternate}` +
    `@keyframes ra{from{transform:translate(0px,-20px)${cran(20)}}to{transform:translate(0px,76px)}}.ra{animation:ra 5s linear infinite alternate}.rb{animation:ra 5s linear -2s infinite alternate}` +
    `@keyframes mo{from{transform:translate(0px,0px)${cran(42)}}to{transform:translate(-168px,0px)}}.mo{animation:mo 7s linear infinite}` +
    `@keyframes fl{0%{transform:translate(0px,0px)${cran(12)}}50%{transform:translate(0px,-36px)${cran(12)}}100%{transform:translate(0px,0px)}}.f1{animation:fl 8s linear infinite}` +
    `@keyframes ne{from{opacity:.62}to{opacity:1}}.ne{animation:ne 7s ease-in-out infinite alternate}`
  const defs =
    degrade('c', [0, '#0c0720'], [0.6, '#1c0f3c'], [1, '#0e0722']) + halo('hr', 'stop-color="#ff3d9a"', 0.42) + halo('hb', 'stop-color="#22c8ff"', 0.42) + halo('hv', 'stop-color="#8a5bff"', 0.42) + `<g id="en">${envahisseurs}</g><g id="ba">${balle}</g><g id="mo">${montagne}</g>`

  return svg(
    style,
    defs,
    fond('c') +
      '<path d="M0 0H1600V70H0Z" fill="#090518"/><g class="ne" fill="none" stroke-width="6"><path d="M-20 92H500L560 140H1040L1100 92H1620" stroke="#ff4fa8"/><path d="M-20 116H488L548 164H1052L1112 116H1620" stroke="#2fc4e4" opacity="0.8"/></g>' +
      `<g opacity="0.55">${borne(566, 0.52, '#8a5bff', '#2fc4e4', 'mo', 'hv')}${borne(718, 0.52, '#ff4fa8', '#ffd84a', 'ba', 'hr')}${borne(872, 0.52, '#2fc4e4', '#ff4fa8', 'en', 'hb')}</g>` +
      `<path d="M0 872H1600V1000H0Z" fill="#150b30"/><g opacity="0.6">${tapis}</g>` +
      borne(196, 1.06, '#ff4fa8', '#ffd84a', 'en', 'hr') + borne(-70, 1.16, '#2fc4e4', '#8a5bff', 'mo', 'hb') + borne(1170, 1.06, '#2fc4e4', '#ff4fa8', 'ba', 'hb') + borne(1424, 1.16, '#ffd84a', '#8a5bff', 'en', 'hv') +
      `<g opacity="0.7">${flottant(COEUR, 520, 250, '#ff5a7a', 'f1', 0)}${flottant(PIECE, 1060, 300, '#ffd84a', 'f1', 3)}${flottant(BETE, 770, 210, '#6dff8a', 'f1', 6)}</g>`,
  )
}

/** L'atelier : des lavis qui s'étalent, et sur le chevalet un tableau qui se peint puis recommence. */
export function peintre() {
  const a = alea(61)
  const lavis = (x: number, y: number, r: number, c: string, i: number) => {
    const pts = Array.from({ length: 9 }, (_, k) => {
      const t = (k / 9) * 6.283
      const d = r * (0.78 + a() * 0.4)

      return [Math.round(x + Math.cos(t) * d), Math.round(y + Math.sin(t) * d * 0.8)] as const
    })
    const m = (k: number) => [Math.round(((pts[k % 9]?.[0] ?? 0) + (pts[(k + 1) % 9]?.[0] ?? 0)) / 2), Math.round(((pts[k % 9]?.[1] ?? 0) + (pts[(k + 1) % 9]?.[1] ?? 0)) / 2)] as const
    const forme = `M${m(8).join(' ')}${pts.map((p, k) => `Q${p.join(' ')} ${m(k).join(' ')}`).join('')}Z`

    return `<g class="la ${c}" style="transform-origin:${x}px ${y}px;animation-delay:-${i * 9}s"><path d="${forme}" opacity="0.5"/><path transform="translate(${Math.round(x * 0.3)} ${Math.round(y * 0.3)}) scale(.7)" d="${forme}" opacity="0.5"/></g>`
  }
  // Un coup de pinceau : il s'étire depuis la gauche.
  const coup = (i: number, x: number, d: string, c: string) => `<path class="co co${i}" style="transform-origin:${x}px 420px" d="${d}" fill="${c}"/>`
  const style =
    '.a0{stop-color:#f6f0e4}.a1{stop-color:#ebe2d0}.tr{stroke:#b8a88c}.bo{fill:#b08a60}.bf{fill:#9a7854}.to{fill:#fffaf0}.om{fill:#8c7654}.va{stop-color:#fff6d6}.l0{fill:#f0a0a0}.l1{fill:#8fc0e0}.l2{fill:#f0cf80}.l3{fill:#a8d4a0}.l4{fill:#c4a8e0}.ve{fill:#cfe0e4}.px{stroke:#f0cf80}.nt{opacity:0}' +
    `${SOMBRE}{.a0{stop-color:#1f1b1e}.a1{stop-color:#171417}.tr{stroke:#3a3236}.bo{fill:#54392a}.bf{fill:#3a271e}.px{stroke:#8a6424}.nt{opacity:.56}.to{fill:#d8ccb8}.om{fill:#0c0a0c}.va{stop-color:#ffc88a}.l0{fill:#8a3440}.l1{fill:#2a5a80}.l2{fill:#8a6424}.l3{fill:#37664a}.l4{fill:#5a4088}.ve{fill:#4a5c66}}` +
    '@keyframes la{0%{transform:scale(.25);opacity:0}30%{opacity:.62}62%{opacity:.5}100%{transform:scale(1.35);opacity:0}}.la{animation:la 45s ease-out infinite}' +
    '@keyframes co{0%{transform:scale(0,1);opacity:0}2%{opacity:1}8%{transform:scale(1,1);opacity:1}86%{transform:scale(1,1);opacity:1}94%{opacity:0}100%{transform:scale(1,1);opacity:0}}.co{animation:co 48s ease-out infinite}' +
    [0, 1, 2, 3, 4, 5, 6].map(i => `.co${i}{animation-delay:${i * 3.4 - 48}s}`).join('') +
    '@keyframes vi{from{transform:translate(-60px,0px)}to{transform:translate(90px,20px)}}.vi{animation:vi 62s ease-in-out infinite alternate}' +
    '@keyframes po{to{transform:translate(60px,-1000px)}}.po{animation:po 120s linear infinite}'
  const pinceau = (x: number, h: number, r: number, c: string) => `<g transform="rotate(${r} ${x} 860)"><path class="bo" d="M${x - 4} 860V${860 - h}H${x + 4}V860Z"/><path d="M${x - 6} ${860 - h}V${840 - h}H${x + 6}V${860 - h}Z" fill="#b8bcc4"/><path d="M${x - 7} ${840 - h}Q${x - 9} ${816 - h} ${x} ${796 - h}Q${x + 9} ${816 - h} ${x + 7} ${840 - h}Z" fill="${c}"/></g>`

  return svg(
    style,
    degrade('c', [0, 'a0'], [1, 'a1']) + halo('va', 'class="va"', 0.5) +
      '<pattern id="q" width="14" height="14" patternUnits="userSpaceOnUse"><path class="tr" d="M0 7H14M7 0V14" stroke-width="1" opacity="0.14"/></pattern><clipPath id="k"><path d="M1076 262H1404V560H1076Z"/></clipPath>',
    fond('c') +
      '<path d="M0 0H1600V1000H0Z" fill="url(#q)"/><g class="vi"><path d="M120 -40H560L900 1040H460Z" fill="url(#va)"/></g>' +
      lavis(310, 300, 230, 'l1', 0) + lavis(660, 620, 250, 'l0', 1) + lavis(900, 240, 190, 'l2', 2) + lavis(250, 700, 210, 'l4', 3) + lavis(620, 160, 170, 'l3', 4) +
      '<path class="om" d="M900 1000Q1240 900 1600 960V1000Z" opacity="0.25"/><path class="bf" d="M1232 170H1250V250H1232ZM1120 600L1030 1000H1054L1146 600ZM1360 600L1450 1000H1426L1334 600ZM1234 600H1248V960H1234Z"/>' +
      '<path class="om" d="M1068 262H1416V582H1068Z" opacity="0.3"/><path class="to" d="M1060 250H1408V570H1060Z"/>' +
      `<g clip-path="url(#k)">${coup(0, 1076, 'M1070 262Q1240 244 1410 268V410Q1240 396 1070 414Z', '#8cc4dc')}${coup(1, 1076, 'M1070 330Q1230 306 1410 340V372Q1230 348 1070 376Z', '#f6d8b0')}${coup(2, 1270, 'M1270 342a34 34 0 1 0 68 0a34 34 0 1 0 -68 0Z', '#f08a4a')}${coup(3, 1076, 'M1070 430Q1150 350 1220 410T1410 400V470H1070Z', '#7a8cc0')}${coup(4, 1076, 'M1070 452Q1200 410 1410 448V566H1070Z', '#7cae6a')}${coup(5, 1120, 'M1120 566Q1200 500 1190 470Q1196 456 1206 470Q1220 506 1300 566Z', '#f0dcb0')}${coup(6, 1076, 'M1086 500Q1120 470 1104 430Q1140 400 1158 436Q1180 470 1128 506V560H1110V510Z', '#5f9268')}</g><path class="nt" d="M1060 250H1408V570H1060Z" fill="#171417"/>` +
      '<path class="bo" d="M1020 570H1448V592H1020ZM1216 232H1266V256H1216Z"/>' +
      '<path class="ve" d="M300 860Q296 800 312 780H408Q424 800 420 860V980H300Z" opacity="0.8"/>' + pinceau(330, 190, -14, '#d8604a') + pinceau(360, 240, -3, '#4a86b8') + pinceau(392, 205, 11, '#d8a03a') + '<path class="ve" d="M300 850H420V980H300Z" opacity="0.65"/>' +
      '<path class="bo" d="M470 930C470 880 560 862 640 872C730 884 750 930 712 960C690 976 660 960 640 974C610 996 470 990 470 930Z"/><g class="l0"><circle cx="530" cy="910" r="18"/></g><g class="l1"><circle cx="580" cy="896" r="17"/></g><g class="l2"><circle cx="634" cy="898" r="18"/></g><g class="l3"><circle cx="684" cy="916" r="16"/></g>' +
      `<g class="l2 po" opacity="0.5">${grains(27, 16, 2.4, 60, -1, 'class="px"')}</g>`,
  )
}

/** La fête sur le lac : chacun a lâché sa lanterne, et elles montent ensemble. */
export function lanternes() {
  const lanterne = (x: number, y: number, t: number, i: number) =>
    `<g class="m${i % 4}" style="animation-delay:-${(i * 17) % 90}s"><g class="b${i % 2}"><use href="#ln" transform="translate(${x} ${y}) scale(${t})"/></g></g>`
  const MODELE =
    `<g id="ln"><circle r="120" cy="6" fill="url(#ha)"/><path d="M-30 -34Q0 -50 30 -34L23 34Q0 42 -23 34Z" fill="url(#pa)"/><path d="M-10 -41L-8 37M10 -41L8 37" stroke="#b84a20" stroke-width="1.5" opacity="0.5"/><path d="M-23 34Q0 42 23 34L22 39Q0 47 -22 39Z" fill="#7a2c18"/><ellipse class="fl" cy="20" rx="9" ry="14" fill="#ffd890"/></g>`
  const a = alea(43)
  const fleurs = (x: number, y: number, n: number, d: number) =>
    Array.from({ length: n }, (_, i) => `<circle class="${i % 3 === 0 ? 'p2' : 'p1'}" cx="${Math.round(x + (a() - 0.5) * d)}" cy="${Math.round(y + (a() - 0.5) * d * 0.6)}" r="${Math.round(7 + a() * 12)}"/>`).join('')
  const style =
    SCINTILLE +
    '.p1{fill:#8a4a78}.p2{fill:#b8648e}' +
    '@keyframes mo{from{transform:translate(0px,700px)}to{transform:translate(90px,-1000px)}}.m0{animation:mo 90s linear infinite}.m1{animation:mo 116s linear infinite}.m2{animation:mo 142s linear infinite}.m3{animation:mo 103s linear infinite}' +
    '@keyframes ba{from{transform:translate(-20px,0px)}to{transform:translate(24px,0px)}}.b0{animation:ba 8s ease-in-out infinite alternate}.b1{animation:ba 11s ease-in-out -4s infinite alternate-reverse}' +
    '@keyframes re{from{transform:scale(1,.92) translate(-6px,0px);opacity:.5}to{transform:scale(1.04,1.1) translate(8px,0px);opacity:.85}}.re{transform-origin:800px 760px;animation:re 9s ease-in-out infinite alternate}' +
    '@keyframes ob{from{transform:translate(-90px,0px) rotate(-1deg)}to{transform:translate(110px,4px) rotate(1deg)}}.ob{transform-origin:600px 880px;animation:ob 48s ease-in-out infinite alternate}' +
    '@keyframes br{from{transform:rotate(-1deg)}to{transform:rotate(1.3deg)}}.br{transform-origin:-40px 40px;animation:br 12s ease-in-out infinite alternate}' +
    '@keyframes tom{to{transform:translate(300px,1000px)}}.t{animation:tom 58s linear infinite}'
  const defs =
    degrade('c', [0, '#090b24'], [0.45, '#1f1a46'], [0.74, '#5a2f58'], [1, '#2a1638']) + degrade('ea', [0, '#4a2850'], [0.4, '#1d1638'], [1, '#0a0a1e']) +
    degrade('pa', [0, '#c85a30'], [0.55, '#e07f36'], [1, '#e8a04e']) + halo('ha', 'stop-color="#ff9a3c"', 0.5) + halo('ho', 'stop-color="#ffb070"', 0.4) + MODELE
  // Une traînée de lumière sous chaque lanterne, coupée par les rides de l'eau.
  const reflets = [[300, 0.8], [470, 0.55], [640, 1], [820, 0.7], [980, 1.1], [1130, 0.6], [1290, 1], [1450, 0.7]]
    .map(([x = 0, t = 1], i) => `<ellipse cx="${x}" cy="${790 + Math.round(70 * t)}" rx="${Math.round(36 * t)}" ry="${Math.round(92 * t)}" fill="url(#ha)"/><path d="${[0, 1, 2, 3, 4].map(k => `M${Math.round(x - (17 - k * 2.4) * t + ((i + k) % 3) * 4)} ${782 + k * Math.round(20 * t) + i}h${Math.round((32 - k * 5) * t)}`).join('')}" stroke="#ffc07a" stroke-width="4" stroke-linecap="round"/>`)
    .join('')

  return svg(
    style,
    defs,
    fond('c') +
      `<g fill="#fff"><g class="s1" opacity="0.6">${grains(33, 30, 1.5, 0, 1, 'stroke="#fff"')}</g><g class="s2" opacity="0.5">${grains(87, 26, 1.8, 0, 1, 'stroke="#fff"')}</g></g>` +
      '<ellipse cx="860" cy="760" rx="820" ry="230" fill="url(#ho)"/>' +
      `<path d="${relief(44, 770, 250, 210, true)}" fill="#2a1c48"/><path d="${relief(9, 790, 130, 260, true)}" fill="#1a1236"/>` +
      `${[[330, 300, 0.42], [560, 520, 0.5], [760, 210, 0.38], [1010, 430, 0.5], [1230, 250, 0.42], [1430, 470, 0.46], [180, 600, 0.5], [880, 640, 0.44]].map(([x = 0, y = 0, t = 1], i) => lanterne(x, y, t, i)).join('')}` +
      '<path d="M0 766H1600V1000H0Z" fill="url(#ea)"/>' +
      `<g class="re" opacity="0.7">${reflets}</g><path d="M200 850H420M700 900H900M1100 840H1300M520 950H640M1260 930H1420" stroke="#c890b8" stroke-width="3" opacity="0.25"/>` +
      '<g class="ob"><ellipse cx="600" cy="902" rx="120" ry="16" fill="#05050f" opacity="0.6"/><path d="M480 868Q600 916 726 866Q700 908 600 908T480 868Z" fill="#0b0818"/><path d="M560 880Q556 836 578 830Q570 806 590 804Q610 806 602 830Q624 838 620 882ZM636 884Q634 848 652 844Q646 824 660 822Q676 824 670 844Q686 850 684 882Z" fill="#0b0818"/><circle cx="710" cy="846" r="80" fill="url(#ha)"/><path d="M701 836H719L716 858H704Z" fill="#ffd07a"/><path d="M710 836V818" stroke="#0b0818" stroke-width="3"/></g>' +
      [[430, 380, 0.95], [1150, 560, 1.15], [1390, 280, 1], [250, 250, 1.05]].map(([x = 0, y = 0, t = 1], i) => lanterne(x, y, t, i + 9)).join('') +
      `<g class="br"><path d="M-40 60C120 90 220 60 340 120S520 130 590 190M200 76C240 150 300 190 320 260M400 128C440 90 500 70 560 76M90 74C110 140 90 190 120 240" stroke="#0a0716" stroke-width="13" fill="none" stroke-linecap="round"/>${fleurs(330, 130, 9, 130)}${fleurs(560, 180, 8, 110)}${fleurs(320, 262, 7, 100)}${fleurs(560, 78, 6, 90)}${fleurs(120, 236, 7, 100)}${fleurs(150, 80, 8, 150)}</g>` +
      `<g class="t" opacity="0.75">${chute(65, 15, 'M0 -9Q8 -5 6 3Q4 9 0 9Q-4 9 -6 3Q-8 -5 0 -9Z', 300, ['p2', 'p1'])}</g>`,
  )
}
