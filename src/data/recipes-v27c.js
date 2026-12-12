// v27 recipes, part 3 (2026-12-12, owner): drinks. Same rules as recipes-v27.js: dish ideas only, text written
// from scratch. Drinks with alcohol say so in the blurb and give an alcohol-free swap in the steps.

const g = (group, rows) => rows.map((r) => [r[0], r[1], r[2], r[3], r[4] || null, group]);

export const V27C = [
  { id: 'grapefruit-prosecco-paloma', name: 'Grapefruit prosecco paloma', meal: ['drink'], diet: 'vegan', protein: 'fruit', time: 5, contains: [], safe: null,
    cuisine: 'mexican', method: ['no-cook'], occasion: ['crowd', 'datenight'], blurb: 'Contains alcohol. Bright, bubbly and a little salty.',
    ing: [[2, 'cup', 'fresh grapefruit juice', 'P'], [2, 'tbsp', 'lime juice', 'P'], [2, 'tbsp', 'honey', 'A'], [1, 'bottle', 'chilled prosecco (750 ml)', 'A'], [1, 'tbsp', 'coarse salt', 'S'], [1, '', 'grapefruit', 'P', 'for slices'], [3, 'cup', 'ice', 'F']],
    prep: { v: ['Juice the grapefruit and the lime. Cut a few thin half-moon slices for the glasses first.'] },
    ahead: ['Mix the juice and honey; keep it cold up to 1 day.'],
    steps: ['Stir the grapefruit juice, lime juice and honey in a pitcher until the honey dissolves.', 'Spread the salt on a small plate. Rub a grapefruit slice around the rim of each glass, then dip the rim in the salt and twist.', 'Fill the glasses with ice.', 'Pour the juice mix halfway up each glass.', 'Top slowly with prosecco, tilting the glass so it doesn’t foam over. Slide a grapefruit slice down the side. Alcohol-free: top with sparkling water instead.'] },

  { id: 'cherry-vanilla-shirley', name: 'Cherry vanilla cream Shirley', meal: ['drink'], diet: 'vegetarian', protein: 'fruit', time: 5, contains: ['dairy'], safe: null,
    cuisine: 'american', method: ['no-cook'], occasion: ['kids', 'crowd'], blurb: 'Festive, pink and alcohol-free.',
    ing: [[4, 'cup', 'chilled lemon-lime soda', 'A'], [0.33, 'cup', 'grenadine', 'A'], [0.25, 'cup', 'half-and-half', 'D'], [1, 'tsp', 'vanilla extract', 'A'], [1, '', 'lime', 'P'], [8, '', 'maraschino cherries', 'A'], [3, 'cup', 'ice', 'F']],
    prep: { v: ['Cut the lime into wedges.'] },
    ahead: [],
    steps: ['Fill 4 glasses with ice and squeeze a lime wedge into each.', 'Pour 1 cup of soda into each glass.', 'Pour the grenadine slowly down the inside of each glass. It is heavier, so it sinks and makes a red layer at the bottom.', 'Stir the vanilla into the half-and-half. Pour a splash slowly over the back of a spoon onto each drink so it floats and swirls.', 'Drop 2 cherries on top of each and serve with a straw to stir.'] },

  { id: 'cranberry-rosemary-spritz', name: 'Cranberry rosemary holiday spritz', meal: ['drink'], diet: 'vegan', protein: 'fruit', time: 10, contains: [], safe: null, servings: 6,
    cuisine: 'italian', method: ['no-cook'], occasion: ['crowd'], blurb: 'Contains alcohol, or make it with sparkling water.',
    ing: [[1.5, 'cup', 'cranberry juice', 'A'], [0.5, 'cup', 'orange juice', 'P'], [1, 'bottle', 'chilled prosecco (750 ml)', 'A'], [0.5, 'cup', 'fresh cranberries', 'P'], [4, 'sprig', 'fresh rosemary', 'P'], [1, '', 'orange', 'P'], [3, 'cup', 'ice', 'F']],
    prep: { v: ['Slice the orange into thin rounds. Rinse the cranberries and rosemary.'] },
    ahead: ['Freeze the cranberries; they keep the drinks cold like ice.'],
    steps: ['Stir the cranberry and orange juice in a pitcher.', 'Fill 6 glasses with ice, dropping a few cranberries and an orange round in between the ice so they show through the glass.', 'Pour the juice mix halfway up each glass.', 'Top slowly with prosecco. Alcohol-free: use sparkling water.', 'Roll a rosemary sprig between your palms to wake up the smell and tuck it into each glass.'] },

  { id: 'watermelon-mint-cooler', name: 'Watermelon mint cooler', meal: ['drink'], diet: 'vegan', protein: 'fruit', time: 10, contains: [], safe: null,
    cuisine: 'american', method: ['no-cook'], occasion: ['kids', 'crowd'], blurb: 'Summer in a glass, no added sugar.',
    ing: [[6, 'cup', 'seedless watermelon, cubed', 'P'], [2, '', 'limes', 'P'], [0.5, 'bunch', 'fresh mint', 'P'], [2, 'cup', 'sparkling water', 'A'], [3, 'cup', 'ice', 'F']],
    prep: { v: ['Cut the watermelon off the rind into cubes. Juice the limes and pick the mint leaves, saving 4 small tops for the glasses.'] },
    ahead: ['Blend and strain the watermelon; it keeps 2 days in the fridge.'],
    steps: ['Blend the watermelon until smooth, about 30 seconds.', 'Pour it through a strainer into a pitcher, pressing the pulp with a spoon. Stir in the lime juice.', 'Drop a few mint leaves in each glass and press them with the end of a wooden spoon 3 or 4 times to release the smell. Don’t shred them.', 'Fill the glasses with ice and pour the watermelon juice two thirds of the way up.', 'Top with sparkling water and set a mint top on each.'] },

  { id: 'limoncello-spritz', name: 'Limoncello spritz', meal: ['drink'], diet: 'vegan', protein: 'fruit', time: 5, contains: [], safe: null,
    cuisine: 'italian', method: ['no-cook'], occasion: ['datenight', 'crowd'], blurb: 'Contains alcohol. Lemony, light, very Italian summer.',
    ing: [[0.5, 'cup', 'limoncello', 'A'], [1.5, 'cup', 'chilled prosecco', 'A'], [1, 'cup', 'sparkling water', 'A'], [1, '', 'lemon', 'P'], [8, '', 'fresh basil or mint leaves', 'P'], [3, 'cup', 'ice', 'F']],
    prep: { v: ['Slice the lemon into thin rounds.'] },
    ahead: [],
    steps: ['Fill 4 wine glasses with ice and slide a lemon round down the side of each.', 'Pour 2 tbsp limoncello into each glass.', 'Add the prosecco slowly, tilting the glass so it doesn’t foam over, then a splash of sparkling water.', 'Stir once gently with a long spoon and add a basil or mint leaf. Alcohol-free: use lemonade and sparkling water.'] },

  { id: 'homemade-orange-soda', name: 'Homemade orange soda', meal: ['drink'], diet: 'vegan', protein: 'fruit', time: 15, contains: [], safe: null,
    cuisine: 'american', method: ['no-cook'], occasion: ['kids'], blurb: 'Real juice, less sugar than the can.',
    ing: [...g('For the syrup', [[0.33, 'cup', 'sugar', 'A'], [0.33, 'cup', 'water', 'S'], [1, 'tbsp', 'orange zest', 'P']]),
      [1.5, 'cup', 'fresh orange juice', 'P'], [3, 'cup', 'sparkling water', 'A'], [3, 'cup', 'ice', 'F']],
    prep: { v: ['Zest one orange with a fine grater, only the orange part. Cut a few rounds for the glasses, then juice the rest.'] },
    ahead: ['The syrup keeps 2 weeks in the fridge.'],
    steps: ['In a small pot, simmer the sugar, water and zest 3 minutes, stirring, until the sugar dissolves.', 'Let it cool, then pour it through a strainer to take out the zest. This is the syrup.', 'Stir the orange juice and syrup in a pitcher.', 'Fill 4 glasses with ice, pour in the orange mix halfway and top slowly with sparkling water. Tuck an orange round into each.'] },

  { id: 'homemade-lemon-lime-soda', name: 'Homemade lemon-lime soda', meal: ['drink'], diet: 'vegan', protein: 'fruit', time: 15, contains: [], safe: null,
    cuisine: 'american', method: ['no-cook'], occasion: ['kids', 'crowd'], blurb: 'Crisp and clear, sweet to your taste.',
    ing: [...g('For the syrup', [[0.33, 'cup', 'sugar', 'A'], [0.33, 'cup', 'water', 'S'], [1, 'tbsp', 'lemon and lime zest', 'P']]),
      [0.33, 'cup', 'lemon juice', 'P'], [0.25, 'cup', 'lime juice', 'P'], [4, 'cup', 'sparkling water', 'A'], [3, 'cup', 'ice', 'F']],
    prep: { v: ['Zest the lemons and limes with a fine grater, only the colored part. Cut a few rounds for the glasses, then juice them.'] },
    ahead: ['The syrup keeps 2 weeks in the fridge.'],
    steps: ['In a small pot, simmer the sugar, water and zest 3 minutes, until the sugar dissolves.', 'Cool and strain out the zest.', 'Stir the syrup with the lemon and lime juice.', 'Fill 4 glasses with ice, divide the mix between them and top slowly with sparkling water. Add a lime round. Taste and add more syrup if you like it sweeter.'] },

  { id: 'date-banana-shake', name: 'Date and banana shake', meal: ['drink', 'breakfast'], diet: 'vegetarian', protein: 'fruit', time: 5, contains: ['dairy'], safe: null, servings: 2,
    cuisine: 'american', method: ['no-cook'], occasion: ['kids'], blurb: 'Tastes like caramel, sweetened only by fruit.',
    ing: [[6, '', 'medjool dates, pitted', 'A'], [1, '', 'frozen ripe banana', 'F'], [1.5, 'cup', 'milk', 'D', 'or any plant milk'], [0.5, 'cup', 'plain greek yogurt', 'D'], [0.5, 'tsp', 'ground cinnamon', 'S'], [1, 'cup', 'ice', 'F']],
    prep: {},
    ahead: ['Peel and freeze ripe bananas in pieces.'],
    steps: ['If the dates feel firm, soak them in hot water 5 minutes and drain. Soft dates blend smooth.', 'Put the milk in the blender first, then the yogurt, dates, banana, cinnamon and ice. Liquid at the bottom helps it blend.', 'Blend 1 minute, until no date bits are left.', 'Pour into 2 glasses and dust a pinch of cinnamon on top.'] },

  { id: 'homemade-chocolate-milk', name: 'Homemade chocolate milk', meal: ['drink'], diet: 'vegetarian', protein: 'fruit', time: 5, contains: ['dairy'], safe: null,
    cuisine: 'american', method: ['no-cook'], occasion: ['kids'], blurb: 'Two minutes, no powder mix.',
    ing: [[4, 'cup', 'milk', 'D'], [3, 'tbsp', 'unsweetened cocoa powder', 'A'], [3, 'tbsp', 'maple syrup', 'A'], [1, 'tsp', 'vanilla extract', 'A'], [1, 'pinch', 'salt', 'S']],
    prep: {},
    ahead: ['Keeps 3 days in a jar in the fridge; shake before pouring.'],
    steps: ['In a pitcher, whisk the cocoa, maple syrup, vanilla, salt and 1/4 cup of the milk into a smooth paste. Starting with a little milk stops lumps.', 'Slowly pour in the rest of the milk while whisking.', 'Serve cold over ice, or warm it in a pot over low heat, stirring, for hot chocolate. Don’t let it boil.'] },

  { id: 'whipped-strawberry-milk', name: 'Whipped strawberry milk', meal: ['drink'], diet: 'vegetarian', protein: 'fruit', time: 10, contains: ['dairy'], safe: null, servings: 2,
    cuisine: 'american', method: ['no-cook'], occasion: ['kids'], blurb: 'Fresh strawberries, a soft pink cloud on top.',
    ing: [[2, 'cup', 'strawberries', 'P'], [2, 'tbsp', 'honey', 'A'], [2, 'cup', 'milk', 'D'], [0.5, 'cup', 'heavy cream', 'D'], [1, 'cup', 'ice', 'F']],
    prep: { v: ['Cut the green tops off the strawberries.'] },
    ahead: [],
    steps: ['Blend the strawberries and honey until smooth.', 'In a cold bowl, whisk the cream with 2 tbsp of the strawberry purée until it thickens and holds a soft peak when you lift the whisk.', 'Fill 2 glasses with ice, spoon the rest of the purée into the bottom and pour the milk over.', 'Spoon the pink cream on top so it sits like a cloud. Stir as you drink.'] },
];
