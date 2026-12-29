from lab import *
from hashlib import sha256
import urllib.request as net
root=W/'T133'
out=W/'V'
sha=git(root,'rev-parse','HEAD')
r=json.loads((out/'registry').read_text())
m=json.loads((root/'one/alpha/mobile/wydanie.json').read_text())
assert sha==r['kandydat']=='50cdf1ccb0f2f9414a4f47531252896050dcc9ca'
assert m['version']=='1.3.3' and m['sequence']==12
(out/'manifest.json').write_text(json.dumps(dict(m,sha=sha)))
with env('T133') as (b,u,_):
 c=b.new_context()
 assert c.storage_state()=={'cookies':[],'origins':[]} and not c.service_workers
 release=json.load(net.urlopen(u+'alpha/release'))
 (out/'release.json').write_text(json.dumps(release,indent=2))
 assert (release['sha'],release['version'],release['sequence'])==(sha,'1.3.3',12)
 p=c.new_page();p.goto(u)
 meta=p.locator('meta[name=one-alpha]').evaluate('e=>[e.content,e.dataset.sha,e.dataset.sequence,e.dataset.build]')
 print(meta,flush=True)
 assert meta==['1.3.3',sha,'12',release['build']]
 p.locator('.osoby article').first.wait_for()
 p.screenshot(path=out/'start.png')
 hashes={}
 for k,h in release['files'].items():
  hashes[k]=sha256(net.urlopen(u+'alpha/v/'+release['build']+k).read()).hexdigest()
 (out/'client.json').write_text(json.dumps(hashes))
 print(len(hashes),[k for k in hashes if hashes[k]!=release['files'][k]])
 assert hashes==release['files']
 sp.run(['node','one/koordynacja/wydanie.mjs','sprawdz',u],cwd=W/'Reg133',check=True)
