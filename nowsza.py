# Zmyślone wydanie 1.9.99: ten sam kod z innym numerem. Służy wyłącznie próbie aktualizacji.
import sys,json,hashlib,zipfile
zr,cel=sys.argv[1:];z=zipfile.ZipFile(zr);w=zipfile.ZipFile(cel,'w',zipfile.ZIP_DEFLATED,compresslevel=1);sumy=None
for i in z.infolist():
  if '/wersje/' not in i.filename:continue
  g,r=i.filename.split('/wersje/');nr,plik=r.split('/',1);b=z.read(i)
  if plik=='wersja.json':o=json.loads(b);o['numer']='1.9.99';b=json.dumps(o).encode();nowa=hashlib.sha256(b).hexdigest()
  if plik=='sumy.json':sumy=json.loads(b);continue
  w.writestr(g+'/wersje/1.9.99/'+plik,b)
sumy['wersja.json']=nowa;w.writestr(g+'/wersje/1.9.99/sumy.json',json.dumps(sumy));w.close()
