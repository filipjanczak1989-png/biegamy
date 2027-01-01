"""Lokalny serwer wyłącznie statycznych składników z jawnej listy."""
import http.server,os,webbrowser
from pathlib import Path
here=Path(__file__).resolve().parent
one=here.parents[1]
includes=['przebieg.mjs','lapy.mjs','polskie-pola.mjs','polski.mjs']+['mapy/'+n+'.mjs' for n in 'analiza geometria mapa prywatnosc przestrzen zrodla telefon silnik-v1 walidacja-v1'.split()]+['mapy/mapa.css']+['mapy/opowiesc/'+n for n in 'lab.mjs telefon.mjs widok.mjs dopasuj.mjs os.mjs scenariusze.mjs index.html widok.css'.split()]
class Handler(http.server.BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.headers.get('Host') not in ['127.0.0.1:'+str(self.server.server_port),'localhost:'+str(self.server.server_port)]:return self.send_error(403)
  f=self.path[1:]
  if f not in includes:return self.send_error(404)
  data=(one/f).read_bytes()
  self.send_response(200)
  self.send_header('Content-Type',{'mjs':'text/javascript','html':'text/html','css':'text/css'}[f.split('.')[-1]]+'; charset=utf-8')
  self.send_header('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'")
  self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
def server():
 s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
 return s,'http://127.0.0.1:'+str(s.server_port)+'/mapy/opowiesc/index.html'
if __name__=='__main__':
 s,url=server();print(url,flush=True)
 if not os.getenv('BEZ_OKNA'):webbrowser.open(url)
 s.serve_forever()
