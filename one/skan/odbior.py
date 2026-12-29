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
        def wpisy():
            return p.evaluate("""async a=>{
              const r=await fetch('/v1',{method:'POST',headers:{'Content-Type':'application/json','X-One-API':'1'},
                body:JSON.stringify({...a,typ:'treningi',q:{}})})
              if(!r.ok)throw Error('dziennik '+r.status)
              return r.json()
            }""",auth)
        klik("Dodaj aktywność")
        klik("Skanuj trening ze zdjęcia")
        przed=wpisy()["ile"]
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
        assert len([w for w in po["wpisy"] if w["dzien"]==wczoraj and w["metry"]==7310 and w["czas"]==2580 and w["nazwa"]=="Bieg · OCR"])==1
        print("OK • PNG → OCR → anulowanie → OCR → formularz → jeden wpis w One")
        browser.close()
finally:
    proc.stdin.close()
    proc.wait(timeout=45)
