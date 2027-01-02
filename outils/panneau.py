"""Dessine les pages du panneau, comme une page web.

    python outils/panneau.py sortie.png claude tenue discussion:claude discussion:themes
    python outils/panneau.py sortie.png infos --largeur 420 --langue en --ici '{"compagnon":"bidouf"}' --reglages '{}'

Chaque page est une colonne. `discussion:` ouvre le côté « Cette discussion ». --appuyer cle appuie d'abord sur des boutons.
C'est une approximation : les boutons de l'app sont un peu différents, mais l'ordre, les textes et les places sont là.
"""
import argparse, base64, html, json, os, shutil, subprocess, sys, tempfile

ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
TEST = """import { test } from 'claude-code/testing'
import { depart, discussion, langue, PANE } from './aide'
const O = %s
type Banc = { press: (q: object) => Promise<void>; findAll: (q: object) => Promise<unknown[]>; unmount: () => Promise<void> }
test('panneau', async ($, on) => {
  langue.code = O.langue === 'en' ? 'en_US.UTF-8' : 'fr_FR.UTF-8'
  discussion(on, 'a', new Map<string, unknown>([['menu-vu', true], ['reglages', O.reglages], ['ici:local_moi', O.ici], ...(O.theme === '' ? [] : [['choix:a', O.theme] as [string, unknown]])]))
  await $.session.start(depart(O.dossier))
  const ui = (await $.ui.mount({ ...PANE, props: { ...PANE.props, bodyColumns: Math.round(O.largeur / 8) }, surface: 'desktop' } as never)) as never as Banc
  for (const p of O.pages) {
    const [ou, page] = p.includes(':') ? p.split(':') : ['general', p]
    try { await ui.press({ key: 'onglet-reglages' }) } catch { /* l'accueil */ }
    try { await ui.press({ key: `ou-${ou}` }) } catch { /* l'accueil */ }
    try { await ui.press({ key: `onglet-${page}` }) } catch { /* l'accueil */ }
    for (const cle of O.appuyer) { try { await ui.press({ key: cle }) } catch { /* pas sur cette page */ } }
    const [racine] = await ui.findAll({ type: 'Box' })
    const texte = JSON.stringify(racine)
    console.log('@@' + JSON.stringify({ titre: p, poids: texte.length, racine }))
  }
})
"""
ESPACE = {'none': 0, 'xs': 4, 'sm': 8, 'md': 12, 'lg': 16, 'xl': 24}
X, Y = 8, 18


def mesure(v, unite):
    return v if isinstance(v, str) and v.endswith('%') else f'{ESPACE[v]}px' if v in ESPACE else f'{v * unite}px' if isinstance(v, (int, float)) else str(v)


def plat(xs):
    for x in xs if isinstance(xs, list) else [xs]:
        if isinstance(x, list):
            yield from plat(x)
        elif x is not None and not isinstance(x, bool):
            yield x


