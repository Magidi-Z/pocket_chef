// Mock recipe data for testing
module.exports = {
  sampleRecipes: [
    {
      recipe_id: 118,
      title: "Classic chicken ramen",
      description: "Quick 20-min ramen with chicken, stir-fry veg, egg & broth"
    },
    {
      recipe_id: 119,
      title: "Ultimate chorizo ciabatta",
      description: "Warm ciabatta with chorizo, pesto, roasted peppers & rocket"
    },
    {
      recipe_id: 90,
      title: "Smash Burgers",
      description: "The method of smashing burgers creates the ultimate meaty crust"
    }
  ],

  sampleIngredients: [
    {
      ingredient_id: 450,
      name: "sesame oil",
      category: "oils",
      estimated_price: 35.00,
      allergen: null
    },
    {
      ingredient_id: 451,
      name: "red onion",
      category: "vegetables",
      estimated_price: 8.00,
      allergen: null
    },
    {
      ingredient_id: 284,
      name: "steak mince",
      category: "meat",
      estimated_price: 45.00,
      allergen: null
    },
    {
      ingredient_id: 282,
      name: "burger buns",
      category: "bakery",
      estimated_price: 12.00,
      allergen: "gluten"
    }
  ],

  sampleRecipeIngredients: [
    {
      recipe_id: 118,
      ingredient_id: 450,
      quantity: "400g"
    },
    {
      recipe_id: 118,
      ingredient_id: 451,
      quantity: "2 pieces"
    },
    {
      recipe_id: 90,
      ingredient_id: 284,
      quantity: "500g"
    },
    {
      recipe_id: 90,
      ingredient_id: 282,
      quantity: "4 pieces"
    }
  ]
};
