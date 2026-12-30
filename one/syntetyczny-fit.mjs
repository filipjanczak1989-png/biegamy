// Syntetyczny, minimalny podzbiór FIT do testów dekodera, bez śladu GPS.
export function probaFit({czasy=[205,206,207,208,210,212],tetno=true,dni=0,kadencja=89,ulamek,sport=1,bezLapu=null,calosc=null}={}){
  const u16=n=>[n&255,n>>>8&255]
  const u32=n=>[...u16(n),...u16(n>>>16)]
  const pola=[[2,4,134],[7,4,134],[8,4,134],[9,4,134],[15,1,2],[19,2,132],[17,1,2],[23,1,0],[24,1,0],[25,1,0]]
  if(ulamek!==undefined)pola.push([80,1,2])
  const rekordy=[64,0,0,0,0,1,0,1,0,0,4,65,0,0,19,0,pola.length,...pola.flat()]
  let t=dni*86400+(Date.parse('2026-03-03T08:00:00Z')-Date.parse('1989-12-31T00:00:00Z'))/1000
  let nr=0
  function lap(m,s,typ,hr,trigger=0){
    if(nr++===bezLapu){t+=Math.ceil(s);return}
    rekordy.push(1,...u32(t),...u32(s*1000),...u32(s*1000),...u32(m===null?0xffffffff:m*100),tetno?hr:255,...u16(typ===5?310:65535),typ===5?kadencja:255,typ,trigger,sport)
    if(ulamek!==undefined)rekordy.push(typ===5?ulamek:255)
    t+=Math.ceil(s)
  }
  lap(3000,900,2,130)
  czasy.forEach((s,i)=>{
    if(i)lap(200,120,4,135,1)
    lap(1000,s,5,150+2*i,2)
  })
  lap(2000,650,3,132,7)
  // calosc: {cm, ms, ruchMs} w podsumowaniu sesji i ten sam dystans w ostatnim punkcie zapisu.
  if(calosc)rekordy.push(67,0,0,20,0,1,5,4,134,3,...u32(calosc.cm),66,0,0,18,0,4,5,1,0,9,4,134,7,4,134,8,4,134,2,sport,...u32(calosc.cm),...u32(calosc.ms),...u32(calosc.ruchMs))
  else rekordy.push(66,0,0,18,0,1,5,1,0,2,sport)
  const plik=[12,16,0,0,...u32(rekordy.length),46,70,73,84,...rekordy]
  const tab=[0,0xcc01,0xd801,0x1400,0xf001,0x3c00,0x2800,0xe401,0xa001,0x6c00,0x7800,0xb401,0x5000,0x9c01,0x8801,0x4400]
  let crc=0
  for(const x of plik)for(const y of [x,x>>4])crc=(crc>>4)^tab[(crc^y)&15]
  return Uint8Array.from([...plik,...u16(crc)])
}

export function probaGpx(){
  return new TextEncoder().encode('<gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1" creator="BiegaMy-test"><trk><trkseg><trkpt lat="0" lon="0"><time>2026-03-03T08:00:00Z</time></trkpt><trkpt lat="0" lon="0.009"><time>2026-03-03T08:03:30Z</time></trkpt></trkseg></trk></gpx>')
}
