// Wzorcowe odpowiedzi do kontraktu danych Wiesława. To nie jest Wiesław: żadnego dialogu, modelu ani głosu.
// Każde zdanie powstaje wyłącznie z pól kontraktu (one/kontrakt-wieslawa.mjs) i pokazuje, co wolno powiedzieć, a czego nie.
const zegar=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+r:m+':'+r}
const odmiana=(n,a,b,c)=>n+' '+(n===1?a:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?b:c)
// Czas trwania słowami, w bierniku („zatrzymałeś się na 5 minut”, „zarejestrowano 1 minutę postojów”).
export const trwanie=s=>{if(s>0&&s<1)return 'mniej niż sekundę';s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60
  return [h&&odmiana(h,'godzinę','godziny','godzin'),m&&odmiana(m,'minutę','minuty','minut'),(r||!h&&!m)&&odmiana(r,'sekundę','sekundy','sekund')].filter(Boolean).join(' ')}
// Pięć stanów wiedzy o postojach (ESC-21). Zdanie o braku postojów pada wyłącznie przy stanie 'bez postojów'.
export const POSTOJE={
  'bez postojów':()=>'Biegłeś bez postojów.',
  'postoje':p=>'Łącznie zatrzymałeś się na '+trwanie(p.sekundy)+'.',
  'częściowy pomiar':p=>{const n=p.zPomiarem+p.bezPomiaru;return (p.sekundy>0?'Na '+p.zPomiarem+' z '+n+' treningów zarejestrowano '+trwanie(p.sekundy)+' postojów.':'Na '+p.zPomiarem+' z '+n+' treningów nie zarejestrowano postojów.')+' Dla '+(p.bezPomiaru===1?'jednego':'pozostałych '+p.bezPomiaru)+' brakuje pomiaru.'},
  'brak pomiaru':()=>'Nie mam wystarczających danych, żeby policzyć czas postojów.',
  'brak biegów':()=>'W tym okresie nie ma biegów z dystansem i czasem, więc nie ma czego liczyć.'}
const tempo=t=>zegar(t)+'/km',km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km'
const biegi=n=>n===1?'1 biegu':n+' biegów',wBiegach=n=>n===1?'1 biegu':n+' biegach',weszlo=n=>n===1?'wszedł':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?'weszły':'weszło',bieg=n=>n===1?'1 bieg':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?n+' biegi':n+' biegów'
export const PYTANIA=['Jakie było moje średnie tempo w ostatnim tygodniu?','Ile czasu byłem faktycznie w ruchu?','Ile czasu straciłem na postojach?','Jakie było moje tempo bez postojów?','Czy jestem szybszy niż miesiąc temu?',
  'Ile kilometrów ma pełny pomiar czasu ruchu?','Czy wszystkie treningi zostały uwzględnione w analizie?','Dlaczego średnie tempo różni się od tego na zegarku?']
