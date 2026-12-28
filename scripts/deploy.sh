#!/usr/bin/env bash
# dist/ の s-neo.js と s-neo.css を配置サーバーに送る。
# 使い方: scripts/deploy.sh [--dry-run]
# 接続先は scripts/deploy.env に書く（見本: scripts/deploy.env.example）
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

options=()
case "${1-}" in
  "") ;;
  --dry-run) options+=(--dry-run) ;;
  *) echo "使い方: scripts/deploy.sh [--dry-run]" >&2; exit 2 ;;
esac

if [[ ! -f scripts/deploy.env ]]; then
  echo "scripts/deploy.env がありません。scripts/deploy.env.example を写して作ってください。" >&2
  exit 1
fi
source scripts/deploy.env
: "${DEPLOY_HOST:?}" "${DEPLOY_PORT:?}" "${DEPLOY_DIR:?}" "${DEPLOY_KEY:?}"

files=(dist/s-neo.js dist/s-neo.css)
for file in "${files[@]}"; do
  if [[ ! -s $file ]]; then
    echo "$file がありません。先に pnpm build を実行してください。" >&2
    exit 1
  fi
done

rsync --checksum --itemize-changes "${options[@]}" \
  -e "ssh -i '$DEPLOY_KEY' -p $DEPLOY_PORT -o IdentitiesOnly=yes" \
  "${files[@]}" "$DEPLOY_HOST:$DEPLOY_DIR/"
