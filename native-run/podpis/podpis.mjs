// Stały podpis aplikacji „BiegaMy Bieg”. Uruchamia właściciel klucza na swoim komputerze. Potrzebny tylko Node, nic się nie instaluje i nic nie wychodzi do sieci.
//   node native-run/podpis/podpis.mjs klucz <plik klucza>                         zakłada klucz raz na zawsze (hasło wpisujesz w tym oknie)
//   node native-run/podpis/podpis.mjs kopia <plik klucza>                         sprawdza, czy ten plik i hasło otwierają klucz
//   node native-run/podpis/podpis.mjs podpisz <niepodpisany.apk> <plik klucza> <SHA-256 z logu budowy>
//   node native-run/podpis/podpis.mjs sprawdz <plik.apk>                          pokazuje podpis i sumę, porównuje podpis z odcisk.json
// Kto ma plik klucza i hasło, może wydać aktualizację, którą telefon przyjmie. Kto je straci, nie wyda już żadnej.
import {createCipheriv,createDecipheriv,createHash,randomBytes,scryptSync} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,openSync,fsyncSync,closeSync,renameSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {nowyKlucz,odciskCertyfikatu,podpisz,sprawdz} from './apk.mjs'
const ODCISK=fileURLToPath(new URL('./odcisk.json',import.meta.url)),KDF={N:1<<17,r:8,p:1},NAJKROTSZE=14
const suma=b=>createHash('sha256').update(b).digest('hex'),stop=t=>{throw Error(t)}

