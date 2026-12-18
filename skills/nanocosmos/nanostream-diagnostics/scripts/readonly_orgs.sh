#!/bin/bash
# Your organisations at a glance, and read-only access links for them.
# Loads BINTU_API_KEY from the environment / .env (env.sh), then runs
# readonly_orgs.mjs (Node 18+). Full help: bash scripts/readonly_orgs.sh --help
#
#   bash scripts/readonly_orgs.sh list  [--keys-file F] [--streams N]
#   bash scripts/readonly_orgs.sh users [--keys-file F]
#   bash scripts/readonly_orgs.sh mint  [--keys-file F] [--days N] [--out FILE] [--page URL]
#
# --keys-file: one of YOUR organisation API keys per line ("-" = stdin);
# without it the BINTU_API_KEY of the .env is used (one organisation).
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_SH_OPTIONAL_KEY=1 source "$DIR/env.sh" >/dev/null || exit 1
command -v node >/dev/null 2>&1 || { echo "error: Node.js 18+ is required (https://nodejs.org)" >&2; exit 1; }
export BINTU_API_KEY="${BINTU_API_KEY:-}"
exec node "$DIR/readonly_orgs.mjs" "$@"
