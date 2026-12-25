from subprocess import check_output as read,call
from pathlib import Path
def git(*a):return read(['git',*a],text=True).strip()
print(git('rev-parse','HEAD'))
for line in (Path(__file__).parent/'logs/refs').read_text().splitlines():
 sha,ref=line.split()
 if ref.split('/')[-1] not in 'one-nastepne one-grand-convergence one-grand-convergence-ii czeslaw-next-intelligence athlete-coach-ultimate studio-os-intelligent-gym czeslaw-alive universe-4 universe-4-qa universe-4-rc4-contract astra-total-design-transformation world-great-expansion centrum-ii-wspolne'.split():continue
 base=git('merge-base','HEAD',sha)
 print(ref,sha,'baza',base,'przodek',base==sha)
 a=set(git('diff','--name-only',base,sha).splitlines())
 b=set(git('diff','--name-only',base,'HEAD').splitlines())
 print(len(a),'zmienionych',len(a&b),'wspólnych',sorted(a&b))
for m in git('rev-list','--first-parent','--merges','11ab4418..HEAD').splitlines():
 print(m,git('show','--remerge-diff','--format=','--stat',m))
