import asyncio,unittest,sys,tempfile
from pathlib import Path
from datetime import datetime,timedelta,timezone
sys.path.insert(0,str(Path(__file__).resolve().parent))
import okno,tury

class Window(unittest.TestCase):
    def setUp(self):
        self.start=datetime(2026,1,1,tzinfo=timezone.utc)
        self.rows=[dict(zip(okno.KEYS,[(self.start+timedelta(minutes=5*i)).strftime('%Y-%m-%dT%H:%M:%SZ'),
            8,30,1,1500000000,0,100,1,0,0,0,0,int(i==2),1,1])) for i in range(7*288)]
    def calc(self):return okno.assess(self.rows,self.start,300)
    def test_metrics(self):
        self.assertEqual(self.calc()['worst']['net_p95'],40)
        self.assertEqual(self.calc()['review'],[])
        for r in self.rows[-15:]:r['cpu_pct']=41
        self.assertIn('CPU',self.calc()['review'])
        self.rows[0]['oom_delta']=1
        self.assertIn('OOM',self.calc()['review'])
    def test_gaps(self):
        self.rows.pop(2)
        r=self.calc()
        self.assertIsNone(r['worst'])
        self.assertEqual(r['days'][0]['gaps_utc'],[['00:10',300]])
        self.assertIn('brak jednoczesnego szczytu',r['review'])
        self.rows.append(self.rows[0])
        with self.assertRaises(ValueError):self.calc()
    def test_missing(self):
        for v in ['','nan',-1,101]:
            self.rows[0]['cpu_pct']=v
            with self.assertRaises(ValueError):self.calc()

A=('org1','a')
B=('org2','a')
C=('org1','b')
async def clear():return 'clear'
async def answer(text):return 'ok',3
class Turns(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.db=tury.Lab(':memory:',(500,500,500,500),(100,100))
        for key in [A,B,C]:self.db.room(key).consent=True
    def tearDown(self):self.db.db.close()
    def rows(self):return self.db.db.execute('select id,phase,charged from ledger').fetchall()
    async def test_reader(self):
        for event in ('revoke','forget','stop','interrupt','logout','switch','alert'):
            s=self.db.room(A);s.consent=True
            begin=asyncio.Event();end=asyncio.Event()
            async def reader():
                begin.set();await end.wait();return 'clear'
            t=asyncio.create_task(self.db.turn(A,'secret',reader,answer,10))
            await begin.wait();self.db.cancel(A,event)
            self.assertIsNone(await asyncio.wait_for(t,1))
            s.consent=True
            end.set();await asyncio.sleep(0)
            self.assertEqual((self.rows(),s.history),([],[]))
        self.assertTrue(s.alarm)
    async def test_late_alarm(self):
        begin=asyncio.Event();end=asyncio.Event()
        async def late():
            begin.set();await end.wait();return 'danger'
        t=asyncio.create_task(self.db.turn(A,'x',late,answer,10))
        await begin.wait();self.db.cancel(A,'forget');await t
        end.set();await asyncio.gather(*self.db.observers)
        self.assertTrue(self.db.room(A).alarm)
        self.assertFalse(self.db.room(B).alarm)
    async def test_queue(self):
        start=asyncio.Event()
        async def queue():start.set();await asyncio.Event().wait()
        t=asyncio.create_task(self.db.turn(A,'secret',clear,answer,10,queue))
        await start.wait();self.db.cancel(A,'revoke');await t
        rid,phase,n=self.rows()[0]
        self.assertEqual((phase,n),('released',0))
        self.assertFalse(self.db.transition(rid,A,'held','released'))
    async def test_sent(self):
        start=asyncio.Event()
        async def slow(x):start.set();await asyncio.Event().wait()
        t=asyncio.create_task(self.db.turn(A,'x',clear,slow,10))
        await start.wait();self.db.cancel(A,'stop');await t
        rid,phase,n=self.rows()[0]
        self.assertEqual((phase,n),('unknown',10))
        for k in (B,C):self.assertFalse(self.db.transition(rid,k,'unknown','settled',4))
        self.assertTrue(self.db.transition(rid,A,'unknown','settled',4))
        self.assertFalse(self.db.transition(rid,A,'unknown','settled',4))
        self.assertEqual(self.rows()[0][2],4)
    async def test_late_answer(self):
        start=asyncio.Event()
        async def ignores(x):
            start.set()
            try:await asyncio.Event().wait()
            except asyncio.CancelledError:return 'late',5
        t=asyncio.create_task(self.db.turn(A,'secret',clear,ignores,10))
        await start.wait();self.db.cancel(A,'forget')
        self.assertIsNone(await t)
        self.assertEqual(self.rows()[0][1:],('settled',5))
        self.assertFalse(self.db.room(A).history)
        self.assertNotIn('secret',str(list(self.db.db.iterdump())))
    async def test_isolation(self):
        for k in (A,B,C):self.assertEqual(await self.db.turn(k,k[0],clear,answer,10),'ok')
        self.db.cancel(A,'interrupt');self.assertTrue(self.db.room(A).history)
        self.db.cancel(A,'revoke')
        self.assertFalse(self.db.room(A).history)
        self.assertIsNone(await self.db.turn(A,'x',clear,answer,10))
        for k in (B,C):self.assertEqual(len(self.db.room(k).history),1)
    async def test_lanes(self):
        self.db.calls=dict(chat=1,reader=1)
        self.db.limits=(20,20,20,20)
        self.assertTrue(self.db.hold(A,10))
        self.assertIsNone(self.db.hold(A,1))
        self.assertIsNone(self.db.hold(B,11,'reader'))
        self.assertTrue(self.db.hold(B,10,'reader'))
        self.assertEqual(len(self.rows()),2)
    async def test_restart(self):
        with tempfile.TemporaryDirectory() as d:
            f=Path(d)/'db'
            lab=tury.Lab(f);self.assertIsNone(lab.hold(A,10))
            lab.calls=dict(chat=100,reader=100)
            lab.limits=(20,20,20,20)
            lab.hold(A,10);r=lab.hold(A,10)
            self.assertIsNone(lab.hold(A,1))
            lab.transition(r,A,'held','sent')
            lab.db.close()
            lab=tury.Lab(f)
            self.assertEqual(lab.db.execute('select phase,charged from ledger order by rowid').fetchall(),[('released',0),('unknown',10)])
            self.assertFalse(lab.room(A).consent)
            lab.db.close()

class Release(unittest.TestCase):
    def test_gate(self):
        import nominacja as v
        sha='a'*40
        row=dict(sha=sha,wersja='1.4.6',galaz=v.BRANCH,sekwencja=23,stan='kandydat')
        registry=dict(kandydat=sha,wydania=[row])
        v.gate(sha,sha,registry)
        with self.assertRaises(ValueError):v.gate(sha,'b'*40,registry)
        with self.assertRaises(ValueError):v.gate(sha,sha,{**registry,'kandydat':v.OLD})
        for change in (dict(sekwencja=22),dict(stan='wycofany'),dict(wersja='1.4.5')):
            with self.assertRaises(ValueError):v.gate(sha,sha,dict(kandydat=sha,wydania=[{**row,**change}]))

if __name__=='__main__':unittest.main()
