// Quel projet : son nom vient du dossier ouvert, chez n'importe qui. Un fichier personnel, facultatif, nomme ceux
// dont le dossier ne porte pas le bon nom : voir `perso.ts`.

export type Projet = {
  cle: string
  /** Vide quand la discussion n'est dans aucun projet. */
  nom: string
  ambiance?: string
}

export const AUCUN: Projet = { cle: 'autre', nom: '' }

/** Un projet nommé par la personne ; `motif` le reconnaît dans le dossier, ou dans le nom de la discussion. */
export type Connu = Projet & { motif: RegExp }

/** Des dossiers fourre-tout : leur nom n'est pas celui d'un projet. */
const FOURRE_TOUT =
  /^(projets?|projects?|documents?|desktop|bureau|downloads|t[ée]l[ée]chargements|dev|code|src|repos?|git|github|workspace|home|users|tmp|temp|scratch.*)$/i

function duDossier(dossier: string): Projet {
  const chemin = dossier.replace(/\\/g, '/').replace(/\/+$/, '').replace(/\/\.claude\/worktrees\/.*$/, '')
  const nom = chemin.split('/').at(-1) ?? ''
  const estPersonnel = /^([a-z]:)?\/(users|home)\/[^/]+$/i.test(chemin)

  if (nom === '' || /^[a-z]:$/i.test(nom) || estPersonnel || FOURRE_TOUT.test(nom) || /\/scratch-workspaces\//.test(chemin)) {
    return AUCUN
  }
  const lisible = nom.replace(/[-_]+/g, ' ').trim()

  return { cle: `d:${nom.toLowerCase()}`, nom: lisible.charAt(0).toUpperCase() + lisible.slice(1) }
}

/** Le dossier d'abord, puis le nom de la discussion : `C:\Projets` seul ne dit pas lequel. */
export const projetDe = (dossier: string, nom: string, connus: readonly Connu[] = []): Projet =>
  connus.find(p => p.motif.test(dossier)) ?? connus.find(p => p.motif.test(nom)) ?? duDossier(dossier)
