const pool = require('../config/database');

//SPRINT 1 TASK S1-11: BUDGET FILTERING FUNCTIONALITY

 /** THOUGHT PROCESS:
 * 1. Users need to generate shopping lists within budget constraints (SRS requirement REQ-6)
 * 2. Must query ingredient prices from database (realistic pricing)
 * 3. Algorithm: Add cheapest items first until budget is reached (greedy approach)
 * 4. Must calculate running totals and remaining budget
 * 5. Should handle edge cases (budget too small, no ingredients available)
 */
class BudgetFilterService {
  
  // Sprint Task S1-11: Budget filtering functionality
  async filterByBudget(desiredIngredients, budget) {
    console.log('Processing budget filter...');
    console.log('Budget: R' + budget.toFixed(2));
    console.log('Desired items:', desiredIngredients);
    
    
    const placeholders = desiredIngredients.map((_, index) => `$${index + 1}`).join(',');
    const query = `
      SELECT name, estimated_price, category 
      FROM Ingredients 
      WHERE name = ANY($1)
      ORDER BY estimated_price ASC
    `;
    // STEP 1: RETRIEVE AVAILABLE INGREDIENTS WITH PRICES
    // Why: Need real price data to make budget calculations meaningful
    // Strategy: Order by price (cheapest first) for optimal budget utilization
    try {
      const result = await pool.query(query, [desiredIngredients]);
      const availableIngredients = result.rows;
      
      const shoppingList = {
        items: [],
        totalCost: 0,
        budgetLimit: budget,
        listId: 'list_' + Date.now()
      };
      
        // Add ingredients while within budget
        // STEP 1: RETRIEVE AVAILABLE INGREDIENTS WITH PRICES
        // Why: Need real price data to make budget calculations meaningful
        // Strategy: Order by price (cheapest first) for optimal budget utilization
      for (const ingredient of availableIngredients) {
        const itemCost = parseFloat(ingredient.estimated_price);
        
        if (shoppingList.totalCost + itemCost <= budget) {
          shoppingList.items.push({
            name: ingredient.name,
            price: itemCost,
            category: ingredient.category,
            quantity: 1
          });
          shoppingList.totalCost += itemCost;
          console.log(`Added: ${ingredient.name} - R${itemCost.toFixed(2)}`);
        } else {
          console.log(`Skipped: ${ingredient.name} - would exceed budget by R${((shoppingList.totalCost + itemCost) - budget).toFixed(2)}`);
        }
      }
      
      shoppingList.isWithinBudget = shoppingList.totalCost <= budget;
      shoppingList.remainingBudget = budget - shoppingList.totalCost;
      
      return shoppingList;
      
    } catch (error) {
      console.error('Error filtering by budget:', error.message);
      throw error;
    }
  }
  
  // Find cheaper alternatives
  async findCheaperAlternatives(remainingBudget, limit = 5) {
    const query = `
      SELECT name, estimated_price, category 
      FROM Ingredients 
      WHERE estimated_price <= $1
      ORDER BY estimated_price ASC 
      LIMIT $2
    `;
    
    try {
      const result = await pool.query(query, [remainingBudget, limit]);
      return result.rows;
    } catch (error) {
      console.error('Error finding alternatives:', error.message);
      throw error;
    }
  }
  
  // Optimize shopping list by finding substitutions within same category
  async optimizeForBudget(desiredIngredients, budget) {
    const optimizedList = {
      items: [],
      totalCost: 0,
      budgetLimit: budget,
      substitutions: []
    };
    
    for (const ingredientName of desiredIngredients) {
      // Try to get the desired ingredient first
      const desiredQuery = 'SELECT * FROM Ingredients WHERE name = $1';
      const desiredResult = await pool.query(desiredQuery, [ingredientName]);
      
      if (desiredResult.rows.length > 0) {
        const desired = desiredResult.rows[0];
        const itemCost = parseFloat(desired.estimated_price);
        
        if (optimizedList.totalCost + itemCost <= budget) {
          optimizedList.items.push({
            name: desired.name,
            price: itemCost,
            category: desired.category,
            quantity: 1
          });
          optimizedList.totalCost += itemCost;
        } else {
          // Find cheaper alternative in same category
          const alternativeQuery = `
            SELECT * FROM Ingredients 
            WHERE category = $1 AND estimated_price <= $2
            ORDER BY estimated_price ASC 
            LIMIT 1
          `;
          
          const remainingBudget = budget - optimizedList.totalCost;
          const altResult = await pool.query(alternativeQuery, [desired.category, remainingBudget]);
          
          if (altResult.rows.length > 0) {
            const alternative = altResult.rows[0];
            optimizedList.items.push({
              name: alternative.name,
              price: parseFloat(alternative.estimated_price),
              category: alternative.category,
              quantity: 1
            });
            optimizedList.totalCost += parseFloat(alternative.estimated_price);
            optimizedList.substitutions.push({
              original: desired.name,
              substitute: alternative.name,
              reason: 'Budget constraint'
            });
          }
        }
      }
    }
    
    return optimizedList;
  }
  // STEP 4: BUDGET ANALYSIS AND REPORTING
// Why: User needs to understand their spending and remaining budget
  displayShoppingList(list) {
    console.log('\n=== SHOPPING LIST ===');
    console.log('List ID:', list.listId);
    console.log('Budget Limit: R' + list.budgetLimit.toFixed(2));
    console.log('\nItems:');
    
    if (list.items.length === 0) {
      console.log('- No items in list');
    } else {
      list.items.forEach(item => {
        console.log(`- ${item.name}: ${item.quantity} unit @ R${item.price.toFixed(2)} each = R${item.price.toFixed(2)} (${item.category})`);
      });
    }
    
    console.log(`\nTotal Cost: R${list.totalCost.toFixed(2)}`);
    console.log(`Within Budget: ${list.isWithinBudget ? 'YES' : 'NO'}`);
    
    if (!list.isWithinBudget) {
      console.log(`Over budget by: R${(list.totalCost - list.budgetLimit).toFixed(2)}`);
    } else if (list.remainingBudget !== undefined) {
      console.log(`Remaining budget: R${list.remainingBudget.toFixed(2)}`);
    }
    
    if (list.substitutions && list.substitutions.length > 0) {
      console.log('\nSubstitutions made:');
      list.substitutions.forEach(sub => {
        console.log(`- Replaced ${sub.original} with ${sub.substitute} (${sub.reason})`);
      });
    }
    
    console.log('===================\n');
  }
}

module.exports = new BudgetFilterService();