import type { Avis, Effort, Temperament } from '../types'
import { type Parlee, remplir, traduire } from './langues'
import { court, type Hasard, tirer } from './paroles'
import { auCaractere, DIRES } from './dires'
import { TEMPERAMENTS } from './temperaments'

type Reaction = { phrases: readonly string[]; pose?: NonNullable<Avis['pose']>; /** Passe même s'il vient de parler. */ estForte?: true }

// Ce qui est entre accolades est remplacé : {projet}, {fichier}, {nom}.
export const REACTIONS = {
  erreur: {
    phrases: [
    'C’était pas moi. C’était l’autre bot. Celui qui me ressemble.', 'Oups. On dira que c’était un test.', 'Ça, c’était pas prévu. J’efface ma tête de vainqueur.', 'Erreur ? Non non, expérience.', 'Je recommence. Personne n’a rien vu.',
    'Le fil rouge. Il fallait couper le fil bleu.',
    'Tu n’as rien vu. On est d’accord ?',
    'Raté. Mais avec beaucoup de style.',
    'On apprend de ses erreurs. Je deviens très savant.',
    'Pas grave, ça arrive aux meilleurs. Donc à nous.',
    'Plan B ! Il y a un plan B ?',
  ],
  },
  testsOk: { phrases: [
    'Tous les tests passent ! Je suis un génie.', 'Vert partout. Je savoure. J’en mettrais sur une tartine.', 'Les tests passent. Je suis aussi surpris que toi.',
    'Zéro erreur. Prenez une photo.',
    'Tout est vert ! On dirait un pré.',
    'Ça passe ! Ne touche plus à rien. Ne respire plus.',
    'Tout passe ! On a bien le droit de se taper dans la patte.',
  ], pose: 'fini', estForte: true },
  testsKo: { phrases: [
    'Les tests râlent. Moi aussi. On a monté une chorale.', 'Du rouge. Ça jure avec ma couleur. Je corrige.', 'Un test a échoué. Je lui parle.',
    'Le test a tort. Bon, non. C’est moi.',
    'Rouge ! Comme ton thème, mais en moins joli.',
    'Ce test a un problème personnel avec moi.',
    'Pas de panique. Il faut bien casser des œufs.',
  ], pose: 'sonne', estForte: true },
  commit: { phrases: [
    'C’est rangé, avec une étiquette. J’ai tiré la langue pour l’écrire.', 'Commit fait. On ne peut plus nier.', 'Gravé dans l’histoire de {projet}.',
    'Sauvegardé. Tu dormiras mieux.',
    'Un petit commit pour l’homme…',
    'Dans la boîte ! Avec un joli nœud.',
  ], pose: 'fini' },
  push: { phrases: [
    'Et hop, en ligne ! J’ai agité mon mouchoir jusqu’au bout.', 'Envoyé ! Plus de retour en arrière. Enfin, si.', '{projet} vient de prendre l’air.',
    'Bon voyage, petites lignes !',
    'C’est parti ! J’ai une petite larme.',
    'En ligne ! Si ça casse, j’étais en vacances.',
    'Ils grandissent si vite, ces commits.',
  ], pose: 'fini', estForte: true },
  memeFichier: { phrases: [
    '{fichier} et moi, on se connaît bien.', 'Encore {fichier} ? On va finir par se marier.', '{fichier}, sixième round. Ou septième.',
    '{fichier} demande une pause. Moi aussi.',
    'On emménage ensemble, {fichier} et moi.',
    '{fichier} va porter plainte.',
  ] },
  long3: { phrases: [
    'C’est un gros morceau. Je mâche bien avant d’avaler.', 'Toujours là. Toujours en train de faire des trucs.', 'Tu peux aller chercher un café. Et le boire. Et laver la tasse.',
    'Je prends le chemin panoramique.',
    'Étire-toi un peu, pendant ce temps.',
    'Ça avance ! Lentement, mais avec élégance.',
  ] },
  long10: { phrases: [
    'Dix minutes. J’ai vieilli.', 'Prends aussi un goûter, avec le café.', 'Je vois le bout. Non, c’était un reflet.',
    'Lève-toi, marche un peu. Je garde la maison.',
    'Tu es encore là ? Ça me touche.',
    'J’ai fini une saison complète. De quoi, je ne sais plus.',
  ] },
  long30: { phrases: [
    'Trente minutes. Dis à ma famille que je l’aime.', 'Je crois que j’habite ici, maintenant.',
    'Mes pattes ont pris racine.',
    'Merci de ta patience. Je t’en dois une. Ou trente.',
    'À ce stade, c’est une relation sérieuse.',
  ] },
  interrompu: { phrases: [
    'Bon. Je pose mes outils. Surtout, ne marche pas dessus.', 'Ah. D’accord. J’étais lancé, pourtant.', 'Stop ? OK, stop. Je fais très bien la statue.', 'Je m’arrête. Mais j’avais une super idée.',
    'J’allais justement avoir fini. Dans une heure.',
    'Coupé en plein élan. Quelle violence.',
    'D’accord, on change. C’est toi qui décides.',
  ], pose: 'pique', estForte: true },
  panne: { phrases: [
    'Quelque chose a cassé, et c’est pas chez moi.', 'Panne sèche. Une petite poussette, et je redémarre.',
    'Ce n’est pas toi, c’est le réseau.',
    'Oups, plus de son, plus d’image.',
    'On souffle dessus, et on réessaie. Ça marche avec les cartouches.',
  ], pose: 'sonne', estForte: true },
  resume: { phrases: [
    'Attends… on parlait de quoi ?', 'J’ai tout résumé. J’espère n’avoir rien oublié.', 'Ma tête était pleine. J’ai fait le tri.',
    'J’ai gardé les bons moments. Ça fait un joli petit album.',
    'Grand ménage ! J’ai jeté les virgules.',
    'Rappelle-moi ton prénom ? Je plaisante. Presque.',
  ], pose: 'sonne', estForte: true },
  limite60: { phrases: [
    '{nom} : plus de la moitié de mangée.', '{nom} à l’orange. Je mâche moins vite.',
    '{nom} : on a bien mangé, on ralentit un peu ?',
    '{nom} fond comme une glace au soleil.',
  ], estForte: true },
  limite85: { phrases: [
    '{nom} presque vide ! On respire, on respire.', '{nom} dans le rouge. Choisis bien tes mots.',
    '{nom} : il reste des miettes. Partageons.',
    '{nom} bientôt à sec. Garde le meilleur pour la fin.',
    'Vite, les questions importantes ! {nom} se vide.',
  ], pose: 'sonne', estForte: true },
  limite0: { phrases: [
    '{nom} remise à zéro. On est riches !', 'Le plein est fait, les vitres sont propres. On repart !',
    '{nom} : buffet à volonté, deuxième service !',
    'Jauge toute neuve. Ne la mange pas d’un coup.',
  ], pose: 'fini', estForte: true },
  retour: { phrases: [
    '{projet} ! Ça faisait longtemps.', 'Tiens, {projet}. J’ai dû épousseter.', '{projet} t’attendait. Moi aussi.',
    '{projet} ! Viens là que je te regarde.',
    'On reprend {projet} ? J’avais gardé ta place.',
    'Ah, {projet}. On disait « à demain », je crois.',
  ], estForte: true },
  effortMoins: { phrases: ['Moins d’effort ? Je sors les lunettes de soleil.', 'Ah, on souffle un peu. Mes pattes te remercient, une par une.', 'On baisse le feu. Ça mijote.'], estForte: true },
  effortPlus: { phrases: ['On passe la vitesse au-dessus ! Tenez bien vos chapeaux !', 'Plus d’effort ? Attends, je m’échauffe.', 'Tu veux du sérieux ? Je remonte mes manches. Imaginaires.'], estForte: true },
  effortMax: { phrases: ['Effort maximum ? Dis adieu à mon antenne.', 'À fond ? D’accord. Recule un peu.', 'Tout à fond ! C’est un grand jour.'], pose: 'pique', estForte: true },
  petitCache: { phrases: ['Allez, toi, à la sieste !', 'Je le range dans ma poche.', 'Hop, caché. Il adore ça.', 'Et un au lit. Quel calme. Il me manque déjà.'], estForte: true },
  petitsVisibles: { phrases: ['Allez, sortez de là !', 'Les revoilà. Ma migraine aussi.', 'Récréation ! Pas tous en même temps sur l’antenne !', 'Ils ont grandi, non ? Non.'], estForte: true },
  petitArrive: { phrases: ['Oh, un petit nouveau ! Il sent encore le carton.', 'La famille s’agrandit. Il va falloir rallonger la barre.', 'Je l’ai formé moi-même. Désolé d’avance.', 'Encore un qui a mes yeux.'] },
  petitAttend: { phrases: ['Un petit a besoin de toi. Il fait ses grands yeux, prépare-toi.', 'Ça lève la patte, à côté de moi.', 'Le petit orange te cherche.', 'Va voir le petit. Il n’ose pas demander.'], estForte: true },
  petitFini: { phrases: ['Le petit a fini ses devoirs !', 'Il a fini tout seul. Je pleure un peu.', 'Un petit a fini. Il tient ça de moi.', 'Et voilà, il rentre à la maison.'], pose: 'fini' },
  revoila: { phrases: [
    'Ah, te revoilà ! J’allais coller des affiches.', 'Tu m’as manqué. Un peu. Bon, j’ai fait un dessin de toi.', 'J’ai gardé la barre pendant ton absence.',
    'J’ai presque appris à faire du café. Presque.',
    'Te revoilà ! J’ai fait comme si je travaillais.',
    'Tu as bien mangé ? Bien dormi ? Allez, au travail.',
  ], estForte: true },
  rafale: { phrases: [
    'Une à la fois ! Je n’ai qu’une antenne, et elle est à sens unique !', 'Doucement, j’ai deux bras. Courts.', 'Tu écris plus vite que je lis.',
    'Je vais avoir besoin d’une deuxième tête.',
    'Respire entre deux messages. Moi, je ne respire pas.',
    'Pitié, mon antenne sature !',
  ], estForte: true },
  nuit: { phrases: [
    'Il est tard. On devrait dormir, tous les deux.', 'Encore debout ? Moi c’est normal, je suis un robot.', 'À cette heure-ci, les bugs sont des chauves-souris.',
    'Encore un petit truc, et au lit. Promis ?',
    'La nuit porte conseil. Et fait des cernes.',
    'Le code sera encore là demain. Toi, repose-toi.',
  ], estForte: true },
  lundi: { phrases: [
    'Lundi matin. Courage, humain.', 'C’est lundi. Je compatis, à ma façon.',
    'Lundi. Même mon antenne est à moitié levée.',
    'Nouvelle semaine, nouveaux bugs !',
  ], estForte: true },
  vendredi: { phrases: [
    'C’est vendredi soir, et tu es là ? Respect.', 'Presque le week-end. On ne casse rien, d’accord ?',
    'Rien de risqué un vendredi soir. C’est la loi.',
    'Et après, on se repose. Toi, surtout.',
  ], estForte: true },
  nouvelAn: { phrases: [
    'Bonne année ! Ma résolution : moins de bugs.', 'Bonne année ! Je vise 4K, cette fois.',
    'Nouvelle année, même barre, même bot. Bonne année !',
  ], pose: 'fini', estForte: true },
  amour: { phrases: [
    'Joyeuse Saint-Valentin. Je t’offre une virgule.',
    'Tu es mon humain préféré. Ne le dis pas aux autres.',
    'Des roses ? J’ai mieux : un fichier bien rangé.',
  ], estForte: true },
  poisson: { phrases: [
    'J’ai tout effacé. Poisson d’avril !',
    'Tu as un poisson dans le dos. Et un bug devant.',
  ], estForte: true },
  halloween: { phrases: [
    'Bouh ! Je suis déguisé en code propre.',
    'Des bonbons, ou je remets le bug !',
    'Un fantôme dans la machine ? C’est juste moi.',
  ], estForte: true },
  noel: { phrases: [
    'Joyeux Noël ! J’ai mis l’antenne au sapin.',
    'Ho ho ho ! J’ai été sage, regarde mes tests.',
    'Joyeux Noël ! Ton cadeau, c’est moi.',
  ], pose: 'fini', estForte: true },
} as const satisfies Record<string, Reaction>

