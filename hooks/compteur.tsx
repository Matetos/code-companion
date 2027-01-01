import type { ClientElements, ClientModule, ClientPointerEvent, ClientSurface, RenderElement } from 'claude-code'

import { chrono, duree } from './chiffres'
import { type Parlee } from './langues'
import type { DemandeTableau, Mesure } from './mesures'
import { type Case, COTES, estDans, estHaute, LARGEUR_SIGNE, LIGNE, planDetail, type PlanDetail, ranger, type Rangement, type Rect, serrer, type Taille } from './rangement'

type Props = {
  mesures: Mesure[]
  taille: Taille
  /** La largeur à ne pas dépasser, en cellules. */
  large: number
  fond: string
  encre: string
  langue: Parlee
  /** Dans les réglages : on regarde, on ne clique pas. */
  estApercu: boolean
  /** Les mouvements légers : rien ne glisse. */
  estCalme: boolean
}

/** Gardé d'une image à l'autre : l'horloge et la souris, branchées une fois, lisent et écrivent là. */
type Vivant = {
  props: Props
  surface: ClientSurface<Etat>
  /** Le détail montré, et combien il est ouvert, de 0 à 1. Il reste le temps de se refermer. */
  detail: string | null
  estOuvert: boolean
  ouverture: number
  /** L'info sous la souris. */
  survol: string | null
  /** La ligne du détail sous la souris, parmi celles où l'on clique ; -1 sinon. */
  action: number
  /** Le remplissage dessiné, qui glisse vers le vrai. */
  niveaux: Record<string, number>
  arreter: (() => void) | undefined
  /** Ce que disaient les horloges à la dernière image. */
  dit: string
  /** La minuterie des horloges, et son pas ; infini quand rien n'avance tout seul. */
  horloge: (() => void) | undefined
  pas: number
}
type Etat = { vivant: Vivant; n: number }

/** Rien à l'œil, mais assez pour recevoir le clic. */
const INVISIBLE = 'rgba(128,128,128,0.01)'
const VIDE = 'rgba(128,128,128,0.4)'
const LEGER = 'rgba(128,128,128,0.25)'
const APPUI = 'rgba(128,128,128,0.5)'
const PAS_MS = 40
/** La part du chemin faite à chaque image. */
const OUVRE = 0.3
const GLISSE = 0.22

/** L'anneau : seize pixels sur une grille de sept, dans le sens de l'horloge, depuis le haut. */
const ANNEAU = [[3, 0], [4, 0], [5, 1], [6, 2], [6, 3], [6, 4], [5, 5], [4, 6], [3, 6], [2, 6], [1, 5], [0, 4], [0, 3], [0, 2], [1, 1], [2, 0]] as const
const RAPPORT = 2.05

const borner = (v: number) => Math.max(0, Math.min(1, v))

/** La valeur d'une info à cet instant, et ce qu'elle remplit. */
export function enDirect(m: Mesure, maintenant: number, langue: Parlee): { valeur: string; part: number } {
  const c = m.chrono

  if (c === undefined) {
    return { valeur: m.valeur, part: m.part }
  }

  if (c.genre === 'heure') {
    // Sans demander son fuseau au dessin, qui peut ne pas le connaître.
    return { valeur: new Date(maintenant + c.decalageMs).toISOString().slice(11, 16), part: m.part }
  }

  if (c.genre === 'depuis') {
    return { valeur: chrono(maintenant - c.t), part: m.part }
  }
  const reste = c.t - maintenant

  return { valeur: reste <= 0 ? c.fini : c.enMinutes ? duree(reste, langue) : chrono(Math.min(reste, c.dureeMs) + 999), part: borner(reste / c.dureeMs) }
}

const rangementDe = (v: Vivant) => ranger(v.props.mesures, v.props.taille, v.props.large)

/** La zone de dessin ; avant la première mise en page, l'app ne la connaît pas encore. */
const zoneDuDessin = (v: Vivant, r: { l: number; h: number }) => ({ l: v.surface.columns || r.l, h: v.surface.rows || r.h })

/** Une case du tableau, comptée depuis le coin de la zone. */
const poser = (c: Case, r: Rangement, zone: { l: number; h: number }): Rect => ({ x: zone.l - r.l + c.x, y: zone.h - r.h + c.y, l: c.l, h: c.h })

const planDe = (v: Vivant, m: Mesure): PlanDetail => {
  const r = rangementDe(v)
  const touchee = r.cases.find(c => v.props.mesures[c.rang]?.cle === m.cle)

  return planDetail(m, zoneDuDessin(v, r), r, touchee === undefined ? 0 : r.h - touchee.y - touchee.h)
}

const redessiner = (v: Vivant) => v.surface.setState({ vivant: v, n: (v.surface.state?.n ?? 0) + 1 })

