// Centralny rejestr odbioru: sprawdza wpisy i składa z nich tabelę. Użycie: node one/koordynacja/odbior.mjs [--zapisz]
// Stan wpisuje człowiek albo agent po przeczytaniu dowodu. Ten program pilnuje tylko tego, żeby nie dało się go wpisać bez podstawy.
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
export const STANY=['PASS','FAIL','BLOCK','INCOMPLETE','NOT TESTED','NOT APPLICABLE']
const SHA=/^[0-9a-f]{40}$/,WAGI=['','P0','P1','P2','P3']
export function sprawdz(r){
  const zle=[],nr=new Set()
  if(!SHA.test(r.one)||!SHA.test(r.nativeRun))zle.push('pełne numery One i Native Run są wymagane')
  for(const w of r.wpisy){
    const z=t=>zle.push(w.nr+': '+t)
    if(nr.has(w.nr))z('numer powtórzony');nr.add(w.nr)
    if(!STANY.includes(w.stan))z('nieznany stan '+w.stan)
    if(![r.one,r.nativeRun].includes(w.produkt))z('wynik dotyczy innego numeru i nie przechodzi na to wydanie')
    for(const p of ['wlasciciel','zakres','wplyw','warunekZamkniecia','decyzja'])if(!w[p]?.trim())z('brak pola '+p)
    if(!WAGI.includes(w.waga))z('nieznana waga '+w.waga)
    if(w.stan==='NOT TESTED'){if(w.dowod)z('niesprawdzone nie ma dowodu');continue}
    if(!SHA.test(w.dostawa??''))z('brak pełnego numeru dostawy')
    if(!w.dowod?.startsWith('https://github.com/')||!w.dowod.includes(w.dostawa))z('dowód ma wskazywać numer dostawy')
    if(!w.proby?.trim())z('brak opisu prób')
    if(['FAIL','BLOCK'].includes(w.stan)&&!w.waga)z('czerwony wynik bez wagi')
    if(w.stan==='PASS'&&w.waga)z('zaliczony wynik z wagą usterki')
  }
  return zle
}
export function tabela(r){
  const l=s=>r.wpisy.filter(w=>w.stan===s),k=t=>String(t??'').replaceAll('|','/').replaceAll('\n',' ')||'—'
  return ['# Rejestr odbioru One 1.4.7 i Native Run','',
    'Składa go `node one/koordynacja/odbior.mjs --zapisz` z pliku `odbior-1.4.7.json`. Stan na '+r.stan+'. Liczba zaliczonych wierszy nie mówi, ile produktu jest gotowe.','',
    'One `'+r.one+'`. Native Run `'+r.nativeRun+'`. Wynik dotyczy tylko tych numerów.','',
    '| Stan | Ile | Numery |','|---|---|---|',...STANY.map(s=>'| '+s+' | '+l(s).length+' | '+(l(s).map(w=>w.nr).join(', ')||'—')+' |'),'',
    '## Co z tego wynika dla użytkownika','','| Nr | Stan | Waga | Czego dotyczy | Skutek dla Filipa i Kasi | Zatrzymuje | Kiedy zamykamy | Kto poprawia |','|---|---|---|---|---|---|---|---|',
    ...r.wpisy.map(w=>'| '+[w.nr,'**'+w.stan+'**',w.waga,w.zakres,w.wplyw,w.blokuje,w.warunekZamkniecia,w.poprawia].map(k).join(' | ')+' |'),'',
    'Litery w kolumnie „Zatrzymuje”: A podstawowe One, B prywatny odbiór Filipa i Kasi, C Native Run, D Wiesław, E przejście ze starego BiegaMy, F prywatny serwer, G szersze testy.','',
    '## Dowody','',...r.wpisy.flatMap(w=>['### '+w.nr+' · '+w.zakres,'','- Właściciel: '+w.wlasciciel+'. Stan: '+w.stan+'.','- Badany numer: `'+w.produkt+'`',
      '- Dostawa: '+(w.dostawa?'['+w.dostawa+']('+w.dowod+')':'nie otrzymano'),'- Próby: '+k(w.proby),...(w.pierwszeBledy?['- Pierwsze błędy, zachowane: '+k(w.pierwszeBledy)]:[]),...(w.kontrproby?['- Kontrpróby: '+k(w.kontrproby)]:[]),...(w.ograniczenia?['- Ograniczenia: '+k(w.ograniczenia)]:[]),'- Decyzja: '+k(w.decyzja),''])].join('\n')
}
const plik=n=>new URL(n,import.meta.url)
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const r=JSON.parse(readFileSync(plik('odbior-1.4.7.json'),'utf8')),zle=sprawdz(r)
  if(zle.length){console.error(zle.join('\n'));process.exit(1)}
  if(process.argv.includes('--zapisz'))writeFileSync(plik('REJESTR-ODBIORU-1.4.7.md'),tabela(r))
  console.log('Wpisów '+r.wpisy.length+', bez uwag')
}
