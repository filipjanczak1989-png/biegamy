const test = require('node:test');
const assert = require('node:assert/strict');
let rdzen, reguly, odtwarzacz;
test.before(async () => {
  ({ rdzen } = await import('../czeslaw-next/core/rdzen.mjs'));
  reguly = await import('../czeslaw-next/core/reguly.mjs');
  ({ odtwarzacz } = await import('../czeslaw-next/core/odtwarzacz.mjs'));
});

function proba() {
  const efekty = [];
  const s = rdzen((e) => efekty.push(e));
  const panel = (...typy) => s.panel(...typy.map((typ) => ({ typ })));
  const audio = (typ, e = efekty.at(-1)) => s.audio({ typ, id: e.id, sesja: e.sesja });
  const krok = (ile = 1) => {
    for (let i = 0; i < ile; i++) s.tik(s.stan().sesja);
  };
  return { s, panel, audio, krok, efekty };
}

test('tylko zatwierdzone techniki, bez aliasów i dodatkowych pól', () => {
  const { s, efekty } = proba();
  for (const technika of ['wim', 'Wim Hof', 'Oddech mocy', 'inne', 'constructor', null, ['box']]) {
    s.panel({ typ: 'oddech', technika });
    assert.equal(s.stan().tryb, 'bezczynnosc');
  }
  s.panel({ typ: 'oddech', technika: 'box', tekst: 'obcy' });
  assert.equal(efekty.length, 0);
  for (const technika of ['box', '478']) {
    s.panel({ typ: 'oddech', technika });
    assert.equal(s.stan().technika, technika);
    assert.ok(efekty.at(-1).tekst);
  }
  assert.equal(reguly.wypowiedz('box', s.stan()), null);
});

test('model nie liczy, nie diagnozuje, nie steruje, nie ustala priorytetu i nie może podszyć się pod panel', () => {
  const { s, panel, audio, efekty } = proba();
  panel('rozmowa');
  audio('koniec');
  const sesja = s.stan().sesja;
  for (const typ of ['tik', 'oddech', 'powiedz', 'silnik', 'kamera', 'trening', 'stop', 'diagnoza', 'zamknij']) {
    s.model({ typ, sesja });
  }
  for (const dane of [{ tekst: 'To jest choroba.' }, { tekst: 'Masz kontuzję.' }, { liczba: 20 },
    { priorytet: 0 }, { zrodlo: 'panel' }, { klucz: 'meta' }, { klucz: 'bol' }, { id: 2 }]) {
    s.model({ typ: 'odpowiedz', klucz: 'razem', sesja, ...dane });
  }
  assert.equal(efekty.length, 1);
  assert.equal(s.stan().tryb, 'rozmowa');
  assert.equal(reguly.priorytet('inne', { typ: 'stop' }), null);
  s.model({ typ: 'odpowiedz', klucz: 'razem', sesja });
  assert.equal(efekty.at(-1).tekst, reguly.katalog.razem.tekst);
  assert.equal(reguly.wypowiedz('bol', s.stan()), null);
  assert.equal(reguly.wypowiedz('constructor', s.stan()), null);
});

test('priorytet Stop czyści także późniejsze żądania w tej samej paczce', () => {
  const { s, panel, efekty } = proba();
  panel('trening', 'rozmowa', 'stop', 'trening');
  assert.deepEqual(efekty, []);
  assert.equal(s.stan().tryb, 'bezczynnosc');
  panel('rozmowa', 'trening');
  assert.equal(s.stan().tryb, 'trening');
  assert.deepEqual(efekty.map((e) => e.typ), ['mowa', 'anuluj', 'mowa']);
});

test('alarm przerywa trening i nie pozwala wznowić bez resetu', () => {
  const { s, panel, audio, krok, efekty } = proba();
  panel('trening');
  audio('start');
  krok();
  panel('pauza', 'bol');
  assert.deepEqual(efekty.map((e) => e.typ), ['mowa', 'anuluj', 'mowa']);
  audio('start');
  assert.equal(s.stan().napis, 'Jak coś boli, przerywamy i mówimy trenerowi.');
  panel('wznow', 'trening', 'rozmowa');
  assert.equal(s.stan().tryb, 'alarm');
  assert.equal(s.stan().ms, 0);
  panel('stop');
  panel('trening');
  assert.equal(s.stan().tryb, 'trening');
});

