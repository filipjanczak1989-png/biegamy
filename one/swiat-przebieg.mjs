// Zmyślone treningi z przebiegiem co sekundę i ich zapis w trzech formatach. Tylko do prób i laboratorium. Nie pochodzą z żadnego urządzenia.
// Fizyka jest prosta i jawna: tętno goni wartość zadaną dla prędkości, a dystans to suma prędkości, więc wszystkie liczby zgadzają się ze sobą.
export function los(ziarno){let x=ziarno>>>0||1;return ()=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x/2**32}}
// kroki: [{s: sekundy, v: m/s, praca?, stop?, lap?}]. stop: stoper zatrzymany, urządzenie nie zapisuje próbek.
export function swiatPrzebiegu(kroki,{utc=Date.UTC(2026,9,3,7,0,0),ziarno=7,tetno=true,gps=true,wysokosc=true,kadencja=true,moc=false,temperatura=false,spoczynkowe=50,wrazliwosc=26,szum=.02,dryf=0,start={lat:51.1,lon:17.03},gora=t=>120+8*Math.sin(t/300)}={}){
  const r=los(ziarno),probki=[],lapy=[],stopy=[]
  let t=0,d=0,h=spoczynkowe+30,lat=start.lat,lon=start.lon
  const dodaj=v=>probki.push({t,d:Math.round(d*100)/100,...(gps?{lat,lon}:{}),...(tetno?{tetno:Math.round(h)}:{}),...(kadencja?{kad:v>.5?Math.round((148+v*8)/2)*2:0}:{}),...(wysokosc?{wys:Math.round(gora(t)*5)/5}:{}),
    ...(moc?{moc:v>.5?Math.round(v*74):0}:{}),...(temperatura?{temp:18}:{})})
  dodaj(kroki[0].v)
  for(const k of kroki){
    const od=t
    if(k.stop){stopy.push([t,t+k.s]);t+=k.s;h=Math.max(spoczynkowe+25,h-k.s*.35);lapy.push({od,do:t,stop:true});dodaj(0);continue}
    for(let i=0;i<k.s;i++){
      const v=(k.v+((k.vDo??k.v)-k.v)*i/k.s)*(k.v?1+(r()-.5)*2*szum:1)
      t++;d+=v
      const cel=spoczynkowe+20+v*wrazliwosc*(1+dryf*t/3600);h+=(cel-h)/(cel>h?22:32)
      const kat=d/160
      if(gps){lat+=v*Math.cos(kat)/111194.93;lon+=v*Math.sin(kat)/(111194.93*Math.cos(lat*Math.PI/180))}
      dodaj(v)
    }
    lapy.push({od,do:t,praca:!!k.praca})
  }
  return {utc,probki,lapy,stopy}
}
export const interwaly=({ile=6,s=220,v=4.5,przerwa=120,trucht=2.4,zmiana=0,rozgrzewka=900,schlodzenie=600}={})=>[{s:rozgrzewka,v:2.9},...Array.from({length:ile},(_,i)=>[{s,v:v*(1+zmiana*i),praca:true},...(i<ile-1?[{s:przerwa,v:trucht}]:[])]).flat(),{s:schlodzenie,v:2.8}]
const iso=ms=>new Date(ms).toISOString()
export function doGpx({utc,probki,stopy},{strefa=true,typ='running'}={}){
  const czas=t=>{const x=iso(utc+t*1000);return strefa?x:x.replace(/\.\d+Z$/,'')}
  const czesci=[];let od=0
  for(const [a,b] of [...stopy,[Infinity,Infinity]]){czesci.push(probki.filter(p=>p.t>=od&&p.t<=a));od=b}
  return new TextEncoder().encode('<?xml version="1.0"?>\n<gpx version="1.1" creator="BiegaMy: dane zmyślone" xmlns="http://www.topografix.com/GPX/1/1"><trk><type>'+typ+'</type>'+czesci.map(l=>'<trkseg>'+l.map(p=>'<trkpt lat="'+p.lat.toFixed(7)+'" lon="'+p.lon.toFixed(7)+'">'+(p.wys===undefined?'':'<ele>'+p.wys+'</ele>')+'<time>'+czas(p.t)+'</time>'+
    (p.tetno===undefined?'':'<extensions><x:TrackPointExtension xmlns:x="urn:x"><x:hr>'+p.tetno+'</x:hr>'+(p.kad===undefined?'':'<x:cad>'+p.kad/2+'</x:cad>')+'</x:TrackPointExtension></extensions>')+'</trkpt>').join('')+'</trkseg>').join('')+'</trk></gpx>')
}
export function doTcx({utc,probki,lapy},{sport='Running'}={}){
  return new TextEncoder().encode('<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity Sport="'+sport+'"><Id>'+iso(utc)+'</Id>'+lapy.filter(l=>!l.stop).map(l=>'<Lap StartTime="'+iso(utc+l.od*1000)+'"><TotalTimeSeconds>'+(l.do-l.od)+'</TotalTimeSeconds><Intensity>Active</Intensity><TriggerMethod>Manual</TriggerMethod><Track>'+
    probki.filter(p=>p.t>=l.od&&(p.t<l.do||l===lapy.at(-1))).map(p=>'<Trackpoint><Time>'+iso(utc+p.t*1000)+'</Time>'+(p.lat===undefined?'':'<Position><LatitudeDegrees>'+p.lat+'</LatitudeDegrees><LongitudeDegrees>'+p.lon+'</LongitudeDegrees></Position>')+(p.wys===undefined?'':'<AltitudeMeters>'+p.wys+'</AltitudeMeters>')+
      '<DistanceMeters>'+p.d+'</DistanceMeters>'+(p.tetno===undefined?'':'<HeartRateBpm><Value>'+p.tetno+'</Value></HeartRateBpm>')+(p.kad===undefined?'':'<Cadence>'+p.kad/2+'</Cadence>')+'</Trackpoint>').join('')+'</Track></Lap>').join('')+'</Activity></Activities></TrainingCenterDatabase>')
}
// Zapis FIT Activity. czesci: kilka sesji w jednym pliku, na przykład rower i bieg.
export function doFit(czesci,{kroki=false}={}){
  const l=Array.isArray(czesci)?czesci:[{...czesci,sport:1}],bajty=[],E=Date.UTC(1989,11,31),MAX={1:255,2:65535,4:4294967295}
  const w=(n,x)=>{for(let i=0;i<n;i++)bajty.push(Math.floor((x<0?x+2**(8*n):x)/2**(8*i))%256)}
  const typ={1:2,2:132,4:134},ZNAK={'20/0':133,'20/1':133,'20/13':1,'0/0':0,'18/5':0,'18/6':0,'19/23':0,'19/24':0,'19/25':0,'21/0':0,'21/1':0}
  const pisz=(id,numer,pola)=>{
    if(!pisz.def.has(id)){pisz.def.add(id);w(1,64+id);w(1,0);w(1,0);w(2,numer);w(1,pola.length);for(const [nr,n] of pola){w(1,nr);w(1,n);w(1,ZNAK[numer+'/'+nr]??typ[n])}}
    w(1,id)
    for(const [nr,n,x] of pola)w(n,x??(ZNAK[numer+'/'+nr]===133?2**31-1:ZNAK[numer+'/'+nr]===1?127:MAX[n]))
  }
  pisz.def=new Set
  pisz(0,0,[[0,1,4],[1,2,255],[4,4,Math.round((l[0].utc-E)/1000)]])
  for(const c of l){
    const s=Math.round((c.utc-E)/1000),zdarzenia=c.stopy.flatMap(([a,b])=>[[a,4],[b,0]])
    pisz(1,21,[[253,4,s],[0,1,0],[1,1,0]])
    for(const p of c.probki){
      for(const [t,co] of zdarzenia)if(t===p.t)pisz(1,21,[[253,4,s+t],[0,1,0],[1,1,co]])
      pisz(2,20,[[253,4,s+p.t],[0,4,p.lat===undefined?undefined:Math.round(p.lat*2**31/180)],[1,4,p.lon===undefined?undefined:Math.round(p.lon*2**31/180)],[2,2,p.wys===undefined?undefined:Math.round((p.wys+500)*5)],[3,1,p.tetno],[4,1,p.kad===undefined?undefined:p.kad/2],[5,4,Math.round(p.d*100)],[7,2,p.moc],[13,1,p.temp]])
    }
    const koniec=c.probki.at(-1).t,d=t=>c.probki.findLast(p=>p.t<=t).d
    for(const x of c.lapy.filter(x=>!x.stop))pisz(3,19,[[253,4,s+x.do],[2,4,s+x.od],[7,4,(x.do-x.od)*1000],[8,4,(x.do-x.od)*1000],[9,4,Math.round((d(x.do)-d(x.od))*100)],[24,1,0],[25,1,c.sport??1],[23,1,kroki?x.praca?0:1:undefined]])
    pisz(4,18,[[253,4,s+koniec],[2,4,s],[7,4,koniec*1000],[8,4,(koniec-c.stopy.reduce((n,[a,b])=>n+b-a,0))*1000],[9,4,Math.round(c.probki.at(-1).d*100)],[5,1,c.sport??1],[6,1,c.podsport??0]])
  }
  pisz(5,34,[[253,4,Math.round((l.at(-1).utc-E)/1000)+l.at(-1).probki.at(-1).t],[1,2,l.length]])
  const g=[14,32,84,8,bajty.length&255,bajty.length>>8&255,bajty.length>>16&255,bajty.length>>>24,46,70,73,84],crc=b=>{let x=0;for(const n of b){x^=n;for(let i=0;i<8;i++)x=x&1?(x>>>1)^0xa001:x>>>1}return [x&255,x>>8]}
  const cale=[...g,...crc(g),...bajty]
  return new Uint8Array([...cale,...crc(cale)])
}
