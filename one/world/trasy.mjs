// Jednostką wyniku One pozostaje pętla 800 m. Przebiegi są wirtualne.
export const szlaki=[
 ['polska','Polska · Jezioro Świetlik',1,1,0xdcb387,1300],
 ['iten','Iten · Czerwona ziemia',.85,1.3,0xba5933,220],
 ['gory','Góry · Grań Orła',1.45,2.1,0x939597,680],
 ['morze','Wybrzeże · Biała latarnia',.55,.25,0xe3c598,115],
 ['miasto','Miasto · Nad rzeką',.25,.12,0x505568,80],
 ['stadion','Stadion · Bieżnia',0,0,0xc44a38,0]
].map(([id,nazwa,zakret,wysokosc,kolor,las])=>({id,nazwa,zakret,wysokosc,kolor,las}))

// Próbki co 5 m, ograniczona pamięć niezależna od liczby klatek i długości postoju.
export function proba(poprzednia){
 const czasy=[0]
 let m=0,t=0,i=1
 return {
  krok(s){
   if(s.m<m||s.t<t||s.m>800||!Number.isFinite(s.m+s.t))throw RangeError()
   while(czasy.length*5<=s.m)czasy.push(t+(s.t-t)*(czasy.length*5-m)/(s.m-m))
   m=s.m;t=s.t
   if(!poprzednia)return null
   while(i<160&&poprzednia[i]<t)i++
   return 5*(i-1+Math.min(1,(t-poprzednia[i-1])/(poprzednia[i]-poprzednia[i-1])))
  },
  meta(){return czasy.length===161?czasy.slice():null}
 }
}
export function komunikat(rodzaj,s,rekord){
 if(s.m<800)return 'Próba przerwana'
 if(rodzaj==='wyzwanie')return s.monety>=12?'Wyzwanie zaliczone!':'Zabrakło obręczy: '+(12-s.monety)
 if(rodzaj==='zawody'){const pl=n=>n.toFixed(2).replace('.',',');return 'Meta · '+pl(s.t)+' s'+(rekord?s.t===rekord[160]?' · remis':' · '+(s.t<rekord[160]?'szybciej o ':'wolniej o ')+pl(Math.abs(s.t-rekord[160]))+' s':' · pierwszy czas')}
 return 'Trening wirtualny ukończony'
}
