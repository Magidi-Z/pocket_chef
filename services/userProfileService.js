const pool = require('../config/database');
/**
 * SPRINT 1 TASK S1-5: USER PROFILE UPDATE FUNCTIONALITY
 * 
 * THOUGHT PROCESS:
 * 1. User profiles need to be updateable after creation (SRS requirement REQ-10)
 * 2. Key profile data: allergies, dietary preferences, available ingredients
 * 3. Must validate data exists before updating
 * 4. Should demonstrate CRUD operations (Create, Read, Update)
 * 5. Need to handle errors gracefully for demo purposes
 */
class UserProfileService {
  
  // Create a test user
  async createTestUser(username, email, password) {
    const query = `
      INSERT INTO Users (username, email, password_hash) 
      VALUES ($1, $2, $3) 
      RETURNING user_id, username, email, created_date
    `;
    
    try {
      const result = await pool.query(query, [username, email, `hashed_${password}`]);
      console.log(`✓ Created test user: ${username} with ID: ${result.rows[0].user_id}`);
      return result.rows[0];
    } catch (error) {
      console.error('Error creating user:', error.message);
      throw error;
    }
  }
  
    // STEP 2: UPDATE USER PROFILE 
    // Why: This is the core S1-5 requirement - updating user preferences
    // Database design: Uses PostgreSQL arrays for storing multiple values
  async updateUserProfile(userId, allergies, dietaryPreferences, availableIngredients) {
    const query = `
      UPDATE Users 
      SET allergies = $1, 
          dietary_preferences = $2, 
          available_ingredients = $3
      WHERE user_id = $4
      RETURNING user_id, username, allergies, dietary_preferences, available_ingredients
    `;
    
    try {
      const result = await pool.query(query, [
        allergies || [],
        dietaryPreferences || [],
        availableIngredients || [],
        userId
      ]);
      
      if (result.rows.length > 0) {
        console.log(`✓ Profile updated successfully for user: ${userId}`);
        return result.rows[0];
      } else {
        throw new Error(`No user found with ID: ${userId}`);
      }
      
    } catch (error) {
      console.error('Error updating profile:', error.message);
      throw error;
    }
  }
  
  // Get user profile
  async getUserProfile(userId) {
    const query = `
      SELECT user_id, username, email, allergies, dietary_preferences, 
             available_ingredients, created_date, is_active
      FROM Users 
      WHERE user_id = $1
    `;
    
    try {
      const result = await pool.query(query, [userId]);
      return result.rows[0] || null;
    } catch (error) {
      console.error('Error fetching profile:', error.message);
      throw error;
    }
  }
  
    // STEP 3: VERIFY UPDATE SUCCESS
    // Why: Must confirm the data was actually stored correctly
  validateProfileUpdate(allergies, dietaryPreferences) {
    if (allergies && allergies.length > 20) {
      throw new Error('Too many allergies specified (max 20)');
    }
    
    if (dietaryPreferences && dietaryPreferences.length > 10) {
      throw new Error('Too many dietary preferences (max 10)');
    }
    
    return true;
  }
}

module.exports = new UserProfileService();