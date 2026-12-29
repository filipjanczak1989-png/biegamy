# Source after mktemp. Read only the pinned integrator engine.
revision=cbf6d694f8508f364ca43a990e13297a39c1d37b
mkdir "$job/engine"
if [[ -n ${ENGINE_DIR:-} ]]; then
  cp "$ENGINE_DIR"/*.kt "$job/engine/"
else
  git -C "$(git rev-parse --show-toplevel)" archive "$revision:native-run/android/silnik/src/main/kotlin/run/biegamy/bieg/silnik" | tar -x -C "$job/engine"
fi
(cd "$job/engine" && sha256sum -c -) < engine.sha256
