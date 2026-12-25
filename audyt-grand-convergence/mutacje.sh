set -eu
d=$(realpath ../audit/logs)/mutacje
mkdir -p "$d"
for f in mutacje-akcji mutacje-ix migracja/mutacje-kilometrow migracja/mutacje convergence/mutacje-zgod heritage/mutacje genesis/mutacje mutacje-wspolne convergence/mutacje; do
  test -z "$(git status --porcelain)" || exit 2
  id=${f//\//-}
  echo "$(date -Iseconds) start $id"
  rc=0
  node "one/$f.mjs" >"$d/$id" 2>&1 || rc=$?
  echo "$(date -Iseconds) koniec $id $rc"
done
