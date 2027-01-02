"""Generate shared-disk guest after make-client.sh and copying finisz/init."""
from pathlib import Path
import sys
root=Path(sys.argv[1])
p=root/'init'
s=p.read_text()
a=s.index('for order in ')
b=s.index(';do',a)
s=s[:a]+"for order in 'off read pin local' 'read local off pin' 'pin off local read' 'local pin read off' 'off local pin read'"+s[b:]
p.write_text(s)
p=root/'one/app/client.mjs'
s=p.read_text().replace(' for(let k=0;k<6;k++){',""" if(name.startsWith('local')){
   // No application API traffic. Leave One and the synthetic client awake.
   await sleep(10000)
 }else if(name.startsWith('read')){
   // Two previews with no matching journal entry. Single page, no plan comparison.
   for(let j=0;j<2;j++){
     await sleep(t0+500+j*5000-Date.now())
     const start=Date.now(),u=users[j]
     await u.ok('porownaj')
     await u.ok('treningi')
     await u.ok('tydzienPlanu',{od:'2026-12-28'})
     await u.ok('treningi',{od:0})
     times.push(Date.now()-start)
   }
 }else for(let k=0;k<6;k++){""")
assert "name.startsWith('local')" in s
p.write_text(s)
