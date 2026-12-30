"""Reuse the frozen IV races with the technical view shared by III and IV."""
from pathlib import Path
import tempfile, subprocess as sp,sys,os,re
here=Path(__file__).resolve().parent
qa=here.parent/"check146/iv"
sha=sys.argv[1]
assert re.fullmatch('[a-f0-9]{40}',sha)
with tempfile.TemporaryDirectory() as tmp:
    with sp.Popen(['git','archive',sha,'one','js','wieslaw-lab'],cwd=qa.parents[3],stdout=sp.PIPE) as archive:
        sp.run(['tar','xf','-'],cwd=tmp,stdin=archive.stdout,check=True)
        assert archive.wait()==0
    script=(qa/'race.mjs').read_text().replace("lost&&!first&&calls.length&&!finished","lost&&!first&&!finished")
    for old,new in [
        ("import {widok} from './wieslaw-lab/one-button/serwer.mjs'", """import {widok,pamiecHttp} from './wieslaw-lab/one-button-3/serwer.mjs'
import {portyKalkulatora} from './wieslaw-lab/one-button/serwer.mjs'
import {dusza} from './wieslaw-lab/dusza/umysl.mjs'"""),
        ("lab({path:", "lab({ports:portyKalkulatora().ports,soul:dusza({konfiguracja:'dluga'}),path:"),
        ("serve(app,{extra:", "serve(app,{routes:new Map([['/memory',pamiecHttp()]]),extra:")]:
        assert script.count(old)==1
        script=script.replace(old,new)
    Path(tmp,'race.mjs').write_text(script)
    if '--voice' in sys.argv:
        code=(qa/'ui.py').read_text()
        start=code.index("        p.click('#napisz")
        end=code.index("        if phase=='tts'",start)
        code=code[:start]+"""        p.evaluate("()=>{const x=[{transcript:'Mój rower to Szafir.',confidence:.98}];x.isFinal=true;[...live][0].onresult({results:[x]})}")
"""+code[end:]
        code=code.replace("['mic','reader','model','delivery','tts']","['reader','model','delivery']").replace("['stop','usun','profile','offline','przerwij','revoke']","['stop','profile','offline','revoke']")
        code=code.replace("assert read()=='blocked'","""wait("document.body.dataset.stan==='przetwarzam'");p.wait_for_timeout(350);assert read()=='blocked'""")
        Path(tmp,'voice.py').write_text(code)
        with (here/'logs'/f'{sha[:8]}-voice.log').open('w') as f:
            print(sha,file=f,flush=True)
            sys.exit(sp.run([sys.executable,'voice.py'],cwd=tmp,stdout=f,timeout=190,env={**os.environ,'NODE_NO_WARNINGS':'1'}).returncode)
    failed=False
    for suite,cmd in [('http',['node','race.mjs']),('ui',[sys.executable,str(qa/'ui.py')])]:
        path=here/'logs'/f'{sha[:8]}-{suite}.log'
        with path.open('w') as f:
            print(sha,file=f,flush=True)
            result=sp.run(cmd,cwd=tmp,stdout=f,timeout=200,env={**os.environ,'NODE_NO_WARNINGS':'1'})
        print(path.name,result.returncode,flush=True)
        failed|=bool(result.returncode)
    sys.exit(int(failed))
