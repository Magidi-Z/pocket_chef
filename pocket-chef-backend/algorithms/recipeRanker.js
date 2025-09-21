// algorithms/recipeRanker.js
const { calculateRelevanceScore } = require('./relevanceScorer');

/**
 * Ranks (sorts) a list of recipes based on user-specified criteria
 * @param {Array} recipes - An array of recipe objects to sort
 * @param {string} sortBy - The criteria to sort by
 * @param {string} sortOrder - The order to sort in ('asc' for ascending, 'desc' for descending)
 * @param {Object} filters - The filter criteria for relevance scoring
 * @returns {Array} - The sorted array of recipes
 */
function rankRecipes(recipes, sortBy = 'prepTime', sortOrder = 'asc', filters = {}) {
  // Make a copy of the array so we don't change the original
  const rankedRecipes = [...recipes];

  // For relevance sorting, calculate scores first
  if (sortBy === 'relevance') {
    // Calculate relevance scores for all recipes
    const recipesWithScores = rankedRecipes.map(recipe => ({
      ...recipe,
      relevanceScore: calculateRelevanceScore(recipe, filters)
    }));
    
    // Sort by relevance score (always descending for relevance)
    return recipesWithScores.sort((a, b) => b.relevanceScore - a.relevanceScore);
  }

  // For other sorting criteria, use the existing logic
  rankedRecipes.sort((a, b) => {
    let valueA, valueB;

    switch (sortBy) {
      case 'prepTime':
        valueA = a.prepTime;
        valueB = b.prepTime;
        break;
      case 'cookTime':
        valueA = a.cookTime;
        valueB = b.cookTime;
        break;
      case 'servings':
        valueA = a.servings;
        valueB = b.servings;
        break;
      case 'name':
        valueA = a.name.toLowerCase();
        valueB = b.name.toLowerCase();
        break;
      case 'difficulty':
        const difficultyOrder = { 'easy': 1, 'medium': 2, 'hard': 3 };
        valueA = difficultyOrder[a.difficulty.toLowerCase()] || 0;
        valueB = difficultyOrder[b.difficulty.toLowerCase()] || 0;
        break;
      default:
        valueA = a.prepTime;
        valueB = b.prepTime;
    }

    if (sortOrder === 'desc') {
      return valueA > valueB ? -1 : valueA < valueB ? 1 : 0;
    } else {
      return valueA < valueB ? -1 : valueA > valueB ? 1 : 0;
    }
  });

  return rankedRecipes;
}

module.exports = {
  rankRecipes
};