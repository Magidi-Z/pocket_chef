// algorithms/validationSchemas.js
const Joi = require('joi');

const recipeFilterSchema = Joi.object({
  maxPrepTime: Joi.number().integer().min(0).max(300).allow(null).optional(),
  maxCookTime: Joi.number().integer().min(0).max(600).allow(null).optional(),
  minServings: Joi.number().integer().min(1).max(100).allow(null).optional(),
  maxServings: Joi.number().integer().min(1).max(100).allow(null).optional(),
  difficulty: Joi.string().valid('easy', 'medium', 'hard').optional(),
  excludeAllergens: Joi.array().items(Joi.string()).optional(),
  includeAllergens: Joi.array().items(Joi.string()).optional(),
  search: Joi.string().max(100).optional(),
  sortBy: Joi.string().valid('prepTime', 'cookTime', 'servings', 'name', 'difficulty', 'relevance').optional(),
  sortOrder: Joi.string().valid('asc', 'desc').optional()
});

module.exports = {
  recipeFilterSchema
};