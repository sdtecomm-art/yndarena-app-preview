# Cost per serving (v30, 2026-12-16): an ESTIMATE from US national average retail prices.
# Sources (public, saved in this folder):
#   BLS Average Price Data via api.bls.gov (bls-average-prices.json), latest month published (mostly Nov 2026).
#   USDA ERS Meat Price Spreads retail prices (ers-retail-meat-egg-dairy.csv), BLS figures, Nov 2026.
#   USDA ERS Fruit and Vegetable Prices (ers-fruits-2023.csv, ers-vegetables-2023.csv), 2023 averages.
# Rules:
#   - Grams per ingredient come from the nutrition map (tools/nutrition/map.py), so cost follows the amount used.
#   - An ingredient with no national price uses the closest item in the same food group (listed in PROXY below).
#   - Pantry staples (spices, oil, vinegar, sauces, broth, baking basics, sweeteners) are not counted.
#   - Fish and shellfish have no national average price: recipes where they matter show no cost.
#   - A recipe shows a cost only if at least 85% of its non-staple weight is priced.
import csv, json, re, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'nutrition'))
from map import M
LB = 453.6
bls = {k[7:]: float(v[2]) for k, v in json.load(open(os.path.join(HERE, 'bls-average-prices.json'))).items()}
def ers(fn):
    out = {}
    for r in csv.DictReader(open(os.path.join(HERE, fn), encoding='utf-8-sig')):
        name = r.get('Fruit') or r.get('Vegetable')
        out[(name, r['Form'])] = (float(r['AverageRetailPrice']), r['AverageRetailPriceUnitOfMeasure'])
    return out
F, V = ers('ers-fruits-2023.csv'), ers('ers-vegetables-2023.csv')
def lb(p): return p / LB
def ersp(tab, name, form='Fresh'):
    p, unit = tab[(name, form)]
    return p / 473 if 'pint' in unit else p / LB  # juice is per pint (about 473 g)

