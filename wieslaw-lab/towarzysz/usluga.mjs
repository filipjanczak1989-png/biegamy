// Usługa: ten sam Wiesław (pokój Let’s Talk z duszą i ochroną IX) jako osobny proces za kontraktem wieslaw-towarzysz-v1.
// Słucha wyłącznie na gnieździe lokalnym. Nie zna planu do zapisu, nie ma operacji zatwierdzania, a własny alarm tylko zgłasza do One.
//   node towarzysz/usluga.mjs <gniazdo>      symulator, bez klucza, bez sieci i bez kosztów
import {createServer} from 'node:http'
import {chmodSync,rmSync} from 'node:fs'
import {KONTRAKT_TOWARZYSZA,OPERACJE,LIMITY} from './kontrakt.mjs'
// dodatkowe: operacje dołożone przez gospodarza procesu (../pomocnik/usluga.mjs). bajty: limit jednego żądania.
export function usluga(app,{dodatkowe=null,bajty=LIMITY.bajty}={}){
  const zagrozenie=(r,room)=>{const s=room.state(),m=r?.ochrona??s.ochrona;return r?.held||s.held?{poziom:m?.poziom&&m.poziom!=='nieznany'?m.poziom:'przerwij',nr:s.explain?.nr??null}:null}
  const wykonaj={
    async tura({konto,tura,tekst,zgody,potwierdzenie=false,odebrano=null}){
      const room=app.open(konto);if(Number.isInteger(odebrano))room.ack(odebrano)
      const przed=room.state().spent,r=await room.run({text:tekst,...(potwierdzenie===true?{receipts:true}:{}),consent:zgody?.model===true,zgodaOchrony:zgody?.ochrona===true})
      const odczyt=r?.odczyt?.stan==='w-toku'?r.odczyt.nr:null
      if(!r||r.stale)return {kontrakt:KONTRAKT_TOWARZYSZA,tura,tekst:'',cisza:true,zagrozenie:zagrozenie(r,room),odczyt}
      return {kontrakt:KONTRAKT_TOWARZYSZA,tura,tekst:r.text??'',cisza:r.silent===true,zrodlo:r.source,zagrozenie:zagrozenie(r,room),zyczenie:r.zyczenie??null,cofnijZyczenie:r.cofnijZyczenie===true,sterowanie:r.sterowanie??null,oddajOne:Boolean(r.proposal||r.report||r.limit||r.source==='awaria'),
        odczyt,...(r.receipt?{odbior:r.receipt}:{}),kosztUSD:Math.max(0,room.state().spent-przed)}
    },
    odebrano({konto,nr}){return {ok:Number.isInteger(nr)&&app.open(konto).ack(nr)}},
    async odczyt({konto,nr}){const room=app.open(konto),r=await room.odczyt?.(nr);return {ok:true,zagrozenie:zagrozenie(r,room),tekst:r?.text??''}},
    przerwij({konto}){app.open(konto).cancel();return {ok:true}},
    'cofnij-zgody'({konto,model=true,ochrona=true}){const room=app.open(konto);if(model)room.revoke();else if(ochrona)room.cofnijZgodeOchrony?.();return {ok:true}},
    zapomnij({konto,wszystko}){const room=app.open(konto);room.revoke();room.forget();if(wszystko===true)room.memory?.usunWszystko();return {ok:true}},
    // Zamknięcie własnej kopii sprawy po świadomej decyzji w One. Inny numer, czyli nowsza sprawa, zostaje otwarty.
    async 'sprawa-zamknieta'({konto,nr,powod}){try{const r=await app.open(konto).resolve({nr,powod,potwierdzam:true});return {ok:r?.zamkniete===true}}catch{return {ok:false}}},
    stan({konto}){const s=app.open(konto).state();return {ok:true,zagrozenie:zagrozenie(null,app.open(konto)),tryb:s.mode}}
  }
  Object.assign(wykonaj,dodatkowe?.(wykonaj,zagrozenie))
  return createServer(async(z,o)=>{
    try{
      const op=z.url.slice(1);if(z.method!=='POST'||!OPERACJE.includes(op)&&!(dodatkowe&&Object.hasOwn(wykonaj,op)))throw Error()
      let t='';z.setEncoding('utf8');for await(const d of z){t+=d;if(t.length>bajty)throw Error()}
      const w=await wykonaj[op](JSON.parse(t));o.setHeader('content-type','application/json');o.end(JSON.stringify(w))
    }catch{o.writeHead(400);o.end('{}')}
  })
}
if(import.meta.main){
  delete process.env.ANTHROPIC_API_KEY
  const {uruchom}=await import('../wieslaw-4/serwer.mjs')
  const gniazdo=process.argv[2],{app,opis}=uruchom({argv:['--proba','--ochrona','--atrapa-czytnika','--widok','technika'],env:{WIESLAW_PROBA_OPOZNIENIE:process.env.WIESLAW_PROBA_OPOZNIENIE}})
  if(process.platform!=='win32')rmSync(gniazdo,{force:true})
  usluga(app).listen(gniazdo,()=>{if(process.platform!=='win32')chmodSync(gniazdo,0o600);console.log('gotowa',opis)})
}
