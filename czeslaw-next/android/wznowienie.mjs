// Walidacja formatu agregatów z bieg.zapis(). Bez przywracania śladu i ostatniego pulsu.
function wymagaj(warunek) {
  if (!warunek) throw Error('Niezgodny zapis.');
}

function pola(o,lista) {
  wymagaj(o && typeof o==='object' && !Array.isArray(o));
  wymagaj(Object.keys(o).length===lista.length && lista.every(k=>Object.hasOwn(o,k)));
}

export function sprawdzWznowienie(zapis,klucz,plan) {
  pola(zapis,['klucz','stan']);
  wymagaj(zapis.klucz===klucz);
  const s=zapis.stan;
  pola(s,['ms','m','etap','odMs','odM','okrazenia','kilometry','zakonczony','sumaBpm','probkiBpm','nadchodzi']);
  wymagaj(s.zakonczony===false && typeof s.nadchodzi==='boolean');
  wymagaj(Number.isSafeInteger(s.ms) && s.ms>=0 && Number.isFinite(s.m) && s.m>=0);
  wymagaj(Number.isSafeInteger(s.probkiBpm) && s.probkiBpm>=0 && Number.isSafeInteger(s.sumaBpm));
  wymagaj(s.sumaBpm>=s.probkiBpm && s.sumaBpm<=255*s.probkiBpm);
  wymagaj(Number.isInteger(s.etap) && s.etap>=0 && s.etap<Math.max(1,plan.length));
  wymagaj(s.odM>=0 && s.odM<=s.m && Number.isFinite(s.odM));
  wymagaj(s.odMs>=0 && s.odMs<=s.ms && Number.isFinite(s.odMs));
  if(!s.etap) wymagaj(s.odM===0 && s.odMs===0);
  const krok=plan[s.etap];
  if(krok?.metry) wymagaj(s.m-s.odM<krok.metry);
  if(krok?.sekundy) wymagaj(s.ms-s.odMs<krok.sekundy*1000);
  wymagaj(Array.isArray(s.kilometry) && s.kilometry.length===Math.floor(s.m/1000));
  wymagaj(Array.isArray(s.okrazenia));
  let t=0;
  for(const [i,k] of s.kilometry.entries()) {
    pola(k,['metr','ms','odcinek']);
    wymagaj(k.metr===1000*(i+1) && Number.isFinite(k.ms) && k.ms>t && k.ms<=s.ms+1e-6);
    wymagaj(k.odcinek===k.ms-t);
    t=k.ms;
  }
  t=0;
  let m=0;
  for(const k of s.okrazenia) {
    pola(k,['m','ms']);
    wymagaj(Number.isSafeInteger(k.ms) && k.ms>t && k.ms<=s.ms);
    wymagaj(Number.isFinite(k.m) && k.m>=m && k.m<=s.m);
    t=k.ms;
    m=k.m;
  }
}