# Price keys: $ per gram.
P = {
 'flour': lb(bls['701111']), 'rice': lb(bls['701312']), 'pasta': lb(bls['701322']), 'bread': lb(bls['702111']), 'sugar': lb(bls['715211']),
 'butter': lb(bls['FS1101']), 'egg': bls['708111'] / 12 / 50, 'milk': bls['709112'] / 3900, 'yogurt': bls['FJ4101'] / 227,
 'cheese': lb(bls['710212']), 'icecream': bls['710411'] / 1040,
 'groundbeef': lb(bls['703112']), 'leanbeef': lb(bls['703113']), 'roast': lb(bls['703213']), 'stewbeef': lb(bls['703432']), 'steak': lb(bls['FC3101']), 'sirloin': lb(bls['703613']),
 'bacon': lb(bls['704111']), 'porkchop': lb(bls['704212']), 'ham': lb(bls['FD2101']), 'pork': lb(bls['FD4101']),
 'chickenwhole': lb(bls['706111']), 'chickenlegs': lb(bls['706212']), 'chickenbreast': lb(bls['FF1101']),
 'coffee': lb(bls['717311']) * 10 / 237, 'wine': bls['720311'] / 1000, 'soda': bls['FN1101'] / 2000, 'chips': lb(bls['718311']),
 'lemon': lb(bls['711412']), 'banana': lb(bls['711211']), 'strawberry': bls['711415'] / 340, 'potato': lb(bls['712112']), 'tomato': lb(bls['712311']),
 'apple': ersp(F, 'Apples'), 'blueberry': ersp(F, 'Blueberries'), 'raspberry': ersp(F, 'Raspberries'), 'berries': ersp(F, 'Berries, mixed', 'Frozen'),
 'orange': ersp(F, 'Oranges'), 'oj': ersp(F, 'Oranges, ready to drink', 'Juice'), 'grapefruit': ersp(F, 'Grapefruit'), 'grapefruitjuice': ersp(F, 'Grapefruit, ready to drink', 'Juice'),
 'pineapple': ersp(F, 'Pineapple'), 'pineapplecan': ersp(F, 'Pineapple, in juice', 'Canned'), 'pineapplejuice': ersp(F, 'Pineapple, ready to drink', 'Juice'),
 'mango': ersp(F, 'Mangoes'), 'peach': ersp(F, 'Peaches'), 'watermelon': ersp(F, 'Watermelon'), 'dates': ersp(F, 'Dates', 'Dried'), 'raisins': ersp(F, 'Grapes (raisins)', 'Dried'),
 'driedcranberry': ersp(F, 'Cranberries', 'Dried'), 'cherry': ersp(F, 'Cherries'), 'pear': ersp(F, 'Pears'), 'grapejuice': ersp(F, 'Grapes, ready to drink', 'Juice'),
 'avocado': ersp(V, 'Avocados'), 'broccoli': ersp(V, 'Broccoli florets'), 'cabbage': ersp(V, 'Cabbage, green'), 'redcabbage': ersp(V, 'Cabbage, red'), 'carrot': ersp(V, 'Carrots, raw whole'),
 'cauliflower': ersp(V, 'Cauliflower heads'), 'celery': ersp(V, 'Celery, trimmed bunches'), 'corn': ersp(V, 'Corn'), 'corncan': ersp(V, 'Corn', 'Canned'), 'cornfrozen': ersp(V, 'Corn', 'Frozen'),
 'cucumber': ersp(V, 'Cucumbers with peel'), 'greenbeans': ersp(V, 'Green beans'), 'peasfrozen': ersp(V, 'Green peas', 'Frozen'), 'greenpepper': ersp(V, 'Green peppers'), 'redpepper': ersp(V, 'Red peppers'),
 'kale': ersp(V, 'Kale'), 'lettuce': ersp(V, 'Lettuce, iceberg'), 'romaine': ersp(V, 'Lettuce, romaine, heads'), 'mushroom': ersp(V, 'Mushrooms, whole'), 'onion': ersp(V, 'Onions'),
 'spinach': ersp(V, 'Spinach, eaten raw'), 'sweetpotato': ersp(V, 'Sweet potatoes'), 'cherrytomato': ersp(V, 'Tomatoes, grape and cherry'), 'tomatocan': ersp(V, 'Tomatoes', 'Canned'),
 'zucchini': ersp(V, 'Zucchini'), 'asparagus': ersp(V, 'Asparagus'), 'squash': ersp(V, 'Butternut squash'), 'brussels': ersp(V, 'Brussels sprouts'), 'olives': ersp(V, 'Olives', 'Canned'),
 'beanscan': ersp(V, 'Black beans', 'Canned'), 'lentils': ersp(V, 'Lentils', 'Dried'), 'mixedveg': ersp(V, 'Mixed vegetables, peas and carrots', 'Frozen'), 'pumpkin': ersp(V, 'Pumpkin', 'Canned'),
 'radish': ersp(V, 'Radish'), 'collards': ersp(V, 'Collard greens'), 'eggplant': ersp(V, 'Zucchini'), 'potatofrozen': ersp(V, 'Potatoes, french fries', 'Frozen'), 'artichoke': ersp(V, 'Artichoke', 'Canned'),
 'beets': ersp(V, 'Beets', 'Canned'), 'okra': ersp(V, 'Okra'),
}
# Closest item in the same food group, for ingredients without a national average (shown in the How we price note).
PROXY = {'eggplant': 'zucchini', 'herbs': 'spinach', 'leek': 'onion', 'garlic': 'onion', 'ginger': 'onion', 'jalapeno': 'greenpepper',
         'deli': 'ham', 'sausage': 'pork', 'turkey': 'chickenwhole', 'groundturkey': 'chickenbreast', 'thighs': 'chickenbreast',
         'softcheese': 'yogurt', 'cream': 'yogurt', 'oats': 'flour', 'tortilla': 'bread', 'dough': 'bread', 'lime': 'lemon'}
for k, v in PROXY.items(): P.setdefault(k, P[v])

