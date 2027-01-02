// Ce que chaque info affichée montre : sa petite forme contre le bord droit, et son détail au clic.
import { atom, read } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Bilan, Effort, Forme, Limite, NomJeu, Petit, Records, Reglages, Suivi, Tableau } from '../types'
import { BILAN_VIDE, jourDe, septJours, serieDe, somme } from './bilan'
import { chrono, cleJour, compact, dateLongue, dollars, duree, dureeFine, entier, heureDe, initiale, nomModele, pourcent } from './chiffres'
import { ORANGE, VERT } from './couleurs'
import { langueActuelle, themeActuel } from './etat'
import { formeDe, INFOS } from './infos'
import { JEUX } from './jeux'
import { type Parlee, traducteur } from './langues'
import { couleurDe, type Jauge, jauges } from './limites'
import type { Demande } from './menu'
import { type GesteMinuteur, objectifsDu, resteDe, rythmeDe, TABLEAU_DE_BASE, tourne } from './minuteur'
import { choisir, type Place, ranger, type Taille, zoneDe } from './rangement'
import { DE_BASE, FORME_REGLAGES } from './reglages'
import { SUIVI_VIDE } from './suivi'

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const reglages = atom({ plugin: 'code-companion', key: 'reglages' } as const, DE_BASE, { shape: FORME_REGLAGES })
const limites = atom({ plugin: 'code-companion', key: 'limites' } as const, { quand: 0, liste: [] }, { shape: 'limites-1' })
const heure = atom({ plugin: 'code-companion', key: 'heure' } as const, 0)
const effort = atom({ plugin: 'code-companion', key: 'effort' } as const, null)
const petits = atom({ plugin: 'code-companion', key: 'petits' } as const, [], { shape: 'petits-1' })
const records = atom({ plugin: 'code-companion', key: 'records' } as const, {}, { shape: 'records-1' })
const suivi = atom({ plugin: 'code-companion', key: 'suivi' } as const, SUIVI_VIDE, { shape: 'suivi-1' })
const bilan = atom({ plugin: 'code-companion', key: 'bilan' } as const, BILAN_VIDE, { shape: 'bilan-1' })
const ici = atom({ plugin: 'code-companion', key: 'ici' } as const, {}, { shape: 'ici-1' })
const tableau = atom({ plugin: 'code-companion', key: 'tableau' } as const, TABLEAU_DE_BASE, { shape: 'tableau-1' })

/** Une valeur qui bouge toute seule : le dessin la compte lui-même, sans rien demander au mod. */
export type Chrono =
  | { genre: 'depuis'; t: number }
  /** `fini` s'affiche une fois l'heure passée. */
  | { genre: 'jusqua'; t: number; dureeMs: number; enMinutes: boolean; fini: string }
  /** L'écart avec l'heure universelle. */
  | { genre: 'heure'; decalageMs: number }

/** Une ligne du détail ; sans `valeur`, c'est une phrase, qui peut passer à la ligne. */
export type Ligne = { texte: string; valeur: string }
/** Ce que les jauges demandent au mod, en plus de ce que demande le bot. */
export type DemandeTableau = Demande & { tableau?: { minuteur?: GesteMinuteur; objectif?: number; voir?: string } }
/** Une ligne du détail sur laquelle on clique. */
export type Action = { texte: string; valeur: string; demande: DemandeTableau }

/** Tout est déjà traduit : le dessin n'a plus qu'à peindre. */
export type Mesure = {
  /** Une clé de `INFOS`. */
  cle: string
  nom: string
  signe: string
  forme: Forme
  valeur: string
  /** La couleur de ce qui est rempli. */
  couleur: string
  /** Le chiffre prend la couleur : ça mérite un coup d'œil. */
  estAlerte: boolean
  /** Ce qui est rempli, de 0 à 1 : barre, anneau, marches. */
  part: number
  /** Les hauteurs d'une courbe ou les points allumés, de 0 à 1. */
  suite: number[]
  chrono?: Chrono
  lignes: Ligne[]
  /** Un petit graphique au pied du détail. */
  histo: { h: number; nom: string }[]
  actions: Action[]
  /** Le détail se remplit en l'ouvrant : le dessin doit le demander. */
  aVoir: boolean
}

