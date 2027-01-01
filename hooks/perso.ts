import type { EngineInterface } from 'claude-code'

import type { Connu } from './projets'

/** Ce qui est propre à une personne, hors du mod : `~/.claude/code-companion.json`, facultatif. */
export type Perso = { projets: Connu[]; /** Prévenir Claude que les messages sont dictés. */ dictee: boolean }

export async function maisonDe($: EngineInterface) {
  return ((await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME')) ?? '').replace(/\\/g, '/')
}


export function lirePerso(texte: string): Perso {
  const vide: Perso = { projets: [], dictee: false }

  try {
    const lu = JSON.parse(texte) as { projets?: unknown; dictee?: unknown }
    const projets = (Array.isArray(lu.projets) ? lu.projets : []).flatMap((p: { cle?: unknown; nom?: unknown; motif?: unknown; ambiance?: unknown }): Connu[] => {
      if (typeof p?.nom !== 'string' || p.nom === '') {
        return []
      }

      return [{ cle: typeof p.cle === 'string' ? p.cle : p.nom.toLowerCase(), nom: p.nom, motif: new RegExp(typeof p.motif === 'string' ? p.motif : p.nom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ...(typeof p.ambiance === 'string' && { ambiance: p.ambiance }) }]
    })

    return { projets, dictee: lu.dictee === true }
  } catch {
    // Pas de fichier, ou mal écrit : rien de personnel.
    return vide
  }
}

export async function chargerPerso($: EngineInterface): Promise<Perso> {
  const maison = await maisonDe($)

  try {
    return lirePerso(maison === '' ? '' : await $.fs.read(`${maison}/.claude/code-companion.json`))
  } catch {
    return lirePerso('')
  }
}
