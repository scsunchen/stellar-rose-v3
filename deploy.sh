#!/usr/bin/env bash
# 星河玫瑰 V3 · 构建 + 发布
#   GH_TOKEN=xxx ./deploy.sh
# 作用：构建 dist/，把产物强制推到 gh-pages 分支（Pages 的源是 gh-pages /）。
set -euo pipefail
cd "$(dirname "$0")"

: "${GH_TOKEN:?需要 GH_TOKEN 环境变量（GitHub personal access token，repo 权限）}"
REPO="${REPO:-scsunchen/stellar-rose-v3}"

node build.mjs

cd dist
git init -q
git add -A
git -c user.name="stellar-rose" -c user.email="build@local" \
  commit -q -m "build: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
git push -q --force "https://x-access-token:${GH_TOKEN}@github.com/${REPO}.git" HEAD:gh-pages
echo "已发布到 gh-pages：https://github.com/${REPO}/tree/gh-pages"
