// Wyłącznie lokalny raport z przekazanego wycinka historii. Reguły z 624 i 624b.
import { dodajDni, poniedzialek, km, tempoLogu, tetno, rodzajPorownania,
  SKALA_ODCZUCIA } from '../../supabase/functions/_shared/czeslaw-analiza.mjs';
import { isRunType } from '../../supabase/functions/_shared/reguly-treningow.mjs';

function data(dzien) {
  return typeof dzien === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dzien) &&
    dodajDni(dzien, 0) === dzien;
}
const dodatnia = (x) => Number.isFinite(x) && x > 0;
const zaokraglij = (x) => Math.round(x * 100) / 100;
const roznica = (a, b) => a == null || b == null ? null : zaokraglij(a - b);

export function okres(dzien, rodzaj) {
  if (!data(dzien)) throw new RangeError('Nieprawidłowy dzień.');
  if (rodzaj === 'tydzien') {
    const od = poniedzialek(dzien);
    return { od, do: dodajDni(od, 6) };
  }
  if (rodzaj !== 'miesiac') throw new RangeError('Nieznany okres.');
  const od = dzien.slice(0, 8) + '01';
  const kolejny = dodajDni(od, 31).slice(0, 8) + '01';
  return { od, do: dodajDni(kolejny, -1) };
}

export function trening(w) {
  if (!data(w?.dzien) || typeof w.typ !== 'string' || !isRunType(w.typ)) return null;
  const typ = rodzajPorownania(w.typ.trim().toLowerCase());
  if (!typ) return null;
  const dystans = dodatnia(w.km) && km(w.km) !== null ? w.km : null;
  const tempo = typeof w.tempo === 'string' ? tempoLogu({ pace: w.tempo }) : null;
  const sekundyKm = tempo && tempo.od === tempo.do ? tempo.od : null;
  const cel = dodatnia(w.planKm) && km(w.planKm) !== null ? w.planKm : null;
  const plan = typeof w.planTempo === 'string' ? tempoLogu({ pace: w.planTempo }) : null;
  const odczucie = typeof w.odczucie === 'string' && Object.hasOwn(SKALA_ODCZUCIA, w.odczucie) ?
    w.odczucie : null;
  return {
    dzien: w.dzien, typ, km: dystans, sekundyKm, odczucie,
    tetno: dodatnia(w.tetno) ? tetno(w.tetno) : null,
    roznicaKm: roznica(dystans, cel),
    tempoWPlanie: !plan || sekundyKm === null ? null :
      sekundyKm >= plan.od && sekundyKm <= plan.do,
  };
}

export function porownaj(nowy, stary) {
  const a = trening(nowy);
  const b = trening(stary);
  if (!a || !b || a.typ !== b.typ || a.dzien < b.dzien) return null;
  return {
    km: roznica(a.km, b.km), sekundyKm: roznica(a.sekundyKm, b.sekundyKm),
    tetno: roznica(a.tetno, b.tetno),
  };
}

// Średnia tempa ważona dystansem. Brakująca próbka nie zwiększa mianownika.
// Tętno jest średnią z sesji, bez domyślania się czasu pomiaru.
function przekroj(lista) {
  const zTempem = lista.filter((w) => w.sekundyKm !== null && dodatnia(w.km));
  const zTetnem = lista.filter((w) => w.tetno !== null);
  const suma = (wpisy, wartosc) => wpisy.reduce((s, w) => s + wartosc(w), 0);
  const pelny = lista.length > 0 && lista.every((w) => dodatnia(w.km));
  const znane = lista.filter((w) => dodatnia(w.km));
  return {
    liczba: lista.length, dni: new Set(lista.map((w) => w.dzien)).size,
    km: pelny ? zaokraglij(suma(lista, (w) => w.km)) : null,
    brakiKm: lista.length - znane.length,
    najdluzszyZnanyKm: znane.length ? znane.reduce((s, w) => Math.max(s, w.km), 0) : null,
    liczbaTemp: zTempem.length, liczbaTeten: zTetnem.length,
    sekundyKm: zTempem.length ? Math.round(suma(zTempem, (w) => w.km * w.sekundyKm) /
      suma(zTempem, (w) => w.km)) : null,
    tetno: zTetnem.length ? Math.round(suma(zTetnem, (w) => w.tetno) / zTetnem.length) : null,
    odczucia: Object.fromEntries(Object.keys(SKALA_ODCZUCIA).map((ocena) =>
      [ocena, lista.filter((w) => w.odczucie === ocena).length])),
  };
}

export function raport(historia, dzien, rodzaj, celKm = null) {
  const zakres = okres(dzien, rodzaj);
  const lista = historia.map(trening).filter((w) => w && w.dzien >= zakres.od && w.dzien <= dzien);
  const razem = przekroj(lista);
  const typy = [...new Set(lista.map((w) => w.typ))].sort();
  const wgTypu = Object.fromEntries(typy.map((typ) =>
    [typ, przekroj(lista.filter((w) => w.typ === typ))]));
  const procentCelu = razem.km === null || !dodatnia(celKm) || !Number.isFinite(100 * razem.km / celKm) ? null :
    zaokraglij(100 * razem.km / celKm);
  return { od: zakres.od, do: dzien, zamkniety: dzien === zakres.do, razem, wgTypu, procentCelu };
}

// Porównanie zamkniętych okresów kalendarzowych. Nie zestawiamy połowy
// tygodnia z całym tygodniem. Różne długości miesięcy widać w zakresach.
export function porownajOkresy(historia, koniec, rodzaj) {
  const teraz = raport(historia, koniec, rodzaj);
  if (!teraz.zamkniety) return null;
  const poprzedni = raport(historia, dodajDni(teraz.od, -1), rodzaj);
  const wspolne = Object.keys(teraz.wgTypu).filter((typ) => poprzedni.wgTypu[typ]);
  const zmiany = Object.fromEntries(wspolne.map((typ) => {
    const a = teraz.wgTypu[typ];
    const b = poprzedni.wgTypu[typ];
    return [typ, {
      sekundyKm: roznica(a.sekundyKm, b.sekundyKm),
      tetno: roznica(a.tetno, b.tetno),
    }];
  }));
  return { teraz, poprzedni, zmiany, zmianaKm: roznica(teraz.razem.km, poprzedni.razem.km) };
}
