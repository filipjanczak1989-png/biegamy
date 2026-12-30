from ui import *
import csv,subprocess
def git(*a):return subprocess.check_output(['git',*a]).decode().strip()
def compare(out,paths):
    out.mkdir()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
        for path in paths:
            os.chdir(path)
            sha=git('rev-parse','HEAD')
            d=dict(sha=sha,chromium=browser.version)
            try:
                with scene(browser,sha) as (p,ask,login):
                    d['home']=p.locator('body').inner_text()[:400]
                    d['buttons']=p.locator('button:visible').all_inner_texts()
                    for kind in ['run','message','pain']:
                        try:
                            if kind!='run':p=login('ania')
                            field,v,preview,save=form(p,kind,True)
                            if preview:click(p,preview)
                            click(p,save)
                            p.wait_for_timeout(500)
                            d[kind]=p.locator('body').inner_text()[:420]
                            if kind=='run':d['data']=ask('runs','ania')
                        except Exception as e:d[kind]='INCOMPLETE '+str(e)[:200]
            except Exception as e:d['error']=str(e)[:200]
            (out/(sha+'.json')).write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
            print(sha,d.get('data'),d.get('error'),flush=True)
if __name__=='__main__':compare(Path(sys.argv[1]).absolute(),sys.argv[2:])
