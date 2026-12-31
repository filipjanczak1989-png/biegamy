set -eu
export npm_config_offline=true
mkdir -p "$d" logs
root=$(git rev-parse --show-toplevel)
for n in qa lab; do
 rev=$sha; paths='one js supabase css'
 if [ "$n" = lab ]; then rev=1edda1db1a1ef71d01f7e112470ea01d02ece400; paths=laboratorium/mobile-reliability;fi
 git -C "$root" worktree add -q --detach --no-checkout "$d/$n" "$rev"
 git -C "$d/$n" sparse-checkout set $paths
 git -C "$d/$n" checkout -q --detach "$rev"
done
(cd "$d/qa";node one/instaluj.mjs) >logs/install.log 2>&1
