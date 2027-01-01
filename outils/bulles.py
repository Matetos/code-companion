"""Montre les bulles des thèmes, sur un fond de leur décor.

    python outils/bulles.py sortie.png [filtre]        une virgule sépare plusieurs thèmes

Il faut Microsoft Edge ou Chrome. Les lettres ne sont pas celles de l'app ; les formes et les couleurs le sont.
"""
import json, os, shutil, subprocess, sys, tempfile
from urllib.parse import quote

ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEST = """import { test } from 'claude-code/testing'
import { AMBIANCES } from '../hooks/ambiances'
import { vignette } from '../hooks/apercus'
import { SOI_DE_BASE } from '../hooks/soi'
test('bulles', () => { for (const [cle, a] of Object.entries(AMBIANCES)) if (cle !== 'normal') console.log('@@' + JSON.stringify({ cle, nom: a.nom, accent: a.accent, regles: [a.style?.UserMessage ?? []].flat(), titre: a.style?.Heading, fond: vignette(cle, SOI_DE_BASE) })) })
"""
MOTS = ['Oui, on garde ça.', 'On devrait développer davantage les messages adaptés au thème, pour qu’ils reprennent vraiment la direction artistique de chaque thème.']


def svg(regle):
    v = regle['fill']['vector']
    traces = ''.join(f'<path d="{p["d"]}" ' + (f'fill="none" stroke="{p["color"]}" stroke-width="{p["strokeWidth"]}"' if 'strokeWidth' in p else f'fill="{p["color"]}" fill-rule="evenodd"') + '/>' for p in v['paths'])
    return f"<svg xmlns='http://www.w3.org/2000/svg' width='{v['viewBox']}' height='{v['viewBox']}' viewBox='0 0 {v['viewBox']} {v['viewBox']}'>{traces}</svg>"


def bulle(regle, mots):
    o = regle.get('shadow') if isinstance(regle.get('shadow'), dict) else None
    ombre = f"filter:drop-shadow({o.get('x', 0)}px {o.get('y', 0)}px {o.get('blur', 0) / 2}px {o['color']});" if o else ''
    police = {'serif': 'Georgia,serif', 'mono': 'Consolas,monospace'}.get((regle.get('fontFamily') or [''])[0], 'Segoe UI,sans-serif')
    marges = ' '.join(f"{regle.get('padding' + c, 12)}px" for c in ('Top', 'Right', 'Bottom', 'Left'))
    base = f"max-width:330px;font:15px/22px {police};padding:{marges};color:{regle['color'] if regle['color'].startswith('#') else '#eee'};{ombre}transform:rotate({regle.get('rotate', 0)}deg);position:relative;"
    if 'fill' not in regle:
        return f'<div style="{base}padding:10px 16px;background:#333a;border:1px solid {regle.get("borderColor", "#888")};border-radius:18px">{mots}</div>'
    s = regle['fill']['vector']['slice']
    mode = 'repeat' if regle['fill']['vector'].get('repeat') else 'stretch'
    fond = f"position:absolute;inset:0;border:{s}px solid transparent;border-image:url(&quot;data:image/svg+xml,{quote(svg(regle))}&quot;) {s} fill / {s}px {mode}"
    return f'<div style="{base}"><div style="{fond}"></div><span style="position:relative">{mots}</span></div>'


def main():
    sortie, filtre = os.path.abspath(sys.argv[1]), sys.argv[2].split(',') if len(sys.argv) > 2 else []
    with tempfile.TemporaryDirectory() as d:
        for n in ('hooks', 'types', '.claude-plugin'):
            shutil.copytree(os.path.join(ICI, n), os.path.join(d, n))
        shutil.copy(os.path.join(ICI, 'tsconfig.json'), d)
        os.mkdir(os.path.join(d, 'tests'))
        with open(os.path.join(d, 'tests', 'bulles.test.ts'), 'w', encoding='utf-8') as f:
            f.write(TEST)
        r = subprocess.run([os.environ.get('CLAUDE_CODE_EXECPATH') or 'claude', 'plugin', 'test', d], capture_output=True, text=True, encoding='utf-8')
        themes = [json.loads(l[2:]) for l in (r.stdout + r.stderr).splitlines() if l.startswith('@@')]
        if not themes:
            sys.exit((r.stdout + r.stderr)[-3000:])
        themes = [t for t in themes if not filtre or t['cle'] in filtre]
        cases = ''
        for t in themes:
            bulles = ''.join(bulle(x, MOTS[i % 2]) for i, x in enumerate((t['regles'] * 2)[:max(2, len(t['regles']))]))
            fond = f'<img style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" src="data:image/svg+xml,{quote(t["fond"])}">'
            cases += f'<div style="position:relative;overflow:hidden;padding:12px;display:flex;flex-direction:column;gap:12px;align-items:flex-end;min-height:150px">{fond}<b style="position:absolute;left:8px;top:6px;font:12px Segoe UI;color:#fff;background:#0009;padding:1px 6px">{t["nom"]}</b>{bulles}</div>'
        colonnes = 4 if len(themes) > 8 else 2
        page = os.path.join(d, 'page.html')
        with open(page, 'w', encoding='utf-8') as f:
            f.write(f'<meta charset=utf-8><body style="margin:0;display:grid;grid-template-columns:repeat({colonnes},400px);gap:6px;background:#111">{cases}')
        rangees = -(-len(themes) // colonnes)
        navigateur = next((p for p in (r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Google\Chrome\Application\chrome.exe', '/usr/bin/google-chrome') if os.path.exists(p)), None)
        if navigateur is None:
            sys.exit('Il faut Edge ou Chrome.')
        subprocess.run([navigateur, '--headless=new', '--disable-gpu', '--hide-scrollbars', f'--user-data-dir={os.path.join(d, "profil")}', f'--window-size={colonnes * 406},{rangees * 240}', f'--screenshot={sortie}', 'file:///' + page.replace('\\', '/')], capture_output=True, timeout=60)
    print(sortie, len(themes), 'thèmes')


main()
