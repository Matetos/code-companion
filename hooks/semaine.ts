// Les défis de la semaine : trois petits buts tirés le lundi, oubliés le lundi d'après. Rien que des calculs, et rien à
// perdre : un défi pas fini s'en va sans rien coûter. Ce qu'ils font gagner est un objectif comme un autre, dans `aventure.ts`.
import type { Semaine } from '../types'
import type { Compteur } from './aventure'
import { empreinte } from './bilan'
import { cleJour, deCleJour, midi } from './chiffres'

const MINUTE = 60_000
const HEURE = 60 * MINUTE

export type Hebdo = {
  nom: string
  signe: string
  genre: 'travail' | 'ensemble' | 'jeu'
  /** Ce qu'il faut faire, `{n}` étant le but. */
  texte: string
  aide?: string
  mesure: Compteur
  but: number
  /** Une durée, en millisecondes. */
  estDuree?: true
  /** Seulement pour qui l'a déjà fait une fois : tout le monde n'utilise pas git, ni les sous-discussions. */
  siDejaFait?: true
  /** Combien de jours il faut devant soi. */
  jours?: number
}

export const HEBDOS: Record<string, Hebdo> = {
  // --- Au travail.
  causerie: { nom: 'Causerie', signe: '💬', genre: 'travail', texte: 'Envoie {n} messages', mesure: 'messages', but: 25 },
  chantier: { nom: 'Longue journée', signe: '💼', genre: 'travail', texte: 'Fais-le travailler {n}', mesure: 'travailMs', but: 2 * HEURE, estDuree: true },
  dossiers: { nom: 'Pile de dossiers', signe: '📄', genre: 'travail', texte: 'Fais-lui modifier {n} fichiers', mesure: 'fichiers', but: 10 },
  fouilles: { nom: 'Fouilles', signe: '🔎', genre: 'travail', texte: 'Laisse-le fouiller {n} fois', aide: 'Chaque fichier lu et chaque recherche comptent.', mesure: 'recherches', but: 40 },
  bricolage: { nom: 'Bricolage', signe: '🔧', genre: 'travail', texte: 'Laisse-le prendre {n} fois un outil', aide: 'Lire, chercher, écrire, lancer une commande : tout compte.', mesure: 'outils', but: 80 },
  balade: { nom: 'Balade en ligne', signe: '🌍', genre: 'travail', texte: 'Envoie-le {n} fois sur Internet', mesure: 'web', but: 4 },
  colis: { nom: 'Bien emballé', signe: '📦', genre: 'travail', texte: 'Fais-lui faire {n} commits', aide: 'Une sauvegarde de ton projet, avec git.', mesure: 'commits', but: 4, siDejaFait: true },
  creche: { nom: 'La crèche', signe: '👶', genre: 'travail', texte: 'Fais venir {n} petits', aide: 'Un petit sort pour chaque sous-discussion qui travaille.', mesure: 'petits', but: 3, siDejaFait: true },

  // --- Ensemble.
  visites: { nom: 'Visites', signe: '📅', genre: 'ensemble', texte: 'Viens le voir {n} jours', mesure: 'jours', but: 3, jours: 5 },
  compagnie: { nom: 'Bonne compagnie', signe: '🏠', genre: 'ensemble', texte: 'Passe {n} avec lui', aide: 'L’app doit être devant toi.', mesure: 'appMs', but: 2 * HEURE, estDuree: true },
  sujets: { nom: 'Du coq à l’âne', signe: '🗂️', genre: 'ensemble', texte: 'Écris-lui dans {n} discussions', mesure: 'discussions', but: 4 },
  photos: { nom: 'Diapositives', signe: '🖼️', genre: 'ensemble', texte: 'Montre-lui {n} images', mesure: 'images', but: 3 },
  tomates: { nom: 'Sauce tomate', signe: '🍅', genre: 'ensemble', texte: 'Finis {n} tours de minuteur', aide: 'Le minuteur se trouve dans la page Affichage.', mesure: 'tours', but: 3, siDejaFait: true },

  // --- Avec lui.
  calins: { nom: 'Cure de câlins', signe: '💛', genre: 'jeu', texte: 'Caresse-le {n} fois', aide: 'Passe et repasse la souris sur lui, sans cliquer.', mesure: 'caresses', but: 6 },
  chatouilles: { nom: 'Chatouilles', signe: '👆', genre: 'jeu', texte: 'Clique {n} fois sur lui', mesure: 'piques', but: 10 },
  cadeaux: { nom: 'Semaine gâtée', signe: '🎁', genre: 'jeu', texte: 'Donne-lui {n} objets', aide: 'Clic droit sur lui, puis « Objets ».', mesure: 'dons', but: 8 },
  voltige: { nom: 'Voltige', signe: '🚀', genre: 'jeu', texte: 'Attrape-le et lance-le {n} fois', aide: 'Garde le clic enfoncé, tire d’un coup sec, et lâche.', mesure: 'lancers', but: 5 },
  pauses: { nom: 'Petites pauses', signe: '🎮', genre: 'jeu', texte: 'Joue {n} parties', mesure: 'parties', but: 5 },
  tournoi: { nom: 'Tournoi', signe: '🏓', genre: 'jeu', texte: 'Bats-le {n} fois à Pong', mesure: 'victoires', but: 2 },
}
const ORDRE = ['travail', 'ensemble', 'jeu'] as const

