import os,sys
from pathlib import Path
src=(Path(os.environ['d'])/'qa/one/alpha/mobile/proba-wydan.py').read_text()
src=src[:src.index('    k = kat / sha')] + """    for folder in ['A','B','qa']:
        k=Path(os.environ['d'])/folder
        if (k/'BASE').read_text().strip()==sha:return k
    raise AssertionError(sha)

"""+src[src.index('def uruchom'):]
src=src.replace("('B po powrocie', B, True)","('B po powrocie', B, True), ('C ponownie', C, 2)").replace("if sekwencja:", "if sekwencja==26:opis.update(sequence=26,rollback=False)\n    elif sekwencja:")
src=src.replace("            for i, p in enumerate(osoby):","            for i, p in enumerate(osoby):").replace('                    stany.append(p.evaluate(PRACOWNIK))',"""                    stany.append(p.evaluate(PRACOWNIK))
                    print('PROFILE',p.imie,sha[:8],jazdy(p),stany[-1],p.evaluate('''()=>({voice:[...document.querySelectorAll('button,a')].filter(e=>e.offsetWidth&&/Wiesław/i.test(e.innerText)).length})'''),flush=True)""")
exec(compile(src,'pwa12','exec'))
