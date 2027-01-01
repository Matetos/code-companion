// Ce que partagent les tests : un moteur de théâtre, et les écrans où le mod dessine.
import '../hooks/langues/anglais'
import type { On } from 'claude-code'

import { AVENTURE_VIDE, progressionDe, SERRURES } from '../hooks/aventure'
import type { Contenu } from '../hooks/menu'

export const PANE = {
  plugin: 'code-companion',
  component: 'Pane',
  requestId: 'ambiance',
  props: {
    title: 'Ambiance',
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

/** Ce que montre le menu du clic droit quand tout est débloqué. */
export const LIBRE: Contenu = { tenue: {}, couleur: 'orange', temperament: 'normal', caches: 0, ouverts: new Set(SERRURES), jeu: progressionDe({ ...AVENTURE_VIDE, estLibre: true }, 'fr') }

export const FLOTTE = {
  plugin: 'code-companion',
  surface: 'desktop',
  component: 'BesidePrompt',
  props: { maxColumns: 12, floatRows: 40, floatColumns: 120, isWorking: false, view: {} },
} as const

/** La langue de l'ordinateur ; à remettre à « fr_FR.UTF-8 » après l'avoir changée. */
export const langue = { code: 'fr_FR.UTF-8' }

/** Le système de l'ordinateur ; à remettre à « Windows_NT » après l'avoir changé. */
export const ordinateur: { os: string | undefined } = { os: 'Windows_NT' }

/** L'heure qu'il est dans les tests ; la remettre à `MIDI` après l'avoir changée. */
export const MIDI = Date.parse('2027-01-01T10:00:00Z')
export const heure = { ms: MIDI }

/** Le fichier personnel, avec des projets dont le dossier ne porte pas le bon nom. */
export const PERSO = {
  dictee: true,
  projets: [
    { cle: 'menage', nom: 'Grand Ménage', ambiance: 'arcade', motif: 'grand ?m[ée]nage' },
    { nom: 'Potager', ambiance: 'taverne' },
    { nom: 'Tilleul', ambiance: 'nuages' },
  ],
}

export type Fiche = { sessionId: string; name: string; cwd: string; status: string; statusUpdatedAt: number }

/** Le moteur vu d'une discussion : son numéro, le magasin commun, et les fiches des discussions ouvertes. */
export function discussion(on: On, id: string, magasin: Map<string, unknown>, fiches: Fiche[] = [], attendre: (ms: number) => Promise<void> = () => new Promise(() => {}), battre: (ms: number) => Promise<void> = () => new Promise(() => {})) {
  const poses: string[] = []
  // Le jeu d'objectifs a ses propres tests, qui donnent cette clé : dans les autres, tout est débloqué.
  if (!magasin.has('aventure')) magasin.set('aventure', { estLibre: true })
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.id', () => ({ value: id }))
  on('clock.now', () => ({ value: heure.ms }))
  on('clock.every', async (_, e) => {
    await battre(e.ms)

    return { value: undefined }
  })
  on('clock.after', async (_, e) => {
    await attendre(e.ms)

    return { value: undefined }
  })
  on('session.usage', () => ({ value: { startedAt: 0, context: {}, rateLimits: [] } }) as never)
  on('ui.open', (_, e) => {
    ouvertes.push(e.id)

    return { value: { isPlaced: true as const } }
  })
  on('ui.close', (_, e) => {
    ouvertes.splice(0, ouvertes.length, ...ouvertes.filter(id => id !== (e as { id: string }).id))

    return { value: undefined } as never
  })
  on('ui.panes', () => ({ value: ouvertes.includes('tuile') ? [{ id: 'tuile', title: '', isShown: false, isFocused: false, isPlaced: true }] : [] }) as never)
  on('session.surfaces', () => ({ value: ['desktop'] }))
  // Comme le vrai magasin : chaque écriture change la version, et `ifVersion` refuse d'écrire par-dessus une autre.
  const versions = new Map<string, number>()
  const versionDe = (cle: string) => versions.get(cle) ?? (magasin.has(cle) ? 1 : 0)
  on('store.get', (_, e) => ({ value: magasin.get(e.key), ...(e.isVersioned === true && { version: versionDe(e.key) }) }))
  on('store.set', (_, e) => {
    const isSet = e.ifVersion === undefined || e.ifVersion === versionDe(e.key)

    if (isSet) {
      magasin.set(e.key, e.value)
      versions.set(e.key, versionDe(e.key) + 1)
    }

    return { value: e.ifVersion === undefined ? undefined : { isSet, version: versionDe(e.key) } } as never
  })
  on('store.delete', (_, e) => {
    magasin.delete(e.key)

    return { value: undefined }
  })
  on('fs.list', (_, e) => {
    const dossier = e.path ?? ''

    if (dossiers.includes(dossier)) return { value: [...disque].filter(([f]) => f.slice(0, f.lastIndexOf('\\')) === dossier).map(([f, { texte, quand }]) => ({ name: f.slice(f.lastIndexOf('\\') + 1), kind: 'file' as const, size: texte.length, mtimeMs: quand, isLink: false })) }
    if (/\\(Downloads|Téléchargements|Desktop|Documents)$/.test(dossier)) throw new Error(`pas de dossier : ${dossier}`)

    return { value: [...fiches.map((_, i) => ({ name: `${i}.json`, kind: 'file' as const, size: 1, mtimeMs: 1, isLink: false })), { name: '1.abc.key', kind: 'file' as const, size: 1, mtimeMs: 1, isLink: false }] }
  })
  on('fs.write', (_, e) => {
    disque.set(e.path, { texte: e.text, quand: heure.ms })

    return { value: undefined } as never
  })
  on('fs.read', (_, e) => {
    const garde = disque.get(e.path)
    if (garde !== undefined) return { value: garde.texte }
    if (/[\\/]code-companion\.json$/.test(e.path)) return { value: JSON.stringify(PERSO) }
    if (!e.path.endsWith('.json')) throw new Error(`lecture interdite : ${e.path}`)

    return { value: JSON.stringify(fiches[Number(/(\d+)\.json$/.exec(e.path)?.[1])]) }
  })
  on('env.get', (_, e) => ({ value: ({ OS: ordinateur.os, LANG: langue.code, USERPROFILE: 'C:\\Users\\lea', CLAUDE_CODE_HOST_SESSION_ID: id === 'a' ? 'local_moi' : undefined } as Record<string, string | undefined>)[e.name] }))
  on('process.open', () => ({ value: { token: 'lecteur' } }) as never)
  on('process.send', (_, e) => {
    bruits.push(`sons/${/\|(.+)\n/.exec(String((e as { text?: string }).text))?.[1]}.wav`)

    return { value: undefined } as never
  })
  on('theme.set', (_, e) => {
    styles.push(e.style)
    vitres.push((e.backdrop as { glass?: { blur?: number } } | undefined)?.glass?.blur)
    poses.push(String((e.backdrop as { scene?: string } | undefined)?.scene))

    return { value: { isDrawn: true, requestId: 't' } }
  })
  on('theme.clear', () => {
    poses.push('normal')

    return { value: { isDrawn: true, requestId: 't' } }
  })

  return poses
}

/** Les fichiers de la personne, et ses dossiers qui existent. */
export const disque = new Map<string, { texte: string; quand: number }>()
export const dossiers = ['C:\\Users\\lea\\Downloads', 'C:\\Users\\lea\\Documents']

/** Les bruits demandés, et l'habit des messages de chaque thème posé. */
export const bruits: string[] = []
export const styles: unknown[] = []

/** Le flou de chaque thème posé. */
export const vitres: unknown[] = []

/** Les panneaux ouverts depuis le début du test. */
export const ouvertes: string[] = []

export const depart = (cwd: string) => ({ cwd, surface: 'desktop', isInteractive: true }) as const
export const JEU = 'C:\\Users\\lea\\Le Grand Menage'
export const fiche = (sessionId: string, name: string, cwd: string, status = 'idle', statusUpdatedAt = 1): Fiche => ({ sessionId, name, cwd, status, statusUpdatedAt })

// --- Le tableau de bord du bord droit.

/** La session à moitié pleine ; rien sur la semaine. */
const LIMITES = { quand: 5, liste: [{ kind: 'five_hour', percentUsed: 50, resetsAt: '2027-01-01T12:00:00Z' }] }
type Ecran = { findAll: (q: never) => Promise<{ text: string }[]>; resize: (t: never) => Promise<void> }

/** Les textes que montre un dessin, le compteur si on ne dit rien. */
export const lus = async (ui: unknown, dans = 'compteur') => (await (ui as Ecran).findAll({ type: 'Text', in: dans } as never)).map(x => x.text)

/** Donne sa taille au dessin des infos, comme l'app : en cellules entières. */
export const etendre = (ui: unknown, l: number, h: number) => (ui as Ecran).resize({ columns: Math.round(l), rows: Math.round(h), in: 'compteur' } as never)

/** Un magasin où ces infos sont affichées. */
export const avecInfos = (infos: readonly string[], plus: readonly (readonly [string, unknown])[] = []) => new Map<string, unknown>([['limites', LIMITES], ['reglages', { infos }], ...plus])