// Klucz nigdy nie leży w katalogu Git: to repozytorium jest publiczne.
export function pozaRepozytorium(plik){
  for(let k=dirname(resolve(plik));;k=dirname(k)){if(existsSync(join(k,'.git')))stop('Ten folder należy do repozytorium Git. Wybierz miejsce poza nim, na przykład pendrive.');if(k===dirname(k))return resolve(plik)}
}
const opis=k=>Buffer.from(JSON.stringify([k.v,k.nazwa,k.certyfikat,k.N,k.r,k.p]))
export function zamknij({klucz,certyfikat},haslo,kdf=KDF){
  const sol=randomBytes(16),iv=randomBytes(12),k={v:1,nazwa:'BiegaMy Bieg, klucz podpisu',certyfikat:certyfikat.toString('base64'),...kdf,sol:sol.toString('base64'),iv:iv.toString('base64')}
  const c=createCipheriv('aes-256-gcm',scryptSync(haslo.normalize('NFC'),sol,32,{...kdf,maxmem:1<<28}),iv).setAAD(opis(k))
  return JSON.stringify({...k,tresc:Buffer.concat([c.update(klucz),c.final(),c.getAuthTag()]).toString('base64')},null,1)+'\n'
}
export function otworz(tekst,haslo){
  let k;try{k=JSON.parse(tekst)}catch{stop('To nie jest plik klucza.')}
  if(k?.v!==1||!k.tresc||!(k.N<=1<<20)||k.r!==8||k.p!==1)stop('To nie jest plik klucza.')
  const b=x=>Buffer.from(x,'base64'),t=b(k.tresc),d=createDecipheriv('aes-256-gcm',scryptSync(haslo.normalize('NFC'),b(k.sol),32,{N:k.N,r:k.r,p:k.p,maxmem:1<<29}),b(k.iv),{authTagLength:16}).setAAD(opis(k)).setAuthTag(t.subarray(-16))
  try{return {klucz:Buffer.concat([d.update(t.subarray(0,-16)),d.final()]),certyfikat:b(k.certyfikat)}}catch{stop('Hasło nie pasuje do klucza.')}
}
function pytaj(tekst){
  const we=process.stdin
  if(!we.isTTY)stop('Hasło wpisuje się ręcznie, w oknie terminala.')
  // Najpierw wyłączone echo, potem pytanie, i tak do końca programu. Inaczej hasło wpisane odrobinę za wcześnie mignęłoby na ekranie.
  we.setRawMode(true);we.resume();we.setEncoding('utf8');process.stdout.write(tekst)
  return new Promise((ok,zle)=>{
    let h=''
    const koniec=f=>{we.off('data',znaki);we.pause();process.stdout.write('\n');f()}
    const znaki=s=>{for(const z of s){if(z==='\r'||z==='\n')return koniec(()=>ok(h));if(z==='\u0003')return koniec(()=>zle(Error('Przerwane.')));if(z==='\u007f'||z==='\b')h=h.slice(0,-1);else if(z>=' ')h+=z}}
    we.on('data',znaki)
  })
}
const przypiety=()=>existsSync(ODCISK)?JSON.parse(readFileSync(ODCISK,'utf8')).certyfikat:null
async function main([co,plik,klucz,oczekiwana]){
  if(co==='klucz'&&plik){
    const cel=pozaRepozytorium(plik)
    if(existsSync(cel))stop('Ten plik już istnieje. Klucza się nie zastępuje.')
    if(przypiety())stop('Aplikacja ma już swój klucz. Nowy uniemożliwiłby aktualizacje.')
    const h=await pytaj('Hasło klucza, co najmniej '+NAJKROTSZE+' znaków (nie widać go podczas pisania): ')
    if([...h].length<NAJKROTSZE)stop('Za krótkie hasło.')
    if(await pytaj('Powtórz hasło: ')!==h)stop('Hasła się różnią.')
    const n=nowyKlucz('BiegaMy Bieg'),f=openSync(cel,'wx',0o600);writeFileSync(f,zamknij(n,h));fsyncSync(f);closeSync(f)
    if(!otworz(readFileSync(cel,'utf8'),h).klucz.equals(n.klucz))stop('Zapis klucza się nie zgadza. Usuń ten plik i spróbuj ponownie.')
    console.log('Klucz zapisany: '+cel+'\nTeraz skopiuj ten plik na drugi nośnik, a hasło zapisz w menedżerze haseł.\nDo repozytorium trafia tylko ten odcisk, nie jest tajny:\n'+odciskCertyfikatu(n.certyfikat))
  }else if(co==='kopia'&&plik){
    const k=otworz(readFileSync(plik,'utf8'),await pytaj('Hasło klucza: '))
    console.log('Plik i hasło są dobre. Odcisk: '+odciskCertyfikatu(k.certyfikat))
  }else if(co==='podpisz'&&klucz){
    const apk=readFileSync(plik),wynik=plik.replace(/-niepodpisany\.apk$/,'')+'.apk'
    if(!/^[0-9a-f]{64}$/i.test(oczekiwana??''))stop('Podaj SHA-256 z logu budowy na GitHubie. Bez niego nie wiadomo, co podpisujesz.')
    if(suma(apk)!==oczekiwana.toLowerCase())stop('Suma pliku jest inna niż w logu budowy. Nie podpisuję.')
    if(existsSync(wynik)||wynik===plik)stop('Plik '+wynik+' już istnieje.')
    const k=otworz(readFileSync(pozaRepozytorium(klucz),'utf8'),await pytaj('Hasło klucza: ')),odcisk=odciskCertyfikatu(k.certyfikat)
    if(przypiety()&&przypiety()!==odcisk)stop('To inny klucz niż dotychczas. Telefon nie przyjąłby aktualizacji.')
    const p=podpisz(apk,k.klucz,k.certyfikat);writeFileSync(wynik+'.nowy',p,{flag:'wx'});renameSync(wynik+'.nowy',wynik)
    // Opis podpisanej paczki do kontroli statycznej NR-06: ten sam numer Git, nowa suma.
    const o=plik.replace(/\.apk$/,'.json');if(existsSync(o))writeFileSync(wynik.replace(/\.apk$/,'.json'),JSON.stringify({...JSON.parse(readFileSync(o,'utf8')),sha256:suma(p)},null,2)+'\n')
    console.log('Gotowe: '+wynik+'\nPodpis: '+odcisk+'\nSHA-256: '+suma(p))
  }else if(co==='sprawdz'&&plik){
    const b=readFileSync(plik),o=sprawdz(b)
    console.log('Podpis: '+o+'\nSHA-256: '+suma(b)+'\n'+(!przypiety()?'Stałego klucza jeszcze nie ma, więc nie ma z czym porównać.':o===przypiety()?'To stały klucz BiegaMy.':'UWAGA: to nie jest stały klucz BiegaMy. Nie instaluj.'))
    if(przypiety()&&o!==przypiety())process.exitCode=1
  }else{console.error(readFileSync(fileURLToPath(import.meta.url),'utf8').split('\n').filter(w=>w.startsWith('//')).map(w=>w.slice(3)).join('\n'));process.exitCode=2}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>{if(process.stdin.isTTY)process.stdin.setRawMode(false)})
