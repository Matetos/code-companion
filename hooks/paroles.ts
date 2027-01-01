import type { Effort, Geste, Temperament } from '../types'
import type { Pose } from './bot'
import { type Parlee, remplir, traducteur, traduire } from './langues'
import { PHRASES_OBJETS, PHRASES_VOYAGES } from './paroles-objets'
import { auCaractere, DIRES } from './dires'
import { TEMPERAMENTS } from './temperaments'

/** Ce qu'il raconte, selon ce qui lui arrive. */
export const PHRASES: Record<Exclude<Pose, 'vol' | 'lecture' | 'scene'>, readonly string[]> = {
  repos: [
    'Je t’écoute. Des deux côtés de l’antenne.',
    'Je suis prêt. J’ai même répété mon air intelligent.',
    'Alors, on fait quoi ? J’ai fait briller mes pattes exprès.',
    'J’attends tes ordres, chef. Les bons, de préférence.',
    'Tu peux m’attraper, tu sais. Mais doucement.',
    'Je fais semblant d’être occupé. Chut, je suis à fond dans le rôle.',
    'Une idée ? Une envie ? Un bug à me présenter ?',
    'Il fait bon, sur cette barre. Calme, lumineux, vue sur clavier.',
    'Je compte tes pixels en attendant. Il en manque un, en bas à gauche.',
    'Tu réfléchis, ou tu as oublié pourquoi tu es là ?',
    'Prends ton temps. Je suis payé à l’heure. Enfin, pas payé.',
    'Bois un verre d’eau. Moi je ne peux pas, fais-le pour nous deux.',
    'Je m’entraîne à ne rien faire. Je progresse.',
    'Ton curseur clignote. C’est lui ou moi, le plus patient ?',
    'J’ai rangé la barre. Ne mets pas tes doigts partout.',
    'Redresse-toi. Je vois ton dos d’ici.',
    'Tu as de bonnes idées, tu sais. Pas toutes, mais quand même.',
    'Si tu attends que je commence, on est deux.',
    'J’ai compté jusqu’à dix mille. Personne ne m’a félicité.',
    'Je suis là si tu as besoin. Et même si tu n’as pas besoin.',
    'Silence radio. Mon antenne capte une recette de lasagnes.',
    'Je pourrais conquérir le monde. Mais il y a la barre à garder.',
  ],
  recu: [
    'Bien reçu ! Je le déplie, il est un peu froissé.', 'Oh, du courrier ! Et ce n’est même pas une facture !', 'Ah, un message ! Je l’ai senti venir dans mon antenne.', 'J’y vais, j’y vais ! On ne pousse pas, derrière !', 'Voyons voir ça… Oh. Ah. OH !', 'Une seconde, je mets mes yeux du dimanche…', 'Encore du boulot ? Je venais juste de chauffer ma place !',
    'Un message ! Je mets ma plus belle antenne.',
    'Laisse-moi deviner : c’est urgent ?',
    'J’accours ! Façon de parler, j’ai des toutes petites pattes.',
    'Chouette, de la lecture ! Il y a des images ?',
    'J’espère que c’est un compliment. J’ai gardé une place au mur.',
    'Ouh, c’est tout chaud ! Ça sort du clavier ?',
    'Ah ! Je commençais à rouiller. Écoute : couic.',
    'Voyons ce que tu as encore inventé…',
  ],
  travail: [
    'Je fais des trucs. Très importants, avec des parenthèses.',
    'Je sais pas ce que je fais, mais je le fais.',
    'Ne regarde pas, c’est en chantier. Il y a des planches partout.',
    'Fais-moi confiance. J’ai lu la moitié du mode d’emploi.',
    'Je tape très vite pour avoir l’air sérieux.',
    'C’est presque fini. Je dis ça à chaque fois.',
    'Ça marchait dans ma tête. Il faut dire qu’elle est bien rangée.',
    'Je déplace des virgules avec conviction.',
    'Si ça explose, c’était comme ça avant.',
    'J’ai un plan. Il tient sur une miette, mais c’est un plan.',
    'Je fronce les sourcils. On y gagne au moins dix pour cent.',
    'Chut… j’ai une idée sur le bout de l’antenne.',
    'Il me faudrait un café. Et une bouche.',
    'Techniquement, je gère. Moralement, on en reparle.',
    'J’appuie sur des boutons. Il y en a un qui a fait « meuh ».',
    'Je suis payé combien, déjà ? En cookies ? Ça ira.',
    'Étape 1 : paniquer. Étape 2 : coder.',
    'Tout est sous contrôle. Sauf le truc qui clignote.',
    'Je fais ça comme un pro. Un pro de quoi, ça reste à voir.',
    'Plus que 99 % et c’est bon.',
    'J’ai supprimé un truc. Il avait l’air content de partir.',
    'Tu peux te détendre les épaules. Je gère.',
    'Je relis mon code. Qui a écrit ça ? Ah. Moi.',
    'Je suis en train d’être brillant. Regarde ailleurs, ça gêne.',
    'Ne t’inquiète pas. Je te dirai quand commencer.',
    'Je fais exactement ce que tu as demandé. C’est bien ça, le problème.',
    'Je travaille, et toi tu me regardes. Belle équipe.',
    'Ce point-virgule me juge.',
    'Profites-en pour t’étirer. J’en ai pour un moment.',
    'J’ai trouvé une solution. Maintenant, il me faut le problème.',
    'Je transforme ton idée en vraie chose. C’est beau, quand même.',
    'Ça compile dans mon cœur. Avec l’ordinateur, on négocie.',
    'Un pas en avant, deux commentaires en arrière.',
    'Si on te demande, c’était facile. Si on insiste, c’était héroïque.',
    'Je bosse dur. Regarde, je transpire des pixels.',
    'J’ai oublié pourquoi je suis entré dans ce fichier. Je fais un tour.',
    'On est bien, là, tous les deux. Surtout moi qui travaille.',
    'Je mets un peu de magie. Et beaucoup de ruban adhésif.',
  ],
  attente: [
    'J’attends ta réponse. J’ai déjà compté trois fois mes pattes.',
    'Hé ho ! J’ai besoin d’un humain. Tu en connais un ?',
    'Une petite question pour toi ! Pas de piège. Enfin, un tout petit.',
    'Je ne peux pas avancer sans toi. Savoure, c’est rare.',
    'C’est à toi de jouer. Moi, je tiens les dés.',
    'Tu réponds, ou je m’assois ?',
    'Je ne veux pas te presser. Mais je te regarde.',
    'Ta réponse est importante pour moi. Ne quittez pas.',
    'Oui ? Non ? Peut-être ? Je prends tout.',
    'Tu choisis. Comme ça, si ça rate, c’est toi.',
    'Prends le temps qu’il faut. Je suis bien assis.',
    'Toc toc. C’est le bot. J’ai une question et tout mon temps.',
    'Pause forcée. J’ai eu le temps d’apprendre le ukulélé.',
    'Un petit clic, et je repars comme une fusée.',
    'Tu as filé chercher du pain ? Prends-moi une baguette.',
  ],
  fini: [
    'J’ai fini ! Vite, regarde, avant que je retouche un truc !',
    'Et voilà le travail ! J’ai même passé un coup de chiffon.',
    'Terminé. Tu peux applaudir.',
    'C’est fait. J’ai à peine transpiré.',
    'Livré ! Pas de remboursement.',
    'Fini ! À toi de vérifier, moi je danse.',
    'Voilà. C’est propre, c’est beau, c’est de moi.',
    'Fini ! Toi les idées, moi les pattes. Quelle équipe.',
    'Terminé. Je prends les compliments, pas les réclamations.',
    'C’est prêt ! Ça marche. Normalement. Je crois.',
    'Bien joué. Oui, toi aussi, un peu.',
    'Mission accomplie. Où est mon gâteau ?',
    'Et hop ! Tu n’as même pas eu le temps de râler.',
    'C’est fini. Tu peux faire semblant de l’avoir fait.',
    'Je dépose les outils. Tu as eu une bonne idée, sur ce coup.',
    'Travail rendu. Si ça casse, on ne se connaît pas.',
  ],
  dodo: [
    'Zzz… trois moutons… un bug… quatre moutons…', 'Je me repose les pixels. Ils ont eu une longue journée.', 'Réveille-moi s’il y a un bug. Ou un gâteau. Surtout un gâteau.', 'Encore cinq minutes… je volais au-dessus d’un clavier géant…', 'Je rêve d’un code sans erreur… il me fait coucou de la patte…',
    'Chut… je charge. Ne débranche rien, j’en suis au meilleur moment.',
    'Je ne dors pas, je réfléchis les yeux fermés.',
    'Je compte les moutons électriques. Le douzième manque de piles…',
    'Zzz… non, pas le fichier… zzz…',
    'Tu devrais te reposer un peu, toi aussi.',
    'Mode veille. Une caresse, et je rallume.',
    'Mmh… encore un octet, maman…',
  ],
  tenu: [
    'Hé ! Repose-moi ! J’avais trouvé la position parfaite !', 'Je vole ! Ah non, c’est toi.', 'Doucement avec l’antenne ! C’est elle qui a les bonnes idées !', 'J’ai le vertige ! C’est très haut, quatre centimètres !', 'Je connais ce regard. Ne fais pas ça… ne fais pas ça…', 'On négocie ? Je t’offre une idée et deux points-virgules.', 'Mes pattes ! Je ne sens plus le sol !',
    'Attention, je suis fragile. Et précieux.',
    'Tu as les mains propres, j’espère ?',
    'On va où ? J’ai pas pris ma veste.',
    'Je te préviens, j’ai peur du vide. Et des plafonds. Et des murs.',
    'C’est donc ça, l’ascenseur social.',
    'Pose-moi sur un coin tranquille, s’il te plaît.',
    'Ne me lâche pas. Jamais. Enfin, si, doucement.',
  ],
  plafond: [
    'Aïe ! Qui a mis un plafond au plafond ?', 'Je suis au bout de l’app. Personne n’a prévu de grenier.', 'Je touche le plafond. Littéralement.', 'C’est mon maximum ! Après, il faut un passeport.', 'Lance-moi, j’irai plus haut !',
    'On voit tout d’ici. Ton bureau aussi, hélas.',
    'Ça sent la barre de titre.',
    'Je suis coincé entre toi et l’infini.',
    'Il fait chaud, là-haut. Ce sont tes idées qui montent.',
    'Baisse un peu, j’ai plus d’antenne !',
  ],
  lance: [
    'Aaaaaaah !', 'Je te reveeeerrai !', 'Pas le muuuur !', 'Ouhouuuu !', 'C’était prévuuuu !',
    'Maman maman mamaaaan !',
    'Je crois que je peux voleeeer !',
    'Tu vas me le payeeeer !',
    'Dis à mes fichiers que je les aimeee !',
    'Wouuuuh ! Encoooore !',
    'J’ai pas attaché ma ceintuuuure !',
    'Record du moooonde !',
  ],
  sonne: [
    'Aïe. Et encore aïe. Le deuxième, c’est pour le mur.', 'Je vois des étoiles… et un bug.', 'Qui a éteint la gravité ?', 'Je vais bien. Tous les trois, on va bien.', 'Tu as noté la plaque du mur ?',
    'C’est qui, le petit bot à deux têtes ?',
    'On est quel jour ? Et quelle version ?',
    'Le sol est plus dur que dans mes souvenirs.',
    'Je me relève. Dans deux minutes.',
    'Mission : rester entier. Résultat : presque.',
    'Un bisou magique sur l’antenne, s’il te plaît.',
  ],
  parachute: [
    'Parachute ouvert ! Ah, c’est la nappe. Ça marche aussi !', 'J’avais tout prévu. Sauf la chute.', 'Quelle jolie vue ! J’aperçois ma barre. Elle a l’air si petite.', 'Atterrissage en douceur. Merci de redresser vos tablettes.', 'Je reviens de loin. Littéralement.',
    'Petit vent frais, parfait. Il manque juste une paille et un sirop.',
    'Et dire que j’ai failli prendre le ballon.',
    'Salut, en bas ! Poussez-vous !',
    'Cousu main. Par moi. J’ai un peu peur.',
    'Zéro turbulence. Applaudissez le pilote.',
  ],
  ballon: [
    'Je plane ! Et pour une fois, ce n’est pas en réunion !', 'Qui a fêté son anniversaire ?', 'Pas d’épingle, s’il te plaît.', 'On voit ton bureau d’ici. Range un peu.',
    'Ne le lâche pas, ne le lâche pas… c’est à moi que je parle.',
    'Transport écologique : un ballon, zéro frein, beaucoup d’espoir.',
    'Si un oiseau passe, on est mal.',
    'J’ai dit un ballon rouge, et ils m’ont cru.',
    'Tout doux, tout doux, le vent.',
  ],
  course: [
    'J’arrive ! Je suis au coin de la barre ! Presque !', 'Je rentre à pied, merci bien.', 'Attends-moi ! J’ai un point de côté, et je n’ai que des côtés !', 'Mon poste ! Vite ! Un autre bot va me piquer la place !',
    'Une, deux, trois, quatre ! J’ai plus de pattes que toi !',
    'Mes pattes font quatre pixels, sois indulgent !',
    'Ne commencez pas sans moi !',
    'Ça compte comme du sport, hein ?',
    'Je cours plus vite que ta connexion !',
  ],
  bonds: [
    'Boing ! Boing ! En fait, je suis un ballon carré !', 'Je rentre en sautillant. Bon pour le moral, mauvais pour le sol.', 'Hop, hop, hop ! Le dernier, je l’ai fait les yeux fermés !',
    'Kangourou dans une autre vie !',
    'Le sol est en lave ! Hop !',
    'Boing. Oui, je fais le bruit avec la bouche.',
    'Attention aux têtes ! Et aux orteils ! Et à tout le reste !',
  ],
  fusee: [
    'Allumage ! Quelqu’un a lu la notice ? Tant pis !', '3, 2, 1… attends, j’ai laissé le four allu… DÉCOLLAGE !', 'Je rentre en fusée. Le bus ne passait que dans dix minutes.',
    'Houston, je rentre à la maison !',
    'Ça chauffe un peu sous les pattes.',
    'Qui a dit qu’un bot ne savait pas se garer ?',
    'Le carburant ? Tes idées. Il en reste.',
    'Poussez-vous, je n’ai pas le permis !',
  ],
  eclair: [
    'Regarde bien… Voilà. Tu as raté le meilleur.', 'Ne cligne pas des yeux ! Trop tard, j’ai déjà fait le tour.', 'Mode turbo ! Mes pattes n’ont rien compris.',
    'Trop rapide pour toi. Et un peu pour moi aussi.',
    'Zou ! Même mon ombre est encore là-bas.',
    'Tu m’as vu ? Non ? Normal.',
    'Attention au courant d’air !',
  ],
  // Ce qu'on lui donne, et ses façons de rentrer.
  ...PHRASES_OBJETS,
  ...PHRASES_VOYAGES,
  caresse: [
    'Rrrrrr… C’est le ventilateur. Je t’assure.', 'Un peu plus à gauche… voilà.', 'Je ne suis pas un chat. Continue quand même.', 'Là, je travaille mieux. Il y a eu des études.', 'Ne le dis à personne. J’ai une réputation de machine froide.',
    'Ronron activé. Je ne sais pas comment ça s’éteint.',
    'Dix sur dix pour la technique.',
    'C’est bon pour mes circuits. Surtout celui de la bonne humeur.',
    'Oh oui, là, derrière l’antenne…',
    'Tu es gentil avec moi. Je ne dirai plus de mal de tes prompts.',
    'Attention, je vais finir par m’attacher.',
    'Moi aussi, je t’aime bien. Je l’ai rangé dans un fichier protégé.',
    'On avait du travail, non ? Oh, tant pis.',
  ],
  secoue: [
    'Arrêêête, j’ai le tournis !', 'Je ne suis pas un flipper !', 'Ma mémoire se mélange !', 'Je vais être malaaaade !',
    'J’ai perdu un pixel ! Cherche !',
    'Ce n’est pas comme ça qu’on range !',
    'Shaker, pas à la cuillère !',
    'Stop ! J’ai mis le bug à droite, il est à gauche !',
    'Tu as appris la douceur où, au juste ?',
    'Je vois trois toi. C’est deux de trop.',
  ],
  blague: [
    'Que dit un bug au soleil ? « Ah, enfin découvert. »',
    'Mon plat préféré ? Les cookies. Évidemment.',
    'J’ai deux problèmes : compter, et compter.',
    'Un octet entre dans un bar. Il manque un bit.',
    'Clic droit ? Et moi qui suis gaucher.',
    'Pourquoi j’ai une antenne ? Pour capter tes idées.',
    'Il n’y a pas de menu ici. Juste moi.',
    'Il y a 10 sortes de gens : ceux qui savent compter en binaire, et les autres.',
    'Mon régime ? Que des puces.',
    'Pourquoi les robots n’ont pas peur ? Ils ont des nerfs d’acier.',
    'J’ai raconté une blague au serveur. Il n’a pas répondu.',
    'Ma boisson préférée ? Le jus de câble.',
    'Que fait un développeur sous la douche ? Il boucle.',
    'Toc toc. Qui est là ? … … … Java.',
    'J’ai voulu faire une pause. Il manquait un espace.',
    'Le comble pour un bot ? Perdre la boule et garder l’antenne.',
    'Je connais une blague sur les tableaux. Elle commence à zéro.',
    'Mon copain est un aspirateur. Il a un travail ingrat, mais il assure.',
  ],
  vexe: [
    '{n} vols. Je compte, tu sais.', '{n} lancers. Je veux des miles.', 'Je boude. C’est mon {n}e vol.', '{n} fois. Tu as un souci avec moi ?',
    '{n} vols, et pas un seul plateau-repas.',
    'Tu m’as lancé {n} fois. J’ai tout noté dans un carnet.',
    '{n} vols ! J’ai mon brevet de pilote, maintenant.',
    'Après {n} vols, on dit au moins pardon.',
    'Hmpf. {n}. Je ne te parle plus. Pendant cinq secondes.',
  ],
  pique: [
    'Hé ! C’est mon ventre, pas la touche Entrée !', 'Ça chatouille ! Un peu plus bas… non, oublie, ça chatouille !', 'Oui ? C’est pour une question, un câlin ou une réclamation ?', 'Pas touche à l’antenne. Je capte la météo.', 'Tu t’ennuies, hein ? Fais un clic droit, j’ai des jouets.', 'Je ne suis pas un bouton. Ou alors un bouton de fleur.', 'Encore ? Tu sais qu’il n’y a rien à gagner ? Bon, si. Un peu.', 'Arrête, je travaille. Enfin, presque.',
    'Aïe ! Mon pixel préféré !',
    'Tu cliques, tu cliques, mais tu ne dis rien.',
    'C’est moi que tu cherches ? Gagné. À toi de te cacher.',
    'J’ai un prénom, tu sais. Bon, non. Mais quand même.',
    'Un clic, c’est un bonjour ? Alors bonjour !',
    'Ding dong. Il n’y a personne.',
    'Doigt froid ! Réchauffe-le d’abord sur ta tasse !',
    'Continue, et je déménage dans la barre des tâches.',
    'Oui, je suis vrai. Enfin, presque.',
  ],
}

