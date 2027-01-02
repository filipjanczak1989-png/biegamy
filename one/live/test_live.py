"""Zawody i aktualizator bez systemd i bez sieci: python3 one/live/test_live.py"""
import hashlib,io,json,os,sys,tarfile,tempfile,unittest
from datetime import timedelta
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parent));sys.dont_write_bytecode=True
import live as L,zawody as Z
g=lambda hm,d=10:'2027-01-%02dT%s:00+01:00'%(d,hm)
class Zawody(unittest.TestCase):
    def setUp(s):
        t=tempfile.TemporaryDirectory();s.addCleanup(t.cleanup);s.k=Path(t.name);s.e={'id':'bieg','start':g('10:00'),'end':g('15:00'),'finished_at':None};s.p={'enabled':True,'valid_from':g('00:00',1),'valid_until':g('00:00',31),'events':[s.e]}
    def o(s,hm,**k):(s.k/'calendar.json').write_text(json.dumps(s.p));return Z.czytaj(s.k,Z.chwila(g(hm)),bez_zawodow=False,**k)
    def test_dzien_zawodow(s):
        for hm,w in [('08:59','OPEN'),('09:00','PREP'),('09:29','PREP'),('09:30','RACE'),('16:59','RACE')]:s.assertEqual(s.o(hm),w,hm)
        s.e['finished_at']=g('16:00');s.assertEqual([s.o('16:29'),s.o('16:30')],['RACE','OPEN'])
    def test_aktualizacja_patrzy_pol_godziny_naprzod(s):
        n=dict(naprzod=30*Z.MIN);s.assertEqual([s.o('08:29',**n),s.o('08:30',**n),s.o('08:30')],['OPEN','PREP','OPEN'])
    def test_brak_wiedzy_to_postoj(s):
        for t in [None,'{','null','[]','{"enabled":true,"enabled":false}']:
            p=s.k/'calendar.json';p.write_text(t) if t else p.unlink(missing_ok=True);s.assertEqual(Z.czytaj(s.k,Z.chwila(g('08:00')),bez_zawodow=False),'HOLD')
        for pole,v in [('id','*'),('start','2027-01-10T09:00:00'),('end',g('09:00'))]:
            with patch.dict(s.e,{pole:v}):s.assertEqual(s.o('08:00'),'HOLD')
        s.p['valid_until']=g('08:00');s.assertEqual([s.o('07:50'),s.o('08:00')],['RACE','HOLD'])
    def test_maszyna_bez_zawodow_i_stop(s):
        s.assertEqual(Z.czytaj(s.k,bez_zawodow=True),'OPEN');(s.k/'STOP').touch();s.assertEqual(Z.czytaj(s.k,bez_zawodow=True),'HOLD')
    def test_usuniecie_imprezy_nie_odblokuje(s):
        dz=s.k/'dz';dz.mkdir();s.assertEqual(s.o('09:40',dziennik=dz),'RACE');s.p['events']=[];s.assertEqual(s.o('09:41',dziennik=dz),'HOLD')
    def test_zegar_bez_synchronizacji(s):
        (s.k/'calendar.json').write_text(json.dumps(s.p))
        with patch.object(Z.subprocess,'run',return_value=type('R',(),{'stdout':'no','returncode':0})()):s.assertEqual(Z.czytaj(s.k,bez_zawodow=False),'HOLD')
def paczka(seq,zmien=lambda p,r:None,wersja=None):
    w=wersja or '1.5.%d'%seq;sha='%040x'%seq;p={'one/alpha/mobile/wydanie.json':json.dumps({'version':w,'sequence':seq,'database':L.BAZA,'approved':True}).encode(),'wersja.json':json.dumps({'numer':w,'sha':sha}).encode(),L.START:b'//'}
    r={'version':w,'sequence':seq,'sha':sha,'database':dict(L.BAZA),'sumy':{n:hashlib.sha256(b).hexdigest() for n,b in p.items()}};zmien(p,r);p['release.json']=json.dumps(r).encode();o=io.BytesIO()
    with tarfile.open(fileobj=o,mode='w:gz') as t:
        for n,b in p.items():i=tarfile.TarInfo(n);i.size=len(b);t.addfile(i,io.BytesIO(b))
    return o.getvalue()