export type Genre = keyof typeof REACTIONS

const REMPLACE = /\{(\w+)\}/g

/** La remarque et sa pose ; une phrase à trou dont on n'a pas le mot est laissée de côté. */
export function reagirA(genre: Genre, mots: Readonly<Record<string, string>>, recentes: readonly string[], hasard: Hasard, temperament: Temperament = 'normal', langue: Parlee = 'fr'): Omit<Avis, 'n'> & { /** La phrase d'origine, pour ne pas la redire. */ modele: string } {
  const r: Reaction = REACTIONS[genre]
  const { reactions } = DIRES[temperament]
  const { part } = TEMPERAMENTS[temperament]
  const possibles = (phrases: readonly string[]) => phrases.filter(p => [...p.matchAll(REMPLACE)].every(([, mot = '']) => (mots[mot] ?? '') !== ''))
  const modele = tirer(auCaractere(possibles(reactions[genre] ?? []), possibles(r.phrases), part, hasard), recentes, hasard)
  const courts = Object.fromEntries(Object.entries(mots).map(([cle, mot]) => [cle, court(mot, 26)]))

  return { modele, texte: remplir(traduire(langue, modele), courts), ...(r.pose !== undefined && { pose: r.pose }) }
}

export const estForte = (genre: Genre) => (REACTIONS[genre] as Reaction).estForte === true

