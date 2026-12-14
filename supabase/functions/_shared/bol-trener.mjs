const MIEJSCA = {
  stopa: { etykieta: 'stopa', dopelniacz: 'stopy' },
  achilles: { etykieta: 'ścięgno Achillesa', dopelniacz: 'ścięgna Achillesa' },
  lydka: { etykieta: 'łydka', dopelniacz: 'łydki' },
  kolano: { etykieta: 'kolano', dopelniacz: 'kolana' },
  udo: { etykieta: 'udo', dopelniacz: 'uda' },
  inne: { etykieta: 'inne miejsce', dopelniacz: null },
};

const POZIOMY = {
  1: 'boli lekko',
  2: 'boli mocno',
  3: 'nie może biegać',
};

export function bolCzego(miejsce) {
  const m = MIEJSCA[miejsce];
  return m && m.dopelniacz ? 'ból ' + m.dopelniacz : 'ból';
}

export function opisPoziomu(poziom) {
  return POZIOMY[Number(poziom)] || ('poziom ' + poziom);
}

export function trescPowiadomieniaBolu({ imie, poziom, miejsce }) {
  const kto = String(imie || '').trim() || 'Zawodnik';
  const gdzie = MIEJSCA[miejsce] ? MIEJSCA[miejsce].etykieta : 'miejsce nieokreślone';
  return kto + ' zgłosił ból: ' + gdzie + ', ' + opisPoziomu(poziom);
}

export function najgorszeZgloszenie(wiersze) {
  const lista = (Array.isArray(wiersze) ? wiersze : []).filter((w) => w && !w.resolved_at);
  if (!lista.length) return null;
  return lista.reduce((a, b) => {
    if (Number(b.poziom) !== Number(a.poziom)) return Number(b.poziom) > Number(a.poziom) ? b : a;
    return String(b.created_at || '') > String(a.created_at || '') ? b : a;
  });
}

export function bolPoLudzku(w) {
  if (!w) return null;
  return {
    poziom: Number(w.poziom),
    poziom_opis: opisPoziomu(w.poziom),
    miejsce: MIEJSCA[w.miejsce] ? MIEJSCA[w.miejsce].etykieta : String(w.miejsce || ''),
    od: w.created_at ? String(w.created_at).slice(0, 10) : null,
  };
}

export function sekcjaBoluDlaPromptu(w) {
  const b = bolPoLudzku(w);
  if (!b) return '';
  return `

═══════════════════════════════════════════════════════
🩹 AKTYWNE ZGŁOSZENIE BÓLU OD ZAWODNIKA
═══════════════════════════════════════════════════════

Zawodnik sam zgłosił w aplikacji ból: ${b.miejsce}, ${b.poziom_opis} (poziom ${b.poziom} z 3), od ${b.od || 'nieznanej daty'}.
⚠️ Uwzględnij to w analizie obciążenia. NIE diagnozuj i nie nazywaj schorzeń. Decyzja o zmianach w planie należy do trenera; przy poziomie 3 wskaż konsultację z fizjoterapeutą lub lekarzem.
═══════════════════════════════════════════════════════`;
}

export function priorytetRaportuZBolu(priorytet, wiersz) {
  const p = ['green', 'yellow', 'red'].includes(priorytet) ? priorytet : 'green';
  if (!wiersz) return p;
  const poziom = Number(wiersz.poziom);
  const minimum = poziom >= 3 ? 'red' : poziom === 2 ? 'yellow' : 'green';
  const waga = { green: 0, yellow: 1, red: 2 };
  return waga[minimum] > waga[p] ? minimum : p;
}

export function dopiszBolDoBriefu(brief, zawodnicy) {
  if (!brief || typeof brief !== 'object') return brief;
  const urgent = Array.isArray(brief.urgent) ? brief.urgent.slice() : [];
  let warning = Array.isArray(brief.warning) ? brief.warning.slice() : [];
  for (const a of zawodnicy || []) {
    const bol = a && a.bol_aktywny;
    if (!bol || !a.id) continue;
    const wUrgent = urgent.some((x) => x && x.athlete_id === a.id);
    const wWarning = warning.some((x) => x && x.athlete_id === a.id);
    const pilne = bol.poziom >= 2;
    const wpis = {
      athlete_id: a.id,
      name: a.name || a.full_name || '',
      meta: 'ZGŁOSIŁ BÓL',
      desc: (a.name || a.full_name || 'Zawodnik') + ' zgłosił ból: ' + bol.miejsce + ', ' + bol.poziom_opis
        + (bol.od ? ' (od ' + bol.od + ')' : '') + '. Plan bez zmian, dopóki nie zdecydujesz.',
      suggested_msg: 'Hej, widzę, że zgłosiłeś ból. Jak to wygląda dziś? Napisz mi, zanim zrobisz kolejny trening.',
    };
    if (pilne && wUrgent) continue;
    if (pilne && wWarning) {
      const stary = warning.find((x) => x && x.athlete_id === a.id);
      warning = warning.filter((x) => x !== stary);
      urgent.push({ ...stary, meta: wpis.meta });
      continue;
    }
    if (wUrgent || wWarning) continue;
    if (pilne) urgent.push(wpis); else warning.push(wpis);
  }
  const wBriefie = new Set([...urgent, ...warning].map((x) => x.athlete_id));
  const okChips = Array.isArray(brief.ok_chips) ? brief.ok_chips.filter((n) => {
    const a = (zawodnicy || []).find((z) => (z.name || z.full_name) === n);
    return !(a && wBriefie.has(a.id));
  }) : brief.ok_chips;
  return { ...brief, urgent, warning, ok_chips: okChips };
}
