// v22 (2026-12-09): how recipes are explored, as studied in well-rated recipe apps: a few big ways in ("Explore by"),
// each one a list of options with a small 3D icon, combined freely. Every option names the 3D icon it shows
// (src/assets/3d/<art>.webp); until the owner's ChatGPT icons arrive, an option without art shows text only.
//
// Each recipe carries: meal [], protein, diet, contains [], cuisine, occasion [], method [], time (hands-on minutes).

export const DIMS = [
  { id: 'meal', label: 'Meal type', art: 't-meal', options: [
    ['breakfast', 'Breakfast', 'x-breakfast'], ['lunch', 'Lunch', 'x-lunch'], ['dinner', 'Dinner', 'plate-served'],
    ['snack', 'Snacks & starters', 'x-snack'], ['dessert', 'Dessert', 'x-dessert'], ['drink', 'Drinks', 'x-drink'],
  ] },
  { id: 'protein', label: 'Ingredients', art: 't-ingredients', options: [
    ['chicken', 'Chicken', 'x-chicken'], ['beef', 'Beef', 'x-beef'], ['pork', 'Pork', 'x-pork'], ['turkey', 'Turkey', 'x-turkey'],
    ['fish', 'Fish', 'f-fish'], ['shellfish', 'Shrimp', 'x-shrimp'], ['egg', 'Eggs', 'x-eggs'], ['plant', 'Beans & tofu', 'x-beans'],
    ['fruit', 'Fruit', 'x-fruit'], ['veg', 'Vegetables', 'f-vegetarian'],
  ] },
  { id: 'diet', label: 'Dietary', art: 't-dietary', options: [
    ['vegetarian', 'Vegetarian', 'f-vegetarian'], ['vegan', 'Vegan', 'f-vegan'], ['pescatarian', 'Pescatarian', 'f-fish'],
    ['nogluten', 'No gluten', 'f-nogluten'], ['nodairy', 'No dairy', 'f-nodairy'], ['nonuts', 'No nuts', 'x-nonuts'],
  ] },
  { id: 'cuisine', label: 'Cuisine', art: 't-cuisine', options: [
    ['american', 'American', 'x-american'], ['mexican', 'Mexican', 'x-mexican'], ['latin', 'Latin American', 'x-latin'],
    ['italian', 'Italian', 'x-italian'], ['french', 'French', 'x-french'], ['mediterranean', 'Mediterranean', 'x-mediterranean'],
    ['asian', 'Asian', 'x-asian'], ['indian', 'Indian', 'x-indian'],
  ] },
  { id: 'occasion', label: 'Occasion', art: 't-occasion', options: [
    ['weeknight', 'Weeknight', 'x-weeknight'], ['mealprep', 'Meal prep', 'x-mealprep'], ['kids', 'Kid-friendly', 'x-kids'],
    ['comfort', 'Comfort food', 'x-comfort'], ['datenight', 'Date night', 'x-datenight'], ['crowd', 'Feeding a crowd', 'x-crowd'],
    ['budget', 'On a budget', 'x-budget'],
  ] },
  { id: 'method', label: 'Method', art: 't-method', options: [
    ['sheet-pan', 'Sheet pan', 'x-sheetpan'], ['one-pot', 'One pot', 'x-onepot'], ['skillet', 'Skillet', 'x-skillet'],
    ['oven', 'Oven-baked', 'x-oven'], ['slow-cooker', 'Slow cooker', 'x-slowcooker'], ['air-fryer', 'Air fryer', 'x-airfryer'],
    ['grill', 'Grill', 'x-grill'], ['no-cook', 'No cook', 'x-nocook'],
  ] },
  { id: 'time', label: 'Time', art: 'f-quick', options: [
    ['15', '15 min or less', 'x-15'], ['20', '20 min or less', 'f-quick'], ['30', '30 min or less', 'f-30'], ['45', 'Up to 45 min', 'x-45'],
  ] },
];
export const DIM = Object.fromEntries(DIMS.map((d) => [d.id, d]));
export const optLabel = (dim, key) => DIM[dim]?.options.find((o) => o[0] === key)?.[1] || key;

const NUTS = ['peanut', 'treenut'];
// Does a recipe match one option of one way in? Options of the same way are OR, different ways are AND.
export function matchOpt(r, dim, key) {
  if (r.family) return false;
  switch (dim) {
    case 'meal': return (r.meal || ['dinner']).includes(key);
    case 'protein': return r.protein === key || (key === 'veg' && (r.diet === 'vegetarian' || r.diet === 'vegan') && r.protein !== 'fruit');
    case 'diet':
      if (key === 'vegetarian') return r.diet === 'vegetarian' || r.diet === 'vegan';
      if (key === 'vegan') return r.diet === 'vegan';
      if (key === 'pescatarian') return r.diet !== 'meat';
      if (key === 'nogluten') return !r.contains.includes('gluten');
      if (key === 'nodairy') return !r.contains.includes('dairy');
      if (key === 'nonuts') return !r.contains.some((c) => NUTS.includes(c));
      return true;
    case 'cuisine': return r.cuisine === key;
    case 'occasion': return (r.occasion || []).includes(key);
    case 'method': return (r.method || []).includes(key) || (r.ways || []).some((w) => w.method === key);
    case 'time': return !r.slow && r.time <= Number(key);
    default: return true;
  }
}
export function matchSel(r, sel = {}) {
  return Object.entries(sel).every(([dim, keys]) => !keys?.length || keys.some((k) => matchOpt(r, dim, k)));
}
export const selCount = (sel = {}) => Object.values(sel).reduce((n, k) => n + (k?.length || 0), 0);

// The quick ways in shown first in Cook ("Popular"): each is a ready selection.
export const POPULAR = [
  ['20', '20 min or less', 'f-quick', { time: ['20'] }],
  ['breakfast', 'Breakfast', 'x-breakfast', { meal: ['breakfast'] }],
  ['lunch', 'Lunch', 'x-lunch', { meal: ['lunch'] }],
  ['slow', 'Slow cooker', 'x-slowcooker', { method: ['slow-cooker'] }],
  ['airfryer', 'Air fryer', 'x-airfryer', { method: ['air-fryer'] }],
  ['vegetarian', 'Vegetarian', 'f-vegetarian', { diet: ['vegetarian'] }],
  ['mealprep', 'Meal prep', 'x-mealprep', { occasion: ['mealprep'] }],
  ['kids', 'Kid-friendly', 'x-kids', { occasion: ['kids'] }],
  ['dessert', 'Dessert', 'x-dessert', { meal: ['dessert'] }],
  ['drink', 'Drinks', 'x-drink', { meal: ['drink'] }],
];
// Old quick filters (v21 links and saved state) mapped to the new selections.
export const LEGACY = {
  quick: { time: ['20'] }, 30: { time: ['30'] }, vegetarian: { diet: ['vegetarian'] }, vegan: { diet: ['vegan'] },
  nogluten: { diet: ['nogluten'] }, nodairy: { diet: ['nodairy'] }, fish: { protein: ['fish'] }, meat: { protein: ['chicken', 'beef', 'pork', 'turkey'] },
};

export const MEALS = [['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snack', 'Snack'], ['dessert', 'Dessert'], ['drink', 'Drink']];
export const mealLabel = (k) => (MEALS.find((m) => m[0] === k) || [k, k])[1];

// Time as people read it: hands-on minutes, plus the hours a slow cooker works alone.
export const timeText = (r) => (r.slow ? `${r.time} min + ${r.slow} slow cooker` : r.time ? `${r.time} min` : '');
