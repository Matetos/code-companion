/** L'anglais de la version 0.21. Ce qui vient après a son propre fichier. */
import { EN_ECRANS } from './en-ecrans'
import { EN_PAROLES } from './en-paroles'
import { EN_REACTIONS } from './en-reactions'

export const EN_BASE: Readonly<Record<string, string>> = { ...EN_ECRANS, ...EN_PAROLES, ...EN_REACTIONS }
