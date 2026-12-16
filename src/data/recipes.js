// Yndarena dinners (v12, 2026-11-09). 36 everyday dinners for 4, in US units.
//
// Status: KITCHEN DRAFTS. Written for Yndarena from standard home-cooking methods (ingredient lists and plain
// directions are not protected by copyright; no third-party recipe text, photo or layout was copied). They have
// NOT been cooked and tested yet: amounts and times must be confirmed in Yndarena's kitchen before launch.
//
// Verified facts used in every recipe (USDA FSIS Safe Minimum Internal Temperature Chart; USDA leftovers guidance):
//   poultry, ground poultry 165°F · ground beef/pork 160°F · whole cuts of beef, pork 145°F + 3 min rest ·
//   fish 145°F · egg dishes 160°F · leftovers: refrigerate within 2 hours, eat within 3–4 days.
// Board guidance follows USDA cross-contamination advice: raw meat, poultry and seafood on their own board,
// produce on another, bread on another. That is exactly the three Yndarena boards.
//
// Ingredient row: [quantity, unit, item, aisle, note?]
//   aisle: P produce · M meat & seafood · D dairy & eggs · B bakery · A pantry · F frozen · S spices & oils
// Prep rows by board: m = Meat & Fish · v = Fruits & Vegetables · c = Cheese & Bread
// diet: meat | fish | vegetarian | vegan · protein: chicken | beef | pork | turkey | fish | shellfish | plant | egg
// contains: gluten | dairy | egg | soy | fish | shellfish | peanut | treenut | sesame

import { MORE, TAGS } from './recipes-more.js';
import { V27 } from './recipes-v27.js';
import { V27B } from './recipes-v27b.js';
import { V27C } from './recipes-v27c.js';
import { V29A } from './recipes-v29a.js';
import { V29B } from './recipes-v29b.js';
import { V29C } from './recipes-v29c.js';
import { V29D } from './recipes-v29d.js';
import { COST } from './cost.js';

export const AISLES = [
  ['P', 'Produce'], ['M', 'Meat & seafood'], ['D', 'Dairy & eggs'], ['B', 'Bakery'], ['A', 'Pantry'], ['F', 'Frozen'], ['S', 'Spices & oils'],
  ['O', 'For your family recipes'],
];
export const BOARDS = {
  v: { name: 'Fruits & Vegetables', short: 'Vegetables board' },
  c: { name: 'Cheese & Bread', short: 'Cheese & Bread board' },
  m: { name: 'Meat & Fish', short: 'Meat & Fish board' },
};
// Cut in this order so nothing raw from the meat board touches what you eat uncooked.
export const BOARD_ORDER = ['v', 'c', 'm'];
// Most kitchens already have these: shown apart in the shopping list.
export const STAPLES = new Set(['salt', 'black pepper', 'olive oil', 'neutral oil']);

export const SAFE = {
  poultry: 'Cook chicken and turkey to 165°F in the thickest part. Use a thermometer: color isn’t a reliable sign.',
  ground: 'Cook ground beef and pork to 160°F.',
  whole: 'Cook steaks, chops and roasts to 145°F, then let them rest 3 minutes before slicing.',
  fish: 'Cook fish to 145°F, or until it flakes easily with a fork.',
  shellfish: 'Cook shrimp until pink and opaque all the way through.',
  egg: 'Cook egg dishes to 160°F, until set in the center.',
};
export const LEFTOVERS = 'Leftovers: into the fridge within 2 hours, eat within 3 to 4 days.';

// v21 photos (2026-12-09, owner): generated for Yndarena from our own recipe names, styled after a study of
// well-rated recipe apps; no third-party photo was used as a source.
const PHOTOS = Object.fromEntries(Object.entries(import.meta.glob('../media/recipes/*.webp', { eager: true, import: 'default' }))
  .map(([k, v]) => [k.split('/').pop().replace('.webp', ''), v]));
const R = (o) => ({ servings: 4, meal: ['dinner'], method: [], occasion: [], photo: PHOTOS[o.id] || null, ...o, steps: o.steps || o.ways?.[0]?.steps || [] });

