// Push za komentarze pod wpisami (blizna-514, H1): czyste funkcje bez bazy, wołane przez send-push; testy w node.
// Powiadomienie ma klucz p:<id wpisu>:k:<id komentarza> (baza, migracja 20261253); adres otwarcia niesie tylko id wpisu.
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const KLUCZ = new RegExp('^p:(' + UUID + '):k:(' + UUID + ')$', 'i');
/* blizna-605b: napis-adres poza linią z słowem kluczowym eksportu: narzędzie deployu czyta taką linię jak ścieżkę pliku do wgrania */
const ADRES = '/zawodnik.html?tab=social';
export { ADRES as ADRES_SPOLECZNOSC };

/** id wpisu z klucza powiadomienia albo null (zły format, brak klucza, cudzy rodzaj klucza). */
export function wpisZKlucza(klucz) {
  if (typeof klucz !== 'string') return null;
  const m = KLUCZ.exec(klucz);
  return m ? m[1].toLowerCase() : null;
}

/** Adres otwarcia pusha: z poprawnym kluczem prowadzi do wpisu, inaczej do Społeczności. */
export function adresKomentarza(klucz) {
  const id = wpisZKlucza(klucz);
  return id ? ADRES + '&wpis=' + id : ADRES;
}

/** Treść pusha: pole message powiadomienia, bez ewentualnych UUID (zabezpieczenie, baza ich nie wstawia). */
export function trescKomentarza(message) {
  const t = String(message == null ? '' : message).replace(new RegExp(UUID, 'gi'), '').replace(/\s+/g, ' ').trim();
  return t || 'Masz nowy komentarz';
}
