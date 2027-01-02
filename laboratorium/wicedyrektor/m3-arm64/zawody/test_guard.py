import unittest, tempfile, json
from unittest.mock import patch, Mock
from pathlib import Path
import guard as g
import container as c


def stamp(hm):
    return '2027-01-10T'+hm+':00+01:00'


class Race(unittest.TestCase):
    def setUp(self):
        temp=tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root=Path(temp.name)
        self.policy=json.loads(Path('calendar.example.json').read_text())
        self.policy['enabled']=True
        self.event=self.policy['events'][0]
        self.file=self.root/'calendar.json'

    def at(self,hm):
        self.file.write_text(json.dumps(self.policy))
        return g.read_mode(self.root,g.timestamp(stamp(hm)))

    def test_calendar(self):
        for hm,want in [('08:59','OPEN'),('09:00','PREP'),('09:29','PREP'),
                        ('09:30','RACE'),('10:00','RACE'),('17:00','RACE')]:
            self.assertEqual(self.at(hm),want)
        self.event['finished_at']=stamp('16:00')
        self.assertEqual(self.at('16:29'),'RACE')
        self.assertEqual(self.at('16:30'),'OPEN')
        self.assertEqual(self.at('15:00'),'HOLD')

    def test_early(self):
        self.event['finished_at']=stamp('14:00')
        self.assertEqual(self.at('15:29'),'RACE')
        self.assertEqual(self.at('15:30'),'OPEN')

    def test_overlap(self):
        self.policy['events'].append(dict(self.event,id='b',start=stamp('14:00'),end=stamp('18:00')))
        self.event['finished_at']=stamp('15:00')
        self.assertEqual(self.at('16:00'),'RACE')
        self.policy['events'].reverse()
        self.assertEqual(self.at('16:00'),'RACE')

    def test_change(self):
        self.assertEqual(self.at('08:00'),'OPEN')
        self.event['start']=stamp('08:15')
        self.assertEqual(self.at('08:00'),'RACE')

    def test_no_calendar(self):
        for value in [None,'{','null','{"enabled":true,"enabled":false}','[]']:
            if value:self.file.write_text(value)
            self.assertEqual(g.read_mode(self.root,g.timestamp(stamp('08:00'))),'HOLD')

    def test_stop(self):
        (self.root/'STOP').touch()
        self.assertEqual(self.at('08:00'),'HOLD')

    def test_invalid(self):
        for key,v in [('id','*'),('start','2027-01-10T09:00:00'),('end',stamp('09:30'))]:
            with patch.dict(self.event,{key:v}):
                self.assertEqual(self.at('08:00'),'HOLD')
        self.policy['events']*=2
        self.assertEqual(self.at('08:00'),'HOLD')

    def test_zone(self):
        self.event['start']='2027-01-10T09:00:00+00:00'
        self.assertEqual(self.at('09:30'),'RACE')

    def test_expired(self):
        self.policy['valid_until']=stamp('08:00')
        self.assertEqual(self.at('07:46'),'RACE')
        self.assertEqual(self.at('08:00'),'HOLD')

    def test_clock(self):
        with patch.object(g.subprocess,'run',return_value=Mock(stdout='no')):
            self.assertEqual(g.read_mode(self.root),'HOLD')

    def test_targets(self):
        self.assertEqual(g.commands('PREP'),[])
        self.assertEqual(g.commands('OPEN'),[('start',g.ONE)])
        for state in ('RACE','HOLD'):
            with patch.object(g.subprocess,'run',side_effect=OSError) as run:
                self.assertEqual(g.tick(state),1)
                self.assertEqual([x.args[0][-1] for x in run.call_args_list],
                                 [g.ONE,*g.JOBS,'biegamy-m3-off.service'])

    def test_failed(self):
        for state in ['failed','active','activating','deactivating']:
            with patch.object(g.subprocess,'run',return_value=Mock(stdout=state)) as run:
                g.tick('OPEN')
                self.assertEqual(run.call_count,1)

    def test_ownership(self):
        with patch.object(c,'docker',return_value='[{"Id":"other","Config":{"Labels":{}}}]') as cmd:
            with self.assertRaises(ValueError):c.control('stop','f'*64)
            self.assertEqual(cmd.call_count,1)
            with self.assertRaises(ValueError):c.control('stop','radio')
            self.assertEqual(cmd.call_count,1)

    def test_stop_after_crash(self):
        with patch.object(c,'CONF',self.root),patch.object(c,'identity',return_value={
                'State':{'Running':False,'Status':'exited','ExitCode':137}}):
            with self.assertRaises(RuntimeError):c.control('stop','x')
            self.assertEqual(self.at('08:00'),'HOLD')

    def test_conditions(self):
        for mode in ('OPEN','PREP','HOLD','RACE'):
            with patch.object(g,'read_mode',return_value=mode):
                for gate in ('allow-one','allow-job'):
                    self.assertEqual(g.main([gate])==0,mode=='OPEN')
                self.assertEqual(g.main(['allow-stop'])==0,mode in ('RACE','HOLD'))

    def test_removed_event_and_reboot(self):
        def read(hm):
            self.file.write_text(json.dumps(self.policy))
            return g.read_mode(self.root,g.timestamp(stamp(hm)),ledger=self.root)
        self.assertEqual(read('09:30'),'RACE')
        self.policy['events']=[]
        self.assertEqual(read('10:00'),'HOLD')
        self.event.update(end=stamp('11:00'),finished_at=stamp('11:00'))
        self.policy['events']=[self.event]
        self.assertEqual(read('12:00'),'RACE')
        self.assertEqual(read('15:30'),'OPEN')
        self.policy['events']=[]
        self.assertEqual(read('16:00'),'OPEN')
