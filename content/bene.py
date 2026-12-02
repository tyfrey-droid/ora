import json, re, sys
BIB='/home/claude/vendor/web/package/json/'
REFS=["Numbers 6:24-26","2 Corinthians 13:14","Romans 15:13","Hebrews 13:20-21","Jude 1:24-25","Philippians 4:7",
 "2 Thessalonians 3:16","1 Thessalonians 5:23-24","Ephesians 3:20-21","2 Thessalonians 2:16-17","1 Peter 5:10-11",
 "Psalms 121:7-8","Psalms 90:17","Romans 15:5-6","Ephesians 6:23-24","2 Peter 3:18","Philippians 4:19-20",
 "Psalms 19:14","Romans 16:20","Isaiah 26:3","Deuteronomy 31:8","Psalms 4:8","Lamentations 3:22-23","Isaiah 40:31"]
cache={}
def get(ref):
    m=re.match(r'(.+) (\d+):(\d+)(?:-(\d+))?$',ref)
    book,ch,v1,v2=m.group(1),int(m.group(2)),int(m.group(3)),int(m.group(4) or m.group(3))
    f=book.lower().replace(' ','')
    d=cache.setdefault(f,json.load(open(BIB+f+'.json'))); out=''
    for x in d:
        if x.get('chapterNumber')==ch and v1<=x.get('verseNumber',-1)<=v2:
            if x['type']=='line text': out+=x['value'].strip()+'\n'
            elif x['type']=='paragraph text':
                if out and not out.endswith('\n'): out+=' '
                out+=x['value'].strip()
    out=re.sub(r'[ \t]+',' ',out).strip(); return re.sub(r'\n+','\n',out)
def lord(s):
    s=s.replace('Lord Yahweh','Lord GOD').replace('Yahweh God','the LORD God').replace('Yahweh’s','the LORD’s').replace('Yahweh','the LORD')
    return re.sub(r'(^|[.!?“‘\n] ?)the LORD',lambda m:m.group(1)+'The LORD',s)
def balance(s):
    o=0;need=0
    for c in s:
        if c=='“': o+=1
        elif c=='”':
            if o: o-=1
            else: need+=1
    return '“'*need+s.rstrip()+'”'*o
FIX={"Psalms 19:14":[("The LORD, my rock","LORD, my rock")],"Psalms 4:8":[("for you, the LORD alone, make","for you alone, LORD, make")]}
res=[]
for r in REFS:
    t=lord(get(r))
    for a,b in FIX.get(r,[]):
        assert a in t,(r,t); t=t.replace(a,b)
    t=re.sub(r',(?=[A-Za-z“‘])',', ',t); t=balance(t).strip(); t=t[0].upper()+t[1:]
    t=re.sub(r'[,;:]$','.',t)
    if not re.search(r'[.!?”’]$',t): t+='.'
    res.append({"ref":r.replace('Psalms','Psalm').replace('Jude 1:','Jude '),"t":t})
json.dump(res,open('benedictions.json','w'),ensure_ascii=False)
for e in res: print(e['ref'],'|',e['t'].replace('\n',' / '))
