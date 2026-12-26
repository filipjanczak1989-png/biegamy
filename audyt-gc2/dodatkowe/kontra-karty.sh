set -eu
cd one
sed "s/kod.indexOf('async function api(')/kod.indexOf('const DLUGIE=')/g" karty.test.mjs | node --input-type=module
