/* Powrót po logowaniu na stronę, z której ktoś przyszedł (blizna 612b).
   Po co: czeslaw-demo.html odsyłała niezalogowanego trenera na login.html, a login.html po zalogowaniu prowadził
   zawsze do trener.html albo zawodnik.html. Demo nie ma linku w menu, więc nie było jak na nie wrócić.

   ⚠️ W ADRESIE JEDZIE KLUCZ, NIGDY ADRES. login.html?powrot=<klucz>, a klucz zamienia na plik TYLKO tabela STRONY poniżej.
   Nieznany klucz = brak powrotu (logowanie zachowuje się jak dotąd). Nic z parametru nie trafia do location,
   więc nie da się tym wysłać nikogo na obcą stronę ani na javascript:. Nowa strona z powrotem = nowy wpis w tabeli i w teście. */
(function (g) {
  "use strict";
  var STRONY = Object.freeze({ "czeslaw-demo": "czeslaw-demo.html" });

  function kluczZAdresu(search) {
    try {
      var k = new URLSearchParams(String(search == null ? "" : search)).get("powrot");
      return typeof k === "string" && Object.prototype.hasOwnProperty.call(STRONY, k) ? k : null;
    } catch (e) { return null; }
  }
  /** Plik powrotu dla adresu logowania (location.search) albo null, gdy klucza nie ma w tabeli. */
  function plik(search) {
    var k = kluczZAdresu(search);
    return k ? STRONY[k] : null;
  }
  /** Adres logowania z powrotem na stronę o danym kluczu; mfa = od razu krok kodu (konto z TOTP na sesji bez kodu). Nieznany klucz = samo logowanie. */
  function adresLogowania(klucz, mfa) {
    var znany = typeof klucz === "string" && Object.prototype.hasOwnProperty.call(STRONY, klucz);
    var p = [];
    if (mfa === true) p.push("mfa=1");
    if (znany) p.push("powrot=" + klucz);
    return "login.html" + (p.length ? "?" + p.join("&") : "");
  }

  g.BM_POWROT = { STRONY: STRONY, plik: plik, adresLogowania: adresLogowania };
})(typeof globalThis !== "undefined" ? globalThis : window);
