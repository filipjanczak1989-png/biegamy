const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const czytaj = (plik) => fs.readFileSync(path.resolve(__dirname, '..', plik), 'utf8');

function element(tag) {
  return {
    tag, a: {}, dzieci: [], zdarzenia: {}, classList: { toggle() {} },
    setAttribute(k, v) { this.a[k] = String(v); },
    getAttribute(k) { return this.a[k]; },
    hasAttribute(k) { return Object.hasOwn(this.a, k); },
    removeAttribute(k) { delete this.a[k]; },
    addEventListener(k, f) { this.zdarzenia[k] = f; },
    append(...lista) {
      for (const dziecko of lista) {
        this.dzieci.push(dziecko);
        dziecko.rodzic = this;
      }
    },
    after(el) {
      const dzieci = this.rodzic.dzieci;
      dzieci.splice(dzieci.indexOf(this) + 1, 0, el);
      el.rodzic = this.rodzic;
    },
    remove() {
      const dzieci = this.rodzic.dzieci;
      dzieci.splice(dzieci.indexOf(this), 1);
    },
    querySelectorAll(nazwa) {
      return this.dzieci.flatMap((d) => d.tag === nazwa ? [d] : d.querySelectorAll(nazwa));
    },
    querySelector(nazwa) { return this.querySelectorAll(nazwa)[0]; },
  };
}

function otoczenie(galeria = false) {
  const document = element('document');
  const media = element('preferencje');
  document.createElement = element;
  document.createElementNS = (ns, tag) => {
    assert.equal(ns, 'http://www.w3.org/2000/svg');
    return element(tag);
  };
  document.currentScript = element('script');
  if (galeria) document.currentScript.setAttribute('data-galeria', '');
  document.append(element('#rytmy'));
  const ctx = vm.createContext({ document, matchMedia(q) {
    assert.equal(q, '(prefers-reduced-motion: reduce)');
    return media;
  } });
  for (const plik of ['cwiczenia-nazwy', 'cwiczenia-animacje', 'cwiczenia-plynne', 'oddech-animacje']) {
    vm.runInContext(czytaj('js/' + plik + '.mjs'), ctx);
  }
  return { ctx, media, document };
}

const { ctx } = otoczenie();
const nowe = ctx.BM_CWICZENIA_PLYNNE;
const stare = ctx.BM_CWICZENIA_ANIMACJE;
const oddech = ctx.BM_ODDECH_ANIMACJE;
const liczby = (s) => s.match(/-?\d+(?:\.\d+)?/g).map(Number);
const animacje = (svg) => svg.querySelectorAll('animate');

for (const id of Object.keys(ctx.BM_CWICZENIA_NAZWY.cwiczenia)) {
  test(id + ' płynna pętla bez przekroczeń i zmiany kadru statycznego', () => {
    const przed = animacje(stare.ilustracja(id));
    const po = animacje(nowe.ilustracja(id));
    assert.equal(po.length, przed.length);
    assert.ok(po.length > 0);
    const stop = nowe.ilustracja(id, { ruch: false });
    assert.equal(animacje(stop).length, 0);
    const liczbaKlatek = new Set();
    for (const [i, el] of po.entries()) {
      assert.equal(el.a.calcMode, 'linear');
      assert.equal(el.a.keySplines, undefined);
      assert.equal(el.a.keyTimes, undefined);
      assert.equal(el.a.dur, przed[i].a.dur);
      const stareDane = przed[i].a.values.split(';').map(liczby);
      const dane = el.a.values.split(';').map(liczby);
      liczbaKlatek.add(dane.length);
      assert.ok(dane.length >= 21);
      assert.deepEqual(dane[0], dane.at(-1));
      assert.deepEqual(dane[0], stareDane[0]);
      for (let j = 0; j < dane[0].length; j++) {
        const os = stareDane.map((p) => p[j]);
        const min = Math.min(...os);
        const max = Math.max(...os);
        for (const p of dane) assert.ok(p[j] >= min && p[j] <= max);
      }
    }
    assert.equal(liczbaKlatek.size, 1);
  });
}

test('biodro w przysiadzie przechodzi przez klatkę pośrednią bez zatrzymania', () => {
  const sciezka = nowe.ilustracja('przysiad').querySelectorAll('path').find((p) => p.a.stroke === '#e8561e' && p.a['stroke-width'] === '28');
  const x = sciezka.querySelector('animate').a.values.split(';').map((p) => liczby(p)[0]);
  assert.equal(x[10], 134);
  assert.ok(x[9] - x[10] > 1 && x[10] - x[11] > 1);
  assert.ok(x[0] - x[1] < 0.6);
  assert.equal(x[20], 116);
  assert.equal(x[19], x[21]);
});

test('zatrzymanie w obu deskach jest celowe', () => {
  for (const id of ['plank', 'plankBok']) {
    for (const el of animacje(nowe.ilustracja(id))) {
      const klatki = el.a.values.split(';');
      assert.equal(new Set(klatki.slice(10, 51)).size, 1);
      assert.equal(klatki.length, 61);
    }
  }
});

