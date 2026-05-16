#!/bin/sh
pkill -f "vite" 2>/dev/null && echo "Stopped." || echo "Not running."
