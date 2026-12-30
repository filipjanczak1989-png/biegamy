from pathlib import Path
import sys
src=Path('../check145/fit.test.mjs').read_text()
dst=Path(sys.argv[1])
src=src.replace("no pause']","no pause','cadence 496','GPS fixed','auto pause','counter and gap','tail missing','GPS double']")
src=src.replace(' const b=doFit(t)',""" if(n===15)for(const p of t.probki)p.kad=496
 if(n===16)for(const p of t.probki){p.lat=51.1;p.lon=17.03}
 if(n===18){t.probki[700].d=1;t.probki=t.probki.filter(p=>p.t<150||p.t>600)}
 if(n===19)t.probki=t.probki.filter(p=>p.t<780)
 if(n===20)for(const p of t.probki){p.lat=51.1+2*(p.lat-51.1);p.lon=17.03+2*(p.lon-17.03)}
 const b=n===17?autoFixture(t):doFit(t)""")
fixture=(dst/'one/swiat-przebieg.mjs').read_text().split('export function doFit')[1].split('export ')[0]
src+='\nfunction autoFixture'+fixture.replace('[1,1,co]', '[1,1,co],[2,4,1]').replace('[1,1,0]])','[1,1,0],[2,4,0]])')
src=src.replace('obs.payload=', 'obs.values=[sent.metry,sent.czas,sent.ruch,sent.kadencja];obs.payload=').replace('obs.saved=','obs.persisted=entries.map(e=>[e.metry,e.czas,e.ruch,e.kadencja]);obs.saved=')
src=src.replace('else if([7,12]',"""else if(n===17){assert.deepEqual(obs.saved,[3000]);assert.equal(entries[0].czas,1020);assert.equal(entries[0].ruch,900)}
  else if(n===15)assert.ok(!entries.some(e=>e.kadencja>300))
  else if([7,12]""")
src=src.replace("else if(n===15)assert.ok(!entries.some(e=>e.kadencja>300))","""else if(n===15){const {przebieg,miary}=await import('../../../one/przebieg.mjs');const p=przebieg(czytajPrzebieg(b,filename));assert.ok(!entries.some(e=>e.kadencja>300));assert.ok(!(miary(p).kadencja?.srednia>300)||p.uwagi.length>0,'unflagged implausible cadence')}
  else if(n===18){assert.match(obs.preview,/cofnął/);assert.match(obs.preview,/7:32/);assert.deepEqual(obs.saved,[3000])}""")
(dst/'laboratorium/mobile-reliability/v/fit.mjs').write_text(src)
