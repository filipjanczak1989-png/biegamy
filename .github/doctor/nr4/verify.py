import unittest,tempfile,shutil,threading,functools,http.server
from playwright.sync_api import sync_playwright
from decisions import *
E=A/'evidence'
class Verify(unittest.TestCase):
    def test_matrix(self):
        rows=decisions(E,run.BASE)
        self.assertEqual(len(rows),453)
        self.assertTrue(all(a[0]==b[0] and a[1]==b[1] for a,b in zip(rows,source_rows())))
        self.assertFalse(any(row[2]=='PASS' and row[3] in ('historyczna','grupowa') for row in rows))
        self.assertEqual(sum(r[2]=='BLOCK' for r in rows),17)
    def test_corruption(self):
        with tempfile.TemporaryDirectory() as d:
            copy=Path(d)/'copy'
            shutil.copytree(E,copy)
            for name in ['extra/life.txt','base/trust/date.log','base/rc19/sesje.log','base/alarm.txt','base/results.json','scope23.json','base/macierz.csv']:
                p=copy/name
                old=p.read_bytes()
                p.write_bytes(old+b' ')
                with self.assertRaises(ValueError):bind(copy,run.BASE)
                p.write_bytes(old)
            with self.assertRaises(ValueError):bind(copy,'a'*40)
            with self.assertRaises(ValueError):run.qualify({'schema':1,'kandydat':run.BASE},run.BASE)
    def test_zero_and_truncation(self):
        log=(E/'extra/scale.txt').read_text()
        for bad in [log.replace('TEAM-12 ','TEAM-13 '),log.split('ℹ tests')[0],log.replace('skipped 0','skipped 1'),log.replace('cancelled 0','cancelled 1')]:
            with self.assertRaises(ValueError):named(bad,0,SPECIAL['scale'])
        with self.assertRaises(ValueError):named(log,-9,SPECIAL['scale'])
    def test_ledger(self):
        with tempfile.TemporaryDirectory() as d:
            copy=Path(d)/'copy'
            shutil.copytree(E/'base',copy)
            f=copy/'trust/deletion4.log'
            text=f.read_text()
            self.assertIn('"actual":4257',text)
            f.write_text(text.replace('"actual":4257','"actual":4258',1))
            self.assertEqual(dict((k,s) for k,_,s,_ in balances.balances(copy))['deletion4'],'BLOCK')
            f.write_text(text.replace('{"revoke":','{"drop":0,"revoke":',1).splitlines()[0])
            self.assertEqual(dict((k,s) for k,_,s,_ in balances.balances(copy))['deletion4'],'INCOMPLETE')
    def test_consent(self):
        modes=['plain','command','laterContext','noContext','positive','sportOff','sportRevoked','sportOn']
        data=[dict(mode=m,note=dict(consent=m=='positive'),initial=0,localOnly=m!='positive',inAdapter=m=='positive',messages=['Rubin' if m=='positive' else 'trasa 9 km' if m=='sportOn' else 'jazz'],question=dict(consent=True),plan='trasa 9 km',settings=dict(sport=m=='sportOn')) for m in modes]
        self.assertEqual(set(consent.evaluate(data)['checks'].values()),{'PASS'})
        with self.assertRaises(ValueError):consent.evaluate(data[:-1])
        data[4].update(messages=['jazz'],inAdapter=False)
        data[-1]['messages']=['jazz']
        self.assertEqual(set(consent.evaluate(data)['checks'].values()),{'INCOMPLETE'})
        data[1].update(messages=['Rubin'],inAdapter=True)
        data[-2].update(messages=['jutro 9 km'])
        self.assertEqual(set(consent.evaluate(data)['checks'].values()),{'BLOCK'})
    def test_dashboard(self):
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
            handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(E))
            server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
            self.addCleanup(server.server_close)
            self.addCleanup(server.shutdown)
            threading.Thread(target=server.serve_forever,daemon=True).start()
            origin='http://127.0.0.1:'+str(server.server_port)
            page=browser.new_page()
            page.set_default_timeout(5000)
            page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
            page.goto(origin+'/index.html')
            for status,count in read(E/'decision.json')['rows'].items():
                page.get_by_role('button',name=status+' · '+str(count),exact=True).click()
                self.assertEqual(page.locator('tbody tr:visible').count(),count)
            page.locator('button').first.click()
            page.fill('#query','SHARED')
            self.assertEqual(page.locator('tbody tr:visible').count(),1)
            page.locator('tbody tr:visible a').click()
            self.assertIn('bm/ola',page.inner_text('body'))
            browser.close()
if __name__=='__main__':unittest.main()
