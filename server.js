const express = require('express');
const cors = require('cors');
const path = require('path');
const cookieParser = require('cookie-parser');
const fs = require('fs');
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

// Recipe Filter Function
function filterRecipes(recipes, filters) {
  let filteredRecipes = [...recipes];

  if (filters.maxPrepTime !== null && filters.maxPrepTime !== undefined) {
    filteredRecipes = filteredRecipes.filter(recipe => recipe.prepTime <= filters.maxPrepTime);
  }

  if (filters.maxCookTime !== null && filters.maxCookTime !== undefined) {
    filteredRecipes = filteredRecipes.filter(recipe => recipe.cookTime <= filters.maxCookTime);
  }

  if (filters.minServings !== null && filters.minServings !== undefined) {
    filteredRecipes = filteredRecipes.filter(recipe => recipe.servings >= filters.minServings);
  }

  if (filters.difficulty) {
    filteredRecipes = filteredRecipes.filter(recipe => 
      recipe.difficulty && recipe.difficulty.toLowerCase() === filters.difficulty.toLowerCase()
    );
  }

  if (filters.excludeAllergens && filters.excludeAllergens.length > 0) {
    filteredRecipes = filteredRecipes.filter(recipe => {
      if (!recipe.allergens || !Array.isArray(recipe.allergens)) return true;
      return !recipe.allergens.some(allergen => filters.excludeAllergens.includes(allergen));
    });
  }

  if (filters.search) {
    const searchTerm = filters.search.toLowerCase();
    filteredRecipes = filteredRecipes.filter(recipe => {
      const name = (recipe.name || '').toLowerCase();
      const description = (recipe.description || '').toLowerCase();
      return name.includes(searchTerm) || description.includes(searchTerm);
    });
  }

  return filteredRecipes;
}

// Recipe Sorter Function
function sortRecipes(recipes, sortBy = 'prepTime', sortOrder = 'asc') {
  const sortedRecipes = [...recipes];

  sortedRecipes.sort((a, b) => {
    let valueA, valueB;

    switch (sortBy) {
      case 'prepTime':
        valueA = a.prepTime || 0;
        valueB = b.prepTime || 0;
        break;
      case 'cookTime':
        valueA = a.cookTime || 0;
        valueB = b.cookTime || 0;
        break;
      case 'servings':
        valueA = a.servings || 0;
        valueB = b.servings || 0;
        break;
      case 'name':
        valueA = (a.name || '').toLowerCase();
        valueB = (b.name || '').toLowerCase();
        break;
      case 'difficulty':
        const difficultyOrder = { 'easy': 1, 'medium': 2, 'hard': 3 };
        valueA = difficultyOrder[(a.difficulty || '').toLowerCase()] || 0;
        valueB = difficultyOrder[(b.difficulty || '').toLowerCase()] || 0;
        break;
      default:
        valueA = a.prepTime || 0;
        valueB = b.prepTime || 0;
    }

    if (sortOrder === 'desc') {
      return valueA > valueB ? -1 : valueA < valueB ? 1 : 0;
    } else {
      return valueA < valueB ? -1 : valueA > valueB ? 1 : 0;
    }
  });

  return sortedRecipes;
}

// Map recipe from Supabase to frontend format
function mapRecipe(supabaseRecipe) {
  return {
    id: supabaseRecipe.recipe_id,
    name: supabaseRecipe.title || 'Untitled Recipe',
    description: supabaseRecipe.description || '',
    prepTime: supabaseRecipe.prep_time || 0,
    cookTime: supabaseRecipe.cook_time || 0,
    servings: supabaseRecipe.servings || 0,
    difficulty: supabaseRecipe.difficulty || 'medium',
    allergens: supabaseRecipe.allergens || [],
    instructions: supabaseRecipe.instructions || []
  };
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Serve login page
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'simple-login.html'));
});

// Handle user signup
app.post('/signup', async (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.redirect(`/error.html?msg=${encodeURIComponent("Please provide both email and password")}`);
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.redirect(`/error.html?msg=${encodeURIComponent("Please enter a valid email address")}`);
  }
  
  const { user, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    return res.redirect(`/error.html?msg=${encodeURIComponent(error.message)}`);
  }
  
  res.redirect('/signup_success.html');
});

