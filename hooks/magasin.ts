// Le magasin est commun à toutes les discussions ouvertes : deux d'entre elles peuvent écrire en même temps.
import type { EngineInterface } from 'claude-code'

/** Écrit sous une clé que d'autres discussions changent aussi : on recommence tant qu'une autre est passée devant. */
export async function echanger<V>($: EngineInterface, cle: string, lire: (v: unknown) => V, change: (v: V) => V): Promise<{ avant: V; apres: V } | null> {
  for (let essai = 0; essai < 6; essai++) {
    const { value, version } = await $.store.get(cle, { isVersioned: true })
    const avant = lire(value)
    const apres = change(avant)

    if (apres === avant || (await $.store.set(cle, apres, { ifVersion: version })).isSet) {
      return { avant, apres }
    }
  }

  return null
}