/** Fait glisser ce qui doit bouger, puis s'arrête : au repos, rien ne tourne. */
function animer(v: Vivant) {
  const avancer = () => {
    const estCalme = v.surface.isMotionReduced || v.props.estCalme
    const but = v.estOuvert ? 1 : 0
    v.ouverture = estCalme || Math.abs(but - v.ouverture) < 0.04 ? but : v.ouverture + (but - v.ouverture) * OUVRE
    let bouge = v.ouverture !== but

    if (v.ouverture === 0) {
      v.detail = null
    }

    for (const m of v.props.mesures) {
      const { part } = enDirect(m, Date.now(), v.props.langue)
      const ici = v.niveaux[m.cle] ?? part
      const fini = estCalme || Math.abs(part - ici) < 0.005
      v.niveaux[m.cle] = fini ? part : ici + (part - ici) * GLISSE
      bouge ||= !fini
    }

    if (!bouge) {
      v.arreter?.()
      v.arreter = undefined
    }
  }

  if (v.arreter === undefined) {
    v.arreter = v.surface.every(PAS_MS, () => {
      avancer()
      redessiner(v)
    })
  }
}

function ouvrir(v: Vivant, m: Mesure | undefined) {
  v.estOuvert = m !== undefined
  v.detail = m?.cle ?? v.detail
  v.survol = null

  if (m?.aVoir === true) {
    v.surface.post({ tableau: { voir: m.cle } })
  }
  animer(v)
}

/** L'info sous la souris, ou rien. */
function viser(v: Vivant, x: number, y: number): Mesure | undefined {
  const r = rangementDe(v)
  const zone = zoneDuDessin(v, r)
  const touchee = r.cases.find(c => estDans(poser(c, r, zone), x, y))

  return touchee === undefined ? undefined : v.props.mesures[touchee.rang]
}

function suivreSouris(v: Vivant, e: ClientPointerEvent) {
  const x = e.fine?.x ?? e.x + 0.5
  const y = e.fine?.y ?? e.y + 0.5
  const visee = e.type === 'leave' ? undefined : viser(v, x, y)

  const montree = v.estOuvert ? v.props.mesures.find(m => m.cle === v.detail) : undefined
  const rang = montree === undefined || e.type === 'leave' ? -1 : planDe(v, montree).actions.findIndex(a => estDans(a, x, y))

  if (rang !== v.action) {
    v.action = rang
    redessiner(v)
  }

  if (e.type === 'down' && e.button === 'left' && !v.props.estApercu) {
    const action = montree?.actions[rang]

    if (action !== undefined) {
      v.surface.post(action.demande as Parameters<typeof v.surface.post>[0])

      // Ce qui ouvre autre chose referme le détail ; le reste se voit changer sur place.
      if (action.demande.tableau === undefined) {
        ouvrir(v, undefined)
      }

      return
    }

    ouvrir(v, visee === undefined || (v.estOuvert && visee.cle === v.detail) ? undefined : visee)
    redessiner(v)
  }
  const survol = visee?.cle ?? null

  if (survol !== v.survol && !v.estOuvert) {
    v.survol = survol
    redessiner(v)
  }
}

/** Chaque seconde pour un chronomètre, toutes les dix pour une heure ou des minutes, jamais s'il n'y a rien à faire avancer. */
export const pasDe = (mesures: readonly Mesure[]) =>
  Math.min(...mesures.map(m => (m.chrono === undefined ? Number.POSITIVE_INFINITY : m.chrono.genre === 'heure' || (m.chrono.genre === 'jusqua' && m.chrono.enMinutes) ? 10_000 : 1000)))

/** Règle la minuterie des horloges sur ce qui est affiché ; elle ne redessine que si un chiffre a changé. */
function remonter(v: Vivant) {
  const pas = pasDe(v.props.mesures)

  if (pas === v.pas) {
    return
  }
  v.horloge?.()
  v.pas = pas
  v.horloge = !Number.isFinite(pas)
    ? undefined
    : v.surface.every(pas, () => {
        const t = Date.now()
        const dit = v.props.mesures.map(m => (m.chrono === undefined ? '' : enDirect(m, t, v.props.langue).valeur)).join('|')

        if (dit !== v.dit) {
          v.dit = dit
          redessiner(v)
        }
      })
}

