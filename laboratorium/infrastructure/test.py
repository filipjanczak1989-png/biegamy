"""Lokalny Caddy, bez modyfikacji zaufanych CA systemu, z atrapą backendu."""
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
import tempfile, subprocess, os, threading, time, json, sqlite3, sys
from unittest.mock import patch
from apk import page, verify
import hashlib

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header('Content-Security-Policy','default-src http://127.0.0.1:8291')
        self.end_headers()
        self.wfile.write((self.headers['Host']+' '+str(self.headers.get('Origin'))).encode())
    do_POST=do_GET
    def log_message(self,*a): pass

def check():
    for name in ['deploy.sh','vpn.sh']:
        subprocess.run(['bash','-n',name],check=True)
    subprocess.run(['caddy','validate','--config','Caddyfile'],check=True)
    with tempfile.TemporaryDirectory() as d:
        os.environ.update(HOME=d,XDG_DATA_HOME=d,XDG_CONFIG_HOME=d)
        root=Path(d)
        # Zanik procesu w trakcie transakcji i limit stron na odrębnej bazie.
        db=sqlite3.connect(root/'tmp.db')
        db.execute('create table t(x)')
        subprocess.run([sys.executable,'-c',"import os,sqlite3; db=sqlite3.connect('tmp.db'); db.execute('insert into t values(1)'); os._exit(9)"],cwd=d,check=False)
        assert not db.execute('select * from t').fetchall()
        db.execute('pragma max_page_count=2')
        try: db.execute('insert into t values(zeroblob(100000))')
        except sqlite3.OperationalError as e: assert e.sqlite_errorcode==sqlite3.SQLITE_FULL
        else: raise AssertionError('Brak SQLITE_FULL')
        assert db.execute('pragma integrity_check').fetchone()==('ok',)
        db.close()
        assert 'href=' not in page(None)
        data=b'fixture'
        sha=hashlib.sha256(data).hexdigest()
        cert='1'*64
        m=dict(version='1.0',code=42,api=28,notes='<script>',date='2026-01-01',sha256=sha,certificate=cert)
        file=root/('NativeRun-'+sha+'.apk')
        file.write_bytes(data)
        assert '<script>' not in page(m)
        (root/'index.html').write_text(page(m))
        def fake(*a):
            return patch('subprocess.check_output',side_effect=["package: name='run.biegamy.bieg.lab' versionCode='42' versionName='1.0'\nsdkVersion:'28'",'Signer #1 certificate SHA-256 digest: '+cert])
        with fake(): verify(file,m)
        for key in ['certificate','sha256','code','api']:
            with fake():
                try: verify(file,{**m,key:0})
                except ValueError: pass
                else: raise AssertionError(key)
        srv=HTTPServer(('127.0.0.1',0),Handler)
        threading.Thread(target=srv.serve_forever,daemon=True).start()
        backend='127.0.0.1:'+str(srv.server_port)
        conf=Path('Caddyfile').read_text().replace('admin off','admin off\n\tskip_install_trust\n\tlocal_certs\n\tauto_https disable_redirects\n\tdefault_bind 127.0.0.1')
        for host in ['one','apk']:
            conf=conf.replace(host+'.ruszamy.fun {',host+'.ruszamy.fun:18443 {')
        conf=conf.replace('10.77.0.2','127.0.0.1').replace('/srv/ruszamy/current',d).replace('127.0.0.1:8291 {',backend+' {').replace('127.0.0.1:8292',backend)
        cfg=root/'Caddyfile'
        cfg.write_text(conf)
        proxy=subprocess.Popen(['caddy','run','--config',str(cfg)],stderr=open(root/'log','w'))
        def call(status,path='/',host='one',src='127.0.0.1',args=()):
            h=host+'.ruszamy.fun'
            r=subprocess.run(['curl','-ski','--noproxy','*','--max-time','3','--interface',src,'--resolve',h+':18443:127.0.0.1','https://'+h+':18443'+path,*args],capture_output=True,text=True)
            assert str(status)==r.stdout.split(' ')[1:2][0],r.stdout[:140]
            return r.stdout
        try:
            time.sleep(1)
            assert proxy.poll() is None,(root/'log').read_text()
            for h in ['one','apk']:
                call(403,host=h,src='127.0.0.2',args=['-H','X-Forwarded-For: 10.77.0.2'])
                call(405,host=h,args=['-X','DELETE'])
            mobile='/v1/bieg-z-telefonu'
            post=['-H','Content-Type: application/json','-d','{}']
            assert call(200,mobile,args=post).endswith('127.0.0.1:8291 None')
            call(403,mobile,args=post+['-H','Origin: https://one.ruszamy.fun'])
            call(403,mobile,args=['-d','{}'])
            call(403,'/v1',args=['-d','{}'])
            call(403,'/v1',args=['-d','{}','-H','Origin: https://other.invalid'])
            assert call(200,'/v1',args=['-d','{}','-H','Origin: https://one.ruszamy.fun']).endswith('127.0.0.1:8291 http://127.0.0.1:8291')
            assert 'default-src https://one.ruszamy.fun' in call(200)
            call(404,'/szczegoly')
            call(404,'/v1/zegarek')
            call(200,'/zdrowie')
            call(403,'/zdrowie',src='127.0.0.2')
            assert 'Pobierz APK' in call(200,host='apk')
            assert 'attachment' in call(200,'/'+file.name,'apk')
            call(404,'/log','apk')
            srv.shutdown()
            srv.server_close()
            call(502)
        finally:
            proxy.terminate()
            proxy.wait(timeout=10)
    print('PASS SQLite, APK (atrapa), HTTPS, dostęp, Origin, CSP, awaria usługi')
if __name__=='__main__':
    if not __debug__: sys.exit('Wyłącz optymalizację')
    check()