test('jeden głos, FIFO i napisy tylko po starcie, także przy trafieniu w bufor', () => {
  const { s, panel, audio, efekty } = proba();
  panel('rozmowa', 'pytanie');
  assert.equal(s.stan().glos.oczekuje, 1);
  assert.equal(efekty.length, 1);
  assert.equal(s.stan().napis, '');
  audio('start');
  assert.equal(s.stan().poza, 'mowi');
  assert.equal(s.stan().napis, efekty[0].tekst);
  audio('koniec');
  assert.equal(efekty.length, 2);
  assert.equal(s.stan().napis, '');
  audio('start');
  assert.equal(s.stan().napis, efekty[1].tekst);
  audio('koniec');
  panel('pytanie');
  assert.equal(s.stan().glos.wpisy, 2);
  assert.equal(efekty.length, 3);
  assert.notEqual(efekty[1].id, efekty[2].id);
});

test('spóźniona odpowiedź po przerwaniu i stary odtwarzacz nie zmieniają nowego głosu', () => {
  const { s, panel, audio, efekty } = proba();
  panel('rozmowa');
  const dawna = efekty[0];
  panel('przerwij');
  s.model({ typ: 'odpowiedz', klucz: 'razem', sesja: dawna.sesja });
  assert.equal(efekty.length, 2);
  panel('pytanie');
  audio('start');
  const aktualny = s.stan();
  audio('koniec', dawna);
  audio('blad', { ...dawna, sesja: aktualny.sesja });
  audio('koniec', { ...efekty.at(-1), sesja: dawna.sesja });
  assert.deepEqual(s.stan(), aktualny);
});

test('Run wykonuje wszystkie odcinki, bez zmiany trybu w trakcie, wynik pochodzi z zegara', () => {
  const { s, panel, audio, efekty, krok } = proba();
  panel('analiza');
  assert.equal(s.stan().tryb, 'bezczynnosc');
  panel('trening');
  const pierwsza = s.stan().sesja;
  krok(4);
  assert.equal(s.stan().ms, 20000);
  panel('rozmowa', 'trening', 'analiza');
  assert.equal(s.stan().ms, 20000);
  panel('pauza');
  krok(10);
  assert.equal(s.stan().poza, 'zegarek');
  panel('wznow');
  s.tik(pierwsza);
  assert.equal(s.stan().ms, 20000);
  const fazy = new Set([s.stan().etap]);
  for (let i = 0; i < 80 && !s.stan().ukonczony; i++) {
    krok();
    fazy.add(s.stan().etap);
  }
  assert.deepEqual([...fazy], ['rozgrzewka', 'odcinek', 'odpoczynek', 'schlodzenie', null]);
  assert.equal(s.stan().tryb, 'wynik');
  assert.equal(s.stan().poza, 'brawo');
  assert.ok(s.stan().m >= 940 && s.stan().m <= 970);
  assert.equal(efekty.at(-1).tekst, reguly.katalog.meta.tekst);
  audio('koniec');
  panel('analiza');
  assert.equal(s.stan().tryb, 'analiza');
  assert.equal(s.stan().poza, 'mysli');
});

test('subskrypcja nie powoduje rekurencji, błąd jednego odbiorcy nie przerywa pracy reszty', () => {
  const { s, panel } = proba();
  const stany = [];
  s.obserwuj(() => { throw Error('prywatna treść'); });
  const odlacz = s.obserwuj((w) => {
    assert.ok(Object.isFrozen(w));
    stany.push(w.tryb);
    if (w.tryb === 'rozmowa') panel('trening', 'stop');
  });
  panel('rozmowa');
  odlacz();
  panel('trening');
  assert.deepEqual(stany, ['rozmowa', 'bezczynnosc']);
  assert.ok(s.diagnostyka().some((w) => w.modul === 'Panel' && w.kod === 'blad'));
  assert.doesNotMatch(JSON.stringify(s.diagnostyka()), /prywatna/);
});

