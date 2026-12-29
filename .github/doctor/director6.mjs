import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
export function director(r){
 const names={sport8:'Kalkulator sportowy',compare8:'Zgodność rekordów i okresów','meter5-undo':'Cofnięcie wyłączenia w historycznej akcji','meter5-remove':'Usunięcie u źródła',return7:'Powrót do dodawania aktywności po odświeżeniu',race7:'Korekta wyniku w czterech miejscach',people7:'Historia dwóch osób',equipment7:'Kilometry sprzętu stacjonarnego',journey7:'Telefon i przywracanie sprzętu',setup:'Przygotowanie',doctor:'Podstawowa kontrola wydania',maturity:'Role, porównanie i powrót',counters6:'Limity i sumy akcji',history3:'Historia biegów',order4:'Kolejność importów',deletion4:'Ulica Fabianka w One po usunięciu konta',city3:'Domyślna suma akcji','meter5-date':'Zmiana dat i okresów','meter5-triple':'Historyczna akcja Dla Fabianka, trzy kopie','meter5-edit':'Korekty, wycofanie i przywrócenie','ledger3-mixed':'Mieszane strefy','ledger3-legacy':'Godziny bez strefy'}
 const problems=r.steps.filter(s=>s.status!=='PASS')
 return ['# Odbiór zgodności One','',r.status==='PASS'?'Kontrole w badanym zakresie przeszły. Decyzja o wydaniu należy do integratora.':r.status==='BLOCK'?'Wstrzymaj przejście. Zachowaj dostęp do pierwszego BiegaMy.':'Brakuje pełnych wyników. Nie wydawaj decyzji na podstawie tej próby.', '', 'Wersja kodu `'+r.sha+'`','', 'Zakończone pozytywnie '+(r.steps.length-problems.length)+' z '+r.steps.length+' uruchomionych grup. Liczba grup nie określa stopnia kompletności aplikacji.', '', ...problems.map(s=>'- '+(names[s.name]??s.name)+' · '+s.status+' · [dowód]('+s.name+'.log)'),'', 'Historia wymaga zgodności dnia, tygodnia, miesiąca i roku. Prawidłowa suma ogólna nie zamyka rozbieżności.', '', '🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR  ','OPERATION PRODUCT MATURITY',''].join('\n')
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const dir=process.argv[2]
 writeFileSync(join(dir,'DYREKTOR.md'),director(JSON.parse(readFileSync(join(dir,'summary.json')))))
}
