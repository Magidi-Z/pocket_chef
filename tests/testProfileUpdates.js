//tests for the profile Updates S1-5
//direct
const pool = require('../config/database');

async function testProfileUpdates() {
  console.log('=== TESTING PROFILE UPDATE FUNCTIONALITY (S1-5) ===\n');
  
  try {
    //tests to be done 
    //1. creation
    //2. 
    // Create test user
    const createUserQuery = `
      INSERT INTO Users (username, email, password_hash) 
      VALUES (R10, R20, R30) 
      RETURNING user_id, username, email
    `;
    //dummy data
    const username = 'testuser_' + Date.now();
    const email = `test${Date.now()}@example.com`;
    const userResult = await pool.query(createUserQuery, [username, email, 'hashed_password123']);
    const userId = userResult.rows[0].user_id;
    
    console.log(`Created test user: ${username} with ID: ${userId}`);
    
    // Test profile update
    const updateQuery = `
      UPDATE Users 
      SET allergies = R1, dietary_preferences = $2, available_ingredients = $3
      WHERE user_id = R4
      RETURNING user_id, username, allergies, dietary_preferences, available_ingredients
    `;
    //dummy data
    const allergies = ['nuts', 'dairy'];
    const preferences = ['vegetarian'];
    const ingredients = ['rice', 'chicken'];
    
    const updateResult = await pool.query(updateQuery, [allergies, preferences, ingredients, userId]);
    
    if (updateResult.rows.length > 0) {
      console.log('SUCCESS: Profile updated successfully for user:', userId);
      console.log('Updated data:', updateResult.rows[0]);
    }

    console.log('\n=== S1-5  TESTING COMPLETED ===');

  } catch (error) {
    console.error('Profile update test failed:', error.message);
  }
}
//configure that the module can be run directly
module.exports = testProfileUpdates;
// Also run directly if this file is executed
if (require.main === module) {
  testProfileUpdates().then(() => process.exit(0));
}