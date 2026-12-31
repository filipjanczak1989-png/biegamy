#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
dir=$(mktemp -d)
trap 'rm -rf -- "$dir"' EXIT
node stage.mjs ../../../ "$dir" seed | tee seed.log
node stage.mjs ../../../ "$dir" phones | tee phones.log
node roles.mjs | tee roles.log
python shared.py | tee shared.log
node --test ../../../one/czeslaw-pamiec.test.mjs | tee memory.log
python verify.py
