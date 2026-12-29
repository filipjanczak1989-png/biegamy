import csv,statistics,math
a=list(csv.DictReader(open('audio.csv',encoding='utf-8-sig'),delimiter=';'))
assert len(a)==125
for g in ['razem','czysto','szybko','szum','cisza']:
 rows=[r for r in a if (g=='razem' and r['warunek']!='cisza') or r['warunek']==g]
 def vals(k):return sorted(float(r[k]) for r in rows if r[k])
 def total(k):return int(sum(vals(k)))
 def stat(k):
  v=vals(k)
  return [round(statistics.median(v),1),v[math.ceil(.95*len(v))-1]]
 print(g,len(rows),'edits',total('edycje'),'words',total('słowa'),'WER',round(100*total('edycje')/max(1,total('słowa')),2),'number',total('liczba'),'intent',total('intencja'),'matched',sum(r['wynik']==r['wzorzec'] for r in rows),'auto',total('auto'),'p50/95',stat('ms_obliczeń'),'audio',total('ms_audio'),'compute',total('ms_obliczeń'),'RSS',max(vals('RSS_MiB')))
