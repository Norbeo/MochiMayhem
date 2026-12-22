#!/usr/bin/env bash
# Coche une planche dans la file : scripts/art/done.sh P03 MAHxxxx
cd "$(dirname "$0")/../.." || exit 1
sed -i "s/\[ \] $1 \([^/]*[^/ ]\)\( \/ \|$\)/[x] $1 \1 — $2\2/; s/d'affilée : [0-9]*/d'affilée : 0/" docs/CANVA_QUEUE.md
grep -n "$1 " docs/CANVA_QUEUE.md
git add -A && git commit -qm "art: $1 done" && git push -q origin main 2>&1 | grep -iE "reject|error|fatal"
grep -o "\[ \] P[0-9]*" docs/CANVA_QUEUE.md | head -1
