/* BLIZNA 656 (24.12.2026, Privacy Shield II): dwie rzeczy, które mają zostać rozdzielone na zawsze.
   1. Zapytanie kontrolne dla Dyrektora (czy na produkcji stoi polityka athletes_read_public) czyta wyłącznie katalog bazy: żadnego wiersza z danymi osób.
   2. Zgoda techniczna i zgoda Dyrektora na produkcję to osobne pola w docs/prywatnosc/status-wdrozen.md. Trailer Bramka-zatwierdzona nie jest żadną z nich.
      Każda migracja Privacy Shield ma tam wiersz, a zgoda bez daty nie przechodzi. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { jest, start } = require('./_prywatnosc-baza.js');
const { KONTA } = require('./_prywatnosc-atrapa.js');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const KONTROLA = 'tools/kontrola-athletes-read-public.sql';

test('656: zapytanie kontrolne to jeden SELECT po katalogu bazy, bez odczytu tabel z danymi osób', () => {
  const kod = czytaj(KONTROLA).replace(/--[^\n]*/g, '');
  assert.equal(kod.split(';').filter((c) => c.trim()).length, 1, 'jedno polecenie');
  assert.match(kod.trim(), /^select\b/i);
  assert.doesNotMatch(kod, /\b(insert|update|delete|drop|alter|create|grant|revoke|truncate|copy|call|do)\b/i, 'tylko odczyt');
  const zrodla = [...kod.matchAll(/\b(?:from|join)\s+([a-z_.]+)/gi)].map((m) => m[1].toLowerCase());
  assert.ok(zrodla.length > 0);
  for (const z of zrodla) assert.match(z, /^pg_(policies|class|namespace)$/, 'źródło ' + z + ' to katalog bazy, nie tabela z danymi');
  assert.doesNotMatch(kod, /auth\.users/);
});

test('656: instrukcja dla Dyrektora mówi, kto uruchamia, jak czytać wynik i co dalej', () => {
  const d = czytaj('docs/prywatnosc/kontrola-athletes-read-public.md');
  assert.match(d, /Wykonuje wyłącznie Dyrektor\. Ja tego zapytania nie uruchamiałem\./);
  assert.match(d, /supabase db query --linked --workdir ~\/\.cache\/sb-audit -f "\$PWD\/tools\/kontrola-athletes-read-public\.sql"/);
  assert.doesNotMatch(d, /db push/);
  for (const k of ['wynik', 'polityk_odczytu', 'nazwy_polityk_odczytu', 'rls_wlaczone', 'anon_czyta_tabele', 'stara_polityka_komentarzy_obowiazuje']) {
    assert.ok(d.includes('`' + k + '`'), 'instrukcja opisuje kolumnę ' + k);
    assert.ok(czytaj(KONTROLA).includes(' as ' + k), 'zapytanie oddaje kolumnę ' + k);
  }
});

test('656: zapytanie kontrolne na lokalnej bazie odróżnia stan dobry od złego', { skip: jest ? false : 'brak lokalnego PostgreSQL' }, (t) => {
  const s = start();
  t.after(() => s.zamknij());
  const d = s.baza(), pyt = czytaj(KONTROLA);
  const wiersz = () => { const r = d.sql(pyt); assert.ok(r.ok, r.blad); return r.wyjscie.split('|'); };
  let w = wiersz();
  assert.match(w[0], /^OK: brak polityki athletes_read_public/);
  assert.deepEqual(w.slice(1, 5), ['2', 'athletes_read_by_coach, athletes_read_own', 't', 'f']);
  assert.equal(w[8], 'f');
  d.ok('create policy athletes_read_public on public.athletes for select to public using (full_name is not null and auth.uid() is not null);');
  d.ok('create policy read_comments on public.log_comments for select to public using (auth.uid() is not null);');
  w = wiersz();
  assert.equal(w[0], 'UWAGA: polityka athletes_read_public OBOWIAZUJE');
  assert.equal(w[1], '3');
  assert.equal(w[8], 't', 'stara polityka komentarzy wykryta');
  d.ok('drop policy athletes_read_public on public.athletes; create policy inna on public.athletes for select to authenticated using (is_public = true);');
  assert.match(wiersz()[0], /^UWAGA: inna polityka odczytu athletes powoluje sie na is_public/);
  void KONTA;
});

