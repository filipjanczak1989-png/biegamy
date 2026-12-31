import os,hashlib,subprocess
from pathlib import Path
d=Path(os.environ['d'])
v='2c5dc664e187fc168dc44f53ad2b4cbfaf757658'
a='19cf55e4c40194fb0d2b53ef02099c2de3899b62'
root=d/'vi-alive'
def show(sha,file):
 return subprocess.check_output(['git','show',sha+':'+file])
assert (root/'versions.mjs').read_text().strip()==f"export const release='{v}'"
print(a,v)
for f in sorted(root.rglob('*')):
 if not f.is_file():continue
 path=f.relative_to(root).as_posix()
 if path.startswith('core/'):expected=show(v,path[5:])
 elif path=='portrait.svg':expected=show(a,'laboratorium/bring-to-life/index.html').split(b'<template id="wieslaw">')[1].split(b'</template>')[0]
 else:expected=show(a,'laboratorium/bring-to-life/real-vii/'+path)
 assert f.read_bytes()==expected,path
 print(hashlib.sha256(expected).hexdigest(),path)