def page(n, sombre):
    if not isinstance(n, dict):
        return html.escape(str(n))
    p, genre = n.get('props') or {}, n['type']
    dedans = ''.join(page(c, sombre) for c in plat(n.get('children', [])))
    if genre == 'Text':
        s = f"font-size:{ {'caption': 11, 'footnote': 12, 'heading': 16, 'title': 20}.get(p.get('size'), 14)}px;font-weight:{ {'semibold': 600, 'bold': 700, 'medium': 500}.get(p.get('weight'), 700 if p.get('bold') else 400)};"
        s += ('opacity:.62;' if p.get('dimColor') else '') + (f"color:{p['color']};" if p.get('color') else '') + ('white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' if str(p.get('wrap', '')).startswith('truncate') else '')
        return f'<span style="{s}">{dedans}</span>'
    if genre == 'Button':
        if p.get('plain'):
            return f'<div style="cursor:pointer;min-width:0;">{dedans or html.escape(p.get("label", ""))}</div>'
        fond = ('#d97757', '#fff') if p.get('variant') == 'primary' else ('rgba(140,140,140,.22)', 'inherit')
        return f'<div style="background:{fond[0]};color:{fond[1]};border-radius:7px;padding:4px 10px;font-size:13px">{dedans or html.escape(p.get("label", ""))}</div>'
    if genre in ('Image', 'Svg', 'Client', 'Input', 'TextInput', 'Select', 'Progress'):
        source = p.get('source') or {}
        svg = source.get('svg') if isinstance(source, dict) else source if '<svg' in str(source) else None
        svg = svg or p.get('svg') or p.get('markup')
        l, h = p.get('width') or p.get('columns'), p.get('height') or p.get('rows')
        unite = (1, 1) if genre in ('Image', 'Svg') and p.get('width') else (X, Y)
        taille = (f'width:{mesure(l, unite[0])};' if l else '') + (f'height:{mesure(h, unite[1])};' if h else '')
        if isinstance(svg, str):
            return f'<img style="{taille}flex:none" src="data:image/svg+xml;base64,{base64.b64encode(svg.encode()).decode()}">'
        return f'<div style="{taille}background:rgba(140,140,140,.18);font-size:11px;min-height:20px;min-width:40px">{genre} {html.escape(str(p.get("placeholder") or p.get("value") or p.get("module") or ""))}{dedans}</div>'
    s = f"display:flex;box-sizing:border-box;min-width:0;flex-direction:{p.get('flexDirection', 'row')};flex-shrink:{p.get('flexShrink', 1)};flex-grow:{p.get('flexGrow', 0)};"
    for cle, css, unite in (('gap', 'gap', Y), ('columnGap', 'column-gap', X), ('rowGap', 'row-gap', Y), ('width', 'width', X), ('height', 'height', Y), ('minWidth', 'min-width', X), ('maxWidth', 'max-width', X), ('minHeight', 'min-height', Y), ('top', 'top', Y), ('bottom', 'bottom', Y), ('left', 'left', X), ('right', 'right', X)):
        if p.get(cle) is not None:
            s += f'{css}:{mesure(p[cle], X if cle == "gap" and p.get("flexDirection", "row") == "row" and not isinstance(p[cle], str) else unite)};'
    if p.get('paddingX') or p.get('paddingY'):
        s += f"padding:{mesure(p.get('paddingY', 0), Y)} {mesure(p.get('paddingX', 0), X)};"
    for cle, css in (('flexWrap', 'flex-wrap'), ('alignItems', 'align-items'), ('justifyContent', 'justify-content'), ('backgroundColor', 'background'), ('position', 'position'), ('overflow', 'overflow')):
        if p.get(cle):
            s += f'{css}:{p[cle]};'
    if p.get('position') != 'absolute':
        s += 'position:relative;'
    if p.get('borderStyle'):
        s += f"border:1.5px solid {p.get('borderColor', '#888')};border-radius:{10 if p['borderStyle'] == 'round' else 0}px;"
    return f'<div style="{s}">{dedans}</div>'


def main():
    a = argparse.ArgumentParser()
    a.add_argument('sortie'); a.add_argument('pages', nargs='+')
    a.add_argument('--largeur', type=int, default=400); a.add_argument('--langue', default='fr'); a.add_argument('--theme', default=''); a.add_argument('--dossier', default='/home/lea/recettes')
    a.add_argument('--ici', default='{}'); a.add_argument('--reglages', default='{"langue":"auto"}'); a.add_argument('--appuyer', nargs='*', default=[]); a.add_argument('--hauteur', type=int, default=1500)
    o = a.parse_args()
    options = {k: getattr(o, k) for k in ('pages', 'largeur', 'langue', 'theme', 'dossier', 'appuyer')} | {'ici': json.loads(o.ici), 'reglages': json.loads(o.reglages)}
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        for n in ('hooks', 'types', '.claude-plugin'):
            shutil.copytree(os.path.join(ICI, n), os.path.join(d, n))
        shutil.copy(os.path.join(ICI, 'tsconfig.json'), d)
        os.mkdir(os.path.join(d, 'tests'))
        shutil.copy(os.path.join(ICI, 'tests', 'aide.ts'), os.path.join(d, 'tests'))
        with open(os.path.join(d, 'tests', 'panneau.test.tsx'), 'w', encoding='utf-8') as f:
            f.write(TEST % json.dumps(options))
        r = subprocess.run([os.environ.get('CLAUDE_CODE_EXECPATH') or 'claude', 'plugin', 'test', d], capture_output=True, text=True, encoding='utf-8')
        vues = [json.loads(l[2:]) for l in (r.stdout + r.stderr).splitlines() if l.startswith('@@')]
        if not vues:
            sys.exit((r.stdout + r.stderr)[-3000:])
        colonnes = ''.join(f'<div style="width:{o.largeur}px;flex:none"><p style="opacity:.5;font-size:12px;margin:0 0 8px">{html.escape(v["titre"])}</p>{page(v["racine"], True)}</div>' for v in vues)
        source = os.path.join(d, 'page.html')
        with open(source, 'w', encoding='utf-8') as f:
            f.write(f'<meta charset="utf-8"><body style="margin:0;padding:16px;background:#262624;color:#eee;font-family:Segoe UI,sans-serif;display:flex;gap:28px;align-items:flex-start">{colonnes}')
        subprocess.run([EDGE, '--headless=new', '--disable-gpu', f'--user-data-dir={os.path.join(d, "edge")}', f'--window-size={len(vues) * (o.largeur + 28) + 4},{o.hauteur}', f'--screenshot={os.path.abspath(o.sortie)}', source], capture_output=True)
    print(o.sortie, {v['titre']: v['poids'] for v in vues})


main()
