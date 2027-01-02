"""Generate second guest from the identical 500-finish benchmark."""
from pathlib import Path
import sys
root=Path(sys.argv[1])
p=root/'init'
s=p.read_text().replace('mount --bind /disk/state /one/state','mount /dev/vdb /one/state').replace('/disk/state','/one/state').replace('block/vda','block/vdb')
s=s.replace("for order in 'off base pin pace' 'base pace off pin' 'pin off pace base' 'pace pin base off' 'off pace pin base';do","for order in 'off pin pair' 'pair off pin' 'pin pair off' 'off pair pin' 'pin off pair';do")
p.write_text(s)
p=root/'one/app/client.mjs'
s=p.read_text().replace('k<6;k++',"k<(name.startsWith('pair')?1:6);k++")
s=s.replace("if(name.startsWith('pace')){","if(name.startsWith('pair')){").replace('t0+1175','t0+5500')
p.write_text(s)
