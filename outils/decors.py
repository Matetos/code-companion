"""Dessine les décors des thèmes en images, pour juger à l'œil, et mesure leur lumière.

    python outils/decors.py vue.png [filtre]               une case par décor, sombre puis clair, sous une fausse app
    python outils/decors.py vue.png nus [filtre]           la même chose, sans l'app par-dessus
    python outils/decors.py vue.png etroit [filtre]        dans une fenêtre étroite
    python outils/decors.py vue.png temps [filtre]         une ligne par décor, à plusieurs instants
    python outils/decors.py vue.png vignettes              les aperçus du panneau, sous leur nom anglais : c'est docs/themes.png
    python outils/decors.py vue.png panneau [rayon]        le panneau « Thèmes » lui-même, à peu près comme l'app le dessine ;
                                                           ou une autre page : onglet-objectifs, onglet-tenue…, accueil:0 à accueil:3
    python outils/decors.py mesures [tout]                 remesure les décors changés (tests/decors.mesures.ts, que lisent les essais)

Le filtre est une liste de morceaux de nom, séparés par des virgules : « ble,colline_soir ».
Il faut Pillow et numpy, Claude Code (dans le PATH ou CLAUDE_CODE_EXECPATH), et Edge ou Chrome (ou NAVIGATEUR).
"""
import base64
import concurrent.futures as cf
import html, json, os, re, shutil, subprocess, sys, tempfile, time
from pathlib import Path

import numpy as np
from PIL import Image

ICI = Path(__file__).resolve().parent.parent
NAVIGATEURS = [os.environ.get('NAVIGATEUR', ''), 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
               '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', shutil.which('google-chrome') or '', shutil.which('chromium') or '']
TEST = """import { test } from 'claude-code/testing'
import { AMBIANCES, sceneDe, scenesDe } from '../hooks/ambiances'
import { DECORS_A_SOI, SOI_DE_BASE } from '../hooks/soi'
import { vignette } from '../hooks/apercus'
import { EN } from '../hooks/langues/en'
test('decors', () => {
  const voulus = %s
  // Le thème à soi, dans ses mélanges les plus clairs et les plus sombres.
  const aSoi = %s ? Object.keys(DECORS_A_SOI).flatMap(d => [`soi-${d}-dore-turquoise`, `soi-${d}-violet-bleu`]) : []
  for (const [cle, a] of Object.entries(AMBIANCES)) for (const scene of [...scenesDe(cle), ...(cle === 'soi' ? aSoi : [])]) {
    if (voulus.length > 0 && !voulus.some((v: string) => scene.includes(v))) continue
    const source = sceneDe(scene)?.source ?? ''
    console.log('@@' + JSON.stringify({ cle, nom: a.nom, name: EN[a.nom] ?? a.nom, scene, estSombre: a.estSombre, source, vignette: vignette(cle, SOI_DE_BASE), accent: a.accent, couleurs: a.look?.colors?.inputs, style: a.style }))
  }
})
"""

PANNEAU = """import { test } from 'claude-code/testing'
import { ambianceDe } from '../hooks/ambiances'
import { AVENTURE_VIDE, avancer } from '../hooks/aventure'
import { SOI_DE_BASE } from '../hooks/soi'
import { depart, discussion, PANE } from './aide'
test('panneau', async ($, on) => {
  discussion(on, 'a', new Map<string, unknown>([['themes', { projets: {}, defaut: 'colline', favoris: ['colline', 'lave'] }], ['reglages', { langue: 'fr' }], ['aventure', avancer(AVENTURE_VIDE, { plus: { messages: 320, ecrits: 1_200_000, travailMs: 6 * 3600_000, outils: 900, fichiers: 60, commits: 12, caresses: 4, piques: 30 } }, 0)]]))
  await $.session.start(depart('C:\\\\Users\\\\lea\\\\recettes'))
  const ui = await $.ui.mount({ ...PANE, requestId: 'ambiance', surface: 'desktop' })
  for (const key of %s) await ui.press({ key })
  console.log('@@' + JSON.stringify({ arbre: await ui.drawn(), look: ambianceDe('colline', SOI_DE_BASE).look?.colors?.inputs }))
})
"""


