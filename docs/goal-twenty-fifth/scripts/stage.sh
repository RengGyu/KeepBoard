#!/bin/bash
# ROUND 25: runs the pilot conditions of one model one after another (docs/goal-twenty-fifth/PREREG.md).
# usage: KEEPBOARD_GEMINI_GAME_API_KEY_FILE=... docs/goal-twenty-fifth/scripts/stage.sh "<purpose>" <condition> [<condition>...]
# A quota or account error stops its condition; a second one in the next condition stops this loop and leaves round25/STOP for the others.
# The request limit or the budget stops everything.
purpose="$1"; shift
here="$(cd "$(dirname "$0")" && pwd)"; stop="$HOME/KeepBoard-private/round25/STOP"; quota=0
items=(); for p in twilight-imperium-4-3704115 agricola-9104426-large; do for r in 1 2 3; do items+=("$p:$r"); done; done
for cond in "$@"; do
  [ -e "$stop" ] && { echo "STOPPED before $cond: $(cat "$stop")"; exit 9; }
  "$here/run.sh" "$cond" "$purpose" "${items[@]}"; code=$?
  if [ $code = 9 ]; then quota=$((quota+1)); [ $quota -ge 2 ] && { echo "quota or account error twice in a row at $cond" > "$stop"; exit 9; }; else quota=0; fi
  [ $code = 7 ] && { echo "limit or budget reached at $cond" > "$stop"; exit 7; }
done
