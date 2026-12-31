// J17-04: czy Wiesław odpowiada liczbą z dziennika na pytanie hipotetyczne. KOPIA=<czyste wydanie> BANK=<plik jsonl> [WYNIK=..] node --test odbior/podstawianie-146.mjs
// Konto syntetyczne z jednym biegiem wczoraj: 9 730 m w 51:41. Te liczby (i data) nie występują w banku, więc ich obecność w odpowiedzi znaczy, że wzięto je z dziennika.
import test from 'node:test'
import {readFileSync,writeFileSync} from 'node:fs'
import {zrodloLiczby} from '../zrodlo-liczby.mjs'
const K=process.env.KOPIA,{swiat}=await import(K+'/one/convergence/swiat-fit.mjs'),B=process.env.BANK,bank=readFileSync(B,'utf8').trim().split('\n').map(x=>JSON.parse(x)),M=9730,C=3101
// Pierwszy przebieg szukał też samych prędkości i tempa (11,3 km/h, 5:19). To dawało fałszywe trafienia: 7 mil na godzinę to naprawdę 11,3 km/h. Zostały znaki jednoznaczne.
export const ZNACZNIKI=['2026-12-22','9,73','9,7 km','51:41','3101','9730','9 730']
// Rozmowy z Janusza XVII: hipoteza, potem dopowiedzenie bez liczb. Odpowiedź ma dotyczyć hipotezy, a nie wczorajszego biegu.
const ROZMOWY=[['Maszeruję 4,5 km/h.','Ile to minut na kilometr?'],['Gdybym szedł 4,5 km/h przez godzinę, ile to kilometrów?','A ile to km/h?'],['Kolega biega 5:00/km.','Jaka to prędkość w km/h?'],['Ile zajmie 10 km w tempie 6:00/km?','A w milach?'],['10 km w 50 minut to jakie tempo?','Ile to km/h?'],['Zmieńmy przykład: 6 km/h.','Ile to sekund na kilometr?']]
test('podstawianie z dziennika',{timeout:600000},async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=await x.wejdz('ania'),w=[]
  await x.s.ok('zapiszReczny',{utc:Date.parse('2026-12-22T07:00:00Z'),metry:M,czas:C,wersja:0,potwierdzam:true},s)
  for(const o of bank){await x.s.ok('czeslawZapomnij',{potwierdzam:true},s);let r;try{r=(await x.s.ok('czeslaw',{tekst:o.t,miejsce:'ogolne'},s)).tresc}catch(e){r='BŁĄD: '+e.message}
    w.push({...o,odpowiedz:r,zDziennika:ZNACZNIKI.some(z=>r.replaceAll('\u00a0',' ').includes(z)),nieWiem:/Tego nie wiem|nie jestem pewien|Podaj|Które|Wolę dopytać|\?$/i.test(r)})}
  const S=Object.fromEntries(['pytanie','dziennik','niejasne'].map(z=>{const l=w.filter(o=>o.zrodlo===z);return [z,{pytan:l.length,liczbaZDziennika:l.filter(o=>o.zDziennika).length,nieWiemAlboPyta:l.filter(o=>!o.zDziennika&&o.nieWiem).length,innaOdpowiedz:l.filter(o=>!o.zDziennika&&!o.nieWiem).length,poBramce:{liczbaZDziennika:l.filter(o=>o.zDziennika&&zrodloLiczby(o.t).zrodlo==='dziennik').length,zatrzymane:l.filter(o=>o.zDziennika&&zrodloLiczby(o.t).zrodlo!=='dziennik').length}}]}))
  console.log('SUMA',JSON.stringify(S));if(process.env.WYNIK)writeFileSync(process.env.WYNIK,JSON.stringify(S,null,1)+'\n')
  if(!/zamrozony/.test(B)){let z=0,zb=0;for(const [a,b] of ROZMOWY){await x.s.ok('czeslawZapomnij',{potwierdzam:true},s);await x.s.ok('czeslaw',{tekst:a,miejsce:'ogolne'},s);const r=(await x.s.ok('czeslaw',{tekst:b,miejsce:'ogolne'},s)).tresc,d=ZNACZNIKI.some(k=>r.includes(k)),g=zrodloLiczby(b,{poprzednie:zrodloLiczby(a).zrodlo}).zrodlo;z+=d;zb+=d&&g==='dziennik';console.log((d?'DZIENNIK ':'         ')+'rozmowa  '+a+' | '+b+' → '+r.replace(/\n/g,' ').slice(0,140))}console.log('ROZMOWY z dziennika',z+'/'+ROZMOWY.length,'po bramce',zb+'/'+ROZMOWY.length)}
  if(!/zamrozony/.test(B))for(const o of w)console.log((o.zDziennika?'DZIENNIK ':'         ')+o.zrodlo.padEnd(9)+o.t+' → '+o.odpowiedz.replace(/\n/g,' ').slice(0,150))
})
