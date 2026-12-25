#!/bin/bash
# Weekly shop-list refresh for Polishelf. Run from anywhere: bash pipeline/refresh.sh
# Updates catalog/*.json + catalog/img in the repo (phone app), pipeline/state, and builds the artifact
# files in $W/out/pub/catalog; the list of artifact files to upload is written to $W/changed.txt.
set -euo pipefail
REPO=$(cd "$(dirname "$0")/.." && pwd); W=${WORK:-/tmp/polishelf-refresh}
python3 -c "import PIL" 2>/dev/null || pip install -q pillow
rm -rf "$W"; mkdir -p "$W/out" "$W/raw"
cp "$REPO"/pipeline/*.py "$W/"; cp -r "$REPO/pipeline/state/catalog" "$W/out/catalog"; cp -r "$REPO/pipeline/state/catalog" "$W/before"
ln -s "$REPO/catalog/img" "$W/out/img"
cd "$W"
python3 fetch.py; REPO="$REPO" python3 crackedpages.py; REPO="$REPO" python3 build.py; python3 imgs.py; python3 htcat.py
python3 extras.py 2>/dev/null; python3 xdedupe.py 2>/dev/null; REPO="$REPO" python3 manicat.py; REPO="$REPO" python3 mooncat.py; REPO="$REPO" python3 ilnpcat.py; REPO="$REPO" python3 cirquecat.py; REPO="$REPO" python3 crackedcat.py; python3 addurl.py
python3 sitecat.py "$REPO"
REPO="$REPO" python3 barcodes.py
python3 plates.py "$REPO" raw/maniology.json || echo "stamping plates not updated"
rm -rf "$REPO/pipeline/state/catalog"; cp -r out/catalog "$REPO/pipeline/state/catalog"
python3 pack.py
python3 publist.py "$REPO/pipeline/state/pubhash.json" out/pub/catalog "$W/changed.txt"
python3 cleanup.py "$REPO"
python3 thumbs.py "$REPO"
python3 summary.py "$W/before" out/catalog | tee "$W/summary.txt"
