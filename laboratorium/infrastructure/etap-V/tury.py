"""Model laboratoryjny. Jeden koordynator, syntetyczne identyfikatory, zero sieci."""
import asyncio, sqlite3, uuid
from dataclasses import dataclass,field
from datetime import datetime,timezone

@dataclass
class Session:
    generation:int=0
    consent:bool=False
    alarm:bool=False
    history:list=field(default_factory=list)
    tasks:set=field(default_factory=set)

class Lab:
    def __init__(self,path,limits=(0,0,0,0),calls=(0,0)):
        self.rooms={}
        self.observers=set()
        self.limits=limits
        self.calls=dict(zip(("chat","reader"),calls))
        self.db=sqlite3.connect(path)
        # Bez treści. Po awarii wyłącznie pewne niewysłane rezerwacje podlegają zwolnieniu.
        with self.db:
            self.db.execute("""CREATE TABLE IF NOT EXISTS ledger
                (id TEXT PRIMARY KEY, org TEXT, account TEXT, day TEXT, phase TEXT, ceiling INTEGER, charged INTEGER, lane TEXT)""")
            self.db.execute("UPDATE ledger SET phase='released',charged=0 WHERE phase='held'")
            self.db.execute("UPDATE ledger SET phase='unknown' WHERE phase='sent'")
    def room(self,key):
        if not isinstance(key,tuple) or len(key)!=2 or not all(type(x)==str and x for x in key):raise ValueError()
        return self.rooms.setdefault(key,Session())
    def cancel(self,key,event):
        if event not in ('revoke','forget','stop','interrupt','alert','switch','logout'): raise ValueError()
        s=self.room(key)
        s.generation+=1
        if event in ('revoke','switch','logout'):s.consent=False
        if event in ('revoke','forget','switch','logout','alert'):s.history.clear()
        if event=='alert':s.alarm=True
        for t in list(s.tasks): t.cancel()
    def hold(self,key,ceiling,lane="chat"):
        if lane not in self.calls or type(self.calls[lane])!=int:return None
        if type(ceiling)!=int or ceiling<=0 or len(self.limits)!=4 or not all(type(x)==int and x>0 for x in self.limits):return None
        day=datetime.now(timezone.utc).date().isoformat()
        with self.db:
            self.db.execute('BEGIN IMMEDIATE')
            count=self.db.execute("SELECT COUNT(*) FROM ledger WHERE day=? AND lane=? AND phase!='released'",(day,lane)).fetchone()[0]
            if count>=self.calls[lane]:return None
            for cap,(cond,args) in zip(self.limits,[('day=?',(day,)),('substr(day,1,7)=?',(day[:7],)),
                    ('day=? AND org=? AND account=?',(day,*key)),('substr(day,1,7)=? AND org=? AND account=?',(day[:7],*key))]):
                spent=self.db.execute('SELECT coalesce(sum(charged),0) FROM ledger WHERE '+cond,args).fetchone()[0]
                if spent+ceiling>cap:return None
            rid=uuid.uuid4().hex
            self.db.execute("INSERT INTO ledger VALUES(?,?,?,?,'held',?,?,?)",(rid,*key,day,ceiling,ceiling,lane))
            return rid
    def transition(self,rid,key,old,new,amount=None):
        if (old,new) not in [('held','sent'),('held','released'),('sent','unknown'),('sent','settled'),('unknown','settled')]:
            raise ValueError()
        if new=='released':amount=0
        elif new=='settled':
            if type(amount)!=int or amount<0:raise ValueError()
        else:amount=None
        with self.db:
            n=self.db.execute("""UPDATE ledger SET phase=?, charged=coalesce(?,charged)
              WHERE id=? AND org=? AND account=? AND phase=? AND coalesce(?,0)<=ceiling""",
              (new,amount,rid,*key,old,amount)).rowcount
            return n==1
    async def turn(self,key,text,reader,adapter,ceiling,ready=None,lane="chat"):
        # Zakładamy uwierzytelniony klucz z serwera, tylko jedną turę na pokój.
        s=self.room(key)
        if not s.consent or s.alarm or s.tasks:return None
        s.generation+=1
        version=s.generation
        def alive():return s.generation==version and s.consent and not s.alarm
        # Czytnik bezpieczeństwa lokalny. Nie wolno zgubić opóźnionego alarmu.
        async def watch():
            try:decision=await reader()
            except Exception:return None
            if decision=='danger':self.cancel(key,'alert')
            return decision
        task=asyncio.current_task()
        s.tasks.add(task)
        rid=None
        sent=False
        try:
            signal=asyncio.create_task(watch())
            self.observers.add(signal)
            signal.add_done_callback(self.observers.discard)
            decision=await asyncio.shield(signal)
            if decision!='clear' or not alive():return None
            rid=self.hold(key,ceiling,lane)
            if not rid:return None
            if ready:await ready()
            if not alive():return None
            if not self.transition(rid,key,'held','sent'):raise RuntimeError()
            sent=True
            # Brak await pomiędzy ostatecznym sprawdzeniem i przekazaniem do transportu.
            answer,cost=await adapter(text)
            if not self.transition(rid,key,'sent','settled',cost):raise ValueError()
            if not alive():return None
            s.history.append((text,answer))
            return answer
        except asyncio.CancelledError:
            return None
        finally:
            s.tasks.discard(task)
            if sent:self.transition(rid,key,'sent','unknown')
            elif rid:self.transition(rid,key,'held','released')
