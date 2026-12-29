"""Jednorazowy odbiór. Obraz PNG powstaje w canvas, a odczyt przechodzi przez lokalny Worker."""
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo
import base64
import os
import subprocess
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[2]
wczoraj = (datetime.now(ZoneInfo("Europe/Warsaw")) - timedelta(days=1)).date().isoformat()
proc = subprocess.Popen(["node", "--no-warnings", "one/skan/start.mjs"], cwd=root,
                        stdout=subprocess.PIPE, stdin=subprocess.PIPE, text=True, encoding="utf-8")
try:
    url = next(s.split()[0].rstrip("/") for s in proc.stdout if s.startswith("http://127.0.0.1:"))
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("BM_CHROMIUM"))
        ctx = browser.new_context(viewport={"width":390, "height":844}, is_mobile=True, has_touch=True,
                                  timezone_id="Europe/Warsaw", locale="pl-PL")
        p = ctx.new_page()
        p.set_default_timeout(30000)
        auth = {}
        def request(r):
            if r.url.endswith("/v1") and r.method == "POST":
                body = r.post_data_json
                if body.get("sesja") and "rewizja" in body:
                    auth.update({k:body[k] for k in ("sesja","rewizja")})
        p.on("request",request)
        p.goto(url+"/")
        p.locator(".osoby article",has=p.get_by_role("heading",name="Kasia",exact=True)).get_by_role("button",name="Wejdź",exact=True).click()
        def klik(t):
            p.get_by_role("button",name=t,exact=True).filter(visible=True).first.click()
        def wpisy(sport=False):
            return p.evaluate("""async a=>{
              const r=await fetch('/v1',{method:'POST',headers:{'Content-Type':'application/json','X-One-API':'1'},
                body:JSON.stringify(a)})
              if(!r.ok)throw Error('dziennik '+r.status)
              return r.json()
            }""",{**auth,"typ":"heritage" if sport else "treningi","q":{"typ":"sport"} if sport else {}})
        klik("Dodaj aktywność")
        klik("Skanuj trening ze zdjęcia")
        przed=wpisy()["ile"]
        metry_przed=sum(w["metry"] for w in wpisy(True)["biegi"])
        png=p.evaluate("""d=>{
          const c=document.createElement('canvas'),g=c.getContext('2d')
          c.width=760;c.height=430
          g.fillStyle='white';g.fillRect(0,0,c.width,c.height)
          g.fillStyle='black';g.font='36px Arial'
          ;['Running',d,'Start 03:17','Distance 7.31 km','Elapsed time 43:00','Moving time 42:45'].forEach((s,i)=>g.fillText(s,42,60+i*60))
          return c.toDataURL().split(',')[1]
        }""",wczoraj)
        x=p.locator("dialog .one-skan")
        plik={"name":"lab.png","mimeType":"image/png","buffer":base64.b64decode(png)}
        for anuluj in (True,False):
            x.locator("input[type=file]").set_input_files(plik)
            klik("Odczytaj lokalnie")
            expect(x.locator('[data-skan=km]')).to_have_value("7.31",timeout=60000)
            expect(x.locator('[data-skan=czas]')).to_have_value("2580")
            expect(x.locator('[data-skan=ruch]')).to_have_value("2565")
            assert wpisy()["ile"]==przed
            assert not p.evaluate("Object.keys(localStorage).some(k=>k.startsWith('one-szkic-'))")
            if anuluj:
                klik("Anuluj skan")
                klik("Skanuj trening ze zdjęcia")
        x.locator("input[type=checkbox]").check()
        klik("Uzupełnij formularz")
        expect(p.locator("dialog [data-pole=dystans]")).to_have_value("7.31")
        assert wpisy()["ile"]==przed
        klik("Sprawdź bieg")
        klik("Zapisz bieg ręczny")
        expect(p.locator("body")).to_contain_text("Bieg zapisany",timeout=20000)
        po=wpisy()
        assert po["ile"]==przed+1
        assert len([w for w in po["wpisy"] if w["dzien"]==wczoraj and w["metry"]==7310 and w["czas"]==2580 and w["nazwa"]=="" and w.get("zrodloImportu")=="ocr"])==1
        assert sum(w["metry"] for w in wpisy(True)["biegi"])==metry_przed+7310
        print("OK • PNG → OCR → anulowanie → OCR → formularz → jeden wpis w One")
        klik("Dodaj aktywność")
        r=p.locator("dialog .reczny")
        d=r.locator("[data-pole=dystans]")
        t=r.locator("[data-pole=tempo]")
        m=r.get_by_label("Czas (minuty)",exact=True)
        s=r.get_by_label("Dodatkowe sekundy",exact=True)
        d.fill("7.5")
        t.fill("5:30")
        assert [x.input_value() for x in (m,s)]==["41","15"]
        m.fill("42")
        assert "sprzeczne" in r.inner_text() and t.input_value()=="5:30"
        d.fill("")
        t.fill("5:30")
        assert d.input_value()=="7.682"
        t.fill("")
        d.fill("7.315")
        assert t.input_value()=="5:47"
        r.locator("input[type=date]").first.fill(wczoraj)
        r.locator("input[type=time]").first.fill("15:10")
        r.get_by_text("Powtórzenia, przerwy i międzyczasy",exact=True).click()
        for nazwa,wartosci in [("powtórzenie",["4","400","1:40"]),("przerwę",["3","0","0:45"]),("międzyczas",["1000","5:29"])]:
            klik("Dodaj "+nazwa)
            for i,v in enumerate(wartosci):
                r.locator("fieldset").last.locator("input").nth(i).fill(v)
        klik("Sprawdź bieg")
        expect(r).to_contain_text("7,315 km · 7315 m")
        expect(r).to_contain_text("2600 m · 14:24")
        klik("Zapisz bieg ręczny")
        expect(r).not_to_be_attached()
        wynik=wpisy()
        assert wynik["ile"]==przed+2
        assert any(w["metry"]==7315 and len(w.get("odcinkiReczne",[]))==3 for w in wynik["wpisy"])
        assert sum(w["metry"] for w in wpisy(True)["biegi"])==metry_przed+7310+7315
        print("OK • kalkulator w trzech kierunkach, 7315 m, odcinki w dzienniku")
        tcx=subprocess.check_output(["node","--input-type=module","-e","""
          import {swiatPrzebiegu,doTcx} from './one/swiat-przebieg.mjs'
          process.stdout.write(doTcx(swiatPrzebiegu([{s:420,v:3},{s:65,stop:true},{s:360,v:3.3}],{utc:Date.UTC(2020,2,1,7)})))
        """],cwd=root)
        klik("Dodaj aktywność")
        p.locator(".u-pliki > summary").filter(visible=True).click()
        klik("Dodaj bieg z pliku do dziennika")
        formularz=p.locator(".samodzielny-gpx").first
        formularz.locator("input").set_input_files({"name":"lab.tcx","mimeType":"application/xml","buffer":tcx})
        klik("Potwierdzam zapis TCX do dziennika")
        expect(formularz).to_contain_text("Bieg TCX zapisany",timeout=20000)
        assert sum(w["metry"] for w in wpisy(True)["biegi"])==metry_przed+7310+7315+2444
        print("OK • Heritage po OCR, odcinkach i TCX")
        browser.close()
finally:
    proc.stdin.close()
    proc.wait(timeout=45)
