set -eu
while read -r name files;do
  test "$(git rev-parse HEAD)" = "$S" && test -z "$(git status --porcelain)" || exit 3
  args=()
  for f in $files;do args+=("one/$f.test.mjs"); done
  code=0
  node --no-warnings --test --test-concurrency=3 "${args[@]}" </dev/null > "$R/more/$name.txt" 2>&1 || code=$?
  echo "$name $code" |tee -a "$R/more/node.status"
  tail -8 "$R/more/$name.txt"
done <"$R/files"
git status -sb