def demander(essai):
    """Lance un essai sur une copie du mod, et rend ce qu'il écrit."""
    with tempfile.TemporaryDirectory() as d:
        for n in ('hooks', 'types', '.claude-plugin'):
            shutil.copytree(ICI / n, Path(d) / n)
        shutil.copy(ICI / 'tsconfig.json', d)
        (Path(d) / 'tests').mkdir()
        shutil.copy(ICI / 'tests' / 'aide.ts', Path(d) / 'tests')
        (Path(d) / 'tests' / 'decors.test.ts').write_text(essai, encoding='utf-8')
        claude = os.environ.get('CLAUDE_CODE_EXECPATH') or 'claude'
        r = subprocess.run([claude, 'plugin', 'test', d], capture_output=True, text=True, encoding='utf-8')
    liste = [json.loads(l[2:]) for l in (r.stdout + r.stderr).splitlines() if l.startswith('@@')]
    if not liste:
        sys.exit((r.stdout + r.stderr)[-3000:])
    return liste


def decors(filtre='', melanges=False):
    """Les décors tels que le mod les dessine, demandés au moteur lui-même."""
    return demander(TEST % (json.dumps([f for f in filtre.split(',') if f]), json.dumps(melanges)))


def mode(source, sombre):
    """Fige le décor en clair ou en sombre, quel que soit le réglage de l'ordinateur."""
    return source.replace('@media (prefers-color-scheme: dark)', '@media all' if sombre else '@media not all')


FIGER = """<script>addEventListener('load', () => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = %d } })</script>"""


def cadre(source, x, y, l, h, t, dessus=''):
    page = f"<!doctype html><style>*{{margin:0}}body{{overflow:hidden;width:{l}px;height:{h}px}}svg{{position:absolute;width:100%;height:100%}}</style>{source}{dessus}{FIGER % (t * 1000)}"
    return f'<iframe style="position:absolute;border:0;left:{x}px;top:{y}px;width:{l}px;height:{h}px" srcdoc="{html.escape(page, quote=True)}"></iframe>'


def photographier(corps, largeur, hauteur, sortie):
    navigateur = next((n for n in NAVIGATEURS if n and os.path.exists(n)), None)
    if navigateur is None:
        sys.exit('Ni Edge ni Chrome : donne le chemin dans NAVIGATEUR.')
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        page = Path(d) / 'page.html'
        page.write_text(f'<!doctype html><meta charset=utf-8><body style="margin:0;background:#15161c">{corps}', encoding='utf-8')
        image = Path(d) / 'vue.png'
        subprocess.run([navigateur, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--force-device-scale-factor=1', f'--user-data-dir={d}/profil',
                        f'--window-size={largeur},{hauteur}', '--virtual-time-budget=1500', f'--screenshot={image}', page.as_uri()], capture_output=True, timeout=120)
        for _ in range(100):
            if image.exists() and image.stat().st_size > 0:
                break
            time.sleep(0.1)
        Image.open(image).convert('RGB').save(sortie)


def fausse_app(d, sombre, l, h):
    """Une barre de côté, une question, une réponse et la barre de texte, aux couleurs du thème."""
    c = (d['couleurs'] or {}).get('dark' if sombre else 'light')
    if c is None:
        return ''
    g = (lambda n: c[f'gray-{n}']) if sombre else (lambda n: c[f'gray-{n}'])
    fond, carte, fort, doux = (g(900), g(850), g(0), g(400)) if sombre else (g(50), g(0), g(900), g(600))
    bulle = (d.get('style') or {}).get('UserMessage') or {}
    bulle = bulle[0] if isinstance(bulle, list) else bulle
    couleur = lambda v, sinon: v if isinstance(v, str) and v.startswith(('#', 'rgb', 'trans')) else sinon
    coins = bulle.get('radius', 18)
    coins = ' '.join(f'{x}px' for x in coins) if isinstance(coins, list) else f'{coins}px'
    vecteur = (bulle.get('fill') or {}).get('vector')
    decoupe = ''
    if vecteur:
        b = vecteur['viewBox']
        dessin = f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {b} {b}' width='{b}' height='{b}'>" + ''.join(f"<path d='{p['d']}' fill='{p['color']}'/>" for p in vecteur['paths']) + '</svg>'
        bulle = {**bulle, 'backgroundColor': 'transparent', 'borderWidth': 0}
        decoupe = f"border-image:url(data:image/svg+xml;base64,{base64.b64encode(dessin.encode()).decode()}) {vecteur['slice']} fill / {vecteur['slice']}px / 0 stretch;"
    voile = f'background:color-mix(in srgb,{fond} 60%,transparent);backdrop-filter:blur(8px)'
    texte = 'Le blé plie, la pluie glisse, et le texte doit rester facile à lire : voilà la règle. ' * 2
    large = min(620, l - 40)
    cote = f'<div style="position:absolute;left:0;top:0;bottom:0;width:190px;{voile};color:{fort};padding:18px 14px;box-sizing:border-box;font-weight:600">{html.escape(d["nom"])}<div style="color:{doux};font-weight:400;margin-top:10px">Une discussion<br>Une autre<br>{html.escape(d["scene"])}</div></div>' if l > 800 else ''
    gauche = (190 + l) // 2 - large // 2 if l > 800 else (l - large) // 2
    return (f'<div style="position:absolute;inset:0;font:14px/1.55 Segoe UI,sans-serif;color:{fort}">{cote}<div style="position:absolute;left:{gauche}px;width:{large}px;top:40px;bottom:20px">'
            f'<div style="margin-left:35%;position:relative;padding:10px 14px;border:{bulle.get("borderWidth", 1)}px solid {d["accent"]};{decoupe}border-radius:{coins};background:{couleur(bulle.get("backgroundColor"), carte)};color:{couleur(bulle.get("color"), fort)}">Tu peux me montrer ce décor ?</div>'
            f'<p>{texte}</p><p style="color:{doux}">Un texte discret, comme une heure ou un chemin.</p><p><b>Un titre</b><br>{texte}</p>'
            f'<div style="position:absolute;bottom:0;left:0;right:0;height:84px;border-radius:16px;{voile};border:1px solid {doux}55;padding:12px 16px;box-sizing:border-box;color:{doux}">Écris ici…</div></div></div>')


