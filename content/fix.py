import json,re
FIX={
 '01-03':[('The LORD, in the morning','LORD, in the morning')],
 '02-15':[('saying,“Yes','saying, “Yes')],
 '02-24':[('The LORD, you have searched','LORD, you have searched'),('behold, the LORD, you know','behold, LORD, you know')],
 '03-11':[('to you, the LORD.','to you, LORD.'),('If you, Yah, kept','If you, LORD, kept')],
 '03-23':[('your ways, the LORD.','your ways, LORD.')],
 '03-24':[('your way, the LORD.','your way, LORD.')],
 '04-26':[('The LORD my God, I will','LORD my God, I will')],
 '05-01':[('The LORD, how many','LORD, how many')],
 '05-12':[('Praise Yah!','Praise the LORD!')],
 '07-07':[('for you, the LORD alone, make','for you alone, LORD, make')],
 '07-15':[('kindness, the LORD, is','kindness, LORD, is'),('The LORD, you preserve','LORD, you preserve')],
 '08-02':[('Many, the LORD, my God,','Many, LORD my God,')],
 '08-04':[('The LORD, the Lord, is my strength.','The Lord GOD is my strength.'),('\nFor the music director, on my stringed instruments.','')],
 '08-14':[('I love you, the LORD, my','I love you, LORD, my')],
 '08-21':[('for Yah, the LORD, is','for the LORD GOD is')],
 '10-05':[('to you, the LORD.','to you, LORD.')],
 '10-19':[('in Yah, the LORD, is','in the LORD GOD is')],
 '11-07':[('For you, the LORD, have','For you, LORD, have')],
 '12-16':[('on us, the LORD,','on us, LORD,')],
 '05-13':[('praise Yah!\nPraise Yah!','praise the LORD!\nPraise the LORD!')],
 '07-21':[('by name.\nby the greatness','by name;\nby the greatness')],
}
def balance(s):
    opens=0; need=0
    for c in s:
        if c=='\u201c': opens+=1
        elif c=='\u201d':
            if opens: opens-=1
            else: need+=1
    return '\u201c'*need + s.rstrip() + '\u201d'*opens
v=json.load(open('verses_raw.json'))
for e in v:
    t=e['t']
    for a,b in FIX.get(e['d'],[]):
        assert a in t,(e['d'],a); t=t.replace(a,b)
    t=re.sub(r',(?=[A-Za-z\u201c\u2018])',', ',t); t=re.sub(r'  +',' ',t)
    t=balance(t).strip()
    t=t[0].upper()+t[1:]
    t=re.sub(r'[,;:]$','.',t)
    if not re.search(r'[.!?”’]$',t): t+='.'
    e['t']=t
    if 'Yah' in t or 'Yahweh' in t: print('YAH',e['d'],t)
json.dump(v,open('verses.json','w'),ensure_ascii=False)
for e in v: 
    if 'LORD' not in e['t']: print(e['d'],e['ref'],'|',e['t'].replace('\n',' / ')[:160])
