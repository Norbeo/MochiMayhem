#!/usr/bin/env bash
# Tableau d'équilibrage complet : héros sans méta, puis progression sur les 4 mondes et leurs difficultés. Usage : scripts/balance.sh [parties]
cd "$(dirname "$0")/.." || exit 1
export N=${1:-40}
one() { printf '%-52s %s\n' "$*" "$(node scripts/sim.mjs --runs "$N" $* | sed -n 2,3p | tr '\n' ' ' | sed -E 's/\| médiane [^|]*//; s/pièces ramassées [^|]*\|//')"; }
export -f one
xargs -P2 -I{} bash -c 'one {}' <<'EOT' | sort
--owned 1
--owned 2 --meta 1
--stage meadow --tier 2 --owned 3 --meta 3
--stage meadow --tier 3 --owned 5 --meta 6
--stage cave --owned 3 --meta 2
--stage cave --tier 2 --owned 4 --meta 4
--stage cave --tier 3 --owned 6 --meta 7
--stage frosty --owned 4 --meta 4
--stage frosty --tier 2 --owned 6 --meta 6
--stage volcano --owned 5 --meta 6
--stage volcano --tier 2 --owned 7 --meta 8
--stage frosty --tier 3 --owned 8 --meta 9 --hero mochi
--stage frosty --tier 3 --owned 8 --meta 9 --hero sundae
--stage volcano --tier 3 --owned 8 --meta 10 --hero mochi
--stage volcano --tier 3 --owned 8 --meta 10 --hero dango
--stage volcano --tier 3 --owned 8 --meta 10 --hero sundae
EOT
