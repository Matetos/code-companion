"""Fabrique le widget iPhone : dessine les poses du mod, les range en lettres, et remplit `telephone/gabarit.js`.

    python outils/telephone.py [planche.png]

Écrit `telephone/widget.js`. La planche montre ce que le widget décodera : une ligne par pose, une colonne par caractère.
Il faut Pillow, et Claude Code dans le PATH ou dans CLAUDE_CODE_EXECPATH.
"""
import io, os, re, sys
from collections import Counter
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import apercu

ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARACTERES = ['normal', 'calme', 'rieur', 'gentil', 'violent']
# Un objet, et le moment de son jeu où il est le plus parlant.
OBJETS = {'cafe': .3, 'crepe': .2, 'loupe': .2, 'glace': .2, 'guitare': .3, 'livre': .38, 'yoyo': .36, 'arrosoir': .7, 'cerceau': .3, 'tambour': .2, 'cube': .3, 'spa': .3, 'tricot': .32, 'piment': .5, 'peinture': .8}
POSES = {'travail': "{pose:'travail',geste:'ecrit',t:700}", 'attente': "{pose:'attente',t:400}", 'fini': "{pose:'fini',t:300}", 'dodo': "{pose:'dodo',t:900}", 'caresse': "{pose:'caresse',t:700}"}
POSES |= {o: "{pose:'%s',t:%s*GADGETS.%s.dureeMs}" % (o, p, o) for o, p in OBJETS.items()}
# Les bébés n'ont qu'un dessin ; leur peau prend la couleur reçue.
BEBES = {'bTravail': ('travail', "{pose:'travail',geste:'ecrit',t:700}"), 'bAttente': ('attente', "{pose:'attente',t:400}"), 'bSouci': ('souci', "{pose:'sonne',t:700}")}
E, X0, X1, Y0, Y1 = 2, -2, 27, -2, 16
LETTRES = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-/:;<=>?@[]^_{}~'


def couleur(c):
    c = '#' + ''.join('%02X' % v for v in apercu.teinte(c))
    return c[:7] if len(c) == 9 and int(c[7:], 16) >= 250 else c


def sur(haut, bas):
    """Une couleur à demi transparente se mêle à ce qu'elle couvre."""
    if len(haut) == 7 or bas is None or len(bas) > 7:
        return haut
    a = int(haut[7:], 16) / 255
    return '#' + ''.join('%02X' % round(int(haut[i:i + 2], 16) * a + int(bas[i:i + 2], 16) * (1 - a)) for i in (1, 3, 5))


