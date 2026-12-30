#!/bin/sh
# Uruchamiaj na zaufanym komputerze lokalnym. Wynik tylko na stdout.
set -eu
cd "$(dirname "$0")"
test "$#" -eq 1 || { echo 'Podaj istniejący alias SSH' >&2; exit 2; }
case "$1" in ''|-*|*[!a-zA-Z0-9._-]*) exit 2;; esac
exec ssh -T -a -x -o BatchMode=yes -o StrictHostKeyChecking=yes -o UpdateHostKeys=no \
  -o ClearAllForwardings=yes -o ControlMaster=no -o ControlPath=none -o PermitLocalCommand=no \
  -o ConnectTimeout=10 "$1" 'exec /usr/bin/nice -n 15 /usr/bin/python3 -I -B -' < audyt.py
