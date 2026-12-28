// Matryca BM • wszystkie współrzędne w jednostkach stempla 240 × 240.
export const metale=['Brąz','Srebro','Złoto','Platyna','Czarny tytan','Pomarańczowy rdzeń']
const stopy=[
 ['482218','ac562d','eea873','ffe1b3'],['273348','687890','c6d6e5','ffffff'],
 ['663102','b27922','ffd26b','fffbd7'],['103957','53899d','bde8ed','ffffff'],
 ['080c14','27334a','7588a3','e2f2ff'],['671804','d83c05','ff9826','fff8b2']]
export const rzadkosc=b=>({common:'Podstawowa',rare:'Rzadka',epic:'Epicka',legendary:'Legendarna'})[b.rarity]||'Edycja specjalna'
const znaki={
 puchar:'M97 88H143Q143 126 124 129V141H137L141 148H99L103 141H116V129Q97 126 97 88ZM96 92H80Q80 114 101 118L99 112Q88 108 88 98H96ZM144 92H160Q160 114 139 118L141 112Q152 108 152 98H144Z',
 serce:'M120 149L89 119C69 94 102 77 120 99C138 77 171 94 151 119Z',
 tempo:'M128 81L90 124H115L106 155L151 108H125Z',
 szczyt:'M75 143L108 87L125 115L137 97L168 143H151L136 116L121 143H105L118 126L108 108L89 143Z',
 flaga:'M89 151L102 86H109L108 91Q119 84 132 92T159 91L152 122Q141 128 128 121T102 122L96 151Z',
 miasto:'M83 146V106L102 99V146ZM108 146V88L130 81V146ZM136 146V104L156 114V146Z',
 seria:'M77 143L104 94H118L91 143ZM100 143L132 84H146L114 143ZM123 143L145 103H159L137 143Z',
 swiat:'M120 82A36 36 0 1 0 120.1 82ZM120 90Q105 116 120 146Q135 116 120 90ZM111 91Q101 114 111 145A28 28 0 0 1 111 91ZM129 91Q139 114 129 145A28 28 0 0 0 129 91Z',
 ksiezyc:'M137 87A33 33 0 1 0 152 138A36 36 0 0 1 137 87Z',
 slonce:'M120 97A21 21 0 1 0 120.1 97M116 80H124V92H116ZM116 144H124V156H116ZM82 114H94V122H82ZM146 114H158V122H146Z'
}
const numery={pierwsza_5tka:'5',dwucyfrowy:'10',half_marathon:'21',maratonczyk:'42',pi_day:'3.14',maraton_m:'42',ultra_m:'150',maraton_tygodnia:'42',polmaraton_tydz:'21',ultra:'50',pierwszy_krok:'01',pierwsze_10km:'10',sub_3_30_km:'3:30'}
export function seria(b){
 const id=b.id
 if(/^dystans_|total|pierwsze_10/.test(id))return 'Kilometraż'
 if(['pierwszy_krok','pierwsza_5tka','dwucyfrowy','half_marathon','maratonczyk','ultra'].includes(id))return 'Dystanse'
 if(/rekord|pb_run|start|^sub_/.test(id))return 'Rekordy i starty'
 if(/streak|powrot|wracam|planu|_dni|tygod|tydz|miesiac|treningow|rutyna|regular|rzedu/.test(id))return 'Regularność'
 if(/wrzesien|swia|zimow|letni|nowy_rok/.test(id))return 'Sezonowe'
 return b.cat||'Sport'
}
function znak(b){
 const id=b.id,k=seria(b)
 if(znaki[id]&&Object.hasOwn(znaki,id))return id
 if(/noc|sowa|ksiezyc/.test(id))return 'ksiezyc'
 if(/poranek|bird|ptak|upal|letni/.test(id))return 'slonce'
 if(/wsparcie|koment|kumpel|krag|post|walent|fan|wiad|motywator/.test(id)||k==='Społeczność')return 'serce'
 if(/temp|interwal|rakiet|split|szybk/.test(id))return 'tempo'
 if(/start|wyzwa|plan|pionier/.test(id))return 'flaga'
 if(k==='Regularność')return 'seria'
 if(/Klimat|Mental|Hardcore/.test(k))return 'szczyt'
 return 'puchar'
}
export function stempel(b){
 const nr=Array.from(b.id).reduce((a,c)=>(a*31+c.codePointAt(0))%99991,17)
 // Rzadkość katalogu i poziom One to odrębne właściwości.
 const specjalny=['Dystans','Starty','Performance','Specjalne'].includes(b.cat)
 const typ=({common:specjalny?2:1,rare:3,epic:specjalny?5:4,legendary:6})[b.rarity]||Number(b.poziom)||3
 return {nr:String(nr).padStart(5,'0'),typ,symbol:znak(b),liczba:numery[b.id]||b.id.match(/\d+/)?.[0]}
}
const powtorz=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
export function medal(b,styl='C',tyl=false){
 const {nr,typ,symbol,liczba}=stempel(b)
 const m=stopy[typ-1]||stopy[0],g=(id,ii,kol=m)=>'<linearGradient id="'+id+'" x2="75%" y2="100%">'+ii.map((v,i)=>'<stop offset="'+i/(ii.length-1)+'" stop-color="#'+kol[v]+'"/>').join('')+'</linearGradient>'
 const ring=(r,f,s='none',w=1)=>{
  const n=styl==='A'?0:styl==='B'?6:[0,12,10,8,16,12][typ-1]
  const p=n?'polygon points="'+powtorz(n,i=>{const a=(i+.5)*Math.PI*2/n;return (120+r*Math.sin(a)).toFixed(2)+','+(120-r*Math.cos(a)).toFixed(2)+' '})+'"':'circle cx="120" cy="120" r="'+r+'"'
  return '<'+p+' fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'" stroke-linejoin="round"/>'
 }
 const metal='url(#m)',bok='url(#b)',rdzen='url(#r)',tusz='#101720',akcent='#ff641c'
 const druk=(y,t,size,f=metal)=>'<text x="120" y="'+y+'" font-size="'+size+'" fill="'+f+'">'+t+'</text>'
 const godlo=liczba?druk(141,liczba,[0,76,66,46,36][liczba.length]||32):'<path fill="url(#m)" fill-rule="evenodd" d="'+znaki[symbol]+'"/>'
 const napis=seria(b)
 const kategoria=({Dystanse:'DYSTANS',Kilometraż:'KILOMETRY',Regularność:'RYTM',Sezonowe:'SEZON','Rekordy i starty':'START'})[napis]||'SPORT'
 const jednostka=/tydz|_w_tygodniu/.test(b.id)?'TYDZ.':/miesia|_m$/.test(b.id)?'MIES.':/streak|dni|rzedu/.test(b.id)?'DNI':napis==='Kilometraż'?'KM +':napis==='Dystanse'&&b.id!=='pierwszy_krok'?'KM':/^sub/.test(b.id)?'SUB':''
 const relief=tyl?druk(119,'BM',43)+druk(141,nr,16):godlo
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="480" height="480" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-weight="bold">
 <defs>${g('m',[2,3,2,1,3,2,1,0,2])}${g('b',[0,1,0,2,0])}${g('r',[3,2,1,2],stopy[5])}
 <radialGradient id="e" cx=".28" cy=".12" r=".9"><stop stop-color="#43505c"/><stop offset=".55" stop-color="#161f2b"/><stop offset="1" stop-color="#060a12"/></radialGradient>
 <g id="z">${relief}</g></defs>
 <path d="M82 0H158L141 33H99Z" fill="#173748"/>
 <path d="M88 0L103 27M152 0L137 27" stroke="#fff1d2" stroke-width="3"/>
 <path d="M111 0L114 25H126L129 0Z" fill="url(#r)"/><path d="M98 0L104 26M142 0L136 26" stroke="#fb6125" stroke-width="6"/>
 <path d="M98 27V16H142V27" fill="none" stroke="url(#m)" stroke-width="8"/>
 <g transform="translate(0 11)">${ring(105,bok,tusz,3)}</g>
 <g transform="translate(0 5)">${ring(105,styl==='B'?tusz:metal,metal,2)}${ring(100,bok)}${ring(96,'url(#e)',metal,2)}
 ${powtorz(60,i=>'<path transform="rotate('+i*6+' 120 120)" d="M120 31v'+(i%5?3:7)+'" stroke="'+(i%5?metal:akcent)+'" stroke-width="'+(i%5?1:3)+'"/>')}
 ${styl==='C'?ring(80,typ===6?rdzen:bok,metal,2):''}
 <circle cx="120" cy="120" r="72" fill="url(#e)" stroke="${typ===6?akcent:metal}" stroke-width="3"/>
 ${powtorz(5,i=>'<circle cx="120" cy="120" r="'+(64+i)+'" stroke="white" opacity=".085" fill="none"/>')}
 ${druk(155,tyl?kategoria:jednostka||nr,8,'#'+m[3])}${druk(78,tyl?'ONE':'BIEGAMY',10,'#'+m[3])}
 ${styl==='C'?powtorz(2,j=>'<g transform="translate('+(j?240:0)+' 0) scale('+(j?-1:1)+' 1)">'+powtorz(8,i=>'<path transform="rotate('+(i*8-28)+' 120 120)" d="M63 119Q56 114 60 108Q65 112 63 119Z" fill="url(#m)"/>')+'</g>'):''}
 <path d="M39 120A81 81 0 0 1 152 46" stroke="#fff5c8" opacity=".58" stroke-width="2.4" fill="none"/>
 <path d="M200 119A80 80 0 0 1 94 196" stroke="#ec9055" opacity=".65" stroke-width="2" fill="none"/>
 <use href="#z" y="4"  opacity=".4"/><use href="#z" y="2"/><use href="#z"/>
 ${powtorz(typ,i=>'<path d="M-3 0L0 -4L3 0L0 4Z" transform="translate('+(120+(i-(typ-1)/2)*10)+' 166)" fill="'+akcent+'"/>')}
 ${styl==='C'?powtorz(8,i=>'<path transform="rotate('+(i*45+22.5)+' 120 120)" d="M111 24L120 18L129 24L120 29Z" fill="url(#m)"/>'):''}
 ${powtorz(5,i=>'<path transform="rotate('+(i*9-18)+' 120 120)" d="M120 32v'+(1+Number(nr[i])*.53)+'" stroke="#ffe6cb" stroke-width="1.8"/>')}
 <path d="M107 203H133L127 214H101Z" fill="#ff611c"/><path d="M138 203H144L138 214H132Z" fill="#ff611c"/>
 </g></svg>`
}
export const obraz=(b,styl,tyl)=>globalThis.document?.documentElement?.hasAttribute('data-matryce')?
 '/stempel/'+encodeURIComponent(b.id)+(tyl?'-r':'')+'.svg':'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(medal(b,styl,tyl))
export function ikona(p,b,n=64){
 const img=document.createElement('img')
 Object.assign(img,{width:n,height:n,loading:'lazy',src:obraz(b),alt:'',className:'bm-stempel'})
 p.append(img)
 return img
}
