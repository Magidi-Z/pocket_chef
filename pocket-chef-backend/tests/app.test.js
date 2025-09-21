// tests/app.test.js
const request = require('supertest');

// Define mock recipes first
const mockRecipes = [
  {
    recipe_id: 1,
    title: 'Test Recipe 1',
    description: 'A test recipe',
    prep_time: 15,
    cook_time: 30,
    servings: 4,
    difficulty: 'easy',
    allergens: ['gluten'],
    instructions: ['Step 1', 'Step 2']
  },
  {
    recipe_id: 2,
    title: 'Test Recipe 2',
    description: 'Another test recipe',
    prep_time: 10,
    cook_time: 20,
    servings: 2,
    difficulty: 'medium',
    allergens: ['dairy', 'nuts'],
    instructions: ['Step 1', 'Step 2', 'Step 3']
  },
  {
    recipe_id: 3,
    title: 'Test Recipe 3',
    description: 'Third test recipe',
    prep_time: 25,
    cook_time: 45,
    servings: 6,
    difficulty: 'hard',
    allergens: [],
    instructions: ['Step 1']
  }
];

// Mock the Supabase client
jest.mock('../config/supabaseClient', () => {
  return {
    from: jest.fn().mockReturnThis(),
    select: jest.fn().mockResolvedValue({ data: mockRecipes, error: null })
  };
});

// Import app after setting up the mock
const app = require('../app');
const { mapRecipeFromSupabase } = require('../utils/recipeMapper');

describe('Pocket Chef API', () => {
  describe('GET /', () => {
    it('should return health check message', async () => {
      const response = await request(app).get('/');
      expect(response.status).toBe(200);
      expect(response.text).toBe('Pocket Chef Server is Running! Go to /api/recipes');
    });
  });

  describe('GET /api/recipes', () => {
    it('should return all recipes', async () => {
      const response = await request(app).get('/api/recipes');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(mockRecipes.length);
      
      // Check if all recipes are properly mapped
      response.body.forEach(recipe => {
        expect(recipe).toHaveProperty('id');
        expect(recipe).toHaveProperty('name');
        expect(recipe).toHaveProperty('description');
        expect(recipe).toHaveProperty('prepTime');
        expect(recipe).toHaveProperty('cookTime');
        expect(recipe).toHaveProperty('servings');
        expect(recipe).toHaveProperty('difficulty');
        expect(recipe).toHaveProperty('allergens');
        expect(recipe).toHaveProperty('instructions');
      });
    });

    it('should filter by preparation time', async () => {
      const response = await request(app).get('/api/recipes?maxPrepTime=20');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      
      // All returned recipes should have prepTime <= 20
      response.body.forEach(recipe => {
        expect(recipe.prepTime).toBeLessThanOrEqual(20);
      });
    });

    it('should filter by cook time', async () => {
      const response = await request(app).get('/api/recipes?maxCookTime=30');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      
      response.body.forEach(recipe => {
        expect(recipe.cookTime).toBeLessThanOrEqual(30);
      });
    });

    it('should filter by servings range', async () => {
      const response = await request(app).get('/api/recipes?minServings=2&maxServings=4');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      
      response.body.forEach(recipe => {
        expect(recipe.servings).toBeGreaterThanOrEqual(2);
        expect(recipe.servings).toBeLessThanOrEqual(4);
      });
    });

    it('should filter by difficulty', async () => {
      const response = await request(app).get('/api/recipes?difficulty=easy');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      
      response.body.forEach(recipe => {
        expect(recipe.difficulty.toLowerCase()).toBe('easy');
      });
    });

    it('should exclude allergens', async () => {
      const response = await request(app).get('/api/recipes?excludeAllergens=gluten,dairy');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      
      // No returned recipes should contain excluded allergens
      response.body.forEach(recipe => {
        expect(recipe.allergens).not.toContain('gluten');
        expect(recipe.allergens).not.toContain('dairy');
      });
    });

    it('should include allergens', async () => {
      const response = await request(app).get('/api/recipes?includeAllergens=gluten');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      
      // All returned recipes should contain the included allergen
      response.body.forEach(recipe => {
        expect(recipe.allergens).toContain('gluten');
      });
    });

    it('should search by title or description', async () => {
      const response = await request(app).get('/api/recipes?search=test');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      
      response.body.forEach(recipe => {
        const nameMatch = recipe.name.toLowerCase().includes('test');
        const descMatch = recipe.description.toLowerCase().includes('test');
        expect(nameMatch || descMatch).toBe(true);
      });
    });

    it('should sort by preparation time ascending', async () => {
      const response = await request(app).get('/api/recipes?sortBy=prepTime&sortOrder=asc');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      
      // Recipes should be in ascending order of prepTime
      for (let i = 0; i < response.body.length - 1; i++) {
        expect(response.body[i].prepTime).toBeLessThanOrEqual(response.body[i + 1].prepTime);
      }
    });

    it('should sort by preparation time descending', async () => {
      const response = await request(app).get('/api/recipes?sortBy=prepTime&sortOrder=desc');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      
      // Recipes should be in descending order of prepTime
      for (let i = 0; i < response.body.length - 1; i++) {
        expect(response.body[i].prepTime).toBeGreaterThanOrEqual(response.body[i + 1].prepTime);
      }
    });

    it('should sort by name ascending', async () => {
      const response = await request(app).get('/api/recipes?sortBy=name&sortOrder=asc');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      
      // Recipes should be in alphabetical order by name
      for (let i = 0; i < response.body.length - 1; i++) {
        expect(response.body[i].name.localeCompare(response.body[i + 1].name)).toBeLessThanOrEqual(0);
      }
    });

    it('should sort by difficulty', async () => {
      const response = await request(app).get('/api/recipes?sortBy=difficulty&sortOrder=asc');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      
      // Define difficulty order for comparison
      const difficultyOrder = { 'easy': 1, 'medium': 2, 'hard': 3 };
      
      // Recipes should be in ascending order of difficulty
      for (let i = 0; i < response.body.length - 1; i++) {
        const currentDifficulty = difficultyOrder[response.body[i].difficulty.toLowerCase()] || 0;
        const nextDifficulty = difficultyOrder[response.body[i + 1].difficulty.toLowerCase()] || 0;
        expect(currentDifficulty).toBeLessThanOrEqual(nextDifficulty);
      }
    });

    it('should handle combined filters', async () => {
      const response = await request(app).get('/api/recipes?maxPrepTime=20&excludeAllergens=nuts&sortBy=prepTime&sortOrder=asc');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      
      // All returned recipes should meet all criteria
      response.body.forEach(recipe => {
        expect(recipe.prepTime).toBeLessThanOrEqual(20);
        expect(recipe.allergens).not.toContain('nuts');
      });
      
      // Recipes should be sorted by prepTime ascending
      for (let i = 0; i < response.body.length - 1; i++) {
        expect(response.body[i].prepTime).toBeLessThanOrEqual(response.body[i + 1].prepTime);
      }
    });

    it('should return empty array when no recipes match filters', async () => {
      const response = await request(app).get('/api/recipes?maxPrepTime=5');
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(0);
    });

    it('should handle invalid maxPrepTime parameter', async () => {
      const response = await request(app).get('/api/recipes?maxPrepTime=not_a_number');
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
      expect(response.body).toHaveProperty('details');
    });

    it('should handle invalid sortBy parameter', async () => {
      const response = await request(app).get('/api/recipes?sortBy=invalid_sort');
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
      expect(response.body).toHaveProperty('details');
    });

    it('should handle invalid sortOrder parameter', async () => {
      const response = await request(app).get('/api/recipes?sortOrder=invalid_order');
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
      expect(response.body).toHaveProperty('details');
    });
  });

  describe('Database error handling', () => {
    it('should handle database errors', async () => {
      // Mock a database error
      const supabase = require('../config/supabaseClient');
      supabase.from.mockReturnThis();
      supabase.select.mockResolvedValueOnce({ 
        data: null, 
        error: { message: 'Database connection failed' } 
      });

      const response = await request(app).get('/api/recipes');
      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('error');
    });
  });
});

