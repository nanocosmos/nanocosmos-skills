#!/bin/bash
#
#get_multiplayer_url.sh — multiplayer link for ALL streams of your organisation
#
#USAGE
#  get_multiplayer_url.sh [--tags a,b] [--state S] [--layout L]
#                         [--hours N | --days N] [--open]
#
#  --tags a,b     only streams with these bintu tags            (bintu.tags=)
#  --state S      live (default) | created | ended | all        (bintu.state=)
#  --layout L     1x1 2x1 2x2 3x2 3x3 4x2 4x4 5x5 6x6 list tabs  (layout=)
#                 default: picked by the page from the stream count
#  --hours N      lifetime of the playback JWT, token-secured
#  --days N       organisations only (default: 2 hours)
#  --open         also open the URL in the browser
#  -h, --help     this text
#
#OUTPUT
#  One line, the URL:
#    https://web.pages.gitlab.nanocosmos.cloud/multiplayer/multiplayer.html
#      ?bintu.playerkey=<player key>[&bintu.tags=…][&bintu.state=…]
#      [&layout=…][&jwtoken=<JWT>]&env=prod
#  The page lists the organisation's streams itself and plays all of them:
#  no stream list, no limit on the number of streams.
#
#HOW
#  1. GET https://bintu.nanostream.cloud/organisation with your organisation
#     API key (BINTU_API_KEY) -> `playerKey` (a string) and `secure`.
#  2. secure: true -> mint an org-wide playback JWT with get_jwt_token.sh.
#  3. Put the URL together (values URL-encoded).
#
#SECURITY
#  The player key is read-only: it only lists streams and is meant to be
#  embedded in web pages. The JWT of a token-secured organisation plays
#  EVERY stream of the organisation until it expires: share such a URL only
#  with people who may watch all of them, and keep the lifetime short.
#  Never use bintu.apikey= in a shared link -- the API key manages streams.
#
#EXIT
#  0 = URL printed, 1 = error (no key, API error, JWT failed, bad option)
#
#NEEDS
#  curl, jq; BINTU_API_KEY (see scripts/.env.example)

case "$1" in -h|--help) grep '^#' "$0" | grep -v '^#!' | sed 's/^#//'; exit 0 ;; esac

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_SH_REQUIRE_KEY=1
source "${SCRIPT_DIR}/env.sh" || exit 1
command -v jq >/dev/null 2>&1 || { echo "error: jq is required (brew install jq)" >&2; exit 1; }

MULTIPLAYER="https://web.pages.gitlab.nanocosmos.cloud/multiplayer/multiplayer.html"
BINTU_API="https://bintu.nanostream.cloud"

# ---------------------------------------------------------------- options

TAGS=""
STATE=""
LAYOUT=""
JWT_ARGS=(--hours 2)
OPEN=""

while [ $# -gt 0 ]; do
  case "$1" in
    --tags)   TAGS="$2";              shift 2 ;;
    --state)  STATE="$2";             shift 2 ;;
    --layout) LAYOUT="$2";            shift 2 ;;
    --hours)  JWT_ARGS=(--hours "$2"); shift 2 ;;
    --days)   JWT_ARGS=(--days "$2");  shift 2 ;;
    --open)   OPEN=1;                 shift ;;
    *) echo "error: unknown option $1 (see --help)" >&2; exit 1 ;;
  esac
done

case "${STATE}" in
  ""|live|created|ended|all) ;;
  *) echo "error: --state must be live, created, ended or all" >&2; exit 1 ;;
esac

# ---------------------------------------------------------------- helpers

# urlenc <value> — percent-encode one query value
urlenc() {
  jq -rn --arg v "$1" '$v | @uri'
}

# ---------------------------------------------------------------- 1. organisation record

ORG=$(curl --silent --max-time 15 \
  -H 'accept: application/json' \
  -H "x-bintu-apikey: ${BINTU_API_KEY}" \
  "${BINTU_API}/organisation")

# `playerKey` is a plain string on this route.
PLAYER_KEY=$(echo "$ORG" | jq -r '(.data // .).playerKey // empty' 2>/dev/null)
SECURE=$(echo "$ORG" | jq -r '(.data // .).secure // false' 2>/dev/null)

if [ -z "${PLAYER_KEY}" ]; then
  MSG=$(echo "$ORG" | jq -r '.error.message // empty' 2>/dev/null)
  echo "error: no player key from GET /organisation${MSG:+ ($MSG)}" >&2
  exit 1
fi

# ---------------------------------------------------------------- 2. URL

URL="${MULTIPLAYER}?bintu.playerkey=$(urlenc "${PLAYER_KEY}")"
[ -n "${TAGS}" ]   && URL="${URL}&bintu.tags=$(urlenc "${TAGS}")"
[ -n "${STATE}" ]  && URL="${URL}&bintu.state=${STATE}"
[ -n "${LAYOUT}" ] && URL="${URL}&layout=$(urlenc "${LAYOUT}")"

# ---------------------------------------------------------------- 3. JWT (token-secured only)

if [ "${SECURE}" = "true" ]; then
  JWT=$(bash "${SCRIPT_DIR}/get_jwt_token.sh" "${JWT_ARGS[@]}")
  if [ -z "${JWT}" ] || [[ "${JWT}" == error* ]]; then
    echo "error: organisation is token-secured and no playback JWT could be minted" >&2
    exit 1
  fi
  URL="${URL}&jwtoken=${JWT}"
  echo "note: token-secured organisation -- the URL carries an org-wide playback JWT (${JWT_ARGS[*]})" >&2
fi

URL="${URL}&env=prod"

# ---------------------------------------------------------------- output

echo "${URL}"

if [ -n "${OPEN}" ]; then
  open "${URL}" 2>/dev/null || xdg-open "${URL}" 2>/dev/null || start "" "${URL}" 2>/dev/null
fi
exit 0
