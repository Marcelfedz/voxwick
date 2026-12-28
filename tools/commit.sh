# commit.sh "title" "what changed and why" : tests, builds, looks for private data, commits
set -e
node node_modules/typescript/bin/tsc --noEmit; mkdir -p .cache; if ! npm test > .cache/test.log 2>&1; then grep -E "^✖|Error" .cache/test.log; echo TESTS FAIL; exit 1; fi; grep -E "^ℹ (pass|fail)" .cache/test.log; git add -A
if git diff --cached | grep -E '^\+' | grep -v "commit.sh" | grep -iE "naturgy|C:.Users|@gmail"; then echo PRIVATE DATA; exit 1; fi
git commit -qm "$1" -m "$2" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"; git log --oneline | head -1
