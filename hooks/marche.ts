import { GRILLE } from './bot'

// Une cellule est environ deux fois plus haute que large.
const RAPPORT = 2.05
const UNITE = 0.7
export const TAILLE = { l: GRILLE.l * UNITE, h: (GRILLE.h * UNITE) / RAPPORT }
/** Largeur et hauteur d'un pixel du bot, en cellules. */
export const PIXEL = { l: UNITE, h: UNITE / RAPPORT }

const PETIT = 0.42
export const VOL_MS = 800

export type Region = { columns: number; rows: number }
export type Place = { x: number; y: number; s: number }
export type Marche = { t: number; phase: 'maison' | 'part' | 'absent' | 'revient'; debut: number; pos: Place; de?: Place }

/** L'échelle voulue, ou moins si la hauteur manque. */
export const echelleSure = (voulue: number, r: Region) => (r.rows > 0 ? Math.min(voulue, r.rows / (TAILLE.h * 1.08)) : voulue)

const doux = (p: number) => p * p * (3 - 2 * p)
const entre = (a: number, b: number, p: number) => a + (b - a) * p

/** Sa place sur la barre ; `s` est plus petit pour un petit tout seul. */
export const maison = (r: Region, s = 1): Place => ({ x: 1, y: Math.max(0, r.rows - TAILLE.h * s), s })
/** Vers la droite et le haut, du côté de tes bulles. */
export const loin = (r: Region, s = 1): Place => ({ x: r.columns * 0.6, y: Math.max(0, r.rows - 13), s: PETIT * s })

export const depart = (r: Region, s = 1): Marche => ({ t: 0, phase: 'maison', debut: 0, pos: maison(r, s) })

/** Un pas de plus, pour le bot de la barre ; `ici`, où le jeu l'a laissé. */
export function avancer(m: Marche, estParti: boolean, r: Region, pas: number, ici?: Place, s = 1): Marche {
  const t = m.t + pas
  const p = Math.min(1, (t - m.debut) / VOL_MS)
  const changer = (phase: Marche['phase'], pos: Place): Marche => ({ t, phase, debut: t, pos })
  const vol = (de: Place, vers: Place): Place => ({
    x: entre(de.x, vers.x, doux(p)),
    y: entre(de.y, vers.y, doux(p)) - 1.2 * Math.sin(p * Math.PI),
    s: entre(de.s, vers.s, doux(p)),
  })

  switch (m.phase) {
    case 'maison':
      return estParti ? { ...changer('part', ici ?? maison(r, s)), de: ici ?? maison(r, s) } : { ...m, t, pos: maison(r, s) }
    case 'part':
      return p >= 1 ? changer('absent', loin(r, s)) : { ...m, t, pos: vol(m.de ?? maison(r, s), loin(r, s)) }
    case 'absent':
      return estParti ? { ...m, t } : changer('revient', loin(r, s))
    case 'revient':
      return p >= 1 ? changer('maison', maison(r, s)) : { ...m, t, pos: vol(loin(r, s), maison(r, s)) }
  }
}

const PASSAGE_MS = 380

/** Le temps passé dans une bulle : un passage par ligne de texte, à peu près. */
export const dureeLecture = (texte: string) =>
  PASSAGE_MS * Math.min(10, Math.max(4, Math.ceil(texte.length / 75) + texte.split('\n').length - 1))

// Les mesures de l'app, en cellules du bot : un texte de 14 px, des lignes de 20, sur des cellules de 8,3 sur 17.
const EM = 1.69
const LIGNE = 1.18
const MARGE = { l: 1.7, h: 0.55 }
/** L'app coupe la bulle dessinée par le mod à ce nombre de lignes. */
export const LIGNES_MAX = 14

