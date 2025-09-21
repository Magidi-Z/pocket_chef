
// const recipesData = require('../data/recipes.json');

// function filterRecipes(filters) {
//   let filteredRecipes = [...recipesData];

//   if (filters.diet) {
//     filteredRecipes = filteredRecipes.filter(recipe => recipe.diet === filters.diet);
//   }

//   if (filters.maxPrepTime) {
//     filteredRecipes = filteredRecipes.filter(recipe => recipe.prepTime <= filters.maxPrepTime);
//   }

//   if (filters.excludeAllergens && filters.excludeAllergens.length > 0) {
//     filteredRecipes = filteredRecipes.filter(recipe => {
//       return !recipe.allergens.some(allergen => filters.excludeAllergens.includes(allergen));
//     });
//   }

//   // --- NEW: Filter by INCLUDED ingredients ---
//   if (filters.ingredients && filters.ingredients.length > 0) {
//     filteredRecipes = filteredRecipes.filter(recipe => {
//       // Check if the recipe contains ANY of the ingredients the user has
//       return filters.ingredients.some(ingredient => recipe.ingredients.includes(ingredient));
//     });
//   }

//   return filteredRecipes;
// }

// module.exports = filterRecipes;

// algorithms/recipeFilter.js
function filterRecipes(recipes, filters) {
  let filteredRecipes = [...recipes];

  // Filter by preparation time
  if (filters.maxPrepTime) {
    filteredRecipes = filteredRecipes.filter(recipe => recipe.prepTime <= filters.maxPrepTime);
  }

  // Filter by cook time
  if (filters.maxCookTime) {
    filteredRecipes = filteredRecipes.filter(recipe => recipe.cookTime <= filters.maxCookTime);
  }

  // Filter by servings
  if (filters.minServings) {
    filteredRecipes = filteredRecipes.filter(recipe => recipe.servings >= filters.minServings);
  }
  if (filters.maxServings) {
    filteredRecipes = filteredRecipes.filter(recipe => recipe.servings <= filters.maxServings);
  }

  // Filter by difficulty
  if (filters.difficulty) {
    filteredRecipes = filteredRecipes.filter(recipe => 
      recipe.difficulty.toLowerCase() === filters.difficulty.toLowerCase()
    );
  }

  // Filter by allergens
  if (filters.excludeAllergens && filters.excludeAllergens.length > 0) {
    filteredRecipes = filteredRecipes.filter(recipe => {
      return !recipe.allergens.some(allergen => filters.excludeAllergens.includes(allergen));
    });
  }

  // Filter by included allergens (if needed)
  if (filters.includeAllergens && filters.includeAllergens.length > 0) {
    filteredRecipes = filteredRecipes.filter(recipe => {
      return filters.includeAllergens.some(allergen => recipe.allergens.includes(allergen));
    });
  }

  // Search by title or description
  if (filters.search) {
    const searchTerm = filters.search.toLowerCase();
    filteredRecipes = filteredRecipes.filter(recipe => 
      recipe.name.toLowerCase().includes(searchTerm) || 
      recipe.description.toLowerCase().includes(searchTerm)
    );
  }

  return filteredRecipes;
}

module.exports = filterRecipes;