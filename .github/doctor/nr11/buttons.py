"""Static discovery only. A matching caption cannot confirm a workflow."""
import html,re,subprocess as sp,unicodedata
from collections import defaultdict
def norm(t):return ' '.join(unicodedata.normalize('NFKC',t).lower().split())
def controls(sha,old):
    def files(s):return sp.check_output(['git','ls-tree','-r','--name-only',s],text=True).splitlines()
    def source(s,f):return sp.check_output(['git','show',s+':'+f]).decode('utf-8','replace')
    dest=defaultdict(list)
    for f in files(sha):
        if not re.match(r'^one/(?:[^/]+/){0,3}[^/]+\.(?:mjs|html)$',f) or re.search('test|vendor|node_modules|/proba|/proby',f):continue
        for n,line in enumerate(source(sha,f).splitlines(),1):
            if not re.search('przycisk|button|summary|opcja|[Mm]enu',line):continue
            for t in re.findall(r"""['"]([^'"\n]{3,76})['"]""",line)+re.findall(r'>([^<>]{3,76})<',line):
                if len(dest[norm(t)])<4:dest[norm(t)].append(f+'#L'+str(n))
    seen=set()
    for f in files(old):
        if '/' in f and not f.startswith('js/'):continue
        if not f.endswith(('.html','.js','.mjs')) or 'vendor' in f:continue
        body=source(old,f)
        for tag in re.finditer(r'<(button|summary|label)\b[^>]{0,500}>(.{1,190}?)</\1>',body,re.S|re.I):
            t=' '.join(html.unescape(re.sub('<[^>]+>','',tag[2])).split())
            if not (3<=len(t)<=76 and re.search('[a-zA-Z]',t)) or re.search(r'[{}$<>+\\]|^[-= @]',t) or (f,t) in seen:continue
            seen.add((f,t))
            hit=dest.get(norm(t))
            yield [f+'#L'+str(1+body.count('\n',0,tag.start())),tag[1],t,'ten sam napis' if hit else 'do ręcznego porównania',' · '.join(hit or []),'NOT TESTED',old,sha]