test('wyłącznie nowa galeria wybiera płynną wersję', () => {
  assert.notEqual(stare, nowe);
  const { ctx, media } = otoczenie(true);
  assert.equal(ctx.BM_CWICZENIA_ANIMACJE, ctx.BM_CWICZENIA_PLYNNE);
  media.matches = true;
  assert.equal(animacje(ctx.BM_CWICZENIA_PLYNNE.ilustracja('wykrok')).length, 0);
  assert.equal(animacje(ctx.BM_ODDECH_ANIMACJE.ilustracja('box')).length, 0);
});

test('wyłącznie dwa dozwolone rytmy, także przy wywołaniu bez galerii', () => {
  assert.deepEqual([...oddech.ids], ['478', 'box']);
  for (const id of [...Object.keys(ctx.BM_CWICZENIA_NAZWY.oddech), 'inne', 'constructor']) {
    if (!oddech.ids.includes(id)) {
      assert.throws(() => oddech.ilustracja(id));
      assert.throws(() => oddech.opis(id));
    }
  }
});

for (const [id, czasy, promienie] of [
  ['478', [0, 4, 11, 19], [0.55, 1, 1, 0.55]],
  ['box', [0, 4, 8, 12, 16], [0.55, 1, 1, 0.55, 0.55]],
]) {
  test(id + ' oddychanie zgodne z zegarem, etykietami i skalą aplikacji', () => {
    const nazwa = ctx.BM_CWICZENIA_NAZWY.oddech[id];
    assert.equal(oddech.opis(id).nazwa, nazwa);
    const el = oddech.ilustracja(id);
    assert.equal(el.querySelector('title').textContent, nazwa);
    assert.equal(animacje(oddech.ilustracja(id, { ruch: false })).length, 0);
    const anim = animacje(el);
    const czas = czasy.at(-1);
    assert.ok(anim.every((a) => a.a.dur === czas + 's' && a.a.repeatCount === 'indefinite'));
    const kolo = anim.find((a) => a.a.attributeName === 'r');
    assert.deepEqual(kolo.a.values.split(';').map(Number), promienie.map((r) => 146 * r));
    assert.equal(kolo.a.keySplines.split(';').length, czasy.length - 1);
    assert.deepEqual(kolo.a.keyTimes.split(';').map(Number), czasy.map((s) => s / czas));
    const grupy = el.querySelectorAll('g');
    assert.equal(grupy.length, czasy.length - 1);
    for (const [i, g] of grupy.entries()) {
      assert.equal(g.querySelector('text').textContent, ['Wdech', 'Wstrzymaj', 'Wydech', 'Wstrzymaj'][i]);
      assert.equal(g.dzieci[1].textContent, czasy[i + 1] - czasy[i] + ' s');
      const faza = g.querySelector('animate').a;
      assert.equal(faza.calcMode, 'discrete');
      assert.equal(faza.keyTimes, kolo.a.keyTimes);
      assert.deepEqual(faza.values.split(';').map(Number), czasy.map((_, j) => Number(j % grupy.length === i)));
    }
    assert.ok(anim.some((a) => a.a.attributeName === 'stroke-dashoffset'));
  });
}

test('jeden rytm naraz, zatrzymanie, ukrycie karty i zmiana preferencji', () => {
  const { ctx, document, media } = otoczenie();
  vm.runInContext(czytaj('js/oddech-animacje-demo.js'), ctx);
  const karty = document.querySelectorAll('article');
  const aktywne = () => karty.map((k) => animacje(k).length > 0);
  const klik = (i) => karty[i].querySelector('button').zdarzenia.click();
  assert.deepEqual(aktywne(), [false, false]);
  klik(0);
  assert.deepEqual(aktywne(), [true, false]);
  klik(1);
  assert.deepEqual(aktywne(), [false, true]);
  klik(1);
  assert.deepEqual(aktywne(), [false, false]);
  klik(0);
  document.hidden = true;
  document.zdarzenia.visibilitychange();
  assert.deepEqual(aktywne(), [false, false]);
  document.hidden = false;
  klik(1);
  media.matches = true;
  media.zdarzenia.change();
  assert.deepEqual(aktywne(), [false, false]);
  assert.ok(karty.every((k) => k.querySelector('button').disabled));
});

test('dwa osobne lokalne dema bez zależności i zegarów JS', () => {
  for (const nazwa of ['cwiczenia-plynne', 'oddech-animacje']) {
    const html = czytaj(nazwa + '-demo.html');
    assert.match(html, /default-src 'none'/);
    const pliki = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(pliki.includes('js/' + nazwa + '.mjs'));
    for (const plik of pliki) {
      assert.doesNotMatch(plik, /:|\.\./);
      if (plik.endsWith('.html') || plik.endsWith('nazwy.mjs')) continue;
      assert.doesNotMatch(czytaj(plik), /innerHTML|requestAnimationFrame|setInterval|setTimeout|fetch\(|[—–]/);
    }
  }
});
