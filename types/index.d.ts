/** Une photo de l'état du dépôt du jeu. */
/** Une discussion ouverte, vue par sa fiche. */
export type Seance = { id: string; nom: string; dossier: string; etat: 'busy' | 'waiting' | 'idle'; depuis: number }

/** Une fenêtre de limite d'utilisation, comme `$.session.usage()` la donne. */
export type Limite = { kind: string; percentUsed: number; resetsAt?: string }

export type Limites = { quand: number; liste: Limite[] }

/** Ce que fait le bot quand il travaille. */
export type Geste = 'pense' | 'cherche' | 'ecrit' | 'commande'

/** Le niveau d'effort de la discussion. */
export type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max'

/** Une remarque à dire une fois, avec la pose qui va avec. */
export type Avis = { n: number; texte: string; pose?: 'fini' | 'sonne' | 'pique' }

/** Une sous-discussion : `etat` est la marque que l'app met sur sa ligne. */
export type Petit = { id: string; nom: string; etat: 'travail' | 'attente' | 'souci' | 'fini' | 'dodo' }

/** Le flou du décor derrière les panneaux et la zone de texte. */
export type Flou = 'net' | 'leger' | 'moyen' | 'fort'

/** Le thème composé dans le panneau : des clés de `TEINTES` et de `DECORS_A_SOI`. */
export type Recette = { fond: string; lumiere: string; touche: string; decor: string }

/** Les thèmes choisis : pour tout, et par projet. Le flou, les favoris et le thème à soi valent partout. */
export type Themes = { defaut?: string; projets: Record<string, string>; flou?: Flou; favoris?: string[]; soi?: Recette }

/** Son caractère : il change ses gestes, ses réactions et ses mots. */
export type Temperament = 'normal' | 'calme' | 'rieur' | 'gentil' | 'violent'

/** Qui vit sur la barre. Ses petits sont comme lui. */
export type Compagnon = 'claude' | 'bidouf' | 'maitre' | 'sac' | 'guerrier' | 'cosmonaute'

/** La langue des paroles et des panneaux ; `auto` suit celle de l'ordinateur. */
export type Langue = 'auto' | 'fr' | 'en'

/** Où se porte un cosmétique : un seul à chaque endroit. */
export type Emplacement = 'tete' | 'yeux' | 'cou' | 'dos' | 'main' | 'pieds' | 'motif'
export type Tenue = { [e in Emplacement]?: string }

/** Une tenue mise de côté, pour la remettre d'un clic. */
export type Gardee = { tenue: Tenue; couleur: string }
/** Le rayon ouvert dans la page « Tenue » du panneau. */
export type Rayon = 'tenues' | Emplacement | 'couleur' | 'voyant'

/** L'état que montre le voyant de l'antenne. */
export type Etat = 'calme' | 'travail' | 'attente' | 'souci'
/** Une couleur pour chaque état, la forme du voyant, et ce qu'il fait ; absentes, celles d'origine. */
export type Lampes = Record<Etat, string> & { forme?: string; effet?: string }

/** Une petite scène entre le grand et le petit qui vient de finir ; `n` grandit à chaque fois. */
export type Jouee = { n: number; cle: string; petit: string }

/** Cette discussion est-elle née d'une autre ? Alors un petit y est tout seul, avec sa couleur. */
export type Lignee = { mere: string | null; couleur: string; /** L'app a dit de quelle discussion vient celle-ci, ou n'en dira rien. */ estSue: boolean }

export type Taille = 'mini' | 'petite' | 'normale' | 'grande' | 'geante'
/** Ce qu'on accepte de dépenser pour que ça bouge. */
export type Mouvement = 'fluide' | 'equilibre' | 'leger'

/** Ce qui se règle dans le panneau. */
export type Reglages = {
  taille: Taille
  /** Celle des petits, par rapport à leur taille habituelle. */
  taillePetits: Taille
  mouvement: Mouvement
  bot: boolean
  petits: boolean
  parole: 'muet' | 'discret' | 'normal' | 'bavard'
  bruits: 'non' | 'doux' | 'fort'
  /** L'habit des messages, assorti au thème. */
  style: boolean
  /** Une clé de `COULEURS` ou de `FINITIONS`, ou « theme ». */
  couleur: string
  compagnon: Compagnon
  temperament: Temperament
  langue: Langue
  tenue: Tenue
  /** Ses tenues à lui, avec leur couleur ; absent tant qu'il n'en a gardé aucune. */
  gardees?: Gardee[]
  /** Une clé de `LUMIERES` pour chaque état. */
  lampes: Lampes
  /** Ce qui s'affiche contre le bord droit : des clés de `INFOS`, dans l'ordre. */
  infos: string[]
}

/** Où s'écrit un réglage : dans Général, la base de toutes les discussions, ou pour celle-ci seulement. */
export type Ou = 'general' | 'discussion'

