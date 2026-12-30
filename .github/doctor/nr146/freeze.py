"""Reconcile evidence collected on 1.4.5 only. Run from the clean product checkout."""
from run import A,BASE,core,check,read,Path,rc19,persistent
from matrix import build
check('before',BASE)
out=A/'persistent'
core.write(out/'lab22.json',persistent.lab())
scope=persistent.conditional(Path.cwd(),BASE)
core.write(out/'scope.json',scope)
src=A/'xix/first'
report=read(src/'report.json')
data=read(A/'before/results.json')
rc19.need(report['product']==data['product']==BASE and report['archive']==rc19.ZIP,'Podstawa')
log=(out/'cold.txt').read_text()
rc19.need(log.startswith('product '+BASE+' '),'Produkt')
states=core.parse(log,persistent.COLD,1)
states.update(persistent.derive(src,report))
if scope['status']!='NOT TESTED':states['XXII-01']=scope['status']
core.write(out/'gates.json',dict(product=BASE,checks=states,conditional=scope))
data['checks'].update(report['checks'])
data['checks'].update(states)
build(out,data)
