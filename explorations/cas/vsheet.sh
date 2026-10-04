#!/bin/sh
# vsheet.sh <video.webm> <start s> <duration s> <out.png> [fps] [cols] [width]
V="$1"; S="$2"; D="$3"; O="$4"; F="${5:-25}"; C="${6:-8}"; W="${7:-200}"
N=$(echo "$D * $F" | bc | cut -d. -f1)
R=$(( (N + C - 1) / C ))
ffmpeg -loglevel error -y -ss "$S" -t "$D" -i "$V" -vf "fps=$F,crop=iw-120:ih-80:60:40,scale=$W:-1,drawtext=text='%{pts\:hms}':x=4:y=4:fontsize=10:fontcolor=gray,tile=${C}x${R}:padding=2:color=white" -frames:v 1 "$O"
echo "$O"
