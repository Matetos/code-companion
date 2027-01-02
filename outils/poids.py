"""Ce que chaque dessin vivant fait charger à l'app :  python outils/poids.py

L'app abandonne un dessin qui met trop longtemps à venir. Une importation de trop y ramène vite des centaines de kilos.
"""
import os
import re
import sys

HOOKS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'hooks')
# En Ko, avec un peu d'avance sur le poids du 1er janvier 2027, les six compagnons compris (25 Ko).
PLAFONDS = {'mascotte': 785, 'petits': 625, 'arcade': 520, 'murmure': 200, 'lecteur': 415, 'apercu-tenue': 415, 'compteur': 50}


def fichier(depuis, chemin):
    base = os.path.normpath(os.path.join(os.path.dirname(depuis), chemin))
    return next((base + fin for fin in ('.ts', '.tsx', os.sep + 'index.ts') if os.path.isfile(base + fin)), None)


def charge(entree):
    vus, reste = set(), [entree]
    while reste:
        f = reste.pop()
        if f in vus:
            continue
        vus.add(f)
        with open(f, encoding='utf-8') as source:
            for m in re.finditer(r"^(?:import|export)\s+(?!type\b)(?:[^;'\"]*?from\s+)?'(\.[^']*)'", source.read(), re.M):
                suivant = fichier(f, m.group(1))
                if suivant:
                    reste.append(suivant)
    return vus


trop = False
for nom, plafond in PLAFONDS.items():
    fichiers = charge(os.path.join(HOOKS, nom + '.tsx'))
    ko = sum(map(os.path.getsize, fichiers)) // 1024
    trop |= ko > plafond
    print(f"{nom:13} {ko:4} Ko, {len(fichiers)} fichiers{'  TROP LOURD, plafond ' + str(plafond) if ko > plafond else ''}")
sys.exit(trop)