export type Donnees = {
  langue: Parlee
  maintenant: number
  accent: string
  limites: readonly Limite[]
  suivi: Suivi
  bilan: Bilan
  tableau: Tableau
  effort: Effort | null
  petits: readonly Petit[]
  /** Les petits sont éteints dans les réglages : personne ne les compte. */
  sansPetits: boolean
  records: Records
}

type Corps = Partial<Omit<Mesure, 'cle' | 'nom' | 'signe' | 'forme'>> & { valeur: string }

const INCONNU = '–'
const RANGS: Record<Effort, number> = { low: 1, medium: 2, high: 3, xhigh: 4, max: 5 }
const EFFORTS: Record<Effort, string> = { low: 'Léger', medium: 'Moyen', high: 'Élevé', xhigh: 'Très élevé', max: 'Maximum' }
const ETATS_PETITS: Record<Petit['etat'], string> = { travail: 'travaille', attente: 't’attend', souci: 'a un souci', fini: 'a fini', dodo: 'dort' }
/** Ce qui remplit sa mémoire, avec des mots simples ; ce qui n'est pas là n'est pas détaillé. */
const CONTENUS: Record<string, string> = {
  messages: 'Vos échanges',
  system_prompt: 'Ses consignes',
  system_tools: 'Ses outils',
  mcp_tools: 'Les outils branchés',
  mcp_instructions: 'Leurs modes d’emploi',
  memory_files: 'Les fichiers de mémoire',
  skills: 'Ses savoir-faire',
  custom_agents: 'Ses assistants',
}
/** Plus, et le détail devient un roman. */
const LIGNES_MAX = 5

/** Les hauteurs d'une suite, la plus grande touchant le haut. */
const relatif = (valeurs: readonly number[]) => {
  const haut = Math.max(0, ...valeurs)

  return valeurs.map(v => (haut === 0 ? 0 : v / haut))
}

/** Le nom court d'un outil : « mcp__serveur__chercher » est « chercher ». */
const nomOutil = (outil: string) => outil.split('__').at(-1) ?? outil
const ecart = (plus: number, moins: number) => `+${plus} −${moins}`

