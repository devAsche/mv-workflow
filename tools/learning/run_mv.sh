#!/bin/bash
# Measure one reference MV: cuts, camera, colour (deep.py), then beats, shot lengths in beats and a shot sheet (summarize.py).
# usage: bash run_mv.sh <video.mp4> <outdir>
T="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$2"
python3 -I "$T/deep.py" "$1" "$2" > "$2/deep.txt" 2>&1 && python3 -I "$T/summarize.py" "$1" "$2" > "$2/summary.txt" 2>&1
echo "done $1 $?"
