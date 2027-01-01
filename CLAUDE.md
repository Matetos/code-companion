# Code Companion

Un mod (plugin à hooks) pour l'onglet Code de Claude Desktop : des décors animés, et un petit Claude qui vit au-dessus
de la barre de texte. Tout le code, les noms et les phrases sont en français ; l'anglais est dans `hooks/langues/`.

## Règles

- **Pour tout le monde.** Aucun nom de personne, de projet, de dossier ou d'adresse dans le dépôt, tests compris
  (ils prennent des noms inventés). Ce qui est propre à quelqu'un va dans `~/.claude/code-companion.json`, que lit `perso.ts`.
- **Discret.** Il ne parle pas sans arrêt : en commençant, en finissant, quand on joue avec lui, et rarement sinon.
  Un objet sorti tout seul ne fait pas de bruit. Rien de trop gros : les jauges sont petites et sans cadre derrière.
- **Fluide.** Pas d'apparition ni de disparition sèche. Un mouvement commence et finit à l'attitude de repos.
- **Léger.** Un dessin reste sous 120 rectangles ou à peu près. Claude est redessiné 12 fois par seconde quand il
  travaille, 8 au calme, 25 seulement quand il se déplace ou qu'on le touche : tout réglage passe par `legerete.ts`.
  Chaque boucle d'un décor s'écrit `animation:nom 12s linear …`, pour que `alleger()` la fasse avancer par paliers.
  Rien ne se relit sur le disque ni ne se demande à l'app plus souvent que nécessaire : il y a un mod par discussion ouverte.
- **Rien ne sort sans demande.** Seul `/telephone` envoie quelque chose : l'état, des heures et des couleurs, vers le
  widget privé de la personne. Jamais un nom, un message ni un fichier.
- **Rien à perdre.** Un défi de la semaine laissé de côté s'en va sans rien coûter : ni série cassée, ni reproche.
- **Rien ne se gagne en rafale.** Un même geste compte une fois par repos (`REPOS` dans `aventure.ts`).
- **Un petit ne parle jamais**, même seul dans sa propre discussion : il se fait comprendre par gestes.
- **À toutes les tailles.** Claude va de 0,65 à 1,55 fois sa taille, les petits aussi : rien ne suppose l'échelle 1.
- **Gentil, même méchant.** Le tempérament violent est un dessin animé : jamais de sang, et personne n'a vraiment mal.
- Chaque texte affiché ou dit est écrit en français dans le code, et a son anglais dans `hooks/langues/en-….ts`, la
  phrase française exacte servant de clé, trous compris. L'anglais doit être drôle en anglais, pas mot à mot.
  Apostrophe courbe « ’ » et espace insécable avant « ? ! : ; » comme dans les phrases déjà là.

## Vérifier

    bash outils/essais.sh                 types et tests, un processus par fichier
    bash outils/essais.sh logique         un seul fichier de tests
    python outils/apercu.py vue.png gadgets [filtre]      planche d'images ; aussi variantes, scenes, cosmetiques,
                                                          efforts (chaque habit à chaque effort), tenues, finitions, temperaments, retours, ou une expression
    python outils/ecran.py vue.png menu objets | tenue:tete | jeux | objectifs      tout ce qui est au-dessus de la barre de
                                          texte ; aussi scene "await piquer()", --colonnes, --rangees, --petits, --jeu debut
    python outils/bulles.py vue.png [lave,papier]      la bulle des messages de chaque thème, sur son décor
    python outils/textes.py               les textes sans anglais ou en dur, les traductions qui ne servent plus, les
                                          trous `{mot}` qui diffèrent ; aussi un par un : liste [mot], inutiles, trous
    python outils/decors.py vue.png [nus|etroit|temps|vignettes|panneau] [filtre]      les décors et le panneau « Thèmes » en images
    python outils/decors.py mesures       après tout changement d'un décor : les essais lisent ces mesures de lumière
    python outils/sons.py                 refait les bruitages de `sons/`
    python outils/images.py               refait l'icône et les images du mode d'emploi, dans `docs/`

Après avoir touché à un texte, `textes.py` ne doit plus rien trouver. Une même phrase française n'a qu'un anglais : si un
mot a deux sens (« Pêche »), en changer un.

Un objet, un habit ou un jeu de plus doit se gagner quelque part : un palier d'un objectif dans `DEFIS` (`aventure.ts`), ou
`DEPART` s'il est là dès le début. Les thèmes, les caractères et les couleurs unies ne se gagnent jamais : ils sont à tout le monde.
Un habit qui couvre le front ou un objet qui se porte : voir `COUVRE_FRONT` et `A_LA_PLACE` dans `bot.ts`.

Un objet ou un retour de plus : son dessin, ses phrases et leur anglais, son bruit dans `sons.py`. Les tests disent ce
qui manque.

Regarder les planches : un dessin qui passe les tests peut être laid. Un bot se reconnaît à 60 pixels de large.

## Le moteur a ses règles

- Une fonction importée qui reçoit `$` est une vraie `export async function f($: EngineInterface, …)`, jamais une flèche ;
  `$` se passe seul, en premier, jamais rangé dans un objet.
- Chaque atome (`atom(...)`) se déclare dans le fichier qui s'en sert, et sa clé dans `types/index.d.ts`.
- Dans un fichier qui contient du JSX, rien ne s'appelle `h` : ce nom est pris, et ça plante à l'affichage.
- Les propriétés données à un `Client` ne contiennent jamais `undefined`.
- Au-dessus de la barre de texte, un dessin n'a que `Box`, `Text` et `Client`, et pas de `hover` : suivre la souris à la main.
- Un `Client` (mascotte, petits, arcade, compteur…) n'a pas `$`. Il parle au mod par son courrier : `envois`, un `Demande`
  de `menu.ts`, reçu par `on('ui.message')` dans `register.tsx`.
