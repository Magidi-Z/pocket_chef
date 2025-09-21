// testRelevance.js
const { rankRecipes } = require('./algorithms/recipeRanker');

// Sample filters
const filters = {
  diet: 'vegetarian',
  ingredients: ['pasta', 'cheese'],
  excludeAllergens: ['dairy'],
  maxPrepTime: 40
};

// Sample recipes from recipes.json
const recipes = [
  {
    id: 1,
    name: "Vegetarian Pasta Bake",
    ingredients: ["pasta", "tomato sauce", "cheese", "bell peppers", "zucchini"],
    diet: "vegetarian",
    prepTime: 45,
    allergens: ["dairy"],
    calories: 520
  },
  {
    id: 2,
    name: "Quick Chicken Stir Fry",
    ingredients: ["chicken", "rice", "soy sauce", "broccoli", "carrots"],
    diet: "none",
    prepTime: 25,
    allergens: ["soy"],
    calories: 450
  },
  {
    id: 3,
    name: "Vegan Black Bean Soup",
    ingredients: ["black beans", "onion", "vegetable broth", "cumin", "lime"],
    diet: "vegan",
    prepTime: 35,
    allergens: [],
    calories: 300
  }
];

// Test the ranking function with relevance sorting
console.log("Testing relevance ranking...");
const rankedRecipes = rankRecipes(recipes, 'relevance', 'desc', filters);

// Log the results with scores
console.log("Ranked recipes (most relevant first):");
rankedRecipes.forEach(recipe => {
  // For debugging purposes, let's calculate the score manually
  let score = 0;
  
  // Add points for matching diet
  if (filters.diet && recipe.diet === filters.diet) score += 10;
  
  // Add points for each matching ingredient
  if (filters.ingredients && filters.ingredients.length > 0) {
    const matchingIngredients = recipe.ingredients.filter(ingredient => 
      filters.ingredients.includes(ingredient)
    );
    score += matchingIngredients.length * 2;
  }
  
  // Subtract points for allergens
  if (filters.excludeAllergens && filters.excludeAllergens.length > 0) {
    const offendingAllergens = recipe.allergens.filter(allergen => 
      filters.excludeAllergens.includes(allergen)
    );
    score -= offendingAllergens.length * 5;
  }
  
  // Add points for meeting prep time constraint
  if (filters.maxPrepTime && recipe.prepTime <= filters.maxPrepTime) score += 5;
  
  console.log(`- ${recipe.name}: ${score} points`);
});