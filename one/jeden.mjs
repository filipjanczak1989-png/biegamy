// Jedna sesja widoku. Właścicielem potwierdzeń dziennika pozostaje One.
import { czytajPrzebieg, przebieg, miary, okrazenia, kilometry, LIMIT } from './przebieg.mjs'
import { przygotuj } from './mapy/przestrzen.mjs'
import { mapaTrasy, zegar } from './mapy/mapa.mjs'
import { polozenieW } from './mapy/analiza.mjs'
import { BARWIENIE } from './mapy/geometria.mjs'
import { odtwarzacz } from './mapy/zegar-replay.mjs'
const ok = Number.isFinite,
  pl = (n, d = 0) => n.toLocaleString('pl-PL', { maximumFractionDigits: d })
export const czasPl = (s) =>
  [
    Math.floor(s / 3600) ? Math.floor(s / 3600) + ' godz.' : '',
    Math.floor((s % 3600) / 60) ? Math.floor((s % 3600) / 60) + ' min' : '',
    s % 60 || !s ? pl(s % 60) + ' s' : '',
  ]
    .filter(Boolean)
    .join(' ')
const km = (n) => (ok(n) ? pl(n / 1000, 3) + ' km' : '—'),
  pace = (n) => (n > 0 ? zegar(n) + ' min/km' : '—')
const date = (t) =>
  ok(t)
    ? new Date(t).toLocaleDateString('pl-PL', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'Europe/Warsaw',
      })
    : 'Data nieznana'
const sport = (p) =>
  p.wewnatrz && p.dyscyplina === 'bieg'
    ? 'Bieg w hali'
    : { bieg: 'Bieg', marsz: 'Marsz', rower: 'Rower', pływanie: 'Pływanie' }[p.dyscyplina] || 'Trening'