/** Ce qui a été réglé pour une seule discussion. Ce qui manque suit Général. */
export type Ici = Partial<Omit<Reglages, 'gardees'>> & {
  flou?: Flou
  /** La taille des jauges, et la forme de celles qui en ont changé. */
  tailleInfos?: Tableau['taille']
  formes?: Record<string, Forme>
}

/** Ce qu'il portait avant, et où c'était réglé ; `auto` : là où le réglage se trouvait. */
export type Essai = { ou: Ou | 'auto'; tenue?: Tenue; couleur?: string }

export type NomJeu = 'pong' | 'pluie' | 'tape' | 'course'
/** Les meilleurs scores ; pour Pong, le nombre de victoires. */
export type Records = { [jeu in NomJeu]?: number }

/** Les trois petits défis de la semaine. Voir `semaine.ts`. */
export type Semaine = {
  /** Son lundi, « 2027-01-04 ». */
  lundi: string
  defis: string[]
  /** Où en était chaque compteur quand la semaine a commencé. */
  debut: Record<string, number>
  faits: string[]
}

/** Le jeu, pour toutes les discussions : ce qu'on a fait, et ce que ça a ouvert. Voir `aventure.ts`. */
export type Aventure = {
  /** Combien de fois, depuis toujours. */
  comptes: Record<string, number>
  /** Ce qu'on a essayé, par genre. */
  vus: Record<string, string[]>
  /** Les objectifs remplis, dans l'ordre. */
  faits: string[]
  /** Ce qui a été gagné, et ce que la personne avait déjà avant le jeu. */
  gagnes: string[]
  /** Les derniers gains, pas encore essayés. */
  neufs: string[]
  /** Le dernier jour compté, et la dernière minute passée dans l'app. */
  jour: string
  vuA: number
  /** Quand chaque geste a compté pour la dernière fois : en rafale, il ne compte qu'une fois. */
  repos: Record<string, number>
  semaine: Semaine
  /** La personne ne veut pas du jeu : tout est ouvert. */
  estLibre: boolean
}

/** Il vient de gagner quelque chose : un cadeau à ouvrir, et l'objet qu'il y trouve, s'il y en a un. */
export type Fete = { n: number; objet: string }

export type Onglet = 'themes' | 'claude' | 'tenue' | 'objectifs' | 'infos' | 'divers' | 'bilan'
/** Ce que le panneau montre : une de ses pages, ou l'accueil d'un nouveau. */
export type Vue = Onglet | 'accueil'

/** Où en est la sauvegarde dans le panneau : ce qu'elle a à dire, et le fichier qui attend un oui. */
export type Sauvegarde = { texte: string; fichier: string }

/** Le rayon ouvert dans la page « Objectifs » du panneau. */
export type RayonObjectifs = 'bientot' | 'travail' | 'ensemble' | 'jeu' | 'curieux' | 'secret'

/** La forme d'une petite info contre le bord droit. */
export type Forme = 'barre' | 'anneau' | 'courbe' | 'chiffre' | 'points' | 'marches'

/** Le minuteur, le même dans toutes les discussions. */
export type Minuteur = {
  phase: 'arret' | 'travail' | 'pause'
  /** L'heure où il sonne, quand il tourne. */
  fin: number
  dureeMs: number
  /** Ce qu'il restait quand on l'a figé ; 0 quand il tourne. */
  reste: number
  /** Combien de fois il a sonné : c'est ce qui prévient les autres discussions. */
  sonneries: number
}

export type Objectif = { texte: string; estFait: boolean }

/** Le tableau de bord du bord droit : son allure, le minuteur et les objectifs, pour toutes les discussions. */
export type Tableau = {
  taille: 'petite' | 'normale'
  /** La forme choisie pour une clé de `INFOS`, quand ce n'est pas la première. */
  formes: Record<string, Forme>
  /** Une clé de `RYTHMES`. */
  rythme: string
  minuteur: Minuteur
  objectifs: { jour: string; liste: Objectif[] }
}

/** Les comptes d'une journée, toutes discussions réunies. */
export type Jour = {
  messages: number
  reponses: number
  travailMs: number
  outils: number
  fichiers: number
  /** Les jetons que Claude a écrits, réflexion comprise, et ceux qu'il a lus. */
  ecrits: number
  lus: number
  /** En dollars, au prix de l'API : une estimation, pas une facture. */
  cout: number
  longueMs: number
  assistants: number
  tours: number
  discussions: number
  /** L'heure du premier et du dernier message ; 0 sans message. */
  debut: number
  fin: number
  /** Les messages de chaque heure, de 0 à 23. */
  heures: number[]
  /** Le temps de travail de chaque projet. */
  projets: Record<string, number>
}

