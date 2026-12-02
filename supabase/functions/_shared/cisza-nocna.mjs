// Cisza nocna pushy za brawa (blizna-480, decyzja Filipa 2.12.2026): od 22:00 do 7:00 czasu polskiego push za brawa przepada,
// wpis w dzwonku zostaje. Czysta funkcja bez bazy (woła ją send-push; testy w node, zegar zawsze z argumentu).
export const CISZA_OD = 22, CISZA_DO = 7;

/** Pełna godzina w Polsce (0–23) dla podanej chwili; czas letni i zimowy z bazy stref czasowych środowiska. */
export function godzinaWarszawa(teraz) {
  const t = teraz instanceof Date ? teraz : new Date(teraz);
  if (isNaN(t.getTime())) return null;
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', hour: '2-digit', hourCycle: 'h23' }).format(t));
  return Number.isInteger(h) && h >= 0 && h <= 23 ? h : null;
}

/** true = cisza nocna (22:00–6:59 w Polsce). Zła data = cisza (lepiej nie obudzić niż obudzić). */
export function wCiszyNocnej(teraz) {
  const h = godzinaWarszawa(teraz);
  return h == null || h >= CISZA_OD || h < CISZA_DO;
}