describe('Recipe Mapper', () => {
  it('should correctly map Supabase recipe to frontend format', () => {
    const supabaseRecipe = {
      recipe_id: 1,
      title: 'Test Recipe',
      description: 'A test recipe',
      prep_time: 15,
      cook_time: 30,
      servings: 4,
      difficulty: 'easy',
      allergens: ['gluten'],
      instructions: ['Step 1', 'Step 2']
    };

    const mappedRecipe = mapRecipeFromSupabase(supabaseRecipe);

    expect(mappedRecipe).toEqual({
      id: 1,
      name: 'Test Recipe',
      description: 'A test recipe',
      prepTime: 15,
      cookTime: 30,
      servings: 4,
      difficulty: 'easy',
      allergens: ['gluten'],
      instructions: ['Step 1', 'Step 2']
    });
  });

  it('should handle missing optional fields', () => {
    const supabaseRecipe = {
      recipe_id: 1,
      title: 'Test Recipe',
      description: 'A test recipe',
      prep_time: 15,
      cook_time: 30,
      servings: 4,
      difficulty: 'easy'
      // Missing allergens and instructions
    };

    const mappedRecipe = mapRecipeFromSupabase(supabaseRecipe);

    expect(mappedRecipe.allergens).toEqual([]);
    expect(mappedRecipe.instructions).toEqual([]);
  });
});

// Add to tests/app.test.js
describe('Relevance Sorting', () => {
  it('should sort by relevance when no filters are provided', async () => {
    const response = await request(app).get('/api/recipes?sortBy=relevance');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBe(mockRecipes.length);
  });

  it('should sort by relevance with preparation time filter', async () => {
    const response = await request(app).get('/api/recipes?maxPrepTime=20&sortBy=relevance');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    
    // All returned recipes should meet the filter criteria
    response.body.forEach(recipe => {
      expect(recipe.prepTime).toBeLessThanOrEqual(20);
    });
  });

  it('should sort by relevance with allergen exclusion', async () => {
    const response = await request(app).get('/api/recipes?excludeAllergens=gluten&sortBy=relevance');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    
    // No returned recipes should contain excluded allergens
    response.body.forEach(recipe => {
      expect(recipe.allergens).not.toContain('gluten');
    });
  });

  it('should sort by relevance with search term', async () => {
    const response = await request(app).get('/api/recipes?search=test&sortBy=relevance');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    
    // All returned recipes should match the search term
    response.body.forEach(recipe => {
      const nameMatch = recipe.name.toLowerCase().includes('test');
      const descMatch = recipe.description.toLowerCase().includes('test');
      expect(nameMatch || descMatch).toBe(true);
    });
  });

  it('should sort by relevance with combined filters', async () => {
    const response = await request(app).get('/api/recipes?maxPrepTime=20&difficulty=easy&sortBy=relevance');
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    
    // All returned recipes should meet all criteria
    response.body.forEach(recipe => {
      expect(recipe.prepTime).toBeLessThanOrEqual(20);
      expect(recipe.difficulty.toLowerCase()).toBe('easy');
    });
  });
});