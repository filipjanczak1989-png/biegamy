/* BRIEF TRENERA w panelu (blizna-470, 2.12.2026): dzień briefu w czasie polskim i samoczynne generowanie przy pierwszym otwarciu panelu.
   Zwykły skrypt (trener.html nie ma modułów): wystawia window.BM_BRIEF. O tym, czy wolno generować, decyduje funkcja generate-coach-brief
   (zamek „jeden brief na trenera i dzień”); tu jest tylko jedno wywołanie naraz z tej karty i rozpoznanie odpowiedzi. */
(function (w) {
  'use strict';
  /** Dzisiejsza data w Polsce jako RRRR-MM-DD (taka sama jak w funkcji: brief o 0:30 należy do nowego dnia). */
  function dzien(teraz) {
    var t = teraz || new Date();
    try {
      var cz = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(t), o = {};
      cz.forEach(function (x) { o[x.type] = x.value; });
      if (o.year && o.month && o.day) return o.year + '-' + o.month + '-' + o.day;
    } catch (e) { /* bardzo stara przeglądarka: data z urządzenia */ }
    return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  }
  function toZnacznik(tresc) { return !!tresc && typeof tresc === 'object' && tresc.w_toku === true; }
  var wToku = false;
  /** Jedno żądanie samoczynnego briefu. o: { adres, token, klucz, fetchFn }. Wynik: { stan: 'gotowy', brief, generated_at } | { stan: 'w_toku' } | { stan: 'blad' }. Nie rzuca. */
  function auto(o) {
    if (wToku) return Promise.resolve({ stan: 'w_toku' });
    wToku = true;
    var f = (o && o.fetchFn) || w.fetch;
    return Promise.resolve().then(function () {
      return f(o.adres, { method: 'POST', headers: { 'Authorization': 'Bearer ' + o.token, 'Content-Type': 'application/json', 'apikey': o.klucz }, body: JSON.stringify({ auto: true }) });
    }).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (j) {
        if (res.ok && j && j.success === true && j.brief && !toZnacznik(j.brief)) return { stan: 'gotowy', brief: j.brief, generated_at: j.generated_at || new Date().toISOString() };
        if (j && j.w_toku === true) return { stan: 'w_toku' };
        return { stan: 'blad' };
      });
    }).catch(function () { return { stan: 'blad' }; }).then(function (wynik) { wToku = false; return wynik; });
  }
  w.BM_BRIEF = { dzien: dzien, toZnacznik: toZnacznik, auto: auto, CZEKAJ_MS: 6000, PROB: 30 };
})(window);
