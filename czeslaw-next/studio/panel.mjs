import { stanowisko } from './stanowisko.mjs';

const el = (id) => document.getElementById(id);
const serwis = new URLSearchParams(location.search).get('diag') === '1';
const tytuly = {
  recepcja: 'Recepcja', sesja: 'Wybierz ćwiczenie', wybor: 'Przysiady', trening: 'Przysiady',
  alarm: 'Przerwa', wynik: 'Podsumowanie serii',
};
const rady = {
  kalibracja: 'Stań bokiem. Zostań chwilę w miejscu.',
  brak: 'Nie widzę cię całego. Odsuń się trochę.',
  czekaj: 'Wróć do pozycji stojącej.', gora: 'Wyprost', zejscie: 'Zejście', dol: 'Dół',
};
const statusy = {
  'pytanie o zgodę': 'Czekam na zgodę na kamerę.',
  'czas zgody': 'Nie dostałem odpowiedzi. Spróbuj jeszcze raz lub ćwicz bez kamery.',
  'start podglądu': 'Włączam podgląd.',
  blokada: 'Brak nowych klatek. Sprawdź kamerę i jej osłonę.',

  odmowa: 'Brak zgody. Możesz ćwiczyć bez kamery.',
  odłączona: 'Kamera została odłączona.',
  niedostępna: 'Kamera niedostępna. Sprawdź uprawnienia i tryb 640 × 480.',

};
function instrukcja(d, faza) {
  if (d.stan !== 'aktywna') return 'Poczekaj z przysiadami.';
  if (d.stanBackendu === 'uruchamianie') return 'Sprawdzam, jak uruchomić pomiar.';
  if (d.model === 'ładowanie') return 'Czesław się rozgrzewa…';
  const tekst = {
    'brak pomiaru': 'Stań bokiem. Sprawdzę ustawienie.',
    pusto: 'Nie widzę cię w kadrze. Stań na środku.',
    'kilka osób': 'Widzę kilka osób. Niech w kadrze zostanie jedna.',
    częściowa: 'Nie widzę cię całego. Odsuń się trochę.',
    niepewna: 'Słabo cię widzę. Sprawdź światło.',
    przeciążenie: 'Nie nadążam z pomiarem. Wstrzymuję liczenie.',
    kalibracja: 'Stań bokiem. Zostań chwilę w miejscu.',
  };
  return tekst[d.jakosc] ?? rady[faza];
}
const przyciski = document.querySelectorAll('[data-akcja]');
const liczba = (x, jednostka = '') => Number.isFinite(x) ? x.toFixed(1) + jednostka : 'brak';
const pola = new Map();
let ostatniaPoza;
function wpisz(pole, tekst) {
  if (pole.textContent !== tekst) pole.textContent = tekst;
}
function diagnostyka(s, d) {
  if (!serwis) return;
  el('diag').hidden = false;
  const pary = {
    Kamera: d.stan, Backend: d.backend ?? (d.stanBackendu === 'uruchamianie' ? d.proba : 'brak'),
    'Stan backendu': d.stanBackendu ?? 'wyłączony', Model: d.model ?? 'wyłączony',
    Sylwetka: d.jakosc ?? 'brak pomiaru',
    'FPS analizy': liczba(d.fps), Klatka: liczba(d.ms, ' ms'),
    'Pewne punkty': d.model !== 'gotowy' || d.jakosc === 'brak pomiaru' || d.jakosc === 'przeciążenie' || s.jakosc == null ? 'brak' : s.jakosc + '%', Odrzucone: d.odrzucone,
    Zasoby: d.zasoby, 'Reakcja głosu': d.typReakcji === 'głos' ? liczba(d.reakcja, ' ms') : 'brak',
    'Reakcja napisów': d.typReakcji === 'napisy' ? liczba(d.reakcja, ' ms') : 'brak',
    Błędy: d.bledy, Kolejka: s.oczekuje ?? 0, Głos: d.glos ?? 'cisza',
  };
  for (const [k, v] of Object.entries(pary)) {
    if (!pola.has(k)) {
      const para = document.createElement('div');
      const nazwa = document.createElement('dt');
      const wartosc = document.createElement('dd');
      nazwa.textContent = k;
      para.append(nazwa, wartosc);
      pola.set(k, wartosc);
      el('liczby').append(para);
    }
    wpisz(pola.get(k), String(v));
  }
}