PAS = {'xs': 4, 'sm': 8, 'md': 12, 'lg': 20, 'xl': 28}
TAILLES = {'caption': 11, 'footnote': 12, 'body': 13, 'heading': 16, 'title': 20}


def en_html(n, c):
    """Un élément du panneau en HTML : une case vaut 8 points de large et 20 de haut."""
    if isinstance(n, list):
        return ''.join(en_html(x, c) for x in n)
    if not isinstance(n, dict):
        return '' if n is None or isinstance(n, bool) else html.escape(str(n))
    p = n.get('props') or {}
    dedans = en_html(n.get('children', p.get('children', [])), c)
    mesure = lambda v, u: v if isinstance(v, str) else f'{v * u}px'
    couleur = lambda v: {'claude': c['accent'], 'text': c['fort']}.get(v, v)
    if n['type'] == 'Svg':
        return f'<img style="display:block" width="{p.get("width", 160)}" height="{p.get("height", 100)}" src="data:image/svg+xml;base64,{base64.b64encode(p["source"].encode()).decode()}">'
    if n['type'] == 'Client':
        return f'<div style="height:{p.get("height", 4) * 20}px;display:flex;align-items:center;justify-content:center;color:{c["doux"]}">[ dessin vivant ]</div>'
    if n['type'] == 'Text':
        st = f'font-size:{TAILLES[p["size"]]}px;' if 'size' in p else ''
        st += f'font-weight:{dict(medium=500, semibold=600, bold=700).get(p.get("weight"), 400)};' if 'weight' in p else ''
        st += f'color:{c["doux"]};' if p.get('dimColor') else f'color:{couleur(p["color"])};' if 'color' in p else ''
        return f'<span style="{st}">{dedans}</span>'
    if n['type'] == 'Button':
        if p.get('plain'):
            return f'<div>{dedans or html.escape(p.get("label", ""))}</div>'
        vif = p.get('variant') == 'primary'
        return f'<div style="padding:4px 10px;border-radius:8px;white-space:nowrap;border:1px solid {c["bord"]};background:{c["fort"] if vif else c["carte"]};color:{c["fond"] if vif else c["fort"]}">{html.escape(p.get("label", ""))}</div>'
    st = 'display:flex;box-sizing:border-box;'
    for cle, css in (('flexDirection', 'flex-direction'), ('flexWrap', 'flex-wrap'), ('alignItems', 'align-items'), ('justifyContent', 'justify-content'), ('flexShrink', 'flex-shrink'), ('flexGrow', 'flex-grow')):
        st += f'{css}:{p[cle]};' if cle in p else ''
    for cle, css, u in (('gap', 'gap', 8), ('columnGap', 'column-gap', 8), ('rowGap', 'row-gap', 20)):
        st += f'{css}:{PAS[p[cle]] if p[cle] in PAS else p[cle] * u}px;' if cle in p else ''
    for cle, u in (('width', 8), ('height', 20)):
        st += f'{cle}:{mesure(p[cle], u)};' if cle in p else ''
    st += f'background:{p["backgroundColor"]};border-radius:3px;' if 'backgroundColor' in p else ''
    st += f'border:1px solid {p.get("borderColor", c["bord"])};border-radius:8px;' if 'borderStyle' in p else ''
    st += f'padding:{p.get("paddingY", 0) * 20}px {p.get("paddingX", 0) * 8}px;' if isinstance(p.get('paddingX'), (int, float)) else ''
    return f'<div style="{st}">{dedans}</div>'


