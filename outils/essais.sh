#!/usr/bin/env bash
# Vérifie les types, puis lance les tests, un fichier par processus, tous en même temps.
#   outils/essais.sh                tout
#   outils/essais.sh menu petits    seulement tests/menu.test.tsx et tests/petits.test.tsx
set -u
ici="$(cd "$(dirname "$0")/.." && pwd)"
claude="${CLAUDE_CODE_EXECPATH:-claude}"
# L'app ouverte à côté passe d'abord : sinon elle fige, et ses dessins tombent.
renice -n 19 $$ > /dev/null 2>&1 || true
travail="$(mktemp -d)"
trap 'rm -rf "$travail"' EXIT
if [ $# -gt 0 ]; then noms=("$@"); else noms=(); for f in "$ici"/tests/*.test.ts*; do n="$(basename "$f")"; noms+=("${n%.test.*}"); done; fi
( "$claude" plugin validate "$ici" 2>&1 | grep -A1 'error TS\|modules\.\|✔\|Validation failed' | cut -c1-400 > "$travail/types" ) &
for n in "${noms[@]}"; do
  d="$travail/$n"; mkdir -p "$d/tests"
  cp -r "$ici/hooks" "$ici/types" "$ici/.claude-plugin" "$ici/tsconfig.json" "$d/"
  cp "$ici"/tests/aide.ts "$ici"/tests/"$n".*.ts* "$d/tests/"
  ( "$claude" plugin test "$d" > "$d/sortie" 2>&1; echo $? > "$d/code" ) &
done
wait
# Un ordinateur chargé fait dépasser les cinq secondes d'un test : on redonne une chance, un fichier à la fois.
for n in "${noms[@]}"; do
  d="$travail/$n"
  if [ "$(cat "$d/code")" != 0 ] && grep -q 'timed out after' "$d/sortie"; then "$claude" plugin test "$d" > "$d/sortie" 2>&1; echo $? > "$d/code"; fi
done
cat "$travail/types"
echec=0
for n in "${noms[@]}"; do
  [ "$(cat "$travail/$n/code")" = 0 ] || echec=1
  echo "== $n : $(grep '^Ran' "$travail/$n/sortie" || tail -3 "$travail/$n/sortie")"
  if grep -q 'did not load' "$travail/$n/sortie"; then echo "  le mod ne se charge pas : voir l'erreur des types, plus haut"; continue; fi
  grep -v '^(pass)\|^Testing\|^Ran\|^ *[0-9]* pass\|^ 0 fail\|^ *$\|^tests' "$travail/$n/sortie" | cut -c1-400 | head -60
done
exit $echec
