#!/bin/bash
# Renders one silent part of a composition. Each part is 1,200 frames, about two minutes.
# Usage: scripts/render-part.sh PresentPerfect 0
# Prints "done" when the index is past the end, so callers can loop until then.
set -euo pipefail
cd "$(dirname "$0")/.."
composition=$1
index=$2
size=1200
total=$(node scripts/timeline.mjs "$composition" total)
start=$((index * size))
if [ "$start" -ge "$total" ]; then echo "done: $composition has $(((total + size - 1) / size)) parts"; exit 0; fi
end=$((start + size - 1))
[ "$end" -lt "$total" ] || end=$((total - 1))
mkdir -p out/parts
output=$(printf 'out/parts/%s-%02d.mp4' "$composition" "$index")
# Set REMOTION_BROWSER to another Chrome or Chromium binary if the installed Chrome hangs at startup.
browser=${REMOTION_BROWSER:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}
# perl's alarm replaces itself with node, so the timeout stops the renderer itself, not just a wrapper.
perl -e 'alarm 170; exec @ARGV' node node_modules/@remotion/cli/remotion-cli.js render src/index.ts "$composition" "$output" \
  --frames="$start-$end" --muted --concurrency=10 \
  --browser-executable="$browser" --chrome-mode=chrome-for-testing --log=error
echo "part $index: frames $start-$end of $total -> $output"
