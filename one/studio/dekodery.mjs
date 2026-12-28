// Czyste dekodery ramek Bluetooth SIG: Fitness Machine Service i Heart Rate. Dostają bajty, oddają liczby w jednostkach kontraktu.
// To nie jest sterownik: nie ma tu połączenia, parowania ani punktu sterowania maszyną. Sprzęt i jego dziwactwa zna adapter lokalnej Astry.
// Zgodność z fizyczną maszyną trzeba potwierdzić na niej samej, bo producenci odstępują od specyfikacji.
export const CECHY=Object.freeze({bieznia:0x2acd,orbitrek:0x2ace,wioslarz:0x2ad1,rower:0x2ad2,tetno:0x2a37})
const widok=b=>{
  const u=b instanceof Uint8Array?b:Uint8Array.from(b),d=new DataView(u.buffer,u.byteOffset,u.byteLength)
  let i=0
  const krok=n=>{if(i+n>u.length)throw Error('Ramka jest za krótka.');const j=i;i+=n;return j}
  return {koniec(){if(i!==u.length)throw RangeError("Niezgodna długość ramki")},u8:()=>d.getUint8(krok(1)),u16:()=>d.getUint16(krok(2),true),i16:()=>d.getInt16(krok(2),true),u24:()=>{const j=krok(3);return d.getUint16(j,true)+d.getUint8(j+2)*65536},pomin:n=>{krok(n)}}
}
const r=(x,m=100)=>Math.round(x*m)/m
const zlacz=(...l)=>Object.assign({},...l)
const energia=c=>{const k=c.u16();c.pomin(3);return k===0xffff?{}:{kalorie:k}}
// Tętno oddajemy osobno. Służy tylko ekranowi, przy którym stoi ta osoba, i kontrakt go nie przyjmuje.
const koncowka=(c,f,{hr,met,czas,reszta})=>zlacz(f&hr?{lokalnie:{tetno:c.u8()}}:{},f&met?(c.pomin(1),{}):{},f&czas?{sekundy:c.u16()}:{},f&reszta?(c.pomin(2),{}):{})

// Bez wyboru układu Studio zachowuje dotychczasowe dekodowanie.
// Laboratorium wymaga dokładnej długości. GSS v9, Treadmill Data i Indoor Bike Data.
export function biezniaFTMS(b,uklad){
  const c=widok(b),f=c.u16(),w={}
  if(!(f&1))w.predkosc=r(c.u16()/100)
  if(f&2)c.pomin(2)
  if(f&4)w.dystans=c.u24()
  if(f&8){w.nachylenie=r(c.i16()/10);c.pomin(2)}
  if(f&16)c.pomin(4)
  if(f&32)c.pomin(uklad==='GSS9'?2:1)
  if(f&64)c.pomin(uklad==='GSS9'?2:1)
  if(f&128)Object.assign(w,energia(c))
  const k=koncowka(c,f,{hr:256,met:512,czas:1024,reszta:2048})
  if(f&4096){c.pomin(2);const m=c.i16();if(m!==0x7fff&&(uklad||m>=0))w.moc=m}
  if(uklad)c.koniec()
  return {wartosci:w,...k}
}
export function rowerFTMS(b,uklad){
  const c=widok(b),f=c.u16(),w={}
  if(!(f&1))w.predkosc=r(c.u16()/100)
  if(f&2)c.pomin(2)
  if(f&4)w.kadencja=r(c.u16()/2)
  if(f&8)c.pomin(2)
  if(f&16)w.dystans=c.u24()
  if(f&32)w.opor=uklad==='GSS9'?c.u8():c.i16()
  if(f&64){
    const moc=c.i16()
    if(!uklad)w.moc=Math.max(0,moc)
    else if(moc!==0x7fff)w.moc=moc
  }
  if(f&128)c.pomin(2)
  if(f&256)Object.assign(w,energia(c))
  const k=koncowka(c,f,{hr:512,met:1024,czas:2048,reszta:4096})
  if(uklad)c.koniec()
  return {wartosci:w,...k}
}
export function wioslarzFTMS(b){
  const c=widok(b),f=c.u16(),w={}
  if(!(f&1)){w.kadencja=r(c.u8()/2);c.pomin(2)}
  if(f&2)c.pomin(1)
  if(f&4)w.dystans=c.u24()
  if(f&8){const t=c.u16();if(t&&t!==0xffff)w.predkosc=r(1800/t)}
  if(f&16)c.pomin(2)
  if(f&32)w.moc=Math.max(0,c.i16())
  if(f&64)c.pomin(2)
  if(f&128)w.opor=c.i16()
  if(f&256)Object.assign(w,energia(c))
  return {wartosci:w,...koncowka(c,f,{hr:512,met:1024,czas:2048,reszta:4096})}
}
export function orbitrekFTMS(b){
  const c=widok(b),f=c.u24(),w={}
  if(!(f&1))w.predkosc=r(c.u16()/100)
  if(f&2)c.pomin(2)
  if(f&4)w.dystans=c.u24()
  if(f&8){const k=c.u16();if(k!==0xffff)w.kadencja=k;c.pomin(2)}
  if(f&16)c.pomin(2)
  if(f&32)c.pomin(4)
  if(f&64){w.nachylenie=r(c.i16()/10);c.pomin(2)}
  if(f&128)w.opor=r(c.i16()/10)
  if(f&256)w.moc=Math.max(0,c.i16())
  if(f&512)c.pomin(2)
  if(f&1024)Object.assign(w,energia(c))
  return {wartosci:w,...koncowka(c,f,{hr:2048,met:4096,czas:8192,reszta:16384})}
}
export function tetnoBLE(b){
  const c=widok(b),f=c.u8(),tetno=f&1?c.u16():c.u8()
  // Pas, który sam mówi, że nie dotyka skóry, nie podaje wyniku.
  return (f&6)===4?{lokalnie:{kontakt:false}}:{lokalnie:{tetno,kontakt:(f&6)===6?true:null}}
}
export const DEKODERY=Object.freeze({[CECHY.bieznia]:biezniaFTMS,[CECHY.rower]:rowerFTMS,[CECHY.wioslarz]:wioslarzFTMS,[CECHY.orbitrek]:orbitrekFTMS,[CECHY.tetno]:tetnoBLE})
// Miejsca na adaptery, których ta gałąź nie ma, razem z powodem.
export const ADAPTERY=Object.freeze([
  {id:'ftms',nazwa:'Bluetooth FTMS',stan:'dekoder sprawdzony na bajtach, bez fizycznej maszyny'},{id:'ble-hr',nazwa:'Bluetooth Heart Rate',stan:'dekoder sprawdzony na bajtach, wynik zostaje na urządzeniu'},
  {id:'symulator',nazwa:'Symulator maszyn',stan:'działa'},{id:'reczny',nazwa:'Wpis z ekranu przy stanowisku',stan:'działa'},
  {id:'ant',nazwa:'ANT+',stan:'brak: potrzebny odbiornik i warunki licencyjne'},{id:'producent',nazwa:'Chmura producenta maszyn',stan:'brak: potrzebna umowa z producentem'},
  {id:'kinect',nazwa:'Kinect i Smart Mirror',stan:'kontrakt gotowy, czeka na urządzenie'}])
