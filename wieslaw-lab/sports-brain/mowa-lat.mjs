// Zdania Wiesława o latach. Dostają gotowy wynik Sports Brain III i układają z niego zwykłą polszczyznę; niczego nie liczą i nie zaokrąglają.
// Każda liczba to dosłowny „zapis” z wyniku (znak różnicy zamienia się w słowo „więcej” albo „mniej”). Hipoteza zawsze stoi przy słowie „możliwe”,
// brak informacji jest nazwany. Gdy zdanie nie przejdzie śladu liczb, most oddaje zdanie Cloud II.
const MIES=['styczniu','lutym','marcu','kwietniu','maju','czerwcu','lipcu','sierpniu','wrześniu','październiku','listopadzie','grudniu']
const DNIA=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia']
export const miesiacSlowem=m=>MIES[+m.slice(5,7)-1]+' '+m.slice(0,4)
export const dataSlowem=d=>+d.slice(8)+' '+DNIA[+d.slice(5,7)-1]+' '+d.slice(0,4)
const duza=t=>t[0].toUpperCase()+t.slice(1),bez=z=>String(z).replace(/^[+−-]/,'')
const wynikZ=w=>{const m=new Map((w.liczby??[]).filter(l=>l.wartosc!==null&&l.wartosc!==undefined).map(l=>[l.nazwa,l]));return {z:n=>m.get(n)?.zapis??null,v:n=>m.get(n)?.wartosc??null,nazwy:[...m.keys()]}}
const braki=w=>(w.twierdzenia??[]).filter(t=>t.rodzaj==='brak').map(t=>t.tresc)
const hipotezy=w=>(w.twierdzenia??[]).filter(t=>t.rodzaj==='hipoteza').map(t=>t.tresc.replace(/^możliwe wyjaśnienie: /,'').replace(/; to współwystępuje.*$/,''))
const biegow=n=>{const d=Math.abs(n)%10,s=Math.abs(n)%100;return Math.abs(n)===1?'bieg':d>=2&&d<=4&&!(s>=12&&s<=14)?'biegi':'biegów'}
const nazwaOkresu=o=>o.rodzaj==='rok'?'W '+o.nazwa+' roku':o.rodzaj==='sezon'?'W sezonie '+o.nazwa:o.rodzaj==='ostatnie'?'Przez '+o.nazwa:'Od '+dataSlowem(o.od)+' do '+dataSlowem(o.do)
const SKALA={rok:['W tym roku','rok temu o tej porze','tamten rok'],sezon:['W tym sezonie','w poprzednim sezonie do tego samego dnia','poprzedni sezon'],ostatnie365:['Przez ostatnie 365 dni','przez wcześniejsze 365 dni','wcześniejszy rok']}
const obcietyDziennik=w=>braki(w).some(b=>/^dziennik zaczyna się/.test(b))
const ZDANIA={
  okres_podsumowanie(w,{z,v},glos){
    const o=w.wejscie.okres,cz=[nazwaOkresu(o)+' wyszło '+z('dystans')+' i '+z('biegi')+' '+biegow(v('biegi'))+'.']
    if(glos)return cz
    if(z('czas biegu'))cz.push('To '+z('czas biegu')+' biegania.')
    if(z('najdłuższy bieg'))cz.push('Najdłuższy bieg: '+z('najdłuższy bieg')+'.')
    if(v('starty')>0)cz.push('Starty: '+z('starty')+'.')
    if(v('korekty po zamknięciu okresu')>0||v('wpisy dopisane po zamknięciu okresu')>0)cz.push('Już po końcu tego okresu coś w dzienniku dopisano albo poprawiono (dopisane: '+z('wpisy dopisane po zamknięciu okresu')+', poprawione: '+z('korekty po zamknięciu okresu')+'), więc dawne podsumowanie mogło mieć inną liczbę.')
    return cz
  },
  lata_porownanie(w,{z,v,nazwy},glos){
    const [t,p]=SKALA[w.wejscie.skala],d=v('różnica: dystans'),cz=[]
    if(!z('teraz: dystans')||!z('wcześniej: dystans'))return null
    cz.push(t+' masz '+z('teraz: dystans')+', '+p+' było '+z('wcześniej: dystans')+(d===0?', czyli tyle samo.':', czyli '+bez(z('różnica: dystans'))+(d>0?' więcej.':' mniej.')))
    if(!glos){
      const b=v('różnica: biegi');if(b!==null)cz.push(b===0?'Liczba biegów taka sama: '+z('teraz: biegi')+'.':'Biegów '+(b>0?'więcej':'mniej')+': '+z('teraz: biegi')+' wobec '+z('wcześniej: biegi')+'.')
      for(const n of nazwy.filter(n=>n.startsWith('różnica: najlepszy start '))){const x=n.slice(25);cz.push('Najlepszy start na '+x+': '+z('teraz: najlepszy start '+x)+(v(n)===0?', tak samo jak wcześniej.':', '+(v(n)<0?'szybciej':'wolniej')+' o '+bez(z(n))+'.'))}
      if(obcietyDziennik(w))cz.push('Uwaga: dziennik nie obejmuje całego wcześniejszego okresu, więc różnica może wynikać z braku zapisów, a nie z biegania.')
    }
    cz.push(glos?'Czy lepszy, zależy od celu.':'Czy lepszy? To zależy, o co Ci chodziło, a tego w danych nie ma.');return cz
  },
  lata_regularnosc(w,{z,v},glos){
    const [t,p]=SKALA[w.wejscie.skala],u=v('zmiana: udział tygodni z biegiem');if(!z('teraz: udział tygodni z biegiem')||!z('wcześniej: udział tygodni z biegiem'))return null
    const cz=[t+' biegasz w '+z('teraz: udział tygodni z biegiem')+' tygodni, '+p+' było '+z('wcześniej: udział tygodni z biegiem')+(u===0?'. Bez zmiany.':u>0?'. Regularniej.':'. Mniej regularnie.')]
    if(!glos){cz.push('Najdłuższa przerwa: '+z('teraz: najdłuższa przerwa')+' teraz, '+z('wcześniej: najdłuższa przerwa')+' wcześniej.');if(obcietyDziennik(w))cz.push('Dziennik nie obejmuje całego wcześniejszego okresu.');cz.push('Tydzień bez zapisu nie musi być tygodniem bez biegania.')}
    return cz
  },
  lata_strata(w,{z,v},glos){
    const n=(w.twierdzenia??[]).map(t=>/^największy niedobór wobec planu: (\d{4}-\d{2})$/.exec(t.tresc)?.[1]).find(Boolean),s=(w.twierdzenia??[]).map(t=>/^miesiąc o najmniejszym dystansie: (\d{4}-\d{2})$/.exec(t.tresc)?.[1]).find(Boolean),cz=[]
    if(n&&v('największy niedobór wobec planu')>0){cz.push('Najwięcej uciekło w '+miesiacSlowem(n)+': '+z('największy niedobór wobec planu')+' mniej niż w planie'+(glos?'.':' ('+z('największy niedobór wobec planu: dystans wykonany')+' z '+z('największy niedobór wobec planu: dystans planu')+').'))}
    else if(s&&z('najsłabszy miesiąc: dystans'))cz.push('Najsłabiej było w '+miesiacSlowem(s)+': '+z('najsłabszy miesiąc: dystans')+', a typowy ma '+z('typowy miesiąc: dystans')+'.')
    else return null
    const pr=(w.twierdzenia??[]).map(t=>/^najdłuższa przerwa w zapisach: (\S+) – (\S+)$/.exec(t.tresc)).find(Boolean)
    if(pr&&!glos)cz.push('Najdłuższa przerwa w zapisach trwała '+z('najdłuższa przerwa')+', od '+dataSlowem(pr[1])+' do '+dataSlowem(pr[2])+'.')
    cz.push((w.twierdzenia??[]).some(t=>/zgłoszona niedostępność/.test(t.tresc))?'W tym czasie masz zgłoszoną niedostępność.':'Dlaczego, tego w danych nie ma.')
    if(!glos)cz.push('To kilometry, nie forma: formy z dziennika tak się nie policzy.')
    return cz
  },
  lata_wolniej(w,{z,v},glos){
    const k=w.kierunek,h=hipotezy(w),cz=[];if(!k||!z('teraz: tempo biegów spokojnych'))return null
    const para=z('teraz: tempo biegów spokojnych')+' teraz, '+z('wcześniej: tempo biegów spokojnych')+' wcześniej'
    if(k==='wolniej'){cz.push('Tak, spokojne biegi są wolniejsze: '+para+'.');cz.push(h.length?(h.length>1&&!glos?'Możliwe wyjaśnienia: ':'Możliwe wyjaśnienie: ')+(glos?h.slice(0,1):h).join('; ')+'. To zbieżność w danych, nie dowód.':'W danych nie widzę niczego, co by to tłumaczyło.')}
    else cz.push((k==='szybciej'?'Dane mówią co innego: spokojne biegi są szybsze, ':'Dane tego nie potwierdzają: spokojne biegi idą praktycznie tak samo, ')+para+'.')
    if(!glos){if(z('zmiana wobec roku wcześniej')){const r=v('zmiana wobec roku wcześniej');cz.push(r===0?'Wobec tych samych tygodni rok temu bez różnicy.':'Wobec tych samych tygodni rok temu '+(r>0?'wolniej':'szybciej')+' o '+bez(z('zmiana wobec roku wcześniej'))+'.')}
      const nie=braki(w).map(b=>/^nie da się porównać (\S+):/.exec(b)?.[1]).filter(Boolean);cz.push((nie.length?'Nie porównam '+(nie.length>1?nie.slice(0,-1).join(', ')+' ani '+nie.at(-1):nie[0])+', bo brakuje pomiarów. ':'')+'O śnie i samopoczuciu One nic nie wie.')}
    return cz
  },
  lata_rekord(w,{z,v},glos){
    if(!z('start: czas')||!w.werdykt)return null
    const cz=[duza(w.werdykt)+': '+z('start: czas')+(z('różnica wobec poprzedniego najlepszego')?', '+(v('różnica wobec poprzedniego najlepszego')<0?'szybciej':'wolniej')+' od poprzedniego najlepszego o '+bez(z('różnica wobec poprzedniego najlepszego')):'')+'.']
    const tr=v('różnica wobec najlepszego na tej trasie'),t=(w.twierdzenia??[]).map(x=>x.tresc)
    const og=v('różnica wobec poprzedniego najlepszego')
    if(tr!==null&&tr<0&&og>0)cz.push('Za to na trasie o tej samej nazwie nigdy nie było szybciej: zysk '+bez(z('różnica wobec najlepszego na tej trasie'))+'.')
    else if(tr!==null)cz.push('Na trasie o tej samej nazwie też '+(tr<0?'szybciej, o '+bez(z('różnica wobec najlepszego na tej trasie'))+', więc sama trasa tego nie tłumaczy.':'nie było szybciej niż wcześniej.'))
    else cz.push('Na tej samej trasie nie mam wcześniejszego startu, więc wpływu trasy nie rozstrzygnę.')
    if(!glos){const war=t.find(x=>/^warunki obu startów/.test(x));if(war)cz.push(duza(war)+'.');for(const x of hipotezy(w))cz.push('Możliwe: '+x+'.');cz.push('To rekord z dziennika One; wyników spoza niego nie znam.')}
    return cz
  },
  lata_postep(w,{z,v,nazwy},glos){
    if(!w.werdykt)return null
    const cz=[duza(w.werdykt)+'.'],st=nazwy.filter(n=>n.startsWith('różnica: najlepszy start ')).slice(0,glos?1:3).map(n=>[n.slice(25),n]),t=v('zmiana tempa biegów spokojnych')
    for(const [x,n] of st)cz.push(x+': '+z('ostatnie 365 dni: najlepszy start '+x)+(v(n)===0?', tak samo.':', '+(v(n)<0?'szybciej':'wolniej')+' o '+bez(z(n))+'.'))
    if(t!==null&&(!glos||!st.length))cz.push('Spokojne biegi '+(t===0?'w tym samym tempie co rok temu.':(t<0?'szybsze':'wolniejsze')+' niż rok temu o '+bez(z('zmiana tempa biegów spokojnych'))+'.'))
    if(!glos){if(braki(w).some(b=>/^nie ma tętna/.test(b)))cz.push('Tętna nie mam, więc nie wiem, ile Cię to kosztuje.');if(!st.length)cz.push('Startów do porównania nie ma.');cz.push('Czy to postęp w stronę Twojego celu, powiesz mi już Ty.')}
    return cz
  }
}
export const MOWI_O_LATACH=Object.keys(ZDANIA)
export function mowaLat(wynik,{glos=false}={}){
  const f=ZDANIA[wynik?.funkcja];if(!f||!['policzone','czesciowe'].includes(wynik.stan))return null
  try{const cz=f(wynik,wynikZ(wynik),glos),t=cz?.filter(Boolean).join(' ');return t&&!/null|undefined|NaN/.test(t)?t:null}catch{return null}
}
