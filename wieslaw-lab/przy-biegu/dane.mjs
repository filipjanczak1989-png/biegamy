// Skąd rozmowa bierze bieg. Poziom B czyta istniejące polecenia One sesją tej samej osoby. Poziom A ma jeden plik i żadnego zapytania do serwera.
// Nic tu nie zapisuje. Karty: bieg → {wpis,plik,pokaz,odtworz}, czyli to, co podał ekran treningu.
import {zWpisu,dziennikDo,wersjeZPlanu,trzymanyPrzebieg} from '/sport-science/panel-biegu.mjs'
const poniedzialek=d=>new Date(Date.parse(d+'T00:00Z')-((new Date(d+'T00:00Z').getUTCDay()+6)%7)*864e5).toISOString().slice(0,10)
// Wersja biegu z jego treści. Numer „rewizja” w One zmienia się przy zmianie rodzaju, ale nie przy poprawce dystansu, więc sam nie wystarcza.
const odcisk=t=>{let h=2166136261;for(const z of t)h=Math.imul(h^z.codePointAt(0),16777619);return h>>>0}
export const naWpis=w=>({...zWpisu(w),wersja:odcisk(JSON.stringify([w.rewizja??1,w.metry,w.czas,w.ruch??null,w.utc??null,w.grupa,w.rodzaj??null,!!w.poprawiono,!!w.doWyjasnienia]))})
export const refKlucz=r=>r.dostawca+'/'+r.id
const plikKarty=async(karty,ref)=>karty.get(refKlucz(ref))?.plik?.()
export function daneOne(api,karty){
  return {
    async kto(){const k=await api('kontekst');if(k.rola!=='zawodnik')throw Object.assign(Error('rola'),{powod:'konto',tekst:'Rozmowa jest dla zawodnika o jego biegach.'});return {osoba:k.org+'/'+k.konto,relacja:String(k.rewizja)}},
    naWpis,
    wpis:ref=>api('treningi',{dostawca:ref.dostawca,id:ref.id}).then(r=>r.wpisy[0]??null,e=>{if(e.message==='404')return null;throw e}),
    przebieg:async ref=>await plikKarty(karty,ref)??await trzymanyPrzebieg(api,ref),
    dziennik:d=>dziennikDo(api,{},d),
    plan:w=>api('tydzienPlanu',{od:poniedzialek(w.dzien)}).then(t=>wersjeZPlanu(t,w),()=>[]),
    planDnia:d=>api('tydzienPlanu',{od:poniedzialek(d)}).then(t=>t.jednostki.filter(j=>j.data===d)),
    ochrona:()=>api('ochrona',{}),
    okres:dzis=>Object.assign(async(_,zakres)=>{
      const [od,ko]=zakres.split('/'),x=await api('raportOkresu',{rodzaj:'zakres',od,do:ko<dzis?ko:dzis}),jeden=o=>o&&{bieg:o.grupy?.bieg,plan:o.plan,najdluzszy:o.najdluzszy,tempo:o.tempo,postoje:o.pomiar?.postoje}
      return {okres:jeden(x.okres),poprzedni:jeden(x.poprzedni)}},{dzis})
  }
}
export function danePliku(karty){
  return {kto:async()=>({osoba:'to urządzenie',relacja:'plik'}),naWpis,wpis:async ref=>karty.get(refKlucz(ref))?.wpis??null,przebieg:async ref=>await plikKarty(karty,ref)??null,dziennik:async()=>null,plan:async()=>[]}
}
