Nutrition per serving (src/data/nutrition.js), from USDA FoodData Central SR Legacy (public domain).
1. Download FoodData_Central_sr_legacy_food_csv_2018-04.zip from fdc.nal.usda.gov and unzip it.
2. Dump the recipe ingredients to ings.json (recipe id, servings, qty, unit, name).
3. map.py matches each ingredient to a USDA food and gives grams per unit; resolve.py checks the matches; calc.py writes per-serving values.
Edit the paths at the top of the scripts. A new ingredient must be added to map.py or calc.py stops.