const form = (n, s) => pl(n) + ' ' + s[{ one: 0, few: 1, many: 2 }[new Intl.PluralRules('pl').select(n)] ?? 2]
const data = [
  ['Tempo', 'min/km', 'v', (v) => (v > 0.8 ? 1000 / v : null)],
  ['Prędkość', 'km/h', 'v', (v) => v * 3.6],
  ['Tętno', 'ud./min', 'tetno'],
  ['Kadencja', 'kroków/min', 'kad'],
  ['Wysokość', 'm n.p.m.', 'wys'],
  ['Nachylenie', '%', 'nach'],
  ['Moc', 'W', 'moc'],
  ['Długość kroku', 'm', 'krok'],
  ['Temperatura', '°C', 'temp'],
  ['Oscylacja', 'mm', 'oscylacja'],
  ['Kontakt z podłożem', 'ms', 'kontakt'],
]
function el(r, t, c = '', v = '') {
  let n = document.createElement(t)
  n.className = c
  n.textContent = v
  r.append(n)
  return n
}
function btn(r, v, fn, c = '') {
  const b = el(r, 'button', c, v)
  b.type = 'button'
  b.onclick = fn
  return b
}
function row(parent, items, head = false) {
  const tr = el(parent, 'tr')
  for (const v of items) el(tr, head ? 'th' : 'td', '', v)
}
function select(r, label, arr, fn) {
  const l = el(r, 'label', 'jr-label', label),
    s = el(l, 'select')
  arr.forEach((v, i) => s.add(new Option(v, i)))
  s.onchange = () => fn(+s.value)
  return s
}
function stat(r, label, value) {
  let b = el(r, 'div')
  el(b, 'span', '', label)
  return el(b, 'strong', '', value)
}
function numbers(r, x) {
  const g = el(r, 'div', 'jr-stats')
  if (ok(x.metry)) {
    const d = stat(g, 'Dystans', pl(x.metry / 1000, 3))
    el(d, 'span', 'jr-unit', ' km')
  }
  stat(g, 'Czas', zegar(x.czas)).setAttribute('aria-label', czasPl(Math.round(x.czas)))
  if (x.tempo) stat(g, 'Tempo ruchu', pace(x.tempo))
  return g
}
export function jeden(root, { zapis, szczegoly, signal, tryb = 'B' } = {}) {
  const panel = el(root, 'div', 'jr')
  panel.lang = 'pl'
  const inp = el(panel, 'input')
  inp.type = 'file'
  inp.hidden = true
  inp.accept = '.fit,.gpx,.tcx'
  const start = el(panel, 'div', 'jr-entry')
  const load = btn(
    start,
    'Wczytaj trening',
    () => {
      normal()
      inp.click()
    },
    'jr-main',
  )
  el(start, 'span', '', 'FIT, GPX lub TCX z zegarka albo telefonu.')
  el(start, 'small', 'jr-hint', 'Możesz też przeciągnąć plik tutaj.')
  if (szczegoly) {
    const etc = el(start, 'details', 'jr-alt')
    el(etc, 'summary', '', 'Inne źródła')
    btn(etc, 'Plik prywatny Native Run lub kilka źródeł', () =>
      wybierz(async (files) => {
        if (!files.length) return
        clear()
        start.hidden = true
        btn(body, 'Zamknij', clear)
        const result = el(body, 'div')
        try {
          await szczegoly(result, { files, wybierz })
        } catch {
          result.textContent = 'Nie można otworzyć analizy.'
        }
      }),
    )
  }
  function wybierz(cb) {
    extra = cb
    inp.multiple = true
    inp.accept = '.fit,.gpx,.tcx,.json'
    inp.click()
  }
  const state = el(panel, 'div', 'jr-state')
  state.setAttribute('role', 'status')
  const body = el(panel, 'div', 'jr-body')
  let extra = null,
    seq = 0,
    reader,
    current,
    dispose = () => {},
    mode = tryb,
    active = 'Podsumowanie',
    ended = false
  const stopRead = () => {
    seq++
    reader?.abort()
    reader = null
  }
  const clear = () => {
    panel.layout = null
    normal()
    stopRead()
    dispose()
    dispose = () => {}
    body.replaceChildren()
    current = null
    inp.value = ''
    state.replaceChildren()
    start.hidden = false
  }
  function close() {
    ended = true
    clear()
    obs.disconnect()
    window.removeEventListener('pagehide', clear)
    panel.remove()
  }
  const obs = new MutationObserver(() => {
    if (!panel.isConnected) close()
  })
  obs.observe(document.body, { childList: true, subtree: true })
  signal?.addEventListener('abort', close, { once: true })
  window.addEventListener('pagehide', clear)
  function problem(msg) {
    state.textContent = msg
    btn(state, 'Wybierz inny plik', () => {
      normal()
      inp.click()
    })
  }
  async function open(file, scenario = '') {
    if (!file || ended || !panel.isConnected) return
    stopRead()
    const key = seq
    if (!/\.(fit|tcx|gpx)$/i.test(file.name) || file.size > LIMIT)
      return problem('Wybierz FIT, GPX lub TCX do 25 MB.')
    state.textContent = 'Wczytuję ' + file.name + '… '
    const progress = el(state, 'progress')
    progress.setAttribute('aria-label', 'Postęp wczytywania')
    progress.max = file.size || 1
    btn(state, 'Anuluj', () => {
      stopRead()
      state.textContent = 'Przerwano wczytywanie. Nie zapisano nowego treningu.'
    })
    try {
      const bytes = await new Promise((resolve, reject) => {
        reader = new FileReader()
        reader.onprogress = (e) => (progress.value = e.loaded)
        reader.onerror = reader.onabort = () => reject(Error())
        reader.onload = (e) => resolve(new Uint8Array(e.target.result))
        reader.readAsArrayBuffer(file)
      })
      await new Promise((r) => setTimeout(r, 50))
      if (key !== seq) return
      if (current?.bytes?.length === bytes.length && bytes.every((x, i) => x === current.bytes[i])) {
        state.textContent = 'Ten trening jest już otwarty. Zachowano bieżący widok.'
        return
      }
      let parsed
      try {
        parsed = czytajPrzebieg(bytes, file.name)
      } catch (error) {
        // Niektóre FIT przechowują jedynie okrążenia. Ten sam bufor ocenia importer dziennika.
        if (!zapis || file.size > 4 * 1024 * 1024 || error.message !== 'Ten plik nie ma przebiegu treningu.')
          throw error
        clear()
        start.hidden = true
        const bar = el(body, 'div', 'jr-row')
        el(bar, 'strong', 'jr-name', file.name)
        btn(bar, 'Zmień plik', () => inp.click())
        btn(bar, 'Zamknij', clear)
        el(body, 'p', '', 'Brak próbek do odtwarzania. Sprawdź podsumowanie przed zapisem.')
        const box = el(body, 'div')
        try {
          await zapis(box, { file, bytes }, () => {}, clear)
        } catch {
          box.textContent = 'Nie potwierdzono zapisu. Sprawdź dziennik.'
        }
        return
      }
      if (parsed.format.toLowerCase() !== file.name.split('.').pop().toLowerCase()) throw Error()
      const model = przygotuj(przebieg(parsed))
      clear()
      current = { file, bytes, parsed, model, scenario, nr: 0 }
      render()
    } catch (e) {
      if (key === seq)
        problem(
          'Nie udało się odczytać treningu. Sprawdź, czy plik jest kompletny.' +
            (current ? ' Poprzedni trening nadal jest otwarty.' : ''),
        )
      else if (current && current.file === file) {
        clear()
        problem('Nie udało się otworzyć karty. Sprawdź plik.')
      }
    }
  }
  function normal() {
    extra = null
    inp.multiple = false
    inp.accept = '.fit,.gpx,.tcx'
  }
  inp.oncancel = normal
  inp.onchange = () => {
    const files = [...inp.files],
      cb = extra
    inp.value = ''
    normal()
    if (cb) cb(files)
    else open(files[0])
  }
  panel.ondragover = (e) => {
    e.preventDefault()
    panel.classList.add('jr-drag')
  }
  panel.ondragleave = () => panel.classList.remove('jr-drag')
  panel.ondrop = (e) => {
    e.preventDefault()
    panel.classList.remove('jr-drag')
    const f = e.dataTransfer.files
    if (f.length === 1) open(f[0])
    else problem('Przeciągnij jeden trening naraz.')
  }
  function manual() {
    clear()
    start.hidden = true
    el(body, 'h2', '', 'Bieg · wpis ręczny')
    numbers(body, { metry: 4000, czas: 1440, tempo: 360 })
    el(body, 'p', '', 'Przykład bez próbek. Do odtwarzania potrzebujesz pliku z pomiarami.')
    btn(body, 'Wróć do wczytywania', clear)
  }
  function render() {
    dispose()
    body.replaceChildren()
    start.hidden = true
    active = 'Podsumowanie'
    const { model: m, file, scenario, parsed } = current,
      p = m.p,
      summary = miary(p)
    const bar = el(body, 'div', 'jr-row')
    el(bar, 'span', 'jr-name', file.name)
    btn(bar, 'Zmień plik', () => {
      normal()
      inp.click()
    })
    btn(bar, 'Zamknij', () => {
      clear()
      load.focus()
    })
    if (parsed.czesci.length > 1) {
      const parts = select(
        bar,
        'Część treningu',
        parsed.czesci.map((x, i) => i + 1 + ' · ' + sport(x)),
        (i) => {
          try {
            current.model = przygotuj(przebieg(parsed, i))
            current.nr = i
            render()
          } catch {
            parts.value = current.nr
            problem('Brakuje pomiarów tej części.')
          }
        },
      )
      parts.value = current.nr
    }
    const main = el(body, 'div', 'jr-over')
    const intro = el(main, 'div', 'jr-intro')
    el(intro, 'p', 'jr-date', date(p.utc))
    const heading = el(intro, 'h2', '', scenario || sport(p))
    heading.tabIndex = -1
    numbers(intro, summary)
    const saved = el(intro, 'p', 'jr-status', '✓ Wczytano · tylko podgląd')
    saved.setAttribute('role', 'status')
    const actions = el(intro, 'div', 'jr-row')
    const map = el(main, 'div', 'jr-map')
    let engine = null,
      clock = odtwarzacz(p),
      frame = 0,
      last = 0,
      rate = 1,
      selected = null,
      chartUpdate = () => {}
    const controls = el(body, 'div', 'jr-controls')
    const startBtn = btn(actions, '▶︎ Odtwórz', toggle, 'jr-main')
    const more = el(body, 'div', 'jr-more')
    const tabs = el(more, 'div', 'jr-tabs')
    tabs.setAttribute('role', 'group')
    tabs.setAttribute('aria-label', 'Części treningu')
    const pages = el(more, 'div'),
      sections = new Map(),
      buttons = new Map()
    function section(title) {
      const s = el(pages, 'section', 'jr-section')
      sections.set(title, s)
      const b = btn(tabs, title, () => {
        go(title)
        if (title === 'Wykresy') panel.scrollIntoView({ block: 'start' })
      })
      buttons.set(title, b)
      return s
    }
    function go(name) {
      active = name
      for (const [k, s] of sections) {
        s.hidden = mode === 'B' && k !== name
        buttons.get(k).setAttribute('aria-pressed', String(k === name))
      }
      tabs.hidden = mode === 'A'
      controls.hidden = mode === 'B' && !['Trasa', 'Odtwarzanie', 'Wykresy'].includes(name)
      panel.dataset.view = mode === 'B' ? name : 'Karta'
      main.classList.toggle('jr-compact', name === 'Wykresy' && mode === 'B')
      if (mode === 'A')
        for (const [title, block] of sections) {
          if (!block.querySelector('h3') && !block.querySelector('.jr-caption'))
            block.prepend(el(block, 'h3', 'jr-caption', title))
        }
      for (const c of pages.querySelectorAll('.jr-caption')) c.hidden = mode === 'B'
      engine?.ustaw({})
      if (name === 'Wykresy') chartUpdate()
    }
    const overview = section('Podsumowanie')
    if (p.slad) {
      try {
        engine = mapaTrasy(map, {
          przebieg: p,
          analiza: {
            interwaly: { powtorzenia: [] },
            postoje: p.przerwy
              .filter((x) => x.skad !== 'brak pomiaru')
              .map((z) => ({ ...z, miejsce: polozenieW(p, z.od, m.gaps) })),
            okrazenia: okrazenia(p),
          },
        })
        const route = section('Trasa')
        el(route, 'h3', '', 'Trasa i sygnał')
        const options = Object.entries(BARWIENIE).filter(
          ([, b]) =>
            p.probki.filter((x) => ok(x.lat) && ok(x[b.pole]) && b.z(x[b.pole]) !== null).length >= 2,
        )
        if (options.length)
          select(route, 'Kolor trasy', ['Jedna linia', ...options.map(([, b]) => b.opis)], (i) =>
            engine.ustaw({ barwa: i ? options[i - 1][0] : 'jednolita' }),
          )
        el(
          route,
          'p',
          '',
          'Wskaż miejsce na trasie, aby odczytać czas. Kolejne dotknięcie w tym samym miejscu zmienia przejście.',
        )
        el(route, 'p', '', 'S — start · M — meta · liczby w kółkach — kilometry · strzałki — kierunek.')
        for (const x of m.gaps)
          btn(route, 'Brak pozycji · ' + zegar(x.od) + ' – ' + zegar(x.do), () => seek((x.od + x.do) / 2))
        for (const x of p.przerwy)
          btn(route, x.skad + ' · ' + zegar(x.od) + ' – ' + zegar(x.do), () => seek(x.od))
        map.addEventListener('mapa-wskaz', (e) => {
          if (e.detail.stale && ok(e.detail.t)) {
            seek(e.detail.t)
            if (series.length) go('Wykresy')
          }
        })
      } catch {
        map.replaceChildren()
        el(map, 'p', '', 'Mapa jest niedostępna. Możesz nadal przeglądać pomiary.')
      }
    } else {
      el(map, 'h3', '', 'Bez trasy GPS')
      el(map, 'p', '', 'Możesz odtwarzać pomiary w czasie. Do pokazania trasy potrzebne są zapisane pozycje.')
    }
    const series = data.filter(([, , key, fn]) =>
      p.probki.some((x) => ok(x[key]) && (!fn || ok(fn(x[key]))) && (key !== 'v' || m.w(x.t).kmh !== null)),
    )
    const chart = series.length ? section('Wykresy') : null
    const laps = okrazenia(p).filter((x) => x.czas > 0)
    const rounds = laps.length ? laps : summary.metry ? kilometry(p) : []
    const split = rounds.length ? section('Okrążenia') : null
    const replay = section('Odtwarzanie'),
      analysis = section('Analiza')
    const track = el(controls, 'input')
    track.type = 'range'
    track.min = 0
    track.max = p.czas
    track.step = 'any'
    track.value = 0
    track.setAttribute('aria-label', 'Moment treningu')
    track.oninput = () => seek(+track.value)
    const live = el(controls, 'div', 'jr-live')
    const labels = [
      ['Czas', 't', zegar],
      ['Dystans', 'metry', km],
      ['Tempo', 'tempo', pace],
      ['Tętno', 'tetno', (n) => pl(n) + ' ud./min'],
      ['Wysokość', 'wys', (n) => pl(n) + ' m n.p.m.'],
      ['Kadencja', 'kad', (n) => pl(n) + ' kroków/min'],
      ['Kilometr', 'nastepny', pl],
    ]
    const output = labels.map(([l, k, f]) => [stat(live, l, ''), k, f])
    const note = el(controls, 'span', 'jr-note')
    const escape = (e) => {
      if (e.key === 'Escape' && map.classList.contains('mapa-pelny'))
        map.querySelector('[aria-pressed=true]')?.click()
    }
    document.addEventListener('keydown', escape)
    const modelChange = () => engine?.ustaw({})
    window.addEventListener('jr-theme', modelChange)

    const speedBar = el(replay, 'div', 'jr-row')
    btn(speedBar, 'Od początku', () => seek(0))
    const dec = btn(speedBar, 'Wolniej', () => speed(-1)),
      speedLabel = el(speedBar, 'b'),
      inc = btn(speedBar, 'Szybciej', () => speed(1))
    const rates = [0.5, 1, 2, 5, 10, 20, 50]
    function speed(d) {
      rate += d
      dec.disabled = rate === 0
      inc.disabled = rate === rates.length - 1
      clock.predkosc(rates[rate])
      speedLabel.textContent = pl(rates[rate], 1) + '×'
    }
    speed(0)
    function show() {
      const u = m.w(clock.stan().t)
      track.value = u.t
      track.setAttribute('aria-valuetext', zegar(u.t))
      engine?.ustaw({ wskaz: u.luka || (!u.t && !clock.stan().gra) ? null : u.probka })
      for (const [n, k, f] of output) {
        n.parentElement.hidden = !ok(u[k])
        if (ok(u[k])) n.textContent = f(u[k])
      }
      note.textContent = [u.pauza, p.slad && u.luka ? 'Brak pozycji GPS' : ''].filter(Boolean).join(' · ')
      chartUpdate(u.t)
    }
    function stop() {
      cancelAnimationFrame(frame)
      clock.stoj()
      startBtn.textContent = clock.stan().t > 0 && clock.stan().t < p.czas ? '▶︎ Wznów' : '▶︎ Odtwórz'
    }
    function seek(t) {
      stop()
      clock.idz(t)
      show()
    }
    function tick(now) {
      if (!panel.isConnected || document.hidden) {
        stop()
        return
      }
      if (now - last > 80) {
        clock.krok(now - last)
        last = now
        show()
      }
      if (clock.stan().gra) frame = requestAnimationFrame(tick)
      else stop()
    }
    function toggle() {
      if (clock.stan().gra) {
        stop()
        return
      }
      if (active !== 'Wykresy') go('Odtwarzanie')
      clock.graj()
      startBtn.textContent = 'Ⅱ Wstrzymaj'
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    const sleep = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', sleep)
    dispose = () => {
      stop()
      document.removeEventListener('keydown', escape)
      window.removeEventListener('jr-theme', modelChange)
      engine?.zniszcz()
      document.removeEventListener('visibilitychange', sleep)
    }
    const quality = el(overview, 'div', 'jr-quality')
    for (const z of m.uwagi) el(quality, 'p', 'jr-warn', z)
    const missing = [
      !p.probki.some((x) => ok(x.tetno)) && 'tętna',
      !p.probki.some((x) => ok(x.kad)) && 'kadencji',
    ].filter(Boolean)
    if (missing.length)
      el(quality, 'p', '', 'Brak ' + missing.join(' i ') + '. Pozostałe pomiary są dostępne.')
    const facts = el(overview, 'div', 'jr-stats')
    if (summary.tetno) stat(facts, 'Średnie tętno', pl(summary.tetno.srednia) + ' ud./min')
    if (summary.kadencja) stat(facts, 'Kadencja', pl(summary.kadencja.srednia) + ' kroków/min')
    if (ok(summary.wGore)) stat(facts, 'Suma podejść', pl(summary.wGore) + ' m')
    if (summary.ruch !== summary.czas) stat(facts, 'Czas ruchu', zegar(summary.ruch))
    const saveBox = el(overview, 'div', 'jr-save')
    el(
      saveBox,
      'p',
      '',
      'Trasa pozostaje w tym widoku. Zamknięcie usuwa podgląd, plik pozostaje na urządzeniu.',
    )
    if (zapis && file.size <= 4 * 1024 * 1024 && parsed.czesci.length === 1 && p.dyscyplina === 'bieg') {
      const save = btn(actions, 'Do dziennika', async () => {
        go('Podsumowanie')
        save.disabled = true
        saveBox.querySelector('.jr-confirm')?.remove()
        const box = el(saveBox, 'div', 'jr-confirm')
        try {
          await zapis(
            box,
            current,
            () => {
              saved.textContent = '✓ W dzienniku · bez trasy'
            },
            () => {
              save.disabled = false
              box.remove()
            },
          )
        } catch {
          box.textContent = 'Nie potwierdzono zapisu. Sprawdź dziennik.'
        }
        if (!box.querySelector('button') && !saved.textContent.includes('W dzienniku')) {
          save.disabled = false
        }
        box.scrollIntoView({ block: 'nearest' })
      })
    } else if (zapis)
      el(
        saveBox,
        'p',
        '',
        'Do dziennika można dodać pojedynczy bieg z pliku do 4 MB. Analiza pozostaje dostępna.',
      )
    else el(saveBox, 'p', '', 'Podgląd bez zapisu w dzienniku. Możesz przejrzeć odcinki lub zamknąć kartę.')
    el(analysis, 'h3', '', 'Porównanie pomiarów')
    const comp = el(analysis, 'div', 'jr-stats')
    if (ok(m.dystanse.urzadzenie)) stat(comp, 'Urządzenie', km(m.dystanse.urzadzenie))
    if (ok(m.dystanse.gps)) stat(comp, 'GPS · znane odcinki', km(m.dystanse.gps))
    if (summary.tempoCalkowite) stat(comp, 'Tempo z postojami', pace(summary.tempoCalkowite))
    if (szczegoly) {
      const advanced = btn(analysis, 'Więcej analiz i porównanie plików', async () => {
        advanced.disabled = true
        const box = el(analysis, 'div')
        try {
          await szczegoly(box, { name: file.name, size: file.size, bytes: current.bytes, wybierz })
          advanced.remove()
        } catch {
          box.textContent = 'Dodatkowe analizy są niedostępne.'
          advanced.disabled = false
        }
      })
    }
    if (chart) {
      select(
        chart,
        'Pokaż wykres',
        series.map((x) => x[0] + ' · ' + x[1]),
        draw,
      )
      const box = el(chart, 'div', 'jr-plot')
      const indicator = el(chart, 'p')
      const segment = el(chart, 'div', 'jr-row')
      btn(segment, 'Początek fragmentu', () => {
        selected = [clock.stan().t]
        mark()
      })
      const endSeg = btn(segment, 'Koniec fragmentu', () => {
        selected = [selected[0], clock.stan().t].sort((a, b) => a - b)
        mark()
      })
      const reset = btn(segment, 'Cały trening', () => {
        selected = null
        mark()
      })
      const partial = el(chart, 'div')
      partial.setAttribute('role', 'status')
      function mark() {
        partial.replaceChildren()
        endSeg.disabled = !selected
        reset.hidden = !selected
        const valid = selected?.length === 2 && selected[1] > selected[0]
        engine?.ustaw({ zaznaczenie: valid ? selected : null })
        if (selected) {
          if (valid) {
            el(partial, 'b', '', zegar(selected[0]) + ' – ' + zegar(selected[1]))
            numbers(partial, miary(p, ...selected))
          } else
            partial.textContent =
              'Początek · ' + zegar(selected[0]) + '. Przesuń suwak do drugiego miejsca i wybierz koniec.'
        }
        box.style.setProperty('--from', valid ? (selected[0] / p.czas) * 100 + '%' : '0%')
        box.style.setProperty('--to', valid ? (selected[1] / p.czas) * 100 + '%' : '0%')
      }
      mark()
      const details = el(chart, 'details')
      el(details, 'summary', '', 'Tabela pomiarów')
      const tableBox = el(details, 'div')
      let page = 0,
        table = () => {}
      details.ontoggle = () => {
        if (details.open) table()
      }
      function draw(i) {
        const [label, unit, key, fn] = series[i],
          fmt = (v) => (!ok(v) ? 'Brak pomiaru' : label === 'Tempo' ? zegar(v) : pl(v, 2))
        const rows = p.probki.map((x) => {
          const v = ok(x[key]) ? (fn ? fn(x[key]) : x[key]) : null
          return [x.t, key === 'v' && m.w(x.t).kmh === null ? null : v]
        })
        let min = Infinity,
          max = -Infinity
        for (const [, v] of rows)
          if (ok(v)) {
            min = Math.min(v, min)
            max = Math.max(v, max)
          }
        const y = (v) => 100 - (90 * (v - min)) / (max - min || 1)
        let path = '',
          pen = false,
          prev = -Infinity
        for (const [t, v] of rows) {
          if (!ok(v)) {
            pen = false
            continue
          }
          path +=
            (pen && t - prev <= 10 ? 'L' : 'M') + ((t / p.czas) * 600).toFixed(2) + ' ' + y(v).toFixed(2)
          pen = true
          prev = t
        }
        box.replaceChildren()
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
        svg.setAttribute('viewBox', '0 0 600 110')
        svg.setAttribute('preserveAspectRatio', 'none')
        svg.setAttribute('aria-hidden', 'true')
        if (!ok(min)) {
          min = 0
          max = 0
        }
        const line = document.createElementNS(svg.namespaceURI, 'path')
        line.setAttribute('d', path)
        line.setAttribute('vector-effect', 'non-scaling-stroke')
        svg.append(line)
        box.append(svg)
        el(box, 'span', 'jr-max', fmt(max))
        el(box, 'span', 'jr-min', fmt(min))
        el(box, 'span', 'jr-begin', '0:00')
        el(box, 'span', 'jr-end', zegar(p.czas))
        const cursor = el(box, 'i')
        box.onclick = (e) => {
          const r = box.getBoundingClientRect()
          seek(((e.clientX - r.left) / r.width) * p.czas)
        }
        chartUpdate = (t = clock.stan().t) => {
          cursor.style.left = (t / p.czas) * 100 + '%'
          const u = m.w(t)
          let a = 0,
            b = rows.length
          while (a + 1 < b) {
            let k = (a + b) >> 1
            if (rows[k][0] <= t) a = k
            else b = k
          }
          const val = u.probka === null ? null : rows[a][1]
          indicator.textContent =
            zegar(u.probka ?? t) + ' · ' + label + ' · ' + fmt(val) + (ok(val) ? ' ' + unit : '')
        }
        chartUpdate()
        page = 0
        table = () => {
          tableBox.replaceChildren()
          const tb = el(tableBox, 'table')
          el(tb, 'caption', '', label + ' · ' + unit)
          row(tb, ['Czas', label + ' (' + unit + ')'], true)
          for (const [t, v] of rows.slice(page, page + 40)) row(tb, [zegar(t), fmt(v)])
          if (page)
            btn(tableBox, 'Poprzednie pomiary', () => {
              page -= 40
              table()
            })
          if (page + 40 < rows.length)
            btn(tableBox, 'Następne pomiary', () => {
              page += 40
              table()
            })
        }
        if (details.open) table()
      }
      draw(0)
    }
    if (split) {
      el(
        split,
        'h3',
        '',
        laps.length ? form(laps.length, ['okrążenie', 'okrążenia', 'okrążeń']) : 'Kilometry',
      )
      const tb = el(split, 'table')
      row(tb, ['Nr', 'Dystans', 'Czas', 'Tempo'], true)
      rounds.forEach((x, i) => {
        const tr = el(tb, 'tr')
        btn(el(tr, 'td'), String(i + 1), () => {
          seek(x.od)
          engine?.ustaw({ zaznaczenie: [x.od, x.do] })
          go('Odtwarzanie')
          if (!clock.stan().gra) toggle()
          main.scrollIntoView({ block: 'start' })
        }).setAttribute('aria-label', 'Odtwórz od odcinka ' + (i + 1))
        for (const v of [km(x.metry), zegar(x.czas), pace(x.tempo)]) el(tr, 'td', '', v)
      })
    }
    go(active)
    show()
    heading.focus({ preventScroll: true })
    if (panel.getBoundingClientRect().top < 0 || panel.getBoundingClientRect().top > 120)
      panel.scrollIntoView({ block: 'start' })
    panel.layout = () => go(active)
  }
  return {
    open,
    manual,
    close,
    clear,
    layout(v) {
      mode = v
      panel.layout?.()
    },
  }
}
