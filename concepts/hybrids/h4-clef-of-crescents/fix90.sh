#!/bin/sh
# Re-shoot <dir>/still-90.png (headless chrome here returns blank frames for windows < ~120px tall), crop to 420x80, plus a 4x zoom
D="$1"
C=/opt/pw-browsers/chromium-1194/chrome-linux/chrome
$C --headless --no-sandbox --disable-gpu --hide-scrollbars --screenshot="$D/_s90.png" --window-size=420,160 "file://$D/still-90.html" 2>/dev/null
convert "$D/_s90.png" -crop 420x80+0+0 +repage "$D/still-90.png" && rm -f "$D/_s90.png"
$C --headless --no-sandbox --disable-gpu --hide-scrollbars --force-device-scale-factor=4 --screenshot="$D/_z.png" --window-size=420,160 "file://$D/still-90.html" 2>/dev/null
convert "$D/_z.png" -crop 1680x320+0+0 +repage "$D/still-90-x4.png" && rm -f "$D/_z.png"
echo fixed "$D/still-90.png"