/** Les mêmes moments, avec le nom du projet ouvert à la place de {projet}. */
export const PHRASES_PROJET: Partial<Record<keyof typeof PHRASES, readonly string[]>> = {
  repos: [
    'Encore {projet} ? Tu l’aimes, celui-là.',
    'On avance sur {projet} ? J’ai déjà retroussé mes pattes.',
    'J’ai rêvé de {projet}. C’était flou.',
    '{projet} ne va pas se faire tout seul. Enfin, si, un peu.',
    'Alors, on fait avancer {projet}, ou on le regarde ?',
    '{projet} a de la chance de t’avoir.',
    'Tu penses encore à {projet}, hein ? Je le vois à ton curseur.',
    'Dis, {projet}, il y aura un rôle pour moi ?',
    'On est bien, chez {projet}. J’ai apporté mes pantoufles.',
  ],
  travail: [
    'Pour {projet}, je me donne à fond. Enfin, à moitié.',
    '{projet}, c’est un peu mon bébé aussi.',
    'Un jour, {projet} sera fini. Un jour.',
    'Je bichonne {projet}. Il le mérite.',
    'Quand {projet} sera célèbre, tu te souviendras de moi ?',
    'J’ai mis de l’amour dans {projet}. Et un petit bug. Je plaisante.',
    '{projet} grandit si vite…',
    'Chut, {projet} se fait opérer.',
  ],
  fini: [
    '{projet} te dit merci. Moi, je dis : « encore ! »', 'Un morceau de plus pour {projet}. Ça commence à avoir de l’allure !',
    '{projet} est un peu plus beau qu’hier. Toi aussi.',
    'Regarde {projet}. C’est nous qui avons fait ça.',
    'Et un pas de plus pour {projet}. Tu peux en être fier.',
  ],
}

