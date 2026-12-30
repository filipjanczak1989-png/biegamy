// Laboratoryjne warunki odbioru po poprawnym HTTP. Bez zapisu i transportu.
export function upsert(ids, rows) {
  if (!Array.isArray(ids) || !ids.length || !Array.isArray(rows) || rows.length !== ids.length) return false
  const pending = new Set(ids)
  const remote = new Set()
  if (pending.size !== ids.length || ids.some(id => typeof id !== 'string' || !id.trim())) return false
  for (const row of rows) {
    if (!pending.delete(row?.external_id) || !Number.isSafeInteger(row.id) || row.id <= 0 || remote.has(row.id)) return false
    remote.add(row.id)
  }
  return pending.size === 0
}

export function deletion(ids, response) {
  if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length ||
      ids.some(id => typeof id !== 'string' || !id.trim())) return 'invalid'
  return response?.eventsDeleted === ids.length ? 'count-matched' : 'unconfirmed'
}

// Do podglądu zanim integrator zatwierdzi zakres zgody i format eksportu.
export function preview(event, plan) {
  const hints = []
  if (['rano','wieczorem'].includes(plan.pora)) hints.push(plan.pora)
  else if (plan.pora) throw Error('nieobsługiwana pora')
  for (const [i, step] of (plan.odcinki ?? []).entries()) {
    if (step.kadencja == null) continue
    if (!Number.isSafeInteger(step.kadencja) || step.kadencja <= 0) throw Error('kadencja')
    hints.push('blok '+(i+1)+' · kadencja '+step.kadencja+' kroków/min')
  }
  return {name:[event.name,...hints].join(' · '), machineCadence:false, exactTime:false}
}

// Tylko porównanie pól z niezależnych odczytów tego samego pliku.
export function checkFit(parts, summary) {
  const session = parts?.length === 1 ? parts[0]?.metry : undefined
  const laps = summary?.metry
  if (![session,laps].every(x=>Number.isFinite(x) && x>0)) return 'unknown'
  return Math.round(session) === Math.round(laps) ? 'distance-agrees' : 'review'
}
