// Przebieg sprzętu liczony zawsze od nowa z dziennika. Usunięty albo poprawiony trening zmienia wynik sam, a licznika do pomylenia nie ma.
// Trening przypisany ręcznie idzie do wskazanego sprzętu. Nieprzypisany idzie do domyślnego dla swojego rodzaju, od dnia, w którym sprzęt wszedł do użycia.
// Dla butów i rowerów rodzaj sprzętu ogranicza, co się liczy: rower nie zbiera kilometrów z biegania.
// Buty zbierają bieganie i spacery, a nie basen ani jogę.
const PASUJE={Buty:w=>w.grupa==='bieg'||w.rodzaj==='Spacer',Rower:w=>w.grupa==='rower',Trenażer:w=>w.grupa==='rower',Bieżnia:w=>w.grupa==='bieg'}
export const pasuje=(sprzet,w)=>PASUJE[sprzet.rodzaj]?.(w)??true
// Bieżnia i trenażer stoją w miejscu. Trening opisany jako stadion, ulica albo las nie dopisuje się do nich sam (Z04, Z05). Bez opisu miejsca zostaje domyślne.
const STOI={Bieżnia:'Bieżnia mechaniczna',Trenażer:'Hala'}
const naMiejscu=(sprzet,teren)=>!teren||!STOI[sprzet.rodzaj]||teren===STOI[sprzet.rodzaj]
export function przypisane(sprzety,w,szczegoly){
  const reczne=szczegoly?.sprzet
  if(reczne)return {lista:sprzety.filter(x=>reczne.includes(x.id)),sposob:'ręcznie'}
  const czynne=sprzety.filter(x=>x.od<=w.dzien&&(!x.archiwum||w.dzien<=x.archiwum)&&pasuje(x,w)&&naMiejscu(x,szczegoly?.teren)),wynik=[]
  for(const rodzaj of new Set(czynne.map(x=>x.rodzaj))){
    const l=czynne.filter(x=>x.rodzaj===rodzaj),dokladne=l.filter(x=>w.rodzaj&&x.domyslny.includes(w.rodzaj)),k=dokladne.length?dokladne:l.filter(x=>x.domyslny.includes('*'))
    // Dwie pary domyślne dla tego samego rodzaju: nie zgadujemy, która to była.
    if(k.length===1)wynik.push(k[0])
  }
  return {lista:wynik,sposob:'domyślnie'}
}
export function sprzetZPrzebiegiem(sprzety,wpisy,szczegoly=new Map()){
  const m=new Map(sprzety.map(x=>[x.id,{metry:0,sekundy:0,treningow:0,bezDystansu:0,ostatni:null}]))
  for(const w of wpisy)for(const x of przypisane(sprzety,w,szczegoly.get(w.dostawca+'/'+w.id)).lista){
    const o=m.get(x.id)
    o.metry+=w.metry??0
    o.sekundy+=w.czas??0
    o.treningow++
    if(w.metry==null)o.bezDystansu++
    if(!o.ostatni||w.dzien>o.ostatni)o.ostatni=w.dzien
  }
  return sprzety.map(x=>{
    const o=m.get(x.id),razem=Math.max(0,x.poczatek+x.korekta+o.metry)
    return {...x,zDziennika:o,razem,zuzycie:x.limit?Math.round(1000*razem/x.limit)/10:null,stan:x.archiwum?'archiwum':!x.limit?'bez limitu':razem>=x.limit?'po limicie':razem>=x.limit*.9?'blisko limitu':'w porządku'}
  })
}
