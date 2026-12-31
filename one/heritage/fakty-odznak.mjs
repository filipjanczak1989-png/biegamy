// Fakty dla dziewięciu odznak, których One dotąd nie mogło przyznać. Same liczby: treść wiadomości, komentarzy i ocen nie opuszcza bazy klubu.
// Progi i warunki zostają w regułach (zawodnik.html i heritage/reguly.mjs). Tu jest tylko odpowiedź na pytanie „ile”.
const odmowa=()=>{throw Object.assign(Error(),{kod:403})}
// Cztery odznaki czytają oceny treningu albo tekst przy nich. To dane o zdrowiu z osobną zgodą, więc stoją do odbioru prywatności (Dyrektor, 31.12.2026).
// Dopóki odczucia:false, ich tabele nie są nawet czytane. Odznaki zdobyte wcześniej w BiegaMy.run zostają.
export const WSTRZYMANE=Object.freeze(['kiepski_dzien','7_usmiechow','wieczny_optymista','pierwszy_koment'])
export function faktyOdznak(db,{odczucia=false}={}){
  const jest=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?"),stale=new Map()
  // Tabela historii powstaje dopiero przy przejściu z BiegaMy.run. Bez niej liczą się same dane One.
  const wez=(tabela,sql)=>{if(!jest.get(tabela))return null;if(!stale.has(sql))stale.set(sql,db.prepare(sql));return stale.get(sql)}
  const ile=(tabela,sql,...a)=>wez(tabela,sql)?.get(...a).n??0
  const DAWNE="FROM dawne WHERE org=? AND stan<>'skasowany' AND "
  function zOdczuc(p,s,kto){
    const klucz=JSON.stringify.bind(JSON),dziennik=p.wykonaj(s,'porownaj',{}).historia.map(a=>{const w=a.wersje.at(-1);return {id:klucz([a.dostawca,a.id]),aktywny:w.aktywny,plan:a.dostawca==='fit'?klucz([w.trener,w.plan]):null}})
    const wycofane=new Set(dziennik.filter(a=>!a.aktywny).map(a=>a.id))
    const slowa=(wez('odczucia_treningu',`SELECT dostawca,wpis,feel,comment<>'' AS tekst FROM odczucia_treningu o WHERE org=? AND konto=?
      AND wersja=(SELECT MAX(wersja) FROM odczucia_treningu n WHERE (n.org,n.konto,n.dostawca,n.wpis)=(o.org,o.konto,o.dostawca,o.wpis))`)?.all(...kto)??[])
      .filter(o=>!wycofane.has(klucz([o.dostawca,o.wpis])))
    // Bieg z pliku FIT przypisany do planu ma ocenę przy odcinkach, a nie w odczucia_treningu. Po zmianie trenera może mieć obie: liczy się raz.
    const ocenione=new Set(slowa.map(o=>klucz([o.dostawca,o.wpis]))),pominPlan=k=>{const l=dziennik.filter(a=>a.plan===k);return l.length>0&&(l.every(a=>!a.aktywny)||l.some(a=>ocenione.has(a.id)))}
    const przyPlanie=(wez('oceny_biegu',`SELECT trener,plan,feel,comment<>'' AS tekst FROM oceny_biegu o WHERE org=? AND konto=?
      AND wersja=(SELECT MAX(wersja) FROM oceny_biegu n WHERE (n.org,n.konto,n.trener,n.plan)=(o.org,o.konto,o.trener,o.plan))
      AND NOT EXISTS(SELECT 1 FROM plan_biegow b WHERE (b.org,b.konto,b.trener,b.wersja)=(o.org,o.konto,o.trener,o.plan) AND b.decyzja='odwołano')`)?.all(...kto)??[]).filter(o=>!pominPlan(klucz([o.trener,o.plan])))
    return [...slowa,...przyPlanie]
  }
  return (p,s)=>{
    const k=p.kontekst(s);if(k.rola!=='zawodnik')odmowa()
    const kto=[k.org,k.konto]
    // Ostatnia wersja oceny. Ocena biegu wycofanego z dziennika nie liczy się, tak jak skasowany trening w starej aplikacji.
    const oceny=odczucia?zOdczuc(p,s,kto):null
    const doOsob=new Map(),dolicz=l=>{for(const w of l??[])doOsob.set(w.kto,(doOsob.get(w.kto)??0)+w.n)}
    dolicz(wez('wiadomosci_zawodnikow',"SELECT adresat AS kto,count(*) AS n FROM wiadomosci_zawodnikow WHERE org=? AND autor=? AND stan='jest' GROUP BY adresat")?.all(...kto))
    dolicz(wez('dawne',"SELECT inny AS kto,count(*) AS n "+DAWNE+"konto=? AND rodzaj='rozmowa' AND json_extract(dane,'$.od')='ja' AND inny IS NOT NULL GROUP BY inny")?.all(...kto))
    return {
      ...oceny&&{zle:oceny.filter(o=>o.feel==='bad').length,dobre:oceny.filter(o=>['good','great'].includes(o.feel)).length,komentarzeTreningu:oceny.filter(o=>o.tekst).length+
        ile('dawne',"SELECT count(*) AS n "+DAWNE+"rodzaj='komentarz' AND (konto=? AND json_extract(dane,'$.od')='ja' OR inny=?)",k.org,k.konto,k.konto)},
      // Cała rozmowa z trenerem, w obie strony, dokładnie jak liczy dzisiejsza reguła.
      wiadomosci:ile('zdarzenia',"SELECT count(*) AS n FROM zdarzenia WHERE org=? AND konto=? AND rodzaj='wiadomosc'",...kto)+
        ile('dawne',"SELECT count(*) AS n "+DAWNE+"konto=? AND rodzaj='wiadomosc'",...kto),
      doJednejOsoby:Math.max(0,...doOsob.values()),
      // Zapis przeniesiony z BiegaMy.run stoi też w startach zawodnika, więc nie dodajemy obu liczb.
      signups:Math.max(ile('starty_zawodnika',"SELECT count(*) AS n FROM starty_zawodnika WHERE org=? AND konto=? AND stan IN ('zapisany','ukończony','DNF','DNS')",...kto),
        ile('dawne',"SELECT count(*) AS n "+DAWNE+"konto=? AND rodzaj='zapis'",...kto)),
    }
  }
}
