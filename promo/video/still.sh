#!/bin/bash
# usage: ./still.sh frame...
cd "$(dirname "$0")"
for fr in "$@"; do npx remotion still src/index.ts Promo out/s$fr.png --frame=$fr --scale=0.5 --browser-executable=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell --log=error 2>&1 | grep -iv "memory\|docker\|cgroup\|meminfo" || true; done
