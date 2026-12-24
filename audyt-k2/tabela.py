import json
def rows(f):
 a=[json.loads(l) for l in open(f+'.log') if l.startswith('{')]
 assert len(a)==60
 return {(v['name'],v['path']):v for v in a}
v=rows('k2')
p=rows('przedK2')
print('przypadek;oczekiwane km;sync przed;hook przed;sync teraz;hook teraz;odznaka 10 sync;odznaka 10 hook;czas sync;czas hook')
for name,path in v:
 if path=='webhook':continue
 a,b=v[name,'sync'],v[name,'webhook']
 print(name,a['want'],p[name,'sync']['km'],p[name,'webhook']['km'],a['km'],b['km'],int(a['badge']),int(b['badge']),a['all']['czas_s'],b['all']['czas_s'],sep=';')
for a in v.values():
 assert a['stable'] and a['km']==a['all']['km']==a['c']==a['w']
 assert a['badge']==(a['km']>=10)
 assert a['all']['liczba']==len(a['logs'])
