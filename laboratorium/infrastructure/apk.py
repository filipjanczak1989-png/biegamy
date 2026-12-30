"""Przygotowanie prywatnego katalogu z wcześniej podpisanym wydaniem."""
import datetime, hashlib, html, json, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path

def page(m):
    if m:
        v, code, day, notes, sha, cert, api = (html.escape(str(m[k])) for k in
            ('version','code','date','notes','sha256','certificate','api'))
        body=f"""<h1>Native Run {v}</h1><p>Wydanie {code} · {day} · Android 9 lub nowszy (API {api}+)</p>
        <h2>Co się zmieniło</h2><p>{notes}</p>
        <a download href="/NativeRun-{sha}.apk">Pobierz APK ↓</a>
        <h2>SHA-256 pliku</h2><code>{sha}</code>
        <h2>SHA-256 certyfikatu</h2><code>{cert}</code>"""
    else:
        body="<h1>BiegaMy Native Run</h1><p>Brak zatwierdzonego APK. Poczekaj na informację od zespołu.</p>"
    return """<!doctype html><html lang="pl"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>BiegaMy Native Run · Android</title><style>
    body{margin:0 auto;padding:2rem 6%;max-width:35rem;background:#102234;color:#f6faf8;font:17px/1.5 system-ui}
    strong{color:#81eecc;letter-spacing:.1em}h1{line-height:1.1}h2{font-size:1.1rem;margin:1.8rem 0 .4rem}
    a{display:block;text-align:center;padding:1rem;background:#81eecc;color:#102234;border-radius:1rem;font-weight:bold;font-size:1.3rem}
    code{display:block;overflow-wrap:anywhere;background:#20384e;padding:.8rem}li{margin-bottom:.7rem}</style>
    <main><strong>RUSZAMY / PRYWATNY TEST</strong>"""+body+"""
    <h2>Aktualizacja na Samsung Galaxy M12</h2><ol>
    <li>Zakończ trening i sprawdź synchronizację. Zachowaj poprzednią aplikację.</li>
    <li>Włącz tunel TEST. W Chrome pobierz plik. Porównaj sumę i odcisk z informacją od zespołu na drugim kanale.</li>
    <li>Otwórz Pobrane. Jeśli telefon poprosi, w Ustawieniach wyszukaj „Instaluj nieznane aplikacje” i zezwól tylko tej aplikacji, która otwiera plik.</li>
    <li>Przy aktualizacji wybierz „Aktualizuj”. Gdy system zgłosi konflikt lub proponuje nową instalację zamiast aktualizacji, przerwij i zgłoś wersję zespołowi.</li>
    <li>Cofnij zezwolenie. Sprawdź numer wersji i dane. Nie wyłączaj Play Protect.</li></ol></main></html>"""

def verify(path,m):
    def run(*cmd):
        return subprocess.check_output(cmd,text=True,timeout=90)
    digest=hashlib.sha256(path.read_bytes()).hexdigest()
    info=run('aapt','dump','badging',str(path))
    certs=run('apksigner','verify','--verbose','--print-certs',str(path))
    fingerprints=re.findall(r'^Signer #\d+ certificate SHA-256 digest: ([\da-fA-F]+)$',certs,re.M)
    if (digest!=m['sha256'] or len(fingerprints)!=1 or fingerprints[0].lower()!=m['certificate']
        or not re.fullmatch('[a-f0-9]{64}',m['certificate'])
        or 'application-debuggable' in info or 'Android Debug' in certs):
        raise ValueError('Niezgodny podpis, plik lub wariant debug')
    package=re.search(r"^package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'",info,re.M)
    if (not package or package.groups()!=('run.biegamy.bieg.lab',str(m['code']),m['version'])
        or type(m['code']) is not int or m['code']<=0 or m['api']!=28 or "sdkVersion:'28'" not in info.splitlines()
        or not m['notes'].strip()):
        raise ValueError('Niezgodne metadane')
    datetime.date.fromisoformat(m['date'])

def publish(source,manifest):
    base=Path('/srv/ruszamy')
    base.mkdir(mode=0o750,exist_ok=True)
    shutil.chown(base,group='caddy')
    with tempfile.TemporaryDirectory(dir=base) as tmp:
        stage=Path(tmp)
        m=json.loads(Path(manifest).read_text())
        pkg=stage/'input.apk'
        shutil.copyfile(source,pkg)
        if m['certificate']!=Path('/etc/ruszamy-cert.sha256').read_text().strip():
            raise ValueError('Niezatwierdzony certyfikat')
        verify(pkg,m)
        dest=base/str(m['code'])
        if any(int(p.name)>=m['code'] for p in base.iterdir() if p.name.isdigit()):
            raise ValueError('Numer musi wzrosnąć')
        pkg.rename(stage/('NativeRun-'+m['sha256']+'.apk'))
        (stage/'index.html').write_text(page(m))
        for p in stage.iterdir():
            shutil.chown(p,group='caddy')
            p.chmod(0o640)
        shutil.chown(stage,group='caddy')
        stage.chmod(0o750)
        stage.rename(dest)
        link=base/'.next'
        link.symlink_to(dest)
        link.replace(base/'current')

if __name__=='__main__':
    if len(sys.argv)==1: print(page(None))
    else: publish(*sys.argv[1:])
