#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
sha256sum -c SHA256SUMS
test ! -e Nowa
mkdir -m700 Nowa
cp -a ../Live411-Wieslaw/. Nowa/
(cd Nowa && sha256sum -c SHA256SUMS && echo '67c6540d142dde9307b73e8116c69765f3c85fcd6be45594db72e10df83ce5fa  start.tgz' | sha256sum -c -)
mv Nowa/proba.py proba-starego-hosta.py
cp live.py brama.mjs edycja.js Nowa/
cp sprawdz.py Nowa/
cd Nowa
sed -i 's/install -m644 live.py /install -m644 live.py brama.mjs edycja.js /' install.sh
sed -i 's/384 oracle.mjs/384 \/opt\/biegamy-live\/brama.mjs/' biegamy-live.service
sha256sum README.md *.py *.mjs *.css *.js *.service *.timer *.sh start.tgz > SHA256SUMS
sha256sum -c SHA256SUMS