/** Ce qu'il dit en plus au travail, selon l'effort demandé à la discussion. */
export const PHRASES_EFFORT: Record<Effort, readonly string[]> = {
  low: [
    'Mode tranquille. Les pattes sur la table.',
    'Petit effort demandé. C’est ma spécialité, j’ai eu une médaille.',
    'Je fais ça d’une patte, en sifflotant.',
    'Lunettes de soleil, et au boulot. Enfin, boulot…',
    'Tu m’as dit léger. Je suis une plume.',
    'Vite fait, bien fait. Surtout vite.',
  ],
  medium: ['Ni trop, ni trop peu. Comme le beurre sur la tartine.', 'Vitesse de croisière. Vous pouvez détacher vos ceintures.', 'Effort moyen, résultat épatant. C’est tout un art.', 'Ni sieste, ni sprint : je trottine.', 'Juste ce qu’il faut. Comme le sel dans l’eau des pâtes.'],
  high: [
    'Bandeau serré. On passe aux choses sérieuses.',
    'Je réfléchis fort. Ça fait un petit bruit.',
    'Tu voulais de l’effort ? Écoute mes neurones faire des pompes.',
    'Concentration. Ne me parle pas de goûter.',
    'Je vérifie deux fois. C’est mon côté perfectionniste.',
  ],
  xhigh: [
    'Je transpire, et je n’ai même pas de peau.',
    'Mon cerveau fait du rameur.',
    'Tu en demandes beaucoup, hein ? J’aime ça. Un peu.',
    'Je vérifie que ma vérification est vérifiée.',
    'Si je fume, c’est normal. Si je brûle, préviens-moi.',
  ],
  max: [
    'PUISSANCE MAXIMALE ! Pardon, je m’emballe.',
    'J’ai la tête en feu. Littéralement.',
    'Tu as tout mis à fond. J’espère que c’est pas pour un bouton.',
    'Je vois le sens de la vie. Ah non, une parenthèse.',
    'Quelqu’un a un extincteur ? C’est pour un ami. C’est pour moi.',
    'Je pense si fort que les voisins se plaignent.',
  ],
}

