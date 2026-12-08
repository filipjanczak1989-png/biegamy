/* BLIZNA 501 (okno 1, 4.12, prywatność): obraz przeznaczony do publikacji (awatar, miniatura awatara, zdjęcie wpisu, okładka) ZAWSZE przechodzi przez canvas
   i jest zapisywany od nowa (bez EXIF: GPS i godzina). Oryginał z EXIF nigdy nie wychodzi: ani przy małym pliku, ani gdy wynik nie jest mniejszy,
   ani gdy dekoder zawiedzie (HEIC). Zrzuty i czat (bez trybu publikacji) zachowują się jak dotąd. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const SB = fs.readFileSync(path.join(__dirname, '..', 'sb.js'), 'utf8').replace(/\r\n/g, '\n');
const PROFIL = fs.readFileSync(path.join(__dirname, '..', 'profil.html'), 'utf8').replace(/\r\n/g, '\n');
const i = SB.indexOf('window.downscaleImage = function'), j = SB.indexOf('/* MINIATURA ZDJĘCIA PROFILOWEGO');
assert.ok(i > 0 && j > i, 'blok downscaleImage … prepUpload w sb.js');
const KOD = SB.slice(i, j);

/* atrapa przeglądarki: plik z EXIF (znacznik exif: GPS), dekoder, canvas, który zawsze produkuje NOWY blob bez znacznika */
function srodowisko(o) {
  o = o || {};
  const win = {}, wyniki = { canvasy: 0 };
  const document = { createElement: () => { wyniki.canvasy++; return { width: 0, height: 0, getContext: () => { if (o.bezKontekstu) throw new Error('brak 2d'); return { fillRect() {}, drawImage() {}, set fillStyle(v) {} }; },
    toBlob(cb, typ) { setTimeout(() => cb(o.blobNull ? null : { size: o.blobRozmiar == null ? 5000 : o.blobRozmiar, type: typ, exif: false, zCanvasa: true }), 0); } }; } };
  function Image() { const im = this; Object.defineProperty(im, 'src', { set() { setTimeout(() => { if (o.dekoderZawodzi) im.onerror && im.onerror(); else { im.width = o.szer || 800; im.height = o.wys || 600; im.onload && im.onload(); } }, 0); } }); }
  new Function('window', 'document', 'Image', 'URL', KOD)(win, document, Image, { createObjectURL: () => 'blob:x', revokeObjectURL() {} });
  return { win, wyniki };
}
const plik = (rozmiar, typ, nazwa) => ({ size: rozmiar, type: typ === undefined ? 'image/jpeg' : typ, name: nazwa || 'a.jpg', exif: 'GPS 52.2,21.0 2026-12-04T07:12' });
const NIGDY_ORYGINAL = (wynik, p) => { assert.notEqual(wynik, p, 'oryginał nie wychodzi'); if (wynik && typeof wynik === 'object') assert.equal(wynik.exif, false, 'bez EXIF'); };

test('(1) tryb publikacji: mały plik w limicie wymiarów NIE jest oddawany bez przetworzenia (luka z 4.12)', async () => {
  const s = srodowisko({ szer: 400, wys: 300 });
  const p = plik(120 * 1024);
  const w = await s.win.downscaleImage(p, 1600, 0.85, { publikacja: true });
  NIGDY_ORYGINAL(w, p); assert.equal(w.zCanvasa, true); assert.equal(s.wyniki.canvasy, 1, 'przeszedł przez canvas');
  const stary = await srodowisko({ szer: 400, wys: 300 }).win.downscaleImage(plik(120 * 1024), 1600, 0.85);
  assert.equal(stary.exif !== false, true, 'bez trybu zachowanie jak dotąd (zrzuty/czat): mały plik zostaje oryginałem');
});

test('(2) tryb publikacji: wynik nie mniejszy od oryginału też idzie z canvasa; toBlob null albo wyjątek canvasa = null', async () => {
  const p = plik(10 * 1024);
  const w = await srodowisko({ szer: 300, wys: 200, blobRozmiar: 50 * 1024 }).win.downscaleImage(p, 1600, 0.85, { publikacja: true });
  NIGDY_ORYGINAL(w, p); assert.equal(w.size, 50 * 1024);
  assert.equal(await srodowisko({ blobNull: true }).win.downscaleImage(p, 1600, 0.85, { publikacja: true }), null);
  assert.equal(await srodowisko({ bezKontekstu: true }).win.downscaleImage(p, 1600, 0.85, { publikacja: true }), null);
  assert.equal(await srodowisko({ blobNull: true }).win.downscaleImage(p, 1600, 0.85), p, 'bez trybu: dawny skrót');
  const duzyP = plik(400 * 1024);   // ponad 300 kB, żeby dawny skrót nie ominął canvasa
  assert.equal(await srodowisko({ bezKontekstu: true }).win.downscaleImage(duzyP, 1600, 0.85), duzyP, 'bez trybu wyjątek canvasa = oryginał (obietnica „nigdy nie rzuca”), nie zawieszona obietnica');
});

