#!/usr/bin/env bash
# SessionStart hook: prepares a Claude Code cloud session (claude.ai/code). Does nothing locally.
# Cloud facts (code.claude.com/docs/en/cloud-environments.md, read 23.12.2026): Node 22 is the
# default and Node 24 is installed at /opt/node24/bin; CLAUDE_CODE_REMOTE is "true" in the cloud;
# lines written to $CLAUDE_ENV_FILE are applied to later Bash commands.
set -euo pipefail
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0

if [ -x /opt/node24/bin/node ]; then
  export PATH="/opt/node24/bin:$PATH"
  if [ -n "${CLAUDE_ENV_FILE:-}" ]; then
    echo 'export PATH="/opt/node24/bin:$PATH"' >> "$CLAUDE_ENV_FILE"
  fi
fi

cd "${CLAUDE_PROJECT_DIR:-$(pwd)}"
if [ ! -d node_modules ]; then
  npm ci --no-audit --no-fund >&2
fi
echo "Pilvi-istunto: Node $(node --version), riippuvuudet asennettu. Lue PROGRESS.md ja CLAUDE.md:n kohta Pilvi-istunto."
