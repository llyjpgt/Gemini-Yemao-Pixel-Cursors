#!/usr/bin/env bash
set -euo pipefail
theme=GeminiYemao-Illustrated
dest="${XDG_DATA_HOME:-$HOME/.local/share}/icons/$theme"
if [[ -f "$dest/index.theme" ]] && grep -qx "Name=$theme" "$dest/index.theme"; then
  rm -f -- "$dest/cursors/"* "$dest/index.theme"
  rmdir -- "$dest/cursors" "$dest"
fi
