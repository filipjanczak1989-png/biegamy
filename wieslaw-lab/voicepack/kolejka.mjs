// Bezpieczna kolejka komunikatów głosowych (kontrakt wieslaw-kolejka-glosu-v1).
// Każdy komunikat dostaje znaczek: konto i epokę bezpieczeństwa z chwili dodania. Przed wypuszczeniem kolejka sama pyta o trwały stan konta.
// Zachęta do wysiłku wychodzi tylko wtedy, gdy stan da się odczytać, nie ma ograniczenia, a konto i epoka są te same co przy dodaniu.
// Dlatego stara sesja, restart, odtworzenie zapisu klienta ani zmiana konta nie wypuszczą zachęty sprzed alarmu, także po jego zamknięciu.
import {dyrygent} from './wybor.mjs'
export const KONTRAKT_KOLEJKI='wieslaw-kolejka-glosu-v1'
export const WYSILKOWE=Object.freeze(['tempo-za-szybko','tempo-za-wolno','tempo-ok','tempo-przyspiesz','interwaly','kilometry','ostatnie-metry','motywacja','pochwala','start','rozgrzewka','marsz'])
export const WAZNOSC_MS=10*60000
export function kolejkaGlosu({ograniczenia,epoka,zegar=Date.now,tryb='standardowy'}){
  const kolejki=new Map(),dyrygenci=new Map(),dziennik=[]
  const lista=k=>{if(!kolejki.has(k))kolejki.set(k,[]);return kolejki.get(k)}
  const stan=async k=>{try{const o=await ograniczenia(k);return {o,e:epoka(k)}}catch{return {o:null,e:null}}}
  const powodBlokady=(w,konto,{o,e})=>w.znaczek?.konto!==konto?'cudze-konto':!w.wysilkowy?null:!o||o.niepewny||e==null?'stan-nieznany':!o.zachety?'alarm':w.znaczek.epoka!==e?'inna-epoka':zegar()-w.znaczek.czas>WAZNOSC_MS?'przeterminowany':null
  const zapisz=(konto,w,decyzja)=>{dziennik.push({czas:zegar(),id:w.id,kat:w.kat,decyzja});if(dziennik.length>500)dziennik.shift()}
  return Object.freeze({dziennik,
    dlaKonta(konto){
      return Object.freeze({
        // Zdarzenie biegu → wypowiedź dyrygenta → kolejka. Przy alarmie albo nieznanym stanie zachęta w ogóle nie jest przyjmowana.
        async zakolejkuj({rodzaj,dane={},kontekst={}}){
          if(!dyrygenci.has(konto))dyrygenci.set(konto,dyrygent({tryb}))
          const s=await stan(konto),z=dyrygenci.get(konto).zdarzenie({t:zegar()%86400000,rodzaj,dane},{gpsPewny:true,celZatwierdzony:true,odcinek:'praca',...kontekst,sygnalZdrowia:kontekst.sygnalZdrowia??(s.o?!s.o.zachety:true)})
          if(!z?.mow)return {przyjeto:false,powod:z?.cisza??'cisza'}
          const w={id:z.mow.id,kat:z.mow.kat,tekst:z.mow.tekst,mowa:z.mow.mowa,priorytet:z.mow.priorytet,wysilkowy:WYSILKOWE.includes(z.mow.kat),znaczek:{konto,epoka:s.e,czas:zegar()}}
          const p=powodBlokady(w,konto,s)
          if(p){zapisz(konto,w,'odrzucony:'+p);return {przyjeto:false,powod:p}}
          lista(konto).push(w);zapisz(konto,w,'przyjety')
          return {przyjeto:true,id:w.id}
        },
        oczekujace:()=>lista(konto).map(w=>w.id),
        // Zapis klienta do odtworzenia po restarcie albo przez starą sesję. Znaczki jadą razem z komunikatami.
        migawka:()=>lista(konto).map(w=>({...w,znaczek:{...w.znaczek}})),
        async przywroc(wpisy){
          let n=0
          for(const w of wpisy??[]){
            if(!w?.znaczek||w.znaczek.konto!==konto||typeof w.id!=='string'){zapisz(konto,{id:String(w?.id),kat:String(w?.kat)},'odrzucony:cudze-konto');continue}
            lista(konto).push({...w,wysilkowy:WYSILKOWE.includes(w.kat)||w.wysilkowy!==false&&!['bezpieczenstwo','pomiar','gps','pauza','tryb'].includes(w.kat),znaczek:{...w.znaczek}});n++
          }
          return n
        },
        // Wypuszcza zaległe komunikaty. Stan jest sprawdzany przed każdym z osobna, bo alarm mógł przyjść w trakcie.
        async wypusc(){
          const wynik=[],q=lista(konto)
          while(q.length){
            const w=q.shift(),p=powodBlokady(w,konto,await stan(konto))
            zapisz(konto,w,p?'zatrzymany:'+p:'wypuszczony')
            wynik.push({id:w.id,kat:w.kat,tekst:p?null:w.tekst,mowa:p?null:w.mowa,wypuszczony:!p,powod:p})
          }
          return wynik
        },
        // Po odpowiedzi alarmowej: zachęty znikają od razu, bez czekania na wypuszczenie.
        alarm(){const q=lista(konto),przed=q.length;for(let i=q.length-1;i>=0;i--)if(q[i].wysilkowy){zapisz(konto,q[i],'usuniety:alarm');q.splice(i,1)}return przed-q.length}
      })
    }})
}