/** Les petites infos contre le bord droit, sans cadre. Un clic ouvre le détail de celle qu'on touche, un autre le referme. */
const Compteur: ClientModule<Props, Etat> = (props, surface) => {
  const { Box, Text } = surface.elements
  const v: Vivant = surface.state?.vivant ?? { props, surface, detail: null, estOuvert: false, ouverture: 0, survol: null, action: -1, niveaux: {}, arreter: undefined, dit: '', horloge: undefined, pas: 0 }
  v.props = props
  v.surface = surface
  const { mesures, taille, fond, encre, langue } = props

  if (surface.state === undefined) {
    surface.setState({ vivant: v, n: 0 })
    surface.onPointer(e => suivreSouris(v, e))
  }
  remonter(v)
  const maintenant = Date.now()
  const r = rangementDe(v)
  const zone = zoneDuDessin(v, r)
  const c = COTES[taille]
  // Avec les seules limites, pas besoin de signe pour les reconnaître.
  const aSigne = mesures.some(m => m.cle !== 'session' && m.cle !== 'semaine')
  const montree = mesures.find(m => m.cle === v.detail)
  const survolee = montree === undefined ? r.cases.find(x => mesures[x.rang]?.cle === v.survol) : undefined

  // Une jauge a bougé pendant qu'on ne regardait pas : elle y va en glissant.
  if (v.arreter === undefined && mesures.some(m => v.niveaux[m.cle] !== undefined && m.chrono === undefined && Math.abs((v.niveaux[m.cle] ?? 0) - m.part) > 0.005)) {
    animer(v)
  }
  for (const m of mesures) if (v.niveaux[m.cle] === undefined || (m.chrono !== undefined && v.arreter === undefined)) v.niveaux[m.cle] = enDirect(m, maintenant, langue).part

  // Pas de bord arrondi ici : l'app lui impose une taille bien plus grande.
  return (
    <Box width={surface.columns || '100%'} height={surface.rows || '100%'}>
      {r.cases.map(k => {
        const m = mesures[k.rang]

        if (m === undefined) {
          return null
        }
        const ou = poser(k, r, zone)
        const { valeur } = enDirect(m, maintenant, langue)
        const estUneLigne = c.estEnLigne && !estHaute(m.forme)
        const dessin = dessinerForme({ Box, Text }, m, taille, v.niveaux[m.cle] ?? m.part, aSigne)

        return (
          <Box key={`info-${m.cle}`} position="absolute" right={zone.l - ou.x - ou.l} bottom={zone.h - ou.y - ou.h} width={ou.l} height={ou.h} backgroundColor={INVISIBLE} flexDirection={estUneLigne ? 'row' : 'column'} alignItems="center" justifyContent={estUneLigne ? 'center' : 'flex-end'} gap={0.2}>
            {dessin}
            {/* Sans couleur : celle du texte de l'app, lisible en clair comme en sombre. */}
            <Text size="caption" weight="semibold" wrap="clip" tabular {...(m.forme === 'chiffre' && m.estAlerte && { color: m.couleur })}>
              {serrer(valeur)}
            </Text>
          </Box>
        )
      })}
      {/* Son nom, au-dessus d'elle, calé sur son bord droit : il ne sort jamais de la fenêtre. Dessiné après elles, il passe devant. */}
      {survolee !== undefined && (
        <Box position="absolute" right={Math.max(0, r.l - survolee.x - survolee.l)} bottom={r.h - survolee.y + 0.1} height={1.3} backgroundColor={fond} paddingX={0.6} alignItems="center">
          <Text color={encre} size="caption" wrap="clip">
            {mesures[survolee.rang]?.nom}
          </Text>
        </Box>
      )}
      {montree !== undefined && dessinerDetail({ Box, Text }, montree, planDe(v, montree), v, enDirect(montree, maintenant, langue).valeur, fond, encre)}
    </Box>
  )
}

type Peintres = Pick<ClientElements, 'Box' | 'Text'>

