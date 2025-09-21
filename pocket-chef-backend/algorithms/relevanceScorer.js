// algorithms/relevanceScorer.js

/**
 * Calculates a relevance score for a recipe based on how well it matches the filters
 * @param {Object} recipe - The recipe object to score
 * @param {Object} filters - The filter criteria
 * @returns {number} - The relevance score (higher is more relevant)
 */
function calculateRelevanceScore(recipe, filters) {
  let score = 0;

  // If no filters are provided, use default scoring based on quick preparation
  if (!filters || Object.keys(filters).length === 0) {
    // Default: prefer quicker recipes with fewer allergens
    score = 100 - recipe.prepTime; // Lower prepTime gets higher score
    if (recipe.allergens && recipe.allergens.length > 0) {
      score -= recipe.allergens.length * 5; // Penalize recipes with allergens
    }
    return score;
  }

  // Score based on preparation time match
  if (filters.maxPrepTime) {
    if (recipe.prepTime <= filters.maxPrepTime) {
      // Reward recipes that meet the time constraint
      score += 20;
      // Additional reward for being significantly under the time limit
      const timeUnder = filters.maxPrepTime - recipe.prepTime;
      score += Math.min(timeUnder * 0.5, 10); // Up to 10 extra points
    } else {
      // Penalize recipes that exceed the time limit
      const timeOver = recipe.prepTime - filters.maxPrepTime;
      score -= Math.min(timeOver * 2, 30); // Up to 30 point penalty
    }
  }

  // Score based on cook time match
  if (filters.maxCookTime) {
    if (recipe.cookTime <= filters.maxCookTime) {
      score += 15;
      const timeUnder = filters.maxCookTime - recipe.cookTime;
      score += Math.min(timeUnder * 0.5, 8); // Up to 8 extra points
    } else {
      const timeOver = recipe.cookTime - filters.maxCookTime;
      score -= Math.min(timeOver * 2, 25); // Up to 25 point penalty
    }
  }

  // Score based on servings match
  if (filters.minServings || filters.maxServings) {
    const idealServings = filters.minServings || filters.maxServings;
    if (idealServings) {
      const servingDifference = Math.abs(recipe.servings - idealServings);
      score += Math.max(0, 15 - servingDifference * 2); // Up to 15 points, decreasing with difference
    }
  }

  // Score based on difficulty match
  if (filters.difficulty) {
    if (recipe.difficulty.toLowerCase() === filters.difficulty.toLowerCase()) {
      score += 25; // Strong reward for exact match
    } else {
      // Small penalty for difficulty mismatch
      score -= 5;
    }
  }

  // Score based on allergen preferences
  if (filters.excludeAllergens && filters.excludeAllergens.length > 0) {
    const offendingAllergens = recipe.allergens.filter(allergen =>
      filters.excludeAllergens.includes(allergen)
    );
    // Heavy penalty for excluded allergens
    score -= offendingAllergens.length * 30;
  }

  if (filters.includeAllergens && filters.includeAllergens.length > 0) {
    const matchingAllergens = recipe.allergens.filter(allergen =>
      filters.includeAllergens.includes(allergen)
    );
    // Reward for included allergens
    score += matchingAllergens.length * 15;
  }

  // Score based on search term match
  if (filters.search) {
    const searchTerm = filters.search.toLowerCase();
    const nameMatch = recipe.name.toLowerCase().includes(searchTerm);
    const descMatch = recipe.description.toLowerCase().includes(searchTerm);
    
    if (nameMatch) score += 30; // Strong reward for title match
    if (descMatch) score += 15; // Moderate reward for description match
  }

  return score;
}

module.exports = {
  calculateRelevanceScore
};