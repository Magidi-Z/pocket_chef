// routes/recipes.js
const express = require('express');
const { rankRecipes } = require('../algorithms/recipeRanker');
const { recipeFilterSchema } = require('../algorithms/validationSchemas');
const filterRecipes = require('../algorithms/recipeFilter');
const supabase = require('../config/supabaseClient');
const { mapRecipeFromSupabase } = require('../utils/recipeMapper');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    // Extract and parse query parameters
    const filters = {
      maxPrepTime: req.query.maxPrepTime ? parseInt(req.query.maxPrepTime) : null,
      maxCookTime: req.query.maxCookTime ? parseInt(req.query.maxCookTime) : null,
      minServings: req.query.minServings ? parseInt(req.query.minServings) : null,
      maxServings: req.query.maxServings ? parseInt(req.query.maxServings) : null,
      difficulty: req.query.difficulty,
      excludeAllergens: req.query.excludeAllergens ? req.query.excludeAllergens.split(',') : [],
      includeAllergens: req.query.includeAllergens ? req.query.includeAllergens.split(',') : [],
      search: req.query.search,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder
    };

    // Validate the input using Joi
    const { error, value } = recipeFilterSchema.validate(filters);
    if (error) {
      return res.status(400).json({ 
        error: 'Invalid filter parameters', 
        details: error.details[0].message 
      });
    }

    // Fetch recipes from Supabase
    const { data: supabaseRecipes, error: fetchError } = await supabase
      .from('recipes')
      .select('*');

    if (fetchError) {
      console.error("Supabase fetch error:", fetchError);
      return res.status(500).json({ error: 'Failed to fetch recipes from the database' });
    }

    // Map all recipes from Supabase format to frontend format
    const allRecipes = supabaseRecipes.map(mapRecipeFromSupabase);

    // Apply filters using the filter function
    const filteredRecipes = filterRecipes(allRecipes, value);

    // Rank the filtered results
    const rankedResults = rankRecipes(
      filteredRecipes,
      value.sortBy || 'prepTime',
      value.sortOrder || 'asc',
      value // Pass filters for relevance scoring
    );
    
    return res.json(rankedResults);
  } catch (error) {
    console.error('Error processing recipes:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;