export type Bilan = {
  /** Par date, « 2027-01-31 ». */
  jours: Record<string, Jour>
  /** Ce qui a déjà été compté aujourd'hui, pour ne rien compter deux fois. */
  vus: { jour: string; fichiers: string[]; discussions: string[] }
  serie: { jours: number; dernier: string; record: number }
}

/** Les chiffres de cette discussion. */
export type Suivi = {
  contexte: { jetons: number; fenetre: number; pourcent: number } | null
  /** Ce qui remplit le contexte, demandé quand on ouvre son détail. */
  contenu: { cle: string; jetons: number }[]
  cout: number | null
  cache: { fin: number; dureeMs: number } | null
  modele: string
  /** Depuis quand il travaille, et le temps pas encore versé au bilan ; 0 à l'arrêt. */
  travail: { depuis: number; ms: number }
  /** Le début de la réponse en cours ; 0 s'il n'y en a pas. */
  debut: number
  /** Les dernières réponses, la plus récente à la fin. */
  reponses: { ms: number; ecrits: number }[]
  totaux: { nombre: number; ms: number; longueMs: number; ecrits: number; lus: number }
  messages: number
  outils: Record<string, number>
  fichiers: { nom: string; plus: number; moins: number }[]
  /** La discussion est si longue que son début n'a pas pu être relu. */
  estPartiel: boolean
  taches: { id: string; nom: string; etat: 'attente' | 'cours' | 'fait' }[]
  assistants: { id: string; nom: string; debut: number }[]
  git: { branche: string; plus: number; moins: number; fichiers: string[] } | null
}

export type Portee = 'discussion' | 'projet' | 'tous'

/** Les dessins vivants tombés : `n` grandit à chaque retour, et change leur clé. */
export type Secours = { n: number; enPanne: boolean; pannes: { quand: number; quoi: string; pourquoi: string }[] }

export type Humeur = 'repos' | 'recu' | 'travail' | 'attente' | 'fini' | 'dodo'

declare module 'claude-code' {
  interface PluginState {
    'code-companion': {
      choix: string | null
      themes: Shaped<Themes>
      portee: Portee
      /** La famille de thèmes ouverte dans le panneau. */
      etalage: string
      onglet: Vue
      /** La page ouverte de l'accueil, à partir de 0. */
      accueil: number
      sauvegarde: Shaped<Sauvegarde>
      secours: Shaped<Secours>
      rayon: Rayon
      /** Les tenues et les couleurs essayées avant celles-ci, pour revenir en arrière. */
      essayees: Shaped<Essai[]>
      /** La salle de jeux : fermée, ouverte sur son menu, ou sur un jeu. */
      salle: NomJeu | 'menu' | null
      records: Shaped<Records>
      /** Ce qui s'applique ici : Général, recouvert par ce que cette discussion a de propre. */
      reglages: Shaped<Reglages>
      generaux: Shaped<Reglages>
      /** Ce que suit cette discussion : Général, ou celle d'où elle vient. */
      dessous: Shaped<Reglages>
      ici: Shaped<Ici>
      /** Le côté ouvert dans le panneau. */
      ou: Ou
      nom: string
      dossier: string
      humeur: Humeur
      geste: Geste
      /** Connu à partir du premier message envoyé. */
      effort: Effort | null
      /** Ce que fait l'outil en cours, en quelques mots. */
      detail: string
      /** Sa remarque sur le dernier message lu ; `n` grandit à chaque fois. */
      avis: Shaped<Avis>
      bulle: string | null
      /** Les sous-discussions ouvertes, dans l'ordre où elles sont apparues. */
      petits: Shaped<Petit[]>
      /** Ceux qu'un clic droit a renvoyés. */
      caches: Shaped<string[]>
      /** Ceux qu'on a déjà vus arriver : en revenant dans la discussion, ils sont simplement là. */
      arrives: Shaped<string[]>
      scene: Shaped<Jouee>
      lignee: Shaped<Lignee>
      /** La langue de l'ordinateur. */
      systeme: 'fr' | 'en'
      /** Le menu du clic droit a déjà servi : plus besoin de le montrer du doigt. */
      aVuMenu: boolean
      /** Les objets donnés depuis le menu, le plus récent d'abord. */
      derniersObjets: Shaped<string[]>
      parle: boolean
      limites: Shaped<Limites>
      tableau: Shaped<Tableau>
      bilan: Shaped<Bilan>
      suivi: Shaped<Suivi>
      aventure: Shaped<Aventure>
      fete: Shaped<Fete>
      rayonObjectifs: RayonObjectifs
      /** Le menu du clic droit est déplié : les petits s'effacent. */
      menuOuvert: boolean
      /** Le bouton qui remet le jeu à zéro attend qu'on confirme. */
      aRecommencer: boolean
      /** Le bouton qui efface le bilan attend qu'on confirme. */
      aConfirmer: boolean
      heure: number
    }
  }
}