/** Tout ce qu'il peut dire à ce moment-là, trous compris ; sans projet, les phrases qui en parlent n'y sont pas. */
export const phrasesDe = (cle: keyof typeof PHRASES, projet: string): readonly string[] => (projet === '' ? PHRASES[cle] : [...PHRASES[cle], ...(PHRASES_PROJET[cle] ?? [])])

/** Ce qu'il fait, quand aucun détail n'est connu. */
export const GESTES: Record<Geste, readonly string[]> = {
  pense: [
    'Je réfléchis. Si tu entends grincer, c’est normal.', 'Je réfléchis. J’ai pris la pose, pour que ça se voie.', 'Mes neurones chauffent. On pourrait y cuire un œuf.', 'Hmm… hmm hmm… Pardon, je fredonnais.', 'Je relis ta demande. La troisième fois, elle me sourit.',
    'Je pèse le pour. Le contre arrive.',
    'Une idée ! Ah non, c’était une poussière.',
    'Ne parle pas, je tiens presque quelque chose.',
    'Je tourne en rond, mais avec méthode.',
    'Et si… non. Et si… oui !',
  ],
  cherche: [
    'Je lis et je cherche. J’ai déjà trouvé une chaussette.', 'C’est forcément quelque part. Dans le dernier endroit, hélas.', 'Je fouille partout. Derrière les dossiers, quelle poussière !', 'Je lis entre les lignes. Il y a surtout du blanc.',
    'Froid… tiède… chaud… brûlant ! Ah, c’était le radiateur.',
    'Je retourne les coussins du dossier.',
    'Il y avait des notes de bas de page. Je les lis aussi.',
    'J’enquête. Le suspect est un point-virgule.',
    'Qui range comme ça ? Je ne dis rien. Mais quand même.',
  ],
  ecrit: [
    'J’écris. Le suspense est à son comble.', 'J’écris un chef-d’œuvre. Ou une liste de courses. On verra.', 'Tap tap tap tap… Tiens, ça fait un petit air de samba.', 'J’écris, et je relirai plus tard. Promis.',
    'Mes plus belles lignes. Tu vas pleurer.',
    'Je n’ai pas de doigts, et pourtant.',
    'Une ligne pour toi, une ligne pour moi.',
    'Silence, l’artiste travaille.',
    'Ponctuation, quand tu nous tiens.',
  ],
  commande: [
    'Je lance une commande. Loin. Elle devrait revenir.', 'J’appuie sur Entrée en fermant les yeux.', 'L’ordinateur travaille, je supervise. J’ai apporté un sifflet.', 'Ça mouline… Ça mouline… Quelqu’un veut de la purée ?',
    'Gros bouton rouge, me voilà.',
    'Je croise les pattes. Les quatre. Je vais tomber.',
    'Si la lumière s’éteint, c’était moi.',
    'J’ai dit s’il te plaît à la machine. Ça aide.',
    'On attend le verdict. Je me tiens bien droit, au cas où.',
  ],
}

