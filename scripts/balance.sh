#!/usr/bin/env bash
# Tableau d'équilibrage complet : héros sans méta, puis progression sur les 4 mondes et leurs difficultés. Usage : scripts/balance.sh [parties]
cd "$(dirname "$0")/.." || exit 1
export N=${1:-40}
one() { printf '%-52s %s\n' "$*" "$(node scripts/sim.mjs --runs "$N" $* | sed -n 2,3p | tr '\n' ' ' | sed -E 's/\| médiane [^|]*//; s/pièces ramassées [^|]*\|//')"; }
export -f one
{
  for h in mochi boba pudding matcha macaron cocoa dango sundae; do echo "--stage meadow --hero $h"; done
  for m in 2 4; do echo "--stage meadow --hero mochi --meta $m"; done
  for m in 2 4; do echo "--stage cave --hero mochi --meta $m --all-weapons"; done
  for m in 4 6; do echo "--stage frosty --hero mochi --meta $m --all-weapons"; done
  for m in 6 8; do echo "--stage volcano --hero mochi --meta $m --all-weapons"; done
  echo "--stage meadow --tier 2 --hero mochi --meta 4 --all-weapons"
  echo "--stage meadow --tier 3 --hero mochi --meta 8 --all-weapons"
  for h in mochi sundae; do for w in frosty volcano; do echo "--stage $w --tier 3 --hero $h --meta 10 --all-weapons"; done; done
  echo "--stage volcano --tier 2 --hero mochi --meta 9 --all-weapons"
} | xargs -P2 -I{} bash -c 'one {}'
