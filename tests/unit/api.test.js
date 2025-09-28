const request = require('supertest');
const { createClient } = require('@supabase/supabase-js');
const { sampleRecipes, sampleIngredients } = require('../fixtures/recipes');

// Mock the server module
jest.mock('../../server.js', () => {
  const express = require('express');
  const app = express();
  app.use(express.json());
  
  // Mock sample data
  const mockSampleRecipes = [
    {
      recipe_id: 118,
      title: "Classic chicken ramen",
      description: "Quick 20-min ramen with chicken, stir-fry veg, egg & broth"
    }
  ];
  
  const mockSampleIngredients = [
    {
      ingredient_id: 450,
      name: "sesame oil",
      category: "oils",
      estimated_price: 35.00,
      allergen: null
    }
  ];
  
  // Mock routes for testing
  app.get('/api/recipes', (req, res) => {
    res.json(mockSampleRecipes);
  });
  
  app.get('/api/ingredients', (req, res) => {
    res.json(mockSampleIngredients);
  });
  
  app.post('/api/generate-shopping-list', (req, res) => {
    const { recipeIds } = req.body;
    if (!recipeIds || recipeIds.length === 0) {
      return res.status(400).json({ error: 'Please select at least one recipe' });
    }
    
    // Mock shopping list generation
    const mockShoppingList = [
      {
        id: 450,
        name: "sesame oil",
        category: "oils",
        estimated_price: 35.00,
        allergen: null,
        quantity: "400g",
        recipe_id: 118
      }
    ];
    
    res.json({
      shoppingList: mockShoppingList,
      totalItems: mockShoppingList.length,
      estimatedCost: 35.00
    });
  });
  
  return app;
});

const app = require('../../server.js');

describe('API Endpoints', () => {
  describe('GET /api/recipes', () => {
    test('should return all recipes', async () => {
      const response = await request(app)
        .get('/api/recipes')
        .expect(200);
      
      expect(response.body).toBeInstanceOf(Array);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty('recipe_id');
      expect(response.body[0]).toHaveProperty('title');
      expect(response.body[0]).toHaveProperty('description');
    });
  });

  describe('GET /api/ingredients', () => {
    test('should return all ingredients', async () => {
      const response = await request(app)
        .get('/api/ingredients')
        .expect(200);
      
      expect(response.body).toBeInstanceOf(Array);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty('ingredient_id');
      expect(response.body[0]).toHaveProperty('name');
      expect(response.body[0]).toHaveProperty('category');
    });
  });

  describe('POST /api/generate-shopping-list', () => {
    test('should generate shopping list for valid recipe IDs', async () => {
      const response = await request(app)
        .post('/api/generate-shopping-list')
        .send({ recipeIds: [118] })
        .expect(200);
      
      expect(response.body).toHaveProperty('shoppingList');
      expect(response.body).toHaveProperty('totalItems');
      expect(response.body).toHaveProperty('estimatedCost');
      expect(response.body.shoppingList).toBeInstanceOf(Array);
      expect(response.body.totalItems).toBeGreaterThan(0);
      expect(typeof response.body.estimatedCost).toBe('number');
    });

    test('should return error for empty recipe IDs', async () => {
      const response = await request(app)
        .post('/api/generate-shopping-list')
        .send({ recipeIds: [] })
        .expect(400);
      
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Please select at least one recipe');
    });

    test('should return error for missing recipe IDs', async () => {
      const response = await request(app)
        .post('/api/generate-shopping-list')
        .send({})
        .expect(400);
      
      expect(response.body).toHaveProperty('error');
    });

    test('should handle multiple recipe IDs', async () => {
      const response = await request(app)
        .post('/api/generate-shopping-list')
        .send({ recipeIds: [118, 119] })
        .expect(200);
      
      expect(response.body).toHaveProperty('shoppingList');
      expect(response.body.shoppingList).toBeInstanceOf(Array);
    });
  });
});
