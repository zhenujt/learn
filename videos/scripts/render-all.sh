#!/bin/bash
# Renders a whole video in one go. For a person at a terminal: a nine-minute lesson takes about 30 minutes.
# Usage: scripts/render-all.sh PresentPerfect
set -euo pipefail
cd "$(dirname "$0")/.."
composition=$1
index=0
while true; do
  result=$(scripts/render-part.sh "$composition" "$index")
  echo "$result"
  case "$result" in done:*) break ;; esac
  index=$((index + 1))
done
node scripts/finish-video.mjs "$composition"
