/* blizna-573: rejestracja z potwierdzeniem maila. Wspólna logika dla index.html i login.html (obie strony mają własny formularz, ten plik nie dotyka DOM
   poza przyciskiem i napisem, które dostaje od strony). Zwykły <script src>, bez import/export: window.BM_POTWIERDZENIE.
   Link z maila wraca na index.html: strona z sesją sama przekierowuje (zawodnik.html albo trener.html), jak po rejestracji bez potwierdzenia.
   Adres wracający MUSI stać na liście Redirect URLs w Supabase (Authentication → URL Configuration); bez tego Supabase wraca na Site URL i
   index.html i tak zalogowanego przeprowadzi dalej. */
(function (g) {
  'use strict';
  var ODSTEP_S = 60;

  function adresPowrotu(origin) { return String(origin || '').replace(/\/+$/, '') + '/index.html'; }

  /** Rejestracja bez błędu, ale Supabase przy włączonym potwierdzaniu na już zajęty adres zwraca użytkownika bez tożsamości i bez maila. */
  function adresZajety(data) {
    var u = data && data.user;
    return !!(u && Array.isArray(u.identities) && u.identities.length === 0);
  }

  function bladRejestracji(error) {
    var m = String(error && error.message || '');
    if (/already registered/i.test(m) || (error && error.code === 'user_already_exists')) return 'Ten e-mail jest już zarejestrowany. Zaloguj się albo użyj „Zapomniałem hasła”.';
    if (/at least 6 characters/i.test(m)) return 'Hasło musi mieć co najmniej 6 znaków';
    if (/rate limit|too many|after \d+ seconds/i.test(m) || (error && error.status === 429)) return 'Za dużo prób. Poczekaj chwilę i spróbuj jeszcze raz.';
    return m || 'Nie udało się założyć konta. Spróbuj jeszcze raz.';
  }

  /** Błąd logowania → { tekst, ponownie }. ponownie = pokaż „Wyślij link jeszcze raz”. */
  function bladLogowania(error) {
    var m = String(error && error.message || '');
    if (/email not confirmed/i.test(m) || (error && error.code === 'email_not_confirmed')) return { tekst: 'Ten adres e-mail nie został jeszcze potwierdzony. Kliknij link w wiadomości, którą wysłaliśmy, albo wyślij go jeszcze raz.', ponownie: true };
    if (/invalid login credentials/i.test(m)) return { tekst: 'Nieprawidłowy e-mail lub hasło', ponownie: false };
    if (/too many requests/i.test(m)) return { tekst: 'Za dużo prób — poczekaj chwilę', ponownie: false };
    return { tekst: m, ponownie: false };
  }

  function bladWysylki(error) {
    var m = String(error && error.message || '');
    if (/rate limit|too many|after \d+ seconds/i.test(m) || (error && error.status === 429)) return 'Za dużo prób. Poczekaj chwilę i spróbuj jeszcze raz.';
    if (/failed to fetch|network|load failed/i.test(m)) return 'Brak połączenia z internetem. Spróbuj jeszcze raz.';
    if (/already confirmed|already been confirmed|not found/i.test(m)) return 'Ten adres jest już potwierdzony. Zaloguj się.';
    return 'Nie udało się wysłać linku. Spróbuj za chwilę.';
  }

  function tekstPrzycisku(pozostalo) { return pozostalo > 0 ? 'Wyślij ponownie (' + pozostalo + ' s)' : 'Wyślij link jeszcze raz'; }

  /** Przycisk „Wyślij link jeszcze raz” z odliczaniem. o: { sb, email(), powrot, przycisk, info(tekst, rodzaj), teraz, ustaw(fn, ms), zdejmij(id) }.
      start() = pierwszy mail już poszedł (po rejestracji): przycisk czeka ODSTEP_S sekund. Bez start() pierwsze kliknięcie działa od razu (logowanie). */
  function wysylka(o) {
    var teraz = o.teraz || function () { return Date.now(); };
    var ustaw = o.ustaw || function (f, ms) { return setTimeout(f, ms); };
    var zdejmij = o.zdejmij || function (id) { clearTimeout(id); };
    var st = { do: 0, zajeta: false, zegar: null, wyslano: 0 };
    function pozostalo() { return Math.max(0, Math.ceil((st.do - teraz()) / 1000)); }
    function rysuj() {
      if (st.zegar != null) { zdejmij(st.zegar); st.zegar = null; }
      var s = pozostalo();
      o.przycisk.disabled = st.zajeta || s > 0;
      o.przycisk.textContent = st.zajeta ? 'Wysyłam…' : tekstPrzycisku(s);
      if (s > 0) st.zegar = ustaw(rysuj, 1000);
    }
    function odliczaj() { st.do = teraz() + ODSTEP_S * 1000; rysuj(); }
    function klik() {
      if (st.zajeta || pozostalo() > 0) return Promise.resolve(false);
      var email = String(o.email() || '').trim();
      if (!email) { o.info('Wpisz adres e-mail.', 'error'); return Promise.resolve(false); }
      st.zajeta = true; rysuj();
      var p;
      try { p = Promise.resolve(o.sb.auth.resend({ type: 'signup', email: email, options: { emailRedirectTo: o.powrot } })); } catch (e) { p = Promise.resolve({ error: { message: 'Failed to fetch' } }); }
      return p.then(function (r) { return r; }, function () { return { error: { message: 'Failed to fetch' } }; }).then(function (r) {
        st.zajeta = false;
        if (r && r.error) {
          o.info(bladWysylki(r.error), 'error');
          if (/rate limit|too many|after \d+ seconds/i.test(String(r.error.message || '')) || r.error.status === 429) odliczaj(); else rysuj();
          return false;
        }
        st.wyslano++;
        o.info('Wysłaliśmy link jeszcze raz na adres ' + email + '. Zajrzyj też do SPAM-u.', 'success');
        odliczaj();
        return true;
      });
    }
    return { start: odliczaj, klik: klik, rysuj: rysuj, pozostalo: pozostalo, stan: st };
  }

  g.BM_POTWIERDZENIE = { ODSTEP_S: ODSTEP_S, adresPowrotu: adresPowrotu, adresZajety: adresZajety, bladRejestracji: bladRejestracji, bladLogowania: bladLogowania, bladWysylki: bladWysylki, tekstPrzycisku: tekstPrzycisku, wysylka: wysylka };
})(typeof globalThis !== 'undefined' ? globalThis : window);