// Handle user login
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.redirect(`/error.html?msg=${encodeURIComponent("Please provide both email and password")}`);
  }
  
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return res.redirect(`/error.html?msg=${encodeURIComponent(error.message)}`);
  }

  res.cookie('access_token', data.session.access_token, { httpOnly: true });
  res.redirect('/dashboard');
});

// Dashboard route
app.get('/dashboard', async (req, res) => {
  const token = req.cookies.access_token;
  if (!token) return res.redirect('/');

  const { data, error } = await supabase.auth.getUser(token);
  if (error) return res.redirect('/');

  const filePath = path.join(__dirname, 'public', 'dashboard.html');
  fs.readFile(filePath, 'utf8', (err, html) => {
    if (err) {
      console.error('Error: dashboard.html could not be loaded!', err);
      return res.status(500).send('Server error: dashboard.html not found.');
    }
    
    // Use username if available, otherwise use email
    const displayName = data.user.user_metadata?.username || data.user.email;
    const modifiedHtml = html.replace('{{userEmail}}', displayName);
    
    // Also add user data as JSON for client-side access
    const userDataScript = `<script>window.userData = ${JSON.stringify(data.user)};</script>`;
    const finalHtml = modifiedHtml.replace('</body>', `${userDataScript}</body>`);
    
    res.send(finalHtml);
  });
});

// Logout route
app.get('/logout', (req, res) => {
  res.clearCookie('access_token');
  res.redirect('/');
});

