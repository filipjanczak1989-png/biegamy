"""Small RC35 probe, plus an independent stale form with new credentials."""
from pathlib import Path
import tempfile,subprocess as sp,sys
sha=sys.argv[1]
def git(*a):return sp.check_output(['git',*a])
assert __debug__ and git('rev-parse','HEAD').decode().strip()==sha and not git('status','--porcelain')
source='4aedb260e921fa0f023cb898ec5a6e6d6fd9bc65'
folder='laboratorium/wicedyrektor/rc35'
with tempfile.TemporaryDirectory() as root:
    (Path(root)/'one').symlink_to(Path.cwd()/'one')
    p=Path(root)/folder
    p.mkdir(parents=True)
    for name in ['konflikt.mjs','team.mjs','helpers.mjs']:
        (p/name).write_bytes(git('show',source+':'+folder+'/'+name))
    assert git('show',source+':'+folder+'/zegarek.mjs')==git('show','d69a467a99d8efbf7ca5117725813ccddc0b5fd7:laboratorium/wicedyrektor/rc34/zegarek.mjs')
    print(sha,source,flush=True)
    sp.run(['node','--no-warnings','konflikt.mjs'],cwd=p,check=True)
    (p/'old.mjs').write_text("""
import test from 'node:test'
import {setup,plan,grant} from './helpers.mjs'
for(const variant of ['same','transfer','restart'])test(variant,async t=>{
 const x=await setup(t),{s,g}=x,cel='ania'
 const login=id=>x.wejdz(id,'trener')
 const move=(z,na)=>{g.zmienTrenera('ewa',{org:'bm',zawodnik:cel,z,na});grant(g,cel,na)}
 const first=await login('piotr')
 const {wersja,id}=await s.ok('zlecBieg',plan(cel),first)
 const old=plan(cel,12000,wersja,id)
 if(variant==='same')await s.ok('zlecBieg',plan(cel,9000,wersja,id),first)
 else{
  move('piotr','tola')
  await s.ok('zlecBieg',plan(cel,9000),await login('tola'))
  move('tola','piotr')
 }
 if(variant==='restart')await x.restart()
 const before=variant==='same'?null:await x.st('zlecBieg',old,first)
 const fresh=await login('piotr')
 const code=await x.st('zlecBieg',old,fresh)
 const week=await s.ok('tydzienPlanu',{},await x.wejdz(cel))
 console.log(JSON.stringify({variant,before,code,meters:week.jednostki.map(j=>j.metry),past:week.dawne.map(j=>j.metry)}))
})
""")
    sp.run(['node','--no-warnings','old.mjs'],cwd=p,check=True)