const TESTS = /\b(?:pytest|vitest|jest|(?:npm|pnpm|yarn|bun|cargo|go|dotnet|deno|plugin)(?: run)? test)\b/i
const ROUGE = /\b[1-9]\d* (?:fail(?:ed|ures?|ing)?|échecs?|échoués?)\b/i

/** Ce que mérite le résultat d'un outil, s'il mérite quelque chose. */
export function genreDe(outil: string, commande: string, aEchoue: boolean, sortie: string): Genre | null {
  if (outil === 'Bash' || outil === 'PowerShell') {
    if (TESTS.test(commande)) {
      return aEchoue || ROUGE.test(sortie) ? 'testsKo' : 'testsOk'
    }

    if (!aEchoue && !commande.includes('--dry-run')) {
      if (/\bgit\b[^|;&\n]*\bpush\b/.test(commande)) return 'push'
      if (/\bgit\b[^|;&\n]*\bcommit\b/.test(commande)) return 'commit'
    }
  }

  return aEchoue ? 'erreur' : null
}

/** Ce que ce moment a de particulier. Seulement des dates connues un peu partout. */
export function momentDe(d: Date): Genre | null {
  const jour = `${d.getMonth() + 1}-${d.getDate()}`
  const fete = ({ '1-1': 'nouvelAn', '2-14': 'amour', '4-1': 'poisson', '10-31': 'halloween', '12-24': 'noel', '12-25': 'noel' } as const)[jour]

  if (fete !== undefined) return fete
  const h = d.getHours()

  if (h < 5) return 'nuit'
  if (d.getDay() === 1 && h < 12) return 'lundi'

  return d.getDay() === 5 && h >= 18 ? 'vendredi' : null
}

