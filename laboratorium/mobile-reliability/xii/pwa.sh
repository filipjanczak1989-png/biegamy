set -eu
a=9ed3b0cbcf952614b4c6026b0c611b89d56666ab
b=db5785954e252a2d7feb81374f271eba37c54613
test -d "$d/A" || python3 source.py "$a" A
test -d "$d/B" || python3 source.py "$b" B
export BM_CHROMIUM=/usr/bin/chromium
python3 pwa.py "$a" "$b" "$rev" >logs/pwa.log 2>&1
