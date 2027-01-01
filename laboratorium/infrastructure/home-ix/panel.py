"""Generates a self-contained offline results page from synthetic runs."""
from pathlib import Path
import math,csv,json,sys
d=Path(sys.argv[1])
raw=[json.loads(p.read_text()) for p in (d/'raw').glob('*.json')]
assert {(v['n'],v['years']) for v in raw}=={(n,y) for n in (2,10,50,100,500,1000) for y in (0,1,2,5)}
rows=[]
for r in sorted(raw,key=lambda v:(v['n'],v['years'])):
    for op,t in r['times'].items():
        assert len(t)==12
        q=lambda f:round(sorted(t)[math.ceil(len(t)*f)-1],2)
        rows.append(dict(n=r['n'],years=r['years'],op=op,p50=q(.5),p95=q(.95),p99=q(.99),
            cpu_ms=round(r['cpu']),wall_ms=round(r['wall']),rss_MiB=round(r['rss'],1),
            data_MiB=round(r['bytes']/2**20,2),witness_MiB=round(r['witness']/2**20,2),
            restore_ms=round(r['restore']),**r['io']))
assert len(rows)==192
def save(file,vals):
    with open(d/file,'w') as f:
        w=csv.DictWriter(f,fieldnames=list(dict.fromkeys(k for r in vals for k in r)))
        w.writeheader()
        w.writerows(vals)
save('performance.csv',rows)
records=list(map(json.loads,(d/'restore.jsonl').read_text().splitlines()))
save('restore.csv',records)
cost=list(csv.DictReader(open(d/'cost.csv')))
page="""<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline';style-src 'unsafe-inline'">
<title>One · wyniki prób</title><style>
*{box-sizing:border-box}body{margin:0 auto;padding:30px 5%;max-width:1120px;background:#f2f5f4;color:#12333c;font:16px/1.5 system-ui}
header{background:#12333c;color:white;border-radius:20px;padding:24px 30px}small{font-weight:bold;letter-spacing:1px;color:#93ead1}
h1{font-size:clamp(23px,4vw,36px);margin:7px 0}section{border:1px solid #d5e0dc;border-radius:18px;background:white;padding:22px;margin-top:18px;overflow:auto}
h2{font-size:20px;margin:0 0 15px}p{margin:10px 0}select{font:inherit;border:1px solid #93aca9;border-radius:6px;padding:5px;margin:0 12px 10px 3px}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}td,th{text-align:right;border-bottom:1px solid #dce5e4;padding:8px}td:first-child,th:first-child{text-align:left}
i{display:block;background:#0b8476;border-radius:5px;height:9px}td:last-child{min-width:100px}#meta{padding:12px;background:#e6f4f0;border-radius:10px}strong{color:#9d3919}
</style><header><small>MISSION CONTROL IX　 /　 ONE 1.4.7　 /　 4a26efa2</small><h1>Tylko dane fikcyjne</h1>
Wyniki laboratorium • bez połączenia z serwerem • AI wyłączone</header>
<section><h2>Odzyskiwanie　 ·　 <strong>STOP dla danych rzeczywistych</strong></h2>
<p>5 × 1500/1500 treningów przy pełnym świadku. Po cofnięciu wszystkich źródeł wróciły stare uprawnienia. Przy luce w rejestrze zabrakło treningu bez ostrzeżenia na ekranie Dzisiaj.</p>
<p>Starsza kopia nie oddała nowego zdjęcia. Wymagany niezależny dowód aktualności i test odtworzenia całego hosta.</p></section>
<section><h2>Pomiar API pod obciążeniem</h2>
<label>Zawodnicy <select id="people"></select></label><label>Historia <select id="years"></select></label>
<table><thead><tr><th>Operacja</th><th>p50</th><th>p95</th><th>p99</th><th>p95 w ms</th></tr></thead><tbody id="results"></tbody></table>
<p id="meta"></p><p>Czasy w ms. 12 fal na profil, więc p95 i p99 są maksimum próbki. W każdej fali trwa pełna kopia. RSS obejmuje przygotowanie danych. Odtworzenie obejmuje bazy i kontrolę przed startem.</p></section>
<section><h2>Prognoza w USD netto　 ·　 bez promocji</h2>
<table><thead><tr><th>Osoby</th><th>One / mies.</th><th>Z AI / mies.</th><th>One / rok</th><th>Z AI / rok</th></tr></thead><tbody id="money"></tbody></table>
<p>Wariant zewnętrzny. 15 minut dziennie, 30 sesji, bez cache i drugiego czytnika. Własna praca bez wyceny. Samo laboratorium na dostępnym sprzęcie kosztuje dodatkowo 0 zł za usługi.</p></section>
<script>
const [rows,cost]=DATA
const el=id=>document.getElementById(id)
for(const v of [2,10,50,100,500,1000])el('people').add(new Option(v,v))
for(const [v,label] of ['Pusta','Sezon','2 lata',null,null,'5 lat'].entries())if(label)el('years').add(new Option(label,v))
const labels={dzisiaj:'Dzisiaj',kopia:'Kopia',bol:'Zgłoszenie bólu',wiadomosc:'Wiadomość',raport:'Raport',kalendarz:'Kalendarz',wpis:'Trening',FIT:'Import FIT'}
function show(){
 const group=rows.filter(v=>v.n==el('people').value&&v.years==el('years').value).sort((a,b)=>b.p95-a.p95)
 const r=group[0]
 el('results').innerHTML=group.map(x=>`<tr><td>${labels[x.op]}</td><td>${x.p50}</td><td>${x.p95}</td><td>${x.p99}</td><td><i style="width:${100*x.p95/r.p95}%"></i></td></tr>`).join('')
 el('meta').textContent=`CPU ${r.cpu_ms} ms • RSS ${r.rss_MiB} MiB • dane ${r.data_MiB} MiB • świadek ${r.witness_MiB} MiB • odczyty / zapisy ${r.syscr} / ${r.syscw} wywołań • odtworzenie ${r.restore_ms} ms`
}
for(const id of ['people','years'])el(id).onchange=show
show()
for(const x of cost.filter(v=>v.months==1)){
 const y=cost.find(v=>v.users===x.users&&v.months==12)
 el('money').innerHTML+='<tr><td>'+x.users+'</td>'+[x.oneUSD,x.withAI_USD,y.oneUSD,y.withAI_USD].map(z=>'<td>'+Number(z).toFixed(2)+'</td>').join('')+'</tr>'
}
</script></html>"""
(d/'PANEL.html').write_text(page.replace('=DATA','='+json.dumps([rows,cost])))
