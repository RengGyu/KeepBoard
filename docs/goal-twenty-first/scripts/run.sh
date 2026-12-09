#!/bin/bash
# ROUND 21 COPY of docs/goal-twentieth/scripts/run.sh: calls the round 21 read.mts next to it. Stops at the first failure.
# Reads the given photos three times each in one variant, one request at a time, and stops at the first failure
# (a rejected request is never sent again; the other variants are run by their own call of this script).
# usage: KEEPBOARD_ANTHROPIC_API_KEY_FILE=... docs/goal-twentieth/scripts/run.sh <a|b|c|d> "<purpose>" <photo> [<photo>...]
variant="$1"; purpose="$2"; shift 2
here="$(cd "$(dirname "$0")" && pwd)"
for photo in "$@"; do
  for run in 1 2 3; do
    npx tsx "$here/read.mts" "$variant" "$photo" "$run" "$purpose" || { echo "STOPPED: variant $variant failed at $photo run $run; nothing more is sent for this variant"; exit 2; }
  done
done
