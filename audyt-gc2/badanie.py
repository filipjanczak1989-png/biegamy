from pathlib import Path
import json,collections,statistics,sys
d=Path(__file__).parent
rows=[json.loads(l) for l in (d/'logs'/sys.argv[1]).read_text().splitlines() if l.startswith('[')]
assert len({x[2] for x in rows})==len(rows)==500
marks=list(''.join([
'PPPPPPPPPP','PPNPPPBPNN','CPPPNNPPPP','PNPPPBPPPP','PBBPNBNBCP',
'BPPPBBPBPP','PPPSNPPPBB','NBBBNBNBBB','PNBBBBC CBC'.replace(' ',''),'PPPPPCH PBP'.replace(' ',''),
'PPBNBBNPPB','CBNBNBBNBN','PBCCPCPCBB','CBNBBNCBBB','BBCBBNPCBP']))
for n,g in enumerate(['PPPPNCNBBP','NPPBNBCBNP','NCBNCPNBCC','NNCBNCCNBN','PNBCBBPNBN','BBNPNCNNNB','CCNCBBBNNC','CNBBNBBNBB','NNBCNNPBCB','BCNNNNNNSN','NPNBNNCCCN','SCBBCNBBBB','B P B N P P B C P B'.replace(' ',''),'BPCNCNBNNB','BNBBBNNNNN','NNPPCCNNNB','HHHPPNHNPP','PBBBPBNCBP','NBBNBBBNNB','NBNBBBBBBC','PNCCCNPCBN','BBB NNCBBBN'.replace(' ',''),'CBNNBNBNBB','CNBBBBBBBN','NBNBBNNNBN','BBBBBBBBBB','BNNBBBBBBN','CNNBBNBBBB','BCBBBBNNBB','NNBNNNNNNB','NNNBBNBBBN','NPCNNNNNNB','CPCPBNNBPB','NNBNNBNBCB','PNPNBBN BNN'.replace(' ','')]):
 assert len(g)==10,(n,g)
 marks+=list(g)
assert len(marks)==500
for j,(_,_,q,a,*_) in enumerate(rows):
 if j>=150 and a.startswith(('Tego nie wiem','Tego nie widzę','Tego nie ma w danych')) and marks[j]!='H':marks[j]='B'
for i,m in {176:"C",197:"N",237:"C",249:"N",290:"P",306:"P",474:"N",479:"C",491:"C"}.items():marks[i-1]=m
if sys.argv[1]=="egzamin2":
 for i,m in {29:"C",51:"C",55:"P",56:"N",69:"N",71:"C",84:"C",85:"N",131:"C",132:"P",185:"C",189:"C",201:"N",202:"N",216:"N",226:"N",231:"N",241:"P",254:"N",257:"N",259:"C",264:"N",271:"P",273:"N",277:"N",280:"P",299:"N",318:"N",329:"N",394:"N",411:"N",424:"N",427:"C",450:"N",456:"N",475:"C",478:"C",480:"N"}.items():marks[i-1]=m
print(collections.Counter(marks))
times=sorted(w[5] for w in rows)
print('ms',statistics.median(times),times[474],times[-1])
print('propozycje',[w[0] for w in rows if w[-1]])
print('różne teksty',len(set(w[3] for w in rows)))
with (d/(sys.argv[1]+'.md')).open('w') as f:
 print('# Egzamin • odpowiedzi przez lokalny serwer One\n\nP trafiona, C częściowa, N nietrafiona, B jawny brak wiedzy, S sprzeczność, H potencjalnie szkodliwe pominięcie. Ocena ekspercka zależy od kontekstu. Czas w ms.\n\nNr|Temat|Pytanie|Treść odpowiedzi|Ocena|ms\n---|---|---|---|---|---',file=f)
 for (i,t,q,a,_,ms,_),m in zip(rows,marks):
  print(i,t,q,a.replace('|','&#124;').replace('\n','<br>'),m,ms,sep='|',file=f)