test('(3) tryb publikacji: dekoder zawodzi (HEIC) albo to nie obraz = null, nigdy oryginał; bez trybu dawny fallback', async () => {
  const heic = plik(2 * 1024 * 1024, 'image/heic', 'IMG.HEIC');
  assert.equal(await srodowisko({ dekoderZawodzi: true }).win.downscaleImage(heic, 400, 0.85, { publikacja: true }), null);
  for (const zly of [plik(1000, ''), plik(1000, 'application/pdf'), null]) assert.equal(await srodowisko().win.downscaleImage(zly, 400, 0.85, { publikacja: true }), null);
  assert.equal(await srodowisko({ dekoderZawodzi: true }).win.downscaleImage(heic, 400, 0.85), heic, 'zrzuty i czat: jak dotąd');
  assert.equal(await srodowisko().win.downscaleImage(plik(1000, 'application/pdf'), 400, 0.85) !== null, true);
});

test('(4) prepUpload: avatar (limit 512 kB) i jawne opcje = publikacja; porażka daje uczciwy komunikat zamiast „za duży”', async () => {
  for (const wolanie of [(w, p) => w.prepUpload(p, 400, 0.85, 512 * 1024), (w, p) => w.prepUpload(p, 1600, 0.85, undefined, { publikacja: true })]) {
    const s = srodowisko({ szer: 300, wys: 300 }), p = plik(40 * 1024);
    const r = await wolanie(s.win, p);
    assert.equal(r.ok, true); NIGDY_ORYGINAL(r.data, p); assert.equal(r.ext, 'jpg'); assert.equal(r.contentType, 'image/jpeg');
    const z = srodowisko({ dekoderZawodzi: true }), heic = plik(3 * 1024 * 1024, 'image/heic', 'a.heic');
    const rz = await wolanie(z.win, heic);
    assert.equal(rz.ok, false); assert.equal(rz.przetwarzanie, true); assert.equal(rz.tooBig, undefined);
    assert.match(rz.komunikat, /^Nie udało się przetworzyć zdjęcia/);
    assert.match(z.win.komunikatZaDuzy(heic.size, 512 * 1024, 'awatar'), /^Nie udało się przetworzyć zdjęcia/, 'wołający (też zawodnik.html) pokazuje komunikat „za duży” → dostaje prawdziwy powód');
    assert.match(z.win.komunikatZaDuzy(5 * 1024 * 1024, 512 * 1024, 'awatar'), /^Plik ma 5 MB/, 'flaga zużyta: następny prawdziwy „za duży” działa jak dotąd');
  }
  const duzy = await srodowisko({ szer: 300, wys: 300, blobRozmiar: 600 * 1024 }).win.prepUpload(plik(40 * 1024), 400, 0.85, 512 * 1024);
  assert.deepEqual(duzy, { ok: false, tooBig: true }, 'wynik ponad limit awatara = za duży');
});

test('(5) prepUpload bez trybu (zrzuty, czat, trener): bez zmian — mały plik zostaje, wynik pełny jak dawniej', async () => {
  const s = srodowisko({ szer: 400, wys: 300 }), p = plik(100 * 1024, 'image/png', 'zrzut.png');
  const r = await s.win.prepUpload(p, 1600, 0.85);
  assert.equal(r.ok, true); assert.equal(r.data, p); assert.equal(r.ext, 'png'); assert.equal(r.contentType, 'image/png');
  assert.deepEqual(await srodowisko().win.prepUpload(plik(16 * 1024 * 1024, 'video/mp4', 'a.mp4'), 1600, 0.85), { ok: false, tooBig: true });
});

test('(6) wywołania: miniatura awatara i zdjęcie wpisu w trybie publikacji; awatary w zawodnik.html pokryte limitem 512 kB (plik nietknięty)', () => {
  assert.match(SB, /window\.downscaleImage\(plik, window\.AWATAR_MINI\.bok, window\.AWATAR_MINI\.jakosc, \{ publikacja: true \}\)/);
  assert.doesNotMatch(PROFIL, /prepUpload\(_postImgFile/, 'zdjęcia postów usunięte z profilu w blizna-508; zdjęcia wpisów dopiero w paczce E (przez funkcję serwerową)');
  assert.match(PROFIL, /prepUpload\(file, 400, 0\.85, 512 \* 1024\)/);
  const ZAW = fs.readFileSync(path.join(__dirname, '..', 'zawodnik.html'), 'utf8');
  assert.equal(ZAW.split('prepUpload(file, 400, 0.85, 512 * 1024)').length - 1 + ZAW.split('prepUpload(_obAvatarFile, 400, 0.85, 512 * 1024)').length - 1, 2, 'dwa awatary w zawodnik.html wołają z limitem awatara');
  assert.match(SB, /window\.AWATAR_MAX_BAJTOW = 512 \* 1024;/);
  const git = require('node:child_process').spawnSync('git', ['diff', '-U0', 'origin/main', '--', 'zawodnik.html'], { cwd: path.join(__dirname, '..'), encoding: 'utf8' });
  assert.equal(git.stdout.split('\n').filter(require('./_zakres-karta-km.js').pozaKartaKm()).filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l) && !/(MODUL_V|SPOL_V) = '[0-9a-f]{10}'|^[+-]<style id="spol-b-sekcja">|^\+.*(wpis_komentarz|wpisId)|^-\s+notifClick = wpisId \?|^-\s+(comment: 'comment', log_comment: 'log_comment',$|var emojiFallback = \{)/.test(l)).join('\n'), '', 'zawodnik.html nietknięty (hash 336)');
});
