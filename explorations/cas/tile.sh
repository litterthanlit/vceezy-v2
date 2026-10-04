#!/bin/sh
# tile.sh <run dir> <start frame> <count> <out.png> [cols] [width] [every]
D="$1"; S="$2"; C="$3"; O="$4"; COLS="${5:-8}"; W="${6:-200}"; E="${7:-1}"
N=$(( (C + E - 1) / E ))
R=$(( (N + COLS - 1) / COLS ))
ffmpeg -loglevel error -y -start_number "$S" -i "$D/frames/f%04d.png" -vf "select='lt(n\,$C)*not(mod(n\,$E))',scale=$W:-1,drawtext=text='%{eif\:n*$E+$S\:d}':x=3:y=3:fontsize=10:fontcolor=gray,tile=${COLS}x${R}:padding=2:color=white" -frames:v 1 "$O"
echo "$O"
