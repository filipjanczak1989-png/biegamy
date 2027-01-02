import {readFileSync,existsSync} from 'node:fs'
const root=new URL('./',import.meta.url)
export function macierz(){
  const tekst=readFileSync(new URL('BIEGAMY_MASTER_REQUIREMENTS.md',root),'utf8')
  const lista=tekst.split(/\r?\n/).filter(x=>/^[A-Z]+-\d/.test(x)).map(x=>x.split(' | '))
  const liczby=new Map()
  const wiersze=[]
  for(const [id,nazwa,,, ,stan,proba,material,brak] of lista){
    const status=stan.split(' • ')[0]
    liczby.set(status,(liczby.get(status)??0)+1)
    const lokalne=material.split(' i ').filter(x=>/\.(md|mjs|js|jpg)$/.test(x)&&existsSync(new URL(x,root)))
    const typ=lokalne.some(x=>x.endsWith('.test.mjs')||x.endsWith('.test.js')||['proba.mjs','world/test.mjs','oryginal.mjs'].includes(x))?'Próba częściowa':
      lokalne.some(x=>x.endsWith('.jpg'))?'Widok':
      lokalne.some(x=>x.endsWith('.mjs'))?'Kod':
      lokalne.length?'Dokumentacja':material.startsWith('JOIN-')?'Powiązanie':'Poza One'
    if(status==='Przetestowano integracyjnie'&&typ!=='Próba częściowa')throw Error(id)
    const dowod=lokalne.map(x=>'['+x+']('+x+')').join(', ')||material
    wiersze.push([id,nazwa,stan,typ+' · '+dowod,proba,brak].join(' | '))
  }
  return ['# Stan integracji według wymagań','',
    'Źródło stanowi [rejestr](BIEGAMY_MASTER_REQUIREMENTS.md). Zestawienie obejmuje '+lista.length+' pozycji. Stan dotyczy wyłącznie opisanego zakresu. Plik testu wskazuje sposób próby. Wyniki konkretnych przebiegów zapisano w [raporcie](TEST_RESULTS.md). Dokumentacja, obraz i identyfikator z innej gałęzi nie potwierdzają działania.','',
    ...Array.from(liczby,([k,n])=>'- '+k+' · '+n),'',
    'ID | Zakres | Stan | Materiał | Sprawdzenie | Pozostaje','---|---|---|---|---|---',...wiersze,''].join('\n')
}