const NIVEAUX = ['low', 'medium', 'high', 'xhigh', 'max'] as const satisfies readonly Effort[]

/** Un niveau que le bot ne connaît pas vaut le niveau moyen. */
export const effortDe = (v: unknown): Effort => NIVEAUX.find(n => n === v) ?? 'medium'

/** Ce qu'il dit quand tu changes l'effort ; rien la première fois. */
export function changementEffort(avant: Effort | null, apres: Effort): Genre | null {
  if (avant === null || avant === apres) {
    return null
  }

  return apres === 'max' ? 'effortMax' : NIVEAUX.indexOf(apres) > NIVEAUX.indexOf(avant) ? 'effortPlus' : 'effortMoins'
}

const palierDe = (pourcent: number) => (pourcent >= 85 ? 85 : pourcent >= 60 ? 60 : 0)

/** Le seuil franchi depuis la dernière fois. `paliers` garde le dernier connu ; le premier relevé ne dit rien. */
export function seuilFranchi(paliers: Map<string, number>, sorte: string, pourcent: number): Genre | null {
  const avant = paliers.get(sorte)
  const palier = palierDe(pourcent)
  paliers.set(sorte, palier)

  if (avant === undefined || palier === avant) {
    return null
  }

  return palier > avant ? (palier === 85 ? 'limite85' : 'limite60') : palier === 0 ? 'limite0' : null
}
