#!/bin/sh
set -e
cd "$(dirname "$0")"
command -v npm >/dev/null 2>&1 || { echo "npm not found. Install Node.js: https://nodejs.org" >&2; exit 1; }
[ ! -d node_modules ] && npm install
npm run dev -- --open
