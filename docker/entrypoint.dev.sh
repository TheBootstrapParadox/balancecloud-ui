#!/bin/sh
set -e

# Also reinstall when the lock file has changed since the volume was filled.
if [ ! -f node_modules/.package-lock.json ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  npm ci
fi

exec "$@"
