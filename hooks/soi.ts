// Le thème à soi : deux teintes pour le décor, une pour les boutons, et un décor au choix.
import { grains, halo, svg } from './decors'
import { lampe } from './lampe'
import { degrade, fond, relief, SCINTILLE, SOMBRE } from './paysages'

/** Les teintes à choisir : leur nom, leur place sur le cercle des couleurs, et la couleur vive qui les montre. */
export const TEINTES = {
  rouge: { nom: 'Rouge', h: 354, s: 52, hex: '#d84a58' },
  orange: { nom: 'Orange', h: 22, s: 58, hex: '#e0743a' },
  dore: { nom: 'Doré', h: 42, s: 56, hex: '#d09a24' },
  vert: { nom: 'Vert', h: 142, s: 40, hex: '#3f9f64' },
  turquoise: { nom: 'Turquoise', h: 178, s: 50, hex: '#23a5a0' },
  bleu: { nom: 'Bleu', h: 212, s: 60, hex: '#3d85dd' },
  violet: { nom: 'Violet', h: 266, s: 50, hex: '#8c62da' },
  rose: { nom: 'Rose', h: 326, s: 52, hex: '#d85aa0' },
  gris: { nom: 'Gris', h: 222, s: 10, hex: '#7d879b' },
} as const
export type Teinte = keyof typeof TEINTES

export const DECORS_A_SOI = { bulles: 'Bulles', etoiles: 'Étoiles', vagues: 'Vagues', neige: 'Neige', rubans: 'Rubans' } as const
export type DecorASoi = keyof typeof DECORS_A_SOI

export type ThemeASoi = { fond: Teinte; lumiere: Teinte; touche: Teinte; decor: DecorASoi }
export const SOI_DE_BASE: ThemeASoi = { fond: 'bleu', lumiere: 'violet', touche: 'turquoise', decor: 'vagues' }

const estTeinte = (v: unknown): v is Teinte => typeof v === 'string' && Object.hasOwn(TEINTES, v)
const estDecor = (v: unknown): v is DecorASoi => typeof v === 'string' && Object.hasOwn(DECORS_A_SOI, v)

/** Ce qui est gardé, complété. */
export function lireSoi(v: unknown): ThemeASoi {
  const lu = (typeof v === 'object' && v !== null ? v : {}) as Partial<Record<keyof ThemeASoi, unknown>>
  const teinte = (cle: 'fond' | 'lumiere' | 'touche') => (estTeinte(lu[cle]) ? lu[cle] : SOI_DE_BASE[cle])

  return { fond: teinte('fond'), lumiere: teinte('lumiere'), touche: teinte('touche'), decor: estDecor(lu.decor) ? lu.decor : SOI_DE_BASE.decor }
}

/** Le nom de la scène dit tout ce qu'il faut pour la dessiner. */
export const nomASoi = ({ decor, fond: f, lumiere }: ThemeASoi) => `soi-${decor}-${f}-${lumiere}`
export function lireNomASoi(nom: string): ThemeASoi | undefined {
  const [soi, decor, f, lumiere] = nom.split('-')

  return soi === 'soi' && estDecor(decor) && estTeinte(f) && estTeinte(lumiere) ? { ...SOI_DE_BASE, decor, fond: f, lumiere } : undefined
}

const VAGUES = [[560, 46, 800, 0, 41], [680, 40, 640, 1, 33], [790, 34, 800, 0, 29], [890, 28, 640, 1, 25]] as const

