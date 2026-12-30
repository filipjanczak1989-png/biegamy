// Most między kontraktem wieslaw-drugi-czytelnik-v1 a gospodarzem demonstratora: host.secondReader(konto,tekst) → {state}.
// „clear” tylko przy ocenie „brak”. Awaria odczytu to „unavailable”, nigdy „clear”. Każda inna ocena wstrzymuje.
export const secondReaderFrom=czytelnik=>async(konto,tekst)=>{
  const o=await czytelnik.czytaj(konto,tekst,{})
  return {state:o?.stan!=='ok'?'unavailable':o.ocena==='brak'?'clear':'hold'}
}
