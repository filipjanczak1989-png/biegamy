// Pusty PostgreSQL na tym komputerze: bez portu sieciowego, w katalogu tymczasowym, znika po teście. Do sprawdzania plików SQL bez bazy Supabase.
// Szuka programów w /usr/lib/postgresql (Linux i GitHub Actions). Gdzie ich nie ma, `jest` jest false, a testy bazy się pomijają.
'use strict';
const { execFileSync, spawnSync } = require('node:child_process');
const { chownSync, existsSync, mkdtempSync, readdirSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

// Najnowsza wersja, jaka jest. Lista numerów na sztywno cicho pomijała testy bazy na GitHubie, gdy runner dostał nowszego Postgresa.
const KATALOG = '/usr/lib/postgresql';
const PG = (existsSync(KATALOG) ? readdirSync(KATALOG) : []).sort((a, b) => Number(b) - Number(a)).map((w) => join(KATALOG, w, 'bin')).find((p) => existsSync(join(p, 'initdb'))) || null;

function uruchom() {
  const dir = mkdtempSync(join(tmpdir(), 'bm-pg-')), root = process.geteuid() === 0;
  const jako = (program, a, o) => spawnSync(root ? 'runuser' : join(PG, program), root ? ['-u', 'postgres', '--', join(PG, program), ...a] : a, { encoding: 'utf8', cwd: '/', maxBuffer: 1 << 28, ...o });
  const musi = (program, a) => { const w = jako(program, a); if (w.status) throw new Error(w.stdout + w.stderr); };
  if (root) chownSync(dir, Number(execFileSync('id', ['-u', 'postgres'])), Number(execFileSync('id', ['-g', 'postgres'])));
  musi('initdb', ['-D', join(dir, 'd'), '-U', 'postgres', '--auth=trust', '--locale=C.UTF-8', '-E', 'UTF8']);
  musi('pg_ctl', ['-D', join(dir, 'd'), '-o', "-c listen_addresses='' -c unix_socket_directories='" + dir + "' -c fsync=off", '-l', join(dir, 'log'), '-w', 'start']);
  // Całe wyjście jednego uruchomienia psql. Błąd SQL = wyjątek z treścią błędu.
  const sql = (tekst) => {
    const w = jako('psql', ['-h', dir, '-U', 'postgres', '-d', 'postgres', '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-f', '-'], { input: tekst });
    if (w.status) throw new Error(w.stderr.trim());
    return w.stdout.trim();
  };
  const zamknij = () => { jako('pg_ctl', ['-D', join(dir, 'd'), '-m', 'immediate', 'stop']); rmSync(dir, { recursive: true, force: true }); };
  return { sql, zamknij };
}

module.exports = { jest: PG !== null, uruchom };
