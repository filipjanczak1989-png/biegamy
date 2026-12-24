/* Pusty PostgreSQL na czas testu: bez portu sieciowego, w katalogu tymczasowym, znika po teście. Do sprawdzania migracji Privacy Shield bez bazy Supabase
   i bez prawdziwych danych. Szuka programów w /usr/lib/postgresql (Linux, GitHub Actions); gdzie ich nie ma, `jest` = false i testy bazy się pomijają.
   (Na gałęzi codex/biegamy-run-k2-skala jest bliźniaczy tools/lokalny-postgres.cjs; po scaleniu obu gałęzi zostaje jeden.) */
'use strict';
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const KATALOG = '/usr/lib/postgresql';
const PG = (fs.existsSync(KATALOG) ? fs.readdirSync(KATALOG) : []).sort((a, b) => Number(b) - Number(a))
  .map((w) => path.join(KATALOG, w, 'bin')).find((p) => fs.existsSync(path.join(p, 'initdb'))) || null;

function uruchom() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bm-ps-')), root = process.geteuid() === 0;
  const jako = (program, a, o) => spawnSync(root ? 'runuser' : path.join(PG, program), root ? ['-u', 'postgres', '--', path.join(PG, program), ...a] : a,
    { encoding: 'utf8', cwd: '/', maxBuffer: 1 << 28, ...o });
  const musi = (program, a) => { const w = jako(program, a); if (w.status) throw new Error(String(w.stdout) + String(w.stderr)); };
  if (root) fs.chownSync(dir, Number(execFileSync('id', ['-u', 'postgres'])), Number(execFileSync('id', ['-g', 'postgres'])));
  musi('initdb', ['-D', path.join(dir, 'd'), '-U', 'postgres', '--auth=trust', '--locale=C.UTF-8', '-E', 'UTF8']);
  musi('pg_ctl', ['-D', path.join(dir, 'd'), '-o', "-c listen_addresses='' -c unix_socket_directories='" + dir + "' -c fsync=off", '-l', path.join(dir, 'log'), '-w', 'start']);
  /** Jedno uruchomienie psql. Zwraca { ok, wyjscie, blad }; nie rzuca, bo testy sprawdzają też odmowy. */
  const sql = (tekst, baza = 'postgres') => {
    const w = jako('psql', ['-h', dir, '-U', 'postgres', '-d', baza, '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-f', '-'], { input: tekst });
    return { ok: w.status === 0, wyjscie: String(w.stdout).trim(), blad: String(w.stderr).trim() };
  };
  /** Nowa baza jako kopia wzorca: każdy test dostaje własną, więc migracje mogą się w niej naprawdę zatwierdzać. */
  let nr = 0;
  const kopia = (wzorzec) => { const nazwa = 't' + (++nr); const w = sql(`create database ${nazwa} template ${wzorzec};`); if (!w.ok) throw new Error(w.blad); return nazwa; };
  const zamknij = () => { jako('pg_ctl', ['-D', path.join(dir, 'd'), '-m', 'immediate', 'stop']); fs.rmSync(dir, { recursive: true, force: true }); };
  return { sql, kopia, zamknij };
}

module.exports = { jest: PG !== null, uruchom };
