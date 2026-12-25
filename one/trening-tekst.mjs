import {sprawdzBudowe,czasSlowem,dystansSlowem} from './trening.mjs'

// Trening zapisany słowami zamieniony na budowę. Bez modeli i bez sieci: stałe reguły, które można przeczytać i sprawdzić.
// Czego reguły nie rozumieją, trafia do „niezrozumiane” dosłownie. Każde domyślenie się stoi w „zalozenia”. Nic nie znika po cichu.
const L='(\\d+(?:[.,]\\d+)?)',liczba=t=>Number(String(t).replace(',','.'))
const JED={km:['m',1000],m:['m',1],h:['s',3600],min:['s',60],s:['s',1]}
const jednostka=t=>/^km|^kilom/.test(t)?'km':/^(?:min|['’′])/.test(t)?'min':/^(?:s|["”″])/.test(t)?'s':/^(?:h|g)/.test(t)?'h':'m'
const U='(km\\b|kilometr[a-zóąęłńśźż]*|metr[a-zóąęłńśźż]*|minut[a-z]*|min\\b\\.?|m\\b(?!in)|sekund[a-z]*|sek\\b\\.?|s\\b|godzin[a-z]*|godz\\b\\.?|h\\b|[\'’′]|["”″])'
const RODZAJ=[['Rozgrzewka',/\brozgrzew[a-zę]*/],['Schłodzenie',/\bschłodz[a-z]*|\bwyciszeni[a-z]*/],['Przebieżka',/\bprzebież[a-zeę]*/],['Rytm',/\brytm[a-zy]*/],['Podbieg',/\bpodbieg[a-zi]*|\bpod górę/],['Zbieg',/\bzbieg[a-zi]*|\bw dół\b/],
  ['Marsz',/\bmarsz[a-zu]*|\bspacer[a-zu]*/],['Trucht',/\btrucht[a-zuem]*/],['Przerwa',/\bpostoj[a-zu]*|\bpostój|\bw miejscu\b|\bbiern[a-ząe]*/],['Fartlek',/\bfartlek[a-zu]*/],
  ['Progresja',/\bprogres[a-zjiyę]*|\bnarastając[a-zoy]*|\bbnp\b/],['Spokojny',/\bspokojn[a-zieyąo]*|\bwoln[a-ziyeo]*|\blekk[a-zioe]*|\bluźn[a-zioe]*|\bwybiegani[a-zeu]*|\bdług[a-zieo]* bieg[a-zu]*|\beasy\b|\bbc1\b|\bwb1\b|\bos\b/],
  ['Ciągły',/\bciągł[a-zyego]*|\bprogow[a-zymo]*|\bbc2\b|\bbc3\b|\bwb2\b|\bwb3\b|\btempow[a-zyo]*/],['Interwał',/\binterwał[a-zuyó]*|\bszybk[a-zioe]*|\bmocn[a-zoe]*|\bodcin[a-zeku]*/],['Bieg',/\bbieg[a-zu]*/]]
const SLOWA=/^(?:po|w|na|i|a|z|ze|do|oraz|każd[yea]|razy|łącznie|potem|następnie|między|powtórzeniami|powtórzeniach|odcinkami|seriami|biegu|biegiem|jako|ok|około|tempo|tempem|tętno|przerwa|przerwy|przerwie|odpoczynek|p|przer|odp|w tym)$/

const poziom0=(t,znaki)=>{
  const l=[];let n=0,od=0
  for(let i=0;i<t.length;i++){
    if(t[i]==='(')n++
    else if(t[i]===')')n--
    else if(!n&&znaki(t,i)){l.push(t.slice(od,i));od=i+1}
  }
  return [...l,t.slice(od)].map(x=>x.trim()).filter(Boolean)
}
export function czytajTrening(tekst){
  const zalozenia=[],niezrozumiane=[],zaloz=t=>{if(!zalozenia.includes(t))zalozenia.push(t)},nie=t=>niezrozumiane.push(t.trim())
  const cytaty=[]
  let t=String(tekst??'').replace(/„([^”]{1,120})”/g,(_,u)=>'„'+(cytaty.push(u.trim())-1)+'”').toLowerCase().replace(/[–—−‑]/g,'-').replace(/\[/g,'(').replace(/\]/g,')').replace(/(\d)\s*[x×*]\s*(?=[\d(])/g,'$1 × ').replace(/\brazy\s*(?=[\d(])/g,'× ').replace(/\s+/g,(s)=>s.includes('\n')?'\n':' ').trim()
  if(!t||t.length>1000)return {budowa:null,zalozenia,niezrozumiane:t?['Tekst jest za długi.']:[],ok:false}
  if((t.match(/\(/g)??[]).length!==(t.match(/\)/g)??[]).length)return {budowa:null,zalozenia,niezrozumiane:['Brakuje nawiasu.'],ok:false}
  t=t.replace(/([^\s,;+(/])\s+(?=(?:p\.\s*\d|przer\.|przerw[ay]\b|odp\.|odpoczynek\b))/g,'$1, ')
  t=t.replace(/(?:,\s*)?\b(?:a potem|potem|następnie|na koniec|na końcu|po czym)\b/g,' + ')

  // Długość: „1 h 20 min”, „1:30”, „400 m”, „90 s”. Zwraca wynik i resztę tekstu.
  function dlugosc(s,{zegar=true}={}){
    const zloz=new RegExp('^\\s*'+L+'\\s*(h|godz\\.?|godzin[a-z]*|min\\.?|minut[a-z]*|[\'’′])\\s*(\\d{1,2})\\s*(?:(min|m\\b|minut[a-z]*|s\\b|sek\\.?|sekund[a-z]*|["”″])|(?![\\d:.,]))').exec(s)
    if(zloz&&Number.isInteger(liczba(zloz[1]))){const a=jednostka(zloz[2])==='h'?3600:60;return {sekundy:liczba(zloz[1])*a+Number(zloz[3])*(a===3600?60:1),reszta:s.slice(zloz[0].length)}}
    const hm=/^\s*(\d{1,2}):([0-5]\d)\s*h\b/.exec(s)
    if(hm)return {sekundy:(Number(hm[1])*60+Number(hm[2]))*60,reszta:s.slice(hm[0].length)}
    const z=zegar&&/^\s*(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)(?!\s*(?:-|\/\s*km))(?:\s*(?:min|h)\b)?/.exec(s)
    if(z)return {sekundy:(Number(z[1]??0)*60+Number(z[2]))*60+Number(z[3]),reszta:s.slice(z[0].length)}
    const w=new RegExp('^\\s*'+L+'\\s*'+U).exec(s)
    if(!w)return null
    const [co,ile]=JED[jednostka(w[2])],n=Math.round(liczba(w[1])*ile)
    return n>0?{[co==='m'?'metry':'sekundy']:n,reszta:s.slice(w[0].length)}:null
  }
  const znajdzDlugosc=s=>{
    for(let i=0;i<s.length;i++)if(/\d/.test(s[i])&&!/[\d:.,-]/.test(s[i-1]??' ')){const d=dlugosc(s.slice(i));if(d)return {...d,przed:s.slice(0,i)}}
    return null
  }
  const sek=x=>{const p=x.split(':').map(Number);return p.length===3?p[0]*3600+p[1]*60+p[2]:p[0]*60+p[1]}
  // Intensywność. Każda reguła zabiera swój fragment, żeby reszta mogła zostać pokazana jako niezrozumiana.
  function cel(s,k){
    let c=null
    const wez=(re,f)=>{if(c)return;const w=re.exec(s);if(!w)return;const x=f(w);if(x){c=x;s=s.slice(0,w.index)+' '+s.slice(w.index+w[0].length)}}
    const para=(miara,f=liczba)=>w=>{const a=f(w[1]),b=w[2]?f(w[2]):a;return {miara,od:Math.min(a,b),do:Math.max(a,b)}}
    const Z='(\\d{1,2}:[0-5]\\d(?::[0-5]\\d)?)',N='(\\d+(?:[.,]\\d+)?)',R='(?:\\s*-\\s*'
    wez(new RegExp('(?:tempo|tempem)?\\s*od\\s*'+Z+'\\s*(?:\\/\\s*km)?\\s*(?:do|→|->)\\s*'+Z+'(?:\\s*(?:min)?\\s*\\/\\s*km)?'),w=>({miara:'tempo',od:sek(w[1]),do:sek(w[2]),zmiana:true}))
    wez(/(tempo|tętno|moc|prędkość|rpe|strefa|kadencja)\s*od\s*(\d+(?:[.,]\d+)?)\s*do\s*(\d+(?:[.,]\d+)?)(?:\s*(?:w|km\/h)(?![a-ząćęłńóśźż]))?/,w=>w[1]==='tempo'?null:{miara:({'tętno':'tetno',moc:'moc','prędkość':'predkosc',rpe:'rpe',strefa:'strefa',kadencja:'kadencja'})[w[1]],od:liczba(w[2]),do:liczba(w[3]),zmiana:true})
    wez(new RegExp('(?:w tempie|tempo|tempem|@|po|w)?\\s*'+Z+R+Z+')?\\s*(?:min)?\\s*\\/\\s*km'),para('tempo',sek))
    wez(new RegExp('(?:w tempie|tempo|tempem|@)\\s*'+Z+R+Z+')?'),para('tempo',sek))
    wez(new RegExp(N+R+N+')?\\s*km\\/h'),para('predkosc'))
    wez(new RegExp('(?:(?:tętno|tętnie|hr|puls)\\s*)'+N+R+N+')?(?:\\s*(?:ud(?:\\/min)?|bpm))?(?!\\s*%)'),para('tetno'))
    wez(new RegExp(N+R+N+')?\\s*(?:bpm|ud\\/min)'),para('tetno'))
    wez(new RegExp(N+R+N+')?\\s*%\\s*(?:prędkości progowej|tempa progowego|tempa progu|progu|t10)'),para('procentTempa'))
    wez(new RegExp(N+R+N+')?\\s*%\\s*(?:tętna progowego|lthr)'),para('procentTetna'))
    wez(new RegExp(N+R+N+')?\\s*%\\s*(?:mocy progowej|ftp)'),para('procentMocy'))
    wez(new RegExp('(?:moc\\s*)?'+N+R+N+')?\\s*(?:w|wat[a-zów]*)(?![a-ząćęłńóśźż])'),para('moc'))
    wez(new RegExp('kadencj[aeią]\\s*'+N+R+N+')?'),para('kadencja'))
    wez(new RegExp('rpe\\s*'+N+R+N+')?(?:\\s*\\/\\s*10)?'),para('rpe'))
    wez(/(?:w\s*)?(?:stref[aeyią]*\s*|\bz)([1-5])(?:\s*-\s*(?:z)?([1-5]))?\b/,para('strefa'))
    wez(/(?:w\s*)?\b([1-5])\.?(?:\s*-\s*([1-5]))?\.?\s*stref[aeyią]*/,para('strefa'))
    // „po 78-80 s”, „w 3:40-3:45”: czas całego odcinka. Gdy to niemożliwe, tekst mówi o tempie.
    const naOdcinek=(a,b)=>{
      if(!k.metry)return null
      const ok=x=>x/k.metry*1000>=120&&x/k.metry*1000<=900
      if(ok(a)&&ok(b))return {miara:'czas',od:Math.min(a,b),do:Math.max(a,b)}
      if([a,b].every(x=>x>=120&&x<=900)){zaloz('„'+czasSlowem(a)+'” przy '+dystansSlowem(k.metry)+' to tempo na kilometr, bo jako czas odcinka nie jest możliwe.');return {miara:'tempo',od:Math.min(a,b),do:Math.max(a,b)}}
      return null
    }
    wez(new RegExp('(?:\\bpo|\\bw|\\bw czasie|\\bna)\\s*'+Z+R+Z+')?(?:\\s*min\\b)?'),w=>naOdcinek(sek(w[1]),sek(w[2]??w[1])))
    wez(/(?:\bpo|\bw|\bw czasie|\bna)\s*(\d+)(?:\s*-\s*(\d+))?\s*(?:s\b|sek\b\.?|sekund[a-z]*|["”″])/,w=>naOdcinek(Number(w[1]),Number(w[2]??w[1])))
    wez(/(?:\bpo|\bw)\s*(\d+)(?:\s*-\s*(\d+))?(?!\s*[\d:%a-z])/,w=>{const x=naOdcinek(Number(w[1]),Number(w[2]??w[1]));if(x)zaloz('Liczby bez jednostki po „po” czytam jako sekundy.');return x})
    wez(/\bna samopoczucie\b|\bswobodn[a-z]*\b|\bdowoln[a-z]*\b/,()=>({miara:'samopoczucie'}))
    return {c,s}
  }
  const rodzaj=s=>{
    const jest=[]
    for(const [n,re] of RODZAJ){const w=re.exec(s);if(w){jest.push([n,w[0]]);s=s.slice(0,w.index)+' '+s.slice(w.index+w[0].length)}}
    return {n:jest.find(x=>x[0]!=='Bieg')?.[0]??jest[0]?.[0]??null,slowa:jest.map(x=>x[1]),s}
  }
  const resztki=(s,skad)=>{
    const w=s.replace(/[„”"().,:;/@+-]/g,' ').split(/\s+/).filter(x=>x&&!SLOWA.test(x))
    if(w.length)nie(w.join(' ')===skad.trim()?skad:w.join(' '))
  }
  function krok(s,{domyslny='Bieg',przerwa=false}={}){
    const caly=s
    let uwagi=null
    s=s.replace(/„([^”]{1,120})”/,(_,u)=>{uwagi=cytaty[u]??null;return ' '})
    const goly=new RegExp('^\\s*(\\d{3,5})(?![\\d:.,%-])(?!\\s*'+U+')').exec(s)
    s=s.replace(/\b(?:w )?temp(?:ie|em|o)\s+(startow[a-z]*|(?:pół)?maraton[a-zu]*|(?:na )?(?:5|10|15) km)(?![a-z:\/])/,(_,x)=>{uwagi??='tempo '+x;zaloz('„tempo '+x+'” zapisuję słowami, bo tekst nie podaje liczby.');return ' '})
    let d=goly?null:znajdzDlugosc(s)
    if(goly&&!przerwa){
      const n=Number(goly[1])
      if(n>=100){d={metry:n,przed:'',reszta:s.slice(goly[0].length)};zaloz('Liczbę '+n+' bez jednostki czytam jako metry.')}
    }
    if(!d){nie(caly);return null}
    const k=d.metry?{rodzaj:domyslny,metry:d.metry}:{rodzaj:domyslny,sekundy:d.sekundy},r0=cel(' '+d.przed+' '+d.reszta+' ',k),r=rodzaj(r0.s)
    // Słowo „tempo” z liczbą jest już intensywnością. Samo oznacza bieg ciągły.
    if(!r.n&&!r0.c&&/\btempo\b/.test(r.s)){r.n='Ciągły';r.s=r.s.replace(/\btempo\b/,' ')}
    if(przerwa)k.rodzaj=['Trucht','Marsz','Przerwa'].includes(r.n)?r.n:k.metry||r.n==='Spokojny'?'Trucht':'Przerwa'
    else if(r.n)k.rodzaj=r.n
    if(przerwa&&!r.n)zaloz(k.metry?'Przerwę na dystans czytam jako trucht.':'Przerwę bez podanej formy czytam jako postój, bez dystansu.')
    if(k.rodzaj==='Przerwa'&&k.metry){nie(caly);return null}
    if(r0.c&&k.rodzaj!=='Przerwa')k.cel=r0.c
    const zakres=r.slowa.find(x=>/^(bc|wb)\d/.test(x))
    if(zakres&&!uwagi)uwagi=zakres.toUpperCase()
    if(uwagi)k.uwagi=uwagi
    resztki(r.s,caly)
    return k
  }
  const PRZERWA=/^(?:p\.?\s*(?=\d)|przer\.?\s|przerw[a-zyęie]*|odp\.?\s|odpoczyn[a-zeku]*|r\s*=?\s*(?=\d))/
  // Człon: krok, powtórzenia albo powtórzenia grupy, z dopowiedzeniami po przecinkach.
  function czlon(s,domyslny='Bieg'){
    const przed=/^([a-ząćęłńóśźż ]+?)\s*:?\s+(\d{1,3}\s*×.*)$/s.exec(s)
    if(przed){
      const r=rodzaj(przed[1])
      if(r.n){resztki(r.s,przed[1]);const l=czlon(przed[2]);for(const k of l[0]?.kroki??[])if(k.rodzaj==='Interwał')k.rodzaj=r.n;return l}
    }
    const powt=/^(\d{1,3})\s*×\s*/.exec(s)
    if(powt){
      const n=Number(powt[1]);let reszta=s.slice(powt[0].length),kroki
      if(reszta[0]==='('){
        let g=0,i=0
        for(;i<reszta.length;i++){if(reszta[i]==='(')g++;if(reszta[i]===')'&&!--g)break}
        kroki=lista(reszta.slice(1,i),'Interwał');reszta=reszta.slice(i+1).replace(/^\s*,?\s*/,',')
      }else{
        const cz=poziom0(reszta,(t,i)=>t[i]===','&&!(/\d/.test(t[i-1]??'')&&/\d/.test(t[i+1]??'')))
        const kr=/^(\d{1,4})\s*\/\s*(\d{1,4})\s*(s\b|sek\b|min\b|m\b|["”″'’′])?(.*)$/.exec(cz[0]),dwa=/^(.*\d.*?[a-ząćęłńóśźż'"].*?)\s*\/\s*(\d.*)$/.exec(cz[0].replace(/\/\s*km\b/g,'∕km'))
        if(kr){
          const u=kr[3]?jednostka(kr[3]):null,m=u==='m',ile=u==='min'?60:1
          if(!u)zaloz('„'+kr[1]+'/'+kr[2]+'” czytam jako sekundy pracy i truchtu.')
          kroki=[{...krok(kr[1]+(m?' m':' s')+kr[4],{domyslny:'Interwał'})}]
          if(ile===60)kroki[0].sekundy*=60
          const b=blok(n,kroki,{rodzaj:'Trucht',...(m?{metry:Number(kr[2])}:{sekundy:Number(kr[2])*ile})})
          return dopowiedz(b,cz.slice(1))
        }
        if(dwa){
          const b=blok(n,[krok(dwa[1].replace(/∕/g,'/'),{domyslny:'Interwał'})].filter(Boolean),krok(dwa[2].replace(/∕/g,'/'),{przerwa:true}))
          return dopowiedz(b,cz.slice(1))
        }
        if(/^\d{1,3}\s*×/.test(cz[0]))kroki=czlon(cz[0]).slice(0,1)
        else kroki=[krok(cz[0],{domyslny:'Interwał'})].filter(Boolean)
        reszta=','+cz.slice(1).join(',')
      }
      if(n<2){zaloz('Jedno powtórzenie zapisuję bez serii.');return [...(kroki??[]),...lista(reszta.replace(/^,/,''))]}
      return dopowiedz(blok(n,kroki??[]),poziom0(reszta,(t,i)=>t[i]===','&&!(/\d/.test(t[i-1]??'')&&/\d/.test(t[i+1]??''))))
    }
    const pir=/^(.*?)((?:\d+\s*-\s*){2,}\d+)\s*(km|m|min|s|sek|['"])(?![a-ząćęłńóśźż])(.*)$/.exec(s)
    if(pir){
      const reszta=pir[1].replace(/\bpiramid[a-zyę]*|\bdrabink[a-zię]*/,' ')+pir[4],[glowny,...dalej]=poziom0('biegu '+reszta,(t,i)=>t[i]===',')
      const przerwa=dalej.find(x=>PRZERWA.test(x)),kroki=pir[2].split('-').map(x=>krok(x.trim()+' '+pir[3]+' '+glowny.replace(/^biegu/,''),{domyslny:'Interwał'})).filter(Boolean)
      for(const x of dalej)if(x!==przerwa)nie(x)
      const p=przerwa&&krok(przerwa.replace(PRZERWA,''),{przerwa:true})
      return kroki.flatMap((k,i)=>p&&i?[structuredClone(p),k]:[k])
    }
    const [glowny,...dalej]=poziom0(s,(t,i)=>t[i]===','&&!(/\d/.test(t[i-1]??'')&&/\d/.test(t[i+1]??'')))
    const k=PRZERWA.test(glowny)?krok(glowny.replace(PRZERWA,''),{przerwa:true}):krok(glowny,{domyslny})
    return k?dopowiedz(k,dalej):dalej.flatMap(x=>czlon(x))
  }
  const blok=(powtorz,kroki,przerwa)=>({powtorz,kroki,...(przerwa?{przerwa}:{})})
  // Po przecinku stoi przerwa, dalszy ciąg opisu kroku albo następna część.
  function dopowiedz(b,czesci){
    const za=[],pierwszy=b
    for(const c of czesci){
      if(PRZERWA.test(c)||/między (?:seriami|powtórzeniami|odcinkami)/.test(c)){
        const p=krok(c.replace(PRZERWA,'').replace(/(?:pomiędzy|między) (?:seriami|powtórzeniami|odcinkami)/,' '),{przerwa:true})
        if(!p)continue
        const wewn=b.kroki?.length===1&&b.kroki[0].powtorz?b.kroki[0]:null
        const cel=/między (?:powtórzeniami|odcinkami)/.test(c)&&wewn&&!wewn.przerwa?wewn:wewn&&!wewn.przerwa&&!/między seriami/.test(c)&&!b.przerwa?wewn:b
        if(!cel.powtorz||cel.przerwa){za.push(p);if(cel.przerwa)zaloz('Druga przerwa stoi po całej serii.')}
        else cel.przerwa=p
      }else if(znajdzDlugosc(c)&&!/^(?:po|w|tempo|tempem|@|tętno|hr|moc|rpe|strefa|kadencja)\b/.test(c)||/^\d+\s*×/.test(c)){const nowe=czlon(c);za.push(...nowe);b=nowe.at(-1)??b}
      else{
        const k=b.kroki?b.kroki.at(-1):b,cel1=k&&!k.powtorz?cel(' '+c+' ',k):{c:null,s:c},r=rodzaj(cel1.s)
        if(cel1.c&&!k.cel)k.cel=cel1.c
        if(r.n&&['Bieg','Interwał'].includes(k?.rodzaj))k.rodzaj=r.n
        else if(r.n&&!cel1.c&&r.n!==k?.rodzaj)nie(c)
        resztki(r.s,c)
      }
    }
    return [pierwszy,...za]
  }
  const lista=(s,domyslny)=>poziom0(s,(t,i)=>t[i]==='+'||t[i]===';'||t[i]==='\n').flatMap(x=>czlon(x,domyslny))
  let budowa={kroki:lista(t)}
  const pelne=k=>k&&(!k.powtorz||k.kroki.length&&k.kroki.every(pelne))
  if(!budowa.kroki.length||!budowa.kroki.every(pelne))return {budowa:null,zalozenia,niezrozumiane:[...new Set(niezrozumiane.length?niezrozumiane:[t])],ok:false}
  try{sprawdzBudowe(budowa)}catch(e){return {budowa:null,zalozenia,niezrozumiane:[...new Set([...niezrozumiane,e.message])],ok:false}}
  return {budowa,zalozenia,niezrozumiane:[...new Set(niezrozumiane)],ok:!niezrozumiane.length}
}
