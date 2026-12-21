// Fabryka adaptera kontekst(opaqueSession) + pobierz(k) → odczyt(session, zakres).
// Serwer integracji może uruchomić identyczne przypadki na swoim porcie.
import assert from 'node:assert/strict'
import test from 'node:test'
export function sprawdzPort(fabryka){
  const k={org:'a',konto:'b',uzytkownik:'u',rewizja:1,prawa:['sport','akcja']}
  const z={org:'a',konto:'b',zatwierdzona:true,id:'x',wersja:1,metry:1000,typ:'Spokojny',
    utc:1000,zrodlo:'sprzet',aktywna:true,sekundy:360,feel:'great',trasa:'tajna',notatki:'ukryte'}
  const m={org:'a',konto:'b',zakres:'sport',kompletna:true,wersja:1,zmiany:[z]}
  test('projekcja tylko z sesji i minimalne pola',()=>{
    const s=Symbol()
    const odczyt=fabryka({autoryzuj:x=>x===s?k:null,pobierz:p=>{
      assert.equal(p.konto,k.konto)
      return {...m,zakres:p.zakres,zmiany:[z,z]}
    }})
    assert.throws(()=>odczyt({konto:'b'},'sport'),{kod:403})
    assert.throws(()=>odczyt(s,'pisanie'),{kod:403})
    const r=odczyt(s,'akcja')
    assert.equal(r.zmiany.length,1)
    assert.deepEqual(Object.keys(r.zmiany[0]).sort(),['aktywna','ext','id','metry','typ','utc','wersja','zrodlo'])
    assert.throws(()=>{r.zmiany[0].metry=123})
    assert.equal(odczyt(s,'sport').zmiany[0].sekundy,360)
  })
  test('odmowa dla błędnej organizacji, niezatwierdzonego pomiaru, luk i sprzecznych powtórek',()=>{
    let stan
    const odczyt=fabryka({autoryzuj:()=>k,pobierz:()=>stan})
    for(const roznica of [{org:'inne'},{konto:'inne'},{zakres:'akcja'},{kompletna:false},
      ...[{org:'inne'},{konto:'inne'},{zatwierdzona:false},{wersja:3},{zrodlo:'inne'},{metry:-1}]
        .map(p=>({zmiany:[{...z,...p}]})),{zmiany:[z,{...z,metry:2000}]}]){
      stan={...m,...roznica}
      assert.throws(()=>odczyt('s','sport'),{kod:409})
    }
  })
  test('rewizja dostępu sprawdzana ponownie, źródło dopisuje korektę bez podmiany historii',()=>{
    let stan=m,rev=1
    const odczyt=fabryka({autoryzuj:()=>({...k,rewizja:rev}),pobierz:()=>stan})
    const stary=odczyt('s','sport')
    rev++
    assert.throws(stary.sprawdzAktualnosc,{kod:403})
    const poprzedni=odczyt('s','sport')
    stan={...m,wersja:2,zmiany:[z,{...z,wersja:2,metry:500}]}
    assert.equal(odczyt('s','sport').zmiany.length,2)
    assert.throws(poprzedni.sprawdzAktualnosc,{kod:409})
    stan={...m,wersja:3,zmiany:[{...z,metry:1}]}
    assert.throws(()=>odczyt('s','sport'),{kod:409})
    stan=m
    assert.throws(()=>odczyt('s','sport'),{kod:409})
  })
}
