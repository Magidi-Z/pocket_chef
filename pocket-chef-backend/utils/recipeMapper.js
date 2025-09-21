/**
 * Maps a recipe from the Supabase schema to the frontend-expected schema
 * @param {Object} supabaseRecipe - Recipe from Supabase database
 * @returns {Object} - Recipe in the format expected by your frontend
 */
function mapRecipeFromSupabase(supabaseRecipe) {
  return {
    id: supabaseRecipe.recipe_id,
    name: supabaseRecipe.title,
    description: supabaseRecipe.description,
    prepTime: supabaseRecipe.prep_time,
    cookTime: supabaseRecipe.cook_time,
    servings: supabaseRecipe.servings,
    difficulty: supabaseRecipe.difficulty,
    allergens: supabaseRecipe.allergens || [],
    instructions: supabaseRecipe.instructions || []
  };
}

module.exports = {
  mapRecipeFromSupabase
};