test('zamknięcie anuluje dźwięk i kolejkę oraz blokuje spóźnione zdarzenia', () => {
  const { s, panel, efekty, audio } = proba();
  panel('rozmowa', 'pytanie');
  audio('start');
  panel('bol', 'zamknij');
  const po = s.stan();
  assert.ok(po.zamkniety && po.glos.zamkniety);
  assert.equal(po.glos.wpisy, 0);
  assert.equal(po.glos.oczekuje, 0);
  assert.equal(po.napis, '');
  panel('trening');
  audio('start', efekty[0]);
  assert.deepEqual(s.stan(), po);
  assert.equal(efekty.at(-1).typ, 'anuluj');
});

test('diagnostyka zapisuje wyłącznie ograniczoną liczbę kodów', () => {
  const { s } = proba();
  for (let i = 0; i < 50; i++) s.model({ typ: 'treść spoza listy' });
  const log = s.diagnostyka();
  assert.equal(log.length, 24);
  assert.ok(log.every((w) => w.modul === 'Safety' && w.kod === 'odmowa'));
  log.length = 0;
  assert.equal(s.diagnostyka().length, 24);
});

test('awaria anulowania wyklucza drugiego mówcę', () => {
  let ile = 0;
  const s = rdzen((e) => {
    if (e.typ === 'anuluj') throw Error();
    ile++;
  });
  s.panel({ typ: 'rozmowa' });
  s.panel({ typ: 'trening' });
  assert.equal(ile, 1);
  assert.ok(s.diagnostyka().some((w) => w.modul === 'Voice' && w.kod === 'blad'));
});

function atrapa(lokalny) {
  const historia = [];
  const zegary = new Set();
  const system = {
    setTimeout(fn) { zegary.add(fn); return fn; },
    clearTimeout(fn) { zegary.delete(fn); },
    SpeechSynthesisUtterance: class { constructor(tekst) { this.text = tekst; } },
    speechSynthesis: {
      getVoices: () => [{ lang: 'pl-PL', localService: lokalny }],
      speak(k) { historia.push(k); },
      cancel() { historia.push('stop'); },
    },
  };
  const wyjscie = odtwarzacz(system, (e) => s.audio(e));
  const s = rdzen(wyjscie.wykonaj);
  return { s, historia, zegary, wyjscie };
}

test('lokalny głos i opóźnione zakończenie po zmianie trybu', () => {
  const { s, historia, zegary } = atrapa(true);
  s.panel({ typ: 'rozmowa' });
  historia[0].onstart();
  assert.equal(s.stan().poza, 'mowi');
  s.panel({ typ: 'trening' });
  assert.equal(historia[1], 'stop');
  historia[2].onstart();
  historia[0].onend();
  assert.equal(s.stan().napis, historia[2].text);
  s.panel({ typ: 'stop' });
  assert.equal(zegary.size, 0);
});

test('głos sieciowy pomijany, zegar napisów znika po Stop', () => {
  const { s, historia, zegary } = atrapa(false);
  s.panel({ typ: 'rozmowa' });
  assert.equal(historia.length, 0);
  assert.equal(zegary.size, 1);
  assert.equal(s.stan().poza, 'mowi');
  s.panel({ typ: 'stop' });
  assert.equal(zegary.size, 0);
  assert.equal(s.stan().napis, '');
});

test('błąd syntezy przechodzi na napisy bez kolejnego wywołania syntezy', () => {
  const { s, historia, wyjscie } = atrapa(true);
  s.panel({ typ: 'rozmowa' });
  historia[0].onerror();
  assert.match(wyjscie.backend(), /błędzie/);
  assert.ok(s.diagnostyka().some((w) => w.modul === 'Voice' && w.kod === 'blad'));
  assert.equal(s.stan().napis, historia[0].text);
  s.panel({ typ: 'trening' });
  assert.equal(historia.length, 2);
});

test('pauza odrzuca nawet aktualny sygnał zegara przed wejściem do Run', () => {
  const { s, panel, krok } = proba();
  panel('trening');
  panel('pauza');
  assert.equal(reguly.dozwolone('zegar', { typ: 'tik', sesja: s.stan().sesja }, s.stan()), false);
  krok();
  assert.equal(s.diagnostyka().at(-1).kod, 'odmowa');
  assert.equal(s.stan().ms, 0);
});

