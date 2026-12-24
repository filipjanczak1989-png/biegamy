#!/usr/bin/env node
/* Co naprawdę wychodzi do zewnętrznego modelu AI: prawdziwy kod funkcji na zmyślonych osobach, bez sieci i bez Supabase. Wypisuje nazwy pól, które funkcja próbowała wysłać.
 *   node tools/ai-co-wychodzi.js                    dziś w tym katalogu: nikt nie ma zgody
 *   node tools/ai-co-wychodzi.js --zgoda            te same funkcje, gdy osoba 1 ma obie zgody (próbna wersja tekstu)
 *   node tools/ai-co-wychodzi.js --drzewo <katalog> ten sam pomiar na innym katalogu z kodem, np. na main
 * K1 = osoba, której dotyczy żądanie, K2 = drugi zawodnik tego trenera, K3 = zawodnik innego trenera, KANDYDAT = osoba z nieprzyjętą ankietą. */
'use strict';
const path = require('node:path');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
if (arg('--drzewo')) process.env.BM_DRZEWO = path.resolve(arg('--drzewo'));
const { wywolaj, WERSJA } = require('../tests/_ai-funkcje.js');
const { JA, JA_KONTO, chwila, dzien, TOKENY, ZGODY, baza } = require('../tests/_ai-dane.js');

const ZGODA = process.argv.includes('--zgoda'), tryb = ZGODA ? 'zgoda' : 'main';
const tabele = () => baza((t) => { t.injuries.push({ athlete_id: JA, poziom: 2, miejsce: 'kolano', notatka: 'K1_BOL_NOTATKA', created_at: chwila(2), resolved_at: null });
  if (ZGODA) t.zgody = [...ZGODY(JA_KONTO), { konto: JA_KONTO, nr: 7, wersja: WERSJA, wycofana: null }]; });
const obraz = async (a) => (/ZRZUT/.test(a) ? new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { 'content-type': 'image/png' } })
  : a.includes('get-weather') ? new Response(JSON.stringify({ ok: true, city: 'K1_MIASTO', days: [{ date: dzien(-1), temp_min: 1, temp_max: 5, label: 'chmury', precip_mm: 0, precip_pct: 0, wind_kmh: 5 }] }), { status: 200 }) : null);
const PLAN = { summary: 'x', rationale: 'x', warnings: '', workouts: Array.from({ length: 7 }, (_, i) => ({ date: dzien(-1 - i), week_number: 1, workout_type: 'Spokojny', title: 'x', description: 'x', target_distance_km: 8 })) };
const PROBY = [
  ['raport (trener)', 'generate-athlete-report', 'trener', { athlete_id: JA, period_days: 7, coach_note: 'K1_DOPISEK_TRENERA' }, 'Raport. PRIORYTET: zielony'],
  ['raport (woła zawodnik)', 'generate-athlete-report', 'zawodnik', { athlete_id: JA, period_days: 7 }, 'Raport. PRIORYTET: zielony'],
  ['brief dnia', 'generate-coach-brief', 'trener', { auto: true }, { greeting: 'x', urgent: [], warning: [], ok_chips: [], actions: [] }],
  ['plan', 'generate-training-plan', 'trener', { athlete_id: JA, plan_type: 'weekly', start_date: dzien(-1), coach_note: 'K1_DOPISEK_TRENERA' }, PLAN],
  ['zrzut treningu', 'ocr-training-screen', 'zawodnik', { images: [{ image_base64: 'AAAA', media_type: 'image/png' }] }, { ok: true, distance_km: 8 }],
  ['zdjęcie posiłku', 'food-recognize', 'zawodnik', { mode: 'vision', image_base64: 'AAAA' }, { items: [{ name: 'x' }] }],
  ['przepis', 'generate-recipe', 'zawodnik', { context: { remaining_kcal: 637, remaining_protein_g: 43, goal: 'surplus', bias_tag: 'zbalansowane', upcoming_training: { type: 'K1_NADCHODZACY_TRENING', distance_km: 21 } } }, { ok: false, reason: 'x' }],
];
(async () => {
  for (const [nazwa, funkcja, token, body, ai] of PROBY) {
    const r = await wywolaj(funkcja, { tryb, tabele: tabele(), tokeny: TOKENY, token, body, ai, inne: obraz }), t = r.wyslane.map((w) => w.tekst).join(' ');
    const jest = [...new Set(t.match(/K\d_[A-Z_]+|KANDYDAT_[A-Z]+/g) || [])].sort();
    const wprost = [[/Kwiatkowsk/, 'nazwisko K1'], [/Zieli[nń]sk/, 'nazwisko K2'], [/Obca Osoba/, 'nazwisko K3'], [/Trenersk/, 'nazwisko trenera'], [/[0-9a-f]{8}-0000-4000-8000/, 'identyfikatory kont'], [/\b191\b/, 'tętno K1'], [/\b192\b/, 'tętno K2'],
      [/\b87\b/, 'HRV'], [/\b4\.4\b|sen <6h/, 'sen'], [/"type":"image"/, 'obraz'], [/ZGŁOSIŁ BÓL|AKTYWNE ZGŁOSZENIE BÓLU|bol_aktywny\\": \{/, 'zgłoszony ból'], [/637 kcal/, 'kalorie do końca dnia'], [/43 g białka/, 'brakujące białko'], [/Cel diety: surplus/, 'cel diety']].filter(([w]) => w.test(t)).map(([, n]) => n);
    console.log(`${nazwa}: odpowiedź ${r.status}, żądań do AI ${r.wyslane.length}${r.wyslane.length ? '\n   wprost: ' + (wprost.join(', ') || 'nic') + '\n   pola: ' + (jest.join(', ') || 'żadne') : ''}`);
  }
})();
