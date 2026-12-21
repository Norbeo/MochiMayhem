#!/usr/bin/env bash
# Tableau d'équilibrage complet : héros sans méta, puis progression sur les 3 mondes. Usage : scripts/balance.sh [parties]
cd "$(dirname "$0")/.." || exit 1
export N=${1:-40}
one() { printf '%-52s %s\n' "$*" "$(node scripts/sim.mjs --runs "$N" $* | sed -n 2,3p | tr '\n' ' ' | sed -E 's/\| médiane [^|]*//; s/pièces ramassées [^|]*\|//')"; }
export -f one
{
  for h in mochi boba pudding matcha cocoa; do echo "--stage meadow --hero $h"; done
  echo "--stage meadow --hero mochi --meta 3"
  for m in 3 6; do echo "--stage cave --hero mochi --meta $m --all-weapons"; done
  for m in 6 10; do echo "--stage frosty --hero mochi --meta $m --all-weapons"; done
} | xargs -P2 -I{} bash -c 'one {}'
