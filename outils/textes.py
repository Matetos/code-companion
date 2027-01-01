"""Les textes du mod et leur anglais.

    python outils/textes.py liste [mot]     textes sans anglais, ou écrits en dur sans passer par le traducteur
    python outils/textes.py inutiles        clés anglaises qui ne sont plus le texte de rien, et exceptions périmées
    python outils/textes.py trous           traductions dont les {trous} diffèrent, ou clé traduite de deux façons
    python outils/textes.py                 les trois

`mot` ne garde que les lignes où il se trouve : un fichier, un bout de phrase. Le code de sortie est 1 s'il reste
quelque chose à faire.

Comment un texte est reconnu, dans `hooks/` :
  - ce qui est donné à `tr(...)` ou à `traduire(...)`, et toute la liste `X` quand on écrit `tr(X[...])` ;
  - les propriétés `nom`, `aide`, `detail`, `titre`… des listes, et les arguments de `ambiance(...)` ;
  - toute autre chaîne qui a l'air d'une phrase : un accent, une apostrophe courbe, une majuscule au début, deux mots.
Est « en dur » ce qui s'affiche sans pouvoir être traduit : texte ou attribut JSX, message, réponse de commande,
phrase construite avec `${...}`. Il faut l'écrire `tr('… {trou}', { trou })`.
"""
import os, re, sys
from collections import defaultdict, namedtuple

ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HOOKS = os.path.join(ICI, 'hooks')
LANGUES = os.path.join(HOOKS, 'langues')

# Ce qui n'a pas besoin d'anglais, et pourquoi. Une exception qui ne sert plus est signalée par `inutiles`.
FICHIERS_A_PART = {
    'make-colors.js': 'bibliothèque de couleurs, ses messages ne s’affichent pas',
}
EXCEPTIONS = {
    **{('sauvegarde.ts', d): 'nom de dossier' for d in ('Downloads', 'Téléchargements', 'Desktop', 'Documents')},
}

PROPRIETES = {'nom', 'aide', 'detail', 'titre', 'label', 'title', 'description', 'alt', 'placeholder', 'argumentHint', 'phrase', 'texte', 'text'}
ATTRIBUTS = {'label', 'title', 'alt', 'placeholder', 'description', 'aria-label', 'tooltip'}
TRADUCTEURS = {'tr', 'traduire', 'trActuel', 'traducteur'}
# Les appels dont les chaînes ne s'affichent jamais.
MUETS = {'Error', 'atom', 'includes', 'startsWith', 'endsWith', 'split', 'test', 'get', 'set', 'delete', 'on', 'hasOwn', 'log', 'run', 'has', 'RegExp', 'spawn'}
# Les listes de phrases d'un tempérament ou d'une réaction.
LISTES_DE_PHRASES = {'phrases', 'reactions', 'avis'}

Jeton = namedtuple('Jeton', 'sorte valeur ligne')  # sorte : mot, signe, chaine, modele, regex, jsx, attribut


def lire_chaine(s, i):
    """La chaîne qui commence en `i`, sans ses guillemets, et la position d'après."""
    fin, j, sortie = s[i], i + 1, []
    while s[j] != fin:
        if s[j] == '\\':
            c = s[j + 1]
            if c == 'u' and s[j + 2] == '{':
                k = s.index('}', j)
                sortie.append(chr(int(s[j + 3:k], 16)))
                j = k + 1
            elif c in 'ux':
                n = 4 if c == 'u' else 2
                sortie.append(chr(int(s[j + 2:j + 2 + n], 16)))
                j += 2 + n
            else:
                sortie.append({'n': '\n', 't': '\t', 'r': '\r', '0': '\0', '\n': ''}.get(c, c))
                j += 2
        else:
            sortie.append(s[j])
            j += 1
    return ''.join(sortie), j + 1


