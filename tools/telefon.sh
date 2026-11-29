#!/bin/sh
# The organization's phone tool (osnova/tools/, brought by the osnova workflow) over this site's pages (tools/telefon.json).
top=$(git rev-parse --show-toplevel)
exec uv run "$top/osnova/tools/telefon_emulacija.py" "$top/tools/telefon.json" "$@"
