# commit.sh "title" "what changed and why" : tests, builds, looks for private data, commits
set -e
node node_modules/typescript/bin/tsc --noEmit; npm test 2>&1 | grep -E "^ℹ (pass|fail)|✖"; git add -A
if git diff --cached | grep -E '^\+' | grep -v "commit.sh" | grep -iE "naturgy|C:.Users|@gmail"; then echo PRIVATE DATA; exit 1; fi
git commit -qm "$1" -m "$2" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Co-authored-by: Marcelfedz <114417367+Marcelfedz@users.noreply.github.com>"; git log --oneline | head -1
