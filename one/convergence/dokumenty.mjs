// Regulamin, polityka prywatności i zgody na dane o zdrowiu na stronach One. Treść to pliki z one/dokumenty z tego samego wydania, więc
// zawsze wiadomo, co kto przyjął.
// Dopóki w tekście zostaje oznaczenie projektu albo miejsce do uzupełnienia, środowisko beta nie ruszy (one/hosting/gospodarz.mjs).
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {ZDROWIE,wymagaj} from '../genesis/zdarzenia.mjs'

const PLIKI={regulamin:['/regulamin','REGULAMIN-BETY.md'],prywatnosc:['/prywatnosc','POLITYKA-PRYWATNOSCI.md'],zdrowie:['/zdrowie','ZGODY-ZDROWIE.md']}
const ROZDZIALY={tetno:'Tętno',odczucia:'Odczucia',zywienie:'Żywienie',regeneracja:'Regeneracja',bol:'Ból i dyskomfort'}
// Bez tych trzech One nie ruszy. Pozostałe rodzaje danych są zamknięte, dopóki ich rozdział nie pojawi się w zatwierdzonym tekście:
// dopisanie rozdziału do ZGODY-ZDROWIE.md jest jedynym sposobem, żeby je otworzyć.
export const PODSTAWOWE=['tetno','odczucia','zywienie']
const skrot=t=>createHash('sha256').update(t).digest('hex').slice(0,16)
const bezpieczny=t=>t.replace(/[&<>"]/g,z=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[z])
const wiersz=t=>bezpieczny(t).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/`(.+?)`/g,'<code>$1</code>')
  .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+|\/[a-z]+)\)/g,'<a href="$2">$1</a>')
// Tyle Markdownu, ile jest w tych plikach: nagłówki, akapity, listy, tabele, uwaga na początku.
export function html(tekst){
  const komorki=w=>w.trim().slice(1,-1).split('|').map(k=>wiersz(k.trim()))
  return tekst.trim().split(/\n{2,}/).map(blok=>{
    const linie=blok.split('\n'),n=/^(#{1,3}) (.+)$/.exec(blok)
    if(n)return `<h${n[1].length}>${wiersz(n[2])}</h${n[1].length}>`
    if(linie.every(l=>l.startsWith('- ')))return '<ul>'+linie.map(l=>'<li>'+wiersz(l.slice(2))+'</li>').join('')+'</ul>'
    if(linie.length>2&&linie.every(l=>l.startsWith('|')))
      return '<div class="tabela"><table><thead><tr>'+komorki(linie[0]).map(k=>'<th>'+k+'</th>').join('')+'</tr></thead><tbody>'+
        linie.slice(2).map(l=>'<tr>'+komorki(l).map(k=>'<td>'+k+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
    if(linie.every(l=>l.startsWith('>')))return '<blockquote>'+wiersz(linie.map(l=>l.replace(/^> ?/,'')).join(' '))+'</blockquote>'
    return '<p>'+wiersz(linie.join(' '))+'</p>'
  }).join('\n')
}
// Co jeszcze nie pozwala pokazać dokumentu prawdziwym osobom. Nawias, po którym stoi adres, to link.
export const braki=tekst=>[...(/\bPROJEKT\b/.test(tekst)?['oznaczenie PROJEKT']:[]),...[...tekst.matchAll(/\[([^\]]+)\](?!\()/g)].map(m=>m[1])]
// Trzy zgody w jednym pliku: część wspólna i po jednym rozdziale na rodzaj danych. Ekran pokazuje ten sam tekst, bez znaczników. Każda zgoda
// ma własną wersję, złożoną z części wspólnej i swojego rozdziału: zmiana jednego rozdziału nie unieważnia pozostałych dwóch.
export function zgody(tekst){
  const [wspolna,...rozdzialy]=tekst.trim().split(/\n(?=## )/),czysty=t=>t.replace(/\*\*(.+?)\*\*/g,'$1').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1')
  const bloki=t=>t.trim().split(/\n{2,}/).slice(1).filter(b=>!b.startsWith('>')),punkty=b=>b.split('\n').map(l=>czysty(l.slice(2))),lista=b=>b.split('\n').every(l=>l.startsWith('- '))
  const kategorie={}
  for(const r of rozdzialy){
    const nazwa=/^## (.+)$/m.exec(r)[1],kategoria=ZDROWIE.find(k=>ROZDZIALY[k]===nazwa),[oswiadczenie,opis,...reszta]=bloki(r)
    wymagaj(kategoria&&!kategorie[kategoria]&&!reszta.length&&/^Zgadzam się/.test(oswiadczenie??'')&&lista(opis??''),503,'Nieczytelny rozdział zgód na dane o zdrowiu: '+nazwa)
    kategorie[kategoria]={nazwa,oswiadczenie:czysty(oswiadczenie),punkty:punkty(opis),wersja:skrot(wspolna.trim()+'\n'+r.trim())}
  }
  wymagaj(PODSTAWOWE.every(k=>kategorie[k]),503,'Brakuje zgody na któryś rodzaj danych o zdrowiu')
  return {wspolne:bloki(wspolna).flatMap(b=>lista(b)?punkty(b):[czysty(b.split('\n').join(' '))]),kategorie}
}
// bez: dokumenty, których ta odmiana One nie ma. Tryb prywatny na jednym komputerze nie ma regulaminu, bo nikt tu nikomu nie świadczy usługi.
export function dokumenty(katalog=fileURLToPath(new URL('../dokumenty/',import.meta.url)),{bez=[]}={}){
  const strony=new Map(),wynik={braki:[]}
  for(const [nazwa,[adres,plik]] of Object.entries(PLIKI).filter(([n])=>!bez.includes(n))){
    const tekst=readFileSync(join(katalog,plik),'utf8').replaceAll('\r\n','\n'),tytul=/^# (.+)$/m.exec(tekst)[1]
    wynik[nazwa]={adres,tytul,wersja:skrot(tekst),...(nazwa==='zdrowie'?zgody(tekst):{})}
    wynik.braki.push(...braki(tekst).map(b=>tytul+': '+b))
    strony.set(adres,`<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${bezpieczny(tytul)}</title>
<link rel="stylesheet" href="/genesis.css">
<link rel="stylesheet" href="/design3/one.css">
</head>
<body>
<label class="ds-motyw" title="Jasny motyw"><input type="checkbox" id="ds-jasny" aria-label="Jasny motyw"><span aria-hidden="true"></span></label>
<main class="dokument">
${html(tekst)}
</main>
</body>
</html>
`)
  }
  return {...wynik,strona:adres=>strony.get(adres)??null}
}
