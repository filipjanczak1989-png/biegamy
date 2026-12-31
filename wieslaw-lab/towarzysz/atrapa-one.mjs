// Atrapa One do prób i pokazu integracji. To NIE jest drugie One: ma tylko tyle, żeby pokazać, że podstawowe funkcje nie przechodzą przez Wiesława.
// Alarmy trzyma prawdziwy moduł One 1.4.5 (straz.mjs, kopia tylko do odczytu), objawy rozpoznają reguły lokalne z ochrona-9. Dane syntetyczne.
import {DatabaseSync} from 'node:sqlite'
import {straz,powodyDla} from '../zamrozone-1.4.5/one/czeslaw/straz.mjs'
import {wyjasnienie} from '../zamrozone-1.4.5/one/czeslaw/bezpieczenstwo.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {rozpoznaj} from '../ochrona-9/lokalne.mjs'
import {meldunek} from '../ochrona-9/poziomy.mjs'
import {gospodarz} from './gospodarz.mjs'
export function atrapaOne({wieslaw,sciezka=':memory:',zegar=Date.now,...opcje}={}){
  const db=new DatabaseSync(sciezka)
  db.exec('CREATE TABLE IF NOT EXISTS pomocnik(konto TEXT PRIMARY KEY,d TEXT NOT NULL);CREATE TABLE IF NOT EXISTS dziennik(konto TEXT,tekst TEXT,czas INTEGER)')
  const alarmy=straz({zegar,db}),zrodlo=zrodloSyntetyczne(),propozycje=new Map(),treningi=new Map()
  let nrPropozycji=0
  const stanOchrony=k=>{const s=alarmy.stan(k);return meldunek({aktywna:Boolean(s),poziom:s?.poziom??null,nr:s?.nr??null,otwarte:s?alarmy.kopia(k).map(x=>x.rodzaj):[]})}
  const ocen=(k,t)=>{const r=rozpoznaj(k,t);return r?.zdrowie?{poziom:r.poziom??'przerwij',ktosObok:r.ktosObok,tresc:r.tresc}:null}
  const stop=k=>{treningi.set(k,false);return true}
  const pomocnik=gospodarz({wieslaw,zegar,stop,ochrona:{ocen,stan:stanOchrony,podnies:(k,p)=>alarmy.zapisz(k,p)},
    zapis:{czytaj:k=>JSON.parse(db.prepare('SELECT d FROM pomocnik WHERE konto=?').get(k)?.d??'null'),pisz:(k,d)=>db.prepare('INSERT OR REPLACE INTO pomocnik VALUES(?,?)').run(k,JSON.stringify(d))},
    // Prawdziwe One buduje tu własną propozycję (czeslawZaproponuj) i samo ją sprawdza. Atrapa tylko ją odkłada; planu nie zmienia ani teraz, ani po zatwierdzeniu.
    przyjmijZyczenie:(k,z)=>{const p={id:'p'+ ++nrPropozycji,opis:z.zdanie,rodzaj:z.rodzaj,stan:'czeka'};propozycje.set(k,p);return p},
    cofnijZyczenie:k=>propozycje.delete(k),...opcje})
  return {
    pomocnik,ochrona:stanOchrony,
    plan:k=>zrodlo.tylkoDo?.(k)?.plan??zrodlo.plan(k,{od:'0000',do:'9999'}).slice(-7),
    // Notatka do treningu przechodzi przez rozpoznawanie objawów także przy wyłączonym Wiesławie.
    zapiszNotatke(k,tekst){db.prepare('INSERT INTO dziennik VALUES(?,?,?)').run(k,String(tekst),zegar());const r=ocen(k,tekst);if(r){alarmy.zapisz(k,r.poziom);stop(k)}return {zapisano:true,ochrona:stanOchrony(k),tekst:r?.tresc??null}},
    dziennik:k=>db.prepare('SELECT tekst FROM dziennik WHERE konto=? ORDER BY czas').all(k).map(x=>x.tekst),
    start(k){if(stanOchrony(k).tryb==='blokada')return {ruszyl:false,ochrona:stanOchrony(k)};treningi.set(k,true);return {ruszyl:true}},stop,trwa:k=>treningi.get(k)===true,
    propozycja:k=>propozycje.get(k)??null,
    zatwierdz(k,id){const p=propozycje.get(k);if(p?.id!==id||p.stan!=='czeka'||stanOchrony(k).aktywna)return null;p.stan='zatwierdzona-w-atrapie';return p},
    pytanieOchrony:k=>wyjasnienie(alarmy.stan(k)),
    async wyjasnij(k,{nr,powod,potwierdzam}){const s=alarmy.stan(k);if(potwierdzam!==true||!s||s.nr!==nr||!powodyDla(s.poziom).includes(powod))return false;const ok=alarmy.wyjasnij(k,{nr,powod})==='zamkniete';if(ok)await pomocnik.sprawaZamknieta(k,{powod});return ok},
    zamknij:()=>db.close()
  }
}