class Aktualizator(unittest.TestCase):
    def setUp(s):
        t=tempfile.TemporaryDirectory();s.addCleanup(t.cleanup);b=Path(t.name);s.svc=[];s.stan={'zajete':'0','tryb':'OPEN','pada':None,'proba':None}
        for k in ('releases','trial','dane','kopie'):(b/k).mkdir()
        (b/'dane/dziennik').write_text('bieg');m=lambda n,v:s.addCleanup(patch.object(L,n,v).start and patch.object(L,n,v).stop)
        def ready(r,prob=0):
            if s.stan['pada']==r['sequence']:raise RuntimeError('nie wstało')
            return s.stan['zajete']
        def probe(c,k):
            s.assertTrue((Path(k)/'dziennik').exists())
            if s.stan['proba']==L.info(c)['sequence']:raise RuntimeError('próba')
        for n,v in dict(BASE=b,DATA=b/'dane',COPIES=b/'kopie',svc=s.svc.append,dziala=lambda:True,ready=ready,probe=probe).items():
            p=patch.object(L,n,v);p.start();s.addCleanup(p.stop)
        p=patch.object(L.zawody,'zywe',lambda **k:s.stan['tryb']);p.start();s.addCleanup(p.stop)
        p=patch('builtins.print');p.start();s.addCleanup(p.stop);s.b=b;L.link('current',s.daj(30))
    def daj(s,*a,**k):f=s.b/'p.tgz';f.write_bytes(paczka(*a,**k));return L.unpack(f)
    def teraz(s):return L.info(s.b/'current')['sequence']
    def test_droga_i_powrot(s):
        L.activate(s.daj(31));s.assertEqual((s.teraz(),s.svc),(31,['stop','start']));s.assertEqual(len(list((s.b/'kopie').iterdir())),1)
        L.activate((s.b/'previous').resolve(),True);s.assertEqual(s.teraz(),30);s.assertEqual((s.b/'dane/dziennik').read_text(),'bieg')
    def test_czeka_gdy_ktos_pisze_i_przy_zawodach(s):
        n=s.daj(31);s.stan['zajete']='1';s.assertIs(L.activate(n),False);s.stan['zajete']=None;s.assertIs(L.activate(n),False);s.stan.update(zajete='0',tryb='PREP');s.assertIs(L.activate(n),False);s.assertEqual((s.teraz(),s.svc),(30,[]))
    def test_zla_wersja_wraca(s):
        for k in ('proba','pada'):
            s.stan.update({'proba':None,'pada':None,k:31})
            with s.assertRaises(RuntimeError):L.activate(s.daj(31))
            s.assertEqual((s.teraz(),s.svc[-1]),(30,'restart'))
    def test_po_zlej_wersji_zostaje_droga_do_wczesniejszej(s):
        L.activate(s.daj(31));s.stan['pada']=32
        with s.assertRaises(RuntimeError):L.activate(s.daj(32))
        s.stan['pada']=None;L.activate((s.b/'previous').resolve(),True);s.assertEqual(s.teraz(),30)
    def test_paczki_ktorych_nie_wolno_przyjac(s):
        def baza(p,r):r['database']['migration']='nowa'
        def tresc(p,r):p[L.START]=b'zmienione'
        def dodatek(p,r):p['one/x.mjs']=b'x'
        def numer(p,r):r['sha']='f'*40
        def sciezka(p,r):p['../ucieczka']=b'x'
        for z in (baza,tresc,dodatek,numer,sciezka):
            with s.assertRaises(ValueError,msg=z.__name__):s.daj(31,z)
        s.assertEqual(len(list((s.b/'releases').iterdir())),1);s.assertFalse((s.b.parent/'ucieczka').exists())
        with s.assertRaises(ValueError):L.activate(s.daj(30,wersja='1.5.99'))
    def test_zostaje_piec_kopii(s):
        for n in range(31,39):L.activate(s.daj(n))
        s.assertEqual((len(list((s.b/'kopie').iterdir())),s.teraz()),(5,38));s.assertTrue((s.b/'previous').resolve().exists())
if __name__=='__main__':unittest.main()
