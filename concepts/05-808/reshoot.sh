#!/bin/sh
# Re-shoot the renderer's small PNGs with room for headless Chrome's ~90px window chrome.
D="$1"
C=/opt/pw-browsers/chromium-1194/chrome-linux/chrome
shot() { "$C" --headless --no-sandbox --disable-gpu --hide-scrollbars --screenshot="$D/$1.png" --window-size="$2,$3" "file://$D/$1.html" 2>/dev/null; }
shot still 760 460
shot still-90 420 170
shot transit 1360 240
[ -f "$D/poses.html" ] && shot poses 1300 260
shot dark 440 310
