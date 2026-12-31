"""One row per syntactic instance, exact body first. Never infer runtime equivalence."""
from pathlib import Path
import collections,csv,subprocess,json,sys
A=Path(__file__).resolve().parent
def collect(cwd,sha):
    output=subprocess.check_output(['node','--expose-internals',A/'scan.cjs',sha],cwd=cwd)
    files=[json.loads(line) for line in output.splitlines()]
    assert files and all('error' not in f for f in files)
    entries=collections.defaultdict(list)
    for f in files:
        for kind,name,line,digest in f['entries']:
            entries[f['f'],kind,name].append((line,digest))
    return files,entries
def main(ref,sha,out):
    old,a=collect(ref,'9ed3b0cbcf952614b4c6026b0c611b89d56666ab')
    new,b=collect('.',sha)
    print('files',len(old),len(new))
    prev={f['f']:f['hash'] for f in old}
    now={f['f']:f['hash'] for f in new}
    with (out/'files.csv').open('w',encoding='utf-8-sig') as file:
        w=csv.writer(file,delimiter=';',lineterminator='\n')
        w.writerow(['One','SHA256 145','SHA256 146'])
        for key in sorted(set(prev)|set(now)):w.writerow([key,prev.get(key,''),now.get(key,'')])
    counts=collections.Counter()
    with (out/'interfaces.csv').open('w',encoding='utf-8-sig') as file:
        w=csv.writer(file,delimiter=';',lineterminator='\n')
        w.writerow(['One','typ','nazwa lub zakres','wiersz 145','wiersz 146','kod','działanie'])
        for key,items in a.items():
            dest=b[key].copy()
            todo=[]
            for oldline,h in items:
                found=next((x for x in dest if x[1]==h),None)
                if found:
                    dest.remove(found)
                    w.writerow([*key,oldline,found[0],'identyczny','NOT TESTED'])
                    counts[key[1],'identyczny']+=1
                else:todo.append(oldline)
            for i,line in enumerate(todo):
                status='brak pary' if i>=len(dest) else 'zmiana lub przesunięcie'
                counts[key[1],status]+=1
                w.writerow([*key,line,dest[i][0] if i<len(dest) else '',status,'NOT TESTED'])
    for k,n in sorted(counts.items()):print(*k,n)
if __name__=='__main__':main(sys.argv[1],sys.argv[2],Path(sys.argv[3]))
