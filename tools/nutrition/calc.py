import csv,json,sys
sys.path.insert(0,'.')
from map import M
D='/tmp/claude-0/-home-user-yndarena-app-preview/665f2450-c56c-57cd-9f20-fbad8cf47313/scratchpad/usda/FoodData_Central_sr_legacy_food_csv_2018-04/'
ids=json.load(open('ids.json')); want=set(ids.values())
NUT={'1008':'kcal','1003':'protein','1004':'fat','1005':'carbs','1079':'fiber','1093':'sodium','1258':'satfat'}
per={}
for r in csv.DictReader(open(D+'food_nutrient.csv')):
    if r['fdc_id'] in want and r['nutrient_id'] in NUT: per.setdefault(r['fdc_id'],{})[NUT[r['nutrient_id']]]=float(r['amount'])
ings=json.load(open('../usda/ings.json'))
W={'lb':453.6,'oz':28.35}
rec={}; flags=[]
for rid,serv,qty,unit,name in [x[:5] for x in ings]:
    k=name.lower(); u=unit or 'ea'
    g=M[k][1].get(u); g=W.get(u) if g is None else g
    if g is None: flags.append((rid,k,u)); continue
    if qty is None: continue
    grams=qty*g; n=per[ids[k]]
    t=rec.setdefault(rid,{'serv':serv,'kcal':0,'protein':0,'fat':0,'carbs':0,'fiber':0,'sodium':0,'satfat':0})
    for kk in NUT.values(): t[kk]+=grams/100*n.get(kk,0)
print('FLAGS',flags)
out={}
for rid,t in rec.items():
    s=t['serv']; out[rid]={k:round(v/s, 0 if k in('kcal','sodium') else 1) for k,v in t.items() if k!='serv'}
json.dump(out,open('nutrition.json','w'),indent=0)
for rid,v in sorted(out.items(),key=lambda x:-x[1]['kcal']): print(f"{v['kcal']:6.0f} kcal P{v['protein']:5.1f} F{v['fat']:5.1f} C{v['carbs']:5.1f} Na{v['sodium']:5.0f}  {rid} /{rec[rid]['serv']}")
