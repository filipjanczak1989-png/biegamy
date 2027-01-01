"""Przegląd leksykalny interfejsu. Każde trafienie wymaga interpretacji."""
from pathlib import Path
import csv,re,sys,collections,subprocess
here=Path(__file__).resolve().parent
rules={
 'pliki':r'type\s*=\s*["\x27]?file\b|\bChoose Files?\b|No files? chosen',
 'angielski':r'\b(?:Choose Files?|No files? chosen|Light Editorial|Classic Orange|offline|online|NetworkError|Failed to fetch|Download|Upload|Loading|Please|Required|Something went wrong|Click here|Choose|Try again|Try later|Invalid|Cancel|Retry|No data|Next|Previous|Unknown error|File not found)\b',
 'surowy błąd':r'(?:textContent|innerHTML|alert\(|title=|toast\().{0,55}\b(?:e|err|error|blad)\??\.message'
}
with open(here/'inwentaryzacja.csv','w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f,delimiter=';');w.writerow(['Produkt','Kod','Wiersz','Reguła','Fragment'])
 for path,prefix in zip([here.parents[2],*map(Path,sys.argv[1:])],['one','native-run','one/delivery']):
    counts=collections.Counter()
    for name in sorted(subprocess.check_output(['git','ls-files',prefix],cwd=path,text=True).splitlines()):
        p=path/name
        if p.suffix not in ['.kt','.xml','.html','.mjs','.js','.jsx','.tsx','.css'] or re.search(r'\.test\.|/proba|/test/|/qa/|/vendor/|/node_modules/',name) or p.stat().st_size>1000000:continue
        counts['pliki kodu']+=1
        for num,line in enumerate(p.read_text(errors='replace').splitlines(),1):
            if line.strip().startswith(('//','*','<!--')):continue
            for key,regex in rules.items():
                m=re.search(regex,line,re.I)
                if m:
                    w.writerow([prefix,name,num,key,'…'+line[max(m.start()-45,0):m.end()+45].strip()])
                    counts[key]+=1
    print(prefix,dict(counts))
