"""Lokalny profil roboczy. Nie tworzy zgody na wdrożenie."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import wersja146
SHA='56fd47a8e9d2b53022286a90691a44d778aea425'
DIGEST='0e9b9e31e69480577ef5b9a80693ec3fc9917749eee1d2e9518ae29ef9ba4faf'
if __name__=='__main__':
    if len(sys.argv)!=2:sys.exit('lab146.py nowy-katalog')
    dst=Path(sys.argv[1])
    wersja146.render(dst,SHA,DIGEST)
    for unit in (dst/'szablony').glob('*.service'):
        unit.write_text(unit.read_text().replace('[Unit]','[Unit]\nAssertPathExists=!/srv/m3one/APPROVED'))
    (dst/'ARM64.sha256').write_text(DIGEST+'  One-1.4.6-LAB-56fd47a-ARM64.tar.gz\n')
    (dst/'LAB.txt').write_text('LAB 1.4.6 bez nominacji. Start usług na M3 zablokowany. Tylko sprawdz.sh i smoke-arm.mjs.\n')