def panneau(rayon, sortie, l=356):
    # « accueil:2 » : la troisième page de l'accueil.
    touches = ['onglet-claude', 'revoir-accueil'] + ['accueil-suivant'] * int(rayon.split(':')[1]) if rayon.startswith('accueil:') else [rayon if rayon.startswith('onglet-') else f'etalage-{rayon}']
    haut = 1000 if rayon.startswith('accueil:') else 4700
    d = demander(PANNEAU % json.dumps(touches))[0]
    vues = []
    for m in ('light', 'dark'):
        g = d['look'][m]
        sombre = m == 'dark'
        c = {'fond': g[f'gray-{900 if sombre else 50}'], 'carte': g[f'gray-{850 if sombre else 0}'], 'fort': g[f'gray-{0 if sombre else 900}'], 'doux': g[f'gray-{400 if sombre else 600}'], 'accent': '#d97757'}
        c['bord'] = c['doux'] + '55'
        vues.append(f'<iframe style="border:0;width:{l}px;height:{haut}px;margin-right:12px" srcdoc="{html.escape(f"<body style=margin:0;padding:16px;background:{c["fond"]};color:{c["fort"]};font:13px/1.4_Segoe_UI,sans-serif>".replace("_", "&#32;") + en_html(d["arbre"], c), quote=True)}"></iframe>')
    photographier(f'<div style="white-space:nowrap">{"".join(vues)}</div>', 2 * (l + 14), haut, sortie)


