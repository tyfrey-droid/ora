import json, re, sys, collections
sys.path.insert(0, '/home/claude/ora/content')
from verses import VERSES
BIB='/home/claude/vendor/web/package/json/'
days={1:31,2:29,3:31,4:30,5:31,6:30,7:31,8:31,9:30,10:31,11:30,12:31}
for m,n in days.items(): assert len(VERSES[m])==n,(m,len(VERSES[m]),n)
allrefs=[r for m in range(1,13) for r in VERSES[m]]
dup=[r for r,c in collections.Counter(allrefs).items() if c>1]
print('dups',dup)
cache={}
def load(book):
    f=book.lower().replace(' ','')
    if f=='psalms': f='psalms'
    if f not in cache: cache[f]=json.load(open(BIB+f+'.json'))
    return cache[f]
def get(ref):
    m=re.match(r'(.+) (\d+):(\d+)(?:-(\d+))?$',ref)
    book,ch,v1,v2=m.group(1),int(m.group(2)),int(m.group(3)),int(m.group(4) or m.group(3))
    d=load(book); out=''; last=None
    for x in d:
        t=x['type']
        if x.get('chapterNumber')==ch and v1<=x.get('verseNumber',-1)<=v2:
            if t=='line text':
                out+=x['value'].strip()+'\n'
            elif t=='paragraph text':
                if out and not out.endswith('\n'): out+=' '
                out+=x['value'].strip()
    out=re.sub(r'[ \t]+',' ',out).strip()
    out=re.sub(r'\n+','\n',out)
    assert out, ref
    return out
def lord(s):
    s=s.replace('Lord Yahweh','Lord GOD').replace('Yahweh God','the LORD God')
    s=s.replace('Yahweh’s','the LORD’s').replace('Yahweh','the LORD')
    s=re.sub(r'(^|[.!?“‘\n] ?|[.!?]”? )the LORD',lambda m:m.group(1)+'The LORD',s)
    return s
res=[]
for m in range(1,13):
    for i,r in enumerate(VERSES[m]):
        raw=get(r); txt=lord(raw)
        disp=r.replace('Psalms','Psalm')
        res.append({'d':f'{m:02d}-{i+1:02d}','ref':disp,'t':txt})
json.dump(res,open('/home/claude/ora/content/verses_raw.json','w'),ensure_ascii=False,indent=0)
for e in res:
    if 'LORD' in e['t']: print(e['d'],e['ref'],'|',e['t'].replace('\n',' / '))
print(len(res))