const largeurDe = (mot: string) => {
  let em = 0

  for (const c of mot) {
    em += /[il.,;:!'’|jftr()]/.test(c) ? 0.32 : /[mwMW@%]/.test(c) ? 0.84 : /\p{Lu}/u.test(c) ? 0.66 : c === ' ' ? 0.26 : 0.54
  }

  return em * EM
}

/** La largeur de chaque ligne du message, une fois replié dans la bulle. C'est une estimation. */
export function lignesDe(texte: string, columns: number): number[] {
  const dispo = Math.max(4, columns - 2 * MARGE.l)
  const lignes: number[] = []

  for (const paragraphe of texte.split('\n')) {
    let large = 0

    for (const mot of paragraphe.split(' ')) {
      const l = largeurDe(mot)

      if (large > 0 && large + 0.26 * EM + l > dispo) {
        lignes.push(large)
        large = Math.min(l, dispo)
      } else {
        large = Math.min(dispo, large + (large > 0 ? 0.26 * EM : 0) + l)
      }
    }
    lignes.push(large)
  }

  return lignes.slice(0, LIGNES_MAX)
}

/** La hauteur de la bulle, marges comprises. */
export const hauteurDe = (lignes: number) => lignes * LIGNE + 2 * MARGE.h

/** Jusqu'où descendre : un peu plus haut que le bord, car la hauteur est estimée et l'app coupe ce qui dépasse. */
const plancherDe = (lignes: number) => hauteurDe(lignes) - (lignes < 3 ? 0 : 0.5 + 0.09 * lignes)

/**
 * Où est le petit numéro `i` dans la bulle. Il fouille au hasard : il file d'un endroit à l'autre, et s'arrête
 * un instant à chacun. Il entre et sort par les côtés.
 */
export function fouiller(texte: string, columns: number, dureeMs: number, t: number, i: number): Place {
  const lignes = lignesDe(texte, columns)
  const s = Math.min(PETIT * 0.62, (0.8 * hauteurDe(lignes.length)) / TAILLE.h)
  const large = TAILLE.l * s
  const haut = TAILLE.h * s
  // Toujours le même hasard pour le même petit : la place ne dépend que du temps.
  const des = (n: number) => Math.abs(Math.sin((i + 1) * 127.1 + n * 311.7) * 43758.5453) % 1
  const etapes = Math.max(3, Math.round(dureeMs / 480))
  const retard = Math.min(i * 140, dureeMs * 0.25)
  const avance = (Math.min(Math.max(0, t - retard), dureeMs - retard - 1) / (dureeMs - retard)) * etapes
  const k = Math.floor(avance)
  const arret = (n: number) => {
    if (n === 0 || n === etapes) {
      return { x: (i + n) % 2 === 0 ? -large : columns, y: (hauteurDe(lignes.length) - haut) * des(n) * 0.8 }
    }
    const rang = Math.min(lignes.length - 1, Math.floor(des(n) * lignes.length))

    return {
      x: MARGE.l + des(n + 50) * Math.max(0, (lignes[rang] ?? 0) - large),
      y: Math.max(0, Math.min(plancherDe(lignes.length) - haut, MARGE.h + (rang + 0.5) * LIGNE - haut / 2)),
    }
  }
  const de = arret(k)
  const vers = arret(k + 1)
  const p = doux(Math.min(1, (avance - k) / 0.6))

  return { x: entre(de.x, vers.x, p), y: entre(de.y, vers.y, p) - 0.3 * Math.sin(p * Math.PI), s }
}

/**
 * Où est le bot dans la bulle après `t` millisecondes. Il la parcourt d'un trait, ligne après ligne, un coup vers
 * la droite et un coup vers la gauche : il entre par la gauche, et sort par un côté.
 */
export function dansLaBulle(texte: string, columns: number, dureeMs: number, t: number): Place {
  const lignes = lignesDe(texte, columns)
  const passages = Math.max(1, Math.round(dureeMs / PASSAGE_MS))
  const avance = (Math.min(Math.max(0, t), dureeMs - 1) / dureeMs) * passages
  const i = Math.floor(avance)
  const f = avance - i
  // Une bulle d'une ligne est plus basse que lui : il s'y fait plus petit.
  const s = Math.min(PETIT, hauteurDe(lignes.length) / TAILLE.h)
  const large = TAILLE.l * s
  const haut = TAILLE.h * s
  const rang = (n: number) => (passages === 1 ? 0 : (Math.min(n, passages - 1) / (passages - 1)) * (lignes.length - 1))
  const gauche = MARGE.l - large * 0.3
  const fin = (n: number) => Math.max(gauche + large, MARGE.l + (lignes[Math.round(rang(n))] ?? 0) - large * 0.7)
  const versDroite = i % 2 === 0
  const hors = [-large, columns] as const
  const de = i === 0 ? hors[0] : versDroite ? gauche : fin(i - 1)
  const vers = i === passages - 1 ? (versDroite ? hors[1] : hors[0]) : versDroite ? fin(i) : gauche
  // Le changement de ligne se fait en bout de course, sur un petit saut.
  const descente = Math.max(0, (f - 0.75) / 0.25)
  const ligne = rang(i) + (rang(i + 1) - rang(i)) * descente
  const y = MARGE.h + (ligne + 0.5) * LIGNE - haut / 2

  return {
    x: de + (vers - de) * (f * 0.6 + 0.4 * doux(f)),
    y: Math.max(0, Math.min(plancherDe(lignes.length) - haut, y)) - 0.25 * Math.sin(f * Math.PI * 3) ** 2 * (lignes.length > 2 ? 1 : 0),
    s,
  }
}
