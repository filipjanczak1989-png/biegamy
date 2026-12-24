/* BLIZNA 657 (24.12.2026, Privacy Shield II): 20261290 i 20261293 zmieniają tę samą funkcję delete_my_account, każda przy innej kotwicy.
   Test stosuje obie na PEŁNEJ treści funkcji ze zrzutu z produkcji (nie na skrócie), w obu kolejnościach, i puszcza na wyniku test po skutku
   z tools/usuwanie-spolecznosc-test.sql. Wycofania też w obu kolejnościach oddają funkcję sprzed zmian. Lokalny PostgreSQL, dane sztuczne. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { jest, start, czytaj } = require('./_prywatnosc-baza.js');

const M90 = '20261290_usuwanie_konta_spolecznosc.sql', W90 = '20261290_WYCOFANIE_usuwanie_konta_spolecznosc.sql';
const M93 = '20261293_akcje_po_usunieciu_konta.sql', W93 = '20261293_WYCOFANIE_akcje_po_usunieciu_konta.sql';
const MD5 = "select md5(pg_get_functiondef('public.delete_my_account()'::regprocedure));";

/* Tabele społeczności z atrapy testu skryptowego: od pierwszej tabeli do funkcji (konta, zawodników i trenerów daje wspólna atrapa). */
function spolecznosc() {
  const a = czytaj('tools/usuwanie-spolecznosc-atrapa.sql');
  const od = a.indexOf('create table public.wpisy ('), doo = a.indexOf('CREATE OR REPLACE FUNCTION public.delete_my_account()');
  assert.ok(od > 0 && doo > od, 'atrapa ma tabele społeczności przed funkcją');
  return 'drop table public.wpisy_zdjecia_log;\n' + a.slice(od, doo);   // wspólna atrapa ma uproszczoną wersję tej tabeli pod test retencji
}

test('657: baza', { skip: jest ? false : 'brak lokalnego PostgreSQL' }, async (t) => {
  const s = start();
  t.after(() => s.zamknij());
  const po = (d) => { const r = d.sql('begin;\n' + czytaj('tools/usuwanie-spolecznosc-test.sql') + '\nrollback;'); return r.blad; };

  await t.test('na pełnej funkcji ze zrzutu test po skutku jest czerwony bez 20261290 i zielony z nią', () => {
    const d = s.baza();
    d.ok(spolecznosc());
    assert.match(po(d), /FAIL S1 /, 'luka widoczna na prawdziwej treści funkcji');
    const r = d.migracja(M90);
    assert.ok(r.ok, r.blad);
    assert.match(po(d), /TESTY USUWANIE SPOLECZNOSC ZIELONE: 28 asercji/);
    assert.ok(d.migracja(M90).ok, 'ponowne zastosowanie');
    assert.match(po(d), /TESTY USUWANIE SPOLECZNOSC ZIELONE/);
  });

  for (const [nazwa, kolejnosc] of [['najpierw 20261290, potem 20261293', [M90, M93]], ['najpierw 20261293, potem 20261290', [M93, M90]]]) {
    await t.test(nazwa + ': obie zmiany stoją w funkcji i test po skutku jest zielony', () => {
      const d = s.baza();
      d.ok(spolecznosc());
      for (const m of kolejnosc) { const r = d.migracja(m); assert.ok(r.ok, m + ': ' + r.blad); }
      assert.equal(d.wartosc("select (position('PERFORM public.akcje_przed_usunieciem_konta(v_athlete_id);' in prosrc) > 0) || '/' || (position('DELETE FROM public.wpisy ' in prosrc) > 0) || '/' || (position('PERFORM public.akcje_przed_usunieciem_konta' in prosrc) < position('DELETE FROM public.training_logs ' in prosrc)) from pg_proc where oid = 'public.delete_my_account()'::regprocedure;"), 'true/true/true');
      assert.match(po(d), /TESTY USUWANIE SPOLECZNOSC ZIELONE: 28 asercji/);
    });
  }

  await t.test('wycofania w obu kolejnościach oddają funkcję o tym samym md5 co przed zmianami', () => {
    for (const kolejnosc of [[W90, W93], [W93, W90]]) {
      const d = s.baza();
      d.ok(spolecznosc());
      const przed = d.wartosc(MD5);
      assert.ok(d.migracja(M90).ok); assert.ok(d.migracja(M93).ok);
      assert.notEqual(d.wartosc(MD5), przed);
      for (const w of kolejnosc) { const r = d.migracja(w); assert.ok(r.ok, w + ': ' + r.blad); }
      assert.equal(d.wartosc(MD5), przed, kolejnosc.join(' → '));
    }
  });
});
