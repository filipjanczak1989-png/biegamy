const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const czytaj = (plik) => fs.readFileSync(path.resolve(__dirname, '..', plik), 'utf8');
const modul = czytaj('js/cwiczenia-animacje.mjs');
const demo = czytaj('js/cwiczenia-animacje-demo.js');
const html = czytaj('cwiczenia-animacje-demo.html');
const css = czytaj('css/cwiczenia-animacje.css');
const ns = 'http://www.w3.org/2000/svg';

function element(tag) {
  return {
    tag, a: {}, dzieci: [], zdarzenia: {},
    setAttribute(k, v) { this.a[k] = String(v); },
    append(...lista) { this.dzieci.push(...lista); },
    replaceChildren(...lista) { this.dzieci = lista; },
    addEventListener(k, f) { this.zdarzenia[k] = f; },
    showModal() { this.open = true; },
  };
}

function otoczenie() {
  const pola = {};
  const document = {
    createElement: element,
    createElementNS(adres, tag) {
      assert.equal(adres, ns);
      assert.ok(['svg', 'title', 'path', 'ellipse', 'animate'].includes(tag));
      return element(tag);
    },
    querySelector(k) { return pola[k] ??= element(k); },
  };
  const media = element('media');
  const kontekst = vm.createContext({ document, matchMedia(q) {
    assert.equal(q, '(prefers-reduced-motion: reduce)');
    return media;
  } });
  vm.runInContext(czytaj('js/cwiczenia-nazwy.mjs'), kontekst);
  vm.runInContext(modul, kontekst);
  return { kontekst, pola, media, ...kontekst.BM_CWICZENIA_ANIMACJE };
}

const { kontekst, ilustracja, opisy } = otoczenie();
const katalog = kontekst.BM_CWICZENIA_NAZWY;
const animacje = (svg) => svg.dzieci.flatMap((p) => p.dzieci);

test('jedna lista ćwiczeń, bez programów i technik', () => {
  assert.deepEqual(Object.keys(opisy).sort(), Object.keys(katalog.cwiczenia).sort());
  assert.deepEqual(Object.keys(opisy).sort(), Object.keys(katalog.obrazy).sort());
  assert.throws(() => ilustracja('inne'));
  assert.throws(() => ilustracja('constructor'));
});

function sprawdzSciezke(d) {
  assert.match(d, /^M\d+ \d+( L\d+ \d+)+$/);
  const liczby = d.match(/\d+/g).map(Number);
  for (const [i, wartosc] of liczby.entries()) assert.ok(wartosc <= (i % 2 ? 230 : 320), d);
  return liczby.length;
}

for (const [id, nazwa] of Object.entries(katalog.cwiczenia)) {
  test(nazwa + ' ma domkniętą pętlę i statyczny kadr', () => {
    const svg = ilustracja(id);
    assert.equal(svg.tag, 'svg');
    assert.equal(svg.a.viewBox, '0 0 320 230');
    assert.equal(svg.a.role, 'img');
    assert.equal(svg.dzieci[0].textContent, nazwa);
    assert.ok(svg.a['aria-label'].includes(nazwa));
    assert.ok(animacje(svg).length >= 3);
    const stop = ilustracja(id, { ruch: false });
    assert.equal(animacje(stop).length, 0);
    for (const [i, p] of svg.dzieci.entries()) {
      if (p.tag !== 'path') continue;
      assert.equal(p.a.d, stop.dzieci[i].a.d);
      const n = sprawdzSciezke(p.a.d);
      for (const el of p.dzieci) {
        assert.equal(el.tag, 'animate');
        assert.equal(el.a.attributeName, 'd');
        assert.equal(el.a.repeatCount, 'indefinite');
        assert.equal(el.a.calcMode, 'spline');
        assert.ok(parseFloat(el.a.dur) >= 3);
        const klatki = el.a.values.split(';');
        assert.equal(klatki[0], klatki.at(-1));
        assert.ok(new Set(klatki).size > 1);
        assert.ok(klatki.includes(p.a.d));
        for (const d of klatki) assert.equal(sprawdzSciezke(d), n);
        const czasy = el.a.keyTimes.split(';').map(Number);
        assert.equal(czasy.length, klatki.length);
        assert.equal(czasy[0], 0);
        assert.equal(czasy.at(-1), 1);
        assert.ok(czasy.every((t, j) => !j || t > czasy[j - 1]));
        assert.equal(el.a.keySplines.split(';').length, czasy.length - 1);
      }
    }
  });
}

test('galeria, powiększenie, ręczne zatrzymanie i zmiana preferencji', () => {
  const { kontekst, media, pola, ilustracja } = otoczenie();
  media.matches = true;
  vm.runInContext(demo, kontekst);
  assert.equal(animacje(ilustracja('przysiad')).length, 0);
  const kafle = pola['#galeria'].dzieci;
  const licz = () => kafle.flatMap((k) => animacje(k.dzieci[0].dzieci[0])).length;
  assert.equal(kafle.length, Object.keys(katalog.cwiczenia).length);
  assert.equal(licz(), 0);
  media.matches = false;
  media.zdarzenia.change();
  assert.ok(licz() > 0);
  kafle[0].zdarzenia.click();
  assert.equal(licz(), 0);
  assert.ok(animacje(pola['#kadr'].dzieci[0]).length);
  media.matches = true;
  media.zdarzenia.change();
  assert.equal(animacje(pola['#kadr'].dzieci[0]).length, 0);
  pola.dialog.open = false;
  pola.dialog.zdarzenia.close();
  media.matches = false;
  media.zdarzenia.change();
  pola['#ruch'].zdarzenia.click();
  assert.equal(licz(), 0);
  assert.equal(pola['#kadr'].dzieci.length, 0);
});

test('lokalny, lekki moduł bez zegarów i obcych zasobów', () => {
  assert.match(html, /lang="pl"/);
  assert.match(html, /<dialog aria-labelledby="nazwa">/);
  assert.match(html, /default-src 'none'/);
  const skrypty = [...html.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map((m) => m[1]);
  assert.deepEqual(skrypty, ['js/cwiczenia-nazwy.mjs', 'js/cwiczenia-animacje.mjs', 'js/cwiczenia-animacje-demo.js']);
  for (const id of ['ruch', 'nazwa', 'opis', 'galeria', 'kadr']) assert.equal(html.split('id="' + id + '"').length, 2);
  const razem = (html + css + demo + modul).replaceAll(ns, '');
  assert.doesNotMatch(razem, /https?:|@import|\bimport\b|innerHTML|fetch\(|requestAnimationFrame|setInterval|setTimeout|[—–]/);
  assert.ok(Buffer.byteLength(razem) < 32000);
  assert.match(razem, /#07070a/);
  assert.match(razem, /#e8561e/);
});

test('głowa pozostaje nad podłożem, w deskach dominuje utrzymanie pozycji', () => {
  for (const id of Object.keys(opisy)) {
    const svg = ilustracja(id);
    const glowa = svg.dzieci.find((p) => p.a['stroke-width'] === '25');
    const klatki = glowa.dzieci[0]?.a.values.split(';') ?? [glowa.a.d];
    for (const d of klatki) assert.ok(Number(d.match(/\d+/g)[1]) + 12.5 <= 209);
  }
  for (const id of ['plank', 'plankBok']) {
    for (const a of animacje(ilustracja(id))) {
      const klatki = a.a.values.split(';');
      assert.equal(new Set(klatki.slice(1, -1)).size, 1);
      assert.ok(klatki.length >= 7);
    }
  }
});
