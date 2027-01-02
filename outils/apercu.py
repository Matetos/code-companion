"""Dessine le bot en images, pour juger à l'œil.

    python outils/apercu.py sortie.png gadgets [filtre]
    python outils/apercu.py sortie.png variantes | scenes | cosmetiques | efforts | tenues | finitions | temperaments | retours [filtre]
    python outils/apercu.py sortie.png "[{ titre: 'essai', images: [0, 500].map(t => pixels({ pose: 'repos', t }, { temperament: 'violent' })) }]"

Une ligne par sujet, une colonne par instant. Le filtre ne garde que les titres qui le contiennent ; une virgule en sépare plusieurs.
Il faut Pillow, et Claude Code dans le PATH ou dans CLAUDE_CODE_EXECPATH.
"""
import json, os, re, shutil, subprocess, sys, tempfile
from PIL import Image, ImageColor, ImageDraw, ImageFont

ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INSTANTS = '[0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95]'
PLUS = '[0.02, 0.1, 0.2, 0.3, 0.38, 0.46, 0.54, 0.62, 0.7, 0.78, 0.86, 0.97]'
SUJETS = {
    'gadgets': f"Object.keys(GADGETS).map(g => ({{ titre: GADGETS[g].famille + ' ' + g, images: {PLUS}.map(p => pixels({{ pose: g, t: p * GADGETS[g].dureeMs }})) }}))",
    'variantes': "VARIANTES.map(v => ({ titre: v.pose + ' ' + (v.geste ?? '') + ' ' + v.cle, images: (v.boucleMs === undefined ? [0, 350, 800, 1500, 2600, 4200, 7000] : [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95].map(p => p * v.boucleMs)).map(t => pixels({ pose: v.pose, geste: v.geste ?? 'pense', t, variante: v.cle, effort: v.efforts?.[0] ?? 'medium' }, { temperament: v.temperaments?.[0] ?? 'normal' })) }))",
    'cosmetiques': "Object.keys(COSMETIQUES).flatMap(e => Object.keys(COSMETIQUES[e]).map(c => ({ titre: e + ' ' + c, images: [pixels({ pose: 'repos', t: 0 }, { tenue: { [e]: c } }), pixels({ pose: 'repos', t: 2100 }, { tenue: { [e]: c } }), pixels({ pose: 'repos', t: 6900 }, { tenue: { [e]: c } }), pixels({ pose: 'travail', geste: 'ecrit', t: 700 }, { tenue: { [e]: c } }), pixels({ pose: 'fini', t: 300 }, { tenue: { [e]: c } }), pixels({ pose: 'dodo', t: 900 }, { tenue: { [e]: c } })] })))",
    # Chaque habit, à chaque effort : tranquille, moyen, élevé, très élevé, maximal (deux instants).
    'efforts': "[...Object.keys(COSMETIQUES).flatMap(e => Object.keys(COSMETIQUES[e]).map(c => [e + ' ' + c, { [e]: c }])), ...Object.keys(TENUES).map(c => ['tenue ' + c, TENUES[c].tenue])].map(([titre, tenue]) => ({ titre, images: [['low', 700], ['medium', 700], ['high', 700], ['xhigh', 900], ['max', 700], ['max', 1650]].map(([effort, t]) => pixels({ pose: 'travail', geste: 'ecrit', effort, t }, { tenue })) }))",
    'tenues': "Object.keys(TENUES).map(c => ({ titre: c, images: [['repos', 600], ['repos', 6900], ['travail', 700], ['attente', 400], ['fini', 300], ['tenu', 300], ['dodo', 900]].map(([pose, t]) => pixels({ pose, geste: 'ecrit', t }, { tenue: TENUES[c].tenue })) }))",
    'finitions': "Object.keys(FINITIONS).map(c => ({ titre: c, images: [0, 700, 1400, 4000, 8000, 16000].map(t => pixels({ pose: 'repos', t: 600, heure: t }, { finition: c, couleur: FINITIONS[c].hex })) }))",
    'temperaments': "Object.keys(TEMPERAMENTS).map(c => ({ titre: c, images: ['repos', 'recu', 'travail', 'attente', 'fini', 'dodo', 'pique', 'caresse'].map(pose => pixels({ pose, geste: 'ecrit', t: 700 }, { temperament: c })) }))",
    'retours': "RETOURS.map(r => ({ titre: r, images: [0.03, 0.12, 0.22, 0.32, 0.42, 0.52, 0.62, 0.72, 0.82, 0.9, 0.97].map(p => pixels({ pose: r, t: p * (VOYAGES[r]?.dureeMs ?? 2000) })) }))",
    # Le grand à gauche, le petit à sa droite, et ce qui vole entre les deux.
    'scenes': f"SCENES.map(s => ({{ titre: s.cle + ' ' + (s.temperaments ?? []).join('/'), large: 46, images: {INSTANTS}.map(p => {{ const t = p * s.dureeMs; const k = 0.45; const loin = s.vient ? 24 : 24; const petit = s.petit.disparaitA !== undefined && t >= s.petit.disparaitA ? [] : pixels({{ pose: 'scene', t, role: roleDuPetit(s, k) }}, {{ bebe: 'fini', couleur: '#4f8fe8' }}); return [...(s.grand === undefined ? pixels({{ pose: 'repos', t }}) : pixels({{ pose: 'scene', t, role: s.grand }}, {{ temperament: s.temperaments?.[0] ?? 'normal' }})), ...petit.map(([x, y, l, h, c]) => [loin + x * k, 16 - (16 - y) * k, l * k, h * k, c]), ...entreEux(s, t, loin, k)] }}) }}))",
}

