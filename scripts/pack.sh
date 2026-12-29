#!/bin/sh
# Builds dist/offtopus-<version>.zip, the file to upload to the Chrome Web Store.
set -e
cd "$(dirname "$0")/.."
version=$(node -p "JSON.parse(require('fs').readFileSync('manifest.json')).version")
mkdir -p dist
out="dist/offtopus-$version.zip"
rm -f "$out"
zip -qrX "$out" manifest.json app.html popup.html app.css _locales fonts icons js lib LICENSE -x '*.DS_Store'
echo "$out"
