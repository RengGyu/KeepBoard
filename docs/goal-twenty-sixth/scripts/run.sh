#!/bin/bash
# ROUND 26 COPY (docs/goal-twenty-sixth/PREREG.md): a quota or account error (exit 9) also leaves round26/STOP, so nothing more is sent.
# ROUND 25: reads photos in one condition, one reading at a time (docs/goal-twenty-fifth/PREREG.md). Nothing is sent twice.
# usage: KEEPBOARD_GEMINI_GAME_API_KEY_FILE=... docs/goal-twenty-fifth/scripts/run.sh <condition> "<purpose>" <photo>:<run> [...]
# exit 9: quota or account error (429, 401, 403) - the caller stops. exit 8: the form was rejected (400) or the answer was outside the form or empty -
# this condition stops. exit 7: the request limit or the budget was reached. Other failures are recorded as failed answers and the loop goes on.
cond="$1"; purpose="$2"; shift 2
here="$(cd "$(dirname "$0")" && pwd)"
for item in "$@"; do
  [ -e "$HOME/KeepBoard-private/round26/STOP" ] && { echo "STOPPED: $(cat "$HOME/KeepBoard-private/round26/STOP")"; exit 9; }
  photo="${item%%:*}"; run="${item##*:}"
  out=$(npx tsx "$here/read.mts" "$cond" "$photo" "$run" "$purpose" 2>&1); code=$?; echo "$out" | tail -4
  [ $code = 0 ] && continue
  echo "$out" | grep -q "limit reached\|budget reached" && { echo "STOP BUDGET: $cond $photo run $run"; exit 7; }
  [ $code = 4 ] && { echo "STOP QUOTA/ACCOUNT: $cond $photo run $run"; echo "quota or account error at $cond $photo run $run" > "$HOME/KeepBoard-private/round26/STOP"; exit 9; }
  { [ $code = 5 ] || [ $code = 3 ]; } && { echo "STOP CONDITION: $cond $photo run $run"; exit 8; }
  echo "$out" | grep -q "already read" && { echo "SKIP (already read): $cond $photo run $run"; continue; }
  echo "FAILED, not retried: $cond $photo run $run"
done