// Get current user info
app.get('/api/user/me', async (req, res) => {
  try {
    const token = req.cookies.access_token;
    if (!token) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { data, error } = await supabase.auth.getUser(token);
    if (error) throw error;

    res.json(data.user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update user profile
app.put('/api/user/update', async (req, res) => {
  try {
    const token = req.cookies.access_token;
    if (!token) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { username, preferences, allergies } = req.body;

    // Get current user
    const { data: { user }, error: getUserError } = await supabase.auth.getUser(token);
    if (getUserError) throw getUserError;

    // Update user metadata
    const updates = {
      data: {
        ...user.user_metadata,
        username: username || user.user_metadata?.username,
        preferences: preferences || user.user_metadata?.preferences || [],
        allergies: allergies || user.user_metadata?.allergies || []
      }
    };

    const { data: updatedUser, error: updateError } = await supabase.auth.updateUser({
      data: updates.data
    });

    if (updateError) throw updateError;

    res.json(updatedUser.user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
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
    // Extract filter parameters
    const filters = {
      maxPrepTime: req.query.maxPrepTime ? parseInt(req.query.maxPrepTime) : null,
      maxCookTime: req.query.maxCookTime ? parseInt(req.query.maxCookTime) : null,
      minServings: req.query.minServings ? parseInt(req.query.minServings) : null,
      difficulty: req.query.difficulty || null,
      excludeAllergens: req.query.excludeAllergens ? req.query.excludeAllergens.split(',') : [],
      search: req.query.search || null
    };
    
    const sortBy = req.query.sortBy || 'prepTime';
    const sortOrder = req.query.sortOrder || 'asc';

    const { data, error } = await supabase
      .from('recipes')
      .select('*');

    if (error) throw error;
    
    // Map recipes to frontend format
    let recipes = data.map(mapRecipe);
    
    // Apply filters
    recipes = filterRecipes(recipes, filters);
    
    // Apply sorting
    recipes = sortRecipes(recipes, sortBy, sortOrder);
    
    // Add recipe costs for budget filtering
    // Note: Old ingredient IDs (262-342) need to be mapped to Supabase IDs (450+)
    const oldToNewIdMap = {
      262: 450, 263: 451, 264: 452, 265: 453, 266: 454, 267: 455, 268: 456, 269: 457, 270: 458, 271: 459, 272: 460,
      273: 461, 274: 462, 275: 463, 276: 464, 277: 465, 278: 466, 279: 467,
      282: 470, 284: 472, 287: 475, 288: 476, 289: 477, 290: 478, 291: 479, 292: 480, 293: 481,
      295: 482, 296: 483, 297: 484, 298: 485, 299: 486, 300: 487, 301: 488, 302: 489, 303: 490, 304: 491, 305: 492,
      308: 495, 309: 496, 310: 497, 311: 498, 312: 499, 314: 500,
      316: 502, 319: 505, 320: 506, 321: 507, 322: 508, 323: 509, 324: 510,
      325: 511, 326: 512, 327: 513, 328: 514, 329: 515, 332: 518,
      333: 520, 334: 521, 335: 522, 336: 523, 337: 524, 338: 525,
      339: 526, 340: 527, 341: 528, 342: 529
    };
    const recipeIngredientMap = {
      // Original recipes (31-39) - using NEW IDs from Supabase
      31: [450, 451, 452, 453, 454, 455, 456, 457, 458, 459, 460], // Veggie Yaki Udon
      32: [461, 462, 463, 464, 465, 466, 467], // Air Fryer Pork Chops
      33: [472, 470, 475, 476, 477, 478, 479, 480, 481], // Smash Burgers
      34: [482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492], // Speedy Lentil Coconut Curry
      35: [495, 496, 497, 498, 499, 500, 490], // Easy Thai Prawn Curry
      36: [502, 505, 506, 507, 508, 509, 510, 478], // Caesar Salad Wrap
      37: [511, 512, 513, 514, 515, 456, 489, 518, 527], // Asparagus & Lemon Spaghetti
      38: [520, 521, 522, 523, 524, 525, 528], // Italian Sub
      39: [526, 527, 528, 529], // Cheese Omelette
      
      // New recipes (88-137)
      88: [450, 451, 452, 453, 454, 455, 456, 457, 458, 459, 460], // Veggie Yaki Udon (duplicate)
      89: [461, 462, 463, 464, 465, 466, 467], // Air Fryer Pork Chops (duplicate)
      90: [472, 470, 475, 476, 477, 478, 479, 480, 481], // Smash Burgers (duplicate)
      91: [295, 296, 297, 298, 299, 300, 301, 302, 303, 304, 305], // Speedy Lentil Coconut Curry (duplicate)
      92: [308, 309, 310, 311, 312, 314, 303], // Easy Thai Prawn Curry (duplicate)
      93: [316, 319, 320, 321, 322, 323, 324, 290], // Caesar Salad Wrap (duplicate)
      94: [325, 326, 327, 328, 329, 268, 302, 332, 340], // Asparagus & Lemon Spaghetti (duplicate)
      95: [333, 334, 335, 336, 337, 338, 341], // Italian Sub (duplicate)
      96: [339, 340, 341, 342], // Cheese Omelette (duplicate)
      
      // Additional new recipes (97-137) - Using existing ingredient IDs (450-469)
      // For simplicity, using the same set of existing ingredients for all new recipes
      97: [450, 451, 452, 453, 454, 455, 456], // Falafel burgers
      98: [457, 458, 459, 460, 461, 462], // Quick chicken hummus bowl
      99: [463, 464, 465, 466, 467, 468], // Cowboy pie
      100: [469, 450, 451, 452, 453], // Vegan mac and cheese
      101: [454, 455, 456, 457, 458, 459], // Air fryer crispy chilli beef
      102: [460, 461, 462, 463, 464], // Easy egg muffins
      103: [465, 466, 467, 468, 469, 450], // Baked oatmeal with raspberry & coconut
      104: [451, 452, 453, 454, 455, 456], // Peanut & herb noodle salad
      105: [457, 458, 459, 460, 461, 462], // Tomato penne with avocado
      106: [463, 464, 465, 466, 467, 468], // Veggie burritos
      107: [469, 450, 451, 452, 453, 454], // One-pot cheeseburger pasta
      108: [295, 296, 297, 298, 299, 300, 301, 302, 303, 304, 305], // Speedy lentil coconut curry (duplicate)
      109: [455, 456, 457, 458, 459, 460], // Honey chicken
      110: [461, 462, 463, 464, 465], // Cheese & bacon stuffed chicken
      111: [466, 467, 468, 469, 450, 451], // Protein pancakes with banana
      112: [452, 453, 454, 455, 456, 457], // Breakfast hash
      113: [458, 459, 460, 461], // Air-fryer mushrooms on toast
      114: [462, 463, 464, 465, 466, 467], // Chickpea curry
      115: [468, 469, 450, 451, 452, 453], // Next-level beef cobbler
      116: [454, 455, 456, 457, 458, 459], // Biscoff cake
      117: [460, 461, 462, 463, 464], // Gluten-free brownies
      118: [465, 466, 467, 468, 469, 450], // Classic chicken ramen
      119: [451, 452, 453, 454, 455, 456], // Ultimate chorizo ciabatta
      120: [457, 458, 459, 460, 461, 462, 463], // Baklava
      121: [464, 465, 466, 467, 468, 469], // Salmon risotto
      122: [450, 451, 452, 453, 454], // Creamy garlic pasta
      123: [455, 456, 457, 458, 459, 460], // Keto pizza
      124: [461, 462, 463, 464, 465], // Air fryer muffins
      125: [466, 467, 468, 469, 450, 451], // Spicy black bean tacos
      126: [452, 453, 454, 455, 456, 457, 458], // Baked vegan cheesecake with raspberries & clementine
      127: [459, 460, 461, 462, 463, 464], // Turkey casserole
      128: [465, 466, 467, 468, 469, 450], // California roll
      129: [451, 452, 453, 454, 455], // Boerie roll
      130: [456, 457, 458, 459, 460, 461], // Overnight oats
      131: [462, 463, 464, 465, 466], // Egg-in-the-hole toastie
      132: [467, 468, 469, 450, 451, 452], // Campfire stew
      133: [453, 454, 455, 456, 457, 458], // Butternut bread
      134: [459, 460, 461, 462, 463, 464], // Spiced carrot & lentil soup
      135: [465, 466, 467, 468, 469, 450], // Super-quick fish curry
      136: [451, 452, 453, 454, 455, 456], // Beetroot & red onion tarte tatin
      137: [457, 458, 459, 460, 461] // Brie, apple & onion tart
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
      
      // New ingredients (450-469) - Realistic South African store prices
      450: 35.00, // sesame oil - R35 for a bottle
      451: 8.00,  // red onion - R8 for one
      452: 25.00, // mangetout - R25 for a pack
      453: 20.00, // baby corn - R20 for a tin
      454: 18.00, // baby pak choi - R18 for a bunch
      455: 5.00,  // spring onions - R5 for a bunch
      456: 12.00, // garlic - R12 for a head
      457: 15.00, // mild curry powder - R15 for a jar
      458: 18.00, // low salt soy sauce - R18 for a bottle
      459: 28.00, // udon noodles - R28 for a pack
      460: 22.00, // pickled sushi ginger - R22 for a jar
      461: 65.00, // pork chops - R65 for 4 pieces
      462: 15.00, // sunflower oil - R15 for a bottle
      463: 12.00, // dried oregano - R12 for a jar
      464: 12.00, // paprika - R12 for a jar
      465: 8.00,  // mustard powder - R8 for a jar
      466: 8.00,  // onion powder - R8 for a jar
      467: 25.00, // parmesan - R25 for a block
      468: 18.00, // cooked greens - R18 for a bag
      469: 12.00, // peas - R12 for a pack
      470: 12.00, // burger buns
      472: 45.00, // steak mince
      475: 8.00,  // iceberg lettuce
      476: 15.00, // tomatoes
      477: 18.00, // gherkin
      478: 25.00, // mayonnaise
      479: 12.00, // ketchup
      480: 8.00,  // american mustard
      481: 3.00,  // onion
      482: 5.00,  // red or green chilli
      483: 4.00,  // carrot
      484: 8.00,  // ginger
      485: 15.00, // vegetable oil
      486: 18.00, // tikka masala curry paste
      487: 12.00, // green lentils
      488: 22.00, // light coconut milk
      489: 8.00,  // frozen peas
      490: 5.00,  // coriander
      491: 15.00, // brown rice
      492: 18.00, // light coconut yogurt
      495: 8.00,  // fresh root ginger
      496: 18.00, // thai red curry paste
      497: 12.00, // chopped tomatoes
      498: 25.00, // coconut cream
      499: 55.00, // raw frozen prawns
      500: 15.00, // rice
      502: 15.00, // anchovies
      505: 12.00, // dijon mustard
      506: 18.00, // giardiniera pickling liquid
      507: 15.00, // flour tortillas
      508: 45.00, // garlic parmesan chicken breast
      509: 8.00,  // romaine lettuce
      510: 18.00, // giardiniera
      511: 18.00, // wholemeal spaghetti
      512: 35.00, // asparagus
      513: 15.00, // rapeseed oil
      514: 12.00, // leeks
      515: 5.00,  // red chilli
      518: 3.00,  // lemon
      520: 18.00, // ciabatta rolls
      521: 25.00, // salami slices
      522: 22.00, // mozzarella
      523: 8.00,  // torn basil
      524: 28.00, // sundried tomatoes
      525: 22.00, // balsamic glaze
      526: 15.00, // eggs
      527: 15.00, // olive oil
      528: 12.00, // butter
      529: 18.00  // mature cheddar
    };

    // Calculate cost for each recipe
    const recipesWithCosts = recipes.map(recipe => {
      const ingredientIds = recipeIngredientMap[recipe.id] || [];
      const totalCost = ingredientIds.reduce((sum, ingredientId) => {
        return sum + (realisticPrices[ingredientId] || 0);
      }, 0);
      
      return {
        ...recipe,
        cost: totalCost,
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
      31: [ // Veggie Yaki Udon - NEW IDs
        { ingredient_id: 450, quantity: "1 tbsp" }, // sesame oil
        { ingredient_id: 451, quantity: "1 piece" }, // red onion
        { ingredient_id: 452, quantity: "100g" }, // mangetout
        { ingredient_id: 453, quantity: "100g" }, // baby corn
        { ingredient_id: 454, quantity: "100g" }, // baby pak choi
        { ingredient_id: 455, quantity: "2 pieces" }, // spring onions
        { ingredient_id: 456, quantity: "2 cloves" }, // garlic
        { ingredient_id: 457, quantity: "1 tsp" }, // mild curry powder
        { ingredient_id: 458, quantity: "2 tbsp" }, // low salt soy sauce
        { ingredient_id: 459, quantity: "200g" }, // udon noodles
        { ingredient_id: 460, quantity: "1 tbsp" } // pickled sushi ginger
      ],
      32: [ // Air Fryer Pork Chops - NEW IDs
        { ingredient_id: 461, quantity: "4 pieces" }, // pork chops
        { ingredient_id: 462, quantity: "2 tbsp" }, // sunflower oil
        { ingredient_id: 463, quantity: "1 tsp" }, // dried oregano
        { ingredient_id: 464, quantity: "1 tsp" }, // paprika
        { ingredient_id: 465, quantity: "1 tsp" }, // mustard powder
        { ingredient_id: 466, quantity: "1 tsp" }, // onion powder
        { ingredient_id: 467, quantity: "2 tbsp" } // parmesan
      ],
      33: [ // Smash Burgers - NEW IDs
        { ingredient_id: 472, quantity: "500g" }, // steak mince
        { ingredient_id: 470, quantity: "4 pieces" }, // burger buns
        { ingredient_id: 475, quantity: "1 head" }, // iceberg lettuce
        { ingredient_id: 476, quantity: "2 pieces" }, // tomatoes
        { ingredient_id: 477, quantity: "4 pieces" }, // gherkin
        { ingredient_id: 478, quantity: "2 tbsp" }, // mayonnaise
        { ingredient_id: 479, quantity: "2 tbsp" }, // ketchup
        { ingredient_id: 480, quantity: "1 tbsp" }, // american mustard
        { ingredient_id: 481, quantity: "1 piece" } // onion
      ],
      34: [ // Speedy Lentil Coconut Curry - NEW IDs
        { ingredient_id: 517, quantity: "1 piece" }, // red or green chilli
        { ingredient_id: 484, quantity: "1 piece" }, // carrot
        { ingredient_id: 485, quantity: "2cm piece" }, // ginger
        { ingredient_id: 486, quantity: "1 tbsp" }, // vegetable oil
        { ingredient_id: 487, quantity: "2 tbsp" }, // tikka masala curry paste
        { ingredient_id: 488, quantity: "200g" }, // green lentils
        { ingredient_id: 489, quantity: "400ml" }, // light coconut milk
        { ingredient_id: 490, quantity: "100g" }, // frozen peas
        { ingredient_id: 491, quantity: "2 tbsp" }, // coriander
        { ingredient_id: 492, quantity: "200g" }, // brown rice
        { ingredient_id: 493, quantity: "2 tbsp" } // light coconut yogurt
      ],
      35: [ // Easy Thai Prawn Curry - NEW IDs
        { ingredient_id: 495, quantity: "2cm piece" }, // fresh root ginger
        { ingredient_id: 496, quantity: "2 tbsp" }, // thai red curry paste
        { ingredient_id: 497, quantity: "400g" }, // chopped tomatoes
        { ingredient_id: 498, quantity: "200ml" }, // coconut cream
        { ingredient_id: 499, quantity: "300g" }, // raw frozen prawns
        { ingredient_id: 500, quantity: "200g" }, // rice
        { ingredient_id: 490, quantity: "2 tbsp" } // coriander
      ],
      36: [ // Caesar Salad Wrap - NEW IDs
        { ingredient_id: 502, quantity: "2 pieces" }, // anchovies
        { ingredient_id: 505, quantity: "1 tsp" }, // dijon mustard
        { ingredient_id: 506, quantity: "1 tbsp" }, // giardiniera pickling liquid
        { ingredient_id: 507, quantity: "2 pieces" }, // flour tortillas
        { ingredient_id: 508, quantity: "200g" }, // garlic parmesan chicken breast
        { ingredient_id: 509, quantity: "1 head" }, // romaine lettuce
        { ingredient_id: 510, quantity: "2 tbsp" }, // giardiniera
        { ingredient_id: 478, quantity: "2 tbsp" } // mayonnaise
      ],
      37: [ // Asparagus & Lemon Spaghetti with Peas - NEW IDs
        { ingredient_id: 511, quantity: "200g" }, // wholemeal spaghetti
        { ingredient_id: 512, quantity: "150g" }, // asparagus
        { ingredient_id: 513, quantity: "2 tbsp" }, // rapeseed oil
        { ingredient_id: 514, quantity: "2 pieces" }, // leeks
        { ingredient_id: 515, quantity: "1 piece" }, // red chilli
        { ingredient_id: 456, quantity: "2 cloves" }, // garlic
        { ingredient_id: 489, quantity: "100g" }, // frozen peas
        { ingredient_id: 518, quantity: "1 piece" }, // lemon
        { ingredient_id: 527, quantity: "2 tbsp" } // olive oil
      ],
      38: [ // Italian Sub - NEW IDs
        { ingredient_id: 520, quantity: "2 pieces" }, // ciabatta rolls
        { ingredient_id: 521, quantity: "6 slices" }, // salami slices
        { ingredient_id: 522, quantity: "100g" }, // mozzarella
        { ingredient_id: 523, quantity: "1 handful" }, // torn basil
        { ingredient_id: 524, quantity: "4 pieces" }, // sundried tomatoes
        { ingredient_id: 525, quantity: "2 tbsp" }, // balsamic glaze
        { ingredient_id: 528, quantity: "2 tbsp" } // butter
      ],
      39: [ // Cheese Omelette - NEW IDs
        { ingredient_id: 526, quantity: "3 pieces" }, // eggs
        { ingredient_id: 527, quantity: "1 tbsp" }, // olive oil
        { ingredient_id: 528, quantity: "1 tbsp" }, // butter
        { ingredient_id: 529, quantity: "50g" } // mature cheddar
      ],
      
      // New recipes (88-137) - Using placeholder ingredient IDs with reasonable quantities
      88: [ // Veggie Yaki Udon (duplicate) - NEW IDs
        { ingredient_id: 450, quantity: "1 tbsp" }, { ingredient_id: 451, quantity: "1 piece" },
        { ingredient_id: 452, quantity: "100g" }, { ingredient_id: 453, quantity: "100g" },
        { ingredient_id: 454, quantity: "100g" }, { ingredient_id: 455, quantity: "2 pieces" },
        { ingredient_id: 456, quantity: "2 cloves" }, { ingredient_id: 457, quantity: "1 tsp" },
        { ingredient_id: 458, quantity: "2 tbsp" }, { ingredient_id: 459, quantity: "200g" },
        { ingredient_id: 460, quantity: "1 tbsp" }
      ],
      89: [ // Air Fryer Pork Chops (duplicate) - NEW IDs
        { ingredient_id: 461, quantity: "4 pieces" }, { ingredient_id: 462, quantity: "2 tbsp" },
        { ingredient_id: 463, quantity: "1 tsp" }, { ingredient_id: 464, quantity: "1 tsp" },
        { ingredient_id: 465, quantity: "1 tsp" }, { ingredient_id: 466, quantity: "1 tsp" },
        { ingredient_id: 467, quantity: "2 tbsp" }
      ],
      90: [ // Smash Burgers (duplicate) - NEW IDs
        { ingredient_id: 472, quantity: "500g" }, { ingredient_id: 470, quantity: "4 pieces" },
        { ingredient_id: 475, quantity: "1 head" }, { ingredient_id: 476, quantity: "2 pieces" },
        { ingredient_id: 477, quantity: "4 pieces" }, { ingredient_id: 478, quantity: "2 tbsp" },
        { ingredient_id: 479, quantity: "2 tbsp" }, { ingredient_id: 480, quantity: "1 tbsp" },
        { ingredient_id: 481, quantity: "1 piece" }
      ],
      91: [ // Speedy Lentil Coconut Curry (duplicate) - NEW IDs
        { ingredient_id: 482, quantity: "1 piece" }, { ingredient_id: 483, quantity: "1 piece" },
        { ingredient_id: 484, quantity: "2cm piece" }, { ingredient_id: 485, quantity: "1 tbsp" },
        { ingredient_id: 486, quantity: "2 tbsp" }, { ingredient_id: 487, quantity: "200g" },
        { ingredient_id: 488, quantity: "400ml" }, { ingredient_id: 489, quantity: "100g" },
        { ingredient_id: 490, quantity: "2 tbsp" }, { ingredient_id: 491, quantity: "200g" },
        { ingredient_id: 492, quantity: "2 tbsp" }
      ],
      92: [ // Easy Thai Prawn Curry (duplicate) - NEW IDs
        { ingredient_id: 495, quantity: "2cm piece" }, { ingredient_id: 496, quantity: "2 tbsp" },
        { ingredient_id: 497, quantity: "400g" }, { ingredient_id: 498, quantity: "200ml" },
        { ingredient_id: 499, quantity: "300g" }, { ingredient_id: 500, quantity: "200g" },
        { ingredient_id: 490, quantity: "2 tbsp" }
      ],
      93: [ // Caesar Salad Wrap (duplicate) - NEW IDs
        { ingredient_id: 502, quantity: "2 pieces" }, { ingredient_id: 505, quantity: "1 tsp" },
        { ingredient_id: 506, quantity: "1 tbsp" }, { ingredient_id: 507, quantity: "2 pieces" },
        { ingredient_id: 508, quantity: "200g" }, { ingredient_id: 509, quantity: "1 head" },
        { ingredient_id: 510, quantity: "2 tbsp" }, { ingredient_id: 478, quantity: "2 tbsp" }
      ],
      94: [ // Asparagus & Lemon Spaghetti (duplicate) - NEW IDs
        { ingredient_id: 511, quantity: "200g" }, { ingredient_id: 512, quantity: "150g" },
        { ingredient_id: 513, quantity: "2 tbsp" }, { ingredient_id: 514, quantity: "2 pieces" },
        { ingredient_id: 515, quantity: "1 piece" }, { ingredient_id: 456, quantity: "2 cloves" },
        { ingredient_id: 489, quantity: "100g" }, { ingredient_id: 518, quantity: "1 piece" },
        { ingredient_id: 527, quantity: "2 tbsp" }
      ],
      95: [ // Italian Sub (duplicate) - NEW IDs
        { ingredient_id: 520, quantity: "2 pieces" }, { ingredient_id: 521, quantity: "6 slices" },
        { ingredient_id: 522, quantity: "100g" }, { ingredient_id: 523, quantity: "1 handful" },
        { ingredient_id: 524, quantity: "4 pieces" }, { ingredient_id: 525, quantity: "2 tbsp" },
        { ingredient_id: 528, quantity: "2 tbsp" }
      ],
      96: [ // Cheese Omelette (duplicate) - NEW IDs
        { ingredient_id: 526, quantity: "3 pieces" }, { ingredient_id: 527, quantity: "1 tbsp" },
        { ingredient_id: 528, quantity: "1 tbsp" }, { ingredient_id: 529, quantity: "50g" }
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
      
      // New ingredients (450-469) - Realistic South African store prices
      450: 35.00, // sesame oil - R35 for a bottle
      451: 8.00,  // red onion - R8 for one
      452: 25.00, // mangetout - R25 for a pack
      453: 20.00, // baby corn - R20 for a tin
      454: 18.00, // baby pak choi - R18 for a bunch
      455: 5.00,  // spring onions - R5 for a bunch
      456: 12.00, // garlic - R12 for a head
      457: 15.00, // mild curry powder - R15 for a jar
      458: 18.00, // low salt soy sauce - R18 for a bottle
      459: 28.00, // udon noodles - R28 for a pack
      460: 22.00, // pickled sushi ginger - R22 for a jar
      461: 65.00, // pork chops - R65 for 4 pieces
      462: 15.00, // sunflower oil - R15 for a bottle
      463: 12.00, // dried oregano - R12 for a jar
      464: 12.00, // paprika - R12 for a jar
      465: 8.00,  // mustard powder - R8 for a jar
      466: 8.00,  // onion powder - R8 for a jar
      467: 25.00, // parmesan - R25 for a block
      468: 18.00, // cooked greens - R18 for a bag
      469: 12.00, // peas - R12 for a pack
      470: 12.00, // burger buns
      472: 45.00, // steak mince
      475: 8.00,  // iceberg lettuce
      476: 15.00, // tomatoes
      477: 18.00, // gherkin
      478: 25.00, // mayonnaise
      479: 12.00, // ketchup
      480: 8.00,  // american mustard
      481: 3.00,  // onion
      482: 5.00,  // red or green chilli
      483: 4.00,  // carrot
      484: 8.00,  // ginger
      485: 15.00, // vegetable oil
      486: 18.00, // tikka masala curry paste
      487: 12.00, // green lentils
      488: 22.00, // light coconut milk
      489: 8.00,  // frozen peas
      490: 5.00,  // coriander
      491: 15.00, // brown rice
      492: 18.00, // light coconut yogurt
      495: 8.00,  // fresh root ginger
      496: 18.00, // thai red curry paste
      497: 12.00, // chopped tomatoes
      498: 25.00, // coconut cream
      499: 55.00, // raw frozen prawns
      500: 15.00, // rice
      502: 15.00, // anchovies
      505: 12.00, // dijon mustard
      506: 18.00, // giardiniera pickling liquid
      507: 15.00, // flour tortillas
      508: 45.00, // garlic parmesan chicken breast
      509: 8.00,  // romaine lettuce
      510: 18.00, // giardiniera
      511: 18.00, // wholemeal spaghetti
      512: 35.00, // asparagus
      513: 15.00, // rapeseed oil
      514: 12.00, // leeks
      515: 5.00,  // red chilli
      518: 3.00,  // lemon
      520: 18.00, // ciabatta rolls
      521: 25.00, // salami slices
      522: 22.00, // mozzarella
      523: 8.00,  // torn basil
      524: 28.00, // sundried tomatoes
      525: 22.00, // balsamic glaze
      526: 15.00, // eggs
      527: 15.00, // olive oil
      528: 12.00, // butter
      529: 18.00  // mature cheddar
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
