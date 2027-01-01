import type { Tenue } from '../../types'

/** Des tenues complètes, à poser d'un clic. Sa couleur reste la sienne. */
export const TENUES: Record<string, { nom: string; tenue: Tenue }> = {
  magicien: { nom: 'Grand magicien', tenue: { tete: 'magicien', yeux: 'monocle', cou: 'noeud', dos: 'cape', main: 'baguette', motif: 'smoking' } },
  heros: { nom: 'Super-héros', tenue: { yeux: 'masque', dos: 'cape', pieds: 'bottes', motif: 'coeur' } },
  pirate: { nom: 'Pirate', tenue: { tete: 'pirate', yeux: 'cache', main: 'epee', motif: 'mariniere' } },
  viking: { nom: 'Viking', tenue: { tete: 'viking', dos: 'cape', main: 'torche' } },
  cowboy: { nom: 'Shérif', tenue: { tete: 'cowboy', cou: 'bandana', motif: 'vache' } },
  ange: { nom: 'Petit ange', tenue: { tete: 'aureole', dos: 'ange', main: 'bouquet', pieds: 'nuages', motif: 'joues' } },
  demon: { nom: 'Petit démon', tenue: { tete: 'diable', dos: 'chauvesouris', main: 'trident' } },
  sorciere: { nom: 'Halloween', tenue: { tete: 'sorciere', dos: 'chauvesouris', main: 'lanterne', motif: 'squelette', pieds: 'chaussettes' } },
  noel: { nom: 'Noël', tenue: { tete: 'noel', cou: 'guirlande', dos: 'sac', main: 'sucette', pieds: 'glace' } },
  parisien: { nom: 'Parisien', tenue: { tete: 'beret', main: 'pain', motif: 'mariniere' } },
  vacances: { nom: 'Vacances', tenue: { yeux: 'plongee', cou: 'fleurs', pieds: 'palmes' } },
  star: { nom: 'Rock star', tenue: { tete: 'punk', yeux: 'pixels', cou: 'chaine', pieds: 'baskets' } },
  tortue: { nom: 'Tortue masquée', tenue: { yeux: 'masque', dos: 'carapace', main: 'epee', motif: 'ventre' } },
  ski: { nom: 'Sports d’hiver', tenue: { tete: 'bonnet', yeux: 'ski', cou: 'echarpe', dos: 'sac', pieds: 'glace' } },
  docteur: { nom: 'Docteur', tenue: { tete: 'diplome', yeux: 'rondes', cou: 'docteur', motif: 'ventre' } },
  fete: { nom: 'Anniversaire', tenue: { tete: 'gateau', yeux: 'coeurs', cou: 'noeud', main: 'moulin', motif: 'pois' } },
  reine: { nom: 'Royauté', tenue: { tete: 'couronne', cou: 'hermine', dos: 'cape', main: 'sucette', pieds: 'talons' } },
  licorne: { nom: 'Licorne', tenue: { tete: 'licorne', yeux: 'cils', dos: 'fee', main: 'sucette', pieds: 'nuages', motif: 'joues' } },
  jouet: { nom: 'Jouet mécanique', tenue: { tete: 'helice', cou: 'noeud', dos: 'cle', pieds: 'roulettes', motif: 'circuit' } },
  nimporte: { nom: 'N’importe quoi', tenue: { tete: 'canard', yeux: 'ressorts', cou: 'cravate', dos: 'tentacules', main: 'pain', pieds: 'lapins', motif: 'vache' } },
}
