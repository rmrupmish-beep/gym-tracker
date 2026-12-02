#!/bin/bash
# Runs after every file edit Claude makes:
#   1. formats the edited file with Prettier
#   2. runs the unit tests
# If tests fail, exit code 2 sends the failure back to Claude so it fixes it.

cd "$CLAUDE_PROJECT_DIR" || exit 0

# Nothing to do until the project has been scaffolded (phase 0).
[ -f package.json ] || exit 0
[ -d node_modules ] || exit 0

# Read the edited file's path from the JSON that Claude Code passes on stdin.
FILE=$(node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>{try{console.log(JSON.parse(d).tool_input.file_path||"")}catch{console.log("")}})')

# 1. Format (only file types Prettier understands)
case "$FILE" in
  *.ts|*.tsx|*.js|*.jsx|*.json|*.css|*.html|*.md)
    npx --no-install prettier --write "$FILE" >/dev/null 2>&1
    ;;
esac

# 2. Unit tests
if npm run --silent test >/tmp/gym-tracker-test.log 2>&1; then
  exit 0
else
  echo "Unit tests failed after editing $FILE:" >&2
  tail -n 40 /tmp/gym-tracker-test.log >&2
  exit 2
fi
