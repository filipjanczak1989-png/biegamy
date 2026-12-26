// Raport operacyjny i finansowy klubu Flagship, policzony tymi samymi poleceniami, które widzi właścicielka. Kwoty i ludzie są zmyśleni.
//   node one/zywe/raport-flagship.mjs <katalog klubu> <plik.md>
// Czyta kopię baz, więc klub zostaje bez zmian. W raporcie są sumy, nie ma nazw osób.
import {cpSync,mkdtempSync,rmSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {ORG,OSOBY,PERSONEL,STUDIO,WLASCICIEL} from './flagship-obsada.mjs'
import {kontaOsob,otworz} from './serwer.mjs'
import {ruchy} from './ruch.mjs'
import {dodajDni} from '../studio/wspolne.mjs'

const [skad,plik]=process.argv.slice(2)
if(!skad||!plik){console.error('Użycie: raport-flagship.mjs <katalog klubu> <plik.md>');process.exit(2)}
const kopia=mkdtempSync(join(tmpdir(),'one-raport-'))
cpSync(skad,kopia,{recursive:true})
const stan=JSON.parse(readFileSync(join(kopia,'stan.json'),'utf8')),L=await otworz(kopia,kontaOsob(kopia,OSOBY),{ruch:true})
try{
  const R=ruchy({adres:L.adres,wystaw:id=>L.testowy.wystaw('sub-'+id,{waznosc:3600000}),org:ORG,osoby:OSOBY}),pyt=(typ,q={})=>R.os(WLASCICIEL,typ,q)
  const okres={od:dodajDni(stan.budowa,-27),do:stan.budowa}
  const f=await pyt('analizaFinansow',okres),k=await pyt('analizaKlientow',okres),o=await pyt('analizaObiektu',okres),p=await pyt('analizaPersonelu',okres),t=await pyt('rozliczenieTrenerow',okres),w=await pyt('raportWykorzystania'),s=await pyt('silaKlubu'),ob=await pyt('obiekt'),u=JSON.parse(readFileSync(join(kopia,'urzadzenia.json'),'utf8'))
  if(R.odmowy.size)throw Error('Raport nie dostał wszystkich danych: '+[...R.odmowy.keys()])
  const zl=g=>(g/100).toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2})+' zł',tab=(g,l)=>['| '+g.join(' | ')+' |','|'+g.map((_,i)=>i?'---:|':'---|').join(''),...l.map(x=>'| '+x.join(' | ')+' |'),''].join('\n')
  const z=f.zrealizowane,rodzaje=Map.groupBy(ob.stanowiska.filter(x=>x.aktywne!==false),x=>x.rodzaj)
  writeFileSync(plik,['# '+STUDIO+': raport klubu','',
    '**Wszystko tu jest zmyślone: ludzie, wizyty i kwoty.** Klub przeżył '+Math.round((new Date(stan.budowa)-new Date(stan.poczatek))/864e5)+' dni prawdziwymi poleceniami serwera. Okres raportu: '+okres.od+' – '+okres.do+'. Raport powstaje poleceniem `node one/zywe/raport-flagship.mjs`.','',
    '## Obiekt','',tab(['Co','Ile'],[['Klienci',k.wszyscy],['Pracownicy',PERSONEL.length],['Stanowiska',ob.stanowiska.length],...[...rodzaje].map(([r,l])=>['– '+r,l.length]),['Urządzenia sparowane (symulatory)',u.length],['Wariant',w.wariant]]),
    '## Ruch w klubie','',tab(['Miara','Wynik'],[['Wizyty',k.wizyt],['Osoby, które przyszły',k.aktywni],['Wizyty na osobę w tygodniu',k.naTydzien],['Średni czas wizyty',k.czasWizyty+' min'],['Najwięcej wejść w godzinie','około '+w.szczyt+':00'],['Terminy zajęć',w.zajecia.terminow],['Wypełnienie zajęć',w.zajecia.wypelnienie+'%'],['Zapytania w okresie',k.lejek.zapytan],['Zapytania, które zostały klientami',k.lejek.konwersja+'%']]),
    '## Finanse (symulacja)','',tab(['Pozycja','Kwota'],[['Należności brutto',zl(z.naleznosciBrutto)],['Należności netto',zl(z.naleznosciNetto)],['Wpłaty',zl(z.wplaty)],['Koszty serwisu',zl(z.kosztySerwisu)],['Koszt prowadzących',zl(z.kosztProwadzacych)],['Zaległości na dziś',zl(f.naDzis.zaleglosci)],['Przychód powtarzalny na 30 dni',zl(f.naDzis.powtarzalny)],['Odnowienia w następnych 30 dniach',zl(f.prognoza.odnowienia)],['Przychód na osobę',zl(f.arpu)]]),
    'Koszty nie obejmują czynszu, mediów, etatów ani rat za sprzęt, bo klub ich tu nie wpisuje. To nie jest wynik firmy.','',
    '### Sprzedaż według produktu','',tab(['Produkt','Sztuk','Brutto'],f.produkty.map(x=>[x.nazwa,x.sztuk,zl(x.brutto)])),
    '### Wynik zajęć','',tab(['Zajęcia','Terminy','Osoby','Przychód','Prowadzący','Wynik'],f.zajecia.map(x=>[x.nazwa+' '+x.godzina,x.terminow,x.osob,zl(x.przychod),zl(x.koszt),zl(x.wynik)])),
    '## Trening siłowy','',s.zaMalo?'Za mało osób, żeby pokazać sumy.\n':tab(['Miara','Wynik'],[['Treningi',s.sesji],['Osoby',s.osob],['Średni czas',s.sredniaMinut+' min'],['Dokończone',s.doKonca+'%']]),
    '## Zespół','',tab(['Miara','Wynik'],[['Osoby z grafikiem lub zajęciami',p.osoby.length],['Godziny grafiku',Math.round(p.osoby.reduce((n,x)=>n+x.godzinGrafiku,0))],['Prowadzący do rozliczenia',t.length],['Zajęcia do rozliczenia',t.reduce((n,x)=>n+x.zajec,0)],['Razem do rozliczenia',zl(t.reduce((n,x)=>n+(x.doRozliczenia??0),0))]]),
    '## Stanowiska','',tab(['Najczęściej używane','Minuty','Wykorzystanie'],o.najczesciej.map(x=>[x.nazwa,x.minuty,x.procent+'%'])),
    'Wykorzystanie liczy się od całej doby, bo klub jest otwarty bez przerwy. W budowie tylko część wizyt ma trening na maszynie z ekranem, więc te procenty nie mówią nic o prawdziwej siłowni.',''
  ].join('\n'))
  console.log('Raport: '+plik)
}finally{await L.zamknij();rmSync(kopia,{recursive:true,force:true})}