- Dans un test, un même `on('événement')` ne se pose qu'une fois : passer par `discussion()` de `tests/aide.ts`.

## Où est quoi

| Quoi | Fichier |
| --- | --- |
| Le corps, les poses, `Allure`, `Pixel`, la grille de 20 × 16 | `bot.ts`, `corps.tsx` |
| Ses objets, un fichier par rayon du menu (sept au plus dans chacun), et leurs outils de dessin | `gadgets.ts`, `gadgets-….ts`, `gadgets-outils.ts` |
| Lequel il sort seul : humeur, geste, effort, heure, temps de travail | `gout()` dans `spontane.ts` |
| Ses façons de travailler, d'attendre, de dormir, de fêter | `attitudes/`, un fichier par humeur ; `attitudes.ts` les réunit et choisit |
| Ses façons de revenir après un vol | `RETOURS` dans `jeu.ts`, celles qui se jouent d'un trait dans `voyages.ts` |
| Ses tempéraments : gestes et phrases, un fichier par caractère | `temperaments.ts`, `caracteres/` |
| Les scènes entre le grand et un petit qui a fini ; comment en écrire une | `scenes.ts`, `caracteres/scenes-….ts` ; `caracteres/scene.ts` |
| Ce qu'il dit | `paroles.ts`, `reactions.ts`, et pour les objets et les retours `paroles-objets.ts` |
| L'anglais, un fichier par sujet, réunis dans `en.ts` | `langues/en-….ts` |
| La garde-robe, un fichier par emplacement ; les tenues complètes | `garde-robe/`, réunis par `cosmetiques.ts` |
| Ses couleurs, et les peaux qui changent | `couleurs.ts`, `finitions.ts` |
| L'ampoule de son antenne : formes, effets, jeux de couleurs | `voyant.ts`, `couleurs.ts` |
| La page « Tenue » : l'aperçu vivant et les vignettes | `panneau-tenue.tsx`, `apercu-tenue.tsx`, `vignettes.ts` |
| Le jeu : objectifs, paliers, récompenses, rangs (rien que des calculs) ; ce qui est gardé et fêté | `aventure.ts` ; `progres.ts` |
| Les trois défis de la semaine : leur liste, le tirage, le compte | `semaine.ts` |
| La page « Objectifs » | `panneau-objectifs.tsx` |
| Un dessin tombé parce que l'ordinateur est débordé : l'enlever, puis le redemander | `secours.ts` |
| `/diagnostic`, sans rien de personnel | `diagnostic.ts` |
| L'anglais d'un dessin qui parle : `x.tsx` sans lui, `x-en.tsx` avec | `langues/anglais.ts` |
| Les phrases d'un caractère, à part de son dessin | `dires.ts` |
| L'accueil d'un nouveau : quatre pages, une seule fois | `panneau-accueil.tsx` |
| Changer d'ordinateur : le fichier, et comment deux parties se réunissent | `sauvegarde.ts` ; `reunirAventures`, `reunirBilans` |
| Le menu du clic droit, qui couvre toute la bande ; ce qui n'est pas gagné n'y est pas | `menu.ts`, `mascotte.tsx` |
| Les petits des sous-discussions | `petits.tsx`, `famille.ts` |
| Les infos du bord droit : le catalogue, ce que chacune montre, leur place, leur dessin | `infos.ts`, `mesures.ts`, `rangement.ts`, `compteur.tsx` |
| Leurs chiffres : ce que le moteur dit au passage, les limites, l'écriture des nombres et des dates | `suivi.ts`, `limites.ts`, `chiffres.ts` |
| Le bilan de la journée et de la semaine ; le minuteur et la liste du jour | `bilan.ts`, `panneau-bilan.tsx` ; `minuteur.ts` |
| Les thèmes : couleurs, familles, scène à montrer | `ambiances.ts`, `styles.ts` (les bulles : un dessin par thème, coupé en neuf) |
| Les décors | `decors.ts`, `paysages.ts`, `contrees.ts`, `lieux.ts`, `lampe.ts` ; `heures.ts` (ceux qui suivent l'heure et la saison) |
| Le thème à soi, et les aperçus du panneau | `soi.ts`, `apercus.ts` |
| Le widget iPhone : ce que le mod lui envoie ; le widget lui-même | `telephone.ts` ; `telephone/gabarit.js`, rempli par `python outils/telephone.py` |
| Le panneau de réglages, une page par fichier | `panneau.tsx`, `panneau-….tsx` |
| Les valeurs gardées et partagées | `etat.ts`, `reglages.ts`, `types/index.d.ts` |
| Ce que coûtent les mouvements | `legerete.ts` ; `cadence.ts` (les boucles des décors sur la même horloge) |
| Le branchement de tout cela | `register.tsx` |

## Le poids des dessins

L'app abandonne un dessin (`Client`) qui ne répond pas à temps, et écrit une erreur à sa place. `python outils/poids.py` doit passer :
un dessin n'importe ni l'anglais, ni des phrases qu'il ne dit pas.

## Publier une version

Le numéro de `.claude-plugin/plugin.json` monte à chaque envoi, sinon personne ne reçoit la mise à jour. `CHANGELOG.md` dit en
anglais, simplement, ce qui change pour la personne. Dans le dépôt public, tout le mode d'emploi est en anglais.
