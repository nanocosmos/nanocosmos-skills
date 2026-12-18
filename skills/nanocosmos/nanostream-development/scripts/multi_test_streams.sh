#!/bin/bash

# Run several live test streams at once: create the streams in bintu (or take
# existing ones), send one ffmpeg test stream into each, wait until bintu
# reports them live, then open the multiplayer page with all of them.
#
# Usage: multi_test_streams.sh [options] [COUNT | stream name ...]
#
#   -c COUNT   number of streams to create (default 5; a bare number as the
#              only argument does the same); ignored when stream
#              names are given
#   -i INPUT   what to send (default testsrc): a preset of send_test_stream.sh
#              (testsrc, cnn, tagesschau, ...), a local file or a URL
#   -S SIZE    video size (default 320x240)
#   -r FPS     frame rate (default 25; GOP is fixed at 2 seconds)
#   -b RATE    video bitrate (default 300k)
#   -T TAG     stream tag for created streams (repeatable; default multi-test)
#   -H HOST    ingest host for given stream names: stream (default, passthrough)
#              or vtrans (transcoding / ABR)
#   -U BASE    RTMP ingest base URL, e.g. rtmp://host/live (overrides -H and the
#              ingest URL of created streams)
#   -t SECS    stop all streams after SECS seconds (default: run until Ctrl-C)
#   -w SECS    how long to wait for all streams to be live (default 60)
#   -O         don't open the multiplayer in the browser, only print its URL
#   -n         dry run: print the requests and ffmpeg commands, send nothing
#   -h         show this help
#
# Creating streams needs an access token (NANO_API_TOKEN, preferred) or your
# organisation's API key (BINTU_API_KEY), found like scripts/create_stream.sh does.
# Existing stream names need no credential.
#
# Examples:
#   multi_test_streams.sh                        # 5 new streams, 320x240
#   multi_test_streams.sh 3                      # 3 new streams
#   multi_test_streams.sh -c 3 -t 600            # 3 streams for 10 minutes
#   multi_test_streams.sh -i cnn XXXXX-AAAAA XXXXX-BBBBB
#
# ffmpeg logs go to a temporary folder (printed at start). Ctrl-C stops all
# streams.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
API_URL="${BINTU_API_URL:-https://bintu.nanostream.cloud}"
MULTIPLAYER="https://web.pages.gitlab.nanocosmos.cloud/multiplayer/multiplayer.html"
MP_ENV="${MULTIPLAYER_ENV:-prod}"

usage() { awk 'NR > 2 && !/^#/ { exit } NR > 2 { sub(/^# ?/, ""); print }' "$0"; }

COUNT=5
INPUT=testsrc
SIZE=320x240
FPS=25
BITRATE=300k
TAGS=()
HOST=stream
BASE=""
DURATION=""
WAIT=60
OPEN=1
DRY=0

while getopts "c:i:S:r:b:T:H:U:t:w:Onh" opt; do
  case $opt in
    c) COUNT=$OPTARG ;;
    i) INPUT=$OPTARG ;;
    S) SIZE=$OPTARG ;;
    r) FPS=$OPTARG ;;
    b) BITRATE=$OPTARG ;;
    T) TAGS+=("$OPTARG") ;;
    H) HOST=$OPTARG ;;
    U) BASE=${OPTARG%/} ;;
    t) DURATION=$OPTARG ;;
    w) WAIT=$OPTARG ;;
    O) OPEN=0 ;;
    n) DRY=1 ;;
    h) usage; exit 0 ;;
    *) usage >&2; exit 1 ;;
  esac
done
shift $((OPTIND - 1))
# A bare number is the count: multi_test_streams.sh 5
if [ $# = 1 ] && [[ "$1" =~ ^[0-9]+$ ]]; then COUNT=$1; shift; fi
[ ${#TAGS[@]} = 0 ] && TAGS=(multi-test)

case $HOST in
  stream) DEFAULT_BASE="rtmp://bintu-stream.nanocosmos.de/live" ;;
  vtrans) DEFAULT_BASE="rtmp://bintu-vtrans.nanocosmos.de/live" ;;
  *) echo "error: unknown host '$HOST' (use stream or vtrans, or -U BASE)" >&2; exit 1 ;;
esac

command -v python3 >/dev/null || { echo "error: python3 not found in PATH" >&2; exit 1; }

# ---- streams: ingest URL + playout name per stream ----------------------------
INGEST=()    # full RTMP ingest URL per stream
PLAYOUT=()   # playback name per stream

TAG_ARGS=()
for t in "${TAGS[@]}"; do TAG_ARGS+=(-T "$t"); done

