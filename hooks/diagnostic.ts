// « Ça ne marche pas chez moi » : ce que le mod voit de l'ordinateur, en quelques lignes à recopier.
// Jamais un nom de projet, un chemin, un message ni l'adresse d'un widget.
import { atom, read } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import { dureeFine } from './chiffres'
import { langueActuelle, trActuel } from './etat'
import { jouerSon } from './haut-parleur'
import { DE_BASE, FORME_REGLAGES, VOLUMES } from './reglages'
import { pannesDe } from './secours'
import { lireTelephone } from './telephone'

// Le moteur veut chaque atome écrit dans le fichier qui s'en sert.
const reglages = atom({ plugin: 'code-companion', key: 'reglages' } as const, DE_BASE, { shape: FORME_REGLAGES })
const limites = atom({ plugin: 'code-companion', key: 'limites' } as const, { quand: 0, liste: [] }, { shape: 'limites-1' })

/** La place au-dessus de la barre de texte, au dernier dessin ; `null` si l'app ne l'a jamais demandé. */
let place: { l: number; h: number } | null = null
export const noterPlace = (l: number, h: number) => {
  place = { l, h }
}

async function essayer(quoi: () => Promise<unknown>): Promise<string> {
  try {
    await quoi()

    return ''
  } catch (erreur) {
    // Une erreur peut citer un dossier de la personne : son type suffit.
    return erreur instanceof Error ? erreur.name : '?'
  }
}

export async function diagnostiquer($: EngineInterface): Promise<string> {
  const tr = await trActuel($)
  const langue = await langueActuelle($)
  const r = await read($, reglages)
  const maintenant = await $.clock.now()
  const pannes = await pannesDe($)
  const derniere = pannes.at(-1)
  const lignes: string[] = []
  const conseils: string[] = []
  const dire = (estBon: boolean, texte: string, conseil = '') => {
    lignes.push(`${estBon ? '✓' : '✗'} ${texte}`)
    if (!estBon && conseil !== '') conseils.push(`→ ${conseil}`)
  }
  let version = '?'
  await essayer(async () => {
    version = String((JSON.parse(await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`)) as { version?: unknown }).version)
  })
  const surfaces = await $.session.surfaces()
  const estBureau = surfaces.includes('desktop')
  dire(estBureau, estBureau ? tr('Ouvert dans l’app de bureau') : tr('Pas ouvert dans l’app de bureau'), tr('Claude se dessine seulement dans l’onglet Code de Claude Desktop.'))
  dire(r.bot, r.bot ? tr('Claude est affiché') : tr('Claude est caché dans les réglages'), tr('Tape /reglages et remets-le.'))

  if (estBureau) {
    const assez = place !== null && place.h >= 6
    dire(assez, place === null ? tr('L’app n’a pas encore demandé son dessin') : tr('Place au-dessus de la barre : {l} sur {h}', { l: Math.round(place.l), h: Math.round(place.h) }), place === null ? tr('Ferme la discussion et rouvre-la.') : tr('Agrandis la fenêtre : il lui faut plus de hauteur.'))
    dire(derniere === undefined, derniere === undefined ? tr('Son dessin n’est jamais tombé') : tr('Son dessin est tombé {n} fois, la dernière il y a {temps} : {raison}', { n: pannes.length, temps: dureeFine(maintenant - derniere.quand, langue), raison: derniere.pourquoi }), tr('L’ordinateur est très occupé. Il revient tout seul ; pour l’aider, choisis les mouvements légers dans /reglages.'))
  }
  const volume = VOLUMES[r.bruits]
  const son = volume > 0 ? await essayer(() => jouerSon($, 'pique', volume)) : ''
  dire(son === '', volume === 0 ? tr('Bruits éteints dans les réglages') : son === '' ? tr('Un bruit vient de partir : tu l’as entendu ?') : tr('Les bruits ne partent pas ({raison})', { raison: son }))
  const memoire = await essayer(async () => {
    await $.store.set('essai', maintenant)
    if ((await $.store.get('essai')) !== maintenant) throw new Error()
    await $.store.delete('essai')
  })
  dire(memoire === '', memoire === '' ? tr('Il retient tes réglages') : tr('Il n’arrive pas à retenir tes réglages ({raison})', { raison: memoire }))
  const aLimites = (await read($, limites)).liste.length > 0
  lignes.push(aLimites ? `✓ ${tr('Limites d’utilisation reçues')}` : `· ${tr('Pas encore de limites d’utilisation : elles arrivent après un message, avec un abonnement')}`)
  const t = lireTelephone(await $.store.get('telephone'))

  if (t.estAllume) {
    dire(t.souci === '', t.souci === '' ? tr('Téléphone branché') : tr('Le dernier envoi au téléphone a raté'), tr('Tape /telephone pour savoir pourquoi.'))
  }

  const systeme = (await $.env.get('OS')) ?? tr('Mac ou Linux')

  return [[`${$.plugin.name} ${version}`, systeme, langue].join(' · '), ...lignes, ...conseils, tr('Rien ici ne nomme tes projets : tu peux copier ces lignes et les envoyer.')].join('\n')
}
