from pathlib import Path
import subprocess as s
base=Path.cwd()
assert s.check_output(['git','rev-parse','HEAD'],text=True).strip()=='11ab4418bb6c7429456e1543bd84a3d40f18633d'
assert s.check_output(['git','-C','../previous','rev-parse','HEAD'],text=True).strip()=='b962df1ec3bf15a0cfc8873740036da8bc59763b'
p=base/'one/hosting/proba-wydan.mjs'
text=p.read_text()
a=text.index('  assert.deepEqual([pytanie.wynik')
b=text.index('}finally{',a)
z=text[:a]+"""  assert.deepEqual([pytanie.wynik,pytanie.bazy,(await usluga.stan()).commit,await biegi(),wizyty(plikiW(bazy))],['cofniete','bez zmian',STARE,[4000,5000],1])
  krok('zgodny odczyt dwóch biegów i rezerwacji na poprzednim SHA')
  assert.equal((await wdroz({...o,sha:NOWE})).wynik,'wdrozone')
  assert.deepEqual([await biegi(),wizyty(plikiW(bazy))],[[4000,5000],1])
  krok('ponowna aktualizacja z oboma biegami i wizytą')
"""+text[b:]
f=Path(__file__).resolve().parent/'powrot.mjs'
f.write_text(z.replace("from './","from '../onegc/one/hosting/").replace("from '../convergence/","from '../onegc/one/convergence/").replace("new URL('../../',import.meta.url)","new URL('../onegc/',import.meta.url)"))
s.run(['node',str(f),'../previous'],check=True)
