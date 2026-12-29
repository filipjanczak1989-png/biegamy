import {plaski} from './lokalne.mjs'
// Pytania trenera o cały zespół w okresie. Wiesław tylko czyta: liczby pochodzą z zestawienia One (narzędzie „zespol-okres”), a zgody sprawdza serwer.
// Kontrakt i przykłady: dokumenty/KONTRAKT-SPORT.md. Rozumienie języka należy do jezyk.mjs, tutaj są tylko tematy.
const dodaj=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10),pon=d=>dodaj(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7))
const km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:1})+' km',lp=n=>String(n).replace('.',','),dzienPl=d=>+d.slice(8)+'.'+d.slice(5,7)
const osob=n=>n+' '+(n===1?'osoba':n%10>1&&n%10<5&&(n%100<12||n%100>14)?'osoby':'osób'),wymien=(l,n=10)=>l.slice(0,n).join(', ')+(l.length>n?' i jeszcze '+(l.length-n):'')
const min=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
export const TEMATY=Object.freeze({
  konczyPlan:/\b(komu|kto|kogo|u kogo)\b.*\bplan\w*\b.*\b(konczy|skonczy)|\b(konczy|skonczy)\w* sie plan|\bplan\w* (sie )?(konczy|skonczy)/,
  ranking:/\b(najwiecej|najmniej)\b.*\b(kilometr\w*|km|biega\w*|przebieg\w*|nabieg\w*)|\bkto\b.*\b(najwiecej|najmniej)\b/,
  nieBiegali:/\bkto\b.*\bnie (?:biega\w*|pobieg\w*|trenowa\w*)\b(?!.*\b(?:dzis|jutr))/,
  bezPlanu:/\b(bez|nie ma\w*|brak\w*) (\w+ )?plan\w*.*(przyszl|nastepn)|(przyszl|nastepn)\w* tydz.*\b(bez|nie ma\w*|brak\w*) (\w+ )?plan/,
  polowa:/(mniej|ponizej) (niz )?(polow|50)/,
  regularnosc:/(popraw|lepsz|wzros|gorsz|spadl)\w*.*(regularn|systematy)|(regularn|systematy)\w*.*(popraw|lepsz|wzros|gorsz|spadl)|bardziej regularn/,
  starty:/(\bstart|\bzawod(?!ni)).*\b(styczniu|lutym|marcu|kwietniu|maju|czerwcu|lipcu|sierpniu|wrzesniu|pazdzierniku|listopadzie|grudniu)\b|(\bstart|\bzawod(?!ni)).*(dwa tygodni|dwoch tygodni|2 tygodni|14 dni|miesiac|przyszl|nastepn)|(dwa tygodni|dwoch tygodni|2 tygodni|14 dni|miesiac).*(\bstart|\bzawod(?!ni))/,
  tydzienGrupy:/(razem|lacznie|w sumie)\b.*(tydzien|tygodni\w*|miesiac)|(podsum|podsumowani|raport|jak poszedl|jak wyglada)\w*.*(tydzien|tygodni\w*|miesiac)|(tydzien|miesiac)\w* (grupy|zespolu)|\b(kilometr\w*|km)\b.*\b(zespol|grup|druzyn|wszysc|razem|lacznie)|\b(zespol|grup|druzyn)\w*\b.*\b(kilometr\w*|km)\b|\bile\b.*\b(przebieglismy|nabiegalismy)\b/
})
const MIESIACE=['styczniu','lutym','marcu','kwietniu','maju','czerwcu','lipcu','sierpniu','wrzesniu','pazdzierniku','listopadzie','grudniu']
// Własny dzień trenera: zajęcia, które prowadzi, konsultacje, zmiany, zawody i jego treningi. To ten sam kalendarz, który widzi na ekranie.
const MOJ_DZIEN=/\b(co|jaki|jaka|czy|kiedy|ile) (ja )?mam\b.*\b(dzis\w*|jutro|jutrzejsz\w*|pojutrze|tygodni\w*|poniedzial\w*|wtor\w*|srod\w*|czwart\w*|piat\w*|sobot\w*|niedziel\w*|zajec\w*|konsultacj\w*)|\bmoj\w* (dzien|kalendarz|grafik|zajec\w*|konsultacj\w*|tydzien)|\bco (dzis |dzisiaj |jutro )?prowadze\b/
const DNI=['niedziel','poniedzial','wtor','srod','czwart','piat','sobot'],OPIS={trening:'Twój trening',aktywnosc:'już zrobione',start:'Twój start',stanowisko:'rezerwacja',zajecia:'Twoje zajęcia',zmiana:'zmiana',zawody:'zawody',wydarzenie:'wydarzenie'}
async function mojDzien(t,daj,dzis){
  const k=await daj('moj-kalendarz')
  if(!k)return null
  const nr=DNI.findIndex(d=>new RegExp('\\b'+d).test(t)),teraz=new Date(dzis+'T12:00:00Z').getUTCDay(),dzien=/\bpojutrz/.test(t)?dodaj(dzis,2):/\bjutr/.test(t)?dodaj(dzis,1):/\bdzis/.test(t)?dzis:nr>=0?dodaj(dzis,(nr-teraz+7)%7):null
  const l=k.wpisy.filter(w=>w.co!=='grafik'&&!/^odwołan/.test(w.stan??'')&&(dzien?w.dzien===dzien:w.dzien>=dzis)&&(!/\bzajec|\bprowadze/.test(t)||w.co==='prowadze'||w.co==='indywidualny')&&(!/\bkonsultacj/.test(t)||w.co==='konsultacja'))
    .sort((a,b)=>(a.dzien+(a.godzina??'99'))<(b.dzien+(b.godzina??'99'))?-1:1)
  const kiedy=!dzien?'Do końca tygodnia':dzien===dzis?'Dziś':dzien===dodaj(dzis,1)?'Jutro':dzienPl(dzien),opis=w=>(dzien?'':dzienPl(w.dzien)+' ')+(w.godzina?w.godzina+' ':'')+w.nazwa+(OPIS[w.co]?' ('+OPIS[w.co]+')':'')
  return l.length?kiedy+' masz: '+wymien(l.map(opis),12)+'.':kiedy+' nie masz nic takiego w kalendarzu.'
}
export async function odpowiedzZespolu(tekst,daj,dzis){
  const t=plaski(tekst)
  if(MOJ_DZIEN.test(t)&&!/zawodni|zespol|podopieczn/.test(t))return mojDzien(t,daj,dzis)
  const temat=Object.keys(TEMATY).find(n=>TEMATY[n].test(t))
  if(!temat)return null
  // Miesiąc z nazwy to najbliższy taki miesiąc, który jeszcze trwa albo dopiero będzie.
  const nr=temat==='starty'?MIESIACE.findIndex(m=>new RegExp('\\b'+m+'\\b').test(t)):-1,rok=+dzis.slice(0,4)+(nr>=0&&nr+1<+dzis.slice(5,7)?1:0),mies=nr<0?null:rok+'-'+String(nr+1).padStart(2,'0')
  const p=pon(dzis),wczesniej=/poprzedni|zeszl|ubiegl|minion|ostatni/.test(t),[od,koniec]={konczyPlan:[dzis,dodaj(dzis,14)],ranking:/miesiac/.test(t)?[dzis.slice(0,8)+'01',dzis]:wczesniej?[dodaj(p,-7),dodaj(p,-1)]:[p,dodaj(p,6)],nieBiegali:/miesiac/.test(t)?[dzis.slice(0,8)+'01',dzis]:wczesniej?[dodaj(p,-7),dodaj(p,-1)]:[p,dodaj(p,6)],bezPlanu:[dodaj(p,7),dodaj(p,13)],polowa:wczesniej?[dodaj(p,-7),dodaj(p,-1)]:[p,dodaj(p,6)],regularnosc:[dodaj(p,-28),dodaj(p,-1)],starty:mies?[mies+'-01'<dzis?dzis:mies+'-01',new Date(Date.UTC(rok,nr+1,0,12)).toISOString().slice(0,10)]:[dzis,dodaj(dzis,/miesiac/.test(t)?30:14)],
    tydzienGrupy:/miesiac/.test(t)?[dodaj(p,-28),dodaj(p,-1)]:wczesniej?[dodaj(p,-7),dodaj(p,-1)]:[p,dodaj(p,6)]}[temat]
  const r=await daj('zespol-okres',od+'/'+koniec)
  if(!r)return null
  const l=r.osoby.filter(a=>a.plan),brak=r.osoby.length-l.length,zakres=dzienPl(od)+'–'+dzienPl(koniec),reszta=brak?' Bez pełnej zgody, więc poza odpowiedzią: '+osob(brak)+'.':''
  if(!l.length)return 'Nikt z zespołu nie udostępnia Ci teraz planu i treningów, więc nie mam z czego odpowiedzieć.'
  if(temat==='konczyPlan'){
    // Bez dnia z planem stoi na końcu listy sam: o nim mówi pytanie „kto nie ma planu”.
    const x=l.filter(a=>a.planDo&&a.planDo<=dodaj(dzis,7)).sort((a,b)=>a.planDo<b.planDo?-1:1),bez=l.filter(a=>!a.planDo)
    return (x.length?'Plan kończy się w ciągu tygodnia: '+wymien(x.map(a=>a.nazwa+' ('+dzienPl(a.planDo)+')'))+'.':'Nikomu plan nie kończy się w ciągu tygodnia.')+(bez.length?' Bez planu na najbliższe dwa tygodnie: '+wymien(bez.map(a=>a.nazwa))+'.':'')+reszta
  }
  if(temat==='ranking'){
    const malo=/najmniej/.test(t),x=[...l].sort((a,b)=>malo?a.bieg.metry-b.bieg.metry:b.bieg.metry-a.bieg.metry).slice(0,3)
    return (malo?'Najmniej':'Najwięcej')+' kilometrów ('+zakres+(koniec>=dzis?', okres jeszcze trwa':'')+'): '+x.map(a=>a.nazwa+' '+km(a.bieg.metry)).join(', ')+'.'+reszta
  }
  if(temat==='nieBiegali'){
    const okres=(/miesiac/.test(t)?'W tym miesiącu':wczesniej?'W poprzednim tygodniu':'W tym tygodniu')+' ('+zakres+')',biegi=!/trenowa/.test(t),x=l.filter(a=>biegi?!a.bieg.metry:!a.dni)
    return (x.length?okres+' bez '+(biegi?'biegu':'treningu')+' w dzienniku: '+wymien(x.map(a=>a.nazwa))+'.':okres+' każdy ma '+(biegi?'bieg':'trening')+' w dzienniku.')+reszta
  }
  if(temat==='bezPlanu'){
    const x=l.filter(a=>!a.plan.jednostek)
    return (x.length?'Bez planu na przyszły tydzień ('+zakres+'): '+wymien(x.map(a=>a.nazwa))+'.':'Każdy, kogo plan widzisz, ma coś zaplanowane na przyszły tydzień ('+zakres+').')+reszta
  }
  if(temat==='polowa'){
    const z=a=>a.plan.jednostek-a.plan.przedNami,x=l.filter(a=>z(a)&&a.plan.wykonane/z(a)<.5),bez=l.filter(a=>!z(a)).length
    return (x.length?'Mniej niż połowa planu z dni, które minęły ('+zakres+'): '+wymien(x.map(a=>a.nazwa+' ('+a.plan.wykonane+' z '+z(a)+(a.plan.brakDanych?', bez danych '+a.plan.brakDanych:'')+')'))+'.':'Nikt nie jest poniżej połowy planu z dni, które minęły ('+zakres+').')+(bez?' Bez jednostek do rozliczenia: '+osob(bez)+'.':'')+reszta
  }
  if(temat==='regularnosc'){
    const spadek=/gorsz|spadl/.test(t),x=l.filter(a=>a.poprzedni.dni&&(spadek?a.dni<a.poprzedni.dni:a.dni>a.poprzedni.dni)).sort((a,b)=>spadek?a.dni-a.poprzedni.dni-b.dni+b.poprzedni.dni:b.dni-b.poprzedni.dni-a.dni+a.poprzedni.dni),nowi=l.filter(a=>!a.poprzedni.dni&&a.dni).length
    return (x.length?(spadek?'Rzadziej niż':'Częściej niż')+' w poprzednich czterech tygodniach: '+wymien(x.map(a=>a.nazwa+' ('+lp(Math.round(a.dni/4*10)/10)+' dnia z treningiem na tydzień, wcześniej '+lp(Math.round(a.poprzedni.dni/4*10)/10)+')'))+'.':'Nikt nie trenował '+(spadek?'rzadziej':'częściej')+' niż w poprzednich czterech tygodniach.')+(nowi?' Bez wcześniejszych wpisów do porównania: '+osob(nowi)+'.':'')+reszta
  }
  if(temat==='starty'){
    const x=l.flatMap(a=>a.starty.map(s=>({...s,kto:a.nazwa}))).sort((a,b)=>a.dzien<b.dzien?-1:1)
    return (x.length?'Starty '+zakres+': '+wymien(x.map(s=>s.kto+' ('+s.nazwa+', '+dzienPl(s.dzien)+', '+km(s.metry)+')'))+'.':'Od '+dzienPl(od)+' do '+dzienPl(koniec)+' nikt nie ma zapisanego startu.')+reszta
  }
  const z=r.razem,naj=[...l].sort((a,b)=>b.bieg.metry-a.bieg.metry)[0],nie=l.filter(a=>a.plan.niewykonane)
  return ['Zespół '+zakres+(koniec>=dzis?', okres jeszcze trwa':'')+'. Trenowało '+z.trenowalo+' z '+z.osob+' osób, treningów '+z.treningi+', bieg '+km(z.metry)+'.','Plan: wykonane '+z.wykonane+' z '+z.jednostek+(z.przedNami?', przed nami '+z.przedNami:'')+'.',
    ...(koniec<dzis?['Poprzedni taki okres: treningów '+z.poprzednio.treningi+', bieg '+km(z.poprzednio.metry)+'.']:[]),...(naj?.bieg.metry?['Najwięcej kilometrów: '+naj.nazwa+', '+km(naj.bieg.metry)+'.']:[]),...(nie.length?['Niewykonane treningi: '+wymien(nie.map(a=>a.nazwa+' '+a.plan.niewykonane))+'.']:[])].join(' ')+reszta
}
const RODZAJE=[[/interwal/,'Interwały'],[/dlug\w* bieg/,'Długi bieg'],[/bieg\w* ciagl|ciagl\w* bieg/,'Bieg ciągły'],[/podbieg/,'Podbiegi'],[/fartlek/,'Fartlek'],[/progres/,'Progresja'],[/rytm/,'Rytmy'],[/spokojn/,'Spokojny bieg'],[/mieszan/,'Trening mieszany']]
export async function ostatnieWykonania(tekst,daj){
  const t=plaski(tekst),typ=/(ostatni|poprzedni|kolejn)\w*.*(wykonani|razy|raz\b|czter|\b4\b|trzy|\b3\b)/.test(t)&&RODZAJE.find(([w])=>w.test(t))?.[1]
  if(!typ||!/wykonani|razy/.test(t))return null
  const r=await daj('jednostka',typ)
  if(!r)return null
  if(!r.wykonania.length)return typ+': w planie nie ma jeszcze wykonanej jednostki tego rodzaju, połączonej z wpisem w dzienniku.'
  const inne=r.wykonania.some(w=>!w.taSama)
  return typ+', ostatnie wykonania: '+r.wykonania.map(w=>dzienPl(w.data)+(w.metry?', '+km(w.metry):'')+(w.tempo?', średnio '+min(w.tempo)+'/km':'')+(w.taSama?'':' (inny układ)')).join('; ')+'.'+(inne?' Jednostki o innym układzie nie da się wprost porównać.':'')+' Średnie tempo obejmuje cały trening, z przerwami.'
}
