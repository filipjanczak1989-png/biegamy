from gate import Gate
from tempfile import TemporaryDirectory
import unittest

class Turns(unittest.TestCase):
    def setUp(self):
        d=TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.path=d.name+'/lab'
        self.g=g=Gate(self.path,40,30)
        g.consent('org','f',1,True)
        self.a=g.connect('org','f','s')
        self.t=('org','f','s',self.a,'turn',1)
    def tearDown(self):
        self.g.db.close()
    def test_reader(self):
        g=self.g
        for peer in (False,True):
            for i in range(3):
                t=self.t[:4]+(str((peer,i)),1)
                n=g.prepare(t,'reader',5,0)
                self.assertTrue(g.ack(self.a,t,'reader',n,0))
                b=g.connect('org','f','s') if peer else None
                g.stop(t)
                self.assertFalse(g.receipt(n,2))
                self.assertIsNone(g.prepare(t,'chat',10,.35))
                self.assertFalse(g.ack(b,t,'chat',n,.35))
        self.assertEqual(g.used(),12)
    def test_selective_offline_no_stop_received(self):
        # Czytnik kończy pracę. A nadal ma kanał, lecz nie wysyła STOP ani ACK.
        g=self.g
        for peer in (False,True):
            for i in range(3):
                now=(i+3*peer)*4
                t=self.t[:4]+(str(now),1)
                n=g.prepare(t,'reader',3,now)
                self.assertTrue(g.ack(self.a,t,'reader',n,now))
                b=g.connect(*t[:3]) if peer else None
                self.assertTrue(g.receipt(n,1))
                challenge=g.prepare(t,'chat',10,now+.35)
                self.assertIsNotNone(challenge)
                self.assertFalse(g.ack(b,t,'chat',challenge,now+.4))
                self.assertFalse(g.ack(self.a,t,'chat',challenge,now+3))
        self.assertEqual(g.used(),6)
        self.assertEqual(g.db.execute("SELECT COUNT(*) FROM calls WHERE leg='chat' AND state='stop'").fetchone()[0],6)
    def test_scope_and_retry(self):
        g,t=self.g,self.t
        n=g.prepare(t,'chat',20,0)
        self.assertIsNone(g.prepare(t,'chat',5,0))
        self.assertFalse(g.ack(g.connect(*t[:3]),t,'chat',n,1))
        for i in range(6):
            other=list(t);other[i]='other'
            self.assertFalse(g.ack(self.a,other,'chat',n,1))
        self.assertFalse(g.ack(self.a,t,'reader',n,1))
        self.assertTrue(g.ack(self.a,t,'chat',n,1))
        self.assertFalse(g.ack(self.a,t,'chat',n,1))
        g.stop(t)
        self.assertEqual(g.used(),20)
        self.assertFalse(g.receipt(n,9))
        self.assertFalse(g.receipt(n,2))
        self.assertEqual(g.used(),9)
    def test_timeout(self):
        g,t=self.g,self.t
        n=g.prepare(t,'chat',20,0)
        self.assertFalse(g.ack(self.a,t,'chat',n,2))
        self.assertEqual(g.used(),0)
        g.stop(t)
        self.assertIsNone(g.prepare(t,'reader',5,3))
    def test_revoke(self):
        g,t=self.g,self.t
        n=g.prepare(t,'chat',20,0)
        g.consent(*t[:2],2,False)
        g.consent(*t[:2],1,True)
        g.consent(*t[:2],3,True)
        self.assertFalse(g.ack(self.a,t,'chat',n,1))
        self.assertIsNone(g.prepare(t,'reader',5,1))
        self.assertEqual(g.used(),0)
    def test_loss(self):
        g,t=self.g,self.t
        n=g.prepare(t,'chat',20,0)
        g.lost(self.a)
        self.assertFalse(g.ack(self.a,t,'chat',n,1))
        self.assertEqual(g.used(),0)
    def test_limits_restart(self):
        g,t=self.g,self.t
        n=g.prepare(t,'reader',20,0)
        self.assertTrue(g.ack(self.a,t,'reader',n,0))
        self.assertIsNone(g.prepare(t,'chat',11,0))
        g.consent('org','k',1,True)
        k=('org','k','s',g.connect('org','k','s'),'turn',1)
        self.assertIsNone(g.prepare(k,'chat',21,0))
        m=g.prepare(k,'chat',20,0)
        self.assertEqual(g.used(),40)
        g.db.close()
        self.g=g=Gate(self.path,40,30)
        self.assertFalse(g.ack(k[3],k,'chat',m,1))
        self.assertEqual(g.used(),20)
        self.assertFalse(g.receipt(n,11))
        self.assertEqual(g.used(),11)
    def test_off(self):
        g,t=self.g,self.t
        n=g.prepare(t,'chat',20,0)
        g.off()
        self.assertFalse(g.ack(self.a,t,'chat',n,1))
        self.assertIsNone(g.prepare(t,'reader',5,1))

if __name__=='__main__':unittest.main()