export function wzorcowe(d){
  const o=d.okresy.ostatnie7dni,c=o.calkowite,r=o.wRuchu,k=o.kompletnosc,u=d.udzialWAnalizie.ostatnie7dni,m=d.miesiacDoMiesiaca,brak='W ostatnich 7 dniach nie mam biegów z dystansem i czasem, więc nie podam tempa.'
  const zasieg=k.pelna?'Każdy bieg ma pomiar czasu ruchu.':'Pomiar czasu ruchu '+(k.biegowZPomiarem===1?'ma':'mają')+' '+k.biegowZPomiarem+' z '+biegi(k.biegow)+' ('+km(k.metryZPomiarem)+' z '+km(k.metry)+').'
  const por=x=>x.stan!=='policzone'?null:tempo(x.teraz)+' teraz wobec '+tempo(x.wczesniej)+' wcześniej ('+bieg(x.biegow[0])+' i '+bieg(x.biegow[1])+')'
  const POWOD={postoje:p=>'One podaje osobno tempo całkowite, a zegarek zwykle tempo w ruchu. Postoje w tym okresie: '+zegar(p.sekundy)+'.','biegi bez pomiaru czasu ruchu':p=>'Biegi bez pomiaru czasu ruchu ('+p.biegow+', '+km(p.metry)+') nie wchodzą do tempa w ruchu.',
    'biegi bez dystansu poza tempem':p=>'Biegi bez dystansu ('+p.biegow+') nie wchodzą do tempa.','biegi bez czasu poza tempem':p=>'Biegi bez czasu ('+p.biegow+') nie wchodzą do tempa.','odrzucone pomiary':p=>'Błędne pomiary odrzucone z obliczeń (biegów: '+p.biegow+').',
    'średnia z sum, nie średnia temp':()=>'Średnie tempo to łączny czas przez łączny dystans, a nie średnia z temp poszczególnych biegów, więc dłuższe biegi ważą więcej.'}
  return [
    !c.biegow?brak:'Ostatnie 7 dni: średnie tempo całkowite, z postojami, '+tempo(c.tempo)+' z '+biegi(c.biegow)+', '+km(c.metry)+' w '+zegar(c.sekundy)+'.'+(r.biegow?' W ruchu '+tempo(r.tempo)+'. '+zasieg:' Żaden bieg nie ma pomiaru czasu ruchu.'),
    !r.biegow?'Żaden bieg z ostatnich 7 dni nie ma pomiaru czasu ruchu. Czas całkowity to '+zegar(c.sekundy)+'.':'W ruchu '+zegar(r.sekundy)+' w '+wBiegach(r.biegow)+' z pomiarem.'+(k.pelna?'':' Biegi bez pomiaru ('+o.bezPomiaruRuchu.biegow+', '+km(o.bezPomiaruRuchu.metry)+') nie wchodzą do tej sumy.'),
    POSTOJE[o.postoje.stan](o.postoje),
    !r.biegow?'Nie podam tempa bez postojów: żaden bieg nie ma pomiaru czasu ruchu. Tempo całkowite to '+(c.biegow?tempo(c.tempo):'brak')+'.':'Tempo w ruchu: '+tempo(r.tempo)+' z '+km(r.metry)+'. '+zasieg,
    m.calkowite.stan!=='policzone'?'Nie porównam: w jednym z okresów nie ma biegów z dystansem i czasem.':(m.calkowite.kierunek!=='bez zmiany'&&m.calkowite.widoczna===false?'Praktycznie bez zmiany: różnica jest mniejsza niż sekunda na kilometr':({szybciej:'Tak',wolniej:'Nie',['bez zmiany']:'Bez zmiany'})[m.calkowite.kierunek])+'. Tempo całkowite z ostatnich 30 dni: '+por(m.calkowite)+'.'+(por(m.wRuchu)?' W ruchu: '+por(m.wRuchu)+(m.wRuchu.pelnyPomiar?'.':', ale nie każdy bieg ma pomiar czasu ruchu.'):' Tempa w ruchu nie porównam, bo w jednym z okresów nie ma pomiaru.'),
    !k.biegow?brak:km(k.metryZPomiarem)+' z '+km(k.metry)+' ('+k.biegowZPomiarem+' z '+biegi(k.biegow)+').',
    u.wszystkie?'Tak. Wszystkie biegi ('+u.biegow+') mają dystans i czas i weszły do tempa.':'Nie. Do tempa '+weszlo(u.wTempie)+' '+u.wTempie+' z '+biegi(u.biegow)+'.'+(u.bezDystansu?' Bez dystansu: '+u.bezDystansu+'.':'')+(u.bezCzasu?' Bez czasu: '+u.bezCzasu+'.':'')+(u.odrzucone?' Z odrzuconym pomiarem: '+u.odrzucone+'.':''),
    d.roznicaOdZegarka.ostatnie7dni.length?d.roznicaOdZegarka.ostatnie7dni.map(p=>POWOD[p.kod](p)).join(' '):'W danych z ostatnich 7 dni nie widzę powodu do różnicy.'
  ].map((odpowiedz,i)=>({pytanie:PYTANIA[i],odpowiedz}))
}