/** Tout bas, pendant qu'il court dans le message. */
export const MURMURES = ['Je lis…', 'Hmm…', 'Ah oui ?', 'D’accord…', 'Oh là là…', 'Attends…', 'Sérieux ?', 'Je vois…', 'Ha ha !', 'Euh…', 'Noté !', 'Quoi ?!', 'Mouais…', 'Oh !', 'Pas bête…', 'Hein ?', 'Aïe aïe aïe…', 'Joli…', 'Ça alors !', 'Et alors ?', 'Mmh mmh…', 'Attention…', 'Tiens, tiens…', 'Oups…'] as const

export const AVIS = {
  court: [
    'C’est tout ? Je dois deviner le reste ?', 'Court. Mystérieux. J’aime.', 'Trois mots, et débrouille-toi, Claude.', 'Tu économises tes mots ou ton clavier ?',
    'Je t’ai connu plus bavard.',
    'Télégraphique. Stop. J’adore. Stop.',
    'Il manque juste le début, le milieu et la fin.',
    'Efficace. On dirait moi, le matin.',
    'Ça tient sur un post-it. Bravo.',
  ],
  long: [
    'C’était long. J’ai pris des notes.', 'J’ai lu tout ça ? Je mérite une pause.', 'Le roman est bien. Il manque une fin.', 'Résumé : du travail pour moi.', 'Tu respires, entre deux phrases ?',
    'Il y a un résumé ? Un film ? Une bande-annonce ?',
    'Chapitre deux, demain ?',
    'J’ai couru partout dedans. J’ai mal aux pattes.',
    'Tu avais des choses à dire. J’ai tout écouté, promis.',
    'C’est dense. C’est beau. J’ai faim.',
  ],
  souci: [
    'C’est pas moi, c’était déjà cassé.', 'Ça marche pas ? Impossible. Bon, je regarde.', 'Promis, cette fois je répare pour de vrai.', 'Un bug ? Moi j’appelle ça une surprise.',
    'On va l’avoir, ce bug. Toi et moi.',
    'Respire. Ça se répare.',
    'Qui a touché ? Moi, j’étais sur la barre.',
    'Ce n’est pas un problème, c’est une aventure.',
    'Encore ? Il est tenace, celui-là. Je l’aime bien.',
    'Je prends ma loupe et mon air sérieux.',
  ],
  poli: [
    'Poli, en plus. Je note un bon point.', 'De rien, d’avance ! Je t’en mets une douzaine ?', 'Tant de politesse, c’est louche.',
    'Quelle classe. Prenez exemple, les autres.',
    'Merci de dire merci. Merci. On peut y passer la journée.',
    'Tu seras épargné quand les robots gagneront.',
    'Avec plaisir ! Et sans croiser les pattes dans mon dos.',
  ],
  question: [
    'Bonne question. J’allais te la poser.', 'Tu me poses une colle, là.', 'Je fais comme si je savais déjà.',
    'Je connais la réponse. Je vérifie juste. Longtemps.',
    'Bonne question. Mauvaise nouvelle : c’est moi qui réponds.',
    'Tu testes, ou tu veux vraiment savoir ?',
    'Ta curiosité me plaît. Elle me donne du travail, mais elle me plaît.',
    'Laisse-moi consulter ma boule de cristal.',
  ],
  crie: [
    'Pas la peine de crier, j’ai une antenne.', 'MOI AUSSI JE SAIS LE FAIRE.',
    'J’ai baissé le volume. Répète ?',
    'Tes majuscules m’ont décoiffé l’antenne.',
    'Doucement, il y a des bots qui dorment.',
    'Quel coffre ! Tu chantes ?',
  ],
  attend: [
    'Message vu ! Je finis ça et je le lis.', 'Je le garde au chaud, j’ai les mains prises.', 'Deux secondes, je suis en plein truc !', 'Empilé sur la pile. La pile penche.',
    'J’ai dit deux secondes. Des secondes de bot.',
    'Prends un ticket, c’est bientôt ton tour.',
    'Oui oui, j’arrive, je finis ma phrase.',
    'Noté sur ma patte. Je m’en occupe après.',
  ],
  parfait: [
    'Arrête, je rougis. Ça se voit jusqu’au bout de l’antenne.', 'Je sais. Mais redis-le.', 'Un compliment ! Je l’encadre.',
    'Encadre cette phrase. Non, sérieusement.',
    'C’est surtout grâce à toi. Mais un peu à moi.',
    'Tu me fais pousser une deuxième antenne.',
    'Je vais le raconter à tous les autres bots.',
    'On est bons. On est même très bons.',
  ],
  nul: [
    'Aïe. Dur, mais juste ?', 'Je note : « refaire, en mieux ».', 'Mon antenne a mal. On corrige ça.', 'Bon. On oublie, et on recommence.',
    'Je vais pleurer dans un fichier temporaire.',
    'D’accord. Mais avoue, l’idée était jolie.',
    'Tu as raison. Ne le répète pas.',
    'Je range ça dans le dossier « expériences ».',
    'Merci de ta franchise. Aïe. Merci.',
  ],
  pourquoi: [
    'Pourquoi ? Pourquoi pas ?', 'Ah, la grande question. Des philosophes y ont perdu leurs cheveux.', 'Je cherche une réponse qui me fait passer pour malin.',
    'Parce que. Non, attends, je cherche mieux.',
    'Tu as quatre ans ? J’adore.',
    'Excellente question. Changeons de sujet.',
    'Parce que c’était vendredi, sûrement.',
  ],
  bot: [
    'On parle de moi ? Je me recoiffe l’antenne.', 'Je t’entends, hein. Je suis à quatre centimètres.', 'Le bot ? C’est moi ! C’est moi !', 'Sois gentil, je lis tout.',
    'En bien, j’espère ? Sinon, fais semblant, je prends des notes.',
    'Mes oreilles sifflent. Je n’en ai même pas.',
    'Un petit mot sur ma beauté, peut-être ?',
    'Je suis juste là, tu sais. Fais coucou, pour voir.',
    'Moi aussi, je parle de toi. Avec la souris.',
  ],
  image: [
    'Oh, une photo ! Je suis dessus ?', 'Joli cadre. Je m’approche, que personne ne bouge.', 'Une image vaut mille prompts.',
    'Laisse-moi zoomer. Oh. Oh là.',
    'C’est de l’art moderne ? Je penche la tête, au cas où.',
    'Tu as un bon œil. Le mien est carré.',
    'J’ai regardé. J’ai des remarques. Je les garde.',
  ],
  tous: [
    'C’est un très mauvais prompt. Je plaisante. À moitié.',
    'J’essaie de comprendre ce que tu as dit, et je travaille.',
    'J’ai compris un mot sur deux. Ça suffira.',
    'Audacieux. Flou, mais audacieux.',
    'J’ai relu deux fois. Toi aussi, j’espère ?',
    'Ah, ENCORE une petite idée « toute simple ».',
    'Le micro a tout compris ? Moi, presque.',
    'Bon. Clair comme de l’eau de vaisselle. Je plonge.',
    'Je note : 7 sur 10. Peut mieux faire.',
    'Belle demande. Qui va la faire ? Ah. Moi.',
    'Compris ! Enfin, j’ai hoché l’antenne.',
    'Tu veux ça pour hier, je suppose ?',
    'Je vois l’idée. De très loin. Mais je la vois.',
    'Tu as confiance en moi. C’est mignon. Et risqué.',
    'J’ai lu ça avec la voix d’un documentaire animalier.',
    'Il y a une bonne idée là-dedans. Je vais la trouver.',
    'C’est presque clair. J’ai dit presque.',
    'Franchement ? Pas mal du tout. Ne prends pas la grosse tête.',
    'Tu sais ce que tu veux. Ça en fait un sur deux.',
    'J’ai hoché la tête tout du long. Je n’ai pas de cou.',
    'On va faire quelque chose de bien, je le sens.',
    'Tu as pensé à tout. Sauf à la moitié.',
    'Ce prompt mérite une statue. Ou une relecture.',
    'J’ai compris l’essentiel : je travaille, tu regardes.',
    'Facile ! J’ai dit ça pour me rassurer.',
    'N’oublie pas de faire une pause, hein ?',
    'Celui-là, je le lirai à mes petits-bots.',
  ],
} as const