export const RECIPES = [
  // ---------- Chicken ----------
  R({ id: 'lemon-chicken-sheet-pan', name: 'Sheet-pan lemon chicken with potatoes and green beans', diet: 'meat', protein: 'chicken', time: 45, contains: [], safe: 'poultry',
    blurb: 'One pan, crisp potatoes, bright lemon.',
    ing: [[1.75, 'lb', 'boneless skinless chicken thighs', 'M'], [1.5, 'lb', 'baby potatoes', 'P'], [12, 'oz', 'green beans', 'P'], [1, '', 'lemon', 'P'], [3, 'clove', 'garlic', 'P'], [3, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'dried oregano', 'S'], [1, 'tsp', 'salt', 'S'], [0.5, 'tsp', 'black pepper', 'S']],
    prep: { v: ['Cut the baby potatoes in half through the middle so each has a flat side to brown on.', 'Snap or cut the stem ends off the green beans.', 'Mince the garlic. Grate the yellow zest off the lemon, then cut half of it into thin rounds and keep the other half for squeezing.'], m: ['Pat the chicken thighs dry with paper towels and cut off any large pieces of fat.'] },
    ahead: ['Trim the green beans and mince the garlic.'],
    steps: ['Heat the oven to 425°F. On a large sheet pan, toss the potatoes with 1 tbsp oil and a pinch of salt. Turn them cut side down so they touch the pan, and roast 15 minutes.', 'Meanwhile, in a bowl, toss the chicken with the rest of the oil, the garlic, lemon zest, oregano, salt and pepper until every piece is coated.', 'Take the pan out. Push the potatoes to the sides, lay the chicken thighs flat in the middle, and scatter the green beans and lemon rounds around them.', 'Roast 20 to 25 minutes, until the chicken is golden and 165°F in the thickest part, and the potatoes are crisp underneath.', 'Squeeze the lemon half over everything and serve straight from the pan.'] }),
  R({ id: 'chicken-broccoli-stir-fry', name: 'Chicken and broccoli stir-fry with rice', diet: 'meat', protein: 'chicken', time: 30, contains: ['soy', 'gluten'], safe: 'poultry',
    blurb: 'Faster than takeout, and you know what’s in it.',
    ing: [[1.5, 'cup', 'long-grain white rice', 'A'], [1.5, 'lb', 'boneless skinless chicken breast', 'M'], [12, 'oz', 'broccoli florets', 'P'], [1, '', 'red bell pepper', 'P'], [3, 'clove', 'garlic', 'P'], [1, 'tbsp', 'fresh ginger, grated', 'P'], [0.25, 'cup', 'low-sodium soy sauce', 'A'], [1, 'tbsp', 'honey', 'A'], [1, 'tbsp', 'cornstarch', 'A'], [2, 'tbsp', 'neutral oil', 'S']],
    prep: { v: ['Cut the broccoli into bite-size florets, all about the same size so they cook evenly.', 'Cut the bell pepper into thin strips.', 'Mince the garlic and grate the ginger.'], m: ['Cut the chicken into 1-inch cubes.'] },
    ahead: ['Cut the broccoli and pepper, mince the garlic.', 'Mix the soy sauce, honey and cornstarch with 1/4 cup water.'],
    steps: ['Start the rice following the package so it is ready with everything else.', 'In a small bowl, whisk the soy sauce, honey, cornstarch and 1/4 cup water until no lumps of cornstarch are left. Keep it next to the stove.', 'Heat 1 tbsp oil in a large skillet over high heat until it shimmers. Add the chicken in one layer and leave it 2 minutes to brown, then stir. Cook 5 to 6 minutes in all, until 165°F. Move to a plate.', 'Add the rest of the oil, the broccoli and pepper. Stir often for 3 minutes, until the broccoli is bright green. Add the garlic and ginger and stir 30 seconds, until fragrant.', 'Return the chicken. Stir the sauce again (the cornstarch settles) and pour it in. Toss about 1 minute, until it thickens and coats everything with a shine.', 'Spoon rice into bowls and the stir-fry next to it.'] }),
  R({ id: 'chicken-fajitas', name: 'Chicken fajitas', diet: 'meat', protein: 'chicken', time: 30, contains: ['gluten', 'dairy'], safe: 'poultry',
    blurb: 'Everyone builds their own.',
    ing: [[1.5, 'lb', 'boneless skinless chicken breast', 'M'], [2, '', 'bell peppers', 'P'], [1, '', 'yellow onion', 'P'], [1, '', 'lime', 'P'], [2, 'tsp', 'chili powder', 'S'], [1, 'tsp', 'ground cumin', 'S'], [2, 'tbsp', 'neutral oil', 'S'], [1, 'tsp', 'salt', 'S'], [8, '', 'flour tortillas (8-inch)', 'B'], [0.5, 'cup', 'sour cream', 'D'], [1, 'jar', 'salsa (16 oz)', 'A']],
    prep: { v: ['Slice the peppers and onion into strips.', 'Cut the lime into wedges.'], m: ['Slice the chicken across into strips about as thick as a finger, so they cook fast and evenly.'] },
    ahead: ['Slice the peppers and onion.'],
    steps: ['Put the strips in a bowl with the chili powder, cumin, salt and 1 tbsp oil. Toss with your hands until every piece is coated red.', 'Heat a large skillet, cast iron if you have it, over medium-high heat until a drop of water sizzles and disappears. Spread the chicken in one layer.', 'Leave it alone for 2 to 3 minutes so it browns, then flip and stir. Cook 6 to 7 minutes in all, until golden at the edges and 165°F. Move to a plate.', 'Add the rest of the oil to the same pan, then the pepper and onion strips. Cook 5 minutes, stirring now and then, until they soften and get a few dark charred spots. The browned bits from the chicken add flavor.', 'Return the chicken to the pan, squeeze the lime over everything and toss to mix.', 'Warm the tortillas: wrap them in a damp paper towel and microwave 30 seconds, or warm each one 20 seconds per side in a dry pan.', 'Bring the skillet to the table with the tortillas, sour cream and salsa, and let everyone fill their own.'] }),
  R({ id: 'chicken-white-bean-kale-soup', name: 'Chicken, white bean and kale soup', diet: 'meat', protein: 'chicken', time: 40, contains: [], safe: 'poultry',
    blurb: 'A big pot that’s even better the next day.',
    ing: [[1, 'lb', 'boneless skinless chicken breast', 'M'], [1, '', 'yellow onion', 'P'], [2, '', 'carrots', 'P'], [2, '', 'celery ribs', 'P'], [3, 'clove', 'garlic', 'P'], [1, 'bunch', 'kale', 'P'], [2, 'can', 'cannellini beans (15 oz)', 'A'], [6, 'cup', 'low-sodium chicken broth', 'A'], [1, 'tsp', 'dried thyme', 'S'], [1, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'salt', 'S']],
    prep: { v: ['Dice the onion, carrots and celery into small pieces, about the size of a pea, so they soften quickly.', 'Mince the garlic.', 'Hold each kale stem and pull the leaves off with your other hand. Throw away the stems and chop the leaves into bite-size pieces.'] },
    ahead: ['Dice the onion, carrots and celery.', 'Chop the kale.'],
    steps: ['Heat the oil in a large pot over medium heat. Add the onion, carrots and celery and cook 6 minutes, stirring now and then, until the onion looks soft and see-through.', 'Stir in the garlic and thyme for 1 minute. Pour in the broth and slide in the whole chicken breasts.', 'Bring to a gentle simmer, small bubbles only, and cook 15 to 18 minutes, until the chicken is 165°F in the center.', 'Lift the chicken onto a plate. Hold it with one fork and pull it apart with another into thin shreds.', 'Drain and rinse the beans. Add them to the pot with the kale and simmer 5 minutes, until the kale is soft and dark green.', 'Return the chicken, taste and add salt if needed. Ladle into bowls.'] }),
  R({ id: 'greek-chicken-bowls', name: 'Greek chicken bowls with cucumber yogurt', diet: 'meat', protein: 'chicken', time: 35, contains: ['dairy'], safe: 'poultry',
    blurb: 'Fresh, cold and hot in one bowl.',
    ing: [[1.5, 'cup', 'long-grain white rice', 'A'], [1.5, 'lb', 'boneless skinless chicken thighs', 'M'], [1, '', 'cucumber', 'P'], [1, 'pint', 'cherry tomatoes', 'P'], [0.5, '', 'red onion', 'P'], [1, '', 'lemon', 'P'], [2, 'clove', 'garlic', 'P'], [1, 'cup', 'plain Greek yogurt', 'D'], [4, 'oz', 'feta cheese', 'D'], [1, 'tsp', 'dried oregano', 'S'], [2, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'salt', 'S']],
    prep: { v: ['Cut the cucumber into half-moons. Grate a quarter of it on the large holes of a grater and squeeze it in your hand to remove the water; this goes in the sauce.', 'Halve the tomatoes and slice the red onion as thin as you can.', 'Mince the garlic and juice the lemon.'], c: ['Crumble the feta into small chunks with your fingers.'], m: ['Pat the chicken thighs dry and trim off large pieces of fat.'] },
    ahead: ['Make the yogurt sauce: yogurt, grated cucumber, half the garlic, lemon juice, salt.'],
    steps: ['Start the rice following the package.', 'Rub the chicken with the oil, oregano, half the garlic and the salt.', 'Heat a skillet over medium-high heat. Lay the chicken flat and leave it 5 to 6 minutes, until it releases easily and is browned. Flip and cook 5 minutes more, to 165°F.', 'Rest the chicken 5 minutes on a board, then cut it into bite-size pieces.', 'Stir the yogurt with the grated cucumber, the rest of the garlic, a squeeze of lemon and a pinch of salt.', 'Build each bowl in sections: rice on one side, then chicken, cucumber, tomatoes and onion side by side. Add a big spoon of the yogurt sauce and scatter the feta on top.'] }),
  R({ id: 'chicken-cutlets-spaghetti', name: 'Crispy chicken cutlets with spaghetti and marinara', diet: 'meat', protein: 'chicken', time: 40, contains: ['gluten', 'dairy', 'egg'], safe: 'poultry',
    blurb: 'The weeknight version of a family favorite.',
    ing: [[1.5, 'lb', 'boneless skinless chicken breast', 'M'], [2, '', 'eggs', 'D'], [1, 'cup', 'Italian breadcrumbs', 'A'], [0.5, 'cup', 'grated parmesan', 'D'], [4, 'oz', 'mozzarella', 'D'], [1, 'jar', 'marinara sauce (24 oz)', 'A'], [12, 'oz', 'spaghetti', 'A'], [3, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'salt', 'S']],
    prep: { c: ['Cut the mozzarella into thin slices.'], m: ['Lay each chicken breast flat, press it down with your palm and slice it in half horizontally, like opening a book, to get 2 thin cutlets. Pat them dry.'] },
    ahead: ['Slice the mozzarella.'],
    steps: ['Bring a big pot of salted water to a boil for the spaghetti. Warm the marinara in a small pot over low heat.', 'Set up 2 shallow plates: one with the eggs beaten with a fork, one with the breadcrumbs mixed with the parmesan.', 'Dip a cutlet in the egg and let the extra drip off. Lay it in the crumbs and press on both sides so they stick all over. Repeat with all the cutlets and set them on a plate.', 'Cook the spaghetti following the package.', 'Heat the oil in a large skillet over medium heat. Fry the cutlets 3 to 4 minutes per side without moving them, until deep golden and 165°F inside. Fry in 2 batches if they don’t fit flat.', 'Lay a slice of mozzarella and a spoon of sauce on each cutlet. Cover the pan 1 minute, until the cheese melts.', 'Drain the spaghetti, toss it with most of the sauce, and serve a cutlet next to each pile of pasta.'] }),
  R({ id: 'honey-garlic-drumsticks', name: 'Honey-garlic drumsticks with roasted carrots', diet: 'meat', protein: 'chicken', time: 50, contains: ['soy', 'gluten'], safe: 'poultry',
    blurb: 'Sticky, sweet and easy on a weeknight.',
    ing: [[8, '', 'chicken drumsticks', 'M'], [1, 'lb', 'carrots', 'P'], [3, 'clove', 'garlic', 'P'], [3, 'tbsp', 'honey', 'A'], [2, 'tbsp', 'low-sodium soy sauce', 'A'], [2, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'salt', 'S']],
    prep: { v: ['Peel the carrots and cut them into sticks about the size of a finger.', 'Mince the garlic.'], m: ['Pat the drumsticks very dry with paper towels so the skin can brown.'] },
    ahead: ['Cut the carrots.', 'Mix the honey, soy sauce and garlic.'],
    steps: ['Heat the oven to 425°F. On a sheet pan, toss the drumsticks and carrots with the oil and salt. Spread them out so nothing overlaps.', 'Roast 25 minutes, until the skin starts to turn golden.', 'Meanwhile, stir the honey, soy sauce and garlic in a small bowl.', 'Brush the glaze all over the drumsticks, turning them with tongs. Toss the carrots in the pan juices.', 'Roast 10 to 15 minutes more, until the skin is sticky and dark golden and the meat is 165°F near the bone. Spoon the pan juices over before serving.'] }),
  // ---------- Beef ----------
  R({ id: 'beef-tacos', name: 'Weeknight beef tacos', diet: 'meat', protein: 'beef', time: 25, contains: ['dairy'], safe: 'ground',
    blurb: 'Taco night in 25 minutes.',
    ing: [[1, 'lb', 'ground beef', 'M'], [1, '', 'yellow onion', 'P'], [1, '', 'small head iceberg lettuce', 'P'], [2, '', 'tomatoes', 'P'], [1, '', 'lime', 'P'], [2, 'tsp', 'chili powder', 'S'], [1, 'tsp', 'ground cumin', 'S'], [1, 'tsp', 'salt', 'S'], [8, '', 'corn tortillas (6-inch)', 'B'], [1, 'cup', 'shredded cheddar', 'D']],
    prep: { v: ['Dice the onion and tomatoes small.', 'Cut the lettuce in half, lay it flat side down and slice it into thin ribbons.', 'Cut the lime into wedges.'], c: ['Shred the cheddar on the large holes of a grater if it isn’t pre-shredded.'] },
    ahead: ['Dice the onion and tomatoes, shred the lettuce.'],
    steps: ['Put the beef and onion in a large skillet over medium-high heat. Break the meat into small crumbles with a wooden spoon as it cooks.', 'Cook 7 to 8 minutes, until no pink is left and it reaches 160°F. Tip the pan and spoon off the fat.', 'Stir in the chili powder, cumin, salt and 1/3 cup water. Simmer 3 minutes, until the liquid is almost gone and the meat looks saucy.', 'Warm the tortillas one by one in a dry pan, 20 seconds per side, and stack them under a towel so they stay soft.', 'Fill each tortilla down the middle: beef first, then lettuce, tomato and cheese on top. Fold in half and squeeze lime over.'] }),
  R({ id: 'beef-and-broccoli', name: 'Beef and broccoli with rice', diet: 'meat', protein: 'beef', time: 30, contains: ['soy', 'gluten'], safe: 'whole',
    blurb: 'Thin-sliced steak, glossy sauce.',
    ing: [[1.5, 'cup', 'long-grain white rice', 'A'], [1, 'lb', 'flank steak', 'M'], [12, 'oz', 'broccoli florets', 'P'], [3, 'clove', 'garlic', 'P'], [1, 'tbsp', 'fresh ginger, grated', 'P'], [0.25, 'cup', 'low-sodium soy sauce', 'A'], [1, 'tbsp', 'brown sugar', 'A'], [1, 'tbsp', 'cornstarch', 'A'], [2, 'tbsp', 'neutral oil', 'S']],
    prep: { v: ['Cut the broccoli into small florets.', 'Mince the garlic and grate the ginger.'], m: ['Look at the steak: the lines running through it are the grain. Slice across those lines into very thin strips, about 1/4 inch. This keeps the beef tender.'] },
    ahead: ['Cut the broccoli and mix the sauce.'],
    steps: ['Start the rice following the package.', 'Whisk the soy sauce, brown sugar, cornstarch and 1/3 cup water until smooth.', 'Heat 1 tbsp oil in a large skillet over high heat until it smokes lightly. Add a third of the beef in one layer and sear 1 minute per side, until browned. Move to a plate and repeat. Small batches brown instead of steaming.', 'Add the rest of the oil, the broccoli and 2 tbsp water. Cover and cook 3 minutes, until bright green and just tender.', 'Add the garlic and ginger for 30 seconds. Return the beef, stir the sauce and pour it in. Toss 1 minute, until glossy and thick.', 'Serve over the rice.'] }),
  R({ id: 'spaghetti-meat-sauce', name: 'Spaghetti with meat sauce', diet: 'meat', protein: 'beef', time: 40, contains: ['gluten', 'dairy'], safe: 'ground',
    blurb: 'The one everybody eats.',
    ing: [[1, 'lb', 'ground beef', 'M'], [1, '', 'yellow onion', 'P'], [3, 'clove', 'garlic', 'P'], [1, 'can', 'crushed tomatoes (28 oz)', 'A'], [12, 'oz', 'spaghetti', 'A'], [1, 'tsp', 'dried basil', 'S'], [1, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'salt', 'S'], [0.5, 'cup', 'grated parmesan', 'D']],
    prep: { v: ['Dice the onion small and mince the garlic.'], c: ['Grate the parmesan on the fine holes of a grater.'] },
    ahead: ['Dice the onion. The sauce itself keeps 3 to 4 days in the fridge.'],
    steps: ['Heat the oil in a large pot over medium heat. Cook the onion 5 minutes, until soft.', 'Add the beef and break it up with a wooden spoon. Cook until no pink is left and it reaches 160°F, about 7 minutes. Stir in the garlic for 1 minute.', 'Pour in the tomatoes, add the basil and salt and stir. Lower the heat and simmer 20 minutes, stirring now and then, until the sauce is thick.', 'Meanwhile, boil the spaghetti in a big pot of salted water following the package. Keep 1/2 cup of the pasta water and drain.', 'Toss the spaghetti with half the sauce, adding a splash of pasta water if it looks dry. Twirl into bowls, spoon the rest of the sauce on top and finish with parmesan.'] }),
  R({ id: 'sirloin-potatoes-salad', name: 'Seared sirloin with crispy potatoes and salad', diet: 'meat', protein: 'beef', time: 40, contains: [], safe: 'whole',
    blurb: 'A steak night without a grill.',
    ing: [[1.5, 'lb', 'top sirloin steak', 'M'], [1.5, 'lb', 'baby potatoes', 'P'], [5, 'oz', 'mixed salad greens', 'P'], [1, 'pint', 'cherry tomatoes', 'P'], [2, 'sprig', 'fresh rosemary', 'P'], [2, 'tbsp', 'red wine vinegar', 'A'], [4, 'tbsp', 'olive oil', 'S'], [1.5, 'tsp', 'salt', 'S'], [0.5, 'tsp', 'black pepper', 'S']],
    prep: { v: ['Halve the potatoes and the cherry tomatoes.', 'Pull the rosemary needles off the stem and chop them.'], m: ['Take the steak out 20 minutes before cooking. Pat it dry and season both sides with salt and pepper.'] },
    ahead: ['Halve the tomatoes and whisk the dressing: vinegar, 2 tbsp oil, salt.'],
    steps: ['Heat the oven to 425°F. Toss the potatoes with 1 tbsp oil, the rosemary and a pinch of salt. Lay them cut side down on a sheet pan and roast 30 minutes, until crisp and golden underneath.', 'When the potatoes have 10 minutes left, heat 1 tbsp oil in a heavy skillet over high heat until it smokes lightly.', 'Lay the steak in the pan, away from you. Don’t move it for 4 to 5 minutes, until a dark crust forms. Flip and cook 4 to 5 minutes more, to 145°F.', 'Rest the steak 3 minutes on a board so the juices settle. Slice it across the grain into strips.', 'Whisk the vinegar, the rest of the oil and a pinch of salt in a large bowl. Add the greens and tomatoes and toss with your hands.', 'Plate the salad, potatoes and sliced steak side by side.'] }),
  // ---------- Pork ----------
  R({ id: 'pork-tenderloin-sweet-potato', name: 'Pork tenderloin with sweet potatoes and apples', diet: 'meat', protein: 'pork', time: 45, contains: [], safe: 'whole',
    blurb: 'Sweet, savory, one pan.',
    ing: [[1.25, 'lb', 'pork tenderloin', 'M'], [2, '', 'sweet potatoes', 'P'], [2, '', 'apples', 'P'], [1, '', 'red onion', 'P'], [2, 'tbsp', 'Dijon mustard', 'A'], [1, 'tsp', 'dried thyme', 'S'], [2, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'salt', 'S']],
    prep: { v: ['Peel the sweet potatoes and cut them into 1-inch cubes.', 'Core the apples and cut them into wedges. Cut the onion into wedges, keeping a bit of root on each so they hold together.'], m: ['Find the thin shiny white skin on the pork. Slide a knife under it and cut it away, angling the blade up so you don’t take meat.'] },
    ahead: ['Cube the sweet potatoes.'],
    steps: ['Heat the oven to 425°F. On a sheet pan, toss the sweet potatoes and onion with the oil, thyme and half the salt. Roast 10 minutes.', 'Rub the pork all over with the mustard and the rest of the salt.', 'Push the vegetables to the sides. Set the pork in the middle and lay the apple wedges around it.', 'Roast 20 to 25 minutes, until the pork is 145°F in the center and the sweet potatoes are browned at the edges.', 'Rest the pork 3 minutes, then cut it into slices as thick as a finger. Serve with the sweet potatoes, apples and onion.'] }),
  R({ id: 'pork-fried-rice', name: 'Pork fried rice', diet: 'meat', protein: 'pork', time: 30, contains: ['egg', 'soy', 'gluten', 'sesame'], safe: 'whole',
    blurb: 'Best with rice cooked the day before.',
    ing: [[1.5, 'cup', 'long-grain white rice', 'A', 'cook a day ahead'], [12, 'oz', 'boneless pork loin chops', 'M'], [3, '', 'eggs', 'D'], [1.5, 'cup', 'frozen peas and carrots', 'F'], [4, '', 'green onions', 'P'], [2, 'clove', 'garlic', 'P'], [3, 'tbsp', 'low-sodium soy sauce', 'A'], [1, 'tbsp', 'toasted sesame oil', 'S'], [2, 'tbsp', 'neutral oil', 'S']],
    prep: { v: ['Slice the green onions thin and mince the garlic.'], m: ['Cut the pork into small cubes, about 1/2 inch.'] },
    ahead: ['Cook the rice and chill it uncovered, then cover.', 'Slice the green onions.'],
    steps: ['Break up the cold rice with your fingers so there are no clumps. Cold, day-old rice fries without getting mushy.', 'Heat 1 tbsp oil in a large skillet or wok over high heat. Cook the pork 4 to 5 minutes, stirring, until browned and 145°F. Move to a plate.', 'Lower the heat to medium. Pour in the beaten eggs and stir slowly until just set in soft pieces. Put them with the pork.', 'Turn the heat back to high and add the rest of the oil, the rice and the frozen vegetables. Spread the rice out and let it sit 1 minute to toast, then stir. Repeat for 5 minutes.', 'Add the garlic, soy sauce and sesame oil and toss until the rice is evenly brown. Return the pork and eggs with the green onions, toss once more and serve hot.'] }),
  R({ id: 'pork-chops-mash', name: 'Pork chops with mashed potatoes and green beans', diet: 'meat', protein: 'pork', time: 40, contains: ['dairy'], safe: 'whole',
    blurb: 'Comfort food that fits a Tuesday.',
    ing: [[4, '', 'boneless pork chops (1 inch thick)', 'M'], [2, 'lb', 'Yukon Gold potatoes', 'P'], [12, 'oz', 'green beans', 'P'], [2, 'clove', 'garlic', 'P'], [4, 'tbsp', 'butter', 'D'], [0.5, 'cup', 'milk', 'D'], [1, 'tbsp', 'olive oil', 'S'], [1.5, 'tsp', 'salt', 'S'], [0.5, 'tsp', 'black pepper', 'S']],
    prep: { v: ['Peel the potatoes and cut them into even chunks, about 2 inches.', 'Trim the ends off the green beans and mince the garlic.'], m: ['Pat the chops dry with paper towels and season both sides with salt and pepper.'] },
    ahead: ['Trim the green beans.'],
    steps: ['Put the potatoes in a pot, cover with cold water by an inch and add a big pinch of salt. Boil 15 minutes, until a fork slides in with no resistance.', 'Drain well, return to the pot and mash with 3 tbsp butter and the warm milk until smooth. Cover to keep warm.', 'Heat the oil in a large skillet over medium-high heat. Lay in the chops and leave them 4 to 5 minutes, until golden. Flip and cook 4 to 5 minutes more, to 145°F. Rest 3 minutes on a plate.', 'In the same pan, add the rest of the butter, the garlic, green beans and 2 tbsp water. Cook 5 minutes, tossing, until the beans are bright and tender.', 'Plate a chop with a big spoon of mash and the green beans alongside.'] }),
  // ---------- Turkey ----------
  R({ id: 'turkey-chili', name: 'Turkey and bean chili', diet: 'meat', protein: 'turkey', time: 45, contains: [], safe: 'poultry',
    blurb: 'Make it Sunday, eat it twice.',
    ing: [[1, 'lb', 'ground turkey', 'M'], [1, '', 'yellow onion', 'P'], [1, '', 'bell pepper', 'P'], [3, 'clove', 'garlic', 'P'], [1, 'can', 'diced tomatoes (28 oz)', 'A'], [2, 'can', 'kidney beans (15 oz)', 'A'], [1, 'cup', 'low-sodium chicken broth', 'A'], [2, 'tbsp', 'chili powder', 'S'], [1, 'tsp', 'ground cumin', 'S'], [1, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'salt', 'S']],
    prep: { v: ['Dice the onion and pepper into small pieces and mince the garlic.'] },
    ahead: ['Dice the onion and pepper. The whole chili keeps 3 to 4 days in the fridge.'],
    steps: ['Heat the oil in a large pot over medium heat. Cook the onion and pepper 5 minutes, until soft.', 'Add the turkey and break it into small crumbles with a wooden spoon. Cook until no pink is left and it reaches 165°F.', 'Stir in the garlic, chili powder and cumin for 1 minute, until the spices smell toasty.', 'Drain and rinse the beans. Add them with the tomatoes and broth and stir.', 'Simmer 25 minutes, uncovered, stirring now and then, until it thickens and a spoon drawn through leaves a trail. Taste, add salt and serve in bowls.'] }),
  R({ id: 'turkey-meatballs-orzo', name: 'Turkey meatballs with lemony zucchini orzo', diet: 'meat', protein: 'turkey', time: 40, contains: ['egg', 'gluten', 'dairy'], safe: 'poultry',
    blurb: 'Light, lemony, kid-friendly.',
    ing: [[1, 'lb', 'ground turkey', 'M'], [1, '', 'egg', 'D'], [0.33, 'cup', 'plain breadcrumbs', 'A'], [0.5, 'cup', 'grated parmesan', 'D'], [2, 'clove', 'garlic', 'P'], [2, '', 'zucchini', 'P'], [1, '', 'lemon', 'P'], [1.5, 'cup', 'orzo', 'A'], [2, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'salt', 'S']],
    prep: { v: ['Cut the zucchini into half-moons, mince the garlic and zest the lemon.'], c: ['Grate the parmesan on the fine holes of a grater.'] },
    ahead: ['Dice the zucchini.'],
    steps: ['Heat the oven to 425°F and brush a sheet pan with 1 tbsp oil.', 'In a bowl, mix the turkey, egg, breadcrumbs, half the parmesan, the garlic and salt with your hands, just until even.', 'Wet your hands. Scoop about 2 tablespoons and roll between your palms into a smooth ball. Make 16 and set them on the pan with space between them.', 'Bake 15 to 18 minutes, until golden and 165°F in the center.', 'Meanwhile, boil the orzo following the package and drain.', 'Cook the zucchini in the rest of the oil over medium-high heat 4 minutes, until golden at the edges.', 'Toss the orzo with the zucchini, lemon zest, a squeeze of lemon juice and the rest of the parmesan. Spoon into bowls and set the meatballs on top.'] }),
  // ---------- Fish and shellfish ----------
  R({ id: 'salmon-asparagus', name: 'Sheet-pan salmon with asparagus', diet: 'fish', protein: 'fish', time: 25, contains: ['fish'], safe: 'fish',
    blurb: 'Twenty-five minutes, one pan.',
    ing: [[4, '', 'salmon fillets (6 oz each)', 'M'], [1, 'lb', 'asparagus', 'P'], [1, '', 'lemon', 'P'], [2, 'clove', 'garlic', 'P'], [2, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'dried dill', 'S'], [1, 'tsp', 'salt', 'S']],
    prep: { v: ['Hold each asparagus spear at both ends and bend it: it snaps where the woody part ends. Throw the ends away.', 'Cut the lemon into thin rounds and mince the garlic.'], m: ['Pat the salmon dry with paper towels on both sides.'] },
    ahead: ['Trim the asparagus.'],
    steps: ['Heat the oven to 400°F. On a sheet pan, toss the asparagus with half the oil and a pinch of salt and line it up along the edges of the pan.', 'Lay the salmon skin side down in the middle with space between the fillets.', 'Stir the rest of the oil with the garlic, dill and the rest of the salt. Brush it over the top of each fillet and lay 2 lemon rounds on each.', 'Roast 12 to 15 minutes, until the salmon is 145°F and flakes when you press it with a fork.', 'Slide a spatula between the flesh and the skin to lift each fillet off, and serve with the asparagus.'] }),
  R({ id: 'fish-tacos-slaw', name: 'Fish tacos with lime cabbage slaw', diet: 'fish', protein: 'fish', time: 30, contains: ['fish', 'egg'], safe: 'fish',
    blurb: 'Crunchy, bright, Friday-worthy.',
    ing: [[1.5, 'lb', 'cod fillets', 'M'], [1, '', 'small head red cabbage', 'P'], [2, '', 'limes', 'P'], [1, 'bunch', 'cilantro', 'P'], [1, '', 'avocado', 'P'], [0.33, 'cup', 'mayonnaise', 'A'], [2, 'tsp', 'chili powder', 'S'], [1, 'tsp', 'ground cumin', 'S'], [1, 'tbsp', 'neutral oil', 'S'], [1, 'tsp', 'salt', 'S'], [8, '', 'corn tortillas (6-inch)', 'B']],
    prep: { v: ['Cut the cabbage in half. Lay one half flat side down and slice it as thin as you can into shreds.', 'Chop the cilantro, slice the avocado and juice the limes.'], m: ['Pat the cod dry and cut it into 4 even pieces.'] },
    ahead: ['Slice the cabbage and make the slaw dressing: mayonnaise, lime juice, salt.'],
    steps: ['In a bowl, toss the cabbage with the mayonnaise, half the lime juice, the cilantro and a pinch of salt. Squeeze with your hands for 30 seconds so it softens. Set aside.', 'Mix the chili powder, cumin and the rest of the salt and sprinkle it all over the fish.', 'Heat the oil in a nonstick skillet over medium-high heat. Lay the fish in and leave it 3 to 4 minutes, until it releases easily. Flip gently with a wide spatula and cook 3 minutes more, to 145°F.', 'Warm the tortillas in a dry pan 20 seconds per side and stack them under a towel.', 'Break the fish into big flakes with a fork. Put a line of fish down the middle of each tortilla, pile the slaw on top, add avocado and drizzle with the rest of the lime juice.'] }),
  R({ id: 'shrimp-garlic-linguine', name: 'Garlic shrimp linguine with spinach', diet: 'fish', protein: 'shellfish', time: 25, contains: ['shellfish', 'gluten', 'dairy'], safe: 'shellfish',
    blurb: 'Restaurant feel, weeknight effort.',
    ing: [[1, 'lb', 'large shrimp, peeled and deveined', 'M'], [12, 'oz', 'linguine', 'A'], [4, 'clove', 'garlic', 'P'], [1, '', 'lemon', 'P'], [5, 'oz', 'baby spinach', 'P'], [1, 'bunch', 'parsley', 'P'], [3, 'tbsp', 'butter', 'D'], [0.25, 'tsp', 'red pepper flakes', 'S'], [1, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'salt', 'S']],
    prep: { v: ['Slice the garlic thin, chop the parsley, zest the lemon and squeeze the juice.'], m: ['Pat the shrimp very dry with paper towels so they sear instead of steaming.'] },
    ahead: ['Chop the parsley.'],
    steps: ['Boil the linguine in a big pot of salted water following the package. Before draining, scoop out 1/2 cup of the pasta water and keep it.', 'Heat the oil in a large skillet over medium-high heat. Lay the shrimp in one layer and cook 2 minutes per side, until pink and opaque and curled into a loose C. Move to a plate.', 'Lower the heat to medium. Melt the butter and add the garlic and pepper flakes. Stir 1 minute, until the garlic is pale gold, not brown.', 'Add the spinach by handfuls and stir until it wilts.', 'Add the drained pasta, the shrimp, lemon zest and juice and a splash of pasta water. Toss with tongs until the pasta looks glossy, adding more water if it looks dry.', 'Twirl into bowls with tongs and sprinkle the parsley on top.'] }),
  R({ id: 'cod-tomatoes-olives', name: 'Baked cod with tomatoes, olives and couscous', diet: 'fish', protein: 'fish', time: 30, contains: ['fish', 'gluten'], safe: 'fish',
    blurb: 'Mediterranean, mostly hands-off.',
    ing: [[1.5, 'lb', 'cod fillets', 'M'], [1, 'pint', 'cherry tomatoes', 'P'], [2, 'clove', 'garlic', 'P'], [1, '', 'lemon', 'P'], [0.5, 'cup', 'pitted kalamata olives', 'A'], [1, 'cup', 'couscous', 'A'], [2, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'dried oregano', 'S'], [1, 'tsp', 'salt', 'S']],
    prep: { v: ['Halve the tomatoes and slice the garlic thin.', 'Halve the olives and cut the lemon into thin rounds.'], m: ['Pat the cod dry and cut it into 4 even pieces.'] },
    ahead: ['Halve the tomatoes and olives.'],
    steps: ['Heat the oven to 400°F. In a baking dish, toss the tomatoes, olives, garlic, oregano and oil. Roast 10 minutes, until the tomatoes start to soften.', 'Season the cod with salt. Push the tomatoes aside and nestle each piece in the dish so it sits in the juices. Lay a lemon round on top of each.', 'Bake 12 to 15 minutes, until the fish is white all the way through, flakes with a fork and is 145°F.', 'Meanwhile, make the couscous following the package and fluff it with a fork.', 'Spoon couscous onto each plate, set the cod on top and spoon the tomatoes, olives and pan juices around it.'] }),
  R({ id: 'salmon-rice-bowls', name: 'Salmon rice bowls with cucumber and edamame', diet: 'fish', protein: 'fish', time: 30, contains: ['fish', 'soy', 'gluten', 'sesame'], safe: 'fish',
    blurb: 'A sushi-bar bowl at home.',
    ing: [[1.5, 'cup', 'short-grain rice', 'A'], [1.25, 'lb', 'salmon fillets', 'M'], [1, '', 'cucumber', 'P'], [2, '', 'carrots', 'P'], [1, '', 'avocado', 'P'], [2, '', 'green onions', 'P'], [1, 'cup', 'frozen shelled edamame', 'F'], [2, 'tbsp', 'low-sodium soy sauce', 'A'], [1, 'tbsp', 'rice vinegar', 'A'], [1, 'tsp', 'toasted sesame oil', 'S']],
    prep: { v: ['Slice the cucumber into thin rounds and grate the carrots on the large holes.', 'Slice the avocado and the green onions.'], m: ['Pat the salmon dry with paper towels.'] },
    ahead: ['Slice the cucumber, grate the carrots.'],
    steps: ['Cook the rice following the package. Boil the edamame 3 minutes and drain.', 'Heat the oven to 400°F. Lay the salmon on a lined sheet pan and roast 12 to 15 minutes, until it is 145°F and flakes easily.', 'Break the salmon into large flakes with a fork, leaving the skin behind.', 'Stir the soy sauce, vinegar and sesame oil in a small bowl.', 'Fill each bowl with rice. Arrange the salmon, cucumber, carrots, edamame and avocado in sections on top, drizzle the sauce and scatter the green onions.'] }),
  R({ id: 'lemon-tilapia-broccoli', name: 'Lemon-butter tilapia with broccoli and rice', diet: 'fish', protein: 'fish', time: 25, contains: ['fish', 'dairy'], safe: 'fish',
    blurb: 'Mild fish the whole table likes.',
    ing: [[1.5, 'cup', 'long-grain white rice', 'A'], [4, '', 'tilapia fillets (6 oz each)', 'M'], [12, 'oz', 'broccoli florets', 'P'], [1, '', 'lemon', 'P'], [2, 'tbsp', 'butter', 'D'], [1, 'tsp', 'paprika', 'S'], [1, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'salt', 'S']],
    prep: { v: ['Cut the broccoli into florets and squeeze the lemon.'], m: ['Pat the tilapia fillets dry on both sides.'] },
    ahead: ['Cut the broccoli.'],
    steps: ['Cook the rice following the package.', 'Put the broccoli in a pot with 1 inch of water, cover and steam 4 to 5 minutes, until bright green and tender. Drain.', 'Sprinkle the paprika and salt over both sides of the fish.', 'Heat the oil in a large nonstick skillet over medium-high heat. Lay the fillets in and cook 2 to 3 minutes, until the edges turn white. Flip gently with a wide spatula and cook 2 minutes more, to 145°F.', 'Turn off the heat. Add the butter and lemon juice to the pan, tilt it and spoon the foaming butter over the fish a few times.', 'Serve each fillet with rice and broccoli and the lemon butter poured over.'] }),
  R({ id: 'tuna-white-bean-salad', name: 'Tuna and white bean salad with toasted bread', diet: 'fish', protein: 'fish', time: 15, contains: ['fish', 'gluten'], safe: null,
    blurb: 'No-cook night.',
    ing: [[2, 'can', 'tuna in olive oil (5 oz)', 'A'], [2, 'can', 'cannellini beans (15 oz)', 'A'], [0.5, '', 'red onion', 'P'], [1, 'pint', 'cherry tomatoes', 'P'], [1, 'bunch', 'parsley', 'P'], [1, '', 'lemon', 'P'], [3, 'tbsp', 'olive oil', 'S'], [0.5, 'tsp', 'salt', 'S'], [1, '', 'loaf crusty bread', 'B']],
    prep: { v: ['Slice the red onion very thin, halve the tomatoes and chop the parsley.'], c: ['Slice the bread thick and toast it until golden and crisp.'] },
    ahead: ['Slice the onion and soak it in cold water to soften it.'],
    steps: ['Pour the beans into a strainer, rinse them under cold water and shake off the water.', 'In a large bowl, squeeze in the lemon juice, add the oil and salt and whisk with a fork.', 'Add the beans, onion, tomatoes and parsley. Break the tuna into chunks with a fork and add it with a little of its oil.', 'Fold everything together gently so the beans and tuna stay in pieces.', 'Serve in bowls with the toasted bread on the side.'] }),
  // ---------- Vegetarian ----------
  R({ id: 'black-bean-quesadillas', name: 'Black bean quesadillas with corn salsa', diet: 'vegetarian', protein: 'plant', time: 20, contains: ['gluten', 'dairy'], safe: null,
    blurb: 'Crisp outside, melty inside.',
    ing: [[2, 'can', 'black beans (15 oz)', 'A'], [8, '', 'flour tortillas (8-inch)', 'B'], [8, 'oz', 'Monterey Jack cheese', 'D'], [1, 'cup', 'frozen corn', 'F'], [1, '', 'red bell pepper', 'P'], [0.5, '', 'red onion', 'P'], [1, '', 'lime', 'P'], [1, '', 'avocado', 'P'], [1, 'tsp', 'ground cumin', 'S'], [0.5, 'tsp', 'salt', 'S']],
    prep: { v: ['Dice the pepper and onion small and cut the avocado into cubes.'], c: ['Shred the cheese on the large holes of a grater.'] },
    ahead: ['Make the salsa: corn, pepper, onion, lime, salt.'],
    steps: ['Drain the beans and mash them in a bowl with a fork with the cumin and salt, until mostly smooth with a few whole beans.', 'For the salsa, mix the thawed corn with the pepper, onion, half the lime juice and a pinch of salt.', 'Lay the tortillas flat. Spread the beans on one half of each, sprinkle the cheese over the beans and fold the empty half over.', 'Heat a dry skillet over medium heat. Cook 2 quesadillas at a time, 2 to 3 minutes per side, pressing with a spatula, until golden with brown spots and the cheese melts.', 'Cut each one into 3 wedges and serve with the corn salsa, avocado and the rest of the lime.'] }),
  R({ id: 'vegetable-frittata', name: 'Vegetable frittata with green salad', diet: 'vegetarian', protein: 'egg', time: 30, contains: ['egg', 'dairy'], safe: 'egg',
    blurb: 'Uses up the vegetables in the fridge.',
    ing: [[8, '', 'eggs', 'D'], [0.5, 'cup', 'milk', 'D'], [0.5, 'cup', 'grated parmesan', 'D'], [1, '', 'zucchini', 'P'], [1, '', 'red bell pepper', 'P'], [0.5, '', 'yellow onion', 'P'], [5, 'oz', 'baby spinach', 'P'], [5, 'oz', 'mixed salad greens', 'P'], [2, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'salt', 'S']],
    prep: { v: ['Dice the zucchini, pepper and onion into small pieces, about 1/2 inch.'], c: ['Grate the parmesan on the fine holes of a grater.'] },
    ahead: ['Dice the zucchini, pepper and onion.'],
    steps: ['Heat the oven to 400°F. In a bowl, whisk the eggs, milk, parmesan and salt until no streaks of white are left.', 'Heat the oil in an oven-safe skillet over medium heat. Cook the zucchini, pepper and onion 6 minutes, until soft. Add the spinach and stir until it wilts.', 'Spread the vegetables evenly and pour the eggs over. Cook 2 minutes without stirring, until the edges start to set.', 'Move the skillet to the oven and bake 12 to 15 minutes, until the center no longer jiggles when you shake the pan and it is 160°F.', 'Let it sit 5 minutes. Run a spatula around the edge, slide it onto a board and cut into wedges like a pie. Serve with the salad greens.'] }),
  R({ id: 'caprese-flatbreads', name: 'Tomato and mozzarella flatbreads with arugula', diet: 'vegetarian', protein: 'plant', time: 20, contains: ['gluten', 'dairy'], safe: null,
    blurb: 'Pizza night, fresher.',
    ing: [[4, '', 'naan or flatbreads', 'B'], [8, 'oz', 'fresh mozzarella', 'D'], [3, '', 'tomatoes', 'P'], [1, 'bunch', 'basil', 'P'], [5, 'oz', 'arugula', 'P'], [3, 'tbsp', 'olive oil', 'S'], [1, 'tbsp', 'balsamic vinegar', 'A'], [0.5, 'tsp', 'salt', 'S']],
    prep: { v: ['Slice the tomatoes into thin rounds and pick the basil leaves off the stems.'], c: ['Cut the mozzarella into thin slices or tear it into pieces.'] },
    ahead: [],
    steps: ['Heat the oven to 450°F. Lay the flatbreads on a sheet pan and brush the tops with 1 tbsp oil.', 'Cover each one with mozzarella, then overlap the tomato rounds on top, leaving a thin border. Sprinkle with a little salt.', 'Bake 8 to 10 minutes, until the cheese is melted and bubbling and the edges are crisp.', 'Toss the arugula with the rest of the oil, the balsamic and a pinch of salt.', 'Scatter the basil over the hot flatbreads, pile a handful of arugula in the middle and cut into slices.'] }),
  R({ id: 'pasta-primavera', name: 'Pasta primavera', diet: 'vegetarian', protein: 'plant', time: 30, contains: ['gluten', 'dairy'], safe: null,
    blurb: 'All the green things, one bowl.',
    ing: [[12, 'oz', 'penne', 'A'], [1, '', 'zucchini', 'P'], [1, '', 'yellow squash', 'P'], [1, 'pint', 'cherry tomatoes', 'P'], [3, 'clove', 'garlic', 'P'], [1, '', 'lemon', 'P'], [1, 'cup', 'frozen peas', 'F'], [0.5, 'cup', 'grated parmesan', 'D'], [3, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'salt', 'S']],
    prep: { v: ['Cut the zucchini and squash into half-moons, halve the tomatoes and slice the garlic.'], c: ['Grate the parmesan on the fine holes of a grater.'] },
    ahead: ['Cut the zucchini and squash.'],
    steps: ['Boil the penne in salted water following the package. Add the frozen peas for the last 2 minutes. Keep 1/2 cup of the pasta water and drain.', 'Meanwhile, heat the oil in a large skillet over medium-high heat. Add the zucchini and squash in one layer and cook 5 minutes, turning once, until golden at the edges.', 'Add the tomatoes and garlic and cook 2 minutes, until the tomatoes just soften.', 'Add the pasta and peas, squeeze in the lemon, add the parmesan and a splash of pasta water. Toss until the pasta looks glossy and coated.', 'Spoon into bowls and serve right away.'] }),
  R({ id: 'baked-ziti-spinach', name: 'Baked ziti with spinach', diet: 'vegetarian', protein: 'plant', time: 50, contains: ['gluten', 'dairy'], safe: null,
    blurb: 'Bake once, lunch tomorrow.',
    ing: [[1, 'lb', 'ziti', 'A'], [1, 'jar', 'marinara sauce (24 oz)', 'A'], [15, 'oz', 'ricotta', 'D'], [8, 'oz', 'mozzarella', 'D'], [0.5, 'cup', 'grated parmesan', 'D'], [5, 'oz', 'baby spinach', 'P'], [2, 'clove', 'garlic', 'P'], [0.5, 'tsp', 'salt', 'S']],
    prep: { v: ['Chop the spinach roughly and mince the garlic.'], c: ['Shred the mozzarella and grate the parmesan.'] },
    ahead: ['Assemble the whole dish, cover and refrigerate; bake 10 minutes longer.'],
    steps: ['Heat the oven to 375°F. Boil the ziti in salted water for 2 minutes less than the package says. It finishes cooking in the oven. Drain.', 'In a bowl, mix the ricotta, spinach, garlic, half the parmesan and the salt.', 'In the pasta pot, toss the ziti with the marinara. Add spoonfuls of the ricotta mix and fold gently so it stays in creamy pockets.', 'Pour into a baking dish and spread it level. Cover the top with mozzarella and the rest of the parmesan.', 'Bake 20 to 25 minutes, until the sauce bubbles at the edges and the cheese has golden spots. Rest 5 minutes before scooping.'] }),
  R({ id: 'veggie-egg-fried-rice', name: 'Vegetable egg fried rice', diet: 'vegetarian', protein: 'egg', time: 20, contains: ['egg', 'soy', 'gluten', 'sesame'], safe: null,
    blurb: 'Twenty minutes with yesterday’s rice.',
    ing: [[1.5, 'cup', 'long-grain white rice', 'A', 'cook a day ahead'], [4, '', 'eggs', 'D'], [2, 'cup', 'frozen mixed vegetables', 'F'], [4, '', 'green onions', 'P'], [2, 'clove', 'garlic', 'P'], [3, 'tbsp', 'low-sodium soy sauce', 'A'], [1, 'tsp', 'toasted sesame oil', 'S'], [2, 'tbsp', 'neutral oil', 'S']],
    prep: { v: ['Slice the green onions thin and mince the garlic.'] },
    ahead: ['Cook the rice and chill it.'],
    steps: ['Break up the cold rice with your fingers so there are no clumps.', 'Heat 1 tbsp oil in a large skillet or wok over medium heat. Pour in the beaten eggs and stir slowly until set in soft pieces. Move to a plate.', 'Turn the heat to high. Add the rest of the oil, the rice and the frozen vegetables. Spread the rice flat and let it sit 1 minute to toast, then stir. Repeat for 5 minutes.', 'Add the garlic, soy sauce and sesame oil and toss until the rice is evenly colored.', 'Return the eggs with the green onions, toss once more and serve hot.'] }),
  R({ id: 'caprese-grilled-cheese-soup', name: 'Mozzarella grilled cheese with tomato soup', diet: 'vegetarian', protein: 'plant', time: 30, contains: ['gluten', 'dairy'], safe: null,
    blurb: 'A rainy-day classic, from scratch.',
    ing: [[8, '', 'slices sourdough bread', 'B'], [8, 'oz', 'fresh mozzarella', 'D'], [2, 'tbsp', 'butter', 'D'], [0.25, 'cup', 'heavy cream', 'D'], [1, 'can', 'crushed tomatoes (28 oz)', 'A'], [2, 'cup', 'low-sodium vegetable broth', 'A'], [1, '', 'yellow onion', 'P'], [2, 'clove', 'garlic', 'P'], [1, 'bunch', 'basil', 'P'], [1, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'salt', 'S']],
    prep: { v: ['Dice the onion, mince the garlic and pick the basil leaves.'], c: ['Slice the mozzarella about 1/4 inch thick.'] },
    ahead: ['Make the soup; it keeps 3 to 4 days in the fridge.'],
    steps: ['Heat the oil in a pot over medium heat. Cook the onion 5 minutes, until soft. Add the garlic for 1 minute.', 'Add the tomatoes and broth and simmer 15 minutes.', 'Blend the soup until smooth, with a stick blender in the pot or in batches in a blender with the lid cracked open. Stir in the cream and salt and keep warm.', 'Lay 4 slices of bread flat. Cover each with mozzarella and a few basil leaves, and close with the other slices.', 'Spread the butter on the outside of both sides of each sandwich.', 'Cook in a skillet over medium-low heat 3 minutes per side, pressing with a spatula, until deep golden and the cheese melts. Cut in half and serve with a bowl of soup for dipping.'] }),
  // ---------- Vegan ----------
  R({ id: 'chickpea-spinach-curry', name: 'Chickpea and spinach curry with rice', diet: 'vegan', protein: 'plant', time: 35, contains: [], safe: null,
    blurb: 'Pantry cans, big flavor.',
    ing: [[1.5, 'cup', 'basmati rice', 'A'], [2, 'can', 'chickpeas (15 oz)', 'A'], [1, 'can', 'coconut milk (13.5 oz)', 'A'], [1, 'can', 'diced tomatoes (14.5 oz)', 'A'], [1, '', 'yellow onion', 'P'], [3, 'clove', 'garlic', 'P'], [1, 'tbsp', 'fresh ginger, grated', 'P'], [5, 'oz', 'baby spinach', 'P'], [2, 'tbsp', 'curry powder', 'S'], [2, 'tbsp', 'neutral oil', 'S'], [1, 'tsp', 'salt', 'S']],
    prep: { v: ['Dice the onion, mince the garlic and grate the ginger.'] },
    ahead: ['Dice the onion. The curry keeps 3 to 4 days in the fridge.'],
    steps: ['Cook the rice following the package.', 'Heat the oil in a large pot over medium heat. Cook the onion 5 minutes, until soft and golden at the edges.', 'Add the garlic, ginger and curry powder and stir 1 minute, until it smells toasty. Don’t let it burn.', 'Drain and rinse the chickpeas. Add them with the tomatoes and coconut milk and stir. Simmer 15 minutes, until the sauce thickens a little.', 'Stir in the spinach by handfuls until it wilts. Taste and add salt.', 'Serve in bowls next to the rice.'] }),
  R({ id: 'sweet-potato-black-bean-tacos', name: 'Sweet potato and black bean tacos', diet: 'vegan', protein: 'plant', time: 35, contains: [], safe: null,
    blurb: 'Roasty, smoky, filling.',
    ing: [[2, '', 'sweet potatoes', 'P'], [1, '', 'red onion', 'P'], [1, '', 'avocado', 'P'], [1, '', 'lime', 'P'], [1, 'bunch', 'cilantro', 'P'], [1, 'can', 'black beans (15 oz)', 'A'], [2, 'tsp', 'chili powder', 'S'], [1, 'tsp', 'ground cumin', 'S'], [2, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'salt', 'S'], [8, '', 'corn tortillas (6-inch)', 'B']],
    prep: { v: ['Peel the sweet potatoes and cut them into small cubes, about 1/2 inch. Slice the onion.', 'Slice the avocado and chop the cilantro.'] },
    ahead: ['Cube the sweet potatoes.'],
    steps: ['Heat the oven to 425°F. On a sheet pan, toss the sweet potatoes and onion with the oil, chili powder, cumin and salt. Spread in one layer.', 'Roast 25 minutes, stirring once, until the sweet potato is soft and browned at the edges.', 'Drain the beans and warm them in a small pot with 2 tbsp water.', 'Warm the tortillas in a dry pan 20 seconds per side.', 'Fill each tortilla: a spoon of beans, then sweet potatoes and onion, avocado and cilantro on top. Squeeze lime over.'] }),
  R({ id: 'lentil-vegetable-soup', name: 'Lentil and vegetable soup', diet: 'vegan', protein: 'plant', time: 45, contains: ['gluten'], safe: null,
    blurb: 'Cheap, hearty, freezes well.',
    ing: [[1.5, 'cup', 'brown or green lentils', 'A'], [1, '', 'yellow onion', 'P'], [2, '', 'carrots', 'P'], [2, '', 'celery ribs', 'P'], [3, 'clove', 'garlic', 'P'], [5, 'oz', 'baby spinach', 'P'], [1, 'can', 'diced tomatoes (14.5 oz)', 'A'], [6, 'cup', 'low-sodium vegetable broth', 'A'], [1, 'tsp', 'ground cumin', 'S'], [1, 'tsp', 'smoked paprika', 'S'], [2, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'salt', 'S'], [1, '', 'loaf crusty bread', 'B', 'check the label if you eat vegan']],
    prep: { v: ['Dice the onion, carrots and celery small, about the size of a pea, and mince the garlic.'], c: ['Slice the bread thick for dunking.'] },
    ahead: ['Dice the onion, carrots and celery.'],
    steps: ['Heat the oil in a large pot over medium heat. Cook the onion, carrots and celery 6 minutes, stirring now and then, until soft.', 'Add the garlic, cumin and paprika and stir 1 minute, until fragrant.', 'Put the lentils in a strainer and rinse them under cold water, picking out any small stones. Add them to the pot with the tomatoes and broth.', 'Bring to a boil, then lower to a gentle simmer. Cook 25 to 30 minutes, stirring now and then, until the lentils are soft when you squeeze one between your fingers.', 'Stir in the spinach until it wilts. Taste, add salt and ladle into bowls with the bread on the side.'] }),
  R({ id: 'tofu-vegetable-stir-fry', name: 'Crispy tofu and vegetable stir-fry', diet: 'vegan', protein: 'plant', time: 35, contains: ['soy', 'gluten'], safe: null,
    blurb: 'Crisp tofu, sweet-salty sauce.',
    ing: [[1.5, 'cup', 'long-grain white rice', 'A'], [14, 'oz', 'extra-firm tofu', 'P'], [12, 'oz', 'broccoli florets', 'P'], [1, '', 'red bell pepper', 'P'], [2, '', 'carrots', 'P'], [2, 'clove', 'garlic', 'P'], [1, 'tbsp', 'fresh ginger, grated', 'P'], [3, 'tbsp', 'low-sodium soy sauce', 'A'], [1, 'tbsp', 'maple syrup', 'A'], [2, 'tbsp', 'cornstarch', 'A'], [3, 'tbsp', 'neutral oil', 'S']],
    prep: { v: ['Cut the broccoli into small florets. Slice the pepper into strips and the carrots into thin coins on a slant.', 'Mince the garlic and grate the ginger.'], c: ['Wrap the tofu in a clean towel, set a heavy pan on top and leave it 10 minutes to press out the water. Cut it into 3/4-inch cubes.'] },
    ahead: ['Cut all the vegetables.', 'Press the tofu.'],
    steps: ['Start the rice following the package.', 'Toss the tofu cubes with 1 tbsp cornstarch until each one has a thin white coat.', 'Heat 2 tbsp oil in a large nonstick skillet over medium-high heat. Add the tofu in one layer and leave it 2 minutes, until golden underneath. Turn the cubes with tongs and keep going for about 8 minutes, until crisp on most sides. Move to a plate.', 'Add the rest of the oil, the broccoli, pepper and carrots. Stir often for 4 minutes, until bright and just tender. Add the garlic and ginger for 30 seconds.', 'Whisk the soy sauce, maple syrup, the rest of the cornstarch and 1/3 cup water. Pour it in with the tofu and toss 1 minute, until the sauce thickens and everything is glossy.', 'Serve over the rice.'] }),
  R({ id: 'roasted-veg-white-bean-pasta', name: 'Roasted vegetable and white bean pasta', diet: 'vegan', protein: 'plant', time: 40, contains: ['gluten'], safe: null,
    blurb: 'The oven does the work.',
    ing: [[12, 'oz', 'penne', 'A'], [1, '', 'eggplant', 'P'], [1, '', 'zucchini', 'P'], [1, '', 'red onion', 'P'], [1, 'pint', 'cherry tomatoes', 'P'], [1, 'bunch', 'basil', 'P'], [1, 'can', 'cannellini beans (15 oz)', 'A'], [1, 'tsp', 'dried Italian seasoning', 'S'], [4, 'tbsp', 'olive oil', 'S'], [1, 'tsp', 'salt', 'S']],
    prep: { v: ['Cut the eggplant and zucchini into 1-inch cubes. Cut the onion into wedges, keeping some root on each so they hold together.', 'Pick the basil leaves off the stems.'] },
    ahead: ['Cube the eggplant and zucchini.'],
    steps: ['Heat the oven to 425°F. On a large sheet pan, toss the eggplant, zucchini, onion and tomatoes with 3 tbsp oil, the seasoning and salt. Spread them out so they don’t touch, or they steam instead of browning.', 'Roast 25 minutes, stirring once, until the eggplant is soft and the tomatoes have burst.', 'Meanwhile, boil the penne in salted water following the package. Keep 1/2 cup of the pasta water and drain.', 'Drain and rinse the beans.', 'In the pasta pot, toss the penne with the roasted vegetables, beans, the rest of the oil and a splash of pasta water until glossy. Tear the basil over the top and serve.'] }),
  R({ id: 'peanut-noodles', name: 'Peanut noodles with crunchy vegetables', diet: 'vegan', protein: 'plant', time: 25, contains: ['peanut', 'soy', 'gluten'], safe: null,
    blurb: 'Great warm or cold for lunch.',
    ing: [[12, 'oz', 'spaghetti or lo mein noodles', 'A'], [0.33, 'cup', 'creamy peanut butter', 'A'], [3, 'tbsp', 'low-sodium soy sauce', 'A'], [1, 'tbsp', 'rice vinegar', 'A'], [1, 'tbsp', 'maple syrup', 'A'], [0.25, 'cup', 'roasted peanuts', 'A'], [1, 'tbsp', 'fresh ginger, grated', 'P'], [1, 'clove', 'garlic', 'P'], [1, '', 'cucumber', 'P'], [2, '', 'carrots', 'P'], [1, '', 'red bell pepper', 'P'], [4, '', 'green onions', 'P']],
    prep: { v: ['Cut the cucumber, carrots and pepper into thin matchsticks, about the size of the noodles.', 'Slice the green onions and grate the ginger and garlic.'], c: ['Roughly chop the peanuts.'] },
    ahead: ['Cut the vegetables. Whisk the sauce.'],
    steps: ['Boil the noodles following the package. Drain and rinse under cold water, moving them with your hands, until cool. Shake off the water.', 'In a large bowl, whisk the peanut butter, soy sauce, vinegar, maple syrup, ginger, garlic and 1/4 cup hot water until smooth and pourable, like thick cream.', 'Add the noodles and vegetables and toss with tongs or your hands until every strand is coated.', 'Pile into bowls and scatter the peanuts and green onions on top.'] }),
  // v22: breakfast, lunch, snacks, dessert and more dinners (recipes-more.js).
  ...MORE.map(R),
  // v27: dishes from the second recipe-app study (recipes-v27.js, recipes-v27b.js).
  ...V27.map(R),
  ...V27B.map(R),
  ...V27C.map(R),
  // v29: 56 dishes picked by saves from the owner's recipe-app videos (recipes-v29a..d.js).
  ...V29A.map(R),
  ...V29B.map(R),
  ...V29C.map(R),
  ...V29D.map(R),
];
for (const r of RECIPES) if (TAGS[r.id]) Object.assign(r, TAGS[r.id]);
export const isDinner = (r) => (r.meal || ['dinner']).includes('dinner');

