set -eu
mkdir "$RC24/cold"
node cold.mjs open
node cold.mjs pain
mv "$RC24/cold" "$RC24/backup"
cp -r "$RC24/backup" "$RC24/cold"
node cold.mjs resume
