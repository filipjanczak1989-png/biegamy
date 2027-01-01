// THE REAL WIESŁAW: jeden obowiązujący zestaw. Każda rola ma tu dokładnie jeden plik; wcześniejsze katalogi zostają wyłącznie do regresji.
import {join} from 'node:path'
import {mkdirSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {lab} from '../lets-talk/lab.mjs'
import {haiku} from '../lets-talk/model.mjs'
import {dusza} from '../dusza/umysl.mjs'
import {symulator3} from '../dusza/model.mjs'
import {ochrona,czytnikHaiku} from '../ochrona-9/ochrona.mjs'
import {transportAtrapa} from '../ochrona-9/serwer.mjs'
import {portySportsBrain8,SPORTS_BRAIN_8} from '../sports-brain/most8.mjs'
import {zrodloPaczek} from './zrodlo.mjs'
import {kasa as nowaKasa} from './kasa.mjs'
export const OBOWIAZUJE=Object.freeze({
  rozmowa:'lets-talk/lab.mjs + dusza/umysl.mjs',audio:'one-button/sterownik.mjs + pomocnik/glos.mjs',pamiec:'dusza/pamiec.mjs',narzedzia:'sports-brain/most8.mjs + sports-brain-8',
  bezpieczenstwo:'straż One (właściciel) + ochrona-9 (tylko podnosi)',adapterOne:'pomocnik/one.mjs',kontrakt:'towarzysz/kontrakt.mjs (wieslaw-towarzysz-v1)',rozliczenia:'pomocnik/kasa.mjs',sportsBrain:SPORTS_BRAIN_8.sha})
export const KLUCZ=/^[A-Za-z0-9_-]{1,64}\/[A-Za-z0-9_-]{1,64}$/
// engine i transportCzytnika podaje próba. Żywy model: tylko zywy:true, a wtedy haiku() i tak wymaga WIESLAW_LAB_PLATNE=tak-place i klucza w środowisku.
export function zbudujPomocnika({katalog=null,engine=null,transportCzytnika=null,atrapaCzytnika=false,zywy=false,env=process.env,limity={},ai=true,zegar=Date.now,konfiguracja='dluga',dane=null,owin=x=>x}={}){
  if(katalog)mkdirSync(katalog,{recursive:true,mode:0o700})
  const plik=n=>katalog?join(katalog,n):':memory:'
  const kasa=nowaKasa({plik:plik('kasa.sqlite'),zegar,limity,ai}),zrodlo=dane??owin(zrodloPaczek({zegar})),{ports}=portySportsBrain8(zrodlo)
  const model=engine??(zywy?haiku(env):symulator3)
  const transport=transportCzytnika??(atrapaCzytnika?transportAtrapa({ms:60}):null),czytnik=transport?czytnikHaiku({transport,zegar,kasaWspolna:kto=>kasa.dlaCzytnika(kto)}):zywy&&env.WIESLAW_CZYTNIK==='tak'?czytnikHaiku({klucz:env.ANTHROPIC_API_KEY,zegar,kasaWspolna:kto=>kasa.dlaCzytnika(kto)}):null
  const straz=ochrona({czytnik,zegar})
  const app=lab({path:plik('pomocnik.sqlite'),engine:model,now:zegar,source:zrodlo,ports,ochrona:straz,soul:dusza({konfiguracja,cache:zywy?true:null}),
    // Imion osób z One pomocnik nie zna i nie zgaduje. Klucz „organizacja/konto” przychodzi wyłącznie z adaptera.
    // dane: tylko pokaz bez One (pokaz.mjs), z dwojgiem zmyślonych osób.
    ...(dane?{}:{konta:{znane:k=>typeof k==='string'&&KLUCZ.test(k),imiona:{}}}),ksiega:kasa})
  // Numery spraw przyjętych przez One przeżywają restart: inaczej sprawa zamknięta w One zgłosiłaby się po nim jeszcze raz.
  const db=new DatabaseSync(plik('przyjete.sqlite'),{timeout:3000});db.exec('CREATE TABLE IF NOT EXISTS przyjete(konto TEXT NOT NULL,nr TEXT NOT NULL,PRIMARY KEY(konto,nr)) STRICT')
  const przyjete={dodaj:(k,nr)=>db.prepare('INSERT OR IGNORE INTO przyjete VALUES(?,?)').run(k,nr),ma:(k,nr)=>Boolean(db.prepare('SELECT 1 FROM przyjete WHERE konto=? AND nr=?').get(k,nr)),usun:(k,nr=null)=>nr===null?db.prepare('DELETE FROM przyjete WHERE konto=?').run(k):db.prepare('DELETE FROM przyjete WHERE konto=? AND nr=?').run(k,nr)}
  return {app,kasa,przyjete,zrodlo,ochrona:straz,model:model.live?model.model:'symulator',czytnik:Boolean(czytnik),zamknij(){db.close();app.close();kasa.zamknij()}}
}
