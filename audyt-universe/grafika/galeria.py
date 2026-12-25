from proba import run,ids,shot,out
import json,os
os.environ['GALERIA']='1'
def gallery(p):
 for name in ids:
    p.evaluate("id=>setRoute(id,'High')",name)
    rows={}
    day={'miasto':'noc','morze':'wieczor','stadion':'dzien','gory':'dzien'}.get(name,'wschod')
    for k,cam,mode,m in [('panorama','Panorama','trening',13),('bieg','Pościg','trening',7),('rower','Bok','rower',9),('dron','Dron','trening',30)]:
        rows[k]=shot(p,name+'-'+k,cam=cam,m=m,day=day,mode=mode,extra={'arena':'Finał'})
    for k in ['wschod','dzien','wieczor','noc']:
        rows[k]=shot(p,name+'-'+k,day=k,m=16,cam='Blisko')
    for k in ['Potato','Low','Medium','High','Ultra']:
        p.evaluate('k=>view.jakosc(k)',k)
        rows[k]=shot(p,name+'-'+k,day=day,m=11)
        assert rows[k]['profil']==k
    (out/(name+'.json')).write_text(json.dumps(rows,indent=2))
    print(name,len(rows),flush=True)
run(gallery,1152,648)
