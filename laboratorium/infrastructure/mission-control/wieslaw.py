"""Laboratorium bez połączeń, tokenów dostępowych i danych użytkowników."""
import asyncio,sys,unittest
from pathlib import Path
from dataclasses import dataclass,replace
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'etap-V'))
from tury import Lab

@dataclass(frozen=True)
class Fragment:
    owner:tuple
    text:str
    local:bool
    scopes:frozenset
    def derive(self,text,*sources):
        allparts=(self,*sources)
        if any(s.owner!=self.owner for s in allparts):raise PermissionError()
        return Fragment(self.owner,text,any(s.local for s in allparts),
                        frozenset.union(*(s.scopes for s in allparts)))

def usage(inp,out,write=0,read=0):
    # nano-USD, zapis 5 min, bez cache dla treści osobowych
    if any(type(x)!=int or x<0 for x in (inp,out,write,read)):raise ValueError()
    return inp*100+out*500+write*125+read*10

class Gate:
    def __init__(self):
        self.lab=Lab(':memory:',(2000000,4000000,1500000,3000000),(10,10))
        self.hold=self.lab.hold
        self.lab.hold=self.reserve
        self.on=False
        self.grants={}
        self.credit=0
    def policy(self,k,*scopes):
        self.lab.cancel(k,'revoke')
        self.grants[k]=frozenset(scopes)
        self.lab.room(k).consent=self.on and 'model' in scopes
    def record(self,k,text,*scopes):
        return Fragment(k,text,not self.lab.room(k).consent,frozenset(scopes))
    def payload(self,k,parts):
        if not self.on or not self.lab.room(k).consent:return []
        return [s.text for s in parts if s.owner==k and not s.local and s.scopes
                and s.scopes<=self.grants[k] and s.scopes<={'sport','memory','model'}]
    def shutdown(self):
        self.on=False
        for k in list(self.lab.rooms):self.policy(k)
    def reserve(self,k,amount,lane):
        used=self.lab.db.execute('select coalesce(sum(charged),0) from ledger').fetchone()[0]
        if (not self.on or not self.lab.room(k).consent or
            lane not in self.grants[k] or used+amount>self.credit):return None
        return self.hold(k,amount,lane)

A=('club','a')
B=('club','b')
class Check(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.g=Gate()
        self.g.on=True
        self.g.credit=5000000
    def test_command(self):
        g=self.g
        g.policy(A,'memory')
        x=g.record(A,'Rubin','memory')
        g.policy(A,'model','memory')
        self.assertEqual(g.payload(A,[x,x.derive('korekta')]),[])
        self.assertEqual(g.payload(A,[replace(x,local=False)]),['Rubin'])
    def test_plan(self):
        g=self.g
        for enabled in (True,False):
            g.policy(A,'model','memory',*(['sport'] if enabled else []))
            x=g.record(A,'9km','sport')
            mixed=x.derive('historia',g.record(A,'jazz','memory'))
            self.assertEqual(bool(g.payload(A,[mixed])),enabled)
            g.policy(A,'model','memory')
            self.assertEqual(g.payload(A,[mixed,mixed.derive('skrót'),x]),[])
            g.policy(B,'model','memory','sport')
            self.assertEqual(g.payload(B,[mixed]),[])
    def test_cost(self):
        g=self.g
        for k in (A,B):g.policy(k,'model','chat','reader')
        self.assertEqual(usage(100,50,2,3),35280)
        with self.assertRaises(ValueError):usage(-1,0)
        rid=g.reserve(A,1200000,'chat')
        self.assertTrue(rid)
        self.assertFalse(g.reserve(A,400000,'reader'))
        self.assertFalse(g.reserve(B,900000,'reader'))
        self.assertTrue(g.lab.transition(rid,A,'held','sent'))
        self.assertFalse(g.lab.transition(rid,B,'sent','settled',1))
        self.assertTrue(g.lab.transition(rid,A,'sent','settled',usage(100,50)))
        self.assertFalse(g.lab.transition(rid,A,'sent','settled',1))
        g.credit=35000
        self.assertFalse(g.reserve(B,1,'reader'))
        self.assertEqual(g.lab.db.execute('select sum(charged) from ledger').fetchone()[0],35000)
    async def test_switch(self):
        g=self.g
        g.policy(A,'model','chat')
        entered=asyncio.Event()
        async def watch():return 'clear'
        async def model(t):
            entered.set()
            await asyncio.Event().wait()
        t=asyncio.create_task(g.lab.turn(A,'lab',watch,model,1000))
        await asyncio.wait_for(entered.wait(),1)
        g.shutdown()
        self.assertIsNone(await t)
        self.assertFalse(g.reserve(A,100,'chat'))
        self.assertEqual(g.lab.db.execute('select phase,charged from ledger').fetchone(),('unknown',1000))
        self.assertFalse(g.lab.room(A).history)
if __name__=='__main__':unittest.main()