function rysuj(s, d) {
  const cwiczy = s.ekran === 'trening';
  const recznie = s.sposob === 'recznie';
  const wynik = s.ekran === 'wynik';
  const akcje = {
    recepcja: ['start'], sesja: ['przysiad', 'stop'], wybor: ['kamera', 'recznie', 'powrot'],
    trening: [s.pauza ? 'wznow' : 'pauza', 'stop', 'bol'],
    alarm: ['stop'], wynik: ['powrot'],
  }[s.ekran];
  if (cwiczy && recznie && !s.pauza) akcje.unshift('dodaj');
  if (s.aktywnyGlos) akcje.push('przerwij');
  for (const b of przyciski) {
    b.hidden = !akcje.includes(b.dataset.akcja);
    if (b.dataset.akcja === 'powrot') b.textContent = wynik ? 'Wróć do recepcji' : 'Nie teraz';
  }
  el('obraz').hidden = !cwiczy || recznie || s.pauza;
  el('zgoda').hidden = s.ekran !== 'wybor';
  wpisz(el('tytul'), s.pauza ? 'Pauza' : tytuly[s.ekran]);
  el('rezultat').hidden = !cwiczy && !wynik;
  wpisz(el('licznik'), String(s.wynik));
  wpisz(el('jednostka'), recznie ? 'Powtórzenia ręczne' : 'Wykryte powtórzenia');
  wpisz(el('napis'), s.napis ?? '');
  const opis = {
    recepcja: 'Przećwicz serię z Czesławem.', sesja: 'Dzisiaj ćwiczymy przysiady.',
    wybor: 'Stań bokiem do kamery. Pokaż całą sylwetkę.',
    trening: s.pauza ? 'Odpocznij.' : recznie ? 'Po powrocie do wyprostu dodaj powtórzenie.' :
      d.jakosc === 'pewna' && s.faza === 'gora' && s.wynik === 0 ? 'Zrób przysiad i wróć do wyprostu.' : instrukcja(d, s.faza),
    wynik: 'Seria zakończona.', alarm: 'Jak coś boli, przerywamy i mówimy trenerowi.',
  };
  wpisz(el('rada'), opis[s.ekran] ?? '');
  wpisz(el('komunikat'), recznie ? '' :
    d.stanBackendu === 'błąd' ? 'Nie udało się uruchomić pomiaru. Możemy ćwiczyć bez kamery.' :
    d.model === 'błąd ładowania' ? 'Nie udało się wczytać modelu. Możemy ćwiczyć bez kamery.' :
    d.model === 'błąd analizy' ? 'Pomiar się zatrzymał. Możemy ćwiczyć bez kamery.' :
    statusy[d.stan] ?? (cwiczy && d.jakosc === 'przeciążenie' ? 'Możemy ćwiczyć bez kamery.' :
      cwiczy && d.przekroczono && d.jakosc !== 'kilka osób' ? 'Sprawdź odległość od kamery albo zakończ serię i wybierz tryb ręczny.' :
      cwiczy && d.backend === 'cpu' ? globalThis.BM_CZESLAW_KAMERA.WOLNY : ''));
  const licznik = s.poza === 'liczy' ? s.wynik : 1;
  if (ostatniaPoza !== s.poza + licznik) {
    globalThis.BM_NEXT_ALIVE.ustaw(el('scena'), s.poza, licznik);
    ostatniaPoza = s.poza + licznik;
  }
  diagnostyka(s, d);
}

const aplikacja = stanowisko(window, el('obraz'), rysuj);
el('akcje').onclick = (e) => {
  const b = e.target.closest('button[data-akcja]');
  if (b && !b.hidden) aplikacja.polecenie(b.dataset.akcja);
};
// Stała osłona ekranu recepcji. Podsumowanie nie zostaje dla kolejnej osoby.
document.onvisibilitychange = () => {
  if (document.hidden && aplikacja.stan().ekran === 'wynik') aplikacja.polecenie('powrot');
};
