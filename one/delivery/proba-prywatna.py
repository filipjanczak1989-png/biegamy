"""Druga próba obok janusz/draft.py. Żadnego automatycznego potwierdzenia na urządzeniu użytkownika."""
from pathlib import Path
import os, tempfile, subprocess

base = Path(__file__).resolve().parents[3]
sha = "435b9ed0ec85294e34c8fb07e8a5224a76eb23fc"
root = base / ("pa2-" + sha[:8])
qa = base / "qa-bdb418b8"
for directory, pin in [(root,sha),(qa,"bdb418b829df78005fb10e30f5ac0ad8ee2d4a7c")]:
    def gitcheck(*args):
        return subprocess.check_output(["git",*args],cwd=directory,text=True).strip()
    if gitcheck("rev-parse","HEAD") != pin or gitcheck("status","--porcelain"):
        raise RuntimeError("Niezgodna kopia")
import subprocess as sp, json, shutil
from playwright.sync_api import sync_playwright,expect
import re
os.environ["BM_TLS_HOST"]="localhost"
os.environ["BM_POSTAC"]=""
os.environ["BM_WIESLAW_WARSZTAT"]="1"
with tempfile.TemporaryDirectory() as home, sync_playwright() as pw:
    tls=Path(home)
    os.environ["BM_TLS_DIR"]=home
    manifest=json.loads((root/"one/alpha/mobile/wydanie.json").read_text(encoding="utf-8"))
    manifest["sha"]=sha
    (tls/"wydanie.json").write_text(json.dumps(manifest),encoding="utf-8")
    os.environ["BM_ONE_ALPHA"]=str(tls/"wydanie.json")
    sp.run([str(Path(os.environ["ProgramFiles"])/"Git/usr/bin/openssl.exe"),"req","-x509","-newkey","ec",
            "-pkeyopt","ec_paramgen_curve:prime256v1","-noenc","-subj","/CN=localhost","-days","1",
            "-addext","subjectAltName=DNS:localhost","-keyout","serwer.key","-out","serwer.pem"],cwd=tls,check=True)
    shutil.copyfile(tls/"serwer.pem",tls/"dom.pem")
    seed=base/"qa-python"/("seed-"+sha[:8])
    os.environ["BM_ZYWE"]=str(shutil.copytree(seed,Path(home)/"studio"))
    js="""
import {brama} from './one/zywe/brama.mjs'
import {createHash,X509Certificate} from 'node:crypto'
import {readFileSync} from 'node:fs'
const pin=createHash('sha256').update(new X509Certificate(readFileSync(process.env.BM_TLS_DIR+'/serwer.pem')).publicKey.export({type:'spki',format:'der'})).digest('base64')
const b=await brama({dom:'localhost',dir:process.env.BM_ZYWE,tlsDir:process.env.BM_TLS_DIR})
console.log(JSON.stringify([b.origin,pin,b.zapros('kasia')]))
for await(const _ of process.stdin)break
await b.zamknij()
"""
    proc=sp.Popen(['node','--import=./one/product-first/para.mjs','--import=./one/product-first/obsada.mjs','--input-type=module','-e',js,'--','--director'],cwd=root,stdin=sp.PIPE,stdout=sp.PIPE,text=True)
    try:
        url,pin,code=json.loads(next(l for l in proc.stdout if l.startswith('["https://localhost:')))
        browser=pw.chromium.launch(executable_path=os.environ["BM_CHROMIUM"],args=['--ignore-certificate-errors-spki-list='+pin])
        page=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
        page.once('dialog',lambda d:d.accept(code))
        page.goto(url+'/para#kasia')
        page.get_by_text('Połącz telefon').click()
        page.wait_for_selector('.osoby article, .pf-view')
        if page.locator('.osoby article').count():
            page.get_by_role('button',name='Wejdź',exact=True).click()
        page.wait_for_selector('.pf-view')
        page.wait_for_function('navigator.serviceWorker.getRegistration().then(r=>!!r?.active)')
        page.clock.install()
        def click(label):
            page.get_by_role("button", name=label, exact=True).filter(visible=True).first.click(timeout=15000)
        def pole(label):
            return page.get_by_label(label,exact=True).filter(visible=True).first
        add = re.compile("^Dodaj( aktywność)?$")
        fields = [("Dystans biegu (km)", "7.31"), ("Czas (minuty)","43")]
        click(add)
        page.once("dialog",lambda d: d.accept() if d.type=="confirm" and "Tylko na własnym" in d.message else d.dismiss())
        click("To moje prywatne urządzenie")
        expect(page.locator("body")).to_contain_text("Ochrona prywatna włączona")
        for label,v in fields:
            pole(label).fill(v)
        expect(page.locator("[data-kopia=tak]").first).to_be_attached()
        click("Sprawdź bieg")
        page.context.set_offline(True)
        click("Zapisz bieg ręczny")
        page.wait_for_timeout(900)
        page.clock.fast_forward(290000)
        page.wait_for_timeout(800)
        page.clock.fast_forward(20000)
        expect(page.locator("body")).to_contain_text("przywróć prywatny szkic")
        page.context.set_offline(False)
        page.reload()
        page.locator(".pf-view").wait_for()
        click(add)
        click("Przywróć mój bieg")
        for label,v in fields:
            expect(pole(label)).to_have_value(v)
        print("Prywatny szkic, 310 s, powrót sieci i odświeżenie: oba pola odzyskane")
        browser.close()
    finally:
        proc.stdin.close()
        proc.wait(timeout=20)
