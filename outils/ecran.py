"""Dessine ce qu'on voit au-dessus de la barre de texte : le grand, sa bulle, son menu, les petits et les jauges.

    python outils/ecran.py sortie.png menu objets tenue objectifs        une image par page du menu
    python outils/ecran.py sortie.png scene "bavarder(); await ui.advance(300)"

Options : --colonnes 110 --rangees 18 --jeu debut|milieu|libre --petits 3 --theme taverne --langue en --reglages '{"taille":"grande"}'
C'est une approximation : les lettres ne sont pas celles de l'app, mais les places et les couleurs le sont.
"""
import argparse, json, os, shutil, subprocess, sys, tempfile
from PIL import Image, ImageColor, ImageDraw, ImageFont
import re

ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
X, Y, EM = 11, 22.5, 20
TEST = """import { test } from 'claude-code/testing'
import { AVENTURE_VIDE, avancer, ouvertsDe, progressionDe } from '../hooks/aventure'
import { casesDe, menuDe, NOMS_PAGES, type Page } from '../hooks/menu'
import { TAILLE } from '../hooks/marche'
import { depart, discussion, FLOTTE, heure, langue, LIBRE, MIDI } from './aide'
const O = %s
const MILIEU = avancer(AVENTURE_VIDE, { plus: { messages: 320, ecrits: 1_200_000, lus: 90_000_000, travailMs: 6 * 3600_000, outils: 900, fichiers: 60, lignes: 4000, recherches: 80, commits: 12, petits: 6, serie: 4, appMs: 11 * 3600_000, caresses: 4, piques: 30, dons: 12, parties: 5, longueMs: 400_000, jours: 9 }, vus: { themes: ['a', 'b', 'c', 'd'], objets: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] } }, MIDI)
const JEU = { debut: { ...AVENTURE_VIDE, comptes: { messages: 2, ecrits: 4200 } }, milieu: { ...MILIEU, neufs: ['objet:skate', 'tenue:parisien'] }, libre: { ...MILIEU, estLibre: true } }[O.jeu as 'debut']
const ligne = (sessionId: string, title: string, state: string) => ({ sessionId, title, state, live: true, isArchived: false, nestedUnder: 'local_moi', startedBy: 'local_moi' })
type Noeud = { type: string; props: Record<string, unknown>; children: unknown[] }
test('ecran', async ($, on) => {
  heure.ms = MIDI
  langue.code = O.langue === 'en' ? 'en_US.UTF-8' : 'fr_FR.UTF-8'
  discussion(on, 'a', new Map<string, unknown>([['aventure', JEU], ['menu-vu', true], ['themes', { defaut: O.theme }], ['reglages', O.reglages], ['limites', { quand: 5, liste: [{ kind: 'five_hour', percentUsed: 79, resetsAt: '2027-01-01T12:00:00Z' }, { kind: 'seven_day', percentUsed: 32, resetsAt: '2027-01-04T12:00:00Z' }] }]]))
  const petits = ['Pôle Menus', 'Pôle Son', 'Pôle Décors', 'Pôle Textes', 'Pôle Cartes', 'Pôle Règles', 'Pôle Tests'].slice(0, O.petits).map((n, i) => ligne(`p${i}`, n, i %% 3 === 1 ? 'needs_input' : 'working'))
  on('mcp.call', () => ({ value: { content: [{ type: 'text', text: JSON.stringify(petits) }], isError: false } }) as never)
  await $.session.start(depart('C:\\\\Projets\\\\Recettes'))
  const r = { columns: O.colonnes, rows: O.rangees }
  const ui = await $.ui.mount({ ...FLOTTE, props: { ...FLOTTE.props, floatRows: r.rows, floatColumns: r.columns } } as never) as never as { resize: (t: object) => Promise<void>; advance: (ms: number) => Promise<void>; pointer: (p: object) => Promise<void>; find: (q: object) => Promise<Noeud | undefined>; findAll: (q: object) => Promise<Noeud[]> }
  for (const cle of ['mascotte', 'petits']) { try { await ui.resize({ ...r, in: cle }) } catch { /* pas de petits */ } }
  const client = async (cle: string) => (await ui.find({ type: 'Client', key: cle }))?.props
  const jauges = await client('compteur')
  try { await ui.resize({ columns: Number(jauges?.width), rows: Number(jauges?.height), in: 'compteur' }) } catch { /* sans jauges */ }
  await ui.advance(3200)
  const grand = () => ({ x: 1, y: r.rows - TAILLE.h, s: 1 })
  const souris = (type: string, x: number, y: number, button = 'left') => ui.pointer({ type, x, y, button, in: 'mascotte' })
  const montrer = async (titre: string) => {
    const dessins: unknown[] = []
    for (const cle of ['compteur', 'petits', 'mascotte']) {
      // La racine est une boîte sans place à elle ; on garde le premier élément, avec tout ce qu'il contient.
      try { const c = await client(cle); const [racine] = await ui.findAll({ type: 'Box', in: cle }); if (racine !== undefined) dessins.push({ cle, l: Number(c?.width), h: Number(c?.height), racine }) } catch { /* absent */ }
    }
    console.log('@@' + JSON.stringify({ titre, dessins }))
  }
  const jeu = progressionDe(JEU, O.langue === 'en' ? 'en' : 'fr')
  const contenu = { ...LIBRE, ouverts: new Set(ouvertsDe(JEU)), jeu }
  const page = async (p: Page, rayon: string | null = null) => {
    await souris('down', 8, r.rows - 3, 'right'); await souris('up', 8, r.rows - 3, 'right'); await ui.advance(200)
    const k = menuDe(grand(), r, p, 1, 0)?.onglets[NOMS_PAGES.indexOf(p)]
    await souris('down', (k?.x ?? 0) + 2, (k?.y ?? 0) + 0.7); await ui.advance(80)
    if (rayon !== null) { const cases = casesDe(p, contenu); const c = menuDe(grand(), r, p, cases.length, 0)?.cases.find(x => cases[x.rang]?.rayon === rayon); await souris('down', (c?.x ?? 0) + 2, (c?.y ?? 0) + 0.7); await ui.advance(80) }
    await montrer(p + (rayon === null ? '' : ' ' + rayon))
    await souris('down', 8, r.rows - 3, 'right'); await souris('up', 8, r.rows - 3, 'right'); await ui.advance(200)
  }
  const piquer = async () => { await souris('down', 8, r.rows - 3); await souris('up', 8, r.rows - 3); await ui.advance(120) }
  void [page, piquer, contenu]
  %s
})
"""


