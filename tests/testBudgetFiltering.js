//tests for the profile Updates S1-11
//direct
const pool = require('../config/database');

async function testBudgetFiltering() {
  console.log('=== TESTING BUDGET FILTERING FUNCTIONALITY (S1-11) ===\n');
  
  try {
    // Get some ingredients with their prices
    const ingredientsQuery = 'SELECT name, estimated_price FROM Ingredients ORDER BY estimated_price ASC LIMIT 5';
    const ingredients = await pool.query(ingredientsQuery);
    //print what we are working with
    console.log('Available ingredients:');
    ingredients.rows.forEach(ing => {
      console.log(`- ${ing.name}: R${parseFloat(ing.estimated_price).toFixed(2)}`);
    });
    
    // Test budget filtering
    const budget = 20.00;
    let totalCost = 0;
    const selectedItems = [];
    
    console.log(`\nTesting budget filtering with R${budget.toFixed(2)} budget:`);
    //add till the budget is reached
    for (const ingredient of ingredients.rows) {
      const itemCost = parseFloat(ingredient.estimated_price);
      if (totalCost + itemCost <= budget) {
        selectedItems.push(ingredient);
        totalCost += itemCost;
        console.log(`Added: ${ingredient.name} - R${itemCost.toFixed(2)}`);
      } else {
        console.log(`Skipped: ${ingredient.name} - would exceed budget`);
      }
    }
    //printing the running total for debugging 
    console.log(`\nTotal cost: R${totalCost.toFixed(2)}`);
    console.log(`Remaining budget: R${(budget - totalCost).toFixed(2)}`);
    console.log(`Within budget: ${totalCost <= budget ? 'YES' : 'NO'}`);
    
    console.log('\n=== S1-11 BUDGET FILTERING TESTING COMPLETED ===');
  } catch (error) {
    console.error('Budget filtering test failed:', error.message);
  }
}

module.exports = testBudgetFiltering;

if (require.main === module) {
  testBudgetFiltering().then(() => process.exit(0));
}