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
      31: [262, 263, 264, 265, 266, 267, 268, 269, 270, 271, 272], // Veggie Yaki Udon
      32: [273, 274, 275, 276, 277, 278, 279], // Air Fryer Pork Chops
      33: [284, 282, 287, 288, 289, 290, 291, 292, 293], // Smash Burgers
      34: [295, 296, 297, 298, 299, 300, 301, 302, 303, 304, 305], // Speedy Lentil Coconut Curry
      35: [308, 309, 310, 311, 312, 314, 303], // Easy Thai Prawn Curry
      36: [316, 319, 320, 321, 322, 323, 324, 290], // Caesar Salad Wrap
      37: [325, 326, 327, 328, 329, 268, 302, 332, 340], // Asparagus & Lemon Spaghetti
      38: [333, 334, 335, 336, 337, 338, 341], // Italian Sub
      39: [339, 340, 341, 342] // Cheese Omelette
    };

    const realisticPrices = {
      262: 35.00, 263: 8.00, 264: 25.00, 265: 20.00, 266: 18.00, 267: 5.00, 268: 12.00,
      269: 15.00, 270: 18.00, 271: 28.00, 272: 22.00, 273: 65.00, 274: 15.00, 275: 12.00,
      276: 12.00, 277: 8.00, 278: 8.00, 279: 25.00, 284: 45.00, 282: 12.00, 287: 8.00,
      288: 15.00, 289: 18.00, 290: 25.00, 291: 12.00, 292: 8.00, 293: 3.00, 295: 5.00,
      296: 4.00, 297: 8.00, 298: 15.00, 299: 18.00, 300: 12.00, 301: 22.00, 302: 8.00,
      303: 5.00, 304: 15.00, 305: 18.00, 308: 8.00, 309: 18.00, 310: 12.00, 311: 25.00,
      312: 55.00, 314: 15.00, 316: 15.00, 319: 12.00, 320: 18.00, 321: 15.00, 322: 45.00,
      323: 8.00, 324: 18.00, 325: 18.00, 326: 35.00, 327: 15.00, 328: 12.00, 329: 5.00,
      332: 3.00, 340: 15.00, 333: 18.00, 334: 25.00, 335: 22.00, 336: 8.00, 337: 28.00,
      338: 22.00, 341: 12.00, 339: 15.00, 342: 18.00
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
      // Veggie Yaki Udon ingredients
      262: 35.00, // sesame oil - R35 for a bottle
      263: 8.00,  // red onion - R8 for one
      264: 25.00, // mangetout - R25 for a pack
      265: 20.00, // baby corn - R20 for a tin
      266: 18.00, // baby pak choi - R18 for a bunch
      267: 5.00,  // spring onions - R5 for a bunch
      268: 12.00, // garlic - R12 for a head
      269: 15.00, // mild curry powder - R15 for a jar
      270: 18.00, // low salt soy sauce - R18 for a bottle
      271: 28.00, // udon noodles - R28 for a pack
      272: 22.00, // pickled sushi ginger - R22 for a jar
      
      // Air Fryer Pork Chops ingredients
      273: 65.00, // pork chops - R65 for 4 pieces
      274: 15.00, // sunflower oil - R15 for a bottle
      275: 12.00, // dried oregano - R12 for a jar
      276: 12.00, // paprika - R12 for a jar
      277: 8.00,  // mustard powder - R8 for a jar
      278: 8.00,  // onion powder - R8 for a jar
      279: 25.00, // parmesan - R25 for a block
      
      // Smash Burgers ingredients
      284: 45.00, // steak mince (500g) - R45 for a decent pack
      282: 12.00, // burger buns (4 pieces) - R12 for a pack
      287: 8.00,  // iceberg lettuce (1 head) - R8
      288: 15.00, // tomatoes (2 pieces) - R15 for 2 decent tomatoes
      289: 18.00, // gherkin (4 pieces) - R18 for a jar
      290: 25.00, // mayonnaise (2 tbsp) - R25 for a bottle
      291: 12.00, // ketchup (2 tbsp) - R12 for a bottle
      292: 8.00,  // american mustard (1 tbsp) - R8 for a bottle
      293: 3.00,  // onion (1 piece) - R3 for one onion
      
      // Speedy Lentil Coconut Curry ingredients
      295: 5.00,  // red or green chilli - R5 for one
      296: 4.00,  // carrot - R4 for one
      297: 8.00,  // ginger - R8 for a piece
      298: 15.00, // vegetable oil - R15 for a bottle
      299: 18.00, // tikka masala curry paste - R18 for a jar
      300: 12.00, // green lentils - R12 for a pack
      301: 22.00, // light coconut milk - R22 for a tin
      302: 8.00,  // frozen peas - R8 for a bag
      303: 5.00,  // coriander - R5 for a bunch
      304: 15.00, // brown rice - R15 for a pack
      305: 18.00, // light coconut yogurt - R18 for a tub
      
      // Easy Thai Prawn Curry ingredients
      308: 8.00,  // fresh root ginger - R8 for a piece
      309: 18.00, // thai red curry paste - R18 for a jar
      310: 12.00, // chopped tomatoes - R12 for a tin
      311: 25.00, // coconut cream - R25 for a tin
      312: 55.00, // raw frozen prawns - R55 for a pack
      314: 15.00, // rice - R15 for a pack
      
      // Caesar Salad Wrap ingredients
      316: 15.00, // anchovies - R15 for a tin
      319: 12.00, // dijon mustard - R12 for a jar
      320: 18.00, // giardiniera pickling liquid - R18 for a jar
      321: 15.00, // flour tortillas - R15 for a pack
      322: 45.00, // garlic parmesan chicken breast - R45 for pieces
      323: 8.00,  // romaine lettuce - R8 for a head
      324: 18.00, // giardiniera - R18 for a jar
      
      // Asparagus & Lemon Spaghetti ingredients
      325: 18.00, // wholemeal spaghetti - R18 for a pack
      326: 35.00, // asparagus - R35 for a bunch
      327: 15.00, // rapeseed oil - R15 for a bottle
      328: 12.00, // leeks - R12 for a bunch
      329: 5.00,  // red chilli - R5 for one
      332: 3.00,  // lemon - R3 for one
      340: 15.00, // olive oil - R15 for a bottle
      
      // Italian Sub ingredients
      333: 18.00, // ciabatta rolls - R18 for 2
      334: 25.00, // salami slices - R25 for a pack
      335: 22.00, // mozzarella - R22 for a ball
      336: 8.00,  // torn basil - R8 for a bunch
      337: 28.00, // sundried tomatoes - R28 for a jar
      338: 22.00, // balsamic glaze - R22 for a bottle
      341: 12.00, // butter - R12 for a block
      
      // Cheese Omelette ingredients
      339: 15.00, // eggs - R15 for a dozen
      342: 18.00  // mature cheddar - R18 for a block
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
