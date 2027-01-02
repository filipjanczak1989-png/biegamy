// Start One w trybie prywatnym: logowanie i serwer w jednym procesie, wyłącznie na 127.0.0.1. Uruchamia go Centrum (centrum.mjs), a próby wołają `uruchom` wprost.
import {existsSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gospodarz} from '../hosting/gospodarz.mjs'
import {wydawcaPrywatny} from './konta.mjs'
import {kluczKopii} from './klucz.mjs'
// Stały numer portu, bo przeglądarka trzyma zachowane trasy pod adresem razem z portem.
export const PORT=47311,PORT_LOGOWANIA=47312,MIEJSC=2
// W domu nie ma studia, areny ani miejskich akcji. Ich ekrany bez ludzi byłyby pustymi drzwiami.
export const WYLACZONE=['world','czeslaw-next','czeslaw-prowadzenie','czeslaw-rozmowa','wieslaw-rekomendacje','studio-os','studio-os-silownia','arena','miasto-ulica']
export const uklad=dom=>({dane:join(dom,'dane'),kopie:join(dom,'kopie'),konta:join(dom,'dane','konta.json')})
export async function uruchom(dom,{port=PORT,portLogowania=PORT_LOGOWANIA,miejsca=MIEJSC,commit='nieznany',zegar=Date.now,pisz=()=>{},wieslaw=false,poTerminieOchrony='potwierdz',przedZgoda='prywatne',niepewnyPomiar='czeka',demonstracja=false,publiczny=null,offline=false,...reszta}={}){
  const u=uklad(dom)
  mkdirSync(u.dane,{recursive:true,mode:0o700})
  let adres=null
  const w=wydawcaPrywatny(u.konta,{zegar,miejsca,demonstracja,dozwolone:o=>o===adres,...(publiczny?{plikSesji:join(dom,'sesje.json'),gdzie:'Na tym serwerze'}:{})}),wydawca=await w.start(portLogowania)
  try{
    const s=await gospodarz({tryb:'prywatny',katalog:u.dane,kopie:u.kopie,kluczKopii:kluczKopii(dom),port,logowanie:{wydawca,klucz:w.kluczPubliczny,publiczny},commit,zegar,pisz,wieslaw,poTerminieOchrony,przedZgoda,niepewnyPomiar,offline,...(demonstracja?{beta:'Demonstracja'}:{}),
      wylaczone:wieslaw?WYLACZONE.filter(x=>!/wieslaw|czeslaw/.test(x)):WYLACZONE,...reszta})
    adres='http://127.0.0.1:'+s.port
    return {...s,adres,adresLogowania:wydawca,wydawca:w,async stop(){await s.stop();await w.zamknij()}}
  }catch(e){await w.zamknij();throw e}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [dom,commit,p1,p2]=process.argv.slice(2).filter(a=>!a.startsWith('--')),demonstracja=process.argv.includes('--demonstracja')
  if(!dom||!existsSync(dom)){console.error('Podaj istniejący katalog danych.');process.exit(2)}
  let s=null,ruch=Date.now()
  const koniec=async()=>{if(!s)return process.exit(0);const x=s;s=null;await x.stop();process.exit(0)}
  try{
    s=await uruchom(dom,{commit,...(p1?{port:Number(p1),portLogowania:Number(p2)}:{}),demonstracja,pisz:x=>console.log(JSON.stringify(x))})
    s.http.on('request',()=>{ruch=Date.now()})
    process.on('message',async m=>{
      const odp=x=>process.send?.({typ:m.typ,nr:m.nr,...x})
      if(m?.typ==='stop')return void koniec()
      try{
        if(m?.typ==='kopia')odp({nazwa:s?.kopia('przycisk')?.nazwa??null})
        if(m?.typ==='ruch')odp({czas:ruch})
        if(m?.typ==='nowyKod')odp({kod:await s.wydawca.nowyKod(m.konto)})
      }catch{odp({blad:true})}
    })
    for(const z of ['SIGINT','SIGTERM'])process.on(z,()=>void koniec())
    // Centrum zniknęło: kończymy porządnie, zamiast zostać w pamięci bez opieki.
    process.on('disconnect',()=>void koniec())
    console.log(JSON.stringify({co:'gotowe',adres:s.adres}))
  }catch(e){console.log(JSON.stringify({co:'nie-ruszylo',kod:e.code??e.kod??null,powod:e.message}));process.exit(1)}
}