class Lecteur:
    """Découpe un fichier TypeScript en jetons, en suivant le JSX et les phrases à `${...}`."""

    def __init__(self, source, est_jsx):
        self.s, self.est_jsx, self.jetons = source, est_jsx, []
        self.debuts = [0] + [m.end() for m in re.finditer('\n', source)]

    def ligne(self, i):
        import bisect
        return bisect.bisect_right(self.debuts, i)

    def poser(self, sorte, valeur, i):
        self.jetons.append(Jeton(sorte, valeur, self.ligne(i)))

    def attend_valeur(self):
        """Vrai si une valeur commence ici : un `/` ouvre alors une regex, un `<` du JSX."""
        if not self.jetons:
            return True
        j = self.jetons[-1]
        if j.sorte == 'signe':
            return j.valeur not in (')', ']', '}')
        return j.sorte == 'mot' and j.valeur in ('return', 'case', 'typeof', 'yield', 'await', 'default', 'in', 'of')

    def code(self, i, fin=None):
        """Lit du code à partir de `i`, jusqu'au `}` qui ferme, si `fin` le demande."""
        s, n, profondeur = self.s, len(self.s), 0
        while i < n:
            c = s[i]
            if c.isspace():
                i += 1
            elif s.startswith('//', i):
                i = s.find('\n', i) if s.find('\n', i) >= 0 else n
            elif s.startswith('/*', i):
                i = s.index('*/', i) + 2
            elif c in '\'"':
                valeur, j = lire_chaine(s, i)
                self.poser('chaine', valeur, i)
                i = j
            elif c == '`':
                i = self.modele(i)
            elif c == '/' and self.attend_valeur():
                m = re.compile(r'/(?:\\.|\[(?:\\.|[^\]\\])*\]|[^/\\\[\n])+/[a-z]*').match(s, i)
                self.poser('regex', m[0], i)
                i = m.end()
            elif c == '<' and self.est_jsx and self.attend_valeur() and re.match(r'<(?:>|[A-Za-z][\w.]*(?!\w)(?!\s+extends\b|\s*,))', s[i:i + 80]):
                i = self.element(i)
            elif c.isalnum() or c in '_$#':
                m = re.compile(r'[\w$#]+').match(s, i)
                self.poser('mot', m[0], i)
                i = m.end()
            else:
                if c == '{':
                    profondeur += 1
                elif c == '}':
                    if fin and profondeur == 0:
                        return i + 1
                    profondeur -= 1
                m = re.compile(r'===|!==|==|!=|=>|\?\?|\|\||&&|\?\.|\.\.\.').match(s, i)
                signe = m[0] if m else c
                self.poser('signe', signe, i)
                i += len(signe)
        return i

    def modele(self, i):
        """Une phrase entre accents graves : ses morceaux fixes, un `{}` à la place de chaque valeur."""
        s, debut, morceaux, j = self.s, i, [], i + 1
        rang = len(self.jetons)
        while s[j] != '`':
            if s.startswith('${', j):
                morceaux.append('{}')
                j = self.code(j + 2, True)
            elif s[j] == '\\':
                morceaux.append({'n': '\n', 't': '\t'}.get(s[j + 1], s[j + 1]))
                j += 2
            else:
                morceaux.append(s[j])
                j += 1
        # La phrase passe avant ce qu'elle contient.
        self.jetons.insert(rang, Jeton('modele', ''.join(morceaux), self.ligne(debut)))
        return j + 1

    def accolade(self, i):
        self.poser('signe', '(', i)
        i = self.code(i + 1, True)
        self.poser('signe', ')', i - 1)
        return i

    def element(self, i):
        """Une balise JSX et tout ce qu'elle contient."""
        s = self.s
        i = re.compile(r'<[\w.]*').match(s, i).end()
        while s[i] != '>':
            if s.startswith('/>', i):
                self.poser('jsx', '', i)
                return i + 2
            if s[i] == '{':
                i = self.accolade(i)
                continue
            m = re.compile(r'([\w:-]+)(\s*=\s*)?').match(s, i)
            if not m:
                i += 1
                continue
            i = m.end()
            if m[2] and s[i] in '\'"':
                valeur, j = lire_chaine(s, i)
                self.jetons.append(Jeton('attribut', (m[1], valeur), self.ligne(i)))
                i = j
            elif m[2]:
                self.poser('mot', m[1], i)
                self.poser('signe', '=', i)
                i = self.accolade(i)
        i += 1
        while not s.startswith('</', i):
            if s[i] == '<':
                i = self.element(i)
            elif s[i] == '{':
                i = self.accolade(i)
            else:
                j = min(k for k in (s.find('<', i), s.find('{', i)) if k >= 0)
                texte = re.sub(r'\s+', ' ', s[i:j]).strip()
                if texte:
                    self.poser('jsx', texte, i + len(s[i:j]) - len(s[i:j].lstrip()))
                i = j
        i = s.index('>', i) + 1
        # Un élément fini est une valeur, comme une parenthèse fermée.
        self.poser('jsx', '', i)
        return i


