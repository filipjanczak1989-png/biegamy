#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
git -C ../../.. diff --exit-code 8298b089ea2d4cc7e4c4f8bb3104ffb1903a3ef7 -- one
node --test plan.test.mjs | tee plan.log
node --test ../../../one/{plan-na-zegarek,convergence-intervals,skan/plik,skan/pomiar-pliku}.test.mjs | tee regresja.log
