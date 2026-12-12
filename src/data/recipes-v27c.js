// v27 recipes, part 3 (2026-12-12, owner): drinks. Same rules as recipes-v27.js: dish ideas only, text written
// from scratch. Drinks with alcohol say so in the blurb and give an alcohol-free swap in the steps.

const g = (group, rows) => rows.map((r) => [r[0], r[1], r[2], r[3], r[4] || null, group]);

export const V27C = [
  { id: 'grapefruit-prosecco-paloma', name: 'Grapefruit prosecco paloma', meal: ['drink'], diet: 'vegan', protein: 'fruit', time: 5, contains: [], safe: null,
    cuisine: 'mexican', method: ['no-cook'], occasion: ['crowd', 'datenight'], blurb: 'Contains alcohol. Bright, bubbly and a little salty.',
    ing: [[2, 'cup', 'fresh grapefruit juice', 'P'], [2, 'tbsp', 'lime juice', 'P'], [2, 'tbsp', 'honey', 'A'], [1, 'bottle', 'chilled prosecco (750 ml)', 'A'], [1, 'tbsp', 'coarse salt', 'S'], [1, '', 'grapefruit', 'P', 'for slices'], [3, 'cup', 'ice', 'F']],
    prep: { v: ['Juice the grapefruits and lime, slice one grapefruit into half moons.'] },
    ahead: ['Mix the juice and honey; keep it cold up to 1 day.'],
    steps: ['Stir the grapefruit juice, lime juice and honey until the honey dissolves.', 'Rub a grapefruit slice on the rims of 4 glasses and dip them in the salt.', 'Fill the glasses with ice and pour in the juice mix, halfway up.', 'Top with prosecco and add a grapefruit slice. Alcohol-free: use sparkling water instead.'] },

  { id: 'cherry-vanilla-shirley', name: 'Cherry vanilla cream Shirley', meal: ['drink'], diet: 'vegetarian', protein: 'fruit', time: 5, contains: ['dairy'], safe: null,
    cuisine: 'american', method: ['no-cook'], occasion: ['kids', 'crowd'], blurb: 'Festive, pink and alcohol-free.',
    ing: [[4, 'cup', 'chilled lemon-lime soda', 'A'], [0.33, 'cup', 'grenadine', 'A'], [0.25, 'cup', 'half-and-half', 'D'], [1, 'tsp', 'vanilla extract', 'A'], [1, '', 'lime', 'P'], [8, '', 'maraschino cherries', 'A'], [3, 'cup', 'ice', 'F']],
    prep: { v: ['Cut the lime into wedges.'] },
    ahead: [],
    steps: ['Fill 4 glasses with ice and squeeze a lime wedge into each.', 'Pour 1 cup of soda into each glass, then slowly add the grenadine so it sinks.', 'Stir the vanilla into the half-and-half and float a splash on top.', 'Finish with 2 cherries per glass.'] },

  { id: 'cranberry-rosemary-spritz', name: 'Cranberry rosemary holiday spritz', meal: ['drink'], diet: 'vegan', protein: 'fruit', time: 10, contains: [], safe: null, servings: 6,
    cuisine: 'italian', method: ['no-cook'], occasion: ['crowd'], blurb: 'Contains alcohol, or make it with sparkling water.',
    ing: [[1.5, 'cup', 'cranberry juice', 'A'], [0.5, 'cup', 'orange juice', 'P'], [1, 'bottle', 'chilled prosecco (750 ml)', 'A'], [0.5, 'cup', 'fresh cranberries', 'P'], [4, 'sprig', 'fresh rosemary', 'P'], [1, '', 'orange', 'P'], [3, 'cup', 'ice', 'F']],
    prep: { v: ['Slice the orange into rounds. Rinse the cranberries and rosemary.'] },
    ahead: ['Freeze the cranberries; they keep the drinks cold like ice.'],
    steps: ['Mix the cranberry and orange juice in a pitcher.', 'Fill 6 glasses with ice, cranberries and an orange round.', 'Pour the juice mix halfway, then top with prosecco. Alcohol-free: use sparkling water.', 'Tuck a rosemary sprig into each glass.'] },

  { id: 'watermelon-mint-cooler', name: 'Watermelon mint cooler', meal: ['drink'], diet: 'vegan', protein: 'fruit', time: 10, contains: [], safe: null,
    cuisine: 'american', method: ['no-cook'], occasion: ['kids', 'crowd'], blurb: 'Summer in a glass, no added sugar.',
    ing: [[6, 'cup', 'seedless watermelon, cubed', 'P'], [2, '', 'limes', 'P'], [0.5, 'bunch', 'fresh mint', 'P'], [2, 'cup', 'sparkling water', 'A'], [3, 'cup', 'ice', 'F']],
    prep: { v: ['Cube the watermelon, juice the limes, pick the mint leaves.'] },
    ahead: ['Blend and strain the watermelon; it keeps 2 days in the fridge.'],
    steps: ['Blend the watermelon until smooth and strain it into a pitcher.', 'Stir in the lime juice.', 'Bruise a few mint leaves in each glass and add ice.', 'Fill two thirds with watermelon juice and top with sparkling water.'] },

  { id: 'limoncello-spritz', name: 'Limoncello spritz', meal: ['drink'], diet: 'vegan', protein: 'fruit', time: 5, contains: [], safe: null,
    cuisine: 'italian', method: ['no-cook'], occasion: ['datenight', 'crowd'], blurb: 'Contains alcohol. Lemony, light, very Italian summer.',
    ing: [[0.5, 'cup', 'limoncello', 'A'], [1.5, 'cup', 'chilled prosecco', 'A'], [1, 'cup', 'sparkling water', 'A'], [1, '', 'lemon', 'P'], [8, '', 'fresh basil or mint leaves', 'P'], [3, 'cup', 'ice', 'F']],
    prep: { v: ['Slice the lemon into rounds.'] },
    ahead: [],
    steps: ['Fill 4 wine glasses with ice and a lemon round.', 'Add 2 tbsp limoncello to each glass.', 'Pour in the prosecco, then a splash of sparkling water.', 'Stir once and add a basil or mint leaf. Alcohol-free: use lemonade and sparkling water.'] },

  { id: 'homemade-orange-soda', name: 'Homemade orange soda', meal: ['drink'], diet: 'vegan', protein: 'fruit', time: 15, contains: [], safe: null,
    cuisine: 'american', method: ['no-cook'], occasion: ['kids'], blurb: 'Real juice, less sugar than the can.',
    ing: [...g('For the syrup', [[0.33, 'cup', 'sugar', 'A'], [0.33, 'cup', 'water', 'S'], [1, 'tbsp', 'orange zest', 'P']]),
      [1.5, 'cup', 'fresh orange juice', 'P'], [3, 'cup', 'sparkling water', 'A'], [3, 'cup', 'ice', 'F']],
    prep: { v: ['Zest one orange, then juice the oranges.'] },
    ahead: ['The syrup keeps 2 weeks in the fridge.'],
    steps: ['Simmer the sugar, water and zest 3 minutes, until the sugar dissolves. Cool and strain.', 'Mix the orange juice with the syrup.', 'Fill 4 glasses with ice, pour in the orange mix halfway and top with sparkling water.'] },

  { id: 'homemade-lemon-lime-soda', name: 'Homemade lemon-lime soda', meal: ['drink'], diet: 'vegan', protein: 'fruit', time: 15, contains: [], safe: null,
    cuisine: 'american', method: ['no-cook'], occasion: ['kids', 'crowd'], blurb: 'Crisp and clear, sweet to your taste.',
    ing: [...g('For the syrup', [[0.33, 'cup', 'sugar', 'A'], [0.33, 'cup', 'water', 'S'], [1, 'tbsp', 'lemon and lime zest', 'P']]),
      [0.33, 'cup', 'lemon juice', 'P'], [0.25, 'cup', 'lime juice', 'P'], [4, 'cup', 'sparkling water', 'A'], [3, 'cup', 'ice', 'F']],
    prep: { v: ['Zest, then juice the lemons and limes.'] },
    ahead: ['The syrup keeps 2 weeks in the fridge.'],
    steps: ['Simmer the sugar, water and zest 3 minutes. Cool and strain.', 'Stir the syrup with the lemon and lime juice.', 'Pour over ice in 4 glasses and top with sparkling water. Add more syrup if you like it sweeter.'] },

  { id: 'date-banana-shake', name: 'Date and banana shake', meal: ['drink', 'breakfast'], diet: 'vegetarian', protein: 'fruit', time: 5, contains: ['dairy'], safe: null, servings: 2,
    cuisine: 'american', method: ['no-cook'], occasion: ['kids'], blurb: 'Tastes like caramel, sweetened only by fruit.',
    ing: [[6, '', 'medjool dates, pitted', 'A'], [1, '', 'frozen ripe banana', 'F'], [1.5, 'cup', 'milk', 'D', 'or any plant milk'], [0.5, 'cup', 'plain greek yogurt', 'D'], [0.5, 'tsp', 'ground cinnamon', 'S'], [1, 'cup', 'ice', 'F']],
    prep: {},
    ahead: ['Peel and freeze ripe bananas in pieces.'],
    steps: ['If the dates are firm, soak them in hot water 5 minutes and drain.', 'Blend everything until very smooth.', 'Pour into 2 glasses and dust with cinnamon.'] },

  { id: 'homemade-chocolate-milk', name: 'Homemade chocolate milk', meal: ['drink'], diet: 'vegetarian', protein: 'fruit', time: 5, contains: ['dairy'], safe: null,
    cuisine: 'american', method: ['no-cook'], occasion: ['kids'], blurb: 'Two minutes, no powder mix.',
    ing: [[4, 'cup', 'milk', 'D'], [3, 'tbsp', 'unsweetened cocoa powder', 'A'], [3, 'tbsp', 'maple syrup', 'A'], [1, 'tsp', 'vanilla extract', 'A'], [1, 'pinch', 'salt', 'S']],
    prep: {},
    ahead: ['Keeps 3 days in a jar in the fridge; shake before pouring.'],
    steps: ['Whisk the cocoa, maple, vanilla, salt and 1/4 cup of the milk into a smooth paste.', 'Whisk in the rest of the milk.', 'Serve cold, or warm it gently for hot chocolate.'] },

  { id: 'whipped-strawberry-milk', name: 'Whipped strawberry milk', meal: ['drink'], diet: 'vegetarian', protein: 'fruit', time: 10, contains: ['dairy'], safe: null, servings: 2,
    cuisine: 'american', method: ['no-cook'], occasion: ['kids'], blurb: 'Fresh strawberries, a soft pink cloud on top.',
    ing: [[2, 'cup', 'strawberries', 'P'], [2, 'tbsp', 'honey', 'A'], [2, 'cup', 'milk', 'D'], [0.5, 'cup', 'heavy cream', 'D'], [1, 'cup', 'ice', 'F']],
    prep: { v: ['Hull the strawberries.'] },
    ahead: [],
    steps: ['Blend the strawberries and honey until smooth.', 'Whip the cream with 2 tbsp of the strawberry purée until soft peaks form.', 'Fill 2 glasses with ice, add the rest of the purée and pour in the milk.', 'Spoon the pink cream on top and stir as you drink.'] },
];
