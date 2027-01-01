#!/usr/bin/env bash
# Copie le mod dans un ou plusieurs dossiers où Claude le charge :  outils/poser.sh <dossier>...
set -eu
ici="$(cd "$(dirname "$0")/.." && pwd)"
for la in "$@"; do
  [ -f "$la/.claude-plugin/plugin.json" ] && grep -q '"code-companion"' "$la/.claude-plugin/plugin.json" || { echo "Pas une copie du mod : $la" >&2; exit 1; }
  for d in hooks sons tests types; do
    # Par-dessus d'abord, le ménage ensuite : une discussion ouverte peut charger un dessin à cet instant.
    mkdir -p "$la/$d"
    # Seulement ce qui change : un son en train de jouer est verrouillé par Windows.
    (cd "$ici/$d" && find . -type d) | while IFS= read -r f; do mkdir -p "$la/$d/$f"; done
    diff -rq "$ici/$d" "$la/$d" > /dev/null || (cd "$ici/$d" && find . -type f) | while IFS= read -r f; do cmp -s "$ici/$d/$f" "$la/$d/$f" || cp "$ici/$d/$f" "$la/$d/$f"; done
    (cd "$la/$d" && find . -type f) | while IFS= read -r f; do [ -e "$ici/$d/$f" ] || rm -f "${la:?}/$d/$f"; done
  done
  cp "$ici/.claude-plugin/plugin.json" "$ici/.claude-plugin/icon.png" "$la/.claude-plugin/"
  echo "Posé dans $la : $(grep -o '"version": "[^"]*"' "$la/.claude-plugin/plugin.json")"
done
