#!/bin/sh
# Re-shoot the renderer's own HTML with a taller window (this session's headless
# Chrome clips ~87px of viewport height), then crop back to the renderer's sizes.
D="$1"
CH=/opt/pw-browsers/chromium-1194/chrome-linux/chrome
shoot() { # name w h
  "$CH" --headless --no-sandbox --disable-gpu --hide-scrollbars --screenshot="$D/$1.tall.png" --window-size=$2,$(($3 + 140)) "file://$D/$1.html" >/dev/null 2>&1
  convert "$D/$1.tall.png" -crop ${2}x${3}+0+0 +repage "$D/$1.png" && rm "$D/$1.tall.png"
}
shoot still 760 370
shoot still-90 420 80
shoot dark 440 220
shoot transit 1240 150
shoot poses 1040 170
echo reshot