// ---------- Helpers ----------
export const DIETS = [
  ['all', 'Everything'], ['pescatarian', 'Fish, no meat'], ['vegetarian', 'Vegetarian'], ['vegan', 'Vegan'],
];
export const AVOID = [
  ['beef', 'Beef'], ['pork', 'Pork'], ['shellfish', 'Shellfish'], ['fish', 'Fish'], ['gluten', 'Gluten'], ['dairy', 'Dairy'], ['egg', 'Eggs'], ['soy', 'Soy'], ['peanut', 'Peanuts'], ['sesame', 'Sesame'],
];
// Suggested limits; “Custom” lets the person set their own (owner, 2026-11-29).
export const TIMES = [[30, '30 min or less'], [45, 'Up to 45 min']];
const DIET_OK = { all: ['meat', 'fish', 'vegetarian', 'vegan'], pescatarian: ['fish', 'vegetarian', 'vegan'], vegetarian: ['vegetarian', 'vegan'], vegan: ['vegan'] };

// Family recipes (v15): the Home's own recipes, kept by the store and looked up here like Yndarena's, so they work
// in the week plan, the shopping list, prep and notifications. Free-text ingredients go to their own aisle as
// written (they can't be added up or scaled).
let FAMILY = [];
export function familyRecipe(f) {
  return {
    id: f.id, name: f.name, time: Number(f.time) || 0, servings: 4, diet: 'family', protein: 'family', contains: f.contains || [], checked: !!f.checked, safe: null, family: true,
    photo: f.photo || null, notes: f.notes || '', lines: f.ing || [], boards: f.boards || [],
    ing: (f.ing || []).map((line) => [0, '', line, 'O']), prep: {}, ahead: [], steps: [],
  };
}
export function setFamily(list) { FAMILY = (list || []).map(familyRecipe); }
export const familyList = () => FAMILY;
export const byId = (id) => RECIPES.find((r) => r.id === id) || FAMILY.find((r) => r.id === id);
export function fits(r, prefs) {
  if (r.needs && prefs.gear && !prefs.gear.includes(r.needs)) return false;
  if (!DIET_OK[prefs.diet || 'all'].includes(r.diet)) return false;
  if (r.time > (prefs.maxTime || 999)) return false;
  // v30 (owner): budget per serving. A dish without an estimated cost can't be shown to fit, so it is left out.
  if (prefs.maxCost && !(COST[r.id] <= prefs.maxCost)) return false;
  for (const a of prefs.avoid || []) {
    if (r.protein === a || r.contains.includes(a)) return false;
    if (a === 'fish' && r.protein === 'fish') return false;
  }
  return true;
}

