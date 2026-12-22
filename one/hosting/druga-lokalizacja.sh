#!/bin/sh
# Lustro kopii w drugiej lokalizacji. Każda kopia jest szyfrowana kluczem publicznym, którego klucz prywatny
# nie leży na serwerze. Lustro usuwa u siebie to, czego nie ma już na serwerze, więc kopia oczyszczona po
# usunięciu konta zastępuje tam starą przy najbliższym przebiegu (co godzinę).
# Użycie: druga-lokalizacja.sh <kopie> <katalog wysyłki> <klucz publiczny age> <cel rsync>
set -eu
kopie=$1 wysylka=$2 odbiorca=$3 cel=$4
umask 077
mkdir -p "$wysylka"
for d in "$kopie"/kopia-*; do
  [ -f "$d/manifest.json" ] || continue
  n=$(basename "$d")
  [ -f "$wysylka/$n.tar.age" ] && continue
  tar -C "$kopie" -cf - "$n" | age -r "$odbiorca" > "$wysylka/.$n.tmp"
  mv "$wysylka/.$n.tmp" "$wysylka/$n.tar.age"
done
for f in "$wysylka"/kopia-*.tar.age; do
  [ -f "$f" ] || continue
  [ -d "$kopie/$(basename "$f" .tar.age)" ] || rm -f "$f"
done
[ -f "$kopie/usuniecia.json" ] && age -r "$odbiorca" < "$kopie/usuniecia.json" > "$wysylka/usuniecia.json.age"
rsync -a --delete --exclude '.*' "$wysylka/" "$cel"
