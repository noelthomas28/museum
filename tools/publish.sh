#!/bin/sh
# Checks that nothing personal is readable, then puts the current state online.
# Usage: sh tools/publish.sh "What changed"
set -e
cd "$(dirname "$0")/.."
node tools/check.mjs
git add -A
git commit -q -m "${1:-Update the museum}" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
git push -q
echo "Published: $(git log --oneline -1)"
