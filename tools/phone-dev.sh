#!/bin/sh
# Keep the local server running after the terminal closes, in this Mac login only.
set -eu
umask 077
repo=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
cd "$repo"
label=local.keepboard.phone-dev
trial="$HOME/KeepBoard-private/goal-fifth/phone"
logs="$HOME/Library/Logs/KeepBoard/phone"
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
name=$(scutil --get LocalHostName | tr '[:upper:]' '[:lower:]')
url="http://$name.local:$port/"
ready() { curl --noproxy '*' -fsS --max-time 2 "http://$address:$port/api/storage-mode" >/dev/null 2>&1; }
listens_on_all_addresses() {
  lsof -nP -i4TCP:"$port" -sTCP:LISTEN -Fn 2>/dev/null | grep -Fxq "n*:$port"
}

if launchctl list "$label" >/dev/null 2>&1; then
  if listens_on_all_addresses && ready; then echo "$url"; exit 0; fi
  launchctl remove "$label"
  i=0
  while lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1 && [ "$i" -lt 5 ]; do
    i=$((i + 1))
    sleep 1
  done
fi
if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "포트 $port 사용 중. 기존 서버의 실행 터미널에서 종료한 뒤 다시 실행하세요." >&2
  exit 1
fi
# Pass only credential-file paths, never contents. Claude (Anthropic) is the default reader; OpenAI stays optional.
claude_key_file=${KEEPBOARD_ANTHROPIC_API_KEY_FILE:-$HOME/KeepBoard-secrets/anthropic.key}
key_file=${KEEPBOARD_OPENAI_API_KEY_FILE:-}
if [ -z "$key_file" ] && [ -f "$HOME/KeepBoard-private/goal-mode-20261118/p0/loader-pointer" ]; then
  IFS= read -r key_file < "$HOME/KeepBoard-private/goal-mode-20261118/p0/loader-pointer" || true
fi
[ -f "$claude_key_file" ] || claude_key_file=
[ -n "$key_file" ] && [ -f "$key_file" ] || key_file=
[ -n "$claude_key_file$key_file" ] || { echo '판독 키 파일 경로를 확인하세요 (KEEPBOARD_ANTHROPIC_API_KEY_FILE).' >&2; exit 1; }
mkdir -p "$trial/boards" "$logs"
# A network restart must serve the same browser bundle as before.
if [ ! -f dist/index.html ]; then
  npm run build > "$logs/build.log" 2>&1 || { echo "빌드 기록: $logs/build.log" >&2; exit 1; }
fi
# launchd does not inherit the invoking shell's cwd. Pass only the required launch settings.
launchctl submit -l "$label" -o "$logs/server.log" -e "$logs/server-error.log" -- \
  /bin/sh -c 'cd "$1" && export KEEPBOARD_DATA_DIR="$2" PORT="$4" && { [ -z "$3" ] || export KEEPBOARD_OPENAI_API_KEY_FILE="$3"; } && { [ -z "$6" ] || export KEEPBOARD_ANTHROPIC_API_KEY_FILE="$6"; } && exec "$5" --import tsx server/phoneDev.ts --host 0.0.0.0' \
  keepboard-phone "$repo" "$trial/boards" "$key_file" "$port" "$(command -v node)" "$claude_key_file"
i=0
until ready; do
  i=$((i + 1))
  if [ "$i" -ge 45 ]; then
    launchctl remove "$label" >/dev/null 2>&1 || true
    echo "시작 기록: $logs/server-error.log" >&2; exit 1
  fi
  sleep 1
done
echo "$url"
