#!/bin/bash

# Create a new live stream in your nanoStream organisation (bintu API).
#
# Usage: create_stream.sh [options]
#
#   -T TAG       add a stream tag (repeatable), e.g. -T webcaster -T test
#   -p PROFILE   add a transcoding profile for ABR (repeatable), e.g.
#                -p vtrans2-852x480x800x25 -p vtrans2-640x360x400x25
#                Without -p you get a single passthrough stream.
#                List your organisation's profiles with the nanostream-diagnostics
#                skill's scripts/get_transcode_profiles.sh.
#   -P IDS       live processing, comma-separated, e.g. -P replay,rec (HLS replay +
#                MP4 recording, no duration limit). Only the ids in your organisation's
#                allowedOpcodes (GET /organisation) are accepted.
#   -j           print the full JSON response instead of the summary
#   -n           dry run: print the request, don't send it
#   -h           show this help
#
# Credential: an expiring access token (NANO_API_TOKEN, preferred) or your
# organisation's API key (BINTU_API_KEY, Dashboard -> Organisation). Taken from the
# environment, else from the first .env found among: <skills repo root>/.env,
# <script dir>/.env, <script dir>/../.env, ~/.config/nanocosmos/.env, $PWD/.env.
# NANOCOSMOS_ENV_FILE=<path> makes that file the only one read.
#
# Host: BINTU_API_URL (environment or the same .env) for an account on another
# API host (white-label domain, dedicated setup); default
# https://bintu.nanostream.cloud. A non-default host is named on stderr.
#
# API reference: https://docs.nanocosmos.net/docs/cloud/bintu_api
#                https://api.nanostream.cloud/docs/bintu/#operation/Create%20Stream

TAGS=()
PROFILES=()
PROCESSING=""
RAW=0
DRY=0

usage() { sed -n '3,29p' "$0" | sed 's/^# \{0,1\}//'; }

while getopts "T:p:P:jnh" opt; do
  case "$opt" in
    T) TAGS+=("$OPTARG") ;;
    p) PROFILES+=("$OPTARG") ;;
    P) PROCESSING="$OPTARG" ;;
    j) RAW=1 ;;
    n) DRY=1 ;;
    h) usage; exit 0 ;;
    *) usage; exit 1 ;;
  esac
done

# ---- credential --------------------------------------------------------------
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if { [ -z "${BINTU_API_KEY}" ] && [ -z "${NANO_API_TOKEN}" ]; } || [ -z "${BINTU_API_URL}" ]; then
  HAVE_CRED="${BINTU_API_KEY}${NANO_API_TOKEN}"
  if [ -n "${NANOCOSMOS_ENV_FILE}" ]; then
    CANDIDATES=("${NANOCOSMOS_ENV_FILE}")
  else
    CANDIDATES=("${SCRIPT_DIR}/../../.env" "${SCRIPT_DIR}/.env" "${SCRIPT_DIR}/../.env"
                "${XDG_CONFIG_HOME:-${HOME}/.config}/nanocosmos/.env" "${PWD}/.env")
  fi
  for f in "${CANDIDATES[@]}"; do
    if [ -f "$f" ]; then
      # values already set in the environment win over the file
      if [ -z "${HAVE_CRED}" ]; then
        BINTU_API_KEY="$(sed -n 's/^BINTU_API_KEY=//p' "$f" | tail -1 | tr -d '"'"'"'\r')"
        NANO_API_TOKEN="$(sed -n 's/^NANO_API_TOKEN=//p' "$f" | tail -1 | tr -d '"'"'"'\r')"
      fi
      [ -z "${BINTU_API_URL}" ] && BINTU_API_URL="$(sed -n 's/^BINTU_API_URL=//p' "$f" | tail -1 | tr -d '"'"'"'\r')"
      break
    fi
  done
fi
API_URL="${BINTU_API_URL:-https://bintu.nanostream.cloud}"
API_URL="${API_URL%/}"
[ "${API_URL}" != "https://bintu.nanostream.cloud" ] && echo "note: not the default host: BINTU_API_URL=${API_URL}" >&2
# Prefer the expiring access token over the never-expiring API key.
if [ -n "${NANO_API_TOKEN}" ]; then
  AUTH_HEADER="x-bintu-token: ${NANO_API_TOKEN}"
elif [ -n "${BINTU_API_KEY}" ]; then
  AUTH_HEADER="x-bintu-apikey: ${BINTU_API_KEY}"
else
  echo "error: neither BINTU_API_KEY nor NANO_API_TOKEN set or found in any .env" >&2
  echo "hint: put BINTU_API_KEY=<your organisation API key> into ~/.config/nanocosmos/.env" >&2
  exit 1
fi

# ---- request body -------------------------------------------------------------
BODY="$(PROCESSING="$PROCESSING" python3 - "${#TAGS[@]}" "${TAGS[@]}" "${PROFILES[@]}" <<'EOF'
import json, os, sys
n = int(sys.argv[1]); tags = sys.argv[2:2 + n]; profiles = sys.argv[2 + n:]
processing = [p.strip() for p in os.environ.get("PROCESSING", "").split(",") if p.strip()]
body = {}
if tags: body["tags"] = tags
if profiles: body["transcodes"] = [{"profile": p} for p in profiles]
if processing: body["processing"] = [{"id": p, "duration": None} for p in processing]
print(json.dumps(body))
EOF
)"

if [ "$DRY" = 1 ]; then
  echo "POST ${API_URL}/stream"
  echo "${AUTH_HEADER%%:*}: <hidden>"
  echo "$BODY"
  exit 0
fi

RESPONSE="$(curl --silent --show-error --location -w '\n%{http_code}' "${API_URL}/stream" \
  --header 'content-type: application/json' \
  --header 'accept: application/json' \
  --header "${AUTH_HEADER}" \
  --data-raw "$BODY")" || exit 1
STATUS="${RESPONSE##*$'\n'}"
RESPONSE="${RESPONSE%$'\n'*}"

if [ "${STATUS:0:1}" != "2" ]; then
  echo "error: bintu answered HTTP ${STATUS}" >&2
  echo "$RESPONSE" >&2
  exit 1
fi

if [ "$RAW" = 1 ]; then
  echo "$RESPONSE"
  exit 0
fi

# ---- summary ------------------------------------------------------------------
printf '%s' "$RESPONSE" | python3 -c '
import json, sys
d = json.load(sys.stdin)
d = d.get("data", d) if isinstance(d, dict) else d
rtmp = (d.get("ingest") or {}).get("rtmp") or {}
playout = [p.get("streamname") for p in (d.get("playout") or {}).get("rtmp") or []]
print("stream id:     ", d.get("id"))
print("state:         ", d.get("state"))
print("ingest name:   ", rtmp.get("streamname"))
print("ingest url:    ", rtmp.get("url"))
print("ingest (full): ", (rtmp.get("url") or "") + "/" + (rtmp.get("streamname") or ""))
print("playout names: ", ", ".join(filter(None, playout)) or "-")
if d.get("tags"): print("tags:          ", ", ".join(d["tags"]))
print()
print("Play with: https://demo.nanocosmos.de/nanoplayer/release/nanoplayer.html?group.id=" + (playout[0] if playout else str(rtmp.get("streamname"))))
'