def couleur(c):
    m = re.match(r'rgba?\(([^)]*)\)', str(c))
    if m:
        v = [float(x) for x in m[1].split(',')]
        return (int(v[0]), int(v[1]), int(v[2]), int(255 * (v[3] if len(v) > 3 else 1)))
    try:
        return ImageColor.getcolor(str(c), 'RGBA')
    except ValueError:
        return (230, 225, 220, 255)


class Toile:
    def __init__(self, l, h, fond):
        self.image = Image.new('RGBA', (int(l * X), int(h * Y)), fond)
        self.polices = {}

    def police(self, taille, gras, emoji=False):
        cle = (taille, gras, emoji)
        if cle not in self.polices:
            self.polices[cle] = ImageFont.truetype('C:/Windows/Fonts/' + ('seguiemj.ttf' if emoji else 'seguisb.ttf' if gras else 'segoeui.ttf'), taille)
        return self.polices[cle]

    def plaque(self, x, y, l, h, c):
        if l * X < 1 or h * Y < 1:
            return
        couche = Image.new('RGBA', self.image.size, (0, 0, 0, 0))
        ImageDraw.Draw(couche).rectangle((x * X, y * Y, (x + l) * X - 1, (y + h) * Y - 1), fill=couleur(c))
        self.image = Image.alpha_composite(self.image, couche)

    def morceaux(self, texte):
        return [m for m in re.split(r'([\u2190-\u2bff\U0001F000-\U0001FFFF]\ufe0f?)', texte) if m]

    def mesurer(self, texte, taille, gras):
        return sum(self.police(taille, gras, ord(m[0]) >= 0x2190).getlength(m) for m in self.morceaux(texte)) / X

    def texte(self, x, y, l, h, texte, c, taille, gras, milieu, coupe):
        if coupe:
            while texte and self.mesurer(texte, taille, gras) > l:
                texte = texte[:-2].rstrip('…') + '…' if len(texte) > 2 else ''
        pris = self.mesurer(texte, taille, gras)
        px, py = (x + (max(0, l - pris) / 2 if milieu else 0)) * X, (y + h / 2) * Y
        d = ImageDraw.Draw(self.image)
        for m in self.morceaux(texte):
            emoji = ord(m[0]) >= 0x2190
            f = self.police(taille, gras, emoji)
            d.text((px, py), m, fill=couleur(c)[:3], font=f, anchor='lm', embedded_color=True)
            px += f.getlength(m)