def jetons_de(chemin):
    with open(chemin, encoding='utf-8') as f:
        source = f.read()
    lecteur = Lecteur(source, chemin.endswith('x'))
    lecteur.code(0)
    return lecteur.jetons


Boite = namedtuple('Boite', 'signe appel propriete declare est_corps')  # est_corps : les accolades d'une fonction
Texte = namedtuple('Texte', 'fichier ligne texte sorte')  # sorte : sûr, allure, dur


def parcourir(jetons):
    """Chaque jeton, avec les boîtes ouvertes autour de lui et la propriété dont il est la valeur."""
    pile, propriete, declare = [], None, None
    appels = {}
    for i, j in enumerate(jetons):
        avant = jetons[i - 1] if i else Jeton('signe', '', 0)
        if j.sorte == 'signe' and j.valeur in '([{' and j.valeur:
            appel = None
            if j.valeur == '(':
                if avant.sorte == 'mot':
                    appel = avant.valeur
                elif avant.valeur == ')':
                    # `(await trActuel($))('…')` ou `traducteur(langue)('…')`
                    appel = appels.get(i - 1)
            est_corps = j.valeur == '{' and avant.valeur in ('=>', ')', 'else', 'try', 'finally', 'do')
            pile.append((Boite(j.valeur, appel, propriete, declare, est_corps), i))
            propriete = None
        elif j.sorte == 'signe' and j.valeur in ')]}' and j.valeur:
            if pile:
                boite, debut = pile.pop()
                dedans = {k.valeur for k in jetons[debut:i] if k.sorte == 'mot'} | {boite.appel}
                appels[i] = next((t for t in ('trActuel', 'traducteur') if t in dedans), None)
                propriete = boite.propriete
        elif j.sorte == 'signe' and j.valeur in (',', ';'):
            propriete = None
        elif j.sorte == 'mot' and j.valeur in ('const', 'let', 'type', 'function', 'interface') and not pile:
            declare = jetons[i + 1].valeur if i + 1 < len(jetons) else None
            if j.valeur in ('type', 'interface'):
                declare = f'type {declare}'
        elif j.sorte == 'signe' and j.valeur == ':' and avant.sorte in ('mot', 'chaine') and i > 1 and jetons[i - 2].valeur in ('{', ',') and pile and pile[-1][0].signe == '{':
            propriete = avant.valeur
        yield i, j, [b for b, _ in pile], propriete, declare


LETTRE = r'[^\W\d_]'
TECHNIQUE = re.compile(r'[<>={}$\\]|^\S*[;_|]\S*$|\w\((?!s\))|\brgba?\b|\d(?:px|%|ms|em)\b|^[\w.:/-]*[/:][\w.:/-]*$|^#|^--?\w')


def a_l_air(texte):
    """Ce texte ressemble-t-il à des mots pour quelqu'un, plutôt qu'à une clé ou à du code ?"""
    nu = re.sub(r'\{\w*\}', 'x', texte)
    if not re.search(LETTRE, nu) or TECHNIQUE.search(nu):
        return False
    # Une ligne de dessin de la garde-robe : « NNN....... ».
    if re.fullmatch(r'[A-Z]*\.[A-Z.]*', nu) and re.search(r'\.\.|([A-Z])\1\1', nu):
        return False
    return bool(re.search(r'[À-ÖØ-öø-ÿŒœ’…«»]', nu) or re.match(r'[A-Z](?:[a-z]+|[A-Z]* ?[.!?])(?!\w)', nu) or re.search(LETTRE + r'{2,}[,.]?[ \u00a0]+' + LETTRE + '{2,}', nu))


def a_l_air_construit(texte):
    """Comme `a_l_air`, pour une phrase à `${...}` : il faut au moins un vrai mot écrit autour des valeurs."""
    nu = texte.replace('{}', ' ')
    if TECHNIQUE.search(nu.replace('|', '')) or re.search(r'\d[.,]?\d* [\d.-]', nu):
        return False
    return bool(re.search(r'[À-ÖØ-öø-ÿŒœ’«»]', nu) or re.search(r'(?:^|\s)[A-Z]?[a-z]{2,} +[a-z]{2,}', nu) or re.search(r'(?:^|\s)[A-Z][a-z]{2,}(?:\s|$)', nu))


