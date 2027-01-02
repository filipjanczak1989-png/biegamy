#!/bin/bash
# Wydania do próby: następne dobre, starsze i takie, które nie wstaje. Powstają w osobnej kopii repozytorium i nigdzie nie idą.
set -euo pipefail
REPO=$(git -C "$(dirname "$0")" rev-parse --show-toplevel);SHA=$1;CEL=$2;K=$(mktemp -d)
git clone -q --shared "$REPO" "$K/r";cd "$K/r";git checkout -q "$SHA";git config user.name Proba;git config user.email noreply@example.com
zrob(){ # nazwa, przesunięcie sekwencji, ostatnia liczba wersji
  git checkout -q -B p "$SHA"
  python3 - "$2" "$3" <<'PY'
import json,sys
p='one/alpha/mobile/wydanie.json';d=json.load(open(p));d['sequence']+=int(sys.argv[1]);d['version']='.'.join(d['version'].split('.')[:2]+[sys.argv[2]]);json.dump(d,open(p,'w'),indent=2)
p='one/prywatne/zmiany.json';z=json.load(open(p));json.dump([{'wersja':d['version'],'dzien':'2027-01-02','zmiany':['Wydanie do próby.']},*z],open(p,'w'),ensure_ascii=False)
PY
  if [ "$1" = zepsute ];then echo "throw Error('zepsute')" >> one/prywatne/serwer.mjs;fi
  git commit -qam "$1";mkdir -p "$CEL/$1";python3 one/live/pack.py "$CEL/$1" | tee "$CEL/$1/opis.json"
}
zrob dobre 1 901;zrob zepsute 2 902;zrob starsze 0 900