export const SEMAINE_VIDE: Semaine = { lundi: '', defis: [], debut: {}, faits: [] }

/** Le lundi de cette semaine-là : « 2027-01-04 ». */
export const lundiDe = (t: number) => cleJour(midi(t, -((new Date(t).getDay() + 6) % 7)))

/** Combien de jours avant les prochains défis, aujourd'hui compris. */
export const joursRestants = (t: number) => 7 - ((new Date(t).getDay() + 6) % 7)

/** Un défi de chaque genre, les mêmes toute la semaine, et jamais ceux de la semaine d'avant. */
function tirer(lundi: string, comptes: Readonly<Record<string, number>>, avant: readonly string[], reste: number): string[] {
  const rang = (cle: string) => Number.parseInt(empreinte(`${lundi} ${cle}`), 36)

  return ORDRE.flatMap(genre =>
    Object.keys(HEBDOS)
      .filter(cle => {
        const d = HEBDOS[cle]

        return d?.genre === genre && !avant.includes(cle) && (d.jours ?? 0) <= reste && (d.siDejaFait !== true || (comptes[d.mesure] ?? 0) > 0)
      })
      .sort((a, b) => rang(a) - rang(b))
      .slice(0, 1),
  )
}

/** La semaine en cours ; une neuve quand le lundi est passé. Ce qui a été fait avant ne compte pas. */
export function semaineDe(s: Semaine, comptes: Readonly<Record<string, number>>, maintenant: number): Semaine {
  const lundi = lundiDe(maintenant)

  if (s.lundi === lundi) {
    return s
  }
  const defis = tirer(lundi, comptes, s.defis, joursRestants(maintenant))

  return { lundi, defis, debut: Object.fromEntries(defis.map(cle => [HEBDOS[cle]?.mesure ?? '', comptes[HEBDOS[cle]?.mesure ?? ''] ?? 0])), faits: [] }
}

/** Le chemin fait cette semaine. Un défi rempli le reste. */
export function faitDe(s: Semaine, comptes: Readonly<Record<string, number>>, cle: string): number {
  const d = HEBDOS[cle]

  return d === undefined ? 0 : s.faits.includes(cle) ? d.but : Math.max(0, Math.min(d.but, (comptes[d.mesure] ?? 0) - (s.debut[d.mesure] ?? 0)))
}

/** Les défis qui viennent d'être remplis. */
export const remplisDe = (s: Semaine, comptes: Readonly<Record<string, number>>) => s.defis.filter(cle => !s.faits.includes(cle) && faitDe(s, comptes, cle) >= (HEBDOS[cle]?.but ?? Number.POSITIVE_INFINITY))

/** Ce qui est gardé, débarrassé de ce qu'on ne connaît pas. */
export function lireSemaine(v: unknown): Semaine {
  const lu = typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {}
  const connus = (x: unknown) => (Array.isArray(x) ? [...new Set(x.filter((cle): cle is string => typeof cle === 'string' && Object.hasOwn(HEBDOS, cle)))] : [])
  const defis = connus(lu.defis)
  const debut = typeof lu.debut === 'object' && lu.debut !== null ? (lu.debut as Record<string, unknown>) : {}

  if (typeof lu.lundi !== 'string' || Number.isNaN(deCleJour(lu.lundi)) || defis.length === 0) {
    return SEMAINE_VIDE
  }

  return {
    lundi: lu.lundi,
    defis,
    debut: Object.fromEntries(defis.map(cle => HEBDOS[cle]?.mesure ?? '').map(m => [m, typeof debut[m] === 'number' && Number.isFinite(debut[m]) ? (debut[m] as number) : 0])),
    faits: connus(lu.faits).filter(cle => defis.includes(cle)),
  }
}

/** Les chiffres viennent de changer d'un coup, en reprenant une sauvegarde : le chemin de la semaine, lui, reste le même. */
export const recaler = (s: Semaine, avant: Readonly<Record<string, number>>, apres: Readonly<Record<string, number>>): Semaine => ({
  ...s,
  debut: Object.fromEntries(Object.entries(s.debut).map(([m, n]) => [m, (apres[m] ?? 0) - Math.max(0, (avant[m] ?? 0) - n)])),
})
