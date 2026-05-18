#!/bin/sh
set -e
cd "$(dirname "$0")"
pkill -f "vite" 2>/dev/null && echo "Stopped." || echo "Not running."