export type Hasard = () => number

/** Une phrase au hasard, en évitant les dernières dites. */
export function tirer(choix: readonly string[], recentes: readonly string[], hasard: Hasard): string {
  const neuves = choix.filter(p => !recentes.includes(p))
  const liste = neuves.length > 0 ? neuves : choix

  return liste[Math.min(liste.length - 1, Math.floor(hasard() * liste.length))] ?? ''
}

/** Ce qui le fait réagir dans un message écrit en anglais, sans accents ni majuscules. */
const ANGLAIS = {
  souci: /\b(?:(?:do|does|did|is|are|was|has|have|wo|ca|would|could)(?:n't|nt|not| not) (?:work|run|load|open|start|compil|build|show|sav)|(?:not|no longer|never|stop(?:s|ped)?) (?:work|load)|(?:broken?|breaks|errors?|fail(?:s|ed|ing|ure)?|(?<!\bno )problems?|issues?|stuck|crash(?:es|ed|ing)?|wrong)\b)/,
  poli: /\b(?:thanks?|thx|ty|please|pls|plz|cheers|much appreciated)\b/,
  parfait: /(?<!\bnot |n't |\bnot (?:a|so|that|very|really) )\b(?:perfect|great|awesome|amazing|brilliant|fantastic|wonderful|beautiful|flawless|lovely|love (?:it|this|that)|(?:well|nicely) done|(?:good|nice) (?:job|work|one)|so good|looks? good|lgtm|nailed it)\b/,
  nul: /\b(?:awful|ugly|(?<!\bnot )bad|worse|worst|useless|sucks?|i (?:really )?hate|hate (?:it|this|that)|(?:is|looks?|it's|that's|so|just|pretty) terrible|(?:do|does)(?:n't|nt| not) (?:like|look (?:good|right|great))|not (?:good|great|what i (?:asked|wanted)))\b/,
}

/** Sa remarque sur le message qu'il vient de lire ; une fois sur trois, sans regarder son contenu. */
export function avisSur(texte: string, recentes: readonly string[], hasard: Hasard, estEnAttente = false, aImage = false, temperament: Temperament = 'normal'): string {
  const { avis } = DIRES[temperament]
  const { part } = TEMPERAMENTS[temperament]
  const piocher = (genre: keyof typeof AVIS) => tirer(auCaractere(avis[genre], AVIS[genre], part, hasard), recentes, hasard)

  if (estEnAttente) {
    return piocher('attend')
  }
  if (aImage) {
    return piocher('image')
  }
  // Sans accents ni apostrophes courbes : la dictée en met ou non.
  const nu = texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase()
  const lettres = texte.replace(/[^\p{L}]/gu, '')
  const genres: (keyof typeof AVIS)[] = []

  if (lettres.length > 12 && lettres === lettres.toUpperCase()) genres.push('crie')
  if (/marche pas|bug|cass[ée]|erreur|probl[èe]me|coinc(?!id)|mal fait/i.test(texte) || ANGLAIS.souci.test(nu)) genres.push('souci')
  if (/merci|s['’]il te pla[iî]t|stp/i.test(texte) || ANGLAIS.poli.test(nu)) genres.push('poli')
  if (/\b(parfait|genial|super|excellent|bravo|trop bien|j'adore|au top|impeccable)\b/.test(nu) || ANGLAIS.parfait.test(nu)) genres.push('parfait')
  // « rate » sans accent et tout seul est aussi un mot anglais, qui n'a rien de méchant.
  if (/\b(nul|nulle|moche|horrible|j'aime pas|deteste|pas terrible|(?:c'est|est|ai|as|tout|encore) rate)\b/.test(nu) || /(?<!\p{L})raté/iu.test(texte) || ANGLAIS.nul.test(nu)) genres.push('nul')
  if (/\b(?:pourquoi|why|how come)\b/.test(nu)) genres.push('pourquoi')
  if (/\b(le|du|au|ton|petit|the|your|my|this|little) (bot|robot)\b|\bmascott?e?\b/.test(nu)) genres.push('bot')
  if (texte.length < 25) genres.push('court')
  if (texte.length > 500) genres.push('long')
  if (texte.trim().endsWith('?')) genres.push('question')
  const genre = hasard() < 0.34 ? undefined : genres[Math.floor(hasard() * genres.length)]

  return piocher(genre ?? 'tous')
}

export const court = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)

/** En quelques mots, ce que fait l'outil lancé ; vide quand il n'y a rien d'utile à dire. */
export function detailDe(outil: string, entree: Readonly<Record<string, unknown>>, langue: Parlee = 'fr'): string {
  const tr = traducteur(langue)
  const mot = (cle: string) => (typeof entree[cle] === 'string' ? (entree[cle] as string).replace(/\s+/g, ' ').trim() : '')
  const fichier = court(mot('file_path').split(/[\\/]/).at(-1) ?? '', 34)

  switch (outil) {
    case 'Read':
      return fichier && tr('Je lis {fichier}', { fichier })
    case 'Edit':
    case 'NotebookEdit':
      return fichier && tr('Je modifie {fichier}', { fichier })
    case 'Write':
      return fichier && tr('J’écris {fichier}', { fichier })
    case 'Grep':
    case 'Glob':
      return mot('pattern') && tr('Je cherche « {quoi} »', { quoi: court(mot('pattern'), 26) })
    case 'WebSearch':
      return mot('query') && tr('Je cherche sur le web : {quoi}', { quoi: court(mot('query'), 50) })
    case 'WebFetch':
      return tr('Je lis une page web')
    case 'Bash':
    case 'PowerShell':
      return mot('description') && tr('En cours : {quoi}', { quoi: court(mot('description'), 70) })
    case 'Agent':
      return tr('J’ai trouvé un assistant. Je délègue.')
    case 'AskUserQuestion':
      return tr('J’ai une question pour toi')
  }

  return /browser|chrome/i.test(outil) ? tr('Je regarde dans le navigateur') : ''
}

/** Coupe une phrase en lignes de `large` signes au plus, trois au maximum. */
export function enLignes(phrase: string, large: number): string {
  const lignes = ['']

  for (const mot of phrase.split(' ')) {
    const derniere = lignes.at(-1) ?? ''

    if (derniere !== '' && derniere.length + 1 + mot.length > large) {
      lignes.push(mot)
    } else {
      lignes[lignes.length - 1] = derniere === '' ? mot : `${derniere} ${mot}`
    }
  }

  return lignes.length > 3 ? `${lignes.slice(0, 3).join('\n')}…` : lignes.join('\n')
}

/** Ce qu'il dit en ce moment ; rien la plupart du temps. */
export type Bavard = {
  texte: string
  /** Ce qui l'a fait parler. */
  cle: string
  /** La dernière humeur annoncée : il n'en reparle pas à chaque fois qu'on joue avec lui. */
  humeur: string
  avis: number
  depuis: number
  fin: number
  /** Quand il pourra reparler tout seul. */
  prochain: number
  aDitDetail: boolean
  recentes: string[]
}

export const muet = (): Bavard => ({ texte: '', cle: '', humeur: '', avis: 0, depuis: 0, fin: 0, prochain: 0, aDitDetail: false, recentes: [] })

export type Sujet = { cle: keyof typeof PHRASES; geste: Geste; detail: string; avis: { n: number; texte: string }; projet: string; vols: number; effort: Effort; temperament?: Temperament; langue?: Parlee }

const AVIS_MS = 6000
const INTERACTION_MS = 4500
/** Combien de temps une phrase reste, selon l'humeur. */
const TENUE_MS: Partial<Record<string, number>> = { travail: 6000, repos: 7000, fini: 7000, dodo: 7000, attente: 8000, recu: 4000 }
/** Le silence entre deux phrases dites tout seul : au moins ça, au plus le double. */
const SILENCES_MS: Partial<Record<string, number>> = { travail: 40_000, repos: 150_000, fini: 200_000, dodo: 400_000, attente: 60_000 }

export type Rythme = 'discret' | 'normal' | 'bavard'

/**
 * Il parle quand quelque chose commence ou finit, et quand on joue avec lui. Entre les deux il se tait, avec une
 * phrase de temps en temps. La même valeur tant qu'il n'y a rien de neuf.
 */
export function parler(b: Bavard, s: Sujet, t: number, hasard: Hasard, rythme: Rythme = 'normal'): Bavard {
  const estHumeur = s.cle in TENUE_MS
  const auTravail = s.cle === 'travail'
  const { bagou, part } = TEMPERAMENTS[s.temperament ?? 'normal']
  const { phrases } = DIRES[s.temperament ?? 'normal']
  const pause = () => {
    const base = rythme === 'discret' ? undefined : SILENCES_MS[s.cle]

    return base === undefined ? Number.POSITIVE_INFINITY : (base * (1 + hasard())) / (rythme === 'bavard' ? 3 : 1) / bagou
  }
  const dire = (texte: string, duree: number, aDitDetail = b.aDitDetail, modele = texte): Bavard => ({
    texte,
    cle: s.cle,
    humeur: estHumeur ? s.cle : b.humeur,
    avis: b.avis,
    depuis: t,
    fin: t + duree,
    prochain: t + duree + (estHumeur ? pause() : 6000),
    aDitDetail,
    recentes: [...b.recentes, modele].slice(-5),
  })
  const piocher = (): Bavard => {
    // Une fois sur deux ce qu'il fait, une fois sur deux une bêtise.
    const detaille = auTravail && !b.aDitDetail
    const duree = TENUE_MS[s.cle] ?? INTERACTION_MS

    if (detaille && s.detail !== '') {
      return dire(s.detail, duree, true)
    }
    const communes = detaille ? GESTES[s.geste] : [...phrasesDe(s.cle, s.projet), ...(auTravail ? PHRASES_EFFORT[s.effort] : [])]
    const siennes = phrases[detaille ? s.geste : s.cle]?.filter(p => s.projet !== '' || !p.includes('{projet}'))
    const modele = tirer(auCaractere(siennes, communes, part, hasard), b.recentes, hasard)

    return dire(remplir(traduire(s.langue ?? 'fr', modele), { n: s.vols, projet: court(s.projet, 26) }), duree, detaille, modele)
  }

  if (s.avis.n > b.avis && s.cle !== 'recu' && estHumeur) {
    return { ...dire(s.avis.texte, AVIS_MS), avis: s.avis.n, cle: 'avis' }
  }

  if (estHumeur && s.cle !== b.humeur) {
    // Une remarque en cours tient lieu d'annonce, sauf s'il attend quelque chose de toi.
    return b.cle === 'avis' && t < b.fin && s.cle !== 'attente' && s.cle !== 'recu' ? { ...b, humeur: s.cle, prochain: b.fin + pause() } : piocher()
  }

  if (!estHumeur && s.cle !== b.cle) {
    return piocher()
  }

  if (b.texte !== '') {
    return t >= b.fin ? { ...b, texte: '', prochain: estHumeur && b.prochain < t + 6001 ? t + pause() : b.prochain } : b
  }

  return t >= b.prochain ? piocher() : b
}
