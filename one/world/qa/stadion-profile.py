"""Porównanie sześciu ustawień na jednym okrążeniu. Render rzeczywisty, krok syntetyczny.
BM_CHROMIUM=... python3 one/world/qa/stadion-profile.py katalog-demo wyniki [profile...]
"""
import os,sys
from pathlib import Path
import ogony

# Wspólny rejestrator zdarzeń GC, kompilacji, pamięci i liczników Three.
# Wymuszamy 5 stałych profili. UHD605 używa regulatora normalnego trybu.
a=ogony.INIT
a=a.replace('galeria:true',"galeria:q!=='UHD605'")
a=a.replace('trasa(0,q)',"""
   const {linia}=await import('/world/bieznia.mjs')
   const {bieg,domyslne}=await import('/world/lekko.mjs')
   const b=bieg(domyslne)
   trasa(0,q)
   trasa(5,q,'trening','noc')
   v.opcje.arena='Mityng'
   function arena(){
     const s=b.s
     v.opcje.at={p:b.pozycja(),lampa:s.lamp,czas:s.t.toFixed(2),inni:[{p:linia(s.t*4,2),v:4}],nr:1}
     v.rysuj({s:{...s,tryb:'trening',stan:'gra',skok:0,nisko:0},stroj:'klub',ujecie},96/n)
   }
""").replace('await kadrPI(.01,0)','arena();await czekaj()')
a=a[:a.index('   for(let i=0;i<6;')]+"""
   const i=5,brama=0,ladowanie=0
   for(let j=0;j<n;j++){
     let zmiana=0
     if(j===300||j===350){
       const a=now()
       c.style.width=(j===300?'94%':'100%')
       v.rozmiar()
       zmiana=now()-a
     }
     b.krok(96/n,1000/240)
     arena()
"""+a[a.index('     const koniec=now()'):]
a=a.replace('return {renderer,q,startMs',"""if(Math.abs(b.s.m-400)>1e-6||b.s.kola.length!==1)throw Error('obieg')
   return {metry:b.s.m,renderer,q,startMs""")
ogony.INIT=a
os.environ.setdefault('KLATEK','1001')
ogony.wykonaj(sys.argv[1],Path(sys.argv[2]),sys.argv[3:] or ['Potato','Low','Medium','High','Ultra','UHD605'])