/** Ce que montre une info. Rien que du calcul : ce qu'on ne sait pas s'écrit « – ». */
export function mesurer(cle: string, d: Donnees): Corps {
  const { langue, maintenant, suivi: s, bilan: b, accent } = d
  const tr = traducteur(langue)
  const ligne = (texte: string, valeur = ''): Ligne => ({ texte: tr(texte), valeur })
  const semaine = septJours(b, maintenant)
  const aujourdhui = jourDe(b, maintenant)
  /** Un graphique des sept derniers jours. */
  const parJour = (v: (j: (typeof semaine)[number]['jour']) => number) => {
    const suite = relatif(semaine.map(x => v(x.jour)))

    return { suite, histo: semaine.map((x, i) => ({ h: suite[i] ?? 0, nom: initiale(x.t, langue) })) }
  }
  const versBilan: Action = { texte: tr('Voir le bilan'), valeur: '', demande: { ouvrir: 'bilan' } }

  switch (cle) {
    case 'session':
    case 'semaine': {
      const j = jauges(d.limites, maintenant, langue).find(x => x.cle === cle) as Jauge

      return {
        valeur: j.valeur,
        part: j.pourcent / 100,
        couleur: j.couleur,
        estAlerte: j.pourcent >= 60,
        lignes: [{ texte: j.reste === '' ? tr('Reset inconnu') : tr('Reset dans {duree}', { duree: j.reste }), valeur: '' }, ...[j.quand, j.rythme].filter(x => x !== '').map(texte => ({ texte, valeur: '' }))],
      }
    }
    case 'contexte': {
      const c = s.contexte

      if (c === null) {
        return { valeur: INCONNU, lignes: [ligne('On le saura après la prochaine réponse.')] }
      }

      return {
        valeur: pourcent(c.pourcent, langue),
        part: c.pourcent / 100,
        couleur: couleurDe(c.pourcent),
        estAlerte: c.pourcent >= 60,
        aVoir: true,
        lignes: [
          ligne('Pris', tr('{n} jetons', { n: compact(c.jetons, langue) })),
          ligne('Libre', tr('{n} jetons', { n: compact(Math.max(0, c.fenetre - c.jetons), langue) })),
          ...s.contenu.slice(0, 4).map(x => ligne(CONTENUS[x.cle] ?? 'Le reste', compact(x.jetons, langue))),
          ligne('Quand c’est plein, il résume le début et il continue.'),
        ],
      }
    }
    case 'cache': {
      const c = s.cache
      const froid = tr('froid')
      // Pendant une réponse, chaque demande le réchauffe.
      const estChaud = s.debut > 0
      const reste = c === null ? 0 : c.fin - maintenant

      return {
        valeur: estChaud ? tr('chaud') : reste > 0 ? duree(reste, langue) : froid,
        part: estChaud ? 1 : c === null ? 0 : Math.max(0, Math.min(1, reste / c.dureeMs)),
        couleur: ORANGE,
        ...(!estChaud && c !== null && reste > 0 && { chrono: { genre: 'jusqua' as const, t: c.fin, dureeMs: c.dureeMs, enMinutes: true, fini: froid } }),
        lignes: [
          ...(!estChaud && c !== null && reste > 0 ? [{ texte: tr('Jusqu’à {heure}', { heure: heureDe(c.fin) }), valeur: '' }] : []),
          ligne('Tant que c’est chaud, il relit la discussion plus vite et pour moins cher.'),
        ],
      }
    }
    case 'jetons': {
      const derniere = s.reponses.at(-1)?.ecrits

      return {
        valeur: derniere === undefined ? INCONNU : compact(derniere, langue),
        suite: relatif(s.reponses.map(r => r.ecrits)),
        lignes: [
          ligne('Dernière réponse', derniere === undefined ? INCONNU : entier(derniere, langue)),
          ligne('Écrits depuis l’ouverture', compact(s.totaux.ecrits, langue)),
          ligne('Relus depuis l’ouverture', compact(s.totaux.lus, langue)),
          ligne('Écrits aujourd’hui', compact(aujourdhui.ecrits, langue)),
        ],
      }
    }
    case 'cout':
      return {
        valeur: s.cout === null ? INCONNU : dollars(s.cout, langue),
        lignes: [
          ligne('Cette discussion', s.cout === null ? INCONNU : dollars(s.cout, langue)),
          ligne('Aujourd’hui', dollars(aujourdhui.cout, langue)),
          ligne('Sept derniers jours', dollars(somme(semaine.map(x => x.jour)).cout, langue)),
          ligne('Une estimation au prix de l’API. Avec un abonnement, ce n’est pas une facture.'),
        ],
      }
    case 'modele': {
      const m = nomModele(s.modele)

      return {
        valeur: s.modele === '' ? INCONNU : m.famille,
        part: d.effort === null ? 0 : RANGS[d.effort] / 5,
        lignes: [ligne('Modèle', s.modele === '' ? INCONNU : m.nom), ligne('Effort', d.effort === null ? INCONNU : tr(EFFORTS[d.effort])), ...(d.effort === null ? [ligne('L’effort se voit à la prochaine réponse.')] : [])],
      }
    }
    case 'reponse': {
      const derniere = s.reponses.at(-1)?.ms
      const { nombre, ms, longueMs } = s.totaux

      return {
        valeur: s.debut > 0 ? chrono(maintenant - s.debut) : derniere === undefined ? INCONNU : chrono(derniere),
        suite: relatif(s.reponses.map(r => r.ms)),
        ...(s.debut > 0 && { chrono: { genre: 'depuis' as const, t: s.debut } }),
        lignes: [
          ligne('Dernière', derniere === undefined ? INCONNU : dureeFine(derniere, langue)),
          ligne('En moyenne', nombre === 0 ? INCONNU : dureeFine(ms / nombre, langue)),
          ligne('La plus longue', nombre === 0 ? INCONNU : dureeFine(longueMs, langue)),
          ligne('Réponses depuis l’ouverture', String(nombre)),
        ],
      }
    }
    case 'messages':
      return {
        valeur: compact(s.messages, langue),
        ...parJour(j => j.messages),
        lignes: [ligne('Ici', entier(s.messages, langue)), ligne('Aujourd’hui', entier(aujourdhui.messages, langue)), ligne('Sept derniers jours', entier(somme(semaine.map(x => x.jour)).messages, langue))],
        actions: [versBilan],
      }
    case 'outils': {
      const liste = Object.entries(s.outils).sort((x, y) => y[1] - x[1])
      const total = liste.reduce((n, x) => n + x[1], 0)

      return {
        valeur: `${compact(total, langue)}${s.estPartiel ? '+' : ''}`,
        lignes: liste.length === 0 ? [ligne('Aucun pour l’instant.')] : liste.slice(0, LIGNES_MAX).map(([outil, n]) => ({ texte: nomOutil(outil), valeur: entier(n, langue) })),
      }
    }
    case 'fichiers':
      return {
        valeur: `${s.fichiers.length}${s.estPartiel ? '+' : ''}`,
        lignes:
          s.fichiers.length === 0
            ? [ligne('Aucun pour l’instant.')]
            : [
                ligne('Lignes', ecart(s.fichiers.reduce((n, f) => n + f.plus, 0), s.fichiers.reduce((n, f) => n + f.moins, 0))),
                ...s.fichiers.slice(0, LIGNES_MAX - 1).map(f => ({ texte: f.nom, valeur: ecart(f.plus, f.moins) })),
              ],
      }
    case 'taches': {
      const faites = s.taches.filter(t => t.etat === 'fait').length
      const suite = [...s.taches.filter(t => t.etat === 'cours'), ...s.taches.filter(t => t.etat === 'attente')]

      return {
        valeur: s.taches.length === 0 ? INCONNU : `${faites}/${s.taches.length}`,
        part: s.taches.length === 0 ? 0 : faites / s.taches.length,
        couleur: VERT,
        lignes: s.taches.length === 0 ? [ligne('Pas de liste en ce moment.')] : suite.length === 0 ? [ligne('Tout est fait.')] : suite.slice(0, LIGNES_MAX).map(t => ({ texte: t.nom, valeur: t.etat === 'cours' ? '◂' : '' })),
      }
    }
    case 'petits':
      return d.sansPetits
        ? { valeur: INCONNU, lignes: [ligne('Rallume « Les petits » dans la page Claude pour les compter.')] }
        : {
            valeur: String(d.petits.length),
            estAlerte: d.petits.some(p => p.etat === 'attente' || p.etat === 'souci'),
            couleur: ORANGE,
            lignes: d.petits.length === 0 ? [ligne('Aucune en ce moment.')] : d.petits.slice(0, LIGNES_MAX).map(p => ({ texte: p.nom, valeur: tr(ETATS_PETITS[p.etat]) })),
          }
    case 'assistants':
      return {
        valeur: String(s.assistants.length),
        lignes: s.assistants.length === 0 ? [ligne('Aucun en ce moment.')] : s.assistants.slice(0, LIGNES_MAX).map(a => ({ texte: a.nom, valeur: duree(maintenant - a.debut, langue) })),
      }
    case 'git': {
      const g = s.git

      if (g === null) {
        return { valeur: INCONNU, aVoir: true, lignes: [ligne('Pas de dépôt git ici.')] }
      }

      return {
        valeur: String(g.fichiers.length),
        aVoir: true,
        lignes: [
          ...(g.branche === '' ? [] : [ligne('Branche', g.branche)]),
          ligne('Lignes', ecart(g.plus, g.moins)),
          ...(g.fichiers.length === 0 ? [ligne('Rien à committer.')] : g.fichiers.slice(0, LIGNES_MAX - 1).map(texte => ({ texte, valeur: '' }))),
          ...(g.fichiers.length > LIGNES_MAX - 1 ? [{ texte: tr('et {n} autres', { n: g.fichiers.length - LIGNES_MAX + 1 }), valeur: '' }] : []),
        ],
      }
    }
    case 'travail': {
      const ms = aujourdhui.travailMs + s.travail.ms + (s.travail.depuis > 0 ? Math.max(0, maintenant - s.travail.depuis) : 0)

      return {
        valeur: ms < 30_000 ? tr('{m} min', { m: 0 }) : duree(ms, langue),
        ...parJour(j => j.travailMs),
        lignes: [ligne('Réponses aujourd’hui', entier(aujourdhui.reponses, langue)), ligne('Sept derniers jours', duree(somme(semaine.map(x => x.jour)).travailMs, langue)), ligne('Toutes discussions comprises.')],
        actions: [versBilan],
      }
    }
    case 'minuteur': {
      const m = d.tableau.minuteur
      const r = rythmeDe(d.tableau.rythme)
      const reste = resteDe(m, maintenant)
      const geste = (texte: string, minuteur: GesteMinuteur): Action => ({ texte: tr(texte), valeur: '', demande: { tableau: { minuteur }, son: 'clic' } })

      return {
        valeur: m.phase === 'arret' ? tr('{m} min', { m: r.travail }) : chrono(reste),
        part: m.dureeMs === 0 ? 0 : Math.min(1, reste / m.dureeMs),
        couleur: m.phase === 'pause' ? VERT : accent,
        ...(tourne(m) && { chrono: { genre: 'jusqua' as const, t: m.fin, dureeMs: m.dureeMs, enMinutes: false, fini: '0:00' } }),
        lignes: [
          ligne(m.phase === 'arret' ? 'À l’arrêt' : m.phase === 'pause' ? 'En pause' : 'Au travail', m.phase !== 'arret' && m.reste > 0 ? tr('figé') : ''),
          ligne('Tours finis aujourd’hui', String(aujourdhui.tours)),
        ],
        actions: [
          m.phase === 'arret' ? geste('▶ Démarrer', 'marche') : m.reste > 0 ? geste('▶ Reprendre', 'marche') : geste('❚❚ Figer', 'pause'),
          ...(m.phase === 'arret' ? [] : [geste(m.phase === 'travail' ? '☕ Passer à la pause' : '💪 Retourner au travail', 'passer'), geste('■ Arrêter', 'arret')]),
        ],
      }
    }
    case 'objectifs': {
      const { liste } = objectifsDu(d.tableau.objectifs, cleJour(maintenant))
      const faits = liste.filter(o => o.estFait).length

      return {
        valeur: liste.length === 0 ? INCONNU : `${faits}/${liste.length}`,
        part: liste.length === 0 ? 0 : faits / liste.length,
        suite: liste.map(o => (o.estFait ? 1 : 0)),
        couleur: faits === liste.length ? VERT : accent,
        lignes: liste.length === 0 ? [ligne('Rien pour aujourd’hui.')] : [],
        actions: [...liste.map((o, i): Action => ({ texte: `${o.estFait ? '☑' : '☐'} ${o.texte}`, valeur: '', demande: { tableau: { objectif: i }, son: 'clic' } })), ...(liste.length === 0 ? [{ texte: tr('En écrire un'), valeur: '', demande: { ouvrir: 'infos' as const } }] : [])],
      }
    }
    case 'serie': {
      const jours = serieDe(b, maintenant)

      return {
        valeur: tr('{n} j', { n: jours }),
        suite: semaine.map(x => (x.jour.messages > 0 ? 1 : 0)),
        couleur: ORANGE,
        lignes: [ligne('En cours', tr('{n} j', { n: jours })), ligne('Record', tr('{n} j', { n: Math.max(jours, b.serie.record) })), ...(aujourdhui.messages === 0 && jours > 0 ? [ligne('Un message aujourd’hui, et elle continue.')] : [])],
        actions: [versBilan],
      }
    }
    case 'heure':
      return {
        valeur: heureDe(maintenant),
        chrono: { genre: 'heure', decalageMs: -new Date(maintenant).getTimezoneOffset() * 60_000 },
        lignes: [{ texte: dateLongue(maintenant, langue), valeur: '' }, ...(aujourdhui.debut > 0 ? [ligne('Premier message', heureDe(aujourdhui.debut))] : [])],
      }
    case 'records': {
      const noms = Object.keys(JEUX) as NomJeu[]

      return {
        valeur: `${noms.filter(j => (d.records[j] ?? 0) > 0).length}/${noms.length}`,
        actions: noms.slice(0, 8).map(j => ({ texte: `${JEUX[j].signe} ${tr(JEUX[j].nom)}`, valeur: String(d.records[j] ?? INCONNU), demande: { salle: j, son: 'clic' } })),
      }
    }
    default:
      return { valeur: INCONNU }
  }
}

