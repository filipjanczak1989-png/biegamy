// Reporter node:test dla CI (workflow testy.yml): wypisuje TYLKO czerwone testy, po jednym w linii:
//   <plik>:<linia> — <nazwa testu> — <pierwsza linia błędu>
// Workflow zamienia tę listę w adnotację „Czerwone testy (N)”. Adnotacje są publiczne w API GitHuba (repo publiczne), więc
// tools/ci-wynik.sh pokazuje je z laptopa bez tokenu; logi kroków wymagają tokenu nawet w repo publicznym.
// Użycie: node --test --test-reporter=spec --test-reporter-destination=stdout --test-reporter=./tools/ci-czerwone.mjs --test-reporter-destination=czerwone.txt tests/*.test.js
import path from 'node:path';

const wzgledna = (f) => { if (!f) return '?'; let p = String(f).replace(/^file:\/\//, ''); try { p = path.relative(process.cwd(), p); } catch (e) {} return p.split(path.sep).join('/'); };
const pierwszaLinia = (e) => {
  const blad = e && (e.cause || e);
  const t = String((blad && (blad.message || blad)) || '').split('\n').map((l) => l.trim()).filter(Boolean)[0] || '';
  return t.length > 200 ? t.slice(0, 197) + '…' : t;
};

export default async function* czerwone(zrodlo) {
  const lista = [], plikiZTestem = new Set(), plikiSame = [];
  for await (const z of zrodlo) {
    if (z.type !== 'test:fail') continue;
    const d = z.data || {}, szczegoly = d.details || {};
    if (szczegoly.type === 'suite') continue;   // describe pada razem z dzieckiem: liczymy tylko dziecko
    const plik = wzgledna(d.file);
    if (d.nesting === 0 && (d.name === d.file || /\.test\.js$/.test(String(d.name)))) { plikiSame.push({ plik, blad: pierwszaLinia(szczegoly.error) }); continue; }
    plikiZTestem.add(plik);
    lista.push(plik + ':' + (d.line || '?') + ' — ' + String(d.name).replace(/\s+/g, ' ').trim() + ' — ' + pierwszaLinia(szczegoly.error));
  }
  // cały plik padł (np. błąd składni, wyjątek poza testem) i żaden jego test nie zgłosił porażki sam
  for (const { plik, blad } of plikiSame) if (!plikiZTestem.has(plik)) lista.push(plik + ' — cały plik — ' + blad);
  if (lista.length) yield lista.join('\n') + '\n';
}
