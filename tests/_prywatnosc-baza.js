/* Wspólny start testów bazy Privacy Shield: jeden lokalny PostgreSQL na plik testu, wzorzec z atrapą, świeża kopia na każdy test. */
'use strict';
const assert = require('node:assert/strict');
const pg = require('./_pg-lokalny.js');
const { atrapa, bezTransakcji, czytaj, jako } = require('./_prywatnosc-atrapa.js');

function start() {
  const serwer = pg.uruchom();
  let w = serwer.sql('create database wzorzec;');
  if (w.ok) w = serwer.sql(atrapa(), 'wzorzec');
  if (!w.ok) { serwer.zamknij(); throw new Error('atrapa: ' + w.blad); }
  const baza = () => {
    const nazwa = serwer.kopia('wzorzec'), sql = (t) => serwer.sql(t, nazwa);
    return {
      sql,
      /** Skrypt musi przejść; zwraca wyjście. */
      ok(t, opis) { const r = sql(t); assert.ok(r.ok, (opis || 'sql') + ': ' + r.blad); return r.wyjscie; },
      /** Skrypt musi odmówić z tym tekstem w błędzie. */
      odmowa(t, wzor, opis) { const r = sql(t); assert.ok(!r.ok, (opis || 'sql') + ': miało odmówić, a przeszło'); assert.match(r.blad, wzor, opis); },
      /** Jedna wartość jako tekst, opcjonalnie jako zalogowane konto. */
      wartosc(zapytanie, konto) { const r = sql(konto ? jako(konto, zapytanie) : zapytanie); assert.ok(r.ok, zapytanie + ': ' + r.blad); return r.wyjscie.split('\n').filter((l) => l !== '').pop() || ''; },
      /** Migracja tak, jak idzie na produkcję: cały plik, z własnym begin i commit. */
      migracja(plik) { return sql(czytaj('supabase/migrations/' + plik)); },
    };
  };
  return { baza, zamknij: serwer.zamknij };
}

module.exports = { jest: pg.jest, start, jako, bezTransakcji, czytaj };
