/** L'anglais, chaque phrase française servant de clé. Un fichier par domaine, réunis ici. */
import { EN_AVENTURE } from './en-aventure'
import { EN_BASE } from './en-base'
import { EN_CARACTERES } from './en-caracteres'
import { EN_CHIFFRES } from './en-chiffres'
import { EN_DECORS } from './en-decors'
import { EN_GARDE_ROBE } from './en-garde-robe'
import { EN_GESTES } from './en-gestes'
import { EN_TABLEAU } from './en-tableau'

export const EN: Readonly<Record<string, string>> = { ...EN_AVENTURE, ...EN_BASE, ...EN_CARACTERES, ...EN_CHIFFRES, ...EN_DECORS, ...EN_GARDE_ROBE, ...EN_GESTES, ...EN_TABLEAU }
