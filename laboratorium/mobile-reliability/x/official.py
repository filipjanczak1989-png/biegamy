from pathlib import Path
import tempfile,os,subprocess
d=Path(os.environ['d'])
with tempfile.TemporaryDirectory() as h:
 env={'HOME':h,'LOCALAPPDATA':h,'PATH':os.environ['PATH']}
 p=subprocess.Popen(['node','server.mjs'],cwd=d/'vi-alive',env=env,stdout=subprocess.PIPE,text=True)
 try:
  origin=p.stdout.readline().split()[0]
  assert origin.startswith('http://127.0.0.1:')
  env['LAB']=origin+'/rozmowa.html'
  subprocess.run(['python3',str(d/'laboratorium/bring-to-life/real-vii/privacy.py')],env=env,check=True)
 finally:
  p.terminate();p.wait()
