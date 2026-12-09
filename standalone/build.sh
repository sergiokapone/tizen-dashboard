#!/bin/sh
# Builds and signs standalone/Clock.wgt (the "Часы" app without TizenBrew).
#   sh standalone/build.sh <author.p12> <author password file> <tizen-distributor-signer.p12 (sdk-public)>
# Author certificate = the TizenPSM one (D:\Projects\TV\TizenPSM\signing\tizenpsm-author.p12, password outside the repo).
# Distributor = Tizen SDK public certificate from download.tizen.org certificate-generator_0.1.4 (what Tizen 3-5.5 TVs accept).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
AUTHOR=$1; PWFILE=$2; DIST=$3
TJS="${TJS:-$HERE/../.tizenjs}"
[ -f "$TJS/node_modules/tizen/cli.js" ] || { git clone -q --depth 1 https://github.com/reisxd/tizen.js "$TJS/node_modules/tizen" && (cd "$TJS/node_modules/tizen" && npm install --omit=dev --no-audit --no-fund); }
B=$(mktemp -d)
cp "$HERE/config.xml" "$HERE/index.html" "$HERE/icon.png" "$B/"
cp "$HERE/../app/dash.js" "$B/"
( cd "$B" && node "$TJS/node_modules/tizen/cli.js" build . -t wgt -o "$HERE/Clock.wgt" \
    --author "$AUTHOR" --authorPwd "$(cat "$PWFILE")" --distributor "$DIST" --distributorPwd tizenpkcs12passfordsigner )
rm -rf "$B"
unzip -l "$HERE/Clock.wgt"
