#!/bin/bash

# Authenticated request against an Analytics API v2 read route: GET, or POST for the read routes with a JSON body.
#
#   bash scripts/query.sh <path> [--body '<json>' | --body @file.json] [key=value ...]
#
# Examples:
#   bash scripts/query.sh /v2/h5live/playtime/timeseries \
#       from=2026-07-01T00:00:00 to=2026-07-02T00:00:00 interval=hour
#
#   # repeat a key for array (OR) filters:
#   bash scripts/query.sh /v2/h5live/bufferingratio/timeseries \
#       from=... to=... interval=hour streams=abcde-12345 streams=abcde-67890
#
#   # CSV instead of JSON — far more compact for long timeseries:
#   bash scripts/query.sh /v2/usage/bytes/timeseries from=... to=... interval=day format=csv
#
#   # a POST read route: filters in the JSON body, time range in the query
#   bash scripts/query.sh /v2/playback/search --body '{"userId":"203.0.113.7"}' from=... to=...
#
# A customer account is scoped to its own organisation; every query then
# returns that organisation's data only.
#
# Read-only: GET, and POST only for the read routes in POST_READ_ROUTES below. No write route passes.
# The alert receiver write routes are blocked: a wrong change can stop alert delivery.
#
# ANALYTICS_EXTRA_HEADER: optional — one additional HTTP header ("Name: value")
# sent with the request. Rarely needed directly; a wrapper script can use it to
# add a header without duplicating the request handling here. Whenever it is
# set, the header is echoed to stderr: no request should carry a header the
# caller cannot see in the output.
#
# Exit codes: 0 data, 3 no data (API status 2000), 1 error.

set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/env.sh"

if [ $# -lt 1 ]; then
  echo "usage: query.sh <path> [--body '<json>' | --body @file.json] [key=value ...]" >&2
  echo "       see references/v2/catalog.md for the routes" >&2
  exit 1
fi

RAW_PATH="$1"; shift
BODY_ARG=""
PARAMS=()
while [ $# -gt 0 ]; do
  case "$1" in
    --body)   BODY_ARG="${2-}"; shift 2 || { echo "error: --body needs a value" >&2; exit 1; } ;;
    --body=*) BODY_ARG="${1#--body=}"; shift ;;
    *)        PARAMS+=("$1"); shift ;;
  esac