STAPLE = 'STAPLE'; NONE = None
# First match wins. Patterns run on the ingredient name in lowercase.
RULES = [
 (r'\b(salt|black pepper|white pepper|peppercorns|cayenne pepper|paprika|cumin|oregano|thyme|basil, dried|dried|cinnamon|nutmeg|cloves|cayenne|turmeric|garam|curry powder|chili powder|seasoning|spice|allspice|bay leaves|mustard seeds|flakes|powder\b(?!ed)|vanilla|extract|yeast|baking (powder|soda)|cornstarch)', STAPLE),
 (r'onion powder|garlic powder|cocoa|chocolate protein', STAPLE),
 (r'\boil\b|vinegar|soy sauce|fish sauce|sriracha|hot sauce|worcestershire|mustard|ketchup|mayonnaise|relish|bbq|teriyaki|sweet chili|tahini|miso|curry paste|chipotle|chili crisp|balsamic|honey|maple|syrup|grenadine|broth|stock|bouillon|tomato paste|caesar|ranch|dressing|tartar|jam\b|cooking spray|\bice\b|^water|warm water|cold water|everything bagel|sesame seeds|panko|breadcrumbs|croutons|enchilada sauce|salsa|pizza sauce|marinara|tomato sauce|pickle|pepperoncini|capers|condensed milk|powdered sugar|brown sugar|cornmeal|semolina', STAPLE),
 (r'shrimp|cod|salmon|tilapia|tuna|fish|halibut|haddock|crab', NONE),
 (r'peanut|pecan|pistachio|almond|walnut|cashew|chocolate|coconut milk|tofu|chia|dumplings', NONE),
 (r'tortilla(?! chips)', 'tortilla'), (r'couscous', 'pasta'), (r'gnocchi', 'pasta'), (r'grits', 'flour'), (r'crackers', 'bread'), (r'wrappers', 'dough'), (r'cut vegetables', 'carrot'),
 (r'sliced roast turkey', 'deli'), (r'pork loin roast', 'pork'), (r'heavy cream', 'cream'),
 (r'ground beef|ground chuck', 'groundbeef'), (r'chuck|short ribs|roast(?!ed)', 'roast'), (r'beef for stew|stew', 'stewbeef'),
 (r'sirloin|tenderloin steak|strip steak|flank|skirt|steak', 'steak'),
 (r'bacon', 'bacon'), (r'pork chop|loin chop', 'porkchop'), (r'spiral-sliced ham|\bham\b', 'ham'),
 (r'salami|pepperoni|mortadella|prosciutto|deli', 'deli'), (r'sausage', 'sausage'), (r'pork', 'pork'),
 (r'ground turkey|turkey sausage', 'groundturkey'), (r'whole turkey|turkey', 'turkey'),
 (r'chicken breast|chicken tenders|cutlets|rotisserie', 'chickenbreast'), (r'thighs|ground chicken', 'thighs'), (r'drumstick|leg quarters|chicken legs', 'chickenlegs'), (r'whole chicken', 'chickenwhole'),
 (r'egg white|\beggs?\b|egg yolk', 'egg'),
 (r'butter(?!milk|nut| lettuce)', 'butter'), (r'buttermilk|\bmilk\b|half-and-half', 'milk'), (r'yogurt', 'yogurt'), (r'ice cream', 'icecream'),
 (r'heavy cream|whipped cream|clotted|sour cream|cream cheese|mascarpone|ricotta|cottage cheese|soft cheese', 'softcheese'),
 (r'cheddar|mozzarella|parmesan|provolone|swiss|gruyere|jack|feta|halloumi|goat cheese|brie|burrata|cheese', 'cheese'),
 (r'coffee', 'coffee'), (r'wine|prosecco|limoncello', 'wine'), (r'beer|ginger ale|soda|sparkling', 'soda'), (r'tortilla chips|kettle chips|chips\b(?! ?\()', 'chips'),
 (r'pineapple juice', 'pineapplejuice'), (r'pineapple', 'pineapplecan'), (r'grapefruit juice', 'grapefruitjuice'), (r'grapefruit', 'grapefruit'),
 (r'orange juice', 'oj'), (r'cranberry juice', 'grapejuice'), (r'lemon juice|lime juice', 'lemon'),
 (r'lemon|lime', 'lemon'), (r'zest', 'lemon'), (r'banana', 'banana'), (r'strawberr', 'strawberry'), (r'blueberr', 'blueberry'), (r'raspberr', 'raspberry'), (r'berries', 'berries'),
 (r'\bapple', 'apple'), (r'orange', 'orange'), (r'mango', 'mango'), (r'peach', 'peach'), (r'watermelon', 'watermelon'), (r'dates', 'dates'), (r'raisin', 'raisins'),
 (r'dried cranberr', 'driedcranberry'), (r'cranberr', 'driedcranberry'), (r'cherr(y|ies)(?! tomato)', 'cherry'), (r'pear\b', 'pear'),
 (r'sweet potato', 'sweetpotato'), (r'french fries|hash brown', 'potatofrozen'), (r'potato(?!.*gnocchi)', 'potato'),
 (r'cherry tomato|grape tomato', 'cherrytomato'), (r'sun-dried', NONE), (r'crushed tomatoes|diced tomatoes|canned tomato', 'tomatocan'), (r'tomato', 'tomato'),
 (r'avocado', 'avocado'), (r'broccoli', 'broccoli'), (r'red cabbage', 'redcabbage'), (r'cabbage|coleslaw|bok choy', 'cabbage'), (r'carrot', 'carrot'),
 (r'cauliflower', 'cauliflower'), (r'celery', 'celery'), (r'frozen corn|corn, thawed', 'cornfrozen'), (r'ears of corn|\bcorn\b', 'corn'),
 (r'cucumber', 'cucumber'), (r'green beans', 'greenbeans'), (r'peas and carrots|mixed vegetables', 'mixedveg'), (r'chickpeas', 'beanscan'), (r'peas\b|edamame', 'peasfrozen'),
 (r'jalape|poblano|chile', 'jalapeno'), (r'red bell|red pepper(?! flakes)|roasted red|bell pepper', 'redpepper'), (r'green pepper', 'greenpepper'),
 (r'kale', 'kale'), (r'romaine', 'romaine'), (r'lettuce|salad greens|arugula', 'lettuce'), (r'mushroom', 'mushroom'),
 (r'leek', 'leek'), (r'shallot|onion|scallion', 'onion'), (r'garlic', 'garlic'), (r'ginger', 'ginger'),
 (r'spinach', 'spinach'), (r'zucchini|yellow squash', 'zucchini'), (r'eggplant', 'eggplant'), (r'asparagus', 'asparagus'), (r'butternut|squash|kabocha', 'squash'),
 (r'brussels', 'brussels'), (r'olives', 'olives'), (r'artichoke', 'artichoke'), (r'beet', 'beets'), (r'pumpkin', 'pumpkin'), (r'radish', 'radish'),
 (r'beans|chickpeas', 'beanscan'), (r'lentils', 'lentils'),
 (r'parsley|cilantro|basil|mint|dill|rosemary|sage|chives|thyme|herbs', 'herbs'),
 (r'all-purpose flour|bread flour|\bflour\b', 'flour'), (r'oats|granola', 'oats'), (r'rice(?! paper| vermicelli| noodles| cereal)', 'rice'),
 (r'spaghetti|linguine|penne|ziti|rigatoni|rotini|fusilli|orzo|orecchiette|shells|capellini|lasagna|ditalini|pasta|macaroni|noodles|lo mein', 'pasta'),
 (r'tortilla', 'tortilla'), (r'pizza dough|puff pastry|\bdough\b', 'dough'),
 (r'bread|baguette|bun|rolls|naan|pita|focaccia|ciabatta|sourdough|bagel', 'bread'), (r'\bsugar\b', 'sugar'),
]
def key_of(name, aisle):
    for rx, k in RULES:
        if re.search(rx, name): return k
    return STAPLE if aisle == 'S' else NONE