def grille(pixels):
    """En demi-pixels : ce que le widget sait montrer."""
    g = {}
    for x, y, l, h, c in pixels:
        if l <= .05 or h <= .05:
            continue
        a, b, d, f = round(x * E), round((x + l) * E), round(y * E), round((y + h) * E)
        if b == a:
            a = int(x * E); b = a + 1
        if f == d:
            d = int(y * E // 1); f = d + 1
        for j in range(max(d, Y0 * E), min(f, Y1 * E)):
            for i in range(max(a, X0 * E), min(b, X1 * E)):
                g[i, j] = sur(couleur(c), g.get((i, j)))
    return g


def demi(g):
    """Deux fois moins de cases : un bébé est petit, et l'iPhone n'aime pas les images lourdes. Un détail l'emporte sur la peau."""
    petite = {}
    for i, j in {(i // 2, j // 2) for i, j in g}:
        cases = [g.get((2 * i + a, 2 * j + b)) for a in (0, 1) for b in (0, 1)]
        compte = Counter(c for c in cases if c)
        if sum(compte.values()) >= 2:
            petite[i, j] = max(compte, key=lambda c: (compte[c] >= 2 and c != '#D97757', compte[c]))
    return petite


def rvb(c):
    return [int(c[i:i + 2], 16) for i in range(1, len(c), 2)] + ([255] if len(c) == 7 else [])


def main():
    sujets = [f"{{titre:'{n}',images:{CARACTERES}.map(c=>pixels({p},{{temperament:c}}))}}" for n, p in POSES.items()]
    sujets += [f"{{titre:'{n}',images:[pixels({p},{{bebe:'{e}',couleur:'#d97757'}})]}}" for n, (e, p) in BEBES.items()]
    dessins = {s['titre']: [grille(i) for i in s['images']] for s in apercu.dessins('[' + ','.join(sujets) + ']', '')}
    bas = {nom: Y1 * E for nom in dessins}
    for nom in BEBES:
        dessins[nom], bas[nom] = [demi(g) for g in dessins[nom]], Y1 * E // 2
    compte = Counter(c for gs in dessins.values() for g in gs for c in g.values())
    # Une palette courte : les couleurs rares rejoignent la plus proche.
    gardees, vers = [], {}
    for c, _ in compte.most_common():
        ecart = lambda q: sum(abs(u - v) for u, v in zip(rvb(c), rvb(q)))
        p = next((q for q in gardees if ecart(q) < 14), None)
        if p is None and len(gardees) < len(LETTRES):
            gardees.append(c); p = c
        vers[c] = p or min(gardees, key=ecart)
    assert gardees[0] == '#D97757', 'la peau doit être la première couleur'
    lignes = []
    for nom, gs in dessins.items():
        x0, x1, y0 = min(p[0] for g in gs for p in g), max(p[0] for g in gs for p in g), min(p[1] for g in gs for p in g)
        vues = []
        for g in gs:
            suite = ''.join(LETTRES[gardees.index(vers[g[i, j]])] if (i, j) in g else '.' for j in range(y0, bas[nom]) for i in range(x0, x1 + 1))
            vues.append(re.sub(r'(.)\1+', lambda m: m[1] + str(len(m[0])), suite))
        lignes.append(f'  {nom}: [{x1 - x0 + 1}, "{"|".join(vues)}"],')
        print(f'{nom} {x1 - x0 + 1} x {bas[nom] - y0}, {sum(map(len, vues))} octets')
    images = f'const LETTRES = "{LETTRES}", TEINTES = "{" ".join(c[1:] for c in gardees)}".split(" ");\nconst POSES = {{   // largeur en cases, puis un dessin par caractère : une lettre par couleur, suivie du nombre de cases\n' + '\n'.join(lignes) + '\n};\n'
    gabarit = io.open(f'{ICI}/telephone/gabarit.js', encoding='utf-8').read()
    widget = gabarit.replace('//@IMAGES@\n', images)
    io.open(f'{ICI}/telephone/widget.js', 'w', encoding='utf-8', newline='\n').write(widget)
    print(len(widget.encode()), 'octets en tout, sur 65 536')
    if len(sys.argv) > 1:
        planche(images, sys.argv[1])


def planche(images, sortie):
    teintes, e = images.split('"')[3].split(' '), 4
    lignes = re.findall(r'^  (\w+): \[(\d+), "(.*)"\],$', images, re.M)
    im = Image.new('RGB', (54 * e * 5, 38 * e * len(lignes)), '#BFE3F7')
    for j, (_, n, vues) in enumerate(lignes):
        n = int(n)
        for i, vue in enumerate(vues.split('|')):
            cases = [c for c, q in re.findall(r'(\D)(\d*)', vue) for _ in range(int(q or 1))]
            assert len(cases) % n == 0
            for k, c in enumerate(cases):
                if c != '.':
                    x, y = i * 54 + k % n, j * 38 + 37 - len(cases) // n + k // n
                    im.paste('#' + teintes[LETTRES.index(c)][:6], (x * e, y * e, x * e + e, y * e + e))
    moitie = (len(lignes) + 1) // 2 * 38 * e
    deux = Image.new('RGB', (im.width * 2, moitie), '#BFE3F7')
    deux.paste(im.crop((0, 0, im.width, moitie)), (0, 0))
    deux.paste(im.crop((0, moitie, im.width, im.height)), (im.width, 0))
    deux.save(sortie)


if __name__ == '__main__':
    main()
