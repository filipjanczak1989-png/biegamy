"""Generate only a laboratory test in an archive. Never edit product sources."""
from pathlib import Path
import sys
root=Path(sys.argv[1])
src=Path(sys.argv[2]).read_text()
def replace(a,b):
    global src
    assert src.count(a)==1,a
    src=src.replace(a,b)
replace("assert.equal(state.ile,1,'jeżeli zniknie fałszywy sukces, zaktualizuj raport')","assert.equal(state.ile,0);assert.ok(state.blad);await z.x.restart()")
replace("console.log('ACK +61 min', (await z.state()).ile,z.calendar().length)","assert.deepEqual([(await z.state()).ile,z.calendar().length],[1,1]);console.log('ACK +61 min',1,1)")
replace("assert.equal(z.calendar().length,1,'sprawdź zmianę obsługi potwierdzenia anulowania')","assert.equal(z.calendar().length,0)")
replace('assert.equal(result.usuniete,true)\n assert.equal(z.calendar().length,1)','assert.equal(result.usuniete,true)\n assert.equal(z.calendar().length,0)')
replace("zgoda wyłączona, eventsDeleted=0, plan pozostał","zgoda wyłączona, pojedyncze zero, skuteczna druga próba")
dest=root/'laboratorium/mobile-reliability/check144'
dest.mkdir(exist_ok=True,parents=True)
(dest/'accept.test.mjs').write_text(src+'\n'+Path(__file__).with_name('extra.inc').read_text())
