"""Refait les images du mode d'emploi et l'icône, à partir des vrais dessins :  python outils/images.py

Seulement les six compagnons :  python outils/images.py compagnons

Il faut Pillow et Claude Code (dans le PATH ou CLAUDE_CODE_EXECPATH).
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFont

ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
outils = {'__file__': os.path.join(ICI, 'outils', 'apercu.py'), '__name__': 'images'}
with open(outils['__file__'], encoding='utf-8') as f:
    exec(f.read().replace('\nmain()\n', '\n'), outils)
dessins, teinte = outils['dessins'], outils['teinte']

ACCUEIL = """[{ titre: 'accueil', images: [
  pixels({ pose: 'repos', t: 600 }, { tenue: TENUES.magicien.tenue, couleur: '#8d5cf0' }),
  pixels({ pose: 'livre', t: GADGETS.livre.dureeMs * 0.45 }, { temperament: 'calme' }),
  pixels({ pose: 'fini', t: 300 }, { tenue: TENUES.pirate.tenue, couleur: '#35b8a0', temperament: 'rieur' }),
  pixels({ pose: 'travail', geste: 'ecrit', t: 700 }, { temperament: 'violent' }),
  pixels({ pose: 'glace', t: GADGETS.glace.dureeMs * 0.3 }, { temperament: 'gentil', couleur: '#ee6fb0' }),
  pixels({ pose: 'tapis', t: VOYAGES.tapis.dureeMs * 0.5 }, { couleur: '#4f8fe8' }),
] }]"""
SCENES = """['tarte', 'soucoupe', 'artifice', 'ballon-coeur'].map(c => SCENES.find(s => s.cle === c)).map(s => ({ titre: s.cle, images: [0.05, 0.3, 0.45, 0.6, 0.8].map(p => {
  const t = p * s.dureeMs, loin = 24, r = 0.45
  const petit = s.petit.disparaitA !== undefined && t >= s.petit.disparaitA ? [] : pixels({ pose: 'scene', t, role: roleDuPetit(s, r) }, { bebe: 'fini', couleur: '#4f8fe8' })
  return [...pixels(s.grand === undefined ? { pose: 'repos', t } : { pose: 'scene', t, role: s.grand }, { temperament: s.temperaments?.[0] ?? 'normal' }), ...petit.map(([x, y, l, h, c]) => [loin + x * r, 16 - (16 - y) * r, l * r, h * r, c]), ...entreEux(s, t, loin, r, x => x)]
}) }))"""


def fond(l, h, haut='#1b1640', bas='#3a2a63'):
    a, b = teinte(haut), teinte(bas)
    f = Image.new('RGBA', (1, h))
    for y in range(h):
        f.putpixel((0, y), tuple(round(a[i] + (b[i] - a[i]) * y / h) for i in range(4)))
    return f.resize((l, h))


def poser(image, pixels, x0, y0, e):
    """Dessine quatre fois plus grand, puis réduit : les bords sont aussi doux que dans l'app."""
    grande = Image.new('RGBA', image.size, (0, 0, 0, 0))
    for x, y, l, h, c in pixels:
        if l * e < 1 or h * e < 1:
            continue
        couche = Image.new('RGBA', image.size, (0, 0, 0, 0))
        ImageDraw.Draw(couche).rectangle((x0 + x * e, y0 + y * e, x0 + (x + l) * e - 1, y0 + (y + h) * e - 1), fill=teinte(c))
        grande = Image.alpha_composite(grande, couche)
    return Image.alpha_composite(image, grande)


def bande(rangees, large, haut, e, sortie, sol=6):
    """Une ligne par suite de dessins."""
    n = max(len(r) for r in rangees)
    image = Image.new('RGBA', (n * large, len(rangees) * haut))
    for j, r in enumerate(rangees):
        for i, p in enumerate(r):
            case = poser(fond(large, haut), p, (large - (20 if large < 40 * e else 38) * e) / 2, haut - (16 + sol) * e, e)
            image.paste(case, (i * large, j * haut))
    image = image.resize((image.width // 2, image.height // 2), Image.LANCZOS)
    image.convert('RGB').save(os.path.join(ICI, sortie), optimize=True)
    print(sortie, image.size)


# Chaque compagnon et trois de ses petits, comme sur la barre : le grand, puis les siens à sa droite.
COMPAGNONS = """[['claude', '#d97757'], ['bidouf', '#9a6bea'], ['maitre', '#5f3fae'], ['sac', '#a06c4a'], ['guerrier', '#e8b52e'], ['cosmonaute', '#f5f7fb']].map(([compagnon, couleur], n) => ({ titre: compagnon, images: [[
  ...pixels({ pose: 'repos', t: 600 }, { compagnon, couleur }),
  ...[['#43b86a', 'repos'], ['#4f8fe8', 'fini'], [compagnon === 'cosmonaute' ? '#2fb8b0' : '#e8b52e', 'repos']].flatMap(([c, pose], i) => pixels({ pose, t: pose === 'fini' ? 1500 : 600 }, { compagnon, couleur: robeDe(compagnon, c, couleur), bebe: pose === 'fini' ? 'fini' : 'travail' })
    .map(([x, y, l, h, teinte]) => [22 + 10 * i + x * 0.5, 16 - (16 - y) * 0.5, l * 0.5, h * 0.5, teinte])),
]] }))"""
NOMS = ['Claude', 'The Bidouf', 'The Game Master', 'The Little Sack', 'The Warrior', 'The Astronaut']


def compagnons(e=12, large=58, haut=32):
    """Trois par trois, avec leur nom dessous."""
    image = Image.new('RGBA', (3 * large * e, 2 * haut * e))
    police = ImageFont.load_default(2.1 * e)
    for n, s in enumerate(dessins(COMPAGNONS, '')):
        case = poser(fond(large * e, haut * e), s['images'][0], 3 * e, 9.5 * e, e)
        ImageDraw.Draw(case).text((large * e / 2, 29 * e), NOMS[n], font=police, fill='#d9d2f0', anchor='mm')
        image.paste(case, (n % 3 * large * e, n // 3 * haut * e))
    image = image.resize((image.width * 5 // 8, image.height * 5 // 8), Image.LANCZOS)
    image.convert('RGB').save(os.path.join(ICI, 'docs/companions.png'), optimize=True)
    print('docs/companions.png', image.size)


compagnons()
if 'compagnons' in sys.argv:
    sys.exit()
bande([dessins(ACCUEIL, '')[0]['images']], 30 * 14, 30 * 14, 14, 'docs/claude.png', 4)
bande([s['images'] for s in dessins(SCENES, '')], 42 * 10, 30 * 10, 10, 'docs/scenes.png', 2)

icone = poser(fond(2048, 2048, '#f6c27a', '#e0764a'), [[x, y, l, h, c if c.lower() not in ('#d97757',) else '#7a2f1c'] for x, y, l, h, c in dessins("[{ titre: 'x', images: [pixels({ pose: 'repos', t: 600 }, { couleur: '#fff4e6' })] }]", '')[0]['images'][0]], 1024 - 10 * 84, 1060 - 9 * 84, 84)
icone.resize((512, 512), Image.LANCZOS).convert('RGB').save(os.path.join(ICI, '.claude-plugin', 'icon.png'), optimize=True)
print('.claude-plugin/icon.png')