def run(ings_path, out_js):
    ings = json.load(open(ings_path))
    W = {'lb': LB, 'oz': 28.35}
    rec, unpriced, keys = {}, {}, {}
    for rid, serv, qty, unit, name, aisle in [x[:6] for x in ings]:
        k = name.lower(); u = unit or 'ea'
        g = M[k][1].get(u); g = W.get(u) if g is None else g
        if not qty or not g: continue
        grams = qty * g
        pk = key_of(k, aisle); keys[k] = pk
        t = rec.setdefault(rid, {'serv': serv, 'usd': 0.0, 'priced': 0.0, 'unpriced': 0.0, 'fish': False})
        if pk == STAPLE: continue
        if pk is None:
            t['unpriced'] += grams; unpriced.setdefault(k, set()).add(rid)
            if re.search(r'shrimp|cod|salmon|tilapia|tuna|fish|halibut|haddock|crab', k): t['fish'] = True
            continue
        t['usd'] += grams * P[pk]; t['priced'] += grams
    out = {}
    for rid, t in sorted(rec.items()):
        share = t['priced'] / ((t['priced'] + t['unpriced']) or 1)
        if share >= 0.85: out[rid] = round(t['usd'] / t['serv'], 2)
    return out, rec, unpriced, keys

if __name__ == '__main__':
    out, rec, unpriced, keys = run(sys.argv[1], None)
    if '--keys' in sys.argv:
        for k, v in sorted(keys.items()): print(f'{str(v):14} {k}')
    print('priced', len(out), 'of', len(rec))
    for k, v in sorted(unpriced.items(), key=lambda x: -len(x[1])): print('UNPRICED', k, len(v))
    for rid, t in sorted(rec.items()):
        if rid not in out: print('NOCOST', rid, 'fish' if t['fish'] else '', round(t['priced'] / ((t['priced'] + t['unpriced']) or 1), 2))
    js = os.path.join(HERE, '..', '..', 'src', 'data', 'cost.js')
    with open(js, 'w') as f:
        f.write('// v30 (2026-12-16): estimated cost per serving in US dollars, from national average retail prices\n')
        f.write('// (BLS Average Price Data, Nov 2026; USDA ERS meat, egg and dairy retail prices, Nov 2026; USDA ERS fruit and\n')
        f.write('// vegetable prices, 2023). Pantry staples are not counted. Generated by tools/prices/price.py; do not edit by hand.\n')
        f.write('export const COST = {\n' + ''.join(f"  '{k}': {v:.2f},\n" for k, v in sorted(out.items())) + '};\n')
    for rid, v in sorted(out.items(), key=lambda x: -x[1]): print(f'{v:6.2f} {rid}')
