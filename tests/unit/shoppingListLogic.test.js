// Tests for shopping list generation logic
describe('Shopping List Logic', () => {
  const { sampleRecipes, sampleIngredients } = require('../fixtures/recipes');

  // Mock realistic prices object
  const realisticPrices = {
    450: 35.00, // sesame oil
    451: 8.00,  // red onion
    284: 45.00, // steak mince
    282: 12.00, // burger buns
    465: 8.00,  // mustard powder
    466: 8.00,  // onion powder
    467: 25.00, // parmesan
    468: 18.00, // cooked greens
    469: 12.00  // peas
  };

  // Mock recipe ingredient mappings
  const recipeIngredientMap = {
    118: [ // Classic chicken ramen
      { ingredient_id: 465, quantity: "400g" },
      { ingredient_id: 466, quantity: "2 pieces" },
      { ingredient_id: 467, quantity: "1 pack" },
      { ingredient_id: 468, quantity: "2 pieces" },
      { ingredient_id: 469, quantity: "1 cup" },
      { ingredient_id: 450, quantity: "2 cloves" }
    ],
    90: [ // Smash Burgers
      { ingredient_id: 284, quantity: "500g" },
      { ingredient_id: 282, quantity: "4 pieces" },
      { ingredient_id: 465, quantity: "1 head" },
      { ingredient_id: 466, quantity: "2 pieces" },
      { ingredient_id: 467, quantity: "4 pieces" },
      { ingredient_id: 468, quantity: "2 tbsp" },
      { ingredient_id: 469, quantity: "2 tbsp" },
      { ingredient_id: 450, quantity: "1 tbsp" },
      { ingredient_id: 451, quantity: "1 piece" }
    ]
  };

  describe('Recipe Cost Calculation', () => {
    test('should calculate correct cost for single recipe', () => {
      const recipeId = 118;
      const ingredientIds = recipeIngredientMap[recipeId] || [];
      const totalCost = ingredientIds.reduce((sum, item) => {
        return sum + (realisticPrices[item.ingredient_id] || 0);
      }, 0);

      // Expected: 8 + 8 + 25 + 18 + 12 + 35 = 106
      expect(totalCost).toBe(106);
    });

    test('should calculate correct cost for multiple recipes', () => {
      const recipeIds = [118, 90];
      let allIngredients = [];
      
      for (const recipeId of recipeIds) {
        if (recipeIngredientMap[recipeId]) {
          allIngredients = allIngredients.concat(recipeIngredientMap[recipeId]);
        }
      }

      const totalCost = allIngredients.reduce((sum, item) => {
        return sum + (realisticPrices[item.ingredient_id] || 0);
      }, 0);

      // Should be more than single recipe cost
      expect(totalCost).toBeGreaterThan(106);
    });

    test('should handle recipes with no ingredient mapping', () => {
      const recipeId = 999; // Non-existent recipe
      const ingredientIds = recipeIngredientMap[recipeId] || [];
      const totalCost = ingredientIds.reduce((sum, item) => {
        return sum + (realisticPrices[item.ingredient_id] || 0);
      }, 0);

      expect(totalCost).toBe(0);
    });
  });

  describe('Ingredient Price Lookup', () => {
    test('should return realistic price for known ingredient', () => {
      const ingredientId = 450;
      const price = realisticPrices[ingredientId];
      
      expect(price).toBe(35.00);
    });

    test('should handle unknown ingredient IDs gracefully', () => {
      const ingredientId = 9999;
      const price = realisticPrices[ingredientId];
      
      expect(price).toBeUndefined();
    });

    test('should have realistic prices for all common ingredients', () => {
      const commonIngredients = [450, 451, 284, 282, 465, 466, 467, 468, 469];
      
      commonIngredients.forEach(ingredientId => {
        expect(realisticPrices[ingredientId]).toBeDefined();
        expect(realisticPrices[ingredientId]).toBeGreaterThan(0);
        expect(realisticPrices[ingredientId]).toBeLessThan(100); // Reasonable upper bound
      });
    });
  });

  describe('Shopping List Item Creation', () => {
    test('should create shopping list item with correct structure', () => {
      const mockIngredient = {
        ingredient_id: 450,
        name: "sesame oil",
        category: "oils",
        estimated_price: 1.5,
        allergen: null
      };

      const mockRecipeItem = {
        ingredient_id: 450,
        quantity: "2 tbsp",
        recipe_id: 118
      };

      const realisticPrice = realisticPrices[mockIngredient.ingredient_id] || mockIngredient.estimated_price;

      const shoppingListItem = {
        id: mockIngredient.ingredient_id,
        name: mockIngredient.name,
        category: mockIngredient.category,
        estimated_price: realisticPrice,
        allergen: mockIngredient.allergen,
        quantity: mockRecipeItem.quantity,
        recipe_id: mockRecipeItem.recipe_id
      };

      expect(shoppingListItem).toHaveProperty('id');
      expect(shoppingListItem).toHaveProperty('name');
      expect(shoppingListItem).toHaveProperty('category');
      expect(shoppingListItem).toHaveProperty('estimated_price');
      expect(shoppingListItem).toHaveProperty('allergen');
      expect(shoppingListItem).toHaveProperty('quantity');
      expect(shoppingListItem).toHaveProperty('recipe_id');
      expect(shoppingListItem.estimated_price).toBe(35.00); // Realistic price
    });

    test('should use realistic price over ingredient price', () => {
      const mockIngredient = {
        ingredient_id: 450,
        estimated_price: 1.5 // Low unrealistic price
      };

      const realisticPrice = realisticPrices[mockIngredient.ingredient_id] || mockIngredient.estimated_price;
      
      expect(realisticPrice).toBe(35.00); // Should use realistic price
      expect(realisticPrice).not.toBe(mockIngredient.estimated_price);
    });
  });

  describe('Recipe Validation', () => {
    test('should validate recipe IDs exist in mapping', () => {
      const validRecipeId = 118;
      const invalidRecipeId = 999;
      
      expect(recipeIngredientMap[validRecipeId]).toBeDefined();
      expect(recipeIngredientMap[invalidRecipeId]).toBeUndefined();
    });

    test('should handle empty recipe IDs array', () => {
      const recipeIds = [];
      let allIngredients = [];
      
      for (const recipeId of recipeIds) {
        if (recipeIngredientMap[recipeId]) {
          allIngredients = allIngredients.concat(recipeIngredientMap[recipeId]);
        }
      }
      
      expect(allIngredients).toHaveLength(0);
    });
  });
});