test('kontrola wypowiedzi przed kolejką Voice i po pobraniu z bufora', async () => {
  // Atrapa odmawia kolejno na wejściu, przy przygotowaniu oraz przy wykonaniu.
  // W każdej próbie odmowa ma zatrzymać przepływ natychmiast.
  const fs = require('node:fs');
  const vm = require('node:vm');
  const kod = fs.readFileSync(require.resolve('../czeslaw-next/core/rdzen.mjs'), 'utf8');
  const { glos } = await import('../czeslaw-next/voice/glos.mjs');
  for (const odmowa of [1, 2, 3]) {
    const efekty = [];
    let licznik = 0;
    const ctx = {
      ...reguly, glos, Uint8Array,
      wypowiedz(k, s) {
        licznik++;
        return licznik === odmowa ? null : reguly.wypowiedz(k, s);
      },
    };
    vm.runInNewContext(kod.replace(/^import .*$/gm, '').replace('export function rdzen', 'function rdzen'), ctx);
    const sesja = ctx.rdzen((e) => efekty.push(e));
    sesja.panel({ typ: 'rozmowa' });
    assert.equal(licznik, odmowa);
    assert.deepEqual(efekty, []);
    assert.equal(sesja.stan().glos.aktywna, null);
    if (odmowa === 1) assert.equal(sesja.stan().glos.wpisy, 0);
  }
});

test('panel z prawdziwymi modułami Alive, Run i Voice na wirtualnym zegarze', async () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const czytaj = (plik) => fs.readFileSync(require.resolve('../czeslaw-next/' + plik), 'utf8');
  const html = czytaj('core/index.html');
  assert.equal(html.match(/<section id="scena"[\s\S]*?<\/section>/)[0],
    czytaj('alive/index.html').match(/<section id="scena"[\s\S]*?<\/section>/)[0]);
  const pola = new Map();
  function element(id) {
    if (!pola.has(id)) pola.set(id, {
      dataset: {}, addEventListener(k, fn) { this[k] = fn; },
      querySelector: element, replaceChildren(...lista) { this.lista = lista; },
    });
    return pola.get(id);
  }
  const przyciski = [...html.matchAll(/data-typ="([a-z]+)"(?: data-rytm="([^"]+)")?/g)].map(([, typ, rytm]) =>
    Object.assign(element(rytm ?? typ), { dataset: { typ, rytm } }));
  const tik = new Set();
  const tekst = new Set();
  const ctx = {
    URLSearchParams, location: { search: '?diag=1' },
    window: Object.assign(element('okno'), {
      setTimeout(fn) { tekst.add(fn); return fn; }, clearTimeout(fn) { tekst.delete(fn); },
    }),
    setInterval(fn) { tik.add(fn); return fn; }, clearInterval(fn) { tik.delete(fn); },
    rdzen, odtwarzacz, dozwolone: reguly.dozwolone, czas: (await import('../czeslaw-next/run/symulator.mjs')).czas,
  };
  vm.runInNewContext(czytaj('alive/alive.js'), ctx);
  ctx.document = Object.assign(element('dokument'), {
    getElementById: element, querySelectorAll: () => przyciski, createElement: () => ({}),
  });
  vm.runInNewContext(czytaj('core/panel.mjs').replace(/^import .*$/gm, ''), ctx);
  element('rozmowa').click();
  assert.equal(element('scena').dataset.stan, 'mowi');
  assert.equal(element('napis').textContent, reguly.katalog.witaj.tekst);
  element('trening').click();
  assert.equal(tekst.size, 1);
  assert.equal(tik.size, 1);
  const pierwszy = [...tik][0];
  pierwszy();
  assert.equal(element('czas').textContent, '0:05');
  element('pauza').click();
  assert.equal(tik.size, 0);
  element('wznow').click();
  pierwszy();
  assert.equal(element('czas').textContent, '0:05');
  element('proba').click();
  assert.match(element('log').lista[0].textContent, /Safety.*odmowa/);
  ctx.document.hidden = true;
  ctx.document.visibilitychange();
  assert.equal(tik.size + tekst.size, 0);
  assert.equal(element('napis').textContent, '');
  assert.equal(element('scena').dataset.stan, 'gotowy');
});