export function decorASoi({ decor, fond: cleFond, lumiere }: ThemeASoi) {
  const f = TEINTES[cleFond]
  const g = TEINTES[lumiere]

  if (decor === 'bulles') return lampe({ h: f.h, h2: g.h, s: Math.round((f.s + g.s) / 2) })
  const c = (t: { h: number; s: number }, l: number) => `hsl(${t.h}, ${t.s}%, ${l}%)`
  const style =
    `.a0{stop-color:${c(f, 86)}}.a1{stop-color:${c(f, 91)}}.a2{stop-color:${c(g, 88)}}.ha{stop-color:${c(g, 78)}}.hb{stop-color:${c(f, 76)}}.v0{fill:${c(f, 76)}}.v1{fill:${c(g, 78)}}.pt{fill:#fff}.ps{stroke:#fff}` +
    `${SOMBRE}{.a0{stop-color:${c(f, 7)}}.a1{stop-color:${c(f, 13)}}.a2{stop-color:${c(g, 20)}}.ha{stop-color:${c(g, 46)}}.hb{stop-color:${c(f, 42)}}.v0{fill:${c(f, 18)}}.v1{fill:${c(g, 19)}}.pt{fill:${c(g, 88)}}.ps{stroke:${c(g, 88)}}}` +
    '@keyframes de{from{transform:translate(-90px,-20px)}to{transform:translate(100px,30px)}}.d1{animation:de 52s ease-in-out infinite alternate}.d2{animation:de 38s ease-in-out -17s infinite alternate-reverse}'
  const defs = degrade('c', [0, 'a0'], [0.6, 'a1'], [1, 'a2']) + halo('x', 'class="ha"', 0.55) + halo('y', 'class="hb"', 0.5)
  const lueurs = '<g class="d1"><ellipse cx="420" cy="300" rx="640" ry="330" fill="url(#x)"/></g><g class="d2"><ellipse cx="1230" cy="640" rx="680" ry="340" fill="url(#y)"/></g>'
  const etoiles = `<g class="pt"><g class="s1" opacity="0.7">${grains(41, 50, 1.7, 0, 1, 'class="ps"')}</g><g class="s2" opacity="0.6">${grains(97, 46, 2.2, 0, 1, 'class="ps"')}</g></g>`

  switch (decor) {
    case 'etoiles':
      return svg(
        `${style}${SCINTILLE}@keyframes fi{0%{transform:translate(0px,0px);opacity:0}2.5%{opacity:.9}5%{transform:translate(-620px,310px);opacity:0}100%{transform:translate(-620px,310px);opacity:0}}.f{animation:fi 30s linear infinite}`,
        defs,
        `${fond('c')}${lueurs}${etoiles}<path class="f" d="M1100 90L1200 40" stroke="#fff" stroke-width="3" opacity="0"/>`,
      )
    case 'vagues': {
      const vague = ([y, creux, pas, i]: (typeof VAGUES)[number], n: number) =>
        `<g class="h${n % 2}"><g class="o${n}"><path class="v${i}" opacity="0.72" d="M${-pas} ${y}q${pas / 4} ${-creux} ${pas / 2} 0t${pas / 2} 0${`t${pas / 2} 0t${pas / 2} 0`.repeat(Math.ceil(1600 / pas) + 1)}V1000H${-pas}Z"/></g></g>`

      return svg(
        style +
          VAGUES.map(([, , pas, , duree], n) => `@keyframes o${n}{to{transform:translate(${pas}px,0px)}}.o${n}{animation:o${n} ${duree}s linear ${n % 2 === 0 ? '' : 'reverse '}infinite}`).join('') +
          '@keyframes ho{from{transform:translate(0px,-14px)}to{transform:translate(0px,18px)}}.h0{animation:ho 9s ease-in-out infinite alternate}.h1{animation:ho 7s ease-in-out -3s infinite alternate}',
        defs,
        `${fond('c')}${lueurs}<circle class="pt" cx="1080" cy="260" r="74" opacity="0.48"/>${VAGUES.map(vague).join('')}`,
      )
    }
    case 'neige':
      return svg(
        `${style}@keyframes ne{to{transform:translate(220px,1000px)}}.g1{animation:ne 52s linear infinite}.g2{animation:ne 36s linear infinite}@keyframes ra{from{transform:translate(-34px,0px)}to{transform:translate(38px,0px)}}.r{animation:ra 9s ease-in-out infinite alternate}`,
        defs,
        `${fond('c')}${lueurs}<path class="v0" d="${relief(25, 800, 230, 300, true)}" opacity="0.8"/><path class="v1" d="${relief(49, 920, 170, 380, true)}"/><g class="pt r"><g class="g1" opacity="0.6">${grains(37, 40, 2.3, 220, 1, 'class="ps"')}</g><g class="g2" opacity="0.7">${grains(83, 24, 4, 220, 1, 'class="ps"')}</g></g>`,
      )
    case 'rubans': {
      const ruban = (y: number, h: number, id: string) =>
        `<path d="M-300 ${y + 60}C0 ${y - 110} 260 ${y + 150} 560 ${y}S1080 ${y - 120} 1380 ${y + 40}S1750 ${y + 90} 1950 ${y - 30}V${y + h - 60}C1700 ${y + h + 60} 1500 ${y + h - 30} 1380 ${y + h}S860 ${y + h - 120} 560 ${y + h}S0 ${y + h - 60} -300 ${y + h + 40}Z" fill="url(#${id})"/>`
      const voile = (id: string, classe: string) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop class="${classe}" offset="0" stop-opacity="0"/><stop class="${classe}" offset="0.6" stop-opacity="0.6"/><stop class="${classe}" offset="1" stop-opacity="0"/></linearGradient>`

      return svg(
        `${style}${SCINTILLE}@keyframes on{from{transform:translate(-130px,-16px) scale(1,.84)}to{transform:translate(140px,22px) scale(1.06,1.14)}}.o1{transform-origin:800px 400px;animation:on 26s ease-in-out infinite alternate}.o2{transform-origin:800px 400px;animation:on 37s ease-in-out -14s infinite alternate-reverse}`,
        defs + voile('ra', 'ha') + voile('rb', 'hb'),
        `${fond('c')}${etoiles}<g class="o1">${ruban(160, 430, 'ra')}</g><g class="o2">${ruban(420, 400, 'rb')}</g>`,
      )
    }
  }
}