/** Ce qui est au-dessus du chiffre, ou à côté. */
function dessinerForme({ Box, Text }: Peintres, m: Mesure, taille: Taille, niveau: number, aSigne: boolean): RenderElement | null {
  const c = COTES[taille]
  const signe = (
    <Text size="caption" wrap="clip">
      {m.signe}
    </Text>
  )

  switch (m.forme) {
    case 'barre': {
      const haut = c.barre.h - (aSigne ? LIGNE : 0)

      return (
        <Box flexDirection="column" alignItems="center" flexShrink={0}>
          {aSigne && signe}
          <Box width={c.barre.l} height={haut} backgroundColor={VIDE} flexShrink={0}>
            <Box position="absolute" left={0} bottom={0} width={c.barre.l} height={haut * borner(niveau)} backgroundColor={m.couleur} />
          </Box>
        </Box>
      )
    }
    case 'anneau': {
      const p = c.pixel
      const plein = borner(niveau) * ANNEAU.length

      return (
        <Box width={p * 7} height={(p * 7) / RAPPORT} alignItems="center" justifyContent="center" flexShrink={0}>
          {ANNEAU.map(([x, y], i) => (
            <Box position="absolute" left={x * p} top={(y * p) / RAPPORT} width={p + 0.02} height={p / RAPPORT + 0.01} backgroundColor={i < Math.round(plein) || (i === 0 && niveau > 0) ? m.couleur : VIDE} />
          ))}
          {signe}
        </Box>
      )
    }
    case 'courbe': {
      const n = Math.max(7, m.suite.length)
      const l = c.courbe.l / n

      return (
        <Box flexDirection="column" alignItems="center" flexShrink={0}>
          {signe}
          <Box width={c.courbe.l} height={c.courbe.h} flexShrink={0}>
            {Array.from({ length: n }, (_, i) => {
              const v = m.suite[i - n + m.suite.length]

              return <Box position="absolute" left={i * l} bottom={0} width={l * 0.72} height={v === undefined ? 0.12 : Math.max(0.12, v * c.courbe.h)} backgroundColor={v === undefined || v === 0 ? VIDE : m.couleur} />
            })}
          </Box>
        </Box>
      )
    }
    case 'points':
      return m.suite.length === 0 ? (
        signe
      ) : (
        <Box height={LIGNE} width={LARGEUR_SIGNE.points?.(m) ?? 1} flexShrink={0}>
          {m.suite.map((v, i) => (
            <Box position="absolute" left={i * 0.55 + 0.05} top={0.5} width={0.43} height={0.21} backgroundColor={v > 0 ? m.couleur : VIDE} />
          ))}
        </Box>
      )
    case 'marches':
      return (
        <Box height={LIGNE} width={2.6} flexShrink={0}>
          {[1, 2, 3, 4, 5].map(i => (
            <Box position="absolute" left={(i - 1) * 0.52} bottom={0.1} width={0.4} height={i * 0.19} backgroundColor={i <= Math.round(niveau * 5) ? m.couleur : VIDE} />
          ))}
        </Box>
      )
    case 'chiffre':
      return signe
  }
}

/** Le détail s'ouvre vers le haut : ce qui dépasse encore est coupé. */
function dessinerDetail({ Box, Text }: Peintres, m: Mesure, plan: PlanDetail, { ouverture, action }: Pick<Vivant, 'ouverture' | 'action'>, valeur: string, fond: string, encre: string) {
  /** Dans le détail, tout se place depuis son propre coin. */
  const ici = (r: Rect) => ({ position: 'absolute' as const, left: r.x - plan.x, bottom: plan.y + plan.h - r.y - r.h, width: r.l, height: r.h })

  return (
    <Box key="detail" position="absolute" left={plan.x} top={plan.y + plan.h * (1 - ouverture)} width={plan.l} height={plan.h * ouverture} backgroundColor={fond} overflow="hidden">
      <Box {...ici(plan.titre)} justifyContent="space-between" alignItems="center" gap={1}>
        <Text color={encre} weight="semibold" wrap="truncate-end">
          {m.nom}
        </Text>
        <Text color={m.estAlerte ? m.couleur : encre} weight="semibold" wrap="clip" tabular>
          {valeur}
        </Text>
      </Box>
      {plan.lignes.map((r, i) => {
        const l = m.lignes[i]

        return l === undefined ? null : (
          <Box {...ici(r)} justifyContent="space-between" alignItems="center" gap={1}>
            <Text color={encre} size="footnote" {...(r.rangees > 1 ? { maxLines: r.rangees } : { wrap: 'truncate-end' as const })}>
              {l.texte}
            </Text>
            {l.valeur !== '' && (
              <Text color={encre} size="footnote" weight="semibold" wrap="clip" tabular>
                {l.valeur}
              </Text>
            )}
          </Box>
        )
      })}
      {plan.histo !== null && (
        <Box {...ici(plan.histo)} justifyContent="space-between" alignItems="flex-end">
          {m.histo.map(x => (
            <Box flexDirection="column" alignItems="center" width={2.4} flexShrink={0}>
              <Box width={1.6} height={Math.max(0.1, x.h * 1.2)} backgroundColor={x.h > 0 ? m.couleur : VIDE} flexShrink={0} />
              <Text color={encre} size="caption" wrap="clip">
                {x.nom}
              </Text>
            </Box>
          ))}
        </Box>
      )}
      {plan.actions.map((r, i) => {
        const a = m.actions[i]

        return a === undefined ? null : (
          <Box key={`action-${i}`} {...ici({ ...r, y: r.y + 0.1, h: r.h - 0.15 })} backgroundColor={i === action ? APPUI : LEGER} justifyContent="space-between" alignItems="center" paddingX={0.6} gap={1}>
            <Text color={encre} size="footnote" wrap="truncate-end">
              {a.texte}
            </Text>
            {a.valeur !== '' && (
              <Text color={encre} size="footnote" weight="semibold" wrap="clip" tabular>
                {a.valeur}
              </Text>
            )}
          </Box>
        )
      })}
    </Box>
  )
}

export default Compteur
