#!/bin/sh
# Keep the local server running after the terminal closes, in this Mac login only.
set -eu
umask 077
repo=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
cd "$repo"
label=local.keepboard.phone-dev
trial="$HOME/KeepBoard-private/goal-fifth/phone"
port=4317
action=${1:-start}

case "$action" in
  stop)
    if launchctl list "$label" >/dev/null 2>&1; then launchctl remove "$label"; fi
    exit 0
    ;;
  start) ;;
  *) echo "Usage: $0 start|stop" >&2; exit 2 ;;
esac

device=$(networksetup -listallhardwareports | awk '/^Hardware Port: Wi-Fi$/ {getline; print $2; exit}')
address=$(ipconfig getifaddr "$device") || { echo 'Mac의 Wi-Fi 연결을 확인하세요.' >&2; exit 1; }
name=$(scutil --get LocalHostName)
url="http://$name.local:$port/"
ready() { curl --noproxy '*' -fsS --max-time 2 "http://$address:$port/api/storage-mode" >/dev/null 2>&1; }

if launchctl list "$label" >/dev/null 2>&1; then
  if ready; then echo "$url"; exit 0; fi
  launchctl remove "$label"
fi
if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "포트 $port 사용 중. 기존 서버의 실행 터미널에서 종료한 뒤 다시 실행하세요." >&2
  exit 1
fi
# Reuse only the Mac app's configured credential-file reference.
key_file=${KEEPBOARD_OPENAI_API_KEY_FILE:-}
if [ -z "$key_file" ]; then
  IFS= read -r key_file < "$HOME/KeepBoard-private/goal-mode-20261118/p0/loader-pointer" || [ -n "$key_file" ]
fi
[ -f "$key_file" ] || { echo 'Mac 앱의 판독 설정 경로를 확인하세요.' >&2; exit 1; }
mkdir -p "$trial/boards"
npm run build > "$trial/build.log" 2>&1 || { echo "빌드 기록: $trial/build.log" >&2; exit 1; }
# launchd does not inherit the invoking shell's cwd. Pass only the required launch settings.
launchctl submit -l "$label" -o "$trial/server.log" -e "$trial/server-error.log" -- \
  /bin/sh -c 'cd "$1" && export KEEPBOARD_DATA_DIR="$2" KEEPBOARD_OPENAI_API_KEY_FILE="$3" PORT="$4" && exec "$5" --import tsx server/phoneDev.ts --host "$6"' \
  keepboard-phone "$repo" "$trial/boards" "$key_file" "$port" "$(command -v node)" "$address"
i=0
until ready; do
  i=$((i + 1))
  if [ "$i" -ge 45 ]; then
    launchctl remove "$label" >/dev/null 2>&1 || true
    echo "시작 기록: $trial/server-error.log" >&2; exit 1
  fi
  sleep 1
done
echo "$url"
