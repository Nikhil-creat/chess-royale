#!/bin/sh
# Cloudflare Pages build command: sh build.sh   (output directory: dist)
set -e
[ -d node_modules/esbuild ] || npm install --no-audit --no-fund --loglevel=error
node build.mjs
node scripts/check.mjs