TEST = """import { test } from 'claude-code/testing'
import { GRILLE, pixels } from '../hooks/bot'
import { VARIANTES } from '../hooks/attitudes'
import { COSMETIQUES, TENUES } from '../hooks/cosmetiques'
import { JEUX_DE_LAMPES, robeDe } from '../hooks/couleurs'
import { FINITIONS } from '../hooks/finitions'
import { EFFETS, FORMES } from '../hooks/voyant'
import { GADGETS } from '../hooks/gadgets'
import { RETOURS } from '../hooks/jeu'
import { roleDuGrand } from '../hooks/caracteres/scene'
import { entreEux, roleDuPetit, SCENES } from '../hooks/scenes'
import { TEMPERAMENTS } from '../hooks/temperaments'
import { VOYAGES } from '../hooks/voyages'
test('apercu', () => { const sujets = (%s).filter(s => %s.split(',').some(f => s.titre.includes(f))); for (const s of sujets) console.log('@@' + JSON.stringify(s)) })
"""


def dessins(expression, filtre):
    with tempfile.TemporaryDirectory() as d:
        for n in ('hooks', 'types', '.claude-plugin'):
            shutil.copytree(os.path.join(ICI, n), os.path.join(d, n))
        shutil.copy(os.path.join(ICI, 'tsconfig.json'), d)
        os.mkdir(os.path.join(d, 'tests'))
        with open(os.path.join(d, 'tests', 'apercu.test.ts'), 'w', encoding='utf-8') as f:
            f.write(TEST % (expression, json.dumps(filtre)))
        claude = os.environ.get('CLAUDE_CODE_EXECPATH') or 'claude'
        r = subprocess.run([claude, 'plugin', 'test', d], capture_output=True, text=True, encoding='utf-8')
    sortie = r.stdout + r.stderr
    sujets = [json.loads(l[2:]) for l in sortie.splitlines() if l.startswith('@@')]
    if not sujets:
        sys.exit(sortie[-3000:])
    return sujets


def teinte(c):
    m = re.match(r'rgba?\(([^)]*)\)', c)
    if m:
        v = [float(x) for x in m[1].split(',')]
        return (int(v[0]), int(v[1]), int(v[2]), int(255 * (v[3] if len(v) > 3 else 1)))
    return ImageColor.getcolor(c, 'RGBA')


def main():
    sortie, quoi = sys.argv[1], sys.argv[2]
    sujets = dessins(SUJETS.get(quoi, quoi), sys.argv[3] if len(sys.argv) > 3 else '')
    E, GAUCHE, HAUT, BAS = 5, 6, 11, 2
    large = max(s.get('large', 30) for s in sujets) * E + GAUCHE * E
    haut = (16 + HAUT + BAS) * E
    colonnes = max(len(s['images']) for s in sujets)
    image = Image.new('RGBA', (110 + colonnes * (large + 4), len(sujets) * (haut + 4)), '#1d2230')
    police = ImageFont.load_default()
    ecrire = ImageDraw.Draw(image)
    for r, s in enumerate(sujets):
        ecrire.multiline_text((6, r * (haut + 4) + haut // 2), s['titre'].replace(' ', '\n'), fill='white', font=police)
        for k, pixels in enumerate(s['images']):
            # Quatre fois plus grand, puis réduit : les bords sont aussi doux que dans l'app.
            case = Image.new('RGBA', (large * 2, haut * 2), '#2b3244')
            for x, y, l, h, c in pixels:
                couche = Image.new('RGBA', case.size, (0, 0, 0, 0))
                x0, y0 = (x + GAUCHE) * E * 2, (y + HAUT) * E * 2
                ImageDraw.Draw(couche).rectangle((x0, y0, x0 + max(1, l * E * 2) - 1, y0 + max(1, h * E * 2) - 1), fill=teinte(c))
                case = Image.alpha_composite(case, couche)
            image.paste(case.resize((large, haut), Image.LANCZOS), (110 + k * (large + 4), r * (haut + 4)))
    image.convert('RGB').save(sortie)
    print(f'{sortie} : {len(sujets)} sujets')


if __name__ == "__main__":
    main()
