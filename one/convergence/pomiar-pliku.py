"""Ile trwa droga od wyboru pliku do podsumowania, mapy, wykresów i odtwarzania. Zmyślone biegi zapisane co sekundę, lokalny serwer.
Użycie: python3 one/convergence/pomiar-pliku.py [spowolnienie procesora, domyślnie 1 i 4]. To pomiar przeglądarki na tym komputerze, nie prawdziwego telefonu."""
import json, os, subprocess, sys, tempfile
from pathlib import Path
from subprocess import PIPE, Popen
from playwright.sync_api import sync_playwright, expect
PLIKI = """
import {writeFileSync} from 'node:fs'
import {swiatPrzebiegu,doFit,doGpx} from '../swiat-przebieg.mjs'
const k=process.argv.at(-1),utc=Date.now()-3*864e5
for(const [n,km,v] of [['5-km',5,3],['10-km',10,3],['polmaraton',21.0975,3],['maraton',42.195,3],['8-godzin',72,2.5],['100-km',100,2.6]])writeFileSync(k+'/'+n+'.fit',doFit(swiatPrzebiegu([{s:Math.round(km*1000/v),v}],{utc})))
writeFileSync(k+'/100-km.gpx',doGpx(swiatPrzebiegu([{s:Math.round(1e5/2.6),v:2.6}],{utc})))
"""
TU = Path(__file__).parent
spowolnienia = [float(x) for x in sys.argv[1:]] or [1, 4]
with tempfile.TemporaryDirectory() as kat, Popen(['node', '--no-warnings', 'proba-serwer.mjs', '--beta', '--telefon'], cwd=TU, stdin=PIPE, stdout=PIPE, text=True) as serwer:
    try:
        url = serwer.stdout.readline().strip()
        subprocess.run(['node', '--no-warnings', '--input-type=module', '-', kat], input=PLIKI, text=True, cwd=TU, check=True)
        with sync_playwright() as pw:
            b = pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM') or None, args=['--enable-precise-memory-info', '--js-flags=--expose-gc'])
            print('| Plik | Rozmiar | Procesor | Podsumowanie | Mapa i wykresy | Wszystko | Start odtwarzania | Najdłuższe zacięcie | Pamięć strony |\n|---|---|---|---|---|---|---|---|---|')
            for cpu in spowolnienia:
                for nazwa in ['5-km.fit', '10-km.fit', 'polmaraton.fit', 'maraton.fit', '8-godzin.fit', '100-km.fit', '100-km.gpx']:
                    c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
                    p = c.new_page(); p.set_default_timeout(120000)
                    p.goto(url)
                    p.locator('.konta button').filter(has_text='Zawodnik 02').click(); expect(p.locator('[inert]')).to_have_count(0)
                    p.get_by_role('button', name='Dziennik treningów', exact=True).first.click(); expect(p.locator('[inert]')).to_have_count(0)
                    d = p.locator('details', has=p.locator('> summary', has_text='Wczytaj plik treningu')).first
                    d.locator('> summary').click()
                    plik = d.locator('input[type=file]')
                    plik.wait_for(state='attached')
                    cdp = c.new_cdp_session(p)
                    cdp.send('Emulation.setCPUThrottlingRate', {'rate': cpu})
                    p.evaluate("""()=>{globalThis.__dl=0;new PerformanceObserver(l=>{for(const e of l.getEntries())__dl=Math.max(__dl,e.duration)}).observe({entryTypes:['longtask']})
                      document.addEventListener('change',e=>{if(e.target.type==='file')performance.mark('wybor')},true)}""")
                    plik.set_input_files(str(Path(kat)/nazwa))
                    p.wait_for_selector('[data-gotowe=calosc]')
                    w = p.evaluate("()=>{const t=n=>performance.getEntriesByName(n).at(-1)?.startTime,o=t('wybor');return ['podsumowanie','wykresy','calosc'].map(n=>Math.round(t('one-plik-'+n)-o))}")
                    zaciecie = p.evaluate('Math.round(__dl)')
                    gra = p.evaluate("""async()=>{const b=[...document.querySelectorAll('.samodzielny-gpx button')].find(x=>x.textContent==='Odtwórz');if(!b)return null;const z=document.querySelector('.bm-metry strong'),a=z.textContent,o=performance.now();b.click();while(z.textContent===a&&performance.now()-o<20000)await new Promise(r=>requestAnimationFrame(r));return Math.round(performance.now()-o)}""")
                    pamiec = p.evaluate("()=>{globalThis.gc?.();return Math.round(performance.memory.usedJSHeapSize/1048576)}")
                    s = lambda ms: '—' if ms is None else (str(ms)+' ms' if ms < 1000 else ('%.1f s' % (ms/1000)).replace('.', ','))
                    print('|', ' | '.join([nazwa, ('%.1f MB' % ((Path(kat)/nazwa).stat().st_size/1e6)).replace('.', ','), 'pełny' if cpu == 1 else '%g razy wolniejszy' % cpu, *map(s, w), s(gra), s(zaciecie), str(pamiec)+' MB']), '|', flush=True)
                    c.close()
            b.close()
    finally:
        serwer.stdin.close(); serwer.wait(20)