def planche(cases, l, h, colonnes, sortie, etiquettes=True):
    """Des cases (source, instant, étiquette, dessus), photographiées par morceaux, tous en même temps."""
    haut = 20 if etiquettes else 0
    rangs = [cases[i:i + colonnes] for i in range(0, len(cases), colonnes)]
    par = max(2, 1300 // h)
    paquets = [rangs[i:i + par] for i in range(0, len(rangs), par)]
    largeur = colonnes * (l + 6)

    def un(paquet):
        corps = ''.join(f'<div style="position:absolute;left:{k * (l + 6) + 4}px;top:{r * (h + haut + 6) + 2}px;color:#fff;font:12px sans-serif">{html.escape(e)}</div>' * etiquettes + cadre(s, k * (l + 6), r * (h + haut + 6) + haut, l, h, t, dessus)
                        for r, rang in enumerate(paquet) for k, (s, t, e, dessus) in enumerate(rang))
        with tempfile.NamedTemporaryFile(suffix='.png', delete=False) as f:
            nom = f.name
        photographier(corps, largeur, len(paquet) * (h + haut + 6), nom)
        image = Image.open(nom).copy()
        os.unlink(nom)
        return image

    with cf.ThreadPoolExecutor(5) as pool:
        images = list(pool.map(un, paquets))
    toile = Image.new('RGB', (largeur, sum(i.height for i in images)), '#15161c')
    y = 0
    for i in images:
        toile.paste(i, (0, y))
        y += i.height
    toile.save(sortie)
    print(f'{sortie} : {len(cases)} cases, {toile.width} × {toile.height}')


def empreinte(source):
    """La même que dans tests/decors.test.ts."""
    h = 7
    for c in source:
        h = (h * 31 + ord(c)) & 0xFFFFFFFF
    return format(h, 'x')


def modes(d):
    return [True] if d['estSombre'] else [True, False]


def lumiere(image):
    """Les couleurs du décor, de la plus sombre à la plus claire : aux bords (un point sur cent), et à l'ordinaire (un sur dix)."""
    petit = np.asarray(image.resize((image.width // 2, image.height // 2), Image.BOX), dtype=float).reshape(-1, 3)
    lin = np.where(petit / 255 <= 0.03928, petit / 255 / 12.92, ((petit / 255 + 0.055) / 1.055) ** 2.4) @ [0.2126, 0.7152, 0.0722]
    rang = np.argsort(lin)
    hexa = lambda q: '#' + ''.join(f'{round(v):02x}' for v in petit[rang[max(0, int(q * (len(rang) - 1)) - 20):int(q * (len(rang) - 1)) + 20]].mean(axis=0))
    return [hexa(q) for q in (0.01, 0.1, 0.9, 0.99)]


MESURES = ICI / 'tests' / 'decors.mesures.ts'


def mesures(tout=False):
    """Ne remesure que les décors dont le dessin a changé, sauf si l'on demande tout."""
    lignes = {}
    if MESURES.exists() and not tout:
        lignes = {m[2]: m[0] for m in re.finditer(r"^  ('?)([\w-]+)\1: \{ marque: '(\w+)'.*$", MESURES.read_text(encoding='utf-8'), re.M)}
    liste = [d for d in decors(melanges=True) if d['source']]
    faits = {d['scene'] for d in liste if f"marque: '{empreinte(d['source'])}'" in lignes.get(d['scene'], '')}
    cases = [(d, s, t) for d in liste if d['scene'] not in faits for s in modes(d) for t in (7, 41)]
    L, H = 400, 250
    releves = {}

    if cases:
        with tempfile.TemporaryDirectory() as dossier:
            sortie = Path(dossier) / 'tout.png'
            planche([(mode(d['source'], s), t, '', '') for d, s, t in cases], L, H, 4, sortie, False)
            image = Image.open(sortie)
            for i, (d, s, t) in enumerate(cases):
                x, y = (i % 4) * (L + 6), (i // 4) * (H + 6)
                # Là où s'écrit la discussion : le milieu, sans les bords.
                zone = image.crop((x + int(L * 0.2), y + int(H * 0.04), x + int(L * 0.86), y + int(H * 0.96)))
                releves.setdefault(d['scene'], {'marque': empreinte(d['source'])}).setdefault('sombre' if s else 'clair', []).append(lumiere(zone))
    lum = lambda c: sum(k * ((v / 12.92) if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4) for k, v in zip((0.2126, 0.7152, 0.0722), (int(c[i:i + 2], 16) / 255 for i in (1, 3, 5))))
    for scene, r in releves.items():
        bouts = [f"marque: '{r['marque']}'"] + [f"{m}: ['" + "', '".join((min if i < 2 else max)((x[i] for x in r[m]), key=lum) for i in range(4)) + "']" for m in ('sombre', 'clair') if m in r]
        cle = scene if re.fullmatch(r'\w+', scene) else f"'{scene}'"
        lignes[scene] = f'  {cle}: {{ {", ".join(bouts)} }},'
    MESURES.write_text(
        "// Écrit par `python outils/decors.py mesures` : les couleurs de chaque décor là où s'écrit la discussion, de la plus sombre à la\n"
        "// plus claire. La première et la dernière ne couvrent qu'un centième de l'image ; les deux autres, un dixième.\n"
        "// `marque` est l'empreinte du dessin mesuré : si le décor change, l'essai demande de refaire les mesures.\n"
        'type Quatre = readonly [string, string, string, string]\nexport const MESURES: Record<string, { marque: string; sombre?: Quatre; clair?: Quatre }> = {\n' + '\n'.join(lignes[d['scene']] for d in liste) + '\n}\n', encoding='utf-8', newline='\n')
    print(f"{len(releves)} décors mesurés, {len(faits)} inchangés")


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    if sys.argv[1] == 'mesures':
        return mesures('tout' in sys.argv)
    sortie, reste = sys.argv[1], sys.argv[2:]
    if reste and reste[0] == 'panneau':
        return panneau(reste[1] if len(reste) > 1 else 'tous', sortie)
    genre = reste.pop(0) if reste and reste[0] in ('nus', 'etroit', 'temps', 'vignettes') else 'app'
    liste = [d for d in decors(reste[0] if reste else '') if d['source'] or genre == 'vignettes']
    if genre == 'vignettes':
        vues = {d['cle']: d for d in liste}
        return planche([(d['vignette'], 0, d['name'], '') for d in vues.values()], 160, 100, 7, sortie)
    if genre == 'temps':
        return planche([(mode(d['source'], True), t, f"{d['scene']} à {t} s", '') for d in liste for t in (0, 5, 11, 18, 27)], 480, 300, 5, sortie)
    l, h = (420, 720) if genre == 'etroit' else (960, 600)
    cases = [(mode(d['source'], s), 13, f"{d['scene']} {'sombre' if s else 'clair'}", '' if genre == 'nus' else fausse_app(d, s, l, h)) for d in liste for s in modes(d)]
    planche(cases, l, h, 4 if genre == 'etroit' else 2, sortie)


main()
