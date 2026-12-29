import ast,os,subprocess,tempfile,shutil,json
from pathlib import Path
src=Path(os.environ['ONE'])
out=Path(os.environ['OUT'])/'fullCopies'
out.mkdir()
faults=ast.literal_eval(next(x.value for x in ast.parse(Path('controls.py').read_text()).body if isinstance(x,ast.Assign) and x.targets[0].id=='faults'))
for label in ['clean',*faults]:
 with tempfile.TemporaryDirectory() as h:
  for path in src.iterdir():
   if path.name=='.git':continue
   if path.name=='one':shutil.copytree(path,Path(h)/'one',symlinks=True)
   else:(Path(h)/path.name).symlink_to(path)
  if label!='clean':
   name,a,b=faults[label];p=Path(h)/'one'/(name+'.mjs');s=p.read_text();assert s.count(a)==1
   p.write_text(s.replace(a,b))
  file=out/(label+'.jsonl')
  with (out/(label+'.log')).open('w') as f:subprocess.run(['node','controls.mjs',h,file],stdout=f,stderr=f)
  print(label,[(r['id'],r['result']) for r in map(json.loads,file.read_text().splitlines())],flush=True)
