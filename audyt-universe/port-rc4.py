"""Próba renderera w repozytorium wskazanym przez bieżący katalog."""
import os, subprocess
from playwright.sync_api import sync_playwright

server = """import {serwer} from './one/world/serwer.mjs'
const s=serwer().listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+s.address().port))
process.stdin.resume()
process.stdin.on('end',()=>s.close())"""
probe = """async wspolny=>{
 const {gra,kadr,petla}=await import('./gra.mjs')
 const {krajobraz}=await import('./swiat.mjs')
 const c=document.querySelector('canvas'), g=gra()
 let w=krajobraz(c)
 const wymagane=['wybierz','przygotuj','rysuj','gotowa','jakosc','pora','rozmiar','zwolnij','info']
 if(wspolny) wymagane.push('szlak')
 const braki=wymagane.filter(k=>typeof w[k]!=='function')
 if(wspolny&&(!w.opcje||!['kamera','pogoda','trener','stabilna'].every(k=>k in w.opcje)))braki.push('opcje')
 if(typeof kadr!=='function')braki.push('kadr')
 if(braki.length)throw Error('Brak portów '+braki)
 const stan=JSON.stringify(g.s), wyniki=[]
 const sprawdz=(ok,opis)=>{if(!ok)throw Error(opis)}
 sprawdz(petla===800,'długość sektora')
 for(const id of ['polska','iten','gory','morze','miasto','stadion','polska']){
   const poprzedni=c.dataset.trasa
   w.przygotuj(id)
   w.przygotuj(id)
   sprawdz(c.dataset.trasa===poprzedni,'przedwczesna zmiana')
   w=w.wybierz(id)
   sprawdz(c.dataset.trasa===id && wymagane.every(k=>typeof w[k]==='function'),'sektor '+id)
   w.jakosc('Potato')
   w.rozmiar()
   const f=kadr(g,'klub')
   sprawdz(Object.isFrozen(f)&&Object.isFrozen(f.s)&&f.s!==g.s,'mutowalny stan')
   const z=f.naTrasie(2)
   z.m=-999
   sprawdz(g.naTrasie(2).m!==-999,'referencja do przeszkody')
   w.rysuj(f,0)
   sprawdz(JSON.stringify(g.s)===stan,'rysowanie zmienia grę')
   const {textures,geometries,wywolania}=w.info()
   sprawdz(wywolania>0 && geometries>0 && Number.isFinite(textures),'brak pomiaru')
   wyniki.push({id,textures,geometries,wywolania})
 }
 w.zwolnij()
 return wyniki
}"""
with subprocess.Popen(['node','--input-type=module','-e',server],stdin=subprocess.PIPE,
                      stdout=subprocess.PIPE,text=True) as host:
    url=host.stdout.readline().strip()
    try:
        with sync_playwright() as pw:
            b=pw.chromium.launch(executable_path=os.environ['BM_CHROMIUM'],headless=True)
            page=b.new_page()
            def route(r):
                if r.request.url==url+'/':
                    r.fulfill(content_type='text/html',body='<canvas style="width:420px;height:340px"></canvas>')
                elif r.request.url.startswith(url+'/'):
                    r.continue_()
                else:
                    r.abort()
            page.route('**/*',route)
            page.goto(url)
            print(page.evaluate(probe,os.environ.get('RC4')=='1'))
            b.close()
    finally:
        host.stdin.close()
