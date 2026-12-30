# Buduje laboratoryjne archiwa PMTiles małych regionów z OFICJALNEGO tygodniowego pliku planety OpenFreeMap (dane OpenStreetMap, ODbL; schemat
# OpenMapTiles, CC-BY). Plik planety ma dziesiątki gigabajtów, ale PMTiles czyta się zakresami bajtów: narzędzie pobiera nagłówek, katalogi
# i tylko kafle regionu. To droga, którą OpenFreeMap sam udostępnia do pobierania; publiczna instancja kafli nie jest do tego używana.
# Czcionki (4 pliki Noto Sans) pochodzą z tej samej usługi i są pobierane tylko wtedy, gdy ich nie ma. Wymaga pakietu pmtiles (BSD-3-Clause) z PyPI.
# Poziomy 0–9 obejmują cały świat albo pół kraju i ważą megabajty, więc region zaczyna się od poziomu 10 (pomiar: 19 kafli 0–12 to 3,4 MB,
# z czego poziomy 0–9 to ponad 3 MB). Uruchomienie: python3 zbuduj-region.py <katalog one/mapy/offline> [katalog pamięci podręcznej] [wydanie]
import sys,json,math,gzip,time,hashlib,urllib.request,os
from pmtiles.writer import Writer
from pmtiles.reader import Reader
from pmtiles.tile import zxy_to_tileid,TileType,Compression
KAT=sys.argv[1];PAMIEC=sys.argv[2] if len(sys.argv)>2 else None;OD=10;DOSTAWCA='https://tiles.openfreemap.org';PLANETA='https://btrfs.openfreemap.com';AGENT={'User-Agent':'lab-offline-extract/2','Accept-Encoding':'identity'}
REGIONY=[('poznan-malta','Poznań · Jezioro Maltańskie',(16.90,52.375,17.05,52.430)),('wroclaw-olimpijski','Wrocław · Stadion Olimpijski',(17.04,51.085,17.16,51.145))]
ROZMIARY=[('lekki','Lekki: główne drogi, woda i zieleń',12),('pelny','Pełny: ulice, ścieżki, budynki i nazwy',14)]
ZAKRESY={'ile':0,'bajty':0}
def wez(u,zakres=None):
    for proba in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(u,headers={**AGENT,**({'Range':'bytes=%d-%d'%zakres} if zakres else {})}),timeout=60) as o:
                if zakres and o.status!=206: raise RuntimeError('serwer nie obsługuje zakresów bajtów')
                return o.read()
        except Exception as e:
            if proba==3: raise
            time.sleep(2**proba)
def kafel(lon,lat,z):
    n=2**z;return int((lon+180)/360*n),int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)
# Wydanie: podane albo najnowsze z indeksu plików. Odczyty zakresów są pamiętane, więc katalogi archiwum pobierają się raz.
indeks=wez(PLANETA+'/files.txt').decode().split()
wersja=sys.argv[3] if len(sys.argv)>3 else sorted(l.split('/')[2] for l in indeks if l.startswith('areas/planet/') and l.endswith('/tiles.pmtiles'))[-1]
zrodlo=f'{PLANETA}/areas/planet/{wersja}/tiles.pmtiles';pamiec={}
def bajty(od,dlugosc):
    if (od,dlugosc) not in pamiec:
        pamiec[(od,dlugosc)]=wez(zrodlo,(od,od+dlugosc-1));ZAKRESY['ile']+=1;ZAKRESY['bajty']+=dlugosc;time.sleep(.05)
    return pamiec[(od,dlugosc)]
