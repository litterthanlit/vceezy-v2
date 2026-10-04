#!/bin/sh
# usage: cmp.sh out.png width height img1 img2 ...
out=$1; w=$2; h=$3; shift 3
html=$(mktemp --suffix=.html -p "$(pwd)")
{ echo '<!doctype html><body style="margin:0;background:#fff;display:flex;flex-wrap:wrap;gap:6px;padding:6px">'; for f in "$@"; do echo "<figure style=\"margin:0\"><img src=\"file://$(realpath $f)\" style=\"display:block;max-width:${w}px\"><figcaption style=\"font:11px monospace\">$f</figcaption></figure>"; done; echo '</body>'; } > $html
/opt/pw-browsers/chromium-1194/chrome-linux/chrome --headless --no-sandbox --disable-gpu --hide-scrollbars --allow-file-access-from-files --screenshot=$(realpath -m $out) --window-size=$w,$h file://$html 2>/dev/null
rm $html