/** La mesure entière, avec sa forme et son signe. */
export function mesureDe(cle: string, d: Donnees): Mesure {
  const info = INFOS[cle]
  const signe = cle === 'minuteur' && d.tableau.minuteur.phase === 'pause' ? '☕' : (info?.signe ?? '')

  return { cle, nom: traducteur(d.langue)(info?.nom ?? cle), signe, forme: formeDe(cle, d.tableau.formes), couleur: d.accent, estAlerte: false, part: 0, suite: [], lignes: [], histo: [], actions: [], aVoir: false, ...mesurer(cle, d) }
}

const DE_LA_DISCUSSION = new Set(['contexte', 'cache', 'jetons', 'cout', 'modele', 'reponse', 'messages', 'outils', 'fichiers', 'taches', 'assistants', 'git', 'travail'])
const DU_BILAN = new Set(['jetons', 'cout', 'messages', 'travail', 'minuteur', 'serie', 'heure'])

/** Le tableau de bord, avec la taille et les formes que cette discussion a changées. */
export async function tableauIci($: EngineInterface): Promise<Tableau> {
  const t = await read($, tableau)
  const { tailleInfos, formes } = await read($, ici)

  return { ...t, ...(tailleInfos !== undefined && { taille: tailleInfos }), ...(formes !== undefined && { formes: { ...t.formes, ...formes } }) }
}

