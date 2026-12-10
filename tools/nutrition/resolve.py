import csv,re,json,sys
sys.path.insert(0,'.')
from map import M
D='/tmp/claude-0/-home-user-yndarena-app-preview/665f2450-c56c-57cd-9f20-fbad8cf47313/scratchpad/usda/FoodData_Central_sr_legacy_food_csv_2018-04/'
foods={r['fdc_id']:r['description'] for r in csv.DictReader(open(D+'food.csv'))}
ings=json.load(open('../usda/ings.json'))
keys=set(x[4].lower() for x in ings)
print('unmapped:',sorted(keys-set(M)))
res={}
for k,(q,u) in M.items():
    rx=re.compile(q,re.I); hits=sorted([(len(v),i,v) for i,v in foods.items() if rx.search(v)])
    if not hits: print('MISS',k,'|',q); continue
    res[k]=hits[0][1]
    if len(hits)>1 and '--v' in sys.argv: print('multi',k,'->',hits[0][2],'| also',hits[1][2])
json.dump(res,open('ids.json','w'))
print('resolved',len(res))
