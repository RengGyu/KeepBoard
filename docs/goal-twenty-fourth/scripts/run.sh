#!/bin/bash
# ROUND 24: reads photos with one Gemini model, one request at a time (docs/goal-twenty-fourth/PREREG.md).
# usage: KEEPBOARD_GEMINI_GAME_API_KEY_FILE=... docs/goal-twenty-fourth/scripts/run.sh <l25|l31|f38> "<purpose>" <photo>:<run> [<photo>:<run> ...]
# Stops everything (exit 9) on HTTP 429, 401 or 403 (quota or account). Stops this model (exit 8) on HTTP 400 (form rejected) or an empty answer
# (no rows), and on any failure while the model's pilot is running. Other failures are recorded and the loop goes on. Nothing is sent twice.
model="$1"; purpose="$2"; shift 2
here="$(cd "$(dirname "$0")" && pwd)"
for item in "$@"; do
  photo="${item%%:*}"; run="${item##*:}"; suffix=""; [ "$run" != 1 ] && suffix="--r$run"
  npx tsx "$here/read.mts" "$model" "$photo" "$run" "$purpose"; code=$?
  [ $code = 0 ] && continue
  dir="$HOME/KeepBoard-private/round24/reads/$photo--product-v24$model$suffix"
  status=$(python3 -c "import json,sys;print(json.load(open(sys.argv[1])).get('status',''))" "$dir/http.json" 2>/dev/null)
  case "$status" in 429|401|403) echo "STOP ALL: $model $photo run $run status $status"; exit 9;; esac
  case "$status" in 400|"") echo "STOP MODEL: $model $photo run $run status '${status:-none}'"; exit 8;; esac
  [ $code = 3 ] && { echo "STOP MODEL: $model $photo run $run empty answer"; exit 8; }
  [ "${PILOT:-0}" = 1 ] && { echo "STOP MODEL (pilot): $model $photo run $run failed, status $status"; exit 8; }
  echo "FAILED (status $status), not retried: $model $photo run $run"
done