def style(n):
    p = n.get('props') or {}
    return {'caption': 15, 'footnote': 17}.get(p.get('size'), EM), p.get('bold') or p.get('weight') in ('semibold', 'bold')


def texte_de(n):
    return ''.join(c if isinstance(c, (str, int, float)) else texte_de(c) for c in plat(n.get('children', [])) if c is not None and not isinstance(c, bool)) if isinstance(n, dict) else ''


def plat(xs):
    for x in xs if isinstance(xs, list) else [xs]:
        if isinstance(x, list):
            yield from plat(x)
        elif x is not None and not isinstance(x, bool):
            yield x


def taille_de(t, n):
    """La place que prend un élément dans le flux, en cellules."""
    if not isinstance(n, dict):
        return (0, 0)
    p = n.get('props') or {}
    if n['type'] == 'Text':
        taille, gras = style(n)
        lignes = texte_de(n).split('\n')
        return (max(t.mesurer(x, taille, gras) for x in lignes), len(lignes) * taille * 1.35 / Y)
    enfants = [e for e in plat(n.get('children', [])) if isinstance(e, dict) and (e.get('props') or {}).get('position') != 'absolute']
    tailles = [taille_de(t, e) for e in enfants]
    g = p.get('gap', 0) if isinstance(p.get('gap', 0), (int, float)) else 0.4
    colonne = p.get('flexDirection') == 'column'
    l = (max if colonne else sum)([x[0] for x in tailles] or [0]) + (0 if colonne else g * max(0, len(tailles) - 1))
    h = (sum if colonne else max)([x[1] for x in tailles] or [0]) + (g * max(0, len(tailles) - 1) if colonne else 0)
    nb = lambda v, d: v if isinstance(v, (int, float)) else d
    return (nb(p.get('width'), l + 2 * p.get('paddingX', 0)), nb(p.get('height'), h + 2 * p.get('paddingY', 0)))


def dessiner(t, n, x, y, l, h):
    """Dessine l'élément dans sa place ; les boîtes absolues se placent depuis le coin de leur parent."""
    if not isinstance(n, dict):
        return
    p = n.get('props') or {}
    if n['type'] == 'Text':
        taille, gras = style(n)
        lignes = texte_de(n).split('\n')
        for i, ligne in enumerate(lignes):
            t.texte(x, y + i * h / len(lignes), l, h / len(lignes), ligne, p.get('color', '#e8e0d8'), taille, gras, False, True)
        return
    if p.get('backgroundColor'):
        t.plaque(x, y, l, h, p['backgroundColor'])
    enfants = [e for e in plat(n.get('children', [])) if isinstance(e, dict)]
    flux = [e for e in enfants if (e.get('props') or {}).get('position') != 'absolute']
    px, py = p.get('paddingX', 0), p.get('paddingY', 0)
    tailles = [taille_de(t, e) for e in flux]
    colonne = p.get('flexDirection') == 'column'
    g = p.get('gap', 0) if isinstance(p.get('gap', 0), (int, float)) else 0.4
    dans = (l - 2 * px, h - 2 * py)
    total = sum(s[1 if colonne else 0] for s in tailles) + g * max(0, len(flux) - 1)
    libre = dans[1 if colonne else 0] - total
    j = p.get('justifyContent', 'flex-start')
    ou = {'center': libre / 2, 'flex-end': libre}.get(j, 0)
    entre = libre / max(1, len(flux) - 1) if j == 'space-between' else 0
    ou = max(0, ou)
    suivants = {}
    for e, (el, eh) in zip(flux, tailles):
        c = p.get('alignItems', 'stretch')
        if colonne:
            el = min(el, dans[0]) if c != 'stretch' else dans[0]
            place = (x + px + {'center': (dans[0] - el) / 2, 'flex-end': dans[0] - el}.get(c, 0), y + py + ou, el, eh)
            ou += eh + g + entre
        else:
            el = min(el, dans[0] - ou + 0.01)
            haut = eh if c != 'stretch' else max(eh, 0) if e['type'] == 'Text' else dans[1]
            place = (x + px + ou, y + py + {'center': (dans[1] - haut) / 2, 'flex-end': dans[1] - haut}.get(c, 0), el, haut)
            ou += el + g + entre
        suivants[id(e)] = place
    for e in enfants:
        if id(e) in suivants:
            dessiner(t, e, *suivants[id(e)])
            continue
        q = (e.get('props') or {})
        el, eh = taille_de(t, e)
        ex = x + q['left'] if 'left' in q else x + l - q['right'] - el if 'right' in q else x
        ey = y + q['top'] if 'top' in q else y + h - q['bottom'] - eh if 'bottom' in q else y
        dessiner(t, e, ex, ey, el, eh)


