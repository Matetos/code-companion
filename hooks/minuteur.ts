// Le minuteur de travail et de pause, et les objectifs du jour. Rien que des calculs : `suivi.ts` les garde et les fait sonner.
import type { Forme, Minuteur, Tableau } from '../types'
import { estInfo, INFOS } from './infos'

/** Les durées au choix, en minutes. */
export const RYTHMES: Record<string, { nom: string; travail: number; pause: number }> = {
  court: { nom: '15 et 3 min', travail: 15, pause: 3 },
  classique: { nom: '25 et 5 min', travail: 25, pause: 5 },
  long: { nom: '50 et 10 min', travail: 50, pause: 10 },
  marathon: { nom: '90 et 15 min', travail: 90, pause: 15 },
}
const CLASSIQUE = { nom: '25 et 5 min', travail: 25, pause: 5 }
export const rythmeDe = (cle: string) => RYTHMES[cle] ?? CLASSIQUE

export const ARRETE: Minuteur = { phase: 'arret', fin: 0, dureeMs: 0, reste: 0, sonneries: 0 }
export const TABLEAU_DE_BASE: Tableau = { taille: 'normale', formes: {}, rythme: 'classique', minuteur: ARRETE, objectifs: { jour: '', liste: [] } }
/** Plus, et ce ne sont plus des objectifs, c'est une liste de courses. */
export const OBJECTIFS_MAX = 5

const MINUTE = 60_000
/** Un minuteur fini depuis plus longtemps que ça, l'ordinateur dormait : on l'arrête sans sonner. */
const OUBLI_MS = 10 * MINUTE

export type GesteMinuteur = 'marche' | 'pause' | 'arret' | 'passer'
export const estGesteMinuteur = (v: unknown): v is GesteMinuteur => v === 'marche' || v === 'pause' || v === 'arret' || v === 'passer'

const lancer = (m: Minuteur, phase: 'travail' | 'pause', minutes: number, maintenant: number): Minuteur => ({ ...m, phase, dureeMs: minutes * MINUTE, fin: maintenant + minutes * MINUTE, reste: 0 })

export const tourne = (m: Minuteur) => m.phase !== 'arret' && m.reste === 0
export const resteDe = (m: Minuteur, maintenant: number) => (m.phase === 'arret' ? 0 : m.reste > 0 ? m.reste : Math.max(0, m.fin - maintenant))

/** Ce que devient le minuteur quand on y touche. */
export function toucher(m: Minuteur, geste: GesteMinuteur, rythme: string, maintenant: number): Minuteur {
  const r = rythmeDe(rythme)

  switch (geste) {
    case 'marche':
      return m.phase === 'arret' ? lancer(m, 'travail', r.travail, maintenant) : m.reste > 0 ? { ...m, fin: maintenant + m.reste, reste: 0 } : m
    case 'pause':
      return tourne(m) ? { ...m, reste: Math.max(1, m.fin - maintenant), fin: 0 } : m
    case 'passer':
      return m.phase === 'travail' ? lancer(m, 'pause', r.pause, maintenant) : lancer(m, 'travail', r.travail, maintenant)
    case 'arret':
      return { ...m, phase: 'arret', fin: 0, dureeMs: 0, reste: 0 }
  }
}

/** Arrivé au bout : le travail laisse la place à la pause, et la pause s'arrête là. Inchangé si ce n'est pas l'heure. */
export function sonner(m: Minuteur, rythme: string, maintenant: number): Minuteur {
  if (!tourne(m) || maintenant < m.fin) {
    return m
  }

  if (maintenant - m.fin > OUBLI_MS) {
    return { ...m, phase: 'arret', fin: 0, dureeMs: 0 }
  }

  return m.phase === 'travail' ? { ...lancer(m, 'pause', rythmeDe(rythme).pause, maintenant), sonneries: m.sonneries + 1 } : { ...m, phase: 'arret', fin: 0, dureeMs: 0, sonneries: m.sonneries + 1 }
}

/** Ce qu'il dit quand ça sonne. */
export const ANNONCES = {
  pause: [
    'Ding ! C’est la pause. Lève-toi, étire-toi, bois un verre d’eau.',
    'Pause ! Regarde au loin. Non, pas l’autre écran.',
    'Stop, pause ! Le code sera encore là après. Moi aussi.',
    'Ding dong, pause ! Va dire bonjour à une plante.',
    'Temps de travail fini. Tu as mérité quelque chose qui croque.',
  ],
  reprise: [
    'La pause est finie. On s’y remet ?',
    'Ding ! Je me suis étiré, j’ai tout craqué. On reprend ?',
    'Fini de flâner. Enfin, si tu veux. Un clic sur la tomate, et c’est reparti.',
    'La pause est passée vite, hein ? On repart quand tu veux.',
  ],
  bravo: [
    'Ta liste du jour est toute cochée. Je te fais une révérence. Hop.',
    'Liste finie ! Je peux l’encadrer ?',
    'Tout est coché. Ferme l’ordinateur, tu as gagné la journée.',
  ],
} as const

const objet = (v: unknown) => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {})
const nombre = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0)

/** Ce qui est gardé, complété et débarrassé de ce qu'on ne connaît pas. */
export function lireTableau(v: unknown): Tableau {
  const lu = objet(v)
  const m = objet(lu.minuteur)
  const o = objet(lu.objectifs)
  const phase = m.phase === 'travail' || m.phase === 'pause' ? m.phase : 'arret'
  const liste = Array.isArray(o.liste) ? o.liste.map(objet) : []

  return {
    taille: lu.taille === 'petite' ? 'petite' : 'normale',
    formes: Object.fromEntries(Object.entries(objet(lu.formes)).filter((f): f is [string, Forme] => estInfo(f[0]) && (INFOS[f[0]]?.formes as readonly unknown[]).includes(f[1]))),
    rythme: typeof lu.rythme === 'string' && Object.hasOwn(RYTHMES, lu.rythme) ? lu.rythme : TABLEAU_DE_BASE.rythme,
    minuteur: phase === 'arret' ? { ...ARRETE, sonneries: nombre(m.sonneries) } : { phase, fin: nombre(m.fin), dureeMs: nombre(m.dureeMs), reste: nombre(m.reste), sonneries: nombre(m.sonneries) },
    objectifs: {
      jour: typeof o.jour === 'string' ? o.jour : '',
      liste: liste.flatMap(x => (typeof x.texte === 'string' && x.texte !== '' ? [{ texte: x.texte, estFait: x.estFait === true }] : [])).slice(0, OBJECTIFS_MAX),
    },
  }
}

/** Les objectifs de ce jour-là : au matin, ceux d'hier qui étaient cochés s'en vont, les autres restent. */
export const objectifsDu = (o: Tableau['objectifs'], jour: string): Tableau['objectifs'] => (o.jour === jour ? o : { jour, liste: o.liste.filter(x => !x.estFait) })
