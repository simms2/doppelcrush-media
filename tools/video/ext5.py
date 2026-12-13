import json,sys,base64,os,re,unicodedata
f,outd,pre=sys.argv[1],sys.argv[2],sys.argv[3]
t=json.load(open(f))[0]['text']; t=t[:t.rindex('"')+1]; o=json.loads(json.loads(t))
os.makedirs(outd,exist_ok=True); os.makedirs('celeb',exist_ok=True)
if 'meta' in o: json.dump(o['meta'],open(outd+'/meta.json','w'),indent=1,ensure_ascii=False)
for n,d in o['crops'].items():
    slug=re.sub(r'[^A-Za-z0-9]+','_',unicodedata.normalize('NFKD',n).encode('ascii','ignore').decode()).strip('_')
    open(f'celeb/{pre}{slug}.jpg','wb').write(base64.b64decode(d.split(',',1)[1]))
