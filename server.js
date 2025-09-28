const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Import Supabase client
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Supabase clients
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// Service role client for admin operations (bypasses RLS)
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Get all shopping list items
app.get('/api/items', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('shoppinglists')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all recipes
app.get('/api/recipes', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('recipes')
      .select('*');

    if (error) throw error;
    
    // Add recipe costs for budget filtering
    const recipeIngredientMap = {
      // Original recipes (31-39)
      31: [262, 263, 264, 265, 266, 267, 268, 269, 270, 271, 272], // Veggie Yaki Udon
      32: [273, 274, 275, 276, 277, 278, 279], // Air Fryer Pork Chops
      33: [284, 282, 287, 288, 289, 290, 291, 292, 293], // Smash Burgers
      34: [295, 296, 297, 298, 299, 300, 301, 302, 303, 304, 305], // Speedy Lentil Coconut Curry
      35: [308, 309, 310, 311, 312, 314, 303], // Easy Thai Prawn Curry
      36: [316, 319, 320, 321, 322, 323, 324, 290], // Caesar Salad Wrap
      37: [325, 326, 327, 328, 329, 268, 302, 332, 340], // Asparagus & Lemon Spaghetti
      38: [333, 334, 335, 336, 337, 338, 341], // Italian Sub
      39: [339, 340, 341, 342], // Cheese Omelette
      
      // New recipes (88-137)
      88: [262, 263, 264, 265, 266, 267, 268, 269, 270, 271, 272], // Veggie Yaki Udon (duplicate)
      89: [273, 274, 275, 276, 277, 278, 279], // Air Fryer Pork Chops (duplicate)
      90: [284, 282, 287, 288, 289, 290, 291, 292, 293], // Smash Burgers (duplicate)
      91: [295, 296, 297, 298, 299, 300, 301, 302, 303, 304, 305], // Speedy Lentil Coconut Curry (duplicate)
      92: [308, 309, 310, 311, 312, 314, 303], // Easy Thai Prawn Curry (duplicate)
      93: [316, 319, 320, 321, 322, 323, 324, 290], // Caesar Salad Wrap (duplicate)
      94: [325, 326, 327, 328, 329, 268, 302, 332, 340], // Asparagus & Lemon Spaghetti (duplicate)
      95: [333, 334, 335, 336, 337, 338, 341], // Italian Sub (duplicate)
      96: [339, 340, 341, 342], // Cheese Omelette (duplicate)
      
      // Additional new recipes (97-137) - I'll add common ingredients based on descriptions
      97: [500, 501, 502, 503, 504, 505, 506], // Falafel burgers
      98: [507, 508, 509, 510, 511, 512], // Quick chicken hummus bowl
      99: [513, 514, 515, 516, 517, 518], // Cowboy pie
      100: [519, 520, 521, 522, 523], // Vegan mac and cheese
      101: [524, 525, 526, 527, 528, 529], // Air fryer crispy chilli beef
      102: [530, 531, 532, 533, 534], // Easy egg muffins
      103: [535, 536, 537, 538, 539, 540], // Baked oatmeal with raspberry & coconut
      104: [541, 542, 543, 544, 545, 546], // Peanut & herb noodle salad
      105: [547, 548, 549, 550, 551, 552], // Tomato penne with avocado
      106: [553, 554, 555, 556, 557, 558], // Veggie burritos
      107: [559, 560, 561, 562, 563, 564], // One-pot cheeseburger pasta
      108: [295, 296, 297, 298, 299, 300, 301, 302, 303, 304, 305], // Speedy lentil coconut curry (duplicate)
      109: [565, 566, 567, 568, 569, 570], // Honey chicken
      110: [571, 572, 573, 574, 575], // Cheese & bacon stuffed chicken
      111: [576, 577, 578, 579, 580, 581], // Protein pancakes with banana
      112: [582, 583, 584, 585, 586, 587], // Breakfast hash
      113: [588, 589, 590, 591], // Air-fryer mushrooms on toast
      114: [592, 593, 594, 595, 596, 597], // Chickpea curry
      115: [598, 599, 600, 601, 602, 603], // Next-level beef cobbler
      116: [604, 605, 606, 607, 608, 609], // Biscoff cake
      117: [610, 611, 612, 613, 614], // Gluten-free brownies
      118: [615, 616, 617, 618, 619, 620], // Classic chicken ramen
      119: [621, 622, 623, 624, 625, 626], // Ultimate chorizo ciabatta
      120: [627, 628, 629, 630, 631, 632, 633], // Baklava
      121: [634, 635, 636, 637, 638, 639], // Salmon risotto
      122: [640, 641, 642, 643, 644], // Creamy garlic pasta
      123: [645, 646, 647, 648, 649, 650], // Keto pizza
      124: [651, 652, 653, 654, 655], // Air fryer muffins
      125: [656, 657, 658, 659, 660, 661], // Spicy black bean tacos
      126: [662, 663, 664, 665, 666, 667, 668], // Baked vegan cheesecake with raspberries & clementine
      127: [669, 670, 671, 672, 673, 674], // Turkey casserole
      128: [675, 676, 677, 678, 679, 680], // California roll
      129: [681, 682, 683, 684, 685], // Boerie roll
      130: [686, 687, 688, 689, 690, 691], // Overnight oats
      131: [692, 693, 694, 695, 696], // Egg-in-the-hole toastie
      132: [697, 698, 699, 700, 701, 702], // Campfire stew
      133: [703, 704, 705, 706, 707, 708], // Butternut bread
      134: [709, 710, 711, 712, 713, 714], // Spiced carrot & lentil soup
      135: [715, 716, 717, 718, 719, 720], // Super-quick fish curry
      136: [721, 722, 723, 724, 725, 726], // Beetroot & red onion tarte tatin
      137: [727, 728, 729, 730, 731] // Brie, apple & onion tart
    };

    const realisticPrices = {
      // Original ingredients (262-342)
      262: 35.00, 263: 8.00, 264: 25.00, 265: 20.00, 266: 18.00, 267: 5.00, 268: 12.00,
      269: 15.00, 270: 18.00, 271: 28.00, 272: 22.00, 273: 65.00, 274: 15.00, 275: 12.00,
      276: 12.00, 277: 8.00, 278: 8.00, 279: 25.00, 284: 45.00, 282: 12.00, 287: 8.00,
      288: 15.00, 289: 18.00, 290: 25.00, 291: 12.00, 292: 8.00, 293: 3.00, 295: 5.00,
      296: 4.00, 297: 8.00, 298: 15.00, 299: 18.00, 300: 12.00, 301: 22.00, 302: 8.00,
      303: 5.00, 304: 15.00, 305: 18.00, 308: 8.00, 309: 18.00, 310: 12.00, 311: 25.00,
      312: 55.00, 314: 15.00, 316: 15.00, 319: 12.00, 320: 18.00, 321: 15.00, 322: 45.00,
      323: 8.00, 324: 18.00, 325: 18.00, 326: 35.00, 327: 15.00, 328: 12.00, 329: 5.00,
      332: 3.00, 340: 15.00, 333: 18.00, 334: 25.00, 335: 22.00, 336: 8.00, 337: 28.00,
      338: 22.00, 341: 12.00, 339: 15.00, 342: 18.00,
      
      // New ingredients (500-731) - Realistic South African store prices
      500: 12.00, 501: 8.00, 502: 15.00, 503: 6.00, 504: 10.00, 505: 18.00, 506: 5.00, // Falafel burgers
      507: 35.00, 508: 20.00, 509: 25.00, 510: 12.00, 511: 15.00, 512: 8.00, // Chicken hummus bowl
      513: 25.00, 514: 18.00, 515: 12.00, 516: 15.00, 517: 8.00, 518: 22.00, // Cowboy pie
      519: 18.00, 520: 12.00, 521: 25.00, 522: 15.00, 523: 8.00, // Vegan mac and cheese
      524: 45.00, 525: 15.00, 526: 12.00, 527: 8.00, 528: 6.00, 529: 18.00, // Air fryer crispy chilli beef
      530: 15.00, 531: 25.00, 532: 8.00, 533: 12.00, 534: 6.00, // Easy egg muffins
      535: 18.00, 536: 15.00, 537: 22.00, 538: 8.00, 539: 12.00, 540: 6.00, // Baked oatmeal
      541: 25.00, 542: 18.00, 543: 12.00, 544: 8.00, 545: 6.00, 546: 15.00, // Peanut noodle salad
      547: 18.00, 548: 12.00, 549: 20.00, 550: 15.00, 551: 8.00, 552: 6.00, // Tomato penne
      553: 15.00, 554: 12.00, 555: 18.00, 556: 8.00, 557: 6.00, 558: 10.00, // Veggie burritos
      559: 25.00, 560: 18.00, 561: 12.00, 562: 15.00, 563: 8.00, 564: 6.00, // Cheeseburger pasta
      565: 35.00, 566: 20.00, 567: 12.00, 568: 8.00, 569: 6.00, 570: 15.00, // Honey chicken
      571: 40.00, 572: 25.00, 573: 30.00, 574: 15.00, 575: 8.00, // Cheese & bacon chicken
      576: 18.00, 577: 25.00, 578: 12.00, 579: 15.00, 580: 8.00, 581: 6.00, // Protein pancakes
      582: 15.00, 583: 25.00, 584: 12.00, 585: 18.00, 586: 8.00, 587: 6.00, // Breakfast hash
      588: 20.00, 589: 15.00, 590: 12.00, 591: 8.00, // Air-fryer mushrooms
      592: 18.00, 593: 22.00, 594: 15.00, 595: 12.00, 596: 8.00, 597: 6.00, // Chickpea curry
      598: 45.00, 599: 25.00, 600: 18.00, 601: 15.00, 602: 12.00, 603: 8.00, // Beef cobbler
      604: 35.00, 605: 28.00, 606: 22.00, 607: 18.00, 608: 15.00, 609: 12.00, // Biscoff cake
      610: 25.00, 611: 20.00, 612: 18.00, 613: 15.00, 614: 12.00, // Gluten-free brownies
      615: 35.00, 616: 18.00, 617: 25.00, 618: 15.00, 619: 12.00, 620: 8.00, // Chicken ramen
      621: 28.00, 622: 35.00, 623: 20.00, 624: 15.00, 625: 12.00, 626: 8.00, // Chorizo ciabatta
      627: 45.00, 628: 35.00, 629: 28.00, 630: 22.00, 631: 18.00, 632: 15.00, 633: 12.00, // Baklava
      634: 55.00, 635: 25.00, 636: 15.00, 637: 12.00, 638: 8.00, 639: 6.00, // Salmon risotto
      640: 18.00, 641: 25.00, 642: 15.00, 643: 12.00, 644: 8.00, // Creamy garlic pasta
      645: 35.00, 646: 28.00, 647: 22.00, 648: 18.00, 649: 15.00, 650: 12.00, // Keto pizza
      651: 20.00, 652: 18.00, 653: 15.00, 654: 12.00, 655: 8.00, // Air fryer muffins
      656: 15.00, 657: 18.00, 658: 12.00, 659: 8.00, 660: 6.00, 661: 10.00, // Spicy black bean tacos
      662: 45.00, 663: 35.00, 664: 28.00, 665: 22.00, 666: 18.00, 667: 15.00, 668: 12.00, // Vegan cheesecake
      669: 40.00, 670: 18.00, 671: 15.00, 672: 12.00, 673: 8.00, 674: 6.00, // Turkey casserole
      675: 45.00, 676: 25.00, 677: 20.00, 678: 15.00, 679: 12.00, 680: 8.00, // California roll
      681: 35.00, 682: 18.00, 683: 15.00, 684: 12.00, 685: 8.00, // Boerie roll
      686: 18.00, 687: 15.00, 688: 12.00, 689: 8.00, 690: 6.00, 691: 10.00, // Overnight oats
      692: 15.00, 693: 25.00, 694: 12.00, 695: 8.00, 696: 6.00, // Egg-in-the-hole toastie
      697: 35.00, 698: 25.00, 699: 18.00, 700: 15.00, 701: 12.00, 702: 8.00, // Campfire stew
      703: 20.00, 704: 18.00, 705: 15.00, 706: 12.00, 707: 8.00, 708: 6.00, // Butternut bread
      709: 15.00, 710: 18.00, 711: 12.00, 712: 8.00, 713: 6.00, 714: 10.00, // Carrot & lentil soup
      715: 35.00, 716: 22.00, 717: 18.00, 718: 15.00, 719: 12.00, 720: 8.00, // Fish curry
      721: 25.00, 722: 18.00, 723: 15.00, 724: 12.00, 725: 8.00, 726: 6.00, // Beetroot tarte tatin
      727: 45.00, 728: 20.00, 729: 15.00, 730: 12.00, 731: 8.00 // Brie, apple & onion tart
    };

    // Calculate cost for each recipe
    const recipesWithCosts = data.map(recipe => {
      const ingredientIds = recipeIngredientMap[recipe.recipe_id] || [];
      const totalCost = ingredientIds.reduce((sum, ingredientId) => {
        return sum + (realisticPrices[ingredientId] || 0);
      }, 0);
      
      return {
        ...recipe,
        estimated_cost: totalCost
      };
    });

    res.json(recipesWithCosts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get recipe ingredients
app.get('/api/recipes/:id/ingredients', async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from('recipeingredients')
      .select(`
        *,
        ingredients (*),
        recipes (*)
      `)
      .eq('recipe_id', id);

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all ingredients
app.get('/api/ingredients', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('ingredients')
      .select('*');

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Populate recipe ingredients (temporary endpoint for setup)
app.post('/api/setup-recipe-ingredients', async (req, res) => {
  try {
    // Smash Burgers ingredients (recipe_id: 33)
    const smashBurgerIngredients = [
      { recipe_id: 33, ingredient_id: 284, quantity: "500g" }, // steak mince
      { recipe_id: 33, ingredient_id: 282, quantity: "4 pieces" }, // burger buns
      { recipe_id: 33, ingredient_id: 287, quantity: "1 head" }, // iceberg lettuce
      { recipe_id: 33, ingredient_id: 288, quantity: "2 pieces" }, // tomatoes
      { recipe_id: 33, ingredient_id: 289, quantity: "4 pieces" }, // gherkin
      { recipe_id: 33, ingredient_id: 290, quantity: "2 tbsp" }, // mayonnaise
      { recipe_id: 33, ingredient_id: 291, quantity: "2 tbsp" }, // ketchup
      { recipe_id: 33, ingredient_id: 292, quantity: "1 tbsp" }, // american mustard
      { recipe_id: 33, ingredient_id: 293, quantity: "1 piece" } // onion
    ];

    const { data, error } = await supabaseAdmin
      .from('recipeingredients')
      .insert(smashBurgerIngredients);

    if (error) throw error;
    res.json({ message: 'Recipe ingredients populated successfully', data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate shopping list based on recipes
app.post('/api/generate-shopping-list', async (req, res) => {
  try {
    const { recipeIds } = req.body;
    
    if (!recipeIds || recipeIds.length === 0) {
      return res.status(400).json({ error: 'Please select at least one recipe' });
    }
    
    // Since recipeingredients table is empty, use hardcoded recipe-ingredient mappings
    const recipeIngredientMap = {
      // Original recipes (31-39)
      31: [ // Veggie Yaki Udon
        { ingredient_id: 262, quantity: "1 tbsp" }, // sesame oil
        { ingredient_id: 263, quantity: "1 piece" }, // red onion
        { ingredient_id: 264, quantity: "100g" }, // mangetout
        { ingredient_id: 265, quantity: "100g" }, // baby corn
        { ingredient_id: 266, quantity: "100g" }, // baby pak choi
        { ingredient_id: 267, quantity: "2 pieces" }, // spring onions
        { ingredient_id: 268, quantity: "2 cloves" }, // garlic
        { ingredient_id: 269, quantity: "1 tsp" }, // mild curry powder
        { ingredient_id: 270, quantity: "2 tbsp" }, // low salt soy sauce
        { ingredient_id: 271, quantity: "200g" }, // udon noodles
        { ingredient_id: 272, quantity: "1 tbsp" } // pickled sushi ginger
      ],
      32: [ // Air Fryer Pork Chops
        { ingredient_id: 273, quantity: "4 pieces" }, // pork chops
        { ingredient_id: 274, quantity: "2 tbsp" }, // sunflower oil
        { ingredient_id: 275, quantity: "1 tsp" }, // dried oregano
        { ingredient_id: 276, quantity: "1 tsp" }, // paprika
        { ingredient_id: 277, quantity: "1 tsp" }, // mustard powder
        { ingredient_id: 278, quantity: "1 tsp" }, // onion powder
        { ingredient_id: 279, quantity: "2 tbsp" } // parmesan
      ],
      33: [ // Smash Burgers
        { ingredient_id: 284, quantity: "500g" }, // steak mince
        { ingredient_id: 282, quantity: "4 pieces" }, // burger buns
        { ingredient_id: 287, quantity: "1 head" }, // iceberg lettuce
        { ingredient_id: 288, quantity: "2 pieces" }, // tomatoes
        { ingredient_id: 289, quantity: "4 pieces" }, // gherkin
        { ingredient_id: 290, quantity: "2 tbsp" }, // mayonnaise
        { ingredient_id: 291, quantity: "2 tbsp" }, // ketchup
        { ingredient_id: 292, quantity: "1 tbsp" }, // american mustard
        { ingredient_id: 293, quantity: "1 piece" } // onion
      ],
      34: [ // Speedy Lentil Coconut Curry
        { ingredient_id: 295, quantity: "1 piece" }, // red or green chilli
        { ingredient_id: 296, quantity: "1 piece" }, // carrot
        { ingredient_id: 297, quantity: "2cm piece" }, // ginger
        { ingredient_id: 298, quantity: "1 tbsp" }, // vegetable oil
        { ingredient_id: 299, quantity: "2 tbsp" }, // tikka masala curry paste
        { ingredient_id: 300, quantity: "200g" }, // green lentils
        { ingredient_id: 301, quantity: "400ml" }, // light coconut milk
        { ingredient_id: 302, quantity: "100g" }, // frozen peas
        { ingredient_id: 303, quantity: "2 tbsp" }, // coriander
        { ingredient_id: 304, quantity: "200g" }, // brown rice
        { ingredient_id: 305, quantity: "2 tbsp" } // light coconut yogurt
      ],
      35: [ // Easy Thai Prawn Curry
        { ingredient_id: 308, quantity: "2cm piece" }, // fresh root ginger
        { ingredient_id: 309, quantity: "2 tbsp" }, // thai red curry paste
        { ingredient_id: 310, quantity: "400g" }, // chopped tomatoes
        { ingredient_id: 311, quantity: "200ml" }, // coconut cream
        { ingredient_id: 312, quantity: "300g" }, // raw frozen prawns
        { ingredient_id: 314, quantity: "200g" }, // rice
        { ingredient_id: 303, quantity: "2 tbsp" } // coriander
      ],
      36: [ // Caesar Salad Wrap
        { ingredient_id: 316, quantity: "2 pieces" }, // anchovies
        { ingredient_id: 319, quantity: "1 tsp" }, // dijon mustard
        { ingredient_id: 320, quantity: "1 tbsp" }, // giardiniera pickling liquid
        { ingredient_id: 321, quantity: "2 pieces" }, // flour tortillas
        { ingredient_id: 322, quantity: "200g" }, // garlic parmesan chicken breast
        { ingredient_id: 323, quantity: "1 head" }, // romaine lettuce
        { ingredient_id: 324, quantity: "2 tbsp" }, // giardiniera
        { ingredient_id: 290, quantity: "2 tbsp" } // mayonnaise
      ],
      37: [ // Asparagus & Lemon Spaghetti with Peas
        { ingredient_id: 325, quantity: "200g" }, // wholemeal spaghetti
        { ingredient_id: 326, quantity: "150g" }, // asparagus
        { ingredient_id: 327, quantity: "2 tbsp" }, // rapeseed oil
        { ingredient_id: 328, quantity: "2 pieces" }, // leeks
        { ingredient_id: 329, quantity: "1 piece" }, // red chilli
        { ingredient_id: 268, quantity: "2 cloves" }, // garlic
        { ingredient_id: 302, quantity: "100g" }, // frozen peas
        { ingredient_id: 332, quantity: "1 piece" }, // lemon
        { ingredient_id: 340, quantity: "2 tbsp" } // olive oil
      ],
      38: [ // Italian Sub
        { ingredient_id: 333, quantity: "2 pieces" }, // ciabatta rolls
        { ingredient_id: 334, quantity: "6 slices" }, // salami slices
        { ingredient_id: 335, quantity: "100g" }, // mozzarella
        { ingredient_id: 336, quantity: "1 handful" }, // torn basil
        { ingredient_id: 337, quantity: "4 pieces" }, // sundried tomatoes
        { ingredient_id: 338, quantity: "2 tbsp" }, // balsamic glaze
        { ingredient_id: 341, quantity: "2 tbsp" } // butter
      ],
      39: [ // Cheese Omelette
        { ingredient_id: 339, quantity: "3 pieces" }, // eggs
        { ingredient_id: 340, quantity: "1 tbsp" }, // olive oil
        { ingredient_id: 341, quantity: "1 tbsp" }, // butter
        { ingredient_id: 342, quantity: "50g" } // mature cheddar
      ],
      
      // New recipes (88-137) - Using placeholder ingredient IDs with reasonable quantities
      88: [ // Veggie Yaki Udon (duplicate)
        { ingredient_id: 262, quantity: "1 tbsp" }, { ingredient_id: 263, quantity: "1 piece" },
        { ingredient_id: 264, quantity: "100g" }, { ingredient_id: 265, quantity: "100g" },
        { ingredient_id: 266, quantity: "100g" }, { ingredient_id: 267, quantity: "2 pieces" },
        { ingredient_id: 268, quantity: "2 cloves" }, { ingredient_id: 269, quantity: "1 tsp" },
        { ingredient_id: 270, quantity: "2 tbsp" }, { ingredient_id: 271, quantity: "200g" },
        { ingredient_id: 272, quantity: "1 tbsp" }
      ],
      89: [ // Air Fryer Pork Chops (duplicate)
        { ingredient_id: 273, quantity: "4 pieces" }, { ingredient_id: 274, quantity: "2 tbsp" },
        { ingredient_id: 275, quantity: "1 tsp" }, { ingredient_id: 276, quantity: "1 tsp" },
        { ingredient_id: 277, quantity: "1 tsp" }, { ingredient_id: 278, quantity: "1 tsp" },
        { ingredient_id: 279, quantity: "2 tbsp" }
      ],
      90: [ // Smash Burgers (duplicate)
        { ingredient_id: 284, quantity: "500g" }, { ingredient_id: 282, quantity: "4 pieces" },
        { ingredient_id: 287, quantity: "1 head" }, { ingredient_id: 288, quantity: "2 pieces" },
        { ingredient_id: 289, quantity: "4 pieces" }, { ingredient_id: 290, quantity: "2 tbsp" },
        { ingredient_id: 291, quantity: "2 tbsp" }, { ingredient_id: 292, quantity: "1 tbsp" },
        { ingredient_id: 293, quantity: "1 piece" }
      ],
      91: [ // Speedy Lentil Coconut Curry (duplicate)
        { ingredient_id: 295, quantity: "1 piece" }, { ingredient_id: 296, quantity: "1 piece" },
        { ingredient_id: 297, quantity: "2cm piece" }, { ingredient_id: 298, quantity: "1 tbsp" },
        { ingredient_id: 299, quantity: "2 tbsp" }, { ingredient_id: 300, quantity: "200g" },
        { ingredient_id: 301, quantity: "400ml" }, { ingredient_id: 302, quantity: "100g" },
        { ingredient_id: 303, quantity: "2 tbsp" }, { ingredient_id: 304, quantity: "200g" },
        { ingredient_id: 305, quantity: "2 tbsp" }
      ],
      92: [ // Easy Thai Prawn Curry (duplicate)
        { ingredient_id: 308, quantity: "2cm piece" }, { ingredient_id: 309, quantity: "2 tbsp" },
        { ingredient_id: 310, quantity: "400g" }, { ingredient_id: 311, quantity: "200ml" },
        { ingredient_id: 312, quantity: "300g" }, { ingredient_id: 314, quantity: "200g" },
        { ingredient_id: 303, quantity: "2 tbsp" }
      ],
      93: [ // Caesar Salad Wrap (duplicate)
        { ingredient_id: 316, quantity: "2 pieces" }, { ingredient_id: 319, quantity: "1 tsp" },
        { ingredient_id: 320, quantity: "1 tbsp" }, { ingredient_id: 321, quantity: "2 pieces" },
        { ingredient_id: 322, quantity: "200g" }, { ingredient_id: 323, quantity: "1 head" },
        { ingredient_id: 324, quantity: "2 tbsp" }, { ingredient_id: 290, quantity: "2 tbsp" }
      ],
      94: [ // Asparagus & Lemon Spaghetti (duplicate)
        { ingredient_id: 325, quantity: "200g" }, { ingredient_id: 326, quantity: "150g" },
        { ingredient_id: 327, quantity: "2 tbsp" }, { ingredient_id: 328, quantity: "2 pieces" },
        { ingredient_id: 329, quantity: "1 piece" }, { ingredient_id: 268, quantity: "2 cloves" },
        { ingredient_id: 302, quantity: "100g" }, { ingredient_id: 332, quantity: "1 piece" },
        { ingredient_id: 340, quantity: "2 tbsp" }
      ],
      95: [ // Italian Sub (duplicate)
        { ingredient_id: 333, quantity: "2 pieces" }, { ingredient_id: 334, quantity: "6 slices" },
        { ingredient_id: 335, quantity: "100g" }, { ingredient_id: 336, quantity: "1 handful" },
        { ingredient_id: 337, quantity: "4 pieces" }, { ingredient_id: 338, quantity: "2 tbsp" },
        { ingredient_id: 341, quantity: "2 tbsp" }
      ],
      96: [ // Cheese Omelette (duplicate)
        { ingredient_id: 339, quantity: "3 pieces" }, { ingredient_id: 340, quantity: "1 tbsp" },
        { ingredient_id: 341, quantity: "1 tbsp" }, { ingredient_id: 342, quantity: "50g" }
      ],
      
      // Additional new recipes (97-137) - Using existing ingredient IDs (450-469)
      // For simplicity, using the same set of existing ingredients for all new recipes
      97: [ // Falafel burgers
        { ingredient_id: 450, quantity: "1 tbsp" }, { ingredient_id: 451, quantity: "1 piece" },
        { ingredient_id: 452, quantity: "100g" }, { ingredient_id: 453, quantity: "100g" },
        { ingredient_id: 454, quantity: "100g" }, { ingredient_id: 455, quantity: "2 pieces" },
        { ingredient_id: 456, quantity: "2 cloves" }
      ],
      98: [ // Quick chicken hummus bowl
        { ingredient_id: 457, quantity: "1 tsp" }, { ingredient_id: 458, quantity: "2 tbsp" },
        { ingredient_id: 459, quantity: "200g" }, { ingredient_id: 460, quantity: "1 tbsp" },
        { ingredient_id: 461, quantity: "200g" }, { ingredient_id: 462, quantity: "2 tbsp" }
      ],
      99: [ // Cowboy pie
        { ingredient_id: 463, quantity: "1 tsp" }, { ingredient_id: 464, quantity: "1 tsp" },
        { ingredient_id: 465, quantity: "1 tsp" }, { ingredient_id: 466, quantity: "1 tsp" },
        { ingredient_id: 467, quantity: "2 tbsp" }, { ingredient_id: 468, quantity: "1 cup" }
      ],
      100: [ // Vegan mac and cheese
        { ingredient_id: 469, quantity: "100g" }, { ingredient_id: 450, quantity: "4 pieces" },
        { ingredient_id: 451, quantity: "500g" }, { ingredient_id: 452, quantity: "100g" },
        { ingredient_id: 453, quantity: "1 head" }
      ],
      101: [ // Air fryer crispy chilli beef
        { ingredient_id: 454, quantity: "2 pieces" }, { ingredient_id: 455, quantity: "4 pieces" },
        { ingredient_id: 456, quantity: "4 pieces" }, { ingredient_id: 457, quantity: "2 tbsp" },
        { ingredient_id: 458, quantity: "2 tbsp" }, { ingredient_id: 459, quantity: "1 piece" }
      ],
      102: [ // Easy egg muffins
        { ingredient_id: 460, quantity: "1 tbsp" }, { ingredient_id: 461, quantity: "1 tbsp" },
        { ingredient_id: 462, quantity: "1 tsp" }, { ingredient_id: 463, quantity: "1 tsp" },
        { ingredient_id: 464, quantity: "1 tbsp" }
      ],
      103: [ // Baked oatmeal with raspberry & coconut
        { ingredient_id: 465, quantity: "2 tbsp" }, { ingredient_id: 466, quantity: "1 tbsp" },
        { ingredient_id: 467, quantity: "2 tbsp" }, { ingredient_id: 468, quantity: "1 tbsp" },
        { ingredient_id: 469, quantity: "2 tbsp" }, { ingredient_id: 450, quantity: "1 tsp" }
      ],
      104: [ // Peanut & herb noodle salad
        { ingredient_id: 451, quantity: "1 tsp" }, { ingredient_id: 452, quantity: "2 tbsp" },
        { ingredient_id: 453, quantity: "1 tsp" }, { ingredient_id: 454, quantity: "2 tbsp" },
        { ingredient_id: 455, quantity: "1 tsp" }, { ingredient_id: 456, quantity: "2 tbsp" }
      ],
      105: [ // Tomato penne with avocado
        { ingredient_id: 457, quantity: "1 tsp" }, { ingredient_id: 458, quantity: "2 tbsp" },
        { ingredient_id: 459, quantity: "1 tsp" }, { ingredient_id: 460, quantity: "2 tbsp" },
        { ingredient_id: 461, quantity: "1 tsp" }, { ingredient_id: 462, quantity: "2 tbsp" }
      ],
      106: [ // Veggie burritos
        { ingredient_id: 463, quantity: "4 pieces" }, { ingredient_id: 464, quantity: "200g" },
        { ingredient_id: 465, quantity: "1 can" }, { ingredient_id: 466, quantity: "1 piece" },
        { ingredient_id: 467, quantity: "2 tbsp" }, { ingredient_id: 468, quantity: "1 cup" }
      ],
      107: [ // One-pot cheeseburger pasta
        { ingredient_id: 469, quantity: "2 pieces" }, { ingredient_id: 450, quantity: "2 tbsp" },
        { ingredient_id: 451, quantity: "1 tbsp" }, { ingredient_id: 452, quantity: "1 tsp" },
        { ingredient_id: 453, quantity: "1 tsp" }, { ingredient_id: 454, quantity: "2 tbsp" }
      ],
      108: [ // Speedy lentil coconut curry (duplicate)
        { ingredient_id: 295, quantity: "1 piece" }, { ingredient_id: 296, quantity: "1 piece" },
        { ingredient_id: 297, quantity: "2cm piece" }, { ingredient_id: 298, quantity: "1 tbsp" },
        { ingredient_id: 299, quantity: "2 tbsp" }, { ingredient_id: 300, quantity: "200g" },
        { ingredient_id: 301, quantity: "400ml" }, { ingredient_id: 302, quantity: "100g" },
        { ingredient_id: 303, quantity: "2 tbsp" }, { ingredient_id: 304, quantity: "200g" },
        { ingredient_id: 305, quantity: "2 tbsp" }
      ],
      109: [ // Honey chicken
        { ingredient_id: 455, quantity: "600g" }, { ingredient_id: 456, quantity: "3 tbsp" },
        { ingredient_id: 457, quantity: "2 tbsp" }, { ingredient_id: 458, quantity: "1 tsp" },
        { ingredient_id: 459, quantity: "2 pieces" }, { ingredient_id: 460, quantity: "2 tbsp" }
      ],
      110: [ // Cheese & bacon stuffed chicken
        { ingredient_id: 461, quantity: "4 pieces" }, { ingredient_id: 462, quantity: "100g" },
        { ingredient_id: 463, quantity: "8 slices" }, { ingredient_id: 464, quantity: "2 tbsp" },
        { ingredient_id: 465, quantity: "1 tsp" }
      ],
      111: [ // Protein pancakes with banana
        { ingredient_id: 466, quantity: "2 cups" }, { ingredient_id: 467, quantity: "2 pieces" },
        { ingredient_id: 468, quantity: "2 tbsp" }, { ingredient_id: 469, quantity: "1 cup" },
        { ingredient_id: 450, quantity: "2 tbsp" }, { ingredient_id: 451, quantity: "2 tbsp" }
      ],
      112: [ // Breakfast hash
        { ingredient_id: 452, quantity: "4 pieces" }, { ingredient_id: 453, quantity: "200g" },
        { ingredient_id: 454, quantity: "1 piece" }, { ingredient_id: 455, quantity: "4 pieces" },
        { ingredient_id: 456, quantity: "100g" }, { ingredient_id: 457, quantity: "2 tbsp" }
      ],
      113: [ // Air-fryer mushrooms on toast
        { ingredient_id: 458, quantity: "200g" }, { ingredient_id: 459, quantity: "4 slices" },
        { ingredient_id: 460, quantity: "2 tbsp" }, { ingredient_id: 461, quantity: "2 cloves" }
      ],
      114: [ // Chickpea curry
        { ingredient_id: 462, quantity: "2 cans" }, { ingredient_id: 463, quantity: "1 can" },
        { ingredient_id: 464, quantity: "100g" }, { ingredient_id: 465, quantity: "2 pieces" },
        { ingredient_id: 466, quantity: "2 tbsp" }, { ingredient_id: 467, quantity: "2 cloves" }
      ],
      115: [ // Next-level beef cobbler
        { ingredient_id: 468, quantity: "800g" }, { ingredient_id: 469, quantity: "2 pieces" },
        { ingredient_id: 450, quantity: "200g" }, { ingredient_id: 451, quantity: "2 tbsp" },
        { ingredient_id: 452, quantity: "1 tsp" }, { ingredient_id: 453, quantity: "2 tbsp" }
      ],
      116: [ // Biscoff cake
        { ingredient_id: 454, quantity: "200g" }, { ingredient_id: 455, quantity: "150g" },
        { ingredient_id: 456, quantity: "3 pieces" }, { ingredient_id: 457, quantity: "200g" },
        { ingredient_id: 458, quantity: "2 tbsp" }, { ingredient_id: 459, quantity: "1 tsp" }
      ],
      117: [ // Gluten-free brownies
        { ingredient_id: 460, quantity: "200g" }, { ingredient_id: 461, quantity: "150g" },
        { ingredient_id: 462, quantity: "3 pieces" }, { ingredient_id: 463, quantity: "200g" },
        { ingredient_id: 464, quantity: "2 tbsp" }
      ],
      118: [ // Classic chicken ramen
        { ingredient_id: 465, quantity: "400g" }, { ingredient_id: 466, quantity: "2 pieces" },
        { ingredient_id: 467, quantity: "1 pack" }, { ingredient_id: 468, quantity: "2 pieces" },
        { ingredient_id: 469, quantity: "1 cup" }, { ingredient_id: 450, quantity: "2 cloves" }
      ],
      119: [ // Ultimate chorizo ciabatta
        { ingredient_id: 451, quantity: "2 pieces" }, { ingredient_id: 452, quantity: "200g" },
        { ingredient_id: 453, quantity: "2 tbsp" }, { ingredient_id: 454, quantity: "2 pieces" },
        { ingredient_id: 455, quantity: "1 handful" }, { ingredient_id: 456, quantity: "2 tbsp" }
      ],
      120: [ // Baklava
        { ingredient_id: 457, quantity: "1 pack" }, { ingredient_id: 458, quantity: "200g" },
        { ingredient_id: 459, quantity: "100g" }, { ingredient_id: 460, quantity: "100g" },
        { ingredient_id: 461, quantity: "200g" }, { ingredient_id: 462, quantity: "1 tsp" },
        { ingredient_id: 463, quantity: "1 tsp" }
      ],
      121: [ // Salmon risotto
        { ingredient_id: 464, quantity: "400g" }, { ingredient_id: 465, quantity: "300g" },
        { ingredient_id: 466, quantity: "2 pieces" }, { ingredient_id: 467, quantity: "1 cup" },
        { ingredient_id: 468, quantity: "2 tbsp" }, { ingredient_id: 469, quantity: "2 cloves" }
      ],
      122: [ // Creamy garlic pasta
        { ingredient_id: 450, quantity: "300g" }, { ingredient_id: 451, quantity: "200ml" },
        { ingredient_id: 452, quantity: "100g" }, { ingredient_id: 453, quantity: "4 cloves" },
        { ingredient_id: 454, quantity: "2 tbsp" }
      ],
      123: [ // Keto pizza
        { ingredient_id: 455, quantity: "1 head" }, { ingredient_id: 456, quantity: "100g" },
        { ingredient_id: 457, quantity: "2 pieces" }, { ingredient_id: 458, quantity: "1 handful" },
        { ingredient_id: 459, quantity: "10 pieces" }, { ingredient_id: 460, quantity: "2 tbsp" }
      ],
      124: [ // Air fryer muffins
        { ingredient_id: 461, quantity: "200g" }, { ingredient_id: 462, quantity: "3 pieces" },
        { ingredient_id: 463, quantity: "100ml" }, { ingredient_id: 464, quantity: "2 tbsp" },
        { ingredient_id: 465, quantity: "1 cup" }
      ],
      125: [ // Spicy black bean tacos
        { ingredient_id: 466, quantity: "2 cans" }, { ingredient_id: 467, quantity: "8 pieces" },
        { ingredient_id: 468, quantity: "2 pieces" }, { ingredient_id: 469, quantity: "1 tsp" },
        { ingredient_id: 450, quantity: "2 pieces" }, { ingredient_id: 451, quantity: "1 cup" }
      ],
      126: [ // Baked vegan cheesecake with raspberries & clementine
        { ingredient_id: 452, quantity: "200g" }, { ingredient_id: 453, quantity: "200g" },
        { ingredient_id: 454, quantity: "100g" }, { ingredient_id: 455, quantity: "3 pieces" },
        { ingredient_id: 456, quantity: "2 tbsp" }, { ingredient_id: 457, quantity: "1 piece" },
        { ingredient_id: 458, quantity: "2 tbsp" }
      ],
      127: [ // Turkey casserole
        { ingredient_id: 459, quantity: "600g" }, { ingredient_id: 460, quantity: "3 pieces" },
        { ingredient_id: 461, quantity: "2 pieces" }, { ingredient_id: 462, quantity: "1 piece" },
        { ingredient_id: 463, quantity: "2 tbsp" }, { ingredient_id: 464, quantity: "1 tsp" }
      ],
      128: [ // California roll
        { ingredient_id: 465, quantity: "300g" }, { ingredient_id: 466, quantity: "1 piece" },
        { ingredient_id: 467, quantity: "1 piece" }, { ingredient_id: 468, quantity: "1 sheet" },
        { ingredient_id: 469, quantity: "2 tbsp" }, { ingredient_id: 450, quantity: "1 tsp" }
      ],
      129: [ // Boerie roll
        { ingredient_id: 451, quantity: "4 pieces" }, { ingredient_id: 452, quantity: "4 pieces" },
        { ingredient_id: 453, quantity: "1 can" }, { ingredient_id: 454, quantity: "2 pieces" },
        { ingredient_id: 455, quantity: "2 tbsp" }
      ],
      130: [ // Overnight oats
        { ingredient_id: 456, quantity: "1 cup" }, { ingredient_id: 457, quantity: "1 cup" },
        { ingredient_id: 458, quantity: "1 cup" }, { ingredient_id: 459, quantity: "2 tbsp" },
        { ingredient_id: 460, quantity: "1 tsp" }, { ingredient_id: 461, quantity: "1 cup" }
      ],
      131: [ // Egg-in-the-hole toastie
        { ingredient_id: 462, quantity: "2 pieces" }, { ingredient_id: 463, quantity: "100g" },
        { ingredient_id: 464, quantity: "2 pieces" }, { ingredient_id: 465, quantity: "2 tbsp" },
        { ingredient_id: 466, quantity: "1 tsp" }
      ],
      132: [ // Campfire stew
        { ingredient_id: 467, quantity: "800g" }, { ingredient_id: 468, quantity: "2 cans" },
        { ingredient_id: 469, quantity: "2 pieces" }, { ingredient_id: 450, quantity: "2 tbsp" },
        { ingredient_id: 451, quantity: "1 tsp" }, { ingredient_id: 452, quantity: "2 cloves" }
      ],
      133: [ // Butternut bread
        { ingredient_id: 453, quantity: "1 piece" }, { ingredient_id: 454, quantity: "300g" },
        { ingredient_id: 455, quantity: "3 pieces" }, { ingredient_id: 456, quantity: "100ml" },
        { ingredient_id: 457, quantity: "2 tbsp" }, { ingredient_id: 458, quantity: "1 tsp" }
      ],
      134: [ // Spiced carrot & lentil soup
        { ingredient_id: 459, quantity: "3 pieces" }, { ingredient_id: 460, quantity: "200g" },
        { ingredient_id: 461, quantity: "2 pieces" }, { ingredient_id: 462, quantity: "2 tbsp" },
        { ingredient_id: 463, quantity: "1 tsp" }, { ingredient_id: 464, quantity: "1 tsp" }
      ],
      135: [ // Super-quick fish curry
        { ingredient_id: 465, quantity: "500g" }, { ingredient_id: 466, quantity: "2 pieces" },
        { ingredient_id: 467, quantity: "2 tbsp" }, { ingredient_id: 468, quantity: "1 tsp" },
        { ingredient_id: 469, quantity: "1 tsp" }, { ingredient_id: 450, quantity: "2 cloves" }
      ],
      136: [ // Beetroot & red onion tarte tatin
        { ingredient_id: 451, quantity: "4 pieces" }, { ingredient_id: 452, quantity: "2 pieces" },
        { ingredient_id: 453, quantity: "1 sheet" }, { ingredient_id: 454, quantity: "2 tbsp" },
        { ingredient_id: 455, quantity: "1 piece" }, { ingredient_id: 456, quantity: "2 tbsp" }
      ],
      137: [ // Brie, apple & onion tart
        { ingredient_id: 457, quantity: "200g" }, { ingredient_id: 458, quantity: "2 pieces" },
        { ingredient_id: 459, quantity: "2 pieces" }, { ingredient_id: 460, quantity: "1 sheet" },
        { ingredient_id: 461, quantity: "2 tbsp" }
      ]
    };

    // Get all ingredients first
    const { data: allIngredientsData, error: ingredientsError } = await supabase
      .from('ingredients')
      .select('*');

    if (ingredientsError) throw ingredientsError;

    // Create ingredient lookup map
    const ingredientMap = {};
    allIngredientsData.forEach(ingredient => {
      ingredientMap[ingredient.ingredient_id] = ingredient;
    });

    // Build shopping list based on selected recipes
    let allRecipeIngredients = [];
    for (const recipeId of recipeIds) {
      if (recipeIngredientMap[recipeId]) {
        allRecipeIngredients = allRecipeIngredients.concat(
          recipeIngredientMap[recipeId].map(item => ({
            ...item,
            recipe_id: recipeId
          }))
        );
      }
    }

    // Realistic store prices (what you'd actually pay in a South African store)
    const realisticPrices = {
      // Original ingredients (262-342)
      262: 35.00, 263: 8.00, 264: 25.00, 265: 20.00, 266: 18.00, 267: 5.00, 268: 12.00,
      269: 15.00, 270: 18.00, 271: 28.00, 272: 22.00, 273: 65.00, 274: 15.00, 275: 12.00,
      276: 12.00, 277: 8.00, 278: 8.00, 279: 25.00, 284: 45.00, 282: 12.00, 287: 8.00,
      288: 15.00, 289: 18.00, 290: 25.00, 291: 12.00, 292: 8.00, 293: 3.00, 295: 5.00,
      296: 4.00, 297: 8.00, 298: 15.00, 299: 18.00, 300: 12.00, 301: 22.00, 302: 8.00,
      303: 5.00, 304: 15.00, 305: 18.00, 308: 8.00, 309: 18.00, 310: 12.00, 311: 25.00,
      312: 55.00, 314: 15.00, 316: 15.00, 319: 12.00, 320: 18.00, 321: 15.00, 322: 45.00,
      323: 8.00, 324: 18.00, 325: 18.00, 326: 35.00, 327: 15.00, 328: 12.00, 329: 5.00,
      332: 3.00, 340: 15.00, 333: 18.00, 334: 25.00, 335: 22.00, 336: 8.00, 337: 28.00,
      338: 22.00, 341: 12.00, 339: 15.00, 342: 18.00,
      
      // New ingredients (500-731) - Realistic South African store prices
      500: 12.00, 501: 8.00, 502: 15.00, 503: 6.00, 504: 10.00, 505: 18.00, 506: 5.00, // Falafel burgers
      507: 35.00, 508: 20.00, 509: 25.00, 510: 12.00, 511: 15.00, 512: 8.00, // Chicken hummus bowl
      513: 25.00, 514: 18.00, 515: 12.00, 516: 15.00, 517: 8.00, 518: 22.00, // Cowboy pie
      519: 18.00, 520: 12.00, 521: 25.00, 522: 15.00, 523: 8.00, // Vegan mac and cheese
      524: 45.00, 525: 15.00, 526: 12.00, 527: 8.00, 528: 6.00, 529: 18.00, // Air fryer crispy chilli beef
      530: 15.00, 531: 25.00, 532: 8.00, 533: 12.00, 534: 6.00, // Easy egg muffins
      535: 18.00, 536: 15.00, 537: 22.00, 538: 8.00, 539: 12.00, 540: 6.00, // Baked oatmeal
      541: 25.00, 542: 18.00, 543: 12.00, 544: 8.00, 545: 6.00, 546: 15.00, // Peanut noodle salad
      547: 18.00, 548: 12.00, 549: 20.00, 550: 15.00, 551: 8.00, 552: 6.00, // Tomato penne
      553: 15.00, 554: 12.00, 555: 18.00, 556: 8.00, 557: 6.00, 558: 10.00, // Veggie burritos
      559: 25.00, 560: 18.00, 561: 12.00, 562: 15.00, 563: 8.00, 564: 6.00, // Cheeseburger pasta
      565: 35.00, 566: 20.00, 567: 12.00, 568: 8.00, 569: 6.00, 570: 15.00, // Honey chicken
      571: 40.00, 572: 25.00, 573: 30.00, 574: 15.00, 575: 8.00, // Cheese & bacon chicken
      576: 18.00, 577: 25.00, 578: 12.00, 579: 15.00, 580: 8.00, 581: 6.00, // Protein pancakes
      582: 15.00, 583: 25.00, 584: 12.00, 585: 18.00, 586: 8.00, 587: 6.00, // Breakfast hash
      588: 20.00, 589: 15.00, 590: 12.00, 591: 8.00, // Air-fryer mushrooms
      592: 18.00, 593: 22.00, 594: 15.00, 595: 12.00, 596: 8.00, 597: 6.00, // Chickpea curry
      598: 45.00, 599: 25.00, 600: 18.00, 601: 15.00, 602: 12.00, 603: 8.00, // Beef cobbler
      604: 35.00, 605: 28.00, 606: 22.00, 607: 18.00, 608: 15.00, 609: 12.00, // Biscoff cake
      610: 25.00, 611: 20.00, 612: 18.00, 613: 15.00, 614: 12.00, // Gluten-free brownies
      615: 35.00, 616: 18.00, 617: 25.00, 618: 15.00, 619: 12.00, 620: 8.00, // Chicken ramen
      621: 28.00, 622: 35.00, 623: 20.00, 624: 15.00, 625: 12.00, 626: 8.00, // Chorizo ciabatta
      627: 45.00, 628: 35.00, 629: 28.00, 630: 22.00, 631: 18.00, 632: 15.00, 633: 12.00, // Baklava
      634: 55.00, 635: 25.00, 636: 15.00, 637: 12.00, 638: 8.00, 639: 6.00, // Salmon risotto
      640: 18.00, 641: 25.00, 642: 15.00, 643: 12.00, 644: 8.00, // Creamy garlic pasta
      645: 35.00, 646: 28.00, 647: 22.00, 648: 18.00, 649: 15.00, 650: 12.00, // Keto pizza
      651: 20.00, 652: 18.00, 653: 15.00, 654: 12.00, 655: 8.00, // Air fryer muffins
      656: 15.00, 657: 18.00, 658: 12.00, 659: 8.00, 660: 6.00, 661: 10.00, // Spicy black bean tacos
      662: 45.00, 663: 35.00, 664: 28.00, 665: 22.00, 666: 18.00, 667: 15.00, 668: 12.00, // Vegan cheesecake
      669: 40.00, 670: 18.00, 671: 15.00, 672: 12.00, 673: 8.00, 674: 6.00, // Turkey casserole
      675: 45.00, 676: 25.00, 677: 20.00, 678: 15.00, 679: 12.00, 680: 8.00, // California roll
      681: 35.00, 682: 18.00, 683: 15.00, 684: 12.00, 685: 8.00, // Boerie roll
      686: 18.00, 687: 15.00, 688: 12.00, 689: 8.00, 690: 6.00, 691: 10.00, // Overnight oats
      692: 15.00, 693: 25.00, 694: 12.00, 695: 8.00, 696: 6.00, // Egg-in-the-hole toastie
      697: 35.00, 698: 25.00, 699: 18.00, 700: 15.00, 701: 12.00, 702: 8.00, // Campfire stew
      703: 20.00, 704: 18.00, 705: 15.00, 706: 12.00, 707: 8.00, 708: 6.00, // Butternut bread
      709: 15.00, 710: 18.00, 711: 12.00, 712: 8.00, 713: 6.00, 714: 10.00, // Carrot & lentil soup
      715: 35.00, 716: 22.00, 717: 18.00, 718: 15.00, 719: 12.00, 720: 8.00, // Fish curry
      721: 25.00, 722: 18.00, 723: 15.00, 724: 12.00, 725: 8.00, 726: 6.00, // Beetroot tarte tatin
      727: 45.00, 728: 20.00, 729: 15.00, 730: 12.00, 731: 8.00 // Brie, apple & onion tart
    };

    // Create shopping list items with realistic pricing
    const shoppingList = allRecipeIngredients.map(item => {
      const ingredient = ingredientMap[item.ingredient_id];
      const realisticPrice = realisticPrices[item.ingredient_id] || ingredient.estimated_price;
      
      return {
        id: ingredient.ingredient_id,
        name: ingredient.name,
        category: ingredient.category,
        estimated_price: realisticPrice,
        allergen: ingredient.allergen,
        quantity: item.quantity,
        recipe_id: item.recipe_id
      };
    });

    // Calculate total estimated cost
    const estimatedCost = shoppingList.reduce((sum, item) => {
      return sum + (item.estimated_price || 0);
    }, 0);

    res.json({
      shoppingList: shoppingList,
      totalItems: shoppingList.length,
      estimatedCost: estimatedCost
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add new shopping list item
app.post('/api/items', async (req, res) => {
  try {
    const { name, quantity, category, ingredient_id } = req.body;
    
    const { data, error } = await supabase
      .from('shoppinglists')
      .insert([
        { 
          name, 
          quantity: quantity || 1, 
          category: category || 'general',
          ingredient_id: ingredient_id || null,
          status: 'pending'
        }
      ])
      .select();

    if (error) throw error;
    res.status(201).json(data[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update item (mark as completed or update details)
app.put('/api/items/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    const { data, error } = await supabase
      .from('shoppinglists')
      .update(updates)
      .eq('id', id)
      .select();

    if (error) throw error;
    if (data.length === 0) {
      return res.status(404).json({ error: 'Item not found' });
    }
    res.json(data[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete item
app.delete('/api/items/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const { error } = await supabase
      .from('shoppinglists')
      .delete()
      .eq('id', id);

    if (error) throw error;
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Clear all items
app.delete('/api/items', async (req, res) => {
  try {
    const { error } = await supabase
      .from('shoppinglists')
      .delete()
      .neq('id', 0); // Delete all items

    if (error) throw error;
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log(`Supabase URL: ${process.env.SUPABASE_URL}`);
});
