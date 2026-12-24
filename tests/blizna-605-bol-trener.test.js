/* BLIZNA 605 (14.12.2026): zgłoszenie bólu od razu powiadamia trenera (trigger na injuries → notifications → push),
   panel trenera pokazuje je w ciągu minuty, a brief i raport trenera czytają injuries. Sama logika, bez modelu:
   ból trafia do briefu i podnosi priorytet raportu kodem, niezależnie od tego, co napisze model. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8');
const MIG = czytaj('supabase/migrations/20261273_bol_powiadomienie_trenera.sql');
const WYC = czytaj('supabase/migrations/20261273_WYCOFANIE_bol_powiadomienie_trenera.sql');
const PUSH = czytaj('supabase/functions/send-push/index.ts');
const BRIEF = czytaj('supabase/functions/generate-coach-brief/index.ts');
const RAPORT = czytaj('supabase/functions/generate-athlete-report/index.ts');
const TRENER = czytaj('trener.html');
const SB = czytaj('sb.js');
const ZNAK_ADRESU = String.fromCharCode(64);

let m;
test.before(async () => {
  m = await import(pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/bol-trener.mjs')).href);
});

const MIEJSCA = ['stopa', 'achilles', 'lydka', 'kolano', 'udo', 'inne'];

test('(1) treść powiadomienia: imię, miejsce, poziom, bez diagnozy', () => {
  assert.equal(m.trescPowiadomieniaBolu({ imie: 'Ania', poziom: 2, miejsce: 'kolano' }), 'Ania zgłosił ból: kolano, boli mocno');
  assert.equal(m.trescPowiadomieniaBolu({ imie: 'Ania', poziom: 3, miejsce: 'achilles' }), 'Ania zgłosił ból: ścięgno Achillesa, nie może biegać');
  assert.equal(m.trescPowiadomieniaBolu({ imie: '', poziom: 1, miejsce: 'inne' }), 'Zawodnik zgłosił ból: inne miejsce, boli lekko');
  assert.equal(m.trescPowiadomieniaBolu({ imie: 'X', poziom: 1, miejsce: 'xyz' }), 'X zgłosił ból: miejsce nieokreślone, boli lekko');
});

test('(2) migracja ma te same etykiety miejsc i poziomów co moduł', () => {
  for (const mj of MIEJSCA) {
    const txt = m.trescPowiadomieniaBolu({ imie: 'A', poziom: 1, miejsce: mj });
    const etykieta = /zgłosił ból: (.*), boli lekko/.exec(txt)[1];
    assert.ok(MIG.includes("when '" + mj + "' then '" + etykieta + "'"), 'SQL zna ' + mj + ' → ' + etykieta);
  }
  for (const p of [1, 2, 3]) {
    const opis = m.opisPoziomu(p);
    assert.ok(MIG.includes('when ' + p + " then '" + opis + "'"), 'SQL zna poziom ' + p);
  }
});

test('(3) moduł zgadza się z sb.js (miejsca i dopełniacze)', () => {
  const blok = /MIEJSCA: \[([\s\S]*?)\n    \],/.exec(SB)[1];
  const w = [...blok.matchAll(/v: '(\w+)',\s+etykieta: '([^']+)',\s+dopelniacz: (null|'[^']+')/g)];
  assert.equal(w.length, 6);
  for (const [, v, , dop] of w) {
    const oczekiwane = dop === 'null' ? 'ból' : 'ból ' + dop.slice(1, -1);
    assert.equal(m.bolCzego(v), oczekiwane, v);
  }
});

test('(4) migracja: trigger AFTER INSERT na injuries, definer, połknięty wyjątek, bez granta', () => {
  assert.match(MIG, /create trigger injuries_powiadom_trenera\s+after insert on public\.injuries\s+for each row/);
  assert.match(MIG, /security definer/);
  assert.match(MIG, /exception when others then\s+return new;/);
  assert.match(MIG, /revoke all on function public\.bol_powiadom_trenera\(\) from public, anon, authenticated;/);
  assert.ok(!/\bgrant\b/i.test(MIG.replace(/--.*$/gm, '')), 'bez grantów');
  assert.match(MIG, /type = 'bol_zgloszony'/);
  assert.match(MIG, /interval '1 hour'/);
});

test('(5) migracja nie kopiuje notatki zawodnika ani niczego poza imieniem, miejscem i poziomem', () => {
  const kod = MIG.replace(/--.*$/gm, '');
  assert.ok(!/new\.notatka/.test(kod));
  assert.ok(!MIG.includes(ZNAK_ADRESU) && !WYC.includes(ZNAK_ADRESU));
  assert.match(kod, /split_part\(btrim\(coalesce\(a\.full_name/);
});

test('(6) wycofanie usuwa trigger i funkcję i nic więcej', () => {
  const kod = WYC.replace(/--.*$/gm, '');
  assert.match(kod, /drop trigger if exists injuries_powiadom_trenera on public\.injuries;/);
  assert.match(kod, /drop function if exists public\.bol_powiadom_trenera\(\);/);
  assert.ok(!/delete from|drop table|truncate/i.test(kod));
});

test('(7) send-push zna typ bol_zgloszony: własny tytuł, panel trenera, bez ciszy nocnej', () => {
  assert.match(PUSH, /bol_zgloszony: \{ title: "Zawodnik zgłosił ból", url: "\/trener\.html" \}/);
  assert.match(PUSH, /if \(type === "bol_zgloszony"\) \{ requireInteraction = true;/);
  assert.ok(!/bol_zgloszony[^\n]*wCiszyNocnej|wCiszyNocnej[^\n]*bol_zgloszony/.test(PUSH));
});

test('(8) wybór najgorszego zgłoszenia: wyższy poziom, potem nowsze, bez zamkniętych', () => {
  const w = [
    { poziom: 1, miejsce: 'udo', created_at: '2026-12-10' },
    { poziom: 3, miejsce: 'kolano', created_at: '2026-12-01' },
    { poziom: 3, miejsce: 'stopa', created_at: '2026-12-05' },
    { poziom: 3, miejsce: 'lydka', created_at: '2026-12-11', resolved_at: '2026-12-12' },
  ];
  assert.equal(m.najgorszeZgloszenie(w).miejsce, 'stopa');
  assert.equal(m.najgorszeZgloszenie([]), null);
  assert.equal(m.najgorszeZgloszenie([{ poziom: 2, resolved_at: 'x' }]), null);
  assert.equal(m.najgorszeZgloszenie(null), null);
});

const ZAW = (id, bol) => ({ id, name: 'Jan ' + id, bol_aktywny: bol });
const BOL2 = { poziom: 2, poziom_opis: 'boli mocno', miejsce: 'kolano', od: '2026-12-13' };
const BOL1 = { poziom: 1, poziom_opis: 'boli lekko', miejsce: 'udo', od: '2026-12-13' };

test('(9) brief: ból poziomu 2 i 3 trafia do pilnych, poziomu 1 do uwagi, nawet gdy model go pominął', () => {
  const b = m.dopiszBolDoBriefu({ urgent: [], warning: [], ok_chips: ['Jan a', 'Jan b', 'Jan c'] },
    [ZAW('a', BOL2), ZAW('b', BOL1), ZAW('c', null)]);
  assert.deepEqual(b.urgent.map((x) => x.athlete_id), ['a']);
  assert.deepEqual(b.warning.map((x) => x.athlete_id), ['b']);
  assert.match(b.urgent[0].desc, /zgłosił ból: kolano, boli mocno/);
  assert.ok(b.urgent[0].suggested_msg.length > 10);
  assert.deepEqual(b.ok_chips, ['Jan c']);
});

test('(10) brief: bez duplikatów; ostrzeżenie o bólu poziomu 2 awansuje do pilnych', () => {
  const b = m.dopiszBolDoBriefu({ urgent: [{ athlete_id: 'a', name: 'Jan a' }], warning: [{ athlete_id: 'b', name: 'Jan b', desc: 'x' }] },
    [ZAW('a', BOL2), ZAW('b', BOL2)]);
  assert.equal(b.urgent.filter((x) => x.athlete_id === 'a').length, 1);
  assert.deepEqual(b.urgent.map((x) => x.athlete_id).sort(), ['a', 'b']);
  assert.equal(b.warning.length, 0);
  assert.equal(b.urgent.find((x) => x.athlete_id === 'b').desc, 'x');
});

test('(11) brief: bez bólu brief się nie zmienia, zły brief przechodzi bez wyjątku', () => {
  const wej = { urgent: [{ athlete_id: 'a' }], warning: [], ok_chips: ['Jan c'] };
  assert.deepEqual(m.dopiszBolDoBriefu(wej, [ZAW('c', null)]), wej);
  assert.equal(m.dopiszBolDoBriefu(null, []), null);
  assert.deepEqual(m.dopiszBolDoBriefu({}, undefined).urgent, []);
});

test('(12) priorytet raportu: poziom 3 = czerwony, 2 = co najmniej żółty, model nie obniży', () => {
  assert.equal(m.priorytetRaportuZBolu('green', { poziom: 3 }), 'red');
  assert.equal(m.priorytetRaportuZBolu('green', { poziom: 2 }), 'yellow');
  assert.equal(m.priorytetRaportuZBolu('red', { poziom: 2 }), 'red');
  assert.equal(m.priorytetRaportuZBolu('green', { poziom: 1 }), 'green');
  assert.equal(m.priorytetRaportuZBolu('yellow', null), 'yellow');
  assert.equal(m.priorytetRaportuZBolu('cokolwiek', null), 'green');
});

test('(13) sekcja promptu raportu: bez diagnozy, pusta bez zgłoszenia', () => {
  assert.equal(m.sekcjaBoluDlaPromptu(null), '');
  const s = m.sekcjaBoluDlaPromptu({ poziom: 3, miejsce: 'achilles', created_at: '2026-12-13T10:00:00Z' });
  assert.match(s, /ścięgno Achillesa, nie może biegać/);
  assert.match(s, /NIE diagnozuj/);
  assert.ok(!/\bAI\b/.test(s));
});

test('(14) brief EF: import, zapytanie o injuries, pole bol_aktywny, dopisanie po walidacji nazw', () => {
  assert.match(BRIEF, /import \{ najgorszeZgloszenie, bolPoLudzku, dopiszBolDoBriefu \} from "\.\.\/_shared\/bol-trener\.mjs";/);
  assert.match(BRIEF, /\.from\("injuries"\)\.select\("athlete_id, poziom, miejsce, created_at, resolved_at"\)\.in\("athlete_id", athleteIds\)\.is\("resolved_at", null\)/);
  assert.match(BRIEF, /bol_aktywny: bolPoLudzku\(najgorszeZgloszenie\(/);
  const i = BRIEF.indexOf('brief = validateBriefNames(');
  const j = BRIEF.indexOf('brief = dopiszBolDoBriefu(brief, context.athletes);');
  assert.ok(i > 0 && j > i, 'dopisanie po validateBriefNames');
  assert.ok(BRIEF.indexOf('await saveBrief(admin', j) > j, 'przed zapisem briefu');
});

test('(15) raport EF: injuries tylko dla tego zawodnika, sekcja w prompcie, priorytet po odczycie z modelu', () => {
  assert.match(RAPORT, /from\("injuries"\)\.select\("poziom, miejsce, created_at, resolved_at"\)\.eq\("athlete_id", athlete_id\)\.is\("resolved_at", null\)/);
  assert.match(RAPORT, /\+ sekcjaBoluDlaPromptu\(zgoda \? bolAktywny : null\)/);
  const a = RAPORT.indexOf('PRIORYTET:\\s*(zielony');
  const b = RAPORT.indexOf('priority = priorytetRaportuZBolu(priority, bolAktywny);');
  assert.ok(a > 0 && b > a, 'po odczycie priorytetu z modelu');
  assert.ok(b < RAPORT.indexOf('.from("ai_reports")', b), 'przed zapisem raportu');
});

test('(16) panel trenera: sprawdzenie co minutę razem z wiadomościami, toast i odświeżenie listy', () => {
  assert.match(TRENER, /window\._bolZnane = new Set\(Object\.keys\(_bolByAth\)\)/);
  assert.match(TRENER, /_prevCoachMsgCount = ile;\s+await sprawdzNowyBol\(athleteIds\);/);
  assert.match(TRENER, /async function sprawdzNowyBol\(athleteIds\)/);
  assert.match(TRENER, /\.from\('injuries'\)\.select\('athlete_id'\)\.is\('resolved_at', null\)\.in\('athlete_id', athleteIds\)/);
  assert.match(TRENER, /zgłosił ból' \+ \(nowe\.length > 1/);
  assert.match(TRENER, /if \(typeof loadAthletes === 'function'\) await loadAthletes\(\);/);
});

test('(17) żaden nowy tekst dla użytkownika nie zawiera "AI"', () => {
  const teksty = [MIG.replace(/--.*$/gm, ''), m.trescPowiadomieniaBolu({ imie: 'A', poziom: 1, miejsce: 'inne' }),
    /bol_zgloszony: \{[^}]*\}/.exec(PUSH)[0], /showToast\(\(a && a\.full_name[^\n]*/.exec(TRENER)[0]];
  for (const t of teksty) assert.ok(!/\bAI\b/.test(t), t.slice(0, 60));
});

test('(18) brief: ból poziomu 1 u kogoś, kto już jest w briefie, nie dubluje wpisu', () => {
  const b = m.dopiszBolDoBriefu({ urgent: [{ athlete_id: 'a' }], warning: [{ athlete_id: 'b' }] }, [ZAW('a', BOL1), ZAW('b', BOL1)]);
  assert.equal(b.urgent.length, 1);
  assert.equal(b.warning.length, 1);
});
