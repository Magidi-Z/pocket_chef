const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Import Supabase client
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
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
    res.json(data);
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

// Generate shopping list based on recipes
app.post('/api/generate-shopping-list', async (req, res) => {
  try {
    const { recipeIds } = req.body;
    
    if (!recipeIds || recipeIds.length === 0) {
      return res.status(400).json({ error: 'Please select at least one recipe' });
    }
    
    // Get recipe ingredients for selected recipes
    let allIngredients = [];
    
    for (const recipeId of recipeIds) {
      const { data: recipeIngredients, error } = await supabase
        .from('recipeingredients')
        .select(`
          *,
          ingredients (*),
          recipes (*)
        `)
        .eq('recipe_id', recipeId);
        
      if (error) throw error;
      allIngredients = allIngredients.concat(recipeIngredients);
    }

    // Create shopping list items
    const shoppingList = allIngredients.map(item => ({
      id: item.ingredients.ingredient_id,
      name: item.ingredients.name,
      category: item.ingredients.category,
      estimated_price: item.ingredients.estimated_price,
      allergen: item.ingredients.allergen,
      quantity: item.quantity,
      recipe_id: item.recipe_id
    }));

    // Calculate total estimated cost
    const estimatedCost = shoppingList.reduce((sum, item) => {
      // Use the estimated_price directly as it represents the total cost for the ingredient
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
