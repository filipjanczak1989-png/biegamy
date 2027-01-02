// Jedna instancja na sesję. Adapter dźwięku wykonuje zwrócone polecenia w podanej kolejności.
// Katalog zawiera tylko zatwierdzone, publiczne kwestie i ich stałe klucze.
const priorytety = new Map([
  ['alarm', 0], ['etap', 1], ['korekta', 2], ['rozmowa', 3],
]);

// Domyślnie najwyżej 2 MiB nagrań w pamięci, 16 wpisów i 8 oczekujących kluczy.
// Budżety dotyczą symulatora. Nie ma połączenia z dostawcą mowy.
export function glos(katalog, { bajty = 2097152, wpisy = 16, kolejka = 8 } = {}) {
  if (![bajty, wpisy, kolejka].every((v) => Number.isSafeInteger(v) && v > 0)) {
    throw new RangeError('Sprawdź rozmiar bufora.');
  }
  const lista = new Map();
  for (const [klucz, { tekst, rodzaj }] of Object.entries(katalog)) {
    if (!klucz || !priorytety.has(rodzaj) || typeof tekst !== 'string' || !tekst.trim()) {
      throw new RangeError('Sprawdź katalog wypowiedzi.');
    }
    lista.set(klucz, { klucz, tekst, waga: priorytety.get(rodzaj) });
  }
  const bufor = new Map();
  let zajete = 0;
  let czeka = [];
  let aktywna = null;
  let numer = 0;
  let koniec = false;

  function zapamietaj(klucz, audio) {
    if (audio.byteLength > bajty) return;
    while (bufor.size >= wpisy || zajete + audio.byteLength > bajty) {
      const pierwszy = bufor.keys().next().value;
      zajete -= bufor.get(pierwszy).byteLength;
      bufor.delete(pierwszy);
    }
    // Kopia chroni nagranie przed ponownym użyciem tablicy przez adapter.
    bufor.set(klucz, new Uint8Array(audio));
    zajete += audio.byteLength;
  }

  function przyjmij(e) {
    const efekty = [];
    if (koniec) return efekty;
    function zwolnij(przerwac) {
      if (!aktywna) return;
      if (przerwac) efekty.push({ typ: 'anuluj', id: aktywna.id });
      if (aktywna.faza === 'mowa') efekty.push({ typ: 'napis', tekst: '' });
      aktywna = null;
    }
    function odtworz(audio) {
      aktywna.faza = 'odtwarzanie';
      efekty.push({ typ: 'odtworz', id: aktywna.id, audio });
    }
    function nastepna() {
      if (aktywna || !czeka.length) return;
      aktywna = { ...czeka.shift(), id: ++numer, faza: 'przygotowanie' };
      const { id, klucz, tekst } = aktywna;
      const audio = bufor.get(klucz);
      if (audio) {
        bufor.delete(klucz);
        bufor.set(klucz, audio);
        odtworz(new Uint8Array(audio));
      } else {
        efekty.push({ typ: 'przygotuj', id, klucz, tekst });
      }
    }

    if (e.typ === 'przerwij' || e.typ === 'zamknij') {
      czeka = [];
      zwolnij(true);
      if (e.typ === 'zamknij') {
        koniec = true;
        bufor.clear();
        zajete = 0;
        lista.clear();
      }
      return efekty;
    }

    if (e.typ === 'powiedz') {
      const wpis = lista.get(e.klucz);
      if (!wpis) throw new RangeError('Nieznana kwestia.');
      if (aktywna?.klucz === wpis.klucz || czeka.includes(wpis)) return efekty;
      // Alarm unieważnia zwykłe wskazówki. Inne pilniejsze komunikaty
      // przerywają bieżący, a równorzędne czekają w kolejności zgłoszeń.
      if (wpis.waga === 0) czeka = czeka.filter((p) => p.waga === 0);
      if (aktywna && wpis.waga < aktywna.waga) zwolnij(true);
      czeka.push(wpis);
      czeka.sort((a, b) => a.waga - b.waga);
      if (czeka.length > kolejka) czeka.pop();
    } else {
      // Identyfikator pochodzi z bieżącej instancji. Nawet przy powtórzeniu
      // tej samej kwestii poprzednie nagranie nie może wznowić odtwarzania.
      if (!aktywna || e.id !== aktywna.id) return efekty;
      if (e.typ === 'gotowe' && aktywna.faza === 'przygotowanie') {
        if (e.audio instanceof Uint8Array && e.audio.byteLength > 0) {
          zapamietaj(aktywna.klucz, e.audio);
          odtworz(e.audio);
        } else zwolnij(false);
      } else if (e.typ === 'start' && aktywna.faza === 'odtwarzanie') {
        aktywna.faza = 'mowa';
        efekty.push({ typ: 'napis', tekst: aktywna.tekst });
      } else if (e.typ === 'blad' || (e.typ === 'koniec' && aktywna.faza !== 'przygotowanie')) {
        zwolnij(false);
      }
    }
    nastepna();
    return efekty;
  }

  return {
    przyjmij,
    stan: () => ({
      zamkniety: koniec, zajete, wpisy: bufor.size, oczekuje: czeka.length,
      aktywna: aktywna?.klucz ?? null, faza: aktywna?.faza ?? null,
    }),
  };
}