done
set -- "${PARAMS[@]+"${PARAMS[@]}"}"
# Git Bash (MSYS) rewrites an argument starting with '/' into a Windows path:
# '/v2/usage/bytes/timeseries' arrives as 'C:/Program Files/Git/v2/usage/...'.
# Any route always begins at '/v2/', so cut back to there.
case "${RAW_PATH}" in
  /v2/*) ;;
  */v2/*) RAW_PATH="/v2/${RAW_PATH#*/v2/}" ;;
  /*) ;;
  *) RAW_PATH="/${RAW_PATH}" ;;
esac

# Refuse anything that is not a v2 read route or the documented auth route.
case "${RAW_PATH}" in
  /v2/*) ;;
  *) echo "error: only /v2/... routes are allowed here (got '${RAW_PATH}')" >&2; exit 1 ;;
esac

# The API matches paths without case and with a trailing slash, so the checks below do the same.
CHECK_PATH="$(printf '%s' "${RAW_PATH%/}" | tr '[:upper:]' '[:lower:]')"

# Block the routes that create or show a credential: playback token, its JWT, dashboard login link.
case "${CHECK_PATH}" in
  /v2/playback/token|/v2/playback/token/details/*|/v2/redirect/troubleshooting)
    echo "error: '${RAW_PATH}' creates or shows a token or a login link." >&2
    echo "       This skill does not create or show credentials." >&2
    exit 1 ;;
esac

# Let the two receiver read routes through; block every other alert configuration path.
case "${CHECK_PATH}" in
  /v2/alerting/config/email|/v2/alerting/config/webhook) ;;
  /v2/alerting/config/*)
    echo "error: '${RAW_PATH}' is an alert-notification write route." >&2
    echo "       This skill is read-only and ships no wrapper for it. Use the" >&2
    echo "       Analytics dashboard if you really need to change receivers." >&2
    exit 1 ;;
esac

# The read routes that take their filters as a JSON body. Every other route is sent as GET.
POST_READ_ROUTES=(
  /v2/usage/ip/details
  /v2/usage/token/playback/details
  /v2/usage/user/details
  /v2/playback/search
  /v2/alerting/ingest/custom
  /v2/stream/search
)
# The list check of revoked playback tokens stays closed, also as a POST read route.
if [ "${CHECK_PATH}" = "/v2/playback/token/revoked/check" ]; then
  echo "error: '${RAW_PATH}' (checkPlaybackTokenListRevoked) is not available in this skill." >&2
  exit 1
fi
METHOD="GET"
for r in "${POST_READ_ROUTES[@]}"; do
  [ "${CHECK_PATH}" = "${r}" ] && METHOD="POST"
done
if [ "${METHOD}" = "GET" ] && [ -n "${BODY_ARG}" ]; then
  echo "error: '${RAW_PATH}' takes no --body here: only the POST read routes do." >&2
  exit 1
fi

QUERY="$("${PY}" - "$@" <<'PY'
import sys, urllib.parse
pairs = []
for arg in sys.argv[1:]:
    if '=' not in arg:
        sys.stderr.write("error: parameter '%s' is not key=value\n" % arg)
        sys.exit(2)
    k, v = arg.split('=', 1)
    pairs.append((k, v))
print(urllib.parse.urlencode(pairs))
PY
)"

TOKEN="$(bash "${SCRIPT_DIR}/get_token.sh")"

EXTRA_HEADER_ARGS=()
if [ -n "${ANALYTICS_EXTRA_HEADER:-}" ]; then
  EXTRA_HEADER_ARGS+=(-H "${ANALYTICS_EXTRA_HEADER}")
  # Say so. A header pinned in .env would otherwise apply to every request
  # here without ever appearing in the output.
  echo "extra header : ${ANALYTICS_EXTRA_HEADER}" >&2
fi

URL="${ANALYTICS_BASE}${RAW_PATH}"
[ -n "${QUERY}" ] && URL="${URL}?${QUERY}"

# Explicit template: a bare mktemp on macOS ignores $TMPDIR and writes to
# /var/folders/..., which sandboxed runners (e.g. Claude Code) refuse.
BODY_FILE="$(mktemp "${TMPDIR:-/tmp}/nsc-query.XXXXXX")"
REQ_FILE="$(mktemp "${TMPDIR:-/tmp}/nsc-request.XXXXXX")"
trap 'rm -f "${BODY_FILE}" "${REQ_FILE}"' EXIT

POST_ARGS=()
if [ "${METHOD}" = "POST" ]; then
  # The body must be one JSON object; without --body the route gets {}.
  EMPTY_BODY='{}'
  "${PY}" - "${BODY_ARG:-${EMPTY_BODY}}" "${REQ_FILE}" <<'PY' || exit 1
import json, sys
arg, out = sys.argv[1], sys.argv[2]
try:
    text = open(arg[1:], encoding="utf-8").read() if arg.startswith("@") else arg
    body = json.loads(text)
except (OSError, ValueError) as e:
    sys.exit("error: --body is not valid JSON or the file cannot be read: %s" % e)
if not isinstance(body, dict):
    sys.exit("error: --body must be one JSON object, for example '{\"userId\": \"203.0.113.7\"}'")
json.dump(body, open(out, "w", encoding="utf-8"))
PY
  POST_ARGS=(-X POST -H "Content-Type: application/json" --data-binary "@${REQ_FILE}")
fi

set +e
HTTP="$(curl -sS --max-time 60 -A "${ANALYTICS_USER_AGENT}" -o "${BODY_FILE}" -w '%{http_code}' "${POST_ARGS[@]+"${POST_ARGS[@]}"}" \
  -H "x-access-token: ${TOKEN}" "${EXTRA_HEADER_ARGS[@]+"${EXTRA_HEADER_ARGS[@]}"}" "${URL}")"
set -e
# curl already emits 000 on a transport failure; guard against an empty value
HTTP="${HTTP:-000}"

case "${HTTP}" in
  200) ;;
  401|403)
    # The body carries the numeric errorCode (105002 = E5002), not the text "E5002".
    # E5002 is a plan limit and E1009 a refused extra header, not credential problems.
    if grep -q '"errorCode": *101009' "${BODY_FILE}" 2>/dev/null; then
      echo "error: HTTP ${HTTP} (E1009) — the API refused the extra header." >&2
      echo "       Remove ANALYTICS_EXTRA_HEADER and send the request again." >&2
    elif grep -q '"errorCode": *105002' "${BODY_FILE}" 2>/dev/null; then
      echo "error: HTTP ${HTTP} (E5002) — the access level of this account is" >&2
      echo "       too low for this route; the route's card names the level it" >&2
      echo "       needs. The token is valid; refreshing it will not help." >&2
    else
      echo "error: HTTP ${HTTP} — token rejected. Retry once with a fresh token:" >&2
      echo "       bash scripts/get_token.sh --refresh" >&2
    fi
    exit 1 ;;
  000)
    echo "error: no response from ${ANALYTICS_BASE} (network/DNS/timeout)" >&2
    exit 1 ;;
  *)
    echo "error: HTTP ${HTTP} from ${ANALYTICS_BASE}" >&2
    head -c 500 "${BODY_FILE}" >&2; echo >&2
    exit 1 ;;
esac

# CSV responses have no status envelope — pass them straight through.
case " $* " in
  *" format=csv "*) cat "${BODY_FILE}"; exit 0 ;;
esac

# JSON: the HTTP status says nothing about whether data was found. The body
# carries the real outcome: 1000 OK, 2000 NO DATA.
STATUS="$("${PY}" -c "
import sys, json
try:
    d = json.load(open(sys.argv[1]))
except Exception:
    sys.exit(0)
if isinstance(d, dict):
    for k in ('status', 'statusCode', 'code'):
        if isinstance(d.get(k), int):
            print(d[k]); break
" "${BODY_FILE}" 2>/dev/null || true)"

cat "${BODY_FILE}"

case "${STATUS}" in
  2000) echo "note: API status 2000 — request succeeded but no data matched the filters." >&2; exit 3 ;;
esac

exit 0
