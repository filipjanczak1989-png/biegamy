# Buduje laboratoryjne archiwa PMTiles małych regionów z kafli wektorowych OpenFreeMap (dane OpenStreetMap, ODbL; schemat OpenMapTiles, CC-BY).
# To wycinek rzędu stu kafli na region, pobierany powoli i raz. Nie nadaje się do pobierania miast ani krajów: do tego służy oficjalny
# tygodniowy plik planety OpenFreeMap i narzędzie „pmtiles extract”. Wymaga pakietu pmtiles (BSD-3-Clause) z PyPI.
# Poziomy 0–9 obejmują cały świat albo pół kraju i ważą megabajty, więc region zaczyna się od poziomu 10 (pomiar: 19 kafli 0–12 to 3,4 MB,
# z czego poziomy 0–9 to ponad 3 MB). Uruchomienie: python3 zbuduj-region.py <katalog one/mapy/offline> [katalog pamięci podręcznej]
import sys,json,math,gzip,time,hashlib,urllib.request,os
from pmtiles.writer import Writer
from pmtiles.tile import zxy_to_tileid,TileType,Compression
KAT=sys.argv[1];PAMIEC=sys.argv[2] if len(sys.argv)>2 else None;OD=10;DOSTAWCA='https://tiles.openfreemap.org';AGENT={'User-Agent':'lab-offline-extract/1','Accept-Encoding':'identity'}
REGIONY=[('poznan-malta','Poznań · Jezioro Maltańskie',(16.90,52.375,17.05,52.430)),('wroclaw-olimpijski','Wrocław · Stadion Olimpijski',(17.04,51.085,17.16,51.145))]
ROZMIARY=[('lekki','Lekki: główne drogi, woda i zieleń',12),('pelny','Pełny: ulice, ścieżki, budynki i nazwy',14)]
def wez(u):
    for proba in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(u,headers=AGENT),timeout=30) as o: return o.read()
        except Exception as e:
            if proba==3: raise
            time.sleep(2**proba)
def kafel(lon,lat,z):
    n=2**z;return int((lon+180)/360*n),int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)
tj=json.loads(wez(DOSTAWCA+'/planet'));wzor=tj['tiles'][0];wersja=wzor.split('/planet/')[1].split('/')[0]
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
                    b=wez(wzor.format(z=z,x=x,y=y));time.sleep(.12)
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
              {'name':nazwa,'attribution':'© OpenMapTiles, dane © OpenStreetMap','vector_layers':tj['vector_layers'],'wersjaDanych':wersja})
        tresc=open(f'{KAT}/regiony/{plik}','rb').read()
        # W repozytorium plik leży spakowany (.gz); serwer oddaje go z nagłówkiem content-encoding. Rozmiar i suma w katalogu dotyczą treści rozpakowanej.
        open(f'{KAT}/regiony/{plik}.gz','wb').write(gzip.compress(tresc,9,mtime=0));os.remove(f'{KAT}/regiony/{plik}')
        katalog.append({'id':f'{rid}-{sid}','region':rid,'nazwa':nazwa,'rozmiar':sid,'opis':opis,'plik':plik,'bajty':len(tresc),'sha256':hashlib.sha256(tresc).hexdigest(),'kafli':len(wyb),'zoom':{'od':OD,'do':maks},'poziomy':{str(z):{'kafli':sum(1 for (a,_,_) in kafle if a==z),'bajty':sum(len(gzip.compress(b,9,mtime=0)) for (a,_,_),b in kafle.items() if a==z)} for z in range(OD,maks+1)},'ramka':{'zachod':w,'poludnie':s,'wschod':e,'polnoc':n}})
        print(plik,len(wyb),'kafli',len(tresc),'B')
czcionki=[]
for font in ('Noto Sans Regular','Noto Sans Bold'):
    os.makedirs(f'{KAT}/czcionki/{font}',exist_ok=True)
    for zakres in ('0-255','256-511'):
        b=wez(f'{DOSTAWCA}/fonts/{urllib.request.quote(font)}/{zakres}.pbf');time.sleep(.12)
        if b[:2]==b'\x1f\x8b': b=gzip.decompress(b)
        open(f'{KAT}/czcionki/{font}/{zakres}.pbf.gz','wb').write(gzip.compress(b,9,mtime=0));czcionki.append({'plik':f'{font}/{zakres}.pbf','bajty':len(b),'sha256':hashlib.sha256(b).hexdigest()})
json.dump({'kontrakt':'biegamy-mapy-offline-v1','zbudowano':time.strftime('%Y-%m-%d'),'wersjaDanych':wersja,'zrodlo':'kafle wektorowe OpenFreeMap (schemat OpenMapTiles), dane OpenStreetMap',
  'licencje':{'dane':'ODbL 1.0, © autorzy OpenStreetMap','schemat':'CC-BY 4.0, © OpenMapTiles','czcionki':'SIL Open Font License 1.1, Noto Sans'},
  'podpis':[{'tekst':'© OpenMapTiles','adres':'https://www.openmaptiles.org/'},{'tekst':'dane © OpenStreetMap','adres':'https://www.openstreetmap.org/copyright'}],
  'czcionki':czcionki,'regiony':katalog},open(f'{KAT}/katalog.json','w'),ensure_ascii=False,indent=1)