// Seeded shuffle so a plan is stable until the person asks for another.
function rng(seed) { let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function pickDinners(prefs, count, seed, keep = []) {
  const pool = RECIPES.filter((r) => isDinner(r) && fits(r, prefs));
  const rand = rng(seed);
  const shuffled = pool.map((r) => [rand(), r]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const out = [];
  for (let i = 0; i < count; i++) {
    if (keep[i]) { out.push(keep[i]); continue; }
    const used = new Set(out.filter(Boolean));
    const prev = out[i - 1] && byId(out[i - 1]);
    const choice = shuffled.find((r) => !used.has(r.id) && !keep.includes(r.id) && (!prev || r.protein !== prev.protein))
      || shuffled.find((r) => !used.has(r.id) && !keep.includes(r.id));
    out.push(choice ? choice.id : null);
  }
  return out;
}

// Quantities: scale and print like a cook would (1/2, 1 1/4…).
const FR = [[0, ''], [0.125, '1/8'], [0.25, '1/4'], [0.33, '1/3'], [0.5, '1/2'], [0.66, '2/3'], [0.75, '3/4'], [1, '']];
export function qtyText(q) {
  if (!q) return '';
  const whole = Math.floor(q + 0.02), rest = q - whole;
  let best = FR[0], d = 9;
  for (const f of FR) { const dd = Math.abs(rest - f[0]); if (dd < d) { d = dd; best = f; } }
  const w = best[0] === 1 ? whole + 1 : whole;
  return [w || '', best[0] === 1 ? '' : best[1]].filter(Boolean).join(' ') || '1/8';
}
const PL = { clove: 'cloves', cup: 'cups', can: 'cans', jar: 'jars', bunch: 'bunches', pint: 'pints', sprig: 'sprigs', lb: 'lb', oz: 'oz', tbsp: 'tbsp', tsp: 'tsp' };
export function unitText(q, u) { if (!u) return ''; return q > 1 ? (PL[u] || u + 's') : u; }
export function ingText([q, u, item], scale = 1) {
  const n = Math.round(q * scale * 100) / 100;
  return [qtyText(n), unitText(n, u), item].filter(Boolean).join(' ');
}
// Whole items you can't buy in fractions (2.5 lemons → 3 lemons) round up in the shopping list.
export function listQty(q, u) { return !u || ['can', 'jar', 'bunch', 'pint', 'clove', 'sprig'].includes(u) ? Math.ceil(q - 0.05) : Math.round(q * 100) / 100; }

// ---------- Shopping list matching (v20, 2026-12-09) ----------
// One key per thing you buy, whatever the recipe wrote: "egg" and "eggs", "clove" and "cloves" add up.
export function itemKey(item) {
  const w = String(item).toLowerCase().replace(/\s*\(.*?\)\s*/g, ' ').replace(/,.*$/, '').trim().replace(/\s+/g, ' ');
  return w.replace(/(ies)$/, 'y').replace(/(oes)$/, 'o').replace(/(ches|shes|sses)$/, (m) => m.slice(0, -2)).replace(/([^s])s$/, '$1');
}
const UNIT_WORDS = { clove: 'clove', cloves: 'clove', cup: 'cup', cups: 'cup', lb: 'lb', lbs: 'lb', pound: 'lb', pounds: 'lb', oz: 'oz', ounce: 'oz', ounces: 'oz', tbsp: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp', tsp: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp', can: 'can', cans: 'can', jar: 'jar', jars: 'jar', bunch: 'bunch', bunches: 'bunch', pint: 'pint', pints: 'pint', sprig: 'sprig', sprigs: 'sprig' };
// A family line as typed ("3 cloves garlic", "1 1/2 cups rice", "salt"): amount, unit and item when they can be read.
export function parseLine(line) {
  const t = String(line).trim();
  const m = t.match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)\s*(.*)$/);
  if (!m) return { q: null, unit: '', item: t };
  const n = m[1].includes('/') ? m[1].split(/\s+/).reduce((a, x) => a + (x.includes('/') ? Number(x.split('/')[0]) / Number(x.split('/')[1]) : Number(x)), 0) : Number(m[1]);
  const words = m[2].split(/\s+/);
  const unit = UNIT_WORDS[words[0]?.toLowerCase().replace(/\.$/, '')] || '';
  const item = (unit ? words.slice(1) : words).join(' ').replace(/^of\s+/i, '').trim();
  return { q: n, unit, item: item || t };
}
// What a family recipe leaves unknown against the plan's choices: the person hasn't said what is in it.
export function familyUnchecked(r, prefs) {
  if (!r?.family) return [];
  const avoid = (prefs?.avoid || []).filter((a) => !(r.contains || []).includes(a));
  const out = r.checked ? [] : avoid.map((a) => AVOID.find(([id]) => id === a)?.[1].toLowerCase()).filter(Boolean);
  if (prefs?.diet && prefs.diet !== 'all') out.unshift(DIETS.find(([id]) => id === prefs.diet)[1].toLowerCase());
  return out;
}
// A family recipe marked as containing something the plan leaves out.
export const familyConflicts = (r, prefs) => (r?.family ? (prefs?.avoid || []).filter((a) => (r.contains || []).includes(a)) : []);

