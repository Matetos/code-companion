"""Refait la bannière animée du mode d'emploi et l'image de partage du dépôt :  python outils/banniere.py

Les personnages sont les vrais dessins du mod ; le décor est une illustration, en aplats pour que le GIF reste léger.
Il faut Pillow, les polices de Windows, et Claude Code (dans le PATH ou CLAUDE_CODE_EXECPATH).
"""
import os
from PIL import Image, ImageDraw, ImageFont

ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
outils = {'__file__': os.path.join(ICI, 'outils', 'apercu.py'), '__name__': 'images'}
with open(outils['__file__'], encoding='utf-8') as f:
    exec(f.read(), outils)
dessins, teinte = outils['dessins'], outils['teinte']

PAS = 90  # ms entre deux images
HISTOIRE = """(() => {
  const K = 0.45, LOIN = 24, PAS = %d
  const petit = p => p.map(([x, y, l, h, c]) => [LOIN + x * K, 16 - (16 - y) * K, l * K, h * K, c])
  const duo = (pose, geste, bebe, ms) => Array.from({ length: Math.round(ms / PAS) }, (_, i) => [...pixels({ pose, geste, t: i * PAS }), ...petit(pixels({ pose: bebe === 'travail' ? 'travail' : 'repos', geste: 'ecrit', t: i * PAS + 400 }, { bebe, couleur: '#4f8fe8' }))])
  const s = SCENES.find(x => x.cle === 'soucoupe')
  const scene = Array.from({ length: Math.round(s.dureeMs / PAS) }, (_, i) => {
    const t = i * PAS
    const la = s.petit.disparaitA !== undefined && t >= s.petit.disparaitA ? [] : petit(pixels({ pose: 'scene', t, role: roleDuPetit(s, K) }, { bebe: 'fini', couleur: '#4f8fe8' }))
    return [...(s.grand === undefined ? pixels({ pose: 'repos', t }) : pixels({ pose: 'scene', t, role: s.grand })), ...la, ...entreEux(s, t, LOIN, K)]
  })
  return [{ titre: 'histoire', images: [...duo('travail', 'ecrit', 'travail', 3000), ...duo('fini', 'ecrit', 'fini', 1100), ...scene] }]
})()""" % PAS


def police(nom, taille):
    return ImageFont.truetype(os.path.join(os.environ.get('WINDIR', 'C:/Windows'), 'Fonts', nom), taille)


def decor(l, h, sol):
    """Un soir sur les collines, et la barre de texte posée devant. Tout est en aplats."""
    f = Image.new('RGB', (l * 2, h * 2), '#241a4a')
    d = ImageDraw.Draw(f)
    bandes = ['#241a4a', '#33205a', '#4a2868', '#6b3273', '#94407a', '#c0557a']
    for i, c in enumerate(bandes):
        d.rectangle((0, sol * 2 * i // len(bandes), l * 2, h * 2), fill=c)
    for i in range(34):
        x, y = (i * 397 + 61) % (l * 2), (i * 173 + 29) % int(sol * 0.95)
        d.rectangle((x, y, x + 3, y + 3), fill='#8f7fc4' if i % 3 else '#e6dcff')
    r = h * 0.30
    d.ellipse((l * 1.02 - r, sol * 1.52 - r, l * 1.02 + r, sol * 1.52 + r), fill='#ffc98a')
    d.ellipse((-l * 0.3, sol * 1.42, l * 1.1, sol * 3.4), fill='#3b2358')
    d.ellipse((l * 0.75, sol * 1.56, l * 2.5, sol * 3.6), fill='#2c1b49')
    # La barre de texte.
    k = (h - 14 - sol) / 24
    d.rounded_rectangle((32, sol * 2, l * 2 - 32, h * 2 - 28), 14 * k, fill='#f7f3ee')
    m, x = (sol * 2 + h * 2 - 28) / 2, l * 2 - 32 - 24 * k
    d.rectangle((32 + 20 * k, m - 8 * k, 32 + 22 * k, m + 8 * k), fill='#d97757')
    d.rounded_rectangle((32 + 30 * k, m - 3 * k, 32 + 30 * k + l * 0.5, m + 3 * k), 3 * k, fill='#d8cfc6')
    d.ellipse((x - 12 * k, m - 12 * k, x + 12 * k, m + 12 * k), fill='#d97757')
    d.polygon([(x, m - 6 * k), (x - 6 * k, m + 1.5 * k), (x + 6 * k, m + 1.5 * k)], fill='white')
    d.rectangle((x - 1.5 * k, m, x + 1.5 * k, m + 6 * k), fill='white')
    return f


def dessiner(fond, pixels, x0, sol, e):
    f = fond.copy()
    d = ImageDraw.Draw(f, 'RGBA')
    for x, y, l, h, c in pixels:
        a, b = (x0 + x * e) * 2, (sol + (y - 16) * e) * 2
        d.rectangle((a, b, a + max(1, l * e * 2) - 1, b + max(1, h * e * 2) - 1), fill=teinte(c))
    return f.resize((f.width // 2, f.height // 2), Image.LANCZOS)


def ecrire(fond, x, y, titre, lignes, grand, moyen):
    d = ImageDraw.Draw(fond)
    d.text((x * 2, y * 2), titre, font=police('segoeuib.ttf', grand * 2), fill='white')
    y += grand * 1.5
    for i, ligne in enumerate(lignes):
        d.text((x * 2, (y + i * moyen * 1.5) * 2), ligne, font=police('seguisb.ttf', moyen * 2), fill='#ffe3cf' if i == 0 else '#cdbfe8')


LIGNES = ['A tiny living Claude for the Code tab', 'Scenery, babies, gauges and mini-games']
images = dessins(HISTOIRE, '')[0]['images']

L, H, SOL = 900, 320, 258
fond = decor(L, H, SOL)
ecrire(fond, 40, 52, 'Code Companion', LIGNES, 44, 18)
film = [dessiner(fond, p, 560, SOL, 7) for p in images]
# Une seule palette pour toutes les images : sinon le décor scintille.
planche = Image.new('RGB', (L, H * 7))
# Les couleurs des personnages, en grand : trop petites à l'écran, elles seraient fondues dans celles du décor.
vives = sorted({teinte(c)[:3] for p in images for *_, c in p if teinte(c)[3] == 255})
for i, c in enumerate(vives):
    planche.paste(c, (i * L // len(vives), H * 6, (i + 1) * L // len(vives), H * 7))
for i in range(6):
    planche.paste(film[i * (len(film) - 1) // 5], (0, i * H))
palette = planche.quantize(128, dither=Image.Dither.NONE)
film = [i.quantize(palette=palette, dither=Image.Dither.NONE) for i in film]
sortie = os.path.join(ICI, 'docs', 'banniere.gif')
film[0].save(sortie, save_all=True, append_images=film[1:], duration=PAS, loop=0, optimize=False)
print('docs/banniere.gif', len(film), 'images', os.path.getsize(sortie) // 1024, 'Ko')

L, H, SOL = 1280, 640, 540
fond = decor(L, H, SOL)
ecrire(fond, 80, 96, 'Code Companion', LIGNES, 76, 30)
dessiner(fond, images[len(images) * 62 // 100], 790, SOL, 11).save(os.path.join(ICI, 'docs', 'partage.png'), optimize=True)
print('docs/partage.png')
