from pathlib import Path
import os
folder=Path(os.environ['d'])/'qa/laboratorium/mobile-reliability/v'
src=(folder/'fit.mjs').read_text().split("  console.log('OBS'")[0].replace('const x=await swiat(t)',"t.mock.timers.enable({apis:['Date'],now:Date.UTC(2026,0,15,12)});const x=await swiat(t)")
(folder/'correction.mjs').write_text(src+"""
  async function stats(){
    const who=await x.wejdz('ola'),a=await x.s.ok('analiza',{},who),h=await x.s.her(who,{typ:'sport'})
    return {meters:(await x.dziennik(who)).wpisy.map(w=>w.metry),month:h.cele.find(c=>c.okres==='miesiac')?.metry,week:a.tygodnie.filter(w=>w.treningi).map(w=>w.metry),records:a.rekordy.map(w=>w.wyniki.length)}
  }
  const before=await stats(),who=await x.wejdz('ola'),w=entries[0]
  const fix=await x.s.post('koryguj',{wersja:(await x.dziennik(who)).wersja,dostawca:w.dostawca,id:w.id,operacja:'dystans',metry:3041},who)
  const fixed=await stats()
  await x.restart()
  const u=await x.wejdz('ola')
  const retry=await x.s.post('zapiszGpx',{...sent,wersja:(await x.dziennik(u)).wersja},u)
  await x.restart()
  const after=await stats()
  console.log('OBS',JSON.stringify({id,before,fix:fix.s,fixed,retry:retry.s,after}))
  assert.equal(fix.s,200);assert.deepEqual(after.meters,[3041]);assert.deepEqual(after.week,[3041]);assert.equal(after.month,3041)
  assert.deepEqual(after,fixed)
 })
}
""")
