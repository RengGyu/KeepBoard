#!/bin/bash
# ROUND 23: reads the given photos three times each with Haiku 5.5, one request at a time (docs/goal-twenty-third/PREREG.md).
# A failed reading is never sent again. It stops at once on HTTP 400, 401, 402 or 403 (form rejected or account error);
# any other failure is recorded as a failed answer and the loop goes on.
# usage: KEEPBOARD_ANTHROPIC_API_KEY_FILE=... docs/goal-twenty-third/scripts/run.sh "<purpose>" <photo> [<photo>...]
purpose="$1"; shift
here="$(cd "$(dirname "$0")" && pwd)"
for photo in "$@"; do
  for run in 1 2 3; do
    suffix=""; [ "$run" != 1 ] && suffix="--r$run"
    npx tsx "$here/read.mts" h "$photo" "$run" "$purpose" && continue
    http="$HOME/KeepBoard-private/round23/reads/$photo--product-v23h$suffix/http.json"
    status=$(python3 -c "import json,sys;print(json.load(open(sys.argv[1])).get('status',''))" "$http" 2>/dev/null)
    case "$status" in 400|401|402|403|"") echo "STOPPED: $photo run $run failed with status '${status:-none}'; nothing more is sent"; exit 2;; esac
    echo "FAILED (status $status), not retried: $photo run $run"
  done
done
