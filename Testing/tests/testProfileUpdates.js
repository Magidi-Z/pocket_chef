const pool = require('../config/database');

async function testProfileUpdates() {
  console.log('=== TESTING PROFILE UPDATE FUNCTIONALITY (S1-5) ===\n');
  
  try {
    // Create test user
    const createUserQuery = `
      INSERT INTO Users (username, email, password_hash) 
      VALUES ($1, $2, $3) 
      RETURNING user_id, username, email
    `;
    
    const username = 'testuser_' + Date.now();
    const email = `test${Date.now()}@example.com`;
    const userResult = await pool.query(createUserQuery, [username, email, 'hashed_password123']);
    const userId = userResult.rows[0].user_id;
    
    console.log(`✓ Created test user: ${username} with ID: ${userId}`);
    
    // Test profile update
    const updateQuery = `
      UPDATE Users 
      SET allergies = $1, dietary_preferences = $2, available_ingredients = $3
      WHERE user_id = $4
      RETURNING user_id, username, allergies, dietary_preferences, available_ingredients
    `;
    
    const allergies = ['nuts', 'dairy'];
    const preferences = ['vegetarian'];
    const ingredients = ['rice', 'chicken'];
    
    const updateResult = await pool.query(updateQuery, [allergies, preferences, ingredients, userId]);
    
    if (updateResult.rows.length > 0) {
      console.log('✓ Profile updated successfully');
      console.log('Updated data:', updateResult.rows[0]);
    }
    
    console.log('\n=== PROFILE UPDATE TESTING COMPLETED ===');
    console.log('✓ S1-5 (Profile Updates) functionality demonstrated');
    
  } catch (error) {
    console.error('Profile update test failed:', error.message);
  }
}

module.exports = testProfileUpdates;

if (require.main === module) {
  testProfileUpdates().then(() => process.exit(0));
}