/** Les infos affichées, dans l'ordre choisi. Ne lit que ce qu'elles montrent : le reste ne fait rien redessiner. */
export async function mesures($: EngineInterface, vu?: { reglages: Reglages; tableau: Tableau }): Promise<Mesure[]> {
  const r = vu?.reglages ?? (await read($, reglages))
  const a = (cles: ReadonlySet<string>) => r.infos.some(c => cles.has(c))

  if (r.infos.length === 0) {
    return []
  }
  const minute = await read($, heure)
  const d: Donnees = {
    langue: await langueActuelle($),
    maintenant: minute === 0 ? await $.clock.now() : minute,
    accent: (await themeActuel($)).accent,
    limites: (await read($, limites)).liste,
    suivi: a(DE_LA_DISCUSSION) ? await read($, suivi) : SUIVI_VIDE,
    bilan: a(DU_BILAN) ? await read($, bilan) : BILAN_VIDE,
    tableau: vu?.tableau ?? (await tableauIci($)),
    effort: r.infos.includes('modele') ? await read($, effort) : null,
    petits: r.infos.includes('petits') ? await read($, petits) : [],
    sansPetits: !r.petits,
    records: r.infos.includes('records') ? await read($, records) : {},
  }

  return r.infos.map(cle => mesureDe(cle, d))
}

/** Le tableau prêt à poser : ce que reçoit le dessin, la place qu'il prend au bord, et sa zone, détail compris. */
export async function disposer($: EngineInterface, ou: Place, vu?: { reglages: Reglages; tableau: Tableau }): Promise<{ contenu: { mesures: Mesure[]; taille: Taille; large: number; estCalme: boolean }; place: { l: number; h: number }; zone: { l: number; h: number } }> {
  const liste = await mesures($, vu)
  const { taille, large } = choisir(liste, (vu?.tableau ?? (await tableauIci($))).taille, ou)
  const r = ranger(liste, taille, large)

  return { contenu: { mesures: liste, taille, large, estCalme: (await read($, reglages)).mouvement === 'leger' }, place: { l: r.l, h: r.h }, zone: zoneDe(r, liste) }
}
