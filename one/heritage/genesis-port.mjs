// Port wyłącznie serwera. Straż Genesis wiąże konto z sesją już przy logowaniu.
// Żadne pole żądania aplikacji nie określa organizacji, tożsamości ani uprawnień.
export function dostepGenesis(g,straz,one){
  const wymagaj=ok=>{if(!ok)throw Object.assign(Error('Brak aktualnego uprawnienia'),{kod:403})}
  function kontekst(id,akcja='wlasne.czytaj'){
    const u=straz.sprawdz(id),k=one.kontekst(id),a=g.kontekst(u.konto)
    wymagaj(u.org===k.org&&u.konto===k.konto&&u.rola===k.rola&&u.rola==='zawodnik'&&
      a.rewizja===u.rewizja&&a.stan==='aktywne'&&!k.zablokowane&&k.wygasa>Date.now())
    wymagaj(['wlasne.czytaj','wlasne.pisz'].includes(akcja)&&g.moze({konto:u.konto,org:u.org,rola:u.rola,akcja,cel:u.konto}).ok)
    return {...k,rewizjaGenesis:u.rewizja}
  }
  function zgoda(id,sesjaTrenera,zakres,tekst,wersja){
    const {org,konto}=kontekst(id)
    const t=straz.sprawdz(sesjaTrenera),k=one.kontekst(sesjaTrenera)
    wymagaj(t.org===org&&k.org===org&&t.rola==='trener'&&k.rola===t.rola&&
      k.konto===t.konto&&!k.zablokowane&&k.wygasa>Date.now()&&t.rewizja===g.kontekst(t.konto).rewizja)
    const odbiorca=t.konto
    const z=g.zgody(konto,{org,zawodnik:konto}).filter(x=>x.odbiorca===odbiorca&&x.zakres===zakres).at(-1)
    // Migracja starej flagi bez dowodu zakresu nie otwiera dostępu.
    wymagaj(z?.stan==='udzielona'&&z.tekst!=='one-zgoda-trener-v1'&&z.tekst===tekst&&z.wersja===wersja&&
      g.moze({konto:odbiorca,org,rola:t.rola,akcja:'podopieczny.czytaj',cel:konto,zakres}).ok)
    return {zakres,tekst,wersja}
  }
  function zmiany(id,od=0){
    const k=kontekst(id)
    const lista=g.zdarzenia({org:k.org,podmiot:k.konto,od,limit:100})
    kontekst(id)
    return lista.map(({nr,typ,czas})=>({nr,typ,czas}))
  }
  return {kontekst,zgoda,zmiany,wykonaj:(id,typ,q)=>{
    wymagaj(typ==='porownaj')
    kontekst(id)
    const m=straz.wykonaj(id,typ,q)
    kontekst(id)
    return m
  }}
}
