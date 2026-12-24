#!/usr/bin/env node
/* BRAMKA AI (blizna 645): każde miejsce, które rozmawia z zewnętrznym modelem, stoi na liście DRZWI. Nowe wywołanie spoza listy = czerwono.
 *
 * CO PILNUJE:
 *   1. adres albo biblioteka dostawcy AI tylko w plikach z listy (funkcje Edge, js/, strony, workflowy, narzędzia),
 *   2. funkcje, które widzą dane zawodników (droga „brama”), wysyłają wyłącznie przez _shared/ai-brama.mjs i mają u siebie sprawdzenie zgody albo zakresu,
 *   3. listy wersji zgód w _shared/ai-zgody.mjs rosną tylko świadomie: zatwierdzone wersje wpisuje się też tutaj, razem z datą decyzji.
 * CZEGO NIE PILNUJE: treści (robią to brama i testy blizna-645, 646) oraz plików .js w katalogu głównym, których ta bramka nie czyta. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const KORZEN = path.join(__dirname, '..');
const DOSTAWCY = /api\.anthropic\.com|generativelanguage\.googleapis\.com|api\.elevenlabs\.io|api\.openai\.com|api\.mistral\.ai|api\.groq\.com|openrouter\.ai|@anthropic-ai\/sdk|@google\/genai|@google\/generative-ai|npm:openai/;

/* droga: „brama” = przez _shared/ai-brama.mjs; „wprost” = własne wywołanie, bo nie idą dane zawodnika z bazy (powód obok); „narzedzie” = poza produkcją. */
const DRZWI = {
  'supabase/functions/_shared/ai-brama.mjs': ['wprost', 'sama brama'],
  'supabase/functions/generate-athlete-report/index.ts': ['brama', 'raport o zawodniku'],
  'supabase/functions/generate-coach-brief/index.ts': ['brama', 'brief dnia o wszystkich zawodnikach trenera'],
  'supabase/functions/generate-training-plan/index.ts': ['brama', 'plan treningowy'],
  'supabase/functions/ocr-training-screen/index.ts': ['brama', 'zrzut treningu od zawodnika'],
  'supabase/functions/food-recognize/index.ts': ['brama', 'zdjęcie albo opis posiłku'],
  'supabase/functions/generate-recipe/index.ts': ['brama', 'przepis: wielkość posiłku i nastawienie albo wpisane składniki'],
  'supabase/functions/food-micronutrients/index.ts': ['wprost', 'nazwa i makroskładniki produktu, bez osoby'],
  'supabase/functions/food-search-usda/index.ts': ['wprost', 'tłumaczenie nazwy produktu, bez osoby'],
  'supabase/functions/wpis-zdjecie/moderacja.mjs': ['wprost', 'sprawdzenie zdjęcia, które osoba chce opublikować; bez treści wpisu i konta'],
  'supabase/functions/czeslaw/index.ts': ['wprost', 'pytanie wypowiedziane albo wpisane przez trenera lub testera; bez danych z bazy'],
  'supabase/functions/czeslaw-analiza/index.ts': ['wprost', 'skrót treningów bez imienia i dat; własna zgoda analizy (maZgodeNaAnalize)'],
  'supabase/functions/czeslaw-glos/index.ts': ['wprost', 'zdanie do przeczytania na głos (ElevenLabs)'],
  'supabase/functions/okienko/model.mjs': ['wprost', 'pytanie i wyniki narzędzi bez osób i opisów (dlaModelu); pytania o zdrowie zatrzymuje router'],
  'supabase/functions/okienko/siec.mjs': ['wprost', 'sama treść pytania; nazwiska i zdrowie zatrzymuje kod przed wywołaniem'],
  'supabase/functions/okienko-v2/gemini.mjs': ['wprost', 'pytanie, poprzednie pytania i fakty z rozmowy; pytania o zdrowie zatrzymuje router'],
  'supabase/functions/_shared/okladka-gemini.mjs': ['wprost', 'opis imprezy albo przepisu do obrazka, bez osoby'],
  'tools/_claude.mjs': ['narzedzie', 'ławka i sędzia nocny: pytania i odpowiedzi z Okienka po anonimizacji'],
  'tools/kadry/generuj-kadry.mjs': ['narzedzie', 'obrazki do aplikacji z opisów, uruchamiane ręcznie'],
  'tools/kalendarz/generuj-okladki.mjs': ['narzedzie', 'okładki imprez z opisów, uruchamiane ręcznie'],
  'tools/kalendarz/generuj-zaslepki.mjs': ['narzedzie', 'zaślepki okładek z opisów, uruchamiane ręcznie'],
};
/* Funkcja z drogą „brama” musi mieć u siebie jedno z tych sprawdzeń. Przepis go nie ma, bo nigdy nie wysyła danych o zdrowiu. */
const SPRAWDZENIE = /\b(maZgodeAI|kontaZeZgodaAI)\(/;
const BEZ_SPRAWDZENIA = ['supabase/functions/generate-recipe/index.ts'];
/* Zatwierdzone wersje tekstów zgód: { trener: ['wersja'], zdjecia: ['wersja'] }. Dziś żadnej. */
const ZATWIERDZONE = { trener: [], zdjecia: [] };

const kodBezKomentarzy = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:"'`])\/\/.*$/gm, '$1');
function pliki() {
  const wynik = [], idz = (d) => { for (const e of fs.readdirSync(path.join(KORZEN, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'node_modules') idz(p); } else if (/\.(ts|mjs|js|cjs|yml|yaml)$/.test(e.name)) wynik.push(p); } };
  for (const d of ['supabase/functions', 'js', '.github', 'tools']) idz(d);
  for (const e of fs.readdirSync(KORZEN)) if (/\.html$/.test(e)) wynik.push(e);
  return wynik.filter((p) => p !== 'tools/bramka-ai.js');
}

/** czytaj(plik) → treść; zwraca listę błędów po polsku. */
function sprawdz(czytaj, lista = pliki()) {
  const bledy = [], widziane = new Set();
  for (const p of lista) {
    const kod = kodBezKomentarzy(czytaj(p)), wpis = DRZWI[p];
    const wprost = DOSTAWCY.test(kod), przezBrame = /from ["'][./]*_shared\/ai-brama\.mjs["']/.test(kod) && /\bwyslij\(/.test(kod);
    if (wprost || przezBrame) widziane.add(p);
    if ((wprost || przezBrame) && !wpis) { bledy.push(`${p}: rozmowa z zewnętrznym AI spoza listy DRZWI (tools/bramka-ai.js). Dopisz ją z opisem danych albo usuń.`); continue; }
    if (wpis && wpis[0] === 'brama') {
      if (wprost) bledy.push(`${p}: wywołanie dostawcy AI obok bramy. Wysyłaj przez wyslij() z _shared/ai-brama.mjs.`);
      if (!przezBrame) bledy.push(`${p}: na liście jako „brama”, a nie używa wyslij() z _shared/ai-brama.mjs.`);
      if (!BEZ_SPRAWDZENIA.includes(p) && !SPRAWDZENIE.test(kod)) bledy.push(`${p}: brak sprawdzenia zgody (maZgodeAI albo kontaZeZgodaAI).`);
    }
  }
  for (const p of Object.keys(DRZWI)) if (!widziane.has(p)) bledy.push(`${p}: stoi na liście DRZWI, a nie rozmawia z AI. Usuń wpis.`);
  const zgody = kodBezKomentarzy(czytaj('supabase/functions/_shared/ai-zgody.mjs'));
  for (const [rodzaj, ok] of Object.entries(ZATWIERDZONE)) {
    const m = new RegExp(rodzaj + ':[^\\n]*wersje: Object\\.freeze\\(\\[([^\\]]*)\\]\\)').exec(zgody);
    if (!m) { bledy.push(`ai-zgody.mjs: nie znalazłem listy wersji „${rodzaj}”.`); continue; }
    const jest = [...m[1].matchAll(/["']([^"']+)["']/g)].map((x) => x[1]);
    if (JSON.stringify(jest) !== JSON.stringify(ok)) bledy.push(`ai-zgody.mjs: wersje „${rodzaj}” [${jest}] inne niż zatwierdzone [${ok}]. Nowa wersja wchodzi po decyzji prawnika i Filipa, w obu miejscach naraz.`);
  }
  return bledy;
}

function samokontrola() {
  const prawda = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8'), lista = pliki();
  const podmien = (plik, f) => (p) => (p === plik ? f(prawda(p)) : prawda(p));
  const RAPORT = 'supabase/functions/generate-athlete-report/index.ts', ZGODY = 'supabase/functions/_shared/ai-zgody.mjs', PUSH = 'supabase/functions/send-push/index.ts';
  const proby = [
    ['nowe wywołanie w funkcji spoza listy', podmien(PUSH, (s) => s + '\nawait fetch("https://api.anthropic.com/v1/messages");')],
    ['inny dostawca na stronie', podmien('trener.html', (s) => s + '<script>fetch("https://api.openai.com/v1/x")</script>')],
    ['raport obok bramy', podmien(RAPORT, (s) => s + '\nawait fetch("https://api.anthropic.com/v1/messages");')],
    ['raport bez sprawdzenia zgody', podmien(RAPORT, (s) => s.replace(/maZgodeAI\(/g, 'zawszeTak('))],
    ['wersja zgody dopisana bez decyzji', podmien(ZGODY, (s) => s.replace('nr: 6, wersje: Object.freeze([])', 'nr: 6, wersje: Object.freeze(["x-1"])'))],
  ];
  const slepe = proby.filter(([, czytaj]) => !sprawdz(czytaj, lista).length).map(([n]) => n);
  if (sprawdz(prawda, lista).length) slepe.push('prawdziwe pliki nie przechodzą, więc próby nic nie mówią');
  return { ile: proby.length, slepe };
}

module.exports = { sprawdz, samokontrola, DRZWI, pliki };
if (require.main === module) {
  if (process.argv.includes('--samokontrola')) {
    const { ile, slepe } = samokontrola();
    if (slepe.length) { console.error('BRAMKA AI ślepa na: ' + slepe.join('; ')); process.exit(1); }
    console.log(`Samokontrola bramki AI: ${ile} celowych naruszeń, każde złapane.`);
  } else {
    const bledy = sprawdz((p) => fs.readFileSync(path.join(KORZEN, p), 'utf8'));
    if (bledy.length) { console.error('BRAMKA AI:\n- ' + bledy.join('\n- ')); process.exit(1); }
    console.log(`Bramka AI: ${Object.keys(DRZWI).length} miejsc na liście, żadnego poza nią.`);
  }
}
