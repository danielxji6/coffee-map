#!/bin/sh
# Rebuild site data from the shared roaster database (run from the repo root).
set -e
SRC=${1:-/mnt/project-files/roaster-db}
python3 scripts/build_awards.py
python3 scripts/slim.py "$SRC/roasters.json" data/roasters.json
python3 scripts/build_top.py
[ -f "$SRC/coverage.json" ] && cp "$SRC/coverage.json" data/coverage.json
python3 scripts/build_pages.py