def importes(nom, jetons):
    """D'où vient chaque nom importé : `{'ETATS': 'couleurs'}`."""
    venus, debut = {}, None
    for i, j in enumerate(jetons):
        if j.sorte == 'mot' and j.valeur == 'import':
            debut = i
        elif j.sorte == 'mot' and j.valeur == 'from' and debut is not None and jetons[i + 1].sorte == 'chaine':
            source = os.path.normpath(os.path.join(os.path.dirname(nom), jetons[i + 1].valeur)).replace(os.sep, '/')
            venus.update({k.valeur: source for k in jetons[debut + 1:i] if k.sorte == 'mot'})
            debut = None
    return venus


def listes_traduites(nom, jetons):
    """Les listes `X` des `tr(X[...])` : tout ce que contient `X` est du texte. Avec le fichier, sans suffixe, où elle est écrite."""
    venus, ici = importes(nom, jetons), nom.rsplit('.', 1)[0]
    for i, j in enumerate(jetons[:-2]):
        if j.sorte == 'signe' and j.valeur == '(' and i and jetons[i - 1].valeur in ('tr', 'traduire'):
            fin, profondeur = i + 1, 1
            while fin < len(jetons) and profondeur:
                v = jetons[fin].valeur if jetons[fin].sorte == 'signe' else ''
                profondeur += (v in ('(', '[', '{')) - (v in (')', ']', '}'))
                if jetons[fin].sorte == 'mot' and re.fullmatch(r'[A-Z][A-Z_]+', jetons[fin].valeur) and jetons[fin + 1].valeur == '[':
                    # `tr(X[cle].nom)` : seule la propriété compte, et elle est déjà connue.
                    k, p = fin + 2, 1
                    while p:
                        p += (jetons[k].valeur == '[') - (jetons[k].valeur == ']')
                        k += 1
                    if jetons[k].valeur not in ('.', '?.'):
                        yield venus.get(jetons[fin].valeur, ici), jetons[fin].valeur
                fin += 1


def textes_de(nom, jetons, listes):
    for i, j, pile, propriete, declare in parcourir(jetons):
        if j.sorte not in ('chaine', 'modele', 'jsx', 'attribut'):
            continue
        boite = pile[-1] if pile else Boite('', None, None, None, False)
        corps = max((k for k, b in enumerate(pile) if b.est_corps), default=-1)
        appels = {b.appel for b in pile[corps + 1:] if b.signe == '('}
        avant = jetons[i - 1] if i else Jeton('signe', '', 0)
        apres = jetons[i + 1] if i + 1 < len(jetons) else Jeton('signe', '', 0)

        if j.sorte == 'attribut':
            cle, texte = j.valeur
            if cle in ATTRIBUTS and re.search(LETTRE, texte):
                yield Texte(nom, j.ligne, texte, 'dur')
            continue
        texte = j.valeur
        if not re.search(LETTRE, texte) or texte in ('fr', 'en'):
            continue
        if j.sorte == 'jsx':
            yield Texte(nom, j.ligne, texte, 'dur')
            continue
        # Des types, des clés, des comparaisons : rien qui s'affiche.
        if (declare or '').startswith('type ') or avant.valeur in ('|', '&', '<', 'from', 'import', 'case', '===', '!==', '==', '!=', 'in') and avant.sorte != 'chaine' or apres.valeur in ('|', '&', '>', '===', '!==', 'in') and apres.sorte != 'chaine':
            continue
        if apres.sorte == 'signe' and apres.valeur == ':' and boite.signe == '{' and avant.valeur in ('{', ','):
            continue
        if avant.valeur == '[' and apres.valeur == ']' and i > 1 and jetons[i - 2].sorte == 'mot':
            continue
        est_traduit = boite.signe == '(' and boite.appel in TRADUCTEURS
        if j.sorte == 'modele':
            if a_l_air_construit(texte) and not appels & MUETS:
                yield Texte(nom, j.ligne, texte, 'dur')
            continue
        if est_traduit:
            yield Texte(nom, j.ligne, texte, 'sûr')
        elif 'toast' in appels or boite.signe == '{' and propriete in ('text', 'description') and (a_l_air(texte) or ' ' in texte) and boite.appel is None and not appels & TRADUCTEURS:
            yield Texte(nom, j.ligne, texte, 'dur')
        elif declare in listes and boite.signe in '{[' or boite.signe == '[' and any(b.propriete in LISTES_DE_PHRASES for b in pile):
            yield Texte(nom, j.ligne, texte, 'sûr')
        elif boite.signe == '{' and propriete in PROPRIETES or 'ambiance' in appels and boite.appel == 'ambiance' and avant.valeur == ',' and nom == 'ambiances.ts':
            yield Texte(nom, j.ligne, texte, 'sûr')
        elif not appels & MUETS and a_l_air(texte):
            yield Texte(nom, j.ligne, texte, 'allure')


