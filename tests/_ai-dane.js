/* Trzy zmyślone osoby do prób z funkcjami AI (blizna-646, tools/ai-co-wychodzi.js). Każde pole o zdrowiu, tekst człowieka i cudza informacja ma własnego „kanarka” K<osoba>_<POLE>. */
'use strict';
const { WERSJA } = require('./_ai-funkcje.js');

const u = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const TRENER = u(900), JA = u(1), JA_KONTO = u(101), DRUGI = u(2), DRUGI_KONTO = u(102), OBCY = u(3);
const chwila = (dni) => new Date(Date.now() - dni * 864e5).toISOString(), dzien = (dni) => chwila(dni).slice(0, 10);
const TOKENY = { trener: TRENER, zawodnik: JA_KONTO, obcy: u(777) };
const ZGODY = (...konta) => konta.map((konto) => ({ konto, nr: 6, wersja: WERSJA, wycofana: null }));

/** Dane jednej osoby: K<n>_… to kanarki. */
function osoba(n, imie, t) {
  const id = u(n), k = (x) => 'K' + n + '_' + x, z = (x) => k(x) + ', ' + imie.split(' ')[0];   // z: tekst człowieka, w którym pada imię tej osoby
  t.athletes.push({ id, user_id: u(100 + n), coach_id: n === 3 ? u(901) : TRENER, active: true, full_name: imie, goal: z('CEL'), target_date: null, city: k('MIASTO'), created_at: chwila(300), date_of_birth: '1984-02-03', pb_10k: '50:00',
    klaudiusz_brief: z('BRIEF'), race_goals: [{ race_name: k('BIEG'), name: k('BIEG'), city: k('MIASTO'), notes: k('CEL_NOTATKA'), date: dzien(-20), distance: '10', race_type: '10k', target_time: '49:00' }] });
  t.trainings.push({ id: 'p' + n, athlete_id: id, date: dzien(2), type: 'Tempo', distance_km: 8, pace: '5:00', notes: z('PLAN'), description: z('PLAN_OPIS'), status: 'done' });
  t.training_logs.push(...[1, 2, 3, 4].map((d) => ({ id: 'l' + n + d, athlete_id: id, logged_at: chwila(d + 0.1), training_type: 'Spokojny', distance_km: 8, duration: '48:00', pace: '6:00', heart_rate: 190 + n, feel: 'bad', comment: z('KOMENTARZ'),
    coach_comment: z('KOMENTARZ_TRENERA'), attachment_url: 'https://atrapa.invalid/' + k('ZRZUT') + '.png', source: 'intervals' })));
  t.wellness.push(...[1, 2, 3, 4].map((d) => ({ athlete_id: id, date: dzien(d), resting_hr: 38, hrv: 87, sleep_secs: 15840, readiness: 71 })));
  t.coach_athlete_notes.push({ id: 'n' + n, coach_id: TRENER, athlete_id: id, tag: 'kontuzja', note: z('NOTATKA'), is_resolved: false, created_at: chwila(3) }, { id: 'm' + n, coach_id: TRENER, athlete_id: id, tag: 'start', note: k('NOTATKA_STARTU'), event_date: dzien(-4), is_resolved: false, created_at: chwila(3) });
  t.messages.push({ athlete_id: id, sender: 'athlete', body: k('CZAT') + ' Zosia pyta', sent_at: chwila(3), read: false });
  t.ai_reports.push({ id: 'r' + n, athlete_id: id, visible_to_athlete: true, generated_at: chwila(9), report_type: 'weekly', summary: z('SKROT'), athlete_feedback: z('OPINIA'), athlete_feedback_at: chwila(8), content_markdown: z('RAPORT'), content_markdown_edited: z('RAPORT_EDYTOWANY'), edited_at: chwila(8) });
  t.athlete_intake_forms.push({ id: 'i' + n, created_athlete_id: id, status: 'accepted', medications: z('LEKI'), chronic_conditions: z('CHOROBA'), current_injuries: z('URAZ'), motivation: z('MOTYWACJA') });
  t.log_comments.push({ log_id: 'l' + n + '1', athlete_id: id, body: z('POD_TRENINGIEM'), created_at: chwila(1) });
  t.intervals_activities.push({ athlete_id: id, start_date_local: chwila(2), type: 'Run', raw_data: { hr_zones: { time_s: [1, 2], labels: [k('STREFA'), 'Z2'] } } });
  t.training_plans.push({ id: 'tp' + n, athlete_id: id, plan_type: 'micro', status: 'approved', approved_at: chwila(30), start_date: dzien(30), end_date: dzien(-3), ai_summary: k('STARY_PLAN'), created_at: chwila(30) });
  t.training_plan_workouts.push(...Array.from({ length: 6 }, () => ({ plan_id: 'tp' + n, edited_by_coach: true, date: dzien(3), workout_type: 'Tempo', title: z('TYTUL'), description: z('OPIS'), target_pace: '5:00', week_number: 1 })));
  t.races.push({ id: 'b' + n, athlete_id: id, date: dzien(40), name: k('START'), distance_km: 10, time: '50:00', place: 17 });
}
function baza(zmien = () => {}) {
  const t = Object.fromEntries(['athletes', 'trainings', 'training_logs', 'wellness', 'coach_athlete_notes', 'messages', 'ai_reports', 'athlete_intake_forms', 'log_comments', 'intervals_activities', 'training_plans', 'training_plan_workouts', 'races',
    'injuries', 'zgody', 'race_signups', 'daily_briefs', 'ai_usage_log', 'ai_cache', 'recipes', 'nutrition_profiles', 'plan_zmiany'].map((n) => [n, []]));
  t.coaches = [{ id: TRENER, full_name: 'Filip Trenerski', created_at: '2026-01-01' }];
  osoba(1, 'Zofia Kwiatkowska', t); osoba(2, 'Gerwazy Zieliński', t); osoba(3, 'Obca Osoba', t);
  t.athlete_intake_forms.push({ id: 'k', status: 'submitted', full_name: 'KANDYDAT_NAZWISKO', current_injuries: 'KANDYDAT_URAZ', main_goal: 'KANDYDAT_CEL', submitted_at: chwila(1) });
  zmien(t); return t;
}

module.exports = { u, TRENER, JA, JA_KONTO, DRUGI, DRUGI_KONTO, chwila, dzien, TOKENY, ZGODY, baza };
