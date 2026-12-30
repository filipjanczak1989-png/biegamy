from pathlib import Path
import tempfile,subprocess as sp,sys
here=Path(__file__).resolve().parent
src=here.parent/'check145'
sha=sys.argv[1]
assert len(sha)==40 and sp.check_output(['git','rev-parse',sha+'^{commit}'],text=True).strip()==sha
with tempfile.TemporaryDirectory() as tmp:
    with sp.Popen(['git','archive',sha,'one','supabase','js','*.html'],cwd=here.parents[2],stdout=sp.PIPE) as archive:
        sp.run(['tar','xf','-'],cwd=tmp,stdin=archive.stdout,check=True)
        assert archive.wait()==0
    d=Path(tmp)/'laboratorium/mobile-reliability/nothing'
    d.mkdir(parents=True)
    prefix=(src/'sync.test.mjs').read_text().split('for(const [id,mode')[0]
    (d/'life.mjs').write_text(prefix+(here/'life.mjs').read_text())
    fit=(src/'fit.test.mjs').read_text()
    fit=fit.replace('const variants=[',"const variants=['spring-before','spring-after','autumn-first','autumn-second','double-record','missing-and-roll','duplicate-and-gap',")
    fit=fit.replace('const id=\'F\'','if(n>6)continue;const id=\'X\'')
    fit=fit.replace('function generate(n){',"""function generate(k){
 const n=[0,0,0,0,0,2,4][k]
 const times=['2026-03-29T00:30Z','2026-03-29T01:30Z','2026-10-25T00:30Z','2026-10-25T01:30Z']
""").replace('utc:Date.UTC(2026,0,10,5,15)','utc:k<4?Date.parse(times[k]):Date.UTC(2026,0,10,5,15)')
    fit=fit.replace('const b=doFit(t)',"""if(k===4)t.probki.splice(300,0,t.probki[300])
 if(k===5)t.probki[500].d=10
 if(k===6)t.probki=t.probki.filter(p=>p.t<=360||p.t>=660)
 const b=doFit(t)""")
    fit=fit.replace('if(n===0&&obs.http','if(n<5&&obs.http').replace('if(n===0){assert.equal(obs.http','if(n<5){assert.equal(obs.http').replace('assert.match(obs.preview,/06:15/)',"assert.ok(obs.preview.includes(['01:30','03:30','02:30','02:30','06:15'][n]))")
    fit=fit.replace('let browser','const pair=[];let browser').replace('obs.payload=','if(n===2||n===3)pair.push(structuredClone(sent));obs.payload=')
    fit+="""
test('X07 same local time, distinct UTC, single account',async t=>{
 assert.equal(pair.length,2)
 const x=await swiat(t)
 x.g.dopusc(SYSTEM,{org:'studio',...DOPUSZCZENIE})
 const status=[]
 for(const q of [...pair,...pair]){
   const who=await x.wejdz('ola')
   const wersja=(await x.dziennik(who)).wersja
   const response=await x.s.post('zapiszGpx',{...q,wersja},who)
   status.push(response.s)
   await x.restart()
 }
 const saved=(await x.dziennik(await x.wejdz('ola'))).wpisy.map(e=>e.metry)
 const delta=pair[1].lapy[0][0]-pair[0].lapy[0][0]
 console.log('PAIR',JSON.stringify({delta,status,saved}))
 assert.equal(delta,3600)
 assert.deepEqual(saved,[3000,3000])
})
"""
    (d/'extra.mjs').write_text(fit)
    results=[]
    for case in sys.argv[2:] or ['life','extra']:
        with (here/'logs'/f'{sha[:8]}-{case}.log').open('w') as f:
            print(sha,file=f,flush=True)
            results.append(sp.run(['node','--test','--test-reporter=spec',d/(case+'.mjs')],cwd=tmp,stdout=f,stderr=sp.STDOUT,timeout=240).returncode)
    sys.exit(int(any(results)))