planeta=Reader(bajty);meta=planeta.metadata()
katalog=[]
for rid,nazwa,(w,s,e,n) in REGIONY:
    kafle={}
    for z in range(OD,15):
        x0,y0=kafel(w,n,z);x1,y1=kafel(e,s,z)
        for x in range(x0,x1+1):
            for y in range(y0,y1+1):
                c=f'{PAMIEC}/{wersja}-{z}-{x}-{y}.pbf' if PAMIEC else None
                if c and os.path.exists(c): b=open(c,'rb').read()
                else:
                    b=planeta.get(z,x,y)
                    if b is None: continue
                    if c: open(c,'wb').write(b)
                if b[:2]==b'\x1f\x8b': b=gzip.decompress(b)
                kafle[(z,x,y)]=b
    for sid,opis,maks in ROZMIARY:
        plik=f'{rid}-{sid}.pmtiles';wyb=sorted(((zxy_to_tileid(z,x,y),b) for (z,x,y),b in kafle.items() if z<=maks))
        with open(f'{KAT}/regiony/{plik}','wb') as f:
            p=Writer(f)
            for tid,b in wyb: p.write_tile(tid,gzip.compress(b,9,mtime=0))
            p.finalize({'tile_type':TileType.MVT,'tile_compression':Compression.GZIP,'min_zoom':OD,'max_zoom':maks,'min_lon_e7':int(w*1e7),'min_lat_e7':int(s*1e7),'max_lon_e7':int(e*1e7),'max_lat_e7':int(n*1e7),
              'center_zoom':min(maks,12),'center_lon_e7':int((w+e)/2*1e7),'center_lat_e7':int((s+n)/2*1e7)},
              {'name':nazwa,'attribution':'© OpenMapTiles, dane © OpenStreetMap','vector_layers':meta.get('vector_layers',[]),'wersjaDanych':wersja})
        tresc=open(f'{KAT}/regiony/{plik}','rb').read()
        # W repozytorium plik leży spakowany (.gz); serwer oddaje go z nagłówkiem content-encoding. Rozmiar i suma w katalogu dotyczą treści rozpakowanej.
        open(f'{KAT}/regiony/{plik}.gz','wb').write(gzip.compress(tresc,9,mtime=0));os.remove(f'{KAT}/regiony/{plik}')
        katalog.append({'id':f'{rid}-{sid}','region':rid,'nazwa':nazwa,'rozmiar':sid,'opis':opis,'plik':plik,'bajty':len(tresc),'sha256':hashlib.sha256(tresc).hexdigest(),'kafli':len(wyb),'zoom':{'od':OD,'do':maks},'poziomy':{str(z):{'kafli':sum(1 for (a,_,_) in kafle if a==z),'bajty':sum(len(gzip.compress(b,9,mtime=0)) for (a,_,_),b in kafle.items() if a==z)} for z in range(OD,maks+1)},'ramka':{'zachod':w,'poludnie':s,'wschod':e,'polnoc':n}})
        print(plik,len(wyb),'kafli',len(tresc),'B')
czcionki=[]
for font in ('Noto Sans Regular','Noto Sans Bold'):
    os.makedirs(f'{KAT}/czcionki/{font}',exist_ok=True)
    for zakres in ('0-255','256-511'):
        cel=f'{KAT}/czcionki/{font}/{zakres}.pbf.gz'
        if os.path.exists(cel):
            b=gzip.decompress(open(cel,'rb').read());czcionki.append({'plik':f'{font}/{zakres}.pbf','bajty':len(b),'sha256':hashlib.sha256(b).hexdigest()});continue
        b=wez(f'{DOSTAWCA}/fonts/{urllib.request.quote(font)}/{zakres}.pbf');time.sleep(.12)
        if b[:2]==b'\x1f\x8b': b=gzip.decompress(b)
        open(f'{KAT}/czcionki/{font}/{zakres}.pbf.gz','wb').write(gzip.compress(b,9,mtime=0));czcionki.append({'plik':f'{font}/{zakres}.pbf','bajty':len(b),'sha256':hashlib.sha256(b).hexdigest()})
json.dump({'kontrakt':'biegamy-mapy-offline-v1','zbudowano':time.strftime('%Y-%m-%d'),'wersjaDanych':wersja,'zrodlo':'oficjalny plik planety OpenFreeMap (schemat OpenMapTiles), dane OpenStreetMap','plikZrodlowy':zrodlo.replace('https://',''),'pobrano':{'zakresow':ZAKRESY['ile'],'bajtow':ZAKRESY['bajty']},
  'licencje':{'dane':'ODbL 1.0, © autorzy OpenStreetMap','schemat':'CC-BY 4.0, © OpenMapTiles','czcionki':'SIL Open Font License 1.1, Noto Sans'},
  'podpis':[{'tekst':'© OpenMapTiles','adres':'https://www.openmaptiles.org/'},{'tekst':'dane © OpenStreetMap','adres':'https://www.openstreetmap.org/copyright'}],
  'czcionki':czcionki,'regiony':katalog},open(f'{KAT}/katalog.json','w'),ensure_ascii=False,indent=1)