if [ $# -gt 0 ]; then
  for name in "$@"; do
    INGEST+=("${BASE:-$DEFAULT_BASE}/$name")
    PLAYOUT+=("$name")
  done
elif [ "$DRY" = 1 ]; then
  echo "POST $API_URL/stream  (x$COUNT)"
  python3 -c 'import json, sys; print(json.dumps({"tags": sys.argv[1:]}))' "${TAGS[@]}"
  for i in $(seq 1 "$COUNT"); do
    INGEST+=("${BASE:-$DEFAULT_BASE}/XXXXX-NEW0$i")
    PLAYOUT+=("XXXXX-NEW0$i")
  done
else
  for i in $(seq 1 "$COUNT"); do
    JSON="$("$SCRIPT_DIR/create_stream.sh" -j "${TAG_ARGS[@]}")" || exit 1
    LINE="$(printf '%s' "$JSON" | python3 -c '
import json, sys
d = json.load(sys.stdin)
d = d.get("data", d)
r = (d.get("ingest") or {}).get("rtmp") or {}
p = ((d.get("playout") or {}).get("rtmp") or [{}])[0].get("streamname") or r.get("streamname")
print(r.get("url", ""), r.get("streamname", ""), p)')" || exit 1
    read -r URL NAME PNAME <<< "$LINE"
    INGEST+=("${BASE:-${URL%/}}/$NAME")
    PLAYOUT+=("$PNAME")
    echo "created stream $i/$COUNT: $NAME" >&2
  done
fi

# Loop file/URL inputs so every stream keeps running; the test pattern is endless.
SEND_ARGS=(-i "$INPUT" -S "$SIZE" -r "$FPS" -b "$BITRATE")
[ "$INPUT" != testsrc ] && SEND_ARGS+=(-l)
[ -n "$DURATION" ] && SEND_ARGS+=(-t "$DURATION")

NAMES="$(IFS=,; echo "${PLAYOUT[*]}")"
MP_URL="$MULTIPLAYER?streams=$NAMES&env=$MP_ENV"

if [ "$DRY" = 1 ]; then
  for i in "${!INGEST[@]}"; do
    "$SCRIPT_DIR/send_test_stream.sh" -n "${SEND_ARGS[@]}" -u "${INGEST[$i]}"
  done
  echo "multiplayer: $MP_URL"
  exit 0
fi

command -v ffmpeg >/dev/null || { echo "error: ffmpeg not found in PATH" >&2; exit 1; }

# ---- start one ffmpeg per stream ----------------------------------------------
LOGDIR="$(mktemp -d "${TMPDIR:-/tmp}/nanostream-multi.XXXXXX")"
PIDS=()
cleanup() {
  trap - INT TERM EXIT
  [ ${#PIDS[@]} -gt 0 ] && kill "${PIDS[@]}" 2>/dev/null
  wait 2>/dev/null
  echo "stopped ${#PIDS[@]} streams (logs: $LOGDIR)" >&2
}
trap cleanup EXIT
trap 'exit 130' INT TERM

for i in "${!INGEST[@]}"; do
  "$SCRIPT_DIR/send_test_stream.sh" "${SEND_ARGS[@]}" -u "${INGEST[$i]}" \
    </dev/null >"$LOGDIR/${PLAYOUT[$i]}.log" 2>&1 &
  PIDS+=($!)
done
echo "sending ${#PIDS[@]} streams ($INPUT, $SIZE, $FPS fps, $BITRATE); logs in $LOGDIR" >&2

# ---- wait until bintu reports every stream live --------------------------------
# Keyless state read, one request at a time, 10 s per request, every 4 s.
state() {
  curl -s -m 10 "$API_URL/stream/$1?profile=player" 2>/dev/null |
    python3 -c 'import json, sys
try: print(json.load(sys.stdin).get("state", "?"))
except Exception: print("?")'
}
START=$SECONDS
while :; do
  LIVE=0; LINE=""
  for i in "${!PLAYOUT[@]}"; do
    if ! kill -0 "${PIDS[$i]}" 2>/dev/null; then
      echo "error: ffmpeg for ${PLAYOUT[$i]} exited:" >&2
      tail -5 "$LOGDIR/${PLAYOUT[$i]}.log" >&2
      exit 1
    fi
    S="$(state "${PLAYOUT[$i]}")"
    [ "$S" = live ] && LIVE=$((LIVE + 1))
    LINE="$LINE ${PLAYOUT[$i]}=$S"
  done
  echo "live $LIVE/${#PLAYOUT[@]}:$LINE" >&2
  [ "$LIVE" = "${#PLAYOUT[@]}" ] && break
  if [ $((SECONDS - START)) -ge "$WAIT" ]; then
    echo "warning: not all streams are live after ${WAIT}s; opening the multiplayer anyway" >&2
    break
  fi
  sleep 4
done

echo "multiplayer: $MP_URL"
if [ "$OPEN" = 1 ]; then
  if command -v open >/dev/null; then open "$MP_URL"
  elif command -v xdg-open >/dev/null; then xdg-open "$MP_URL" >/dev/null 2>&1
  fi
fi

echo "streams running; Ctrl-C to stop" >&2
wait