test('656: każda migracja Privacy Shield ma wiersz w rejestrze, a zgoda Dyrektora jest osobnym polem z datą', () => {
  const rejestr = czytaj('docs/prywatnosc/status-wdrozen.md');
  assert.match(rejestr, /Trailer `Bramka-zatwierdzona:` w commicie \*\*nie jest żadną z tych zgód\*\*/);
  assert.match(rejestr, /\| Migracja \| Co robi \| Testy autora \| Audyt niezależny \| Zgoda Dyrektora na produkcję \| Zastosowana na produkcji \|/);
  const migracje = fs.readdirSync(path.join(KORZEN, 'supabase/migrations')).map((n) => /^(202612(?:9\d))_(?!WYCOFANIE)/.exec(n)).filter(Boolean).map((m) => m[1]);
  assert.ok(migracje.length >= 5);
  for (const nr of migracje) {
    const w = new RegExp('^\\| ' + nr + ' \\|([^|]*)\\|([^|]*)\\|([^|]*)\\|([^|]*)\\|([^|]*)\\|$', 'm').exec(rejestr);
    assert.ok(w, 'migracja ' + nr + ' ma wiersz w status-wdrozen.md');
    const audyt = w[3].trim(), zgoda = w[4].trim(), prod = w[5].trim();
    assert.match(zgoda, /^(brak|tak, \d{4}-\d{2}-\d{2})$/, nr + ': zgoda Dyrektora to „brak” albo „tak, RRRR-MM-DD”, jest: ' + zgoda);
    assert.match(prod, /^(nie|tak, \d{4}-\d{2}-\d{2})$/, nr + ': zastosowanie to „nie” albo „tak, RRRR-MM-DD”');
    if (prod !== 'nie') assert.notEqual(zgoda, 'brak', nr + ': zastosowana na produkcji bez zgody Dyrektora');
    if (zgoda !== 'brak') assert.notEqual(audyt, 'brak', nr + ': zgoda na produkcję bez niezależnego audytu');
  }
  for (const m of fs.readdirSync(path.join(KORZEN, 'supabase/migrations')).filter((n) => /^202612(9\d)_(?!WYCOFANIE)/.test(n))) {
    if (m.startsWith('20261290')) continue;
    assert.match(czytaj('supabase/migrations/' + m), /tylko po zgodzie Dyrektora na produkcję/, m + ': nagłówek mówi, że wdrożenie wymaga zgody Dyrektora');
  }
});

test('656: dokumenty Fazy II są na miejscu i trzymają się zasad pisania dla Dyrektora', () => {
  const pliki = ['kontrola-athletes-read-public.md', 'brama-ai-rozliczenie.md', 'zgoda-trenera-projekt.md', 'eksport-i-retencja.md', 'akcje-usuwanie-kont.md', 'komentarze-warianty.md',
    'audyt-20261290.md', 'status-wdrozen.md', 'rejestr-zgod.md', 'raport-privacy-shield-2026-12-24.md', 'odbior-privacy-shield.md', 'do-konsultacji-prawnej-2026-12-24.md'];
  for (const p of pliki) {
    const t = czytaj('docs/prywatnosc/' + p);
    assert.doesNotMatch(t, /[—–]/, p + ': bez długich myślników');
    assert.doesNotMatch(t, /db push(?! |`)/);
  }
  const warianty = czytaj('docs/prywatnosc/komentarze-warianty.md');
  for (const w of ['### A.', '### B.', '### C.', '## Rekomendacja']) assert.ok(warianty.includes(w), 'warianty komentarzy: ' + w);
  assert.match(czytaj('docs/prywatnosc/audyt-20261290.md'), /Nie jest zgodą na produkcję/);
  assert.match(czytaj('docs/prywatnosc/raport-privacy-shield-2026-12-24.md'), /\bK1\b/, 'raport opisuje lukę licznika akcji');
});
