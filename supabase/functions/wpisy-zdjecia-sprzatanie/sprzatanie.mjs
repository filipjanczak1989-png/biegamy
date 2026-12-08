// wpisy-zdjecia-sprzatanie (E2): jedna paczka z kolejki pliki_do_usuniecia na wywołanie (cron co 15 min).
// Ścieżki nadal wskazywane przez wpis (np. pomyłkowo dopisane) NIE są kasowane: tylko zdejmowane z kolejki.
// Storage remove() nie zgłasza błędu dla pliku, którego już nie ma: wtedy cel jest osiągnięty i wiersz też znika.
// Błąd Storage = proby + 1 i ostatni_blad; po 10 próbach wiersz zostaje do wglądu Filipa (kolejka go już nie bierze).
const PACZKA = 100;

/** → { usuniete, pominiete, bledy } */
async function sprzataj(baza, ile = PACZKA) {
  const wiersze = await baza.kolejka(ile);
  if (!wiersze.length) return { usuniete: 0, pominiete: 0, bledy: 0 };
  const uzywane = await baza.uzywane(wiersze.map((w) => w.sciezka));
  const pominiete = wiersze.filter((w) => uzywane.has(w.sciezka));
  const doUsuniecia = wiersze.filter((w) => !uzywane.has(w.sciezka));
  await baza.zdejmijZKolejki(pominiete.map((w) => w.id));
  if (!doUsuniecia.length) return { usuniete: 0, pominiete: pominiete.length, bledy: 0 };
  const wynik = await baza.usun(doUsuniecia.map((w) => w.sciezka));
  if (!wynik) {
    for (const w of doUsuniecia) await baza.oznaczBlad(w.id, (w.proby || 0) + 1, "storage_remove");
    return { usuniete: 0, pominiete: pominiete.length, bledy: doUsuniecia.length };
  }
  await baza.zdejmijZKolejki(doUsuniecia.map((w) => w.id));
  return { usuniete: doUsuniecia.filter((w) => wynik.has(w.sciezka)).length, pominiete: pominiete.length, bledy: 0 };
}

/** Bramka crona: verify_jwt = false, więc jedyną ochroną jest x-push-secret (jak miesiac-cron). Pusty sekret w env = zamknięte. */
function wpuscic(req, sekret) {
  const got = req.headers.get("x-push-secret") || "";
  return Boolean(sekret) && got === sekret;
}

export { sprzataj, wpuscic, PACZKA };