def sources():
    for racine, _, noms in os.walk(HOOKS):
        for n in sorted(noms):
            chemin = os.path.join(racine, n)
            if re.search(r'(?<!\.d)\.(?:tsx?|js)$', n) and not chemin.startswith(LANGUES + os.sep):
                yield os.path.relpath(chemin, HOOKS).replace(os.sep, '/'), chemin


def dictionnaire():
    """Chaque clé, avec son anglais, son fichier et sa ligne ; plusieurs fois si elle y est plusieurs fois."""
    for n in sorted(os.listdir(LANGUES)):
        if not re.match(r'en-.*\.ts$', n):
            continue
        jetons = jetons_de(os.path.join(LANGUES, n))
        for i in range(1, len(jetons) - 1):
            cle, deux_points, valeur = jetons[i - 1], jetons[i], jetons[i + 1]
            if deux_points.valeur == ':' and deux_points.sorte == 'signe' and cle.sorte in ('chaine', 'mot') and valeur.sorte == 'chaine':
                yield cle.valeur, valeur.valeur, n, cle.ligne


def presque(texte):
    return re.sub(r'\W+', ' ', texte.replace('{}', ' ')).strip().lower()


class Etat:
    def __init__(self):
        self.entrees = list(dictionnaire())
        self.anglais = {fr: en for fr, en, _, _ in self.entrees}
        jetons = {nom: jetons_de(chemin) for nom, chemin in sources() if nom not in FICHIERS_A_PART}
        trouvees = {x for nom, liste in jetons.items() for x in listes_traduites(nom, liste)}
        listes = lambda nom: {x for ou, x in trouvees if ou == nom.rsplit('.', 1)[0]}
        self.chaines = {j.valeur for liste in jetons.values() for j in liste if j.sorte == 'chaine'}
        self.textes = [t for nom, liste in jetons.items() for t in textes_de(nom, liste, listes(nom))]
        self.servies = {(t.fichier, t.texte) for t in self.textes} & set(EXCEPTIONS)


def liste(e, filtre=''):
    vus = set()
    for t in e.textes:
        if (t.fichier, t.texte) in EXCEPTIONS or (t.sorte != 'dur' and (t.texte in e.anglais or t.texte in vus)):
            continue
        vus.add(t.texte)
        quoi = 'en dur       ' if t.sorte == 'dur' else 'sans anglais '
        ligne = f'hooks/{t.fichier}:{t.ligne}  {quoi} {t.texte!r}'
        if filtre.lower() in ligne.lower():
            yield ligne


def inutiles(e):
    proches = {presque(c): c for c in e.chaines}
    for fr, _, fichier, ligne in e.entrees:
        if fr not in e.chaines:
            proche = proches.get(presque(fr))
            yield f'hooks/langues/{fichier}:{ligne}  {fr!r}' + (f'  (dans le code : {proche!r})' if proche else '')
    for cle in EXCEPTIONS:
        if cle not in e.servies:
            yield f'outils/textes.py  exception qui ne sert plus : {cle}'


def trous(e):
    de = lambda s: sorted(set(re.findall(r'\{\w+\}', s)))
    vus = defaultdict(dict)
    for fr, en, fichier, ligne in e.entrees:
        ou = f'hooks/langues/{fichier}:{ligne}'
        if de(fr) != de(en):
            yield f'{ou}  {fr!r} → {en!r}'
        if not en.strip():
            yield f'{ou}  {fr!r} : anglais vide'
        vus[fr][en] = ou
    for fr, choix in vus.items():
        if len(choix) > 1:
            yield f'{fr!r} a {len(choix)} traductions : ' + ', '.join(f'{en!r} ({ou})' for en, ou in choix.items())


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    quoi, filtre = (sys.argv[1:] + ['', ''])[:2]
    commandes = {'liste': liste, 'inutiles': inutiles, 'trous': trous}
    if quoi and quoi not in commandes:
        sys.exit(__doc__)
    e, reste = Etat(), 0
    for nom in [quoi] if quoi else commandes:
        lignes = list(commandes[nom](e, filtre) if nom == 'liste' else commandes[nom](e))
        reste += len(lignes)
        for l in lignes:
            print(l)
        print(f'# {nom} : {len(lignes) or "rien"}')
    sys.exit(1 if reste else 0)


if __name__ == '__main__':
    main()
