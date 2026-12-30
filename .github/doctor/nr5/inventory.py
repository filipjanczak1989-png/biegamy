"""Static deltas for triage. No automatic functional passes."""
import json,subprocess,re,csv,sys
from pathlib import Path
from versions import git
def inventory(sha,out):
    registry='422f8df87290f3bdb258cf93d67a8966fa6dc8e3'
    doc=json.loads(git('show',registry+':one/koordynacja/REJESTR-WYDAN.json'))
    rows=[(d['wersja'],d['sha']) for d in reversed(doc['wydania'])]+[('1.4.6 lab',sha)]
    prev=None
    with (out/'versions.csv').open('w',encoding='utf-8-sig') as f:
        writer=csv.writer(f,delimiter=";",lineterminator="\n")
        writer.writerow(['Wersja','SHA','Bieg m i s po zapisie','Komunikat wiadomości','Komunikat bólu','Usunięte pliki One od poprzednika','Znikające etykiety statyczne do sprawdzenia'])
        for version,s in rows:
            d=json.loads((out/'allvers'/(s+'.json')).read_text())
            assert d['sha']==s
            names=set()
            for item in ('panel','widok','widok-bol','wpis-biegu'):
                path='one/'+item+'.mjs'
                if git('ls-tree',s,path):
                    names.update(re.findall(r"przycisk\([^,\n]+,\s*'([^'\n]{3,80})'\s*,",git('show',s+':'+path)))
            removed=git('diff','--diff-filter=D','--name-only',prev,s,'--','one') if prev else ''
            writer.writerow([version,s,str(d.get('data')), 'Wiadomość wysłana.' in d['message'],'Zapisano.' in d['pain'],removed.replace('\n',', '),', '.join(sorted(previous-names)) if prev else ''])
            previous=names
            prev=s
if __name__=='__main__':inventory(sys.argv[1],Path(sys.argv[2]))