def main():
    a = argparse.ArgumentParser()
    a.add_argument('sortie'); a.add_argument('quoi', choices=['menu', 'scene']); a.add_argument('reste', nargs='*')
    a.add_argument('--colonnes', type=int, default=110); a.add_argument('--rangees', type=int, default=18); a.add_argument('--jeu', default='milieu')
    a.add_argument('--petits', type=int, default=3); a.add_argument('--theme', default='taverne'); a.add_argument('--langue', default='fr'); a.add_argument('--reglages', default='{}')
    o = a.parse_args()
    options = {k: getattr(o, k) for k in ('colonnes', 'rangees', 'jeu', 'petits', 'theme', 'langue')} | {'reglages': json.loads(o.reglages)}
    etapes = ''.join(f"await page('{p.split(':')[0]}'{', ' + json.dumps(p.split(':')[1]) if ':' in p else ''}); " for p in o.reste) if o.quoi == 'menu' else ' '.join(o.reste) + "\n  await montrer('scene')"
    with tempfile.TemporaryDirectory() as d:
        for n in ('hooks', 'types', '.claude-plugin'):
            shutil.copytree(os.path.join(ICI, n), os.path.join(d, n))
        shutil.copy(os.path.join(ICI, 'tsconfig.json'), d)
        os.mkdir(os.path.join(d, 'tests'))
        shutil.copy(os.path.join(ICI, 'tests', 'aide.ts'), os.path.join(d, 'tests'))
        with open(os.path.join(d, 'tests', 'ecran.test.tsx'), 'w', encoding='utf-8') as f:
            f.write(TEST % (json.dumps(options), etapes))
        r = subprocess.run([os.environ.get('CLAUDE_CODE_EXECPATH') or 'claude', 'plugin', 'test', d], capture_output=True, text=True, encoding='utf-8')
    vues = [json.loads(l[2:]) for l in (r.stdout + r.stderr).splitlines() if l.startswith('@@')]
    if not vues:
        sys.exit((r.stdout + r.stderr)[-3000:])
    images = []
    for v in vues:
        t = Toile(o.colonnes, o.rangees + 1, '#2a2126')
        for i in range(o.rangees):
            t.texte(8, i, 90, 1, 'Le texte de la discussion passe derrière, comme dans l’app.' if i % 2 == 0 else '', '#6b5f62', EM, False, False, False)
        for z in v['dessins']:
            l, h = (o.colonnes, o.rangees) if z['cle'] != 'compteur' else (z['l'], z['h'])
            dessiner(t, z['racine'], o.colonnes - l if z['cle'] == 'compteur' else 0, o.rangees - h, l, h)
        t.plaque(0, o.rangees, o.colonnes, 1, '#1b1512')
        images.append(t.image)
    tout = Image.new('RGB', (images[0].width, sum(i.height + 10 for i in images)), 'white')
    for i, im in enumerate(images):
        tout.paste(im.convert('RGB'), (0, i * (im.height + 10)))
    tout.save(o.sortie)
    print(o.sortie, [v['titre'] for v in vues])


main()
