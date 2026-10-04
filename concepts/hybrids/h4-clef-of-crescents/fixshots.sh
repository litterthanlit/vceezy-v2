#!/bin/sh
# Headless chrome in this sandbox loses ~87px at the bottom of every screenshot
# (and returns blank frames below ~100px). Re-shoot each page of a render-concept
# output dir with a taller window and crop back to the intended size.
D="$1"
C=/opt/pw-browsers/chromium-1194/chrome-linux/chrome
for name in still still-90 transit poses dark sheet; do
  [ -f "$D/$name.html" ] || continue
  W=$(identify -format %w "$D/$name.png"); H=$(identify -format %h "$D/$name.png")
  $C --headless --no-sandbox --disable-gpu --hide-scrollbars --screenshot="$D/_tmp.png" --window-size=$W,$((H + 160)) "file://$D/$name.html" 2>/dev/null
  convert "$D/_tmp.png" -crop ${W}x${H}+0+0 +repage "$D/$name.png" && rm -f "$D/_tmp.png"
  echo "re-shot $name ${W}x${H}"
done
$C --headless --no-sandbox --disable-gpu --hide-scrollbars --force-device-scale-factor=4 --screenshot="$D/_z.png" --window-size=420,240 "file://$D/still-90.html" 2>/dev/null
convert "$D/_z.png" -crop 1680x320+0+0 +repage "$D/still-90-x4.png" && rm -f "$D/_z.png"
