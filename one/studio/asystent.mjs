// Odczyt dla Wiesława. Krótkie fakty do powiedzenia, liczone tymi samymi regułami co ekrany i w granicach roli, która pyta.
// Nazwisk klientów tu nie ma. Drugiego silnika rozmowy też nie: słowa układa Wiesław (one/czeslaw/).
import {DOKUMENTY} from './witryna.mjs'
import {RODZAJE_STANOWISK} from './obiekt.mjs'
import {objasnij} from './ruch.mjs'
import {dzienOk,naMinuty,liczba,tekst,wymagaj,pola,wPolsce,dodajDni,naGodzine,zListy,koniecMiesiaca} from './wspolne.mjs'

const KTO={dzien:'WMRA',godziny:'WMRZ',karnety:'WMR',serwis:'WMRAS',zajecia:'WM',trenerzy:'WM',przychod:'WK',wolne:'WMRAZ',klub:'WMRATZ',miejsce:'Z',termin:'Z',sila:'Z',silaWyniki:'Z',silaZmiany:'Z',silaKiedy:'Z',mojKarnet:'Z',mojDzien:'T'}
const dzienSlownie=d=>+d.slice(8)+' '+['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'][+d.slice(5,7)-1]
const zl=g=>Math.round(g/100).toLocaleString('pl-PL')+' zł'
const GODZIN=l=>l.length?naGodzine(l[0])+'–'+naGodzine(l[1]):'zamknięte'
export function asystentStudia({zegar,obiekt,karnety,centrum,analiza,utrzymanie,hala,innowacje,witryna,sila,wieslaw}){
  const kg=n=>String(n).replace('.',',')+' kg',serie=l=>l.map(([p,c,x])=>(x?x+' s':p+' powt.')+(c?' po '+kg(c):'')).join(', ')
  const polecenia={
    asystent:['WMRASTZK',null,(k,q)=>{
      // Miejsce i termin niosą szczegóły z rozmowy. Odpowiedź jest tylko propozycją, a miejsce zajmuje dopiero zatwierdzona rezerwacja.
      pola(q,'temat','dzien rodzaj od minuty nazwa')
      wymagaj(KTO[zListy(q.temat,Object.keys(KTO))].includes(k.kim),403)
      const {dzien:d,minuta}=wPolsce(zegar()),fakty=[],caly=k.kim==='W'?{...k,miejsca:obiekt.lokalizacje(k.org).map(l=>l.id)}:k,f=(co,wartosc)=>fakty.push({co,wartosc:String(wartosc)})
      if(q.temat==='dzien'){
        const w=karnety.wejsciaDnia(caly,d,d),t=karnety.terminyDni(caly,d,d).filter(({t})=>!t.odwolany)
        f('Wejścia dziś',w.length);f('Zajęcia dziś',t.length)
        const n=t.find(({t})=>t.od>minuta)?.t
        if(n)f('Najbliższe zajęcia',n.nazwa+' o '+n.godzina+', wolnych miejsc '+n.wolne)
        f('Stanowiska wyłączone',obiekt.stanowiska(k.org).filter(s=>caly.miejsca.includes(s.lokalizacja)&&!s.wycofane&&obiekt.wylaczone(k.org).has(s.id)).length)
      }
      if(q.temat==='wolne'){
        const l=hala.stany(k),r=new Map()
        for(const s of l.filter(s=>s.stan==='wolne'))r.set(s.rodzaj,[...(r.get(s.rodzaj)??[]),s.nazwa])
        for(const n of r.values())f('Wolne teraz',n.slice(0,4).join(', ')+(n.length>4?' i jeszcze '+(n.length-4):''))
        if(!r.size)f('Wolne teraz','żadne stanowisko')
      }
      if(q.temat==='godziny'){
        for(const l of obiekt.lokalizacje(k.org).filter(l=>k.miejsca.includes(l.id)&&!l.zamknieta).slice(0,3)){
          const g=innowacje.polecenia.spokojnaPora[2](k,{lokalizacja:l.id})
          if(g.zaMalo){f(l.nazwa,'za mało danych, dni z ruchem: '+g.dniZDanymi);continue}
          const w=[...g.dni[0].godziny].sort((a,b)=>b.procent-a.procent)[0]
          if(w)f(l.nazwa+', największy ruch dziś',naGodzine(w.h*60)+'–'+naGodzine(w.h*60+60))
          if(g.dni[0].najlepiej!==null)f(l.nazwa+', najspokojniej dziś',naGodzine(g.dni[0].najlepiej*60))
        }
      }
      if(q.temat==='karnety'){const w=centrum.wygasajace(k,7);f('Karnety kończące się w 7 dni',w.length);f('W tym bez następnego',w.filter(x=>!x.nastepny).length)}
      if(q.temat==='serwis'){
        const l=obiekt.sprzet(k.org).filter(s=>s.stan!=='wycofany'&&caly.miejsca.includes(s.lokalizacja)).map(s=>({s,p:utrzymanie.prognoza(k,s)})).filter(x=>x.p.dzien&&x.p.za<=14).sort((a,b)=>a.p.za-b.p.za)
        for(const x of l.slice(0,5))f(x.s.nazwa,'przegląd '+(x.p.za<0?'spóźniony o '+-x.p.za+' dni':'za '+x.p.za+' dni')+', '+x.p.podstawa)
        f('Otwarte zgłoszenia',obiekt.zgloszenia(k.org).filter(z=>z.stan!=='zamkniete'&&caly.miejsca.includes(z.lokalizacja)).length)
      }
      if(q.temat==='zajecia'){const p=centrum.popularnosc(caly,dodajDni(d,-27),d).filter(x=>x.wypelnienie!==null&&x.terminow);for(const x of p.slice(-3).reverse())f('Najmniej osób: '+x.nazwa+' '+x.godzina,x.wypelnienie+'% miejsc');if(p[0])f('Najwięcej osób: '+p[0].nazwa+' '+p[0].godzina,p[0].wypelnienie+'% miejsc')}
      if(q.temat==='trenerzy')for(const t of analiza.prowadzacy(caly,dodajDni(d,-27),d).slice(0,6))f(t.nazwa,'zajęć '+t.zajec+', godzin '+t.godzin+(t.wypelnienie===null?'':', wypełnienie '+t.wypelnienie+'%'))
      if(['zajecia','trenerzy'].includes(q.temat)&&!fakty.length)f('Ostatnie 28 dni','w tym czasie nie było jeszcze zajęć')
      if(q.temat==='przychod'){
        const c={...k,miejsca:obiekt.lokalizacje(k.org).map(l=>l.id)},m=d.slice(0,7),[r,n]=m.split('-').map(Number),p=new Date(Date.UTC(r,n-2,1,12)).toISOString().slice(0,7),dz=Number(d.slice(8)),doP=[p+'-'+d.slice(8),koniecMiesiaca(p)].sort()[0]
        const a=analiza.finanse(c,m+'-01',d).zrealizowane,b=analiza.finanse(c,p+'-01',doP).zrealizowane
        f('Należności netto w tym miesiącu, po '+dz+' dniach',zl(a.naleznosciNetto));f('Poprzedni miesiąc po tylu samo dniach',zl(b.naleznosciNetto));f('Wpłaty w tym miesiącu',zl(a.wplywy))
      }
      if(q.temat==='klub'){
        const w=witryna.dane(k.org),nr=(new Date(d+'T12:00:00Z').getUTCDay()+6)%7
        for(const l of obiekt.lokalizacje(k.org).filter(l=>!l.zamknieta).slice(0,5))f(l.nazwa+(l.adres?', '+l.adres:'')+', dziś',GODZIN(l.otwarte[nr]??[]))
        f('Pierwsza wizyta',w.gosc||'zacznij od recepcji, wystarczy strój i buty na zmianę')
        if(w.telefon)f('Telefon',w.telefon)
        for(const x of witryna.obowiazujace(k.org))f(DOKUMENTY[x.rodzaj],'wersja '+x.nr+' z '+x.od)
      }
      // Własny karnet: ten sam opis, który osoba widzi w „Moje studio”.
      if(q.temat==='mojKarnet'){
        const {wejscia}=karnety.klientOk(k,k.konto),l=karnety.karnety(k.org,k.konto).map(w=>karnety.opisKarnetu(k,w)).filter(c=>['czynny','przyszly','zawieszony'].includes(c.stan))
        for(const c of l.slice(0,4))f('Karnet „'+c.nazwa+'”',(c.stan==='zawieszony'?'zawieszony, po przerwie ':c.stan==='przyszly'?'zacznie się '+dzienSlownie(c.od)+', ':'')+'ważny do '+dzienSlownie(c.do)+(c.wejscia===null?', bez limitu wejść':', zostało '+c.zostalo+' z '+c.wejscia+' wejść'))
        if(!l.length)f('','Nie masz teraz karnetu'+(wejscia?'':'. Zapytaj w recepcji'))
        if(wejscia)f('Pojedyncze wejścia do wykorzystania',wejscia)
      }
      // Trening siłowy: tylko osoba, która pyta, i tylko z klubu, w którym pyta.
      if(q.temat.startsWith('sila')){
        wymagaj(k.ma('sila'),403)
        const x=sila.dlaOsoby(k),p=x.plan
        if(q.temat==='sila'){if(p)objasnij(p).forEach((z,i)=>f(i?'':'Twój plan',z.replace(/\.$/,'')));else f('Twój plan','nie masz jeszcze planu siłowego w tym klubie, a gotowe treningi znajdziesz w „Siła”')}
        if(q.temat==='silaWyniki'){
          const o=x.historia[0]
          if(!o)f('Wyniki','nie ma jeszcze treningu siłowego zapisanego w tym klubie')
          else{f('Ostatni raz',o.dzien+', serie: '+o.podsumowanie.serii);for(const c of o.sesja.cwiczenia.slice(0,4))f(c.nazwa,serie(c.serie))}
          for(const r of x.rekordy.filter(r=>r.ciezar).sort((a,b)=>b.ciezar.wartosc-a.ciezar.wartosc).slice(0,3))f('Najwięcej: '+r.nazwa,kg(r.ciezar.wartosc)+' × '+r.ciezar.powt+', '+r.ciezar.dzien)
        }
        if(q.temat==='silaZmiany'){
          for(const y of x.propozycje.slice(0,5))f(y.nazwa,(y.co==='dodaj'?'proponuję '+kg(y.kg)+' zamiast '+kg(y.teraz):y.co==='lzej'?'proponuję lżej, '+kg(y.kg):'zostań przy '+kg(y.kg))+'. '+y.powod.replace(/\.$/,''))
          if(!x.propozycje.length)f('Propozycje','potrzebuję choć jednego zapisanego treningu z Twojego planu')
          else f('Decyzja','Twoja, w „Siła”. Nic nie zmieniam sam')
        }
        if(q.temat==='silaKiedy'){
          const l=x.bieg.filter(b=>b.ocena==='dobry').slice(0,2),zle=x.bieg.find(b=>b.ocena==='slaby')
          if(!p)f('Siła','nie masz jeszcze planu siłowego w tym klubie')
          for(const b of l)f('Dobry dzień',b.dzien+'. '+b.powod.replace(/\.$/,''))
          if(zle)f('Lepiej nie',zle.dzien+'. '+zle.powod.replace(/\.$/,''))
        }
      }
      if(q.temat==='mojDzien'){
        const l=karnety.terminyDni(k,d,d).filter(({t})=>t.prowadzacy===k.konto&&!t.odwolany)
        f('Twoje zajęcia dziś',l.length)
        for(const {t,z} of l.slice(0,6))f(t.godzina+' '+t.nazwa,'zapisanych '+z.lista.length+', wolnych miejsc '+t.wolne+(t.kolejka?', w kolejce '+t.kolejka:''))
      }
      let propozycja=null
      if(q.temat==='miejsce'){
        const dz=dzienOk(q.dzien),od=naMinuty(q.od),okno={od,do:od+liczba(q.minuty,15,240)}
        zListy(q.rodzaj,RODZAJE_STANOWISK);wymagaj(od%15===0&&q.minuty%15===0&&(dz>d||dz===d&&okno.od>=minuta-15),400,'Rezerwacja zaczyna się co kwadrans, w przyszłości.')
        const l=obiekt.stanowiska(k.org).filter(s=>!s.wycofane&&s.rodzaj===q.rodzaj&&k.miejsca.includes(s.lokalizacja)),s=l.find(s=>!karnety.rezerwacjaMozliwa(k,s,dz,okno))
        if(s)propozycja={stanowisko:s.id,nazwa:s.nazwa,dzien:dz,od:naGodzine(od),minuty:q.minuty}
        f('Stanowisk tego rodzaju',l.length)
      }
      if(q.temat==='termin'){
        const od=q.dzien?dzienOk(q.dzien):d,doDnia=q.dzien?od:dodajDni(d,13),slowa=tekst(q.nazwa??'',60,0).toLocaleLowerCase('pl').split(/\s+/).filter(s=>s.length>3).map(s=>s.slice(0,Math.max(4,s.length-2)))
        const l=(od<d?[]:karnety.polecenia.kalendarz[2](k,{od,do:doDnia})).filter(z=>!z.odwolany&&!z.zapisany&&(z.data>d||z.od>minuta)),pasuje=z=>slowa.some(s=>z.nazwa.toLocaleLowerCase('pl').includes(s)),w=(slowa.length?l.filter(pasuje):q.dzien?l:[]).filter(z=>!q.od||z.godzina===q.od),z=w.find(z=>z.wolne>0)
        // Nazwa albo godzina, której tego dnia nie ma: człowiek dostaje listę, a nie inne zajęcia pod przyciskiem.
        if(!z&&q.dzien&&l.length)f('Tego dnia',l.slice(0,6).map(z=>z.nazwa+' o '+z.godzina).join(', '))
        if(z)propozycja={zajecia:z.id,cykl:z.cykl,nazwa:z.nazwa,dzien:z.data,od:z.godzina,wolne:z.wolne}
        f('Pasujących terminów',w.length)
      }
      return {temat:q.temat,dzien:d,fakty,...(propozycja?{propozycja}:{}),...(q.temat==='przychod'?{symulacja:true}:{})}
    }],
    // Wiesław w panelu: jedno zdanie na dziś i pytania, na które na pewno umie odpowiedzieć.
    wieslaw:['WMRTZ','wieslaw',(k,q)=>{
      pola(q)
      const fakty=t=>polecenia.asystent[2](k,{temat:t}).fakty,w=(t,co)=>fakty(t).find(x=>x.co===co)?.wartosc,miejsce={Z:'klient',T:'trener',W:'wlasciciel'}[k.kim]??'obsluga',{dzien:d,minuta}=wPolsce(zegar())
      const pytania={Z:[...(k.ma('sila')?['Wyjaśnij mój plan siłowy','Jakie mam wyniki na siłowni?','Kiedy zrobić siłę?']:[]),'Jakie są godziny otwarcia klubu?'],T:['Ile osób mam dziś na zajęciach?','Jaki jest regulamin klubu?'],W:['Ile osób było dziś?','Które zajęcia mają najmniej osób?','Jakie obłożenie mają trenerzy?','Które urządzenia wymagają serwisu?'],obsluga:['Ile osób było dziś?','Które karnety wygasają?','Jaka jest wolna bieżnia?']}[miejsce==='obsluga'?'obsluga':k.kim]
      const s=wieslaw.mow(k.org,miejsce,()=>{
        const z=[]
        if(k.kim==='Z'){
          const n=karnety.terminyDni(k,d,d).filter(({z:x,t})=>!t.odwolany&&x.lista.includes(k.konto)&&t.od>minuta)[0]?.t,plan=k.plan?.()??[]
          if(n)z.push('Dziś o '+n.godzina+' masz '+n.nazwa+'.')
          if(plan[0])z.push('W planie biegu: '+plan[0].opis+'.')
          if(k.ma('sila')){const x=sila.dlaOsoby(k),wiecej=x.propozycje.filter(p=>p.co==='dodaj').length;if(wiecej)z.push('Na siłowni możesz dołożyć ciężaru. Propozycje czekają w „Siła”.');else if(x.plan&&x.bieg[0]?.ocena==='dobry')z.push('To dobry dzień na siłę.')}
          return z.length?{tekst:z.join(' '),stan:'motywowanie'}:{tekst:'Na dziś nic nie masz zapisane. Wolne miejsca znajdziesz w kalendarzu.',stan:'mowienie'}
        }
        if(k.kim==='T'){const l=karnety.terminyDni(k,d,d).filter(({t})=>t.prowadzacy===k.konto&&!t.odwolany),n=l.find(({t})=>t.od>minuta);return {tekst:l.length?'Prowadzisz dziś zajęcia: '+l.length+'.'+(n?' Najbliższe o '+n.t.godzina+', '+n.t.nazwa+', zapisanych '+n.z.lista.length+'.':' Na dziś to już wszystko.'):'Nie prowadzisz dziś zajęć.',stan:'mowienie'}}
        z.push('Wejścia dziś: '+w('dzien','Wejścia dziś')+'.')
        const nast=w('dzien','Najbliższe zajęcia'),wyl=Number(w('dzien','Stanowiska wyłączone'));if(nast)z.push('Najbliższe zajęcia: '+nast+'.')
        if(wyl)z.push('Wyłączone stanowiska: '+wyl+'.')
        if(k.kim!=='R'&&k.ma('serwis')){const o=Number(w('serwis','Otwarte zgłoszenia'));if(o)z.push('Otwarte zgłoszenia: '+o+'.')}
        const wyg=Number(w('karnety','W tym bez następnego'));if(wyg)z.push('W tym tygodniu bez następnego karnetu zostaje: '+wyg+'.')
        return {tekst:z.join(' '),stan:'wyjasnianie'}
      })
      return s?{...s,pytania}:null
    }]
  }
  return {polecenia}